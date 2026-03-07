import os
import uuid

import pytest
import requests
from pymongo import MongoClient

# Auth + protected route coverage
# Homeowner/contractor profile, measurement, quote, and messaging gate enforcement

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME")


def _new_identity(role: str) -> dict:
    suffix = uuid.uuid4().hex[:8]
    return {
        "name": f"TEST {role.capitalize()} {suffix}",
        "email": f"test_{role}_{suffix}@example.com",
        "password": "TestPass123!",
        "role": role,
    }


@pytest.fixture(scope="session")
def api_base_url():
    if not BASE_URL:
        pytest.skip("REACT_APP_BACKEND_URL is not set")
    return BASE_URL.rstrip("/")


@pytest.fixture
def homeowner_client(api_base_url):
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    identity = _new_identity("homeowner")

    response = session.post(f"{api_base_url}/api/auth/register", json=identity, timeout=30)
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["role"] == "homeowner"
    assert data["email"] == identity["email"]
    return {"session": session, "identity": identity, "user": data}


@pytest.fixture
def contractor_client(api_base_url):
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    identity = _new_identity("contractor")

    response = session.post(f"{api_base_url}/api/auth/register", json=identity, timeout=30)
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["role"] == "contractor"
    assert data["email"] == identity["email"]
    return {"session": session, "identity": identity, "user": data}


@pytest.fixture
def mongo_db():
    if not MONGO_URL or not DB_NAME:
        pytest.skip("MONGO_URL or DB_NAME missing; cannot run DB-assisted gate test")
    client = MongoClient(MONGO_URL)
    try:
        yield client[DB_NAME]
    finally:
        client.close()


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
    profile = response.json()
    assert profile["email"] == identity["email"]
    return profile


def _save_contractor_profile(api_base_url: str, session: requests.Session, identity: dict):
    payload = {
        "company_name": f"TEST Roofing {uuid.uuid4().hex[:6]}",
        "contact_name": identity["name"],
        "email": identity["email"],
        "phone": "555-010-2000",
        "website": "https://example.test",
        "service_areas": [{"country": "US", "regions": ["Texas", "Oklahoma"]}],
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
    profile = response.json()
    assert profile["email"] == identity["email"]
    return profile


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
            {"lat": 32.7831, "lng": -96.80668},
        ],
    }
    measurement_response = session.post(
        f"{api_base_url}/api/measurements", json=measurement_payload, timeout=30
    )
    assert measurement_response.status_code == 200, measurement_response.text
    measurement = measurement_response.json()
    assert measurement["area_sqft"] > 0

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
    quote = quote_response.json()
    assert quote["homeowner_profile_id"] == homeowner_profile_id
    assert isinstance(quote.get("matches"), list)
    return quote


def test_auth_me_and_logout_flow(api_base_url, homeowner_client):
    session = homeowner_client["session"]

    me_response = session.get(f"{api_base_url}/api/auth/me", timeout=30)
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["email"] == homeowner_client["identity"]["email"]
    assert me_data["role"] == "homeowner"

    logout_response = session.post(f"{api_base_url}/api/auth/logout", timeout=30)
    assert logout_response.status_code == 200
    assert logout_response.json()["status"] == "logged_out"

    me_after_logout = session.get(f"{api_base_url}/api/auth/me", timeout=30)
    assert me_after_logout.status_code == 401


def test_protected_profile_requires_auth(api_base_url):
    session = requests.Session()
    response = session.get(f"{api_base_url}/api/profile/homeowner", timeout=30)
    assert response.status_code == 401
    assert "Authentication required" in response.text


def test_role_based_profile_access_restrictions(api_base_url, homeowner_client, contractor_client):
    homeowner_session = homeowner_client["session"]
    contractor_session = contractor_client["session"]

    homeowner_forbidden = contractor_session.get(f"{api_base_url}/api/profile/homeowner", timeout=30)
    assert homeowner_forbidden.status_code == 403

    contractor_forbidden = homeowner_session.get(f"{api_base_url}/api/profile/contractor", timeout=30)
    assert contractor_forbidden.status_code == 403


def test_unpaid_quote_cannot_start_conversation(api_base_url, homeowner_client):
    session = homeowner_client["session"]
    identity = homeowner_client["identity"]
    profile = _save_homeowner_profile(api_base_url, session, identity)
    quote = _create_measurement_and_quote(api_base_url, session, profile["id"])

    assert len(quote["matches"]) > 0
    contractor_id = quote["matches"][0]["contractor_id"]

    response = session.post(
        f"{api_base_url}/api/conversations",
        json={
            "contractor_id": contractor_id,
            "quote_id": quote["id"],
            "subject": "TEST unpaid gate",
            "initial_message": "Can we discuss my roof?",
        },
        timeout=30,
    )
    assert response.status_code == 403
    assert "match fee" in response.text


def test_contractor_cannot_initiate_conversation(api_base_url, contractor_client):
    session = contractor_client["session"]
    _save_contractor_profile(api_base_url, session, contractor_client["identity"])

    response = session.post(
        f"{api_base_url}/api/conversations",
        json={
            "contractor_id": "con_fake",
            "quote_id": "quote_fake",
            "subject": "Not allowed",
            "initial_message": "Contractor trying to start thread",
        },
        timeout=30,
    )
    assert response.status_code == 403


def test_paid_quote_allows_homeowner_start_and_contractor_reply(
    api_base_url,
    homeowner_client,
    contractor_client,
    mongo_db,
):
    homeowner_session = homeowner_client["session"]
    contractor_session = contractor_client["session"]

    _save_contractor_profile(api_base_url, contractor_session, contractor_client["identity"])
    homeowner_profile = _save_homeowner_profile(api_base_url, homeowner_session, homeowner_client["identity"])
    quote = _create_measurement_and_quote(api_base_url, homeowner_session, homeowner_profile["id"])

    workspace_response = contractor_session.get(f"{api_base_url}/api/profile/contractor", timeout=30)
    assert workspace_response.status_code == 200, workspace_response.text
    contractor_profile_id = workspace_response.json()["profile"]["id"]

    mongo_db.quote_requests.update_one(
        {"id": quote["id"]},
        {
            "$set": {
                "payment_status": "paid",
                "status": "matched",
                "matches": [
                    {
                        "contractor_id": contractor_profile_id,
                        "contractor_name": contractor_client["identity"]["name"],
                        "region": "Texas",
                        "match_score": 95,
                        "specialty": "Residential reroofing",
                        "response_sla": "Same-day",
                        "monthly_plan": "contractor_monthly_core",
                        "message_ready": True,
                    }
                ],
            }
        },
    )

    start_response = homeowner_session.post(
        f"{api_base_url}/api/conversations",
        json={
            "contractor_id": contractor_profile_id,
            "quote_id": quote["id"],
            "subject": "TEST paid flow",
            "initial_message": "I just paid and want to proceed.",
        },
        timeout=30,
    )
    assert start_response.status_code == 200, start_response.text
    conversation = start_response.json()
    assert conversation["contractor_profile_id"] == contractor_profile_id

    reply_response = contractor_session.post(
        f"{api_base_url}/api/conversations/{conversation['id']}/messages",
        json={"content": "Thanks, we can schedule an inspection."},
        timeout=30,
    )
    assert reply_response.status_code == 200, reply_response.text
    reply = reply_response.json()
    assert reply["sender_role"] == "contractor"

    thread_response = homeowner_session.get(
        f"{api_base_url}/api/conversations/{conversation['id']}", timeout=30
    )
    assert thread_response.status_code == 200
    thread = thread_response.json()
    assert len(thread["messages"]) >= 2
    assert thread["messages"][-1]["content"] == "Thanks, we can schedule an inspection."
