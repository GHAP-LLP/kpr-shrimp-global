import html
import logging
import os
import re
import time
import uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import List, Optional, Literal

import bcrypt
import certifi
import jwt
import requests
from dotenv import load_dotenv
from fastapi import (
    FastAPI,
    APIRouter,
    BackgroundTasks,
    Cookie,
    Depends,
    HTTPException,
    Query,
    Request,
    Response,
)
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
# tlsCAFile=certifi.where() avoids TLS handshake failures against Atlas from containers with an incomplete system CA bundle (e.g. Render).
# Explicit timeouts so an unreachable Mongo fails a form POST in ~5s instead of the 30s driver default.
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(
    mongo_url,
    tlsCAFile=certifi.where(),
    serverSelectionTimeoutMS=5000,
    connectTimeoutMS=5000,
    socketTimeoutMS=10000,
)
db = client[os.environ['DB_NAME']]

# Admin auth config
JWT_SECRET = os.environ['JWT_SECRET']
ADMIN_USERNAME = os.environ['ADMIN_USERNAME']
ADMIN_PASSWORD_HASH = os.environ['ADMIN_PASSWORD_HASH']
SESSION_COOKIE_NAME = "admin_session"
SESSION_TTL_HOURS = 24

# Email notifications (optional — skipped if not configured)
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
RESEND_FROM_EMAIL = os.environ.get('RESEND_FROM_EMAIL', '')
# Default recipient set at the Sep 2026 meeting; override via env if it changes.
ADMIN_NOTIFICATION_EMAIL = os.environ.get('ADMIN_NOTIFICATION_EMAIL', 'omar@iaquatic.com')

# If CORS_ORIGINS is not set in the environment, fall back to the known site
# origins rather than "*" — a wildcard combined with allow_credentials would let
# any site make credentialed requests to the admin API.
DEFAULT_CORS_ORIGINS = (
    "https://iaquatic.com,"
    "https://www.iaquatic.com,"
    "https://frontend-mu-nine-84.vercel.app,"
    "http://localhost:3000"
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not (RESEND_API_KEY and RESEND_FROM_EMAIL and ADMIN_NOTIFICATION_EMAIL):
        logger.warning(
            "Email notification config incomplete (RESEND_API_KEY / RESEND_FROM_EMAIL / "
            "ADMIN_NOTIFICATION_EMAIL) — enquiries will be stored but nobody will be emailed."
        )
    try:
        await db.enquiries.create_index("id", unique=True)
        await db.enquiries.create_index([("created_at", -1)])
        await db.enquiries.create_index([("type", 1), ("status", 1)])
        await db.prospect_companies.create_index("id", unique=True)
        await db.prospect_contacts.create_index("id", unique=True)
        await db.prospect_contacts.create_index("company_id")
    except Exception:
        logger.exception("Failed to create indexes (continuing without them)")
    yield
    client.close()


app = FastAPI(lifespan=lifespan)

api_router = APIRouter(prefix="/api")


# --- Rate limiting (in-memory, per-IP sliding window; fine for a single worker) ---

_rate_buckets: dict = defaultdict(deque)


def _client_ip(request: Request) -> str:
    # Render sits behind a proxy, so request.client.host is the proxy. Use the
    # first X-Forwarded-For hop for rate-limit bucketing only — it is never stored.
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _rate_limit(request: Request, scope: str, limit: int, window_seconds: int = 60) -> None:
    key = f"{scope}:{_client_ip(request)}"
    now = time.monotonic()
    bucket = _rate_buckets[key]
    while bucket and now - bucket[0] > window_seconds:
        bucket.popleft()
    if len(bucket) >= limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again in a minute.")
    bucket.append(now)


def enquiry_rate_limit(request: Request) -> None:
    _rate_limit(request, "enquiry", limit=5)


def login_rate_limit(request: Request) -> None:
    _rate_limit(request, "login", limit=5)


# --- Models ---

MAX_PRODUCTS = 30


class EnquiryCreateBase(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str = Field(min_length=1, max_length=200)
    company: str = Field(min_length=1, max_length=200)
    email: EmailStr
    # UK GDPR: submissions must carry explicit consent to be processed.
    consent: bool
    # Page the enquiry was submitted from (attribution only).
    source_page: Optional[str] = Field(default="", max_length=300)
    # Honeypot field: real users never fill this in; bots that auto-fill every field will.
    website: Optional[str] = Field(default="", max_length=200)

    @field_validator("consent")
    @classmethod
    def consent_required(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Consent is required to process the enquiry")
        return v


class SampleRequestCreate(EnquiryCreateBase):
    phone: Optional[str] = Field(default="", max_length=50)
    sector: str = Field(min_length=1, max_length=100)
    products: List[str] = Field(default_factory=list, max_length=MAX_PRODUCTS)
    volume: Optional[str] = Field(default="", max_length=100)
    timeline: Optional[str] = Field(default="", max_length=100)
    notes: Optional[str] = Field(default="", max_length=2000)

    @field_validator("products")
    @classmethod
    def products_item_length(cls, v: List[str]) -> List[str]:
        for item in v:
            if len(item) > 200:
                raise ValueError("Product name too long")
        return v


class ContactCreate(EnquiryCreateBase):
    phone: str = Field(min_length=7, max_length=50)
    enquiry_type: Optional[str] = Field(default="", max_length=100)
    message: str = Field(min_length=1, max_length=2000)


class DocumentRequestCreate(EnquiryCreateBase):
    documents: List[str] = Field(min_length=1, max_length=40)
    notes: Optional[str] = Field(default="", max_length=2000)

    @field_validator("documents")
    @classmethod
    def documents_item_length(cls, v: List[str]) -> List[str]:
        for item in v:
            if len(item) > 200:
                raise ValueError("Document name too long")
        return v


class AdminLogin(BaseModel):
    username: str = Field(max_length=200)
    password: str = Field(max_length=200)


class EnquiryStatusUpdate(BaseModel):
    status: Literal["new", "read", "responded", "archived"]


ENQUIRY_TYPES = Literal["sample_request", "contact", "document_request"]


# --- Admin auth helpers ---

def create_session_token(username: str) -> str:
    payload = {
        "sub": username,
        "exp": datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def get_current_admin(admin_session: Optional[str] = Cookie(default=None)) -> str:
    if not admin_session:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(admin_session, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    return payload["sub"]


def notify_admin_of_enquiry(kind: str, doc: dict) -> None:
    """Email notification via Resend. Runs as a BackgroundTask after the response
    is sent, so a slow Resend call cannot delay the submitter or block the event loop."""
    if not (RESEND_API_KEY and RESEND_FROM_EMAIL and ADMIN_NOTIFICATION_EMAIL):
        logger.warning("Enquiry %s stored but notification email skipped: Resend not configured", doc.get("id"))
        return
    try:
        skip_keys = ("id", "type", "status", "consent")
        lines = [
            f"<p><b>{html.escape(str(k))}:</b> {html.escape(str(v))}</p>"
            for k, v in doc.items()
            if k not in skip_keys
        ]
        resp = requests.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {RESEND_API_KEY}"},
            json={
                "from": RESEND_FROM_EMAIL,
                "to": [ADMIN_NOTIFICATION_EMAIL],
                "subject": f"New {kind.replace('_', ' ')} enquiry — {doc.get('name', '')}",
                "html": "".join(lines),
            },
            timeout=10,
        )
        if resp.status_code >= 400:
            logger.error("Resend rejected notification for enquiry %s: %s %s", doc.get("id"), resp.status_code, resp.text[:500])
    except Exception:
        logger.exception("Failed to send admin notification email")


def build_enquiry_doc(kind: str, payload: EnquiryCreateBase) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    doc = payload.model_dump(exclude={"website"})
    doc.update({
        "id": str(uuid.uuid4()),
        "type": kind,
        "status": "new",
        "created_at": now,
        "consent_at": now,
    })
    return doc


async def store_enquiry(kind: str, payload: EnquiryCreateBase, background_tasks: BackgroundTasks, error_detail: str) -> dict:
    if payload.website:
        # Honeypot tripped — silently accept without storing to avoid tipping off bots.
        return {"ok": True}

    doc = build_enquiry_doc(kind, payload)
    try:
        await db.enquiries.insert_one(dict(doc))
    except Exception:
        logger.exception("Failed to store %s enquiry", kind)
        raise HTTPException(status_code=500, detail=error_detail)

    doc.pop("_id", None)
    background_tasks.add_task(notify_admin_of_enquiry, kind, doc)
    return {"ok": True}


# --- Public routes ---

@api_router.get("/")
async def root():
    return {"status": "ok"}


@api_router.get("/health")
async def health():
    try:
        await client.admin.command("ping")
        return {"status": "ok", "database": "ok"}
    except Exception:
        logger.exception("Health check: Mongo ping failed")
        return Response(content='{"status": "degraded", "database": "unreachable"}', status_code=503, media_type="application/json")


@api_router.post("/enquiries/sample-request", dependencies=[Depends(enquiry_rate_limit)])
async def create_sample_request(payload: SampleRequestCreate, background_tasks: BackgroundTasks):
    return await store_enquiry(
        "sample_request", payload, background_tasks,
        error_detail="Could not save your request. Please try again.",
    )


@api_router.post("/enquiries/contact", dependencies=[Depends(enquiry_rate_limit)])
async def create_contact_enquiry(payload: ContactCreate, background_tasks: BackgroundTasks):
    return await store_enquiry(
        "contact", payload, background_tasks,
        error_detail="Could not send your message. Please try again.",
    )


@api_router.post("/enquiries/document-request", dependencies=[Depends(enquiry_rate_limit)])
async def create_document_request(payload: DocumentRequestCreate, background_tasks: BackgroundTasks):
    return await store_enquiry(
        "document_request", payload, background_tasks,
        error_detail="Could not send your document request. Please try again.",
    )


# --- Admin routes ---

@api_router.post("/admin/login", dependencies=[Depends(login_rate_limit)])
async def admin_login(payload: AdminLogin, request: Request, response: Response):
    valid_username = payload.username == ADMIN_USERNAME
    try:
        valid_password = bcrypt.checkpw(payload.password.encode(), ADMIN_PASSWORD_HASH.encode())
    except ValueError:
        logger.error("ADMIN_PASSWORD_HASH is not a valid bcrypt hash — admin login is unusable until it is fixed")
        valid_password = False
    if not (valid_username and valid_password):
        logger.warning("Failed admin login attempt for username %r from %s", payload.username, _client_ip(request))
        raise HTTPException(status_code=401, detail="Invalid username or password")

    token = create_session_token(payload.username)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=SESSION_TTL_HOURS * 3600,
        path="/",
    )
    return {"ok": True}


@api_router.post("/admin/logout")
async def admin_logout(response: Response):
    # Attributes must match the ones the cookie was set with, or browsers
    # reject the deletion on cross-site responses and the session survives.
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=True,
        httponly=True,
        samesite="none",
    )
    return {"ok": True}


@api_router.get("/admin/me")
async def admin_me(admin: str = Depends(get_current_admin)):
    return {"username": admin}


@api_router.get("/admin/enquiries")
async def list_enquiries(
    type: Optional[ENQUIRY_TYPES] = None,
    status: Optional[Literal["new", "read", "responded", "archived"]] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: str = Depends(get_current_admin),
):
    query = {}
    if type:
        query["type"] = type
    if status:
        query["status"] = status

    skip = (page - 1) * page_size
    cursor = db.enquiries.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(page_size)
    items = await cursor.to_list(page_size)
    total = await db.enquiries.count_documents(query)
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@api_router.get("/admin/enquiries/{enquiry_id}")
async def get_enquiry(enquiry_id: str, admin: str = Depends(get_current_admin)):
    doc = await db.enquiries.find_one({"id": enquiry_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return doc


@api_router.patch("/admin/enquiries/{enquiry_id}")
async def update_enquiry_status(enquiry_id: str, payload: EnquiryStatusUpdate, admin: str = Depends(get_current_admin)):
    result = await db.enquiries.update_one(
        {"id": enquiry_id},
        {"$set": {
            "status": payload.status,
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "updated_by": admin,
        }},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    doc = await db.enquiries.find_one({"id": enquiry_id}, {"_id": 0})
    return doc


# --- Admin: prospects (sales pipeline) ---
#
# Researched B2B prospects (companies + named contacts) live in two collections.
# Research fields are refreshed by the bulk import; pipeline fields (stage,
# notes, next action, activity) are only ever written by the admin UI, so a
# re-import never wipes sales work.

PROSPECT_STAGES = Literal[
    "new", "researching", "contacted", "replied", "meeting",
    "sample_sent", "quoted", "won", "lost", "not_a_fit",
]
PROSPECT_PRIORITIES = Literal["1", "2", "3", "4", "5"]
ACTIVITY_KINDS = Literal["note", "call", "email", "linkedin", "meeting", "sample", "quote"]
OUTREACH_KINDS = {"call", "email", "linkedin", "meeting", "sample", "quote"}

COMPANY_TEXT_FIELDS = (
    "name", "segment", "town", "address", "postcode", "prawn_status", "phone", "general_email",
    "website", "companies_house_no", "incorporated", "sic_codes", "legal_form", "size_indicators",
    "what_they_sell", "frozen_prawn_evidence", "seafood_brands_origins", "customers_served",
    "delivery_area", "certifications", "current_suppliers_known", "buying_structure",
    "how_to_become_supplier", "food_hygiene_rating", "opening_hours", "social_links", "recent_news",
    "sales_angle", "red_flags", "confidence", "outreach_eligibility", "trading_names", "dossier_md",
    "source_type",
)
CONTACT_TEXT_FIELDS = (
    "name", "role", "company_name", "linkedin_url", "linkedin_headline", "location_shown", "match",
    "match_detail", "business_email", "business_phone", "career_history", "other_directorships",
    "interests", "other_links", "how_to_reach", "notes",
)
MAX_TEXT = 60000  # the longest account brief is ~25k characters


def _clean_text(value) -> str:
    if value is None:
        return ""
    return str(value)[:MAX_TEXT]


def _clean_sources(value) -> list:
    if not isinstance(value, list):
        return []
    return [str(v)[:1000] for v in value[:100]]


def _slug(text: str) -> str:
    slug = "".join(ch if ch.isalnum() else "-" for ch in text.lower())
    return "-".join(part for part in slug.split("-") if part)[:80] or uuid.uuid4().hex[:8]


def _search_filter(search: str, fields) -> dict:
    pattern = re.escape(search.strip()[:100])
    return {"$or": [{f: {"$regex": pattern, "$options": "i"}} for f in fields]}


class ProspectImport(BaseModel):
    companies: List[dict] = Field(default_factory=list, max_length=3000)
    contacts: List[dict] = Field(default_factory=list, max_length=10000)


class ProspectCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=1, max_length=200)
    segment: Optional[str] = Field(default="", max_length=200)
    town: Optional[str] = Field(default="", max_length=200)
    phone: Optional[str] = Field(default="", max_length=200)
    general_email: Optional[str] = Field(default="", max_length=300)
    website: Optional[str] = Field(default="", max_length=300)
    priority: PROSPECT_PRIORITIES = "3"


class ProspectUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    stage: Optional[PROSPECT_STAGES] = None
    priority: Optional[PROSPECT_PRIORITIES] = None
    next_action: Optional[str] = Field(default=None, max_length=500)
    next_action_date: Optional[str] = Field(default=None, max_length=10)
    owner: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=10000)

    @field_validator("next_action_date")
    @classmethod
    def date_format(cls, v):
        if v and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
            raise ValueError("Use YYYY-MM-DD")
        return v


class ContactUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    stage: Optional[PROSPECT_STAGES] = None
    user_notes: Optional[str] = Field(default=None, max_length=5000)
    profile_checked: Optional[bool] = None
    found_email: Optional[str] = Field(default=None, max_length=300)
    found_phone: Optional[str] = Field(default=None, max_length=100)


class ActivityCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: ACTIVITY_KINDS
    text: str = Field(min_length=1, max_length=2000)
    contact_name: Optional[str] = Field(default="", max_length=200)


COMPANY_LIST_FIELDS = {
    "_id": 0, "id": 1, "name": 1, "priority": 1, "segment": 1, "town": 1, "postcode": 1,
    "based_in_area": 1, "prawn_status": 1, "phone": 1, "general_email": 1, "website": 1,
    "stage": 1, "next_action": 1, "next_action_date": 1, "last_contacted_at": 1,
    "contact_count": 1, "linkedin_count": 1, "source_type": 1, "updated_at": 1,
}


@api_router.get("/admin/prospects/summary")
async def prospects_summary(admin: str = Depends(get_current_admin)):
    companies = await db.prospect_companies.find({}, {"_id": 0, "priority": 1, "stage": 1, "prawn_status": 1, "next_action_date": 1, "source_type": 1}).to_list(5000)
    contacts_total = await db.prospect_contacts.count_documents({})
    today = datetime.now(timezone.utc).date().isoformat()
    by_stage, by_priority = defaultdict(int), defaultdict(int)
    prawns = due = 0
    for c in companies:
        by_stage[c.get("stage", "new")] += 1
        by_priority[c.get("priority", "3")] += 1
        prawns += c.get("prawn_status") == "YES"
        due += bool(c.get("next_action_date")) and c["next_action_date"] <= today and c.get("stage") not in ("won", "lost", "not_a_fit")
    return {
        "companies": len(companies),
        "researched": sum(1 for c in companies if c.get("source_type") != "longlist"),
        "contacts": contacts_total,
        "stocks_prawns": prawns,
        "follow_ups_due": due,
        "by_stage": by_stage,
        "by_priority": by_priority,
    }


@api_router.get("/admin/prospects")
async def list_prospects(
    search: Optional[str] = Query(None, max_length=100),
    priority: Optional[PROSPECT_PRIORITIES] = None,
    stage: Optional[PROSPECT_STAGES] = None,
    prawn: Optional[Literal["YES", "NO", "UNKNOWN"]] = None,
    segment: Optional[str] = Query(None, max_length=200),
    source_type: Optional[Literal["researched", "longlist"]] = None,
    admin: str = Depends(get_current_admin),
):
    query: dict = {}
    if priority:
        query["priority"] = priority
    if stage:
        query["stage"] = stage
    if prawn:
        query["prawn_status"] = prawn
    if segment:
        query["segment"] = segment
    if source_type:
        query["source_type"] = source_type
    if search and search.strip():
        query.update(_search_filter(search, ("name", "town", "segment", "postcode")))
    items = await db.prospect_companies.find(query, COMPANY_LIST_FIELDS).sort([("priority", 1), ("name", 1)]).to_list(5000)
    return {"items": items, "total": len(items)}


@api_router.post("/admin/prospects")
async def create_prospect(payload: ProspectCreate, admin: str = Depends(get_current_admin)):
    now = datetime.now(timezone.utc).isoformat()
    doc = payload.model_dump()
    doc.update({
        "id": f"{_slug(payload.name)}-{uuid.uuid4().hex[:6]}",
        "source_type": "researched",
        "prawn_status": "UNKNOWN",
        "stage": "new", "notes": "", "next_action": "", "next_action_date": "", "owner": "",
        "activity": [], "contact_count": 0, "linkedin_count": 0, "sources": [],
        "created_at": now, "updated_at": now, "updated_by": admin,
    })
    await db.prospect_companies.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api_router.get("/admin/prospects/{prospect_id}")
async def get_prospect(prospect_id: str, admin: str = Depends(get_current_admin)):
    doc = await db.prospect_companies.find_one({"id": prospect_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Prospect not found")
    contacts = await db.prospect_contacts.find({"company_id": prospect_id}, {"_id": 0}).sort("name", 1).to_list(500)
    order = {"CONFIRMED": 0, "PROBABLE": 1, "NOT FOUND": 2}
    contacts.sort(key=lambda c: order.get(c.get("match", ""), 3))
    doc["contacts"] = contacts
    return doc


@api_router.patch("/admin/prospects/{prospect_id}")
async def update_prospect(prospect_id: str, payload: ProspectUpdate, admin: str = Depends(get_current_admin)):
    changes = payload.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(status_code=422, detail="Nothing to update")
    changes.update({"updated_at": datetime.now(timezone.utc).isoformat(), "updated_by": admin})
    result = await db.prospect_companies.update_one({"id": prospect_id}, {"$set": changes})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Prospect not found")
    return await get_prospect(prospect_id, admin)


@api_router.post("/admin/prospects/{prospect_id}/activity")
async def add_prospect_activity(prospect_id: str, payload: ActivityCreate, admin: str = Depends(get_current_admin)):
    doc = await db.prospect_companies.find_one({"id": prospect_id}, {"_id": 0, "stage": 1})
    if not doc:
        raise HTTPException(status_code=404, detail="Prospect not found")
    now = datetime.now(timezone.utc).isoformat()
    entry = {"id": uuid.uuid4().hex, "at": now, "by": admin, **payload.model_dump()}
    update: dict = {"$push": {"activity": {"$each": [entry], "$position": 0}}, "$set": {"updated_at": now, "updated_by": admin}}
    if payload.kind in OUTREACH_KINDS:
        update["$set"]["last_contacted_at"] = now
        # Logging the first real touch moves an untouched prospect along the pipeline.
        if doc.get("stage", "new") in ("new", "researching"):
            update["$set"]["stage"] = "contacted"
    await db.prospect_companies.update_one({"id": prospect_id}, update)
    return await get_prospect(prospect_id, admin)


@api_router.get("/admin/prospect-contacts")
async def list_prospect_contacts(
    search: Optional[str] = Query(None, max_length=100),
    match: Optional[Literal["CONFIRMED", "PROBABLE", "NOT FOUND"]] = None,
    stage: Optional[PROSPECT_STAGES] = None,
    has_linkedin: Optional[bool] = None,
    admin: str = Depends(get_current_admin),
):
    query: dict = {}
    if match:
        query["match"] = match
    if stage:
        query["stage"] = stage
    if has_linkedin is True:
        query["linkedin_url"] = {"$regex": "^https?://"}
    if search and search.strip():
        query.update(_search_filter(search, ("name", "role", "company_name")))
    fields = {"_id": 0, "id": 1, "company_id": 1, "company_name": 1, "company_priority": 1, "name": 1, "role": 1,
              "linkedin_url": 1, "match": 1, "business_email": 1, "business_phone": 1, "found_email": 1,
              "found_phone": 1, "stage": 1, "profile_checked": 1, "how_to_reach": 1}
    items = await db.prospect_contacts.find(query, fields).sort([("company_priority", 1), ("company_name", 1), ("name", 1)]).to_list(10000)
    return {"items": items, "total": len(items)}


@api_router.patch("/admin/prospect-contacts/{contact_id}")
async def update_prospect_contact(contact_id: str, payload: ContactUpdate, admin: str = Depends(get_current_admin)):
    changes = payload.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(status_code=422, detail="Nothing to update")
    changes.update({"updated_at": datetime.now(timezone.utc).isoformat(), "updated_by": admin})
    result = await db.prospect_contacts.update_one({"id": contact_id}, {"$set": changes})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    return await db.prospect_contacts.find_one({"id": contact_id}, {"_id": 0})


@api_router.post("/admin/prospects/import")
async def import_prospects(payload: ProspectImport, admin: str = Depends(get_current_admin)):
    """Upsert researched data. Only research fields are overwritten; pipeline
    fields are set on first insert and left alone afterwards."""
    now = datetime.now(timezone.utc).isoformat()
    priorities = {}
    contacts_by_company = defaultdict(lambda: [0, 0])
    for raw in payload.contacts:
        cid = _clean_text(raw.get("company_id"))[:120]
        contacts_by_company[cid][0] += 1
        contacts_by_company[cid][1] += str(raw.get("linkedin_url", "")).startswith("http")

    created = updated = 0
    for raw in payload.companies:
        pid = _clean_text(raw.get("id"))[:120]
        if not pid or not raw.get("name"):
            raise HTTPException(status_code=422, detail="Every company needs an id and a name")
        priority = str(raw.get("priority", "3"))[:1]
        priority = priority if priority in "12345" else "3"
        priorities[pid] = priority
        research = {f: _clean_text(raw.get(f)) for f in COMPANY_TEXT_FIELDS}
        research.update({
            "priority": priority,
            "based_in_area": bool(raw.get("based_in_area")),
            "sources": _clean_sources(raw.get("sources")),
            "contact_count": contacts_by_company[pid][0],
            "linkedin_count": contacts_by_company[pid][1],
            "research_updated_at": now,
        })
        # Priority is a judgement the admin may change; only seed it on insert.
        seed = {"priority": research.pop("priority"), "stage": "new", "notes": "", "next_action": "",
                "next_action_date": "", "owner": "", "activity": [], "created_at": now}
        result = await db.prospect_companies.update_one(
            {"id": pid}, {"$set": research, "$setOnInsert": {"id": pid, **seed}}, upsert=True,
        )
        created += bool(result.upserted_id)
        updated += not result.upserted_id

    contacts_written = 0
    for raw in payload.contacts:
        cid = _clean_text(raw.get("id"))[:160]
        company_id = _clean_text(raw.get("company_id"))[:120]
        if not cid or not raw.get("name") or not company_id:
            raise HTTPException(status_code=422, detail="Every contact needs an id, a name and a company_id")
        research = {f: _clean_text(raw.get(f)) for f in CONTACT_TEXT_FIELDS}
        research.update({"company_id": company_id, "company_priority": priorities.get(company_id, "3"),
                         "sources": _clean_sources(raw.get("sources")), "research_updated_at": now})
        seed = {"stage": "new", "user_notes": "", "profile_checked": False, "found_email": "",
                "found_phone": "", "created_at": now}
        await db.prospect_contacts.update_one({"id": cid}, {"$set": research, "$setOnInsert": {"id": cid, **seed}}, upsert=True)
        contacts_written += 1

    logger.info("Prospect import by %s: %d companies created, %d updated, %d contacts", admin, created, updated, contacts_written)
    return {"companies_created": created, "companies_updated": updated, "contacts": contacts_written}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', DEFAULT_CORS_ORIGINS).split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
