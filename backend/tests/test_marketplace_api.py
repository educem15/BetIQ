import os
import uuid

import pytest
import requests

# Core marketplace read endpoints
# End-to-end homeowner -> measurement -> quote flow + payment checkout endpoints

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")


@pytest.fixture(scope="session")
def api_base_url():
    if not BASE_URL:
        pytest.skip("REACT_APP_BACKEND_URL is not set")
    return BASE_URL.rstrip("/")


@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


def test_research_summary_and_plans(api_client, api_base_url):
    research_response = api_client.get(f"{api_base_url}/api/research/summary", timeout=30)
    assert research_response.status_code == 200
    research_data = research_response.json()
    assert isinstance(research_data.get("issues_found"), list)
    assert research_data.get("our_pricing", {}).get("monthly") == 245

    plans_response = api_client.get(f"{api_base_url}/api/plans", timeout=30)
    assert plans_response.status_code == 200
    plans_data = plans_response.json()
    assert len(plans_data.get("contractor_plans", [])) >= 1
    assert len(plans_data.get("homeowner_packages", [])) >= 1


def test_dashboard_overview(api_client, api_base_url):
    response = api_client.get(f"{api_base_url}/api/dashboard/overview", timeout=30)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data.get("summary_cards"), list)
    assert isinstance(data.get("profit_playbook"), list)


def test_homeowner_measurement_quote_flow(api_client, api_base_url):
    suffix = uuid.uuid4().hex[:8]

    homeowner_payload = {
        "full_name": f"TEST Homeowner {suffix}",
        "email": f"test_homeowner_{suffix}@example.com",
        "phone": "555-010-0001",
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
        "notes": "TEST homeowner flow",
    }
    homeowner_response = api_client.post(
        f"{api_base_url}/api/homeowners/profile", json=homeowner_payload, timeout=30
    )
    assert homeowner_response.status_code == 200
    homeowner = homeowner_response.json()
    assert homeowner["full_name"] == homeowner_payload["full_name"]

    homeowner_id = homeowner["id"]
    get_homeowner_response = api_client.get(
        f"{api_base_url}/api/homeowners/{homeowner_id}", timeout=30
    )
    assert get_homeowner_response.status_code == 200
    fetched_homeowner = get_homeowner_response.json()
    assert fetched_homeowner["email"] == homeowner_payload["email"]

    measurement_payload = {
        "homeowner_profile_id": homeowner_id,
        "project_name": f"TEST Project {suffix}",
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
    measurement_response = api_client.post(
        f"{api_base_url}/api/measurements", json=measurement_payload, timeout=30
    )
    assert measurement_response.status_code == 200
    measurement = measurement_response.json()
    assert measurement["area_sqft"] > 0
    assert measurement["perimeter_ft"] > 0

    measurement_id = measurement["id"]
    get_measurement_response = api_client.get(
        f"{api_base_url}/api/measurements/{measurement_id}", timeout=30
    )
    assert get_measurement_response.status_code == 200
    fetched_measurement = get_measurement_response.json()
    assert fetched_measurement["project_name"] == measurement_payload["project_name"]

    quote_payload = {
        "homeowner_profile_id": homeowner_id,
        "measurement_id": measurement_id,
        "desired_timeline": "Need quotes this week",
        "preferred_material": "Asphalt Shingle",
        "urgency": "Within 30 days",
        "budget_range": "$12k-$20k",
        "financing_needed": False,
        "package_id": "homeowner_standard_match",
        "notes": "TEST quote request",
    }
    quote_response = api_client.post(f"{api_base_url}/api/quotes", json=quote_payload, timeout=30)
    assert quote_response.status_code == 200
    quote = quote_response.json()
    assert quote["measurement_id"] == measurement_id

    quote_id = quote["id"]
    get_quote_response = api_client.get(f"{api_base_url}/api/quotes/{quote_id}", timeout=30)
    assert get_quote_response.status_code == 200
    fetched_quote = get_quote_response.json()
    assert fetched_quote["homeowner_profile_id"] == homeowner_id

    quote_matches_response = api_client.get(
        f"{api_base_url}/api/quotes/{quote_id}/matches", timeout=30
    )
    assert quote_matches_response.status_code == 200
    matches_data = quote_matches_response.json()
    assert isinstance(matches_data.get("matches"), list)


def test_create_contractor_profile_and_get(api_client, api_base_url):
    suffix = uuid.uuid4().hex[:8]
    contractor_payload = {
        "company_name": f"TEST Contractor {suffix}",
        "contact_name": "Test Contact",
        "email": f"test_contractor_{suffix}@example.com",
        "phone": "555-010-0002",
        "website": "https://example.com",
        "service_areas": [{"country": "US", "regions": ["Texas", "Oklahoma"]}],
        "materials": ["Asphalt Shingle", "Metal"],
        "specialty": "Residential reroofing",
        "crew_size": 3,
        "monthly_capacity": 18,
        "financing_supported": True,
        "certifications": ["TEST Cert"],
        "value_props": ["TEST Value"],
    }
    create_response = api_client.post(
        f"{api_base_url}/api/contractors/profile", json=contractor_payload, timeout=30
    )
    assert create_response.status_code == 200
    contractor = create_response.json()
    assert contractor["company_name"] == contractor_payload["company_name"]

    contractor_id = contractor["id"]
    get_response = api_client.get(f"{api_base_url}/api/contractors/{contractor_id}", timeout=30)
    assert get_response.status_code == 200
    fetched = get_response.json()
    assert fetched["email"] == contractor_payload["email"]


def test_checkout_endpoints_with_quote_request(api_client, api_base_url):
    suffix = uuid.uuid4().hex[:8]

    homeowner_payload = {
        "full_name": f"TEST Checkout Homeowner {suffix}",
        "email": f"test_checkout_homeowner_{suffix}@example.com",
        "phone": "555-010-0003",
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
        "notes": "TEST checkout flow",
    }
    homeowner_response = api_client.post(
        f"{api_base_url}/api/homeowners/profile", json=homeowner_payload, timeout=30
    )
    assert homeowner_response.status_code == 200, homeowner_response.text
    homeowner = homeowner_response.json()

    measurement_payload = {
        "homeowner_profile_id": homeowner["id"],
        "project_name": f"TEST Checkout Project {suffix}",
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
    measurement_response = api_client.post(
        f"{api_base_url}/api/measurements", json=measurement_payload, timeout=30
    )
    assert measurement_response.status_code == 200, measurement_response.text
    measurement = measurement_response.json()

    quote_payload = {
        "homeowner_profile_id": homeowner["id"],
        "measurement_id": measurement["id"],
        "desired_timeline": "Need quotes this week",
        "preferred_material": "Asphalt Shingle",
        "urgency": "Within 30 days",
        "budget_range": "$12k-$20k",
        "financing_needed": False,
        "package_id": "homeowner_standard_match",
        "notes": "TEST checkout quote",
    }
    quote_response = api_client.post(f"{api_base_url}/api/quotes", json=quote_payload, timeout=30)
    assert quote_response.status_code == 200, quote_response.text
    quote = quote_response.json()

    checkout_payload = {
        "package_id": "homeowner_standard_match",
        "origin_url": api_base_url,
        "return_path": "/dashboard",
        "entity_type": "quote_request",
        "entity_id": quote["id"],
    }
    checkout_response = api_client.post(
        f"{api_base_url}/api/payments/checkout/session", json=checkout_payload, timeout=30
    )
    assert checkout_response.status_code == 200, checkout_response.text
    checkout_data = checkout_response.json()
    assert isinstance(checkout_data.get("session_id"), str)
    assert checkout_data.get("url")

    status_response = api_client.get(
        f"{api_base_url}/api/payments/checkout/status/{checkout_data['session_id']}", timeout=30
    )
    assert status_response.status_code == 200, status_response.text
    status_data = status_response.json()
    assert "payment_status" in status_data
    assert "status" in status_data


def test_checkout_invalid_package_returns_400(api_client, api_base_url):
    payload = {
        "package_id": "invalid_package_id",
        "origin_url": api_base_url,
        "return_path": "/dashboard",
        "entity_type": "quote_request",
        "entity_id": "quote_non_existent",
    }
    response = api_client.post(f"{api_base_url}/api/payments/checkout/session", json=payload, timeout=30)
    assert response.status_code == 400
