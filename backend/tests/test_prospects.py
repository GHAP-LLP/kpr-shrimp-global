from unittest.mock import AsyncMock, MagicMock

import pytest

import conftest
from conftest import fake_cursor


@pytest.fixture()
def admin(client, unique_ip):
    res = client.post(
        "/api/admin/login",
        json={"username": "admin", "password": conftest.TEST_ADMIN_PASSWORD},
        headers={"X-Forwarded-For": unique_ip},
    )
    assert res.status_code == 200
    return client


COMPANY = {"id": "acme-seafood", "name": "Acme Seafood", "priority": "1", "stage": "new", "activity": []}


@pytest.mark.parametrize("method,path", [
    ("get", "/api/admin/prospects"),
    ("get", "/api/admin/prospects/summary"),
    ("get", "/api/admin/prospects/acme-seafood"),
    ("patch", "/api/admin/prospects/acme-seafood"),
    ("post", "/api/admin/prospects/import"),
    ("get", "/api/admin/prospect-contacts"),
    ("patch", "/api/admin/prospect-contacts/x"),
])
def test_prospect_routes_require_auth(client, method, path):
    res = getattr(client, method)(path, **({"json": {}} if method != "get" else {}))
    assert res.status_code == 401


def test_list_prospects_escapes_search(admin, mock_db):
    mock_db.prospect_companies.find.return_value = fake_cursor([COMPANY])
    res = admin.get("/api/admin/prospects", params={"search": "a.*(b", "priority": "1"})
    assert res.status_code == 200
    assert res.json()["total"] == 1
    query = mock_db.prospect_companies.find.call_args.args[0]
    assert query["priority"] == "1"
    assert query["$or"][0]["name"]["$regex"] == r"a\.\*\(b"


def test_summary_counts(admin, mock_db):
    mock_db.prospect_companies.find.return_value = fake_cursor([
        {"priority": "1", "stage": "new", "prawn_status": "YES", "next_action_date": "2000-01-01"},
        {"priority": "2", "stage": "won", "prawn_status": "NO", "next_action_date": "2000-01-01", "source_type": "longlist"},
    ])
    mock_db.prospect_contacts.count_documents = AsyncMock(return_value=7)
    body = admin.get("/api/admin/prospects/summary").json()
    assert body["companies"] == 2
    assert body["researched"] == 1
    assert body["contacts"] == 7
    assert body["stocks_prawns"] == 1
    assert body["follow_ups_due"] == 1  # the won prospect is not "due"
    assert body["by_stage"] == {"new": 1, "won": 1}


def test_get_prospect_includes_contacts(admin, mock_db):
    mock_db.prospect_companies.find_one = AsyncMock(return_value=dict(COMPANY))
    mock_db.prospect_contacts.find.return_value = fake_cursor([
        {"id": "b", "name": "B", "match": "NOT FOUND"},
        {"id": "a", "name": "A", "match": "CONFIRMED"},
    ])
    body = admin.get("/api/admin/prospects/acme-seafood").json()
    assert [c["id"] for c in body["contacts"]] == ["a", "b"]


def test_get_prospect_404(admin, mock_db):
    assert admin.get("/api/admin/prospects/missing").status_code == 404


def test_update_prospect_validates(admin, mock_db):
    assert admin.patch("/api/admin/prospects/acme-seafood", json={"stage": "bogus"}).status_code == 422
    assert admin.patch("/api/admin/prospects/acme-seafood", json={"next_action_date": "18/11/2026"}).status_code == 422
    assert admin.patch("/api/admin/prospects/acme-seafood", json={"research": "x"}).status_code == 422
    assert admin.patch("/api/admin/prospects/acme-seafood", json={}).status_code == 422


def test_update_prospect_sets_pipeline_fields(admin, mock_db):
    mock_db.prospect_companies.find_one = AsyncMock(return_value=dict(COMPANY))
    res = admin.patch("/api/admin/prospects/acme-seafood", json={"stage": "meeting", "next_action_date": "2026-12-01"})
    assert res.status_code == 200
    update = mock_db.prospect_companies.update_one.await_args.args[1]["$set"]
    assert update["stage"] == "meeting"
    assert update["next_action_date"] == "2026-12-01"
    assert update["updated_by"] == "admin"


def test_outreach_activity_moves_new_prospect_to_contacted(admin, mock_db):
    mock_db.prospect_companies.find_one = AsyncMock(return_value=dict(COMPANY))
    res = admin.post("/api/admin/prospects/acme-seafood/activity", json={"kind": "call", "text": "Spoke to the owner"})
    assert res.status_code == 200
    update = mock_db.prospect_companies.update_one.await_args.args[1]
    assert update["$set"]["stage"] == "contacted"
    assert "last_contacted_at" in update["$set"]
    assert update["$push"]["activity"]["$each"][0]["text"] == "Spoke to the owner"


def test_note_activity_does_not_change_stage(admin, mock_db):
    mock_db.prospect_companies.find_one = AsyncMock(return_value=dict(COMPANY))
    admin.post("/api/admin/prospects/acme-seafood/activity", json={"kind": "note", "text": "Check halal"})
    update = mock_db.prospect_companies.update_one.await_args.args[1]
    assert "stage" not in update["$set"]
    assert "last_contacted_at" not in update["$set"]


def test_import_preserves_pipeline_fields(admin, mock_db):
    mock_db.prospect_companies.update_one = AsyncMock(return_value=MagicMock(upserted_id="new"))
    payload = {
        "companies": [{"id": "acme-seafood", "name": "Acme Seafood", "priority": "1", "sales_angle": "Lead with tempura",
                       "stage": "won", "$where": "evil"}],
        "contacts": [{"id": "acme-seafood--jo", "company_id": "acme-seafood", "name": "Jo Buyer",
                      "linkedin_url": "https://www.linkedin.com/in/jo", "user_notes": "should be ignored"}],
    }
    res = admin.post("/api/admin/prospects/import", json=payload)
    assert res.status_code == 200
    assert res.json() == {"companies_created": 1, "companies_updated": 0, "contacts": 1}

    filt, update = mock_db.prospect_companies.update_one.await_args.args[:2]
    assert filt == {"id": "acme-seafood"}
    assert update["$set"]["sales_angle"] == "Lead with tempura"
    assert update["$set"]["contact_count"] == 1 and update["$set"]["linkedin_count"] == 1
    assert "stage" not in update["$set"] and "$where" not in update["$set"]
    assert update["$setOnInsert"]["stage"] == "new"
    assert update["$setOnInsert"]["priority"] == "1"

    c_update = mock_db.prospect_contacts.update_one.await_args.args[1]
    assert c_update["$set"]["company_priority"] == "1"
    assert "user_notes" not in c_update["$set"]
    assert c_update["$setOnInsert"]["user_notes"] == ""


def test_import_rejects_company_without_id(admin, mock_db):
    res = admin.post("/api/admin/prospects/import", json={"companies": [{"name": "No id"}]})
    assert res.status_code == 422


def test_update_contact(admin, mock_db):
    mock_db.prospect_contacts.find_one = AsyncMock(return_value={"id": "x", "found_email": "jo@acme.example"})
    res = admin.patch("/api/admin/prospect-contacts/x", json={"found_email": "jo@acme.example", "profile_checked": True})
    assert res.status_code == 200
    update = mock_db.prospect_contacts.update_one.await_args.args[1]["$set"]
    assert update["profile_checked"] is True


def test_create_prospect(admin, mock_db):
    res = admin.post("/api/admin/prospects", json={"name": "New Fish Co", "town": "Aylesbury"})
    assert res.status_code == 200
    body = res.json()
    assert body["id"].startswith("new-fish-co-")
    assert body["stage"] == "new"
    mock_db.prospect_companies.insert_one.assert_awaited_once()


def test_market_leads_lists_billingsgate_traders(admin, mock_db):
    from conftest import fake_cursor
    mock_db.prospect_companies.find = MagicMock(return_value=fake_cursor([{"id": "bg-1", "name": "Fish Co", "google_rating": "4.5 (20)"}]))
    res = admin.get("/api/admin/market-leads")
    assert res.json()["items"][0]["google_rating"] == "4.5 (20)"
    assert mock_db.prospect_companies.find.call_args[0][0] == {"source_type": "billingsgate"}
    assert admin.get("/api/admin/market-leads?market=other").status_code == 422


def test_market_leads_requires_auth(client):
    assert client.get("/api/admin/market-leads").status_code == 401
