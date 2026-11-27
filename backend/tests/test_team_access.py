from unittest.mock import AsyncMock, MagicMock

import bcrypt
import pytest
from pymongo.errors import DuplicateKeyError

import conftest
import server

MEMBER_PASSWORD = "member-password-123"


def headers(ip):
    return {"X-Forwarded-For": ip}


def login_owner(client, ip):
    res = client.post("/api/admin/login", json={"username": "admin", "password": conftest.TEST_ADMIN_PASSWORD}, headers=headers(ip))
    assert res.status_code == 200


def active_member(**extra):
    return {
        "id": "u1", "email": "simon@iaquatic.com", "role": "member", "status": "active",
        "password_hash": bcrypt.hashpw(MEMBER_PASSWORD.encode(), bcrypt.gensalt(rounds=4)).decode(),
        "session_version": 3, **extra,
    }


def invited_member(**extra):
    return {"id": "u2", "email": "omar@iaquatic.com", "role": "member", "status": "invited", "session_version": 0, **extra}


@pytest.fixture()
def no_email(monkeypatch):
    sent = []
    monkeypatch.setattr(server, "send_setup_email", lambda *a: sent.append(a))
    monkeypatch.setattr(server, "RESEND_API_KEY", "key")
    monkeypatch.setattr(server, "RESEND_FROM_EMAIL", "noreply@iaquatic.com")
    return sent


def test_login_start_invited_member_gets_setup_email(client, mock_db, unique_ip, no_email):
    mock_db.admin_users.find_one = AsyncMock(return_value=invited_member())
    res = client.post("/api/admin/login/start", json={"identifier": " Omar@iaquatic.com "}, headers=headers(unique_ip))
    assert res.json() == {"next": "check_email"}
    assert mock_db.admin_users.find_one.call_args[0][0] == {"email": "omar@iaquatic.com"}
    assert no_email[0][0] == "omar@iaquatic.com"
    assert "/admin/setup#token=" in no_email[0][1]


def test_login_start_does_not_spam_setup_emails(client, mock_db, unique_ip, no_email):
    from datetime import datetime, timezone
    mock_db.admin_users.find_one = AsyncMock(return_value=invited_member(setup_sent_at=datetime.now(timezone.utc).isoformat()))
    res = client.post("/api/admin/login/start", json={"identifier": "omar@iaquatic.com"}, headers=headers(unique_ip))
    assert res.json() == {"next": "check_email"}
    assert no_email == []


@pytest.mark.parametrize("found", [None, "active"])
def test_login_start_asks_for_password_otherwise(client, mock_db, unique_ip, found, no_email):
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member() if found else None)
    res = client.post("/api/admin/login/start", json={"identifier": "someone@example.com"}, headers=headers(unique_ip))
    assert res.json() == {"next": "password"}
    assert no_email == []


def test_member_login_and_session(client, mock_db, unique_ip):
    member = active_member()
    mock_db.admin_users.find_one = AsyncMock(return_value=member)
    res = client.post("/api/admin/login", json={"username": "Simon@iaquatic.com", "password": MEMBER_PASSWORD}, headers=headers(unique_ip))
    assert res.status_code == 200
    me = client.get("/api/admin/me")
    assert me.json() == {"username": "simon@iaquatic.com", "role": "member"}
    # Members can use the CRM...
    assert client.get("/api/admin/prospects").status_code == 200
    # ...but not access management.
    assert client.get("/api/admin/users").status_code == 403
    assert client.post("/api/admin/users", json={"email": "x@example.com"}).status_code == 403
    assert client.delete("/api/admin/users/u2").status_code == 403


def test_member_wrong_password(client, mock_db, unique_ip):
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member())
    res = client.post("/api/admin/login", json={"username": "simon@iaquatic.com", "password": "nope-nope-nope"}, headers=headers(unique_ip))
    assert res.status_code == 401


def test_invited_member_cannot_log_in_without_password(client, mock_db, unique_ip):
    mock_db.admin_users.find_one = AsyncMock(return_value=invited_member())
    res = client.post("/api/admin/login", json={"username": "omar@iaquatic.com", "password": "anything-at-all"}, headers=headers(unique_ip))
    assert res.status_code == 401


def test_removed_member_session_is_rejected(client, mock_db, unique_ip):
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member())
    client.post("/api/admin/login", json={"username": "simon@iaquatic.com", "password": MEMBER_PASSWORD}, headers=headers(unique_ip))
    mock_db.admin_users.find_one = AsyncMock(return_value=None)
    assert client.get("/api/admin/me").status_code == 401


def test_password_reset_ends_old_sessions(client, mock_db, unique_ip):
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member())
    client.post("/api/admin/login", json={"username": "simon@iaquatic.com", "password": MEMBER_PASSWORD}, headers=headers(unique_ip))
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member(session_version=4))
    assert client.get("/api/admin/me").status_code == 401


def test_setup_sets_password_and_logs_in(client, mock_db, unique_ip):
    url, entry = server._new_setup_token()
    token = url.split("#token=")[1]
    user = invited_member(setup_tokens=[entry])
    mock_db.admin_users.find_one = AsyncMock(return_value=user)
    check = client.post("/api/admin/setup/check", json={"token": token}, headers=headers(unique_ip))
    assert check.json() == {"email": "omar@iaquatic.com", "kind": "invite"}

    res = client.post("/api/admin/setup", json={"token": token, "password": "a-good-password"}, headers=headers(unique_ip))
    assert res.status_code == 200
    update = mock_db.admin_users.update_one.call_args[0][1]
    assert update["$set"]["status"] == "active"
    assert update["$set"]["session_version"] == 1
    assert bcrypt.checkpw(b"a-good-password", update["$set"]["password_hash"].encode())
    assert update["$unset"] == {"setup_tokens": ""}
    # Stored token is a hash, never the token itself.
    assert entry["hash"] != token

    mock_db.admin_users.find_one = AsyncMock(return_value={**user, "status": "active", "session_version": 1})
    assert client.get("/api/admin/me").json()["role"] == "member"


def test_setup_rejects_short_password(client, mock_db, unique_ip):
    url, entry = server._new_setup_token()
    mock_db.admin_users.find_one = AsyncMock(return_value=invited_member(setup_tokens=[entry]))
    res = client.post("/api/admin/setup", json={"token": url.split("#token=")[1], "password": "short"}, headers=headers(unique_ip))
    assert res.status_code == 422


def test_setup_rejects_expired_token(client, mock_db, unique_ip):
    url, entry = server._new_setup_token()
    entry["expires_at"] = "2020-01-01T00:00:00+00:00"
    mock_db.admin_users.find_one = AsyncMock(return_value=invited_member(setup_tokens=[entry]))
    res = client.post("/api/admin/setup/check", json={"token": url.split("#token=")[1]}, headers=headers(unique_ip))
    assert res.status_code == 400


def test_password_link_same_answer_for_unknown_email(client, mock_db, unique_ip, no_email):
    res = client.post("/api/admin/password-link", json={"email": "nobody@example.com"}, headers=headers(unique_ip))
    assert res.json() == {"ok": True}
    assert no_email == []
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member())
    res = client.post("/api/admin/password-link", json={"email": "simon@iaquatic.com"}, headers=headers(unique_ip))
    assert res.json() == {"ok": True}
    assert no_email[0][2] == "reset"


def test_owner_invites_member(client, mock_db, unique_ip, no_email):
    login_owner(client, unique_ip)
    res = client.post("/api/admin/users", json={"email": "Simon@IAQUATIC.com"})
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["email"] == "simon@iaquatic.com"
    assert body["user"]["status"] == "invited"
    assert body["email_sent"] is True
    assert "/admin/setup#token=" in body["setup_url"]
    inserted = mock_db.admin_users.insert_one.call_args[0][0]
    assert "password_hash" not in inserted
    assert no_email[0][0] == "simon@iaquatic.com"


def test_owner_invite_without_email(client, mock_db, unique_ip, no_email):
    login_owner(client, unique_ip)
    res = client.post("/api/admin/users", json={"email": "omar@iaquatic.com", "send_email": False})
    assert res.json()["email_sent"] is False
    assert no_email == []


def test_duplicate_invite_conflicts(client, mock_db, unique_ip):
    login_owner(client, unique_ip)
    mock_db.admin_users.insert_one = AsyncMock(side_effect=DuplicateKeyError("dup"))
    assert client.post("/api/admin/users", json={"email": "simon@iaquatic.com"}).status_code == 409


def test_owner_lists_users_without_secrets(client, mock_db, unique_ip):
    login_owner(client, unique_ip)
    mock_db.admin_users.find = MagicMock(return_value=conftest.fake_cursor([active_member()]))
    body = client.get("/api/admin/users").json()
    assert body["users"][0]["email"] == "simon@iaquatic.com"
    assert "password_hash" not in body["users"][0]
    assert body["owner"] == "admin"


def test_owner_removes_user(client, mock_db, unique_ip):
    login_owner(client, unique_ip)
    assert client.delete("/api/admin/users/u1").status_code == 200
    mock_db.admin_users.delete_one = AsyncMock(return_value=MagicMock(deleted_count=0))
    assert client.delete("/api/admin/users/u1").status_code == 404


def test_legacy_owner_token_still_works(client, mock_db):
    import jwt
    from datetime import datetime, timedelta, timezone
    token = jwt.encode({"sub": "admin", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, server.JWT_SECRET, algorithm="HS256")
    client.cookies.set("admin_session", token)
    assert client.get("/api/admin/me").json() == {"username": "admin", "role": "owner"}


def test_owner_deletes_enquiry(client, mock_db, unique_ip):
    login_owner(client, unique_ip)
    assert client.delete("/api/admin/enquiries/e1").json() == {"ok": True, "deleted": 1}
    assert mock_db.enquiries.delete_one.call_args[0][0] == {"id": "e1"}
    mock_db.enquiries.delete_one = AsyncMock(return_value=MagicMock(deleted_count=0))
    assert client.delete("/api/admin/enquiries/e1").status_code == 404


def test_owner_bulk_deletes_enquiries(client, mock_db, unique_ip):
    login_owner(client, unique_ip)
    res = client.post("/api/admin/enquiries/delete", json={"ids": ["e1", "e2"]})
    assert res.json() == {"ok": True, "deleted": 2}
    assert mock_db.enquiries.delete_many.call_args[0][0] == {"id": {"$in": ["e1", "e2"]}}
    assert client.post("/api/admin/enquiries/delete", json={"ids": []}).status_code == 422


def test_member_cannot_delete_enquiries(client, mock_db, unique_ip):
    mock_db.admin_users.find_one = AsyncMock(return_value=active_member())
    client.post("/api/admin/login", json={"username": "simon@iaquatic.com", "password": MEMBER_PASSWORD}, headers=headers(unique_ip))
    assert client.delete("/api/admin/enquiries/e1").status_code == 403
    assert client.post("/api/admin/enquiries/delete", json={"ids": ["e1"]}).status_code == 403
    mock_db.enquiries.delete_one.assert_not_called()
    mock_db.enquiries.delete_many.assert_not_called()


def test_delete_enquiry_requires_auth(client, mock_db):
    assert client.delete("/api/admin/enquiries/e1").status_code == 401
