import os
import uuid
from datetime import datetime, timedelta, timezone

import pytest
import requests
from pymongo import MongoClient

# Conversation enhancements regression coverage
# Attachments (image/PDF), follow-up create/toggle, unread/read behavior

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME")


@pytest.fixture(scope="session")
def api_base_url():
    if not BASE_URL:
        pytest.skip("REACT_APP_BACKEND_URL is not set")
    return BASE_URL.rstrip("/")


@pytest.fixture(scope="session")
def mongo_db():
    if not MONGO_URL or not DB_NAME:
        pytest.skip("MONGO_URL or DB_NAME missing")
    client = MongoClient(MONGO_URL)
    try:
        yield client[DB_NAME]
    finally:
        client.close()


def _register(role: str, api_base_url: str):
    suffix = uuid.uuid4().hex[:8]
    identity = {
        "name": f"TEST {role} {suffix}",
        "email": f"test_{role}_{suffix}@example.com",
        "password": "TestPass123!",
        "role": role,
    }
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    response = session.post(f"{api_base_url}/api/auth/register", json=identity, timeout=30)
    assert response.status_code == 200, response.text
    return session, identity, response.json()


def _save_homeowner_profile(api_base_url: str, session: requests.Session, identity: dict):
    payload = {
        "full_name": identity["name"],
        "email": identity["email"],
        "phone": "555-010-1000",
        "property_address": "621 N Akard St, Dallas, TX",
        "city": "Dallas",
        "region": "Texas",
        "country": "US",
        "property_type": "Single-family home",
        "budget_range": "$12k-$20k",
        "urgency": "Within 30 days",
        "preferred_material": "Asphalt Shingle",
        "financing_needed": False,
        "insurance_claim": False,
        "timeline": "Need quotes this week",
        "notes": "TEST profile",
    }
    response = session.put(f"{api_base_url}/api/profile/homeowner", json=payload, timeout=30)
    assert response.status_code == 200, response.text
    return response.json()


def _save_contractor_profile(api_base_url: str, session: requests.Session, identity: dict):
    payload = {
        "company_name": f"TEST Roofing {uuid.uuid4().hex[:6]}",
        "contact_name": identity["name"],
        "email": identity["email"],
        "phone": "555-010-2000",
        "website": "https://example.test",
        "service_areas": [{"country": "US", "regions": ["Texas"]}],
        "materials": ["Asphalt Shingle", "Metal"],
        "specialty": "Residential reroofing",
        "crew_size": 4,
        "monthly_capacity": 20,
        "financing_supported": True,
        "certifications": ["TEST Cert"],
        "value_props": ["TEST Fast response"],
    }
    response = session.put(f"{api_base_url}/api/profile/contractor", json=payload, timeout=30)
    assert response.status_code == 200, response.text
    return response.json()


def _create_measurement_and_quote(api_base_url: str, session: requests.Session, homeowner_profile_id: str):
    measurement_payload = {
        "homeowner_profile_id": homeowner_profile_id,
        "project_name": "TEST Roof Project",
        "address": "621 N Akard St, Dallas, TX",
        "city": "Dallas",
        "region": "Texas",
        "country": "US",
        "roof_pitch": "8/12",
        "structure_count": 1,
        "points": [
            {"lat": 32.7832, "lng": -96.8067},
            {"lat": 32.78323, "lng": -96.8066},
            {"lat": 32.78313, "lng": -96.8065},
        ],
    }
    measurement_response = session.post(
        f"{api_base_url}/api/measurements", json=measurement_payload, timeout=30
    )
    assert measurement_response.status_code == 200, measurement_response.text
    measurement = measurement_response.json()

    quote_payload = {
        "homeowner_profile_id": homeowner_profile_id,
        "measurement_id": measurement["id"],
        "desired_timeline": "Need quotes this week",
        "preferred_material": "Asphalt Shingle",
        "urgency": "Within 30 days",
        "budget_range": "$12k-$20k",
        "financing_needed": False,
        "package_id": "homeowner_standard_match",
        "notes": "TEST quote",
    }
    quote_response = session.post(f"{api_base_url}/api/quotes", json=quote_payload, timeout=30)
    assert quote_response.status_code == 200, quote_response.text
    return quote_response.json()


@pytest.fixture
def paid_conversation(api_base_url, mongo_db):
    homeowner_session, homeowner_identity, homeowner_user = _register("homeowner", api_base_url)
    contractor_session, contractor_identity, _ = _register("contractor", api_base_url)

    homeowner_profile = _save_homeowner_profile(api_base_url, homeowner_session, homeowner_identity)
    contractor_profile = _save_contractor_profile(api_base_url, contractor_session, contractor_identity)
    quote = _create_measurement_and_quote(api_base_url, homeowner_session, homeowner_profile["id"])

    mongo_db.quote_requests.update_one(
        {"id": quote["id"]},
        {
            "$set": {
                "payment_status": "paid",
                "status": "matched",
                "matches": [
                    {
                        "contractor_id": contractor_profile["id"],
                        "contractor_name": contractor_identity["name"],
                        "region": "Texas",
                        "match_score": 95,
                        "specialty": "Residential reroofing",
                        "response_sla": "Same-day",
                        "monthly_plan": "contractor_monthly_core",
                        "message_ready": True,
                        "average_rating": 4.9,
                        "review_count": 17,
                        "insured_verified": True,
                        "gallery_preview": [],
                        "review_highlights": [],
                    }
                ],
            }
        },
    )

    start = homeowner_session.post(
        f"{api_base_url}/api/conversations",
        json={
            "contractor_id": contractor_profile["id"],
            "quote_id": quote["id"],
            "subject": "TEST conversation enhancements",
            "initial_message": "First homeowner message",
        },
        timeout=30,
    )
    assert start.status_code == 200, start.text
    conversation = start.json()

    return {
        "homeowner_session": homeowner_session,
        "contractor_session": contractor_session,
        "homeowner_user": homeowner_user,
        "conversation_id": conversation["id"],
    }


def test_message_attachments_image_and_pdf_are_saved(api_base_url, paid_conversation):
    contractor_session = paid_conversation["contractor_session"]
    conversation_id = paid_conversation["conversation_id"]

    response = contractor_session.post(
        f"{api_base_url}/api/conversations/{conversation_id}/messages",
        json={
            "content": "Attached proposal docs",
            "attachments": [
                {
                    "file_name": "roof.png",
                    "mime_type": "image/png",
                    "size_bytes": 1024,
                    "data_url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ",
                },
                {
                    "file_name": "estimate.pdf",
                    "mime_type": "application/pdf",
                    "size_bytes": 2048,
                    "data_url": "data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp",
                },
            ],
        },
        timeout=30,
    )
    assert response.status_code == 200, response.text
    message = response.json()
    assert message["sender_role"] == "contractor"
    assert len(message["attachments"]) == 2
    assert message["attachments"][0]["mime_type"] == "image/png"
    assert message["attachments"][1]["mime_type"] == "application/pdf"

    thread_response = contractor_session.get(
        f"{api_base_url}/api/conversations/{conversation_id}", timeout=30
    )
    assert thread_response.status_code == 200, thread_response.text
    thread = thread_response.json()
    assert thread["conversation"]["has_attachments"] is True


def test_message_attachments_reject_unsupported_mime(api_base_url, paid_conversation):
    contractor_session = paid_conversation["contractor_session"]
    conversation_id = paid_conversation["conversation_id"]

    response = contractor_session.post(
        f"{api_base_url}/api/conversations/{conversation_id}/messages",
        json={
            "content": "bad file",
            "attachments": [
                {
                    "file_name": "script.js",
                    "mime_type": "application/javascript",
                    "size_bytes": 100,
                    "data_url": "data:application/javascript;base64,YWxlcnQoMSk=",
                }
            ],
        },
        timeout=30,
    )
    assert response.status_code == 400
    assert "Only images and PDFs are allowed" in response.text


def test_follow_up_create_and_toggle(api_base_url, paid_conversation):
    homeowner_session = paid_conversation["homeowner_session"]
    conversation_id = paid_conversation["conversation_id"]
    due_at = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()

    create_response = homeowner_session.post(
        f"{api_base_url}/api/conversations/{conversation_id}/follow-ups",
        json={
            "title": "Send insurance docs",
            "due_at": due_at,
            "note": "Need by end of week",
            "assignee_role": "contractor",
        },
        timeout=30,
    )
    assert create_response.status_code == 200, create_response.text
    follow_up = create_response.json()
    assert follow_up["title"] == "Send insurance docs"
    assert follow_up["status"] == "open"

    toggle_response = homeowner_session.post(
        f"{api_base_url}/api/conversations/{conversation_id}/follow-ups/{follow_up['id']}/toggle",
        timeout=30,
    )
    assert toggle_response.status_code == 200, toggle_response.text
    assert toggle_response.json()["status"] == "updated"

    thread_response = homeowner_session.get(
        f"{api_base_url}/api/conversations/{conversation_id}", timeout=30
    )
    assert thread_response.status_code == 200, thread_response.text
    thread = thread_response.json()
    toggled = [item for item in thread["conversation"].get("follow_ups", []) if item["id"] == follow_up["id"]]
    assert len(toggled) == 1
    assert toggled[0]["status"] == "done"


def test_unread_counts_increment_and_reset_on_open(api_base_url, paid_conversation):
    homeowner_session = paid_conversation["homeowner_session"]
    contractor_session = paid_conversation["contractor_session"]
    conversation_id = paid_conversation["conversation_id"]

    contractor_list_before = contractor_session.get(f"{api_base_url}/api/conversations", timeout=30)
    assert contractor_list_before.status_code == 200
    contractor_item_before = contractor_list_before.json()["items"][0]
    assert contractor_item_before["unread_contractor_count"] >= 1

    contractor_open = contractor_session.get(
        f"{api_base_url}/api/conversations/{conversation_id}", timeout=30
    )
    assert contractor_open.status_code == 200
    assert contractor_open.json()["conversation"]["unread_contractor_count"] == 0

    contractor_reply = contractor_session.post(
        f"{api_base_url}/api/conversations/{conversation_id}/messages",
        json={"content": "Following up from contractor side"},
        timeout=30,
    )
    assert contractor_reply.status_code == 200, contractor_reply.text

    homeowner_list = homeowner_session.get(f"{api_base_url}/api/conversations", timeout=30)
    assert homeowner_list.status_code == 200
    homeowner_item = homeowner_list.json()["items"][0]
    assert homeowner_item["unread_homeowner_count"] >= 1

    homeowner_open = homeowner_session.get(
        f"{api_base_url}/api/conversations/{conversation_id}", timeout=30
    )
    assert homeowner_open.status_code == 200
    assert homeowner_open.json()["conversation"]["unread_homeowner_count"] == 0
