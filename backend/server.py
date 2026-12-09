import hashlib
import html
import logging
import os
import re
import secrets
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
from pymongo.errors import DuplicateKeyError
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

# Team access: ADMIN_USERNAME (above) is the owner and the only account that can
# manage access. Everyone else is a member in db.admin_users, invited by email,
# who sets their own password through a one-time link.
FRONTEND_BASE_URL = os.environ.get('FRONTEND_BASE_URL', 'https://iaquatic.com').rstrip('/')
SETUP_LINK_TTL_DAYS = 7
SETUP_LINK_RESEND_SECONDS = 60
MIN_PASSWORD_LENGTH = 10
# Checked against when the email is unknown, so a failed login takes the same
# time whether or not the account exists.
_DUMMY_PASSWORD_HASH = bcrypt.hashpw(b"timing-equaliser", bcrypt.gensalt()).decode()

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
        await db.admin_users.create_index("id", unique=True)
        await db.admin_users.create_index("email", unique=True)
        await db.admin_users.create_index("setup_tokens.hash")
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


def login_start_rate_limit(request: Request) -> None:
    _rate_limit(request, "login-start", limit=10)


def password_link_rate_limit(request: Request) -> None:
    _rate_limit(request, "password-link", limit=3)


def setup_rate_limit(request: Request) -> None:
    _rate_limit(request, "setup", limit=10)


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
    # The owner signs in with ADMIN_USERNAME; team members with their email.
    username: str = Field(max_length=200)
    password: str = Field(max_length=200)


class LoginStart(BaseModel):
    identifier: str = Field(min_length=1, max_length=200)


class PasswordLinkRequest(BaseModel):
    email: str = Field(min_length=3, max_length=200)


class SetupCheck(BaseModel):
    token: str = Field(min_length=10, max_length=200)


class SetupComplete(SetupCheck):
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=200)


class InviteCreate(BaseModel):
    email: EmailStr
    send_email: bool = True


class EnquiryStatusUpdate(BaseModel):
    status: Literal["new", "read", "responded", "archived"]


ENQUIRY_TYPES = Literal["sample_request", "contact", "document_request"]


# --- Admin auth helpers ---

def create_session_token(username: str, role: str = "owner", session_version: int = 0) -> str:
    payload = {
        "sub": username,
        "role": role,
        "sv": session_version,
        "exp": datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=SESSION_TTL_HOURS * 3600,
        path="/",
    )


async def get_current_session(admin_session: Optional[str] = Cookie(default=None)) -> dict:
    if not admin_session:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(admin_session, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    sub = payload.get("sub")
    # Tokens issued before team access existed carry no role; they were all the owner's.
    role = payload.get("role", "owner")
    if role == "owner":
        if sub != ADMIN_USERNAME:
            raise HTTPException(status_code=401, detail="Session expired or invalid")
        return {"username": sub, "role": "owner"}
    # Members are re-checked on every request, so removing access or resetting a
    # password ends their existing sessions immediately.
    user = await db.admin_users.find_one({"email": sub, "status": "active"}, {"_id": 0, "session_version": 1})
    if not user or user.get("session_version", 0) != payload.get("sv"):
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    return {"username": sub, "role": "member"}


async def get_current_admin(session: dict = Depends(get_current_session)) -> str:
    return session["username"]


async def require_owner(session: dict = Depends(get_current_session)) -> str:
    if session["role"] != "owner":
        raise HTTPException(status_code=403, detail="Only the account owner can manage access")
    return session["username"]


def _check_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _new_setup_token() -> tuple:
    """A one-time password-setup token. Only its hash is stored; the plain token
    exists only in the emailed link (as a URL fragment, so it never reaches server logs)."""
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    entry = {"hash": _hash_token(token), "expires_at": (now + timedelta(days=SETUP_LINK_TTL_DAYS)).isoformat()}
    return f"{FRONTEND_BASE_URL}/admin/setup#token={token}", entry


async def _issue_setup_link(user: dict) -> str:
    url, entry = _new_setup_token()
    # Keep the last few links valid so an emailed link and one the owner copied
    # don't cancel each other out; all of them die once a password is set.
    await db.admin_users.update_one(
        {"id": user["id"]},
        {"$push": {"setup_tokens": {"$each": [entry], "$slice": -5}},
         "$set": {"setup_sent_at": datetime.now(timezone.utc).isoformat()}},
    )
    return url


def _setup_link_recently_sent(user: dict) -> bool:
    sent = user.get("setup_sent_at")
    if not sent:
        return False
    return datetime.now(timezone.utc) - datetime.fromisoformat(sent) < timedelta(seconds=SETUP_LINK_RESEND_SECONDS)


async def _find_user_by_setup_token(token: str) -> Optional[dict]:
    hashed = _hash_token(token)
    user = await db.admin_users.find_one({"setup_tokens.hash": hashed}, {"_id": 0})
    if not user:
        return None
    now = datetime.now(timezone.utc)
    for entry in user.get("setup_tokens", []):
        if entry.get("hash") == hashed and datetime.fromisoformat(entry["expires_at"]) > now:
            return user
    return None


def email_configured() -> bool:
    return bool(RESEND_API_KEY and RESEND_FROM_EMAIL)


def send_email(to: str, subject: str, html_body: str) -> bool:
    if not email_configured():
        logger.warning("Email to %s skipped: Resend not configured", to)
        return False
    try:
        resp = requests.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {RESEND_API_KEY}"},
            json={"from": RESEND_FROM_EMAIL, "to": [to], "subject": subject, "html": html_body},
            timeout=10,
        )
        if resp.status_code >= 400:
            logger.error("Resend rejected email to %s: %s %s", to, resp.status_code, resp.text[:500])
            return False
        return True
    except Exception:
        logger.exception("Failed to send email to %s", to)
        return False


def send_setup_email(email: str, url: str, kind: str) -> None:
    link = html.escape(url, quote=True)
    if kind == "reset":
        subject = "Reset your Indo Aquatic admin password"
        intro = "We received a request to reset your password for the Indo Aquatic admin panel."
        action = "Choose a new password"
    else:
        subject = "Your access to the Indo Aquatic admin panel"
        intro = "You've been given access to the Indo Aquatic admin panel (enquiries and sales prospects)."
        action = "Create your password"
    body = (
        f'<p>Hello,</p><p>{intro}</p>'
        f'<p><a href="{link}" style="display:inline-block;padding:12px 20px;background:#C2410C;color:#fff;'
        f'text-decoration:none;border-radius:6px;font-weight:600">{action}</a></p>'
        f'<p>Or paste this link into your browser:<br>{link}</p>'
        f'<p>The link works for {SETUP_LINK_TTL_DAYS} days and can be used once. Afterwards, sign in at '
        f'{html.escape(FRONTEND_BASE_URL)}/admin/login with this email address and your password.</p>'
        f'<p>If you weren\'t expecting this email, you can ignore it.</p>'
    )
    send_email(email, subject, body)


def notify_admin_of_enquiry(kind: str, doc: dict) -> None:
    """Email notification via Resend. Runs as a BackgroundTask after the response
    is sent, so a slow Resend call cannot delay the submitter or block the event loop."""
    if not (RESEND_API_KEY and RESEND_FROM_EMAIL and ADMIN_NOTIFICATION_EMAIL):
        logger.warning("Enquiry %s stored but notification email skipped: Resend not configured", doc.get("id"))
        return
    skip_keys = ("id", "type", "status", "consent")
    lines = [
        f"<p><b>{html.escape(str(k))}:</b> {html.escape(str(v))}</p>"
        for k, v in doc.items()
        if k not in skip_keys
    ]
    send_email(
        ADMIN_NOTIFICATION_EMAIL,
        f"New {kind.replace('_', ' ')} enquiry — {doc.get('name', '')}",
        "".join(lines),
    )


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

@api_router.post("/admin/login/start", dependencies=[Depends(login_start_rate_limit)])
async def admin_login_start(payload: LoginStart, background_tasks: BackgroundTasks):
    """First step of sign-in. Someone who has been given access but hasn't set a
    password yet is emailed a link to create one; everyone else is asked for their
    password. Unknown emails get the same answer as real ones."""
    identifier = payload.identifier.strip()
    if identifier != ADMIN_USERNAME:
        user = await db.admin_users.find_one({"email": identifier.lower()}, {"_id": 0})
        if user and user.get("status") == "invited":
            if not _setup_link_recently_sent(user):
                url = await _issue_setup_link(user)
                background_tasks.add_task(send_setup_email, user["email"], url, "invite")
            return {"next": "check_email"}
    return {"next": "password"}


@api_router.post("/admin/login", dependencies=[Depends(login_rate_limit)])
async def admin_login(payload: AdminLogin, request: Request, response: Response):
    identifier = payload.username.strip()
    if identifier == ADMIN_USERNAME:
        try:
            valid = bcrypt.checkpw(payload.password.encode(), ADMIN_PASSWORD_HASH.encode())
        except ValueError:
            logger.error("ADMIN_PASSWORD_HASH is not a valid bcrypt hash — owner login is unusable until it is fixed")
            valid = False
        token = create_session_token(ADMIN_USERNAME, "owner") if valid else None
    else:
        user = await db.admin_users.find_one({"email": identifier.lower()}, {"_id": 0})
        hashed = user.get("password_hash") if user and user.get("status") == "active" else None
        valid = _check_password(payload.password, hashed or _DUMMY_PASSWORD_HASH) and bool(hashed)
        token = None
        if valid:
            await db.admin_users.update_one(
                {"id": user["id"]}, {"$set": {"last_login_at": datetime.now(timezone.utc).isoformat()}}
            )
            token = create_session_token(user["email"], "member", user.get("session_version", 0))
    if not token:
        logger.warning("Failed admin login attempt for %r from %s", identifier, _client_ip(request))
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    _set_session_cookie(response, token)
    return {"ok": True}


@api_router.post("/admin/password-link", dependencies=[Depends(password_link_rate_limit)])
async def admin_password_link(payload: PasswordLinkRequest, background_tasks: BackgroundTasks):
    """'Forgot password' for team members. Always answers the same way so it can't
    be used to find out which emails have access."""
    user = await db.admin_users.find_one({"email": payload.email.strip().lower()}, {"_id": 0})
    if user and not _setup_link_recently_sent(user):
        url = await _issue_setup_link(user)
        kind = "reset" if user.get("status") == "active" else "invite"
        background_tasks.add_task(send_setup_email, user["email"], url, kind)
    return {"ok": True}


@api_router.post("/admin/setup/check", dependencies=[Depends(setup_rate_limit)])
async def admin_setup_check(payload: SetupCheck):
    user = await _find_user_by_setup_token(payload.token)
    if not user:
        raise HTTPException(status_code=400, detail="This link has expired or has already been used.")
    return {"email": user["email"], "kind": "reset" if user.get("status") == "active" else "invite"}


@api_router.post("/admin/setup", dependencies=[Depends(setup_rate_limit)])
async def admin_setup(payload: SetupComplete, response: Response):
    user = await _find_user_by_setup_token(payload.token)
    if not user:
        raise HTTPException(status_code=400, detail="This link has expired or has already been used.")
    now = datetime.now(timezone.utc).isoformat()
    session_version = user.get("session_version", 0) + 1
    changes = {
        "password_hash": bcrypt.hashpw(payload.password.encode(), bcrypt.gensalt()).decode(),
        "status": "active",
        "session_version": session_version,
        "last_login_at": now,
        "password_set_at": now,
    }
    if not user.get("activated_at"):
        changes["activated_at"] = now
    await db.admin_users.update_one({"id": user["id"]}, {"$set": changes, "$unset": {"setup_tokens": ""}})
    logger.info("Admin password set for %s", user["email"])
    _set_session_cookie(response, create_session_token(user["email"], "member", session_version))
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
async def admin_me(session: dict = Depends(get_current_session)):
    return session


# --- Team access (owner only) ---

USER_PUBLIC_FIELDS = ("id", "email", "role", "status", "invited_by", "invited_at", "activated_at",
                      "last_login_at", "setup_sent_at")


def _public_user(user: dict) -> dict:
    return {k: user.get(k) for k in USER_PUBLIC_FIELDS}


@api_router.get("/admin/users")
async def list_admin_users(owner: str = Depends(require_owner)):
    users = await db.admin_users.find({}, {"_id": 0, "password_hash": 0, "setup_tokens": 0}).sort("invited_at", 1).to_list(500)
    return {"owner": ADMIN_USERNAME, "users": [_public_user(u) for u in users], "email_configured": email_configured()}


@api_router.post("/admin/users")
async def invite_admin_user(payload: InviteCreate, background_tasks: BackgroundTasks, owner: str = Depends(require_owner)):
    email = str(payload.email).strip().lower()
    url, entry = _new_setup_token()
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": uuid.uuid4().hex, "email": email, "role": "member", "status": "invited",
        "invited_by": owner, "invited_at": now, "session_version": 0,
        "setup_tokens": [entry], "setup_sent_at": now if payload.send_email else None,
    }
    try:
        await db.admin_users.insert_one(dict(doc))
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="That email already has access.")
    emailed = payload.send_email and email_configured()
    if emailed:
        background_tasks.add_task(send_setup_email, email, url, "invite")
    logger.info("Admin access granted to %s by %s", email, owner)
    return {"user": _public_user(doc), "setup_url": url, "email_sent": emailed}


@api_router.post("/admin/users/{user_id}/link")
async def resend_admin_user_link(user_id: str, background_tasks: BackgroundTasks, send_email: bool = True,
                                 owner: str = Depends(require_owner)):
    user = await db.admin_users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    url = await _issue_setup_link(user)
    emailed = send_email and email_configured()
    if emailed:
        kind = "reset" if user.get("status") == "active" else "invite"
        background_tasks.add_task(send_setup_email, user["email"], url, kind)
    return {"setup_url": url, "email_sent": emailed}


@api_router.delete("/admin/users/{user_id}")
async def remove_admin_user(user_id: str, owner: str = Depends(require_owner)):
    result = await db.admin_users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    logger.info("Admin access %s removed by %s", user_id, owner)
    return {"ok": True}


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


class EnquiryBulkDelete(BaseModel):
    ids: List[str] = Field(min_length=1, max_length=100)


# Deleting is permanent and owner-only: team members can triage (status) but not remove leads.
@api_router.delete("/admin/enquiries/{enquiry_id}")
async def delete_enquiry(enquiry_id: str, owner: str = Depends(require_owner)):
    result = await db.enquiries.delete_one({"id": enquiry_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    logger.info("Enquiry %s deleted by %s", enquiry_id, owner)
    return {"ok": True, "deleted": 1}


@api_router.post("/admin/enquiries/delete")
async def delete_enquiries(payload: EnquiryBulkDelete, owner: str = Depends(require_owner)):
    ids = [i for i in payload.ids if isinstance(i, str) and len(i) <= 100]
    result = await db.enquiries.delete_many({"id": {"$in": ids}})
    logger.info("%d enquiries deleted by %s", result.deleted_count, owner)
    return {"ok": True, "deleted": result.deleted_count}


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
    "source_type", "google_rating",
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
        "researched": sum(1 for c in companies if c.get("source_type") not in ("longlist", "billingsgate")),
        "billingsgate": sum(1 for c in companies if c.get("source_type") == "billingsgate"),
        "contacts": contacts_total,
        "stocks_prawns": prawns,
        "follow_ups_due": due,
        "by_stage": by_stage,
        "by_priority": by_priority,
    }


# Market traders (e.g. Billingsgate) are prospects too, so they share the pipeline
# fields and detail page, but their tab needs the card fields in one call.
MARKET_LEAD_FIELDS = {
    "_id": 0, "id": 1, "name": 1, "address": 1, "postcode": 1, "phone": 1, "general_email": 1,
    "website": 1, "food_hygiene_rating": 1, "google_rating": 1, "what_they_sell": 1,
    "prawn_status": 1, "frozen_prawn_evidence": 1, "customers_served": 1, "opening_hours": 1,
    "red_flags": 1, "stage": 1, "priority": 1, "next_action": 1, "next_action_date": 1,
    "last_contacted_at": 1, "segment": 1,
}


@api_router.get("/admin/market-leads")
async def list_market_leads(
    market: Literal["billingsgate"] = "billingsgate",
    admin: str = Depends(get_current_admin),
):
    items = await db.prospect_companies.find({"source_type": market}, MARKET_LEAD_FIELDS).sort("name", 1).to_list(1000)
    return {"items": items, "total": len(items)}


@api_router.get("/admin/prospects")
async def list_prospects(
    search: Optional[str] = Query(None, max_length=100),
    priority: Optional[PROSPECT_PRIORITIES] = None,
    stage: Optional[PROSPECT_STAGES] = None,
    prawn: Optional[Literal["YES", "NO", "UNKNOWN"]] = None,
    segment: Optional[str] = Query(None, max_length=200),
    source_type: Optional[Literal["researched", "longlist", "billingsgate"]] = None,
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
