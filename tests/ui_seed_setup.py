import os
from datetime import datetime, timedelta, timezone

import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME")

HOMEOWNER = {
    "name": "UI Test Homeowner",
    "email": "ui_homeowner_test@example.com",
    "password": "TestPass123!",
    "role": "homeowner",
}

CONTRACTOR = {
    "name": "UI Test Contractor",
    "email": "ui_contractor_test@example.com",
    "password": "TestPass123!",
    "role": "contractor",
}


def ensure_auth_session(identity):
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})

    login = session.post(f"{BASE_URL}/api/auth/login", json={"email": identity["email"], "password": identity["password"]}, timeout=30)
    if login.status_code == 200:
        return session, login.json()

    register = session.post(f"{BASE_URL}/api/auth/register", json=identity, timeout=30)
    if register.status_code != 200:
        raise RuntimeError(f"Auth failed for {identity['email']}: {register.status_code} {register.text}")
    return session, register.json()


def main():
    if not BASE_URL:
        raise RuntimeError("REACT_APP_BACKEND_URL missing")
    if not MONGO_URL or not DB_NAME:
        raise RuntimeError("MONGO_URL or DB_NAME missing")

    homeowner_session, _ = ensure_auth_session(HOMEOWNER)
    contractor_session, _ = ensure_auth_session(CONTRACTOR)

    homeowner_profile_payload = {
        "full_name": HOMEOWNER["name"],
        "email": HOMEOWNER["email"],
        "phone": "555-010-9001",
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
        "notes": "UI seeded homeowner profile",
    }
    homeowner_profile = homeowner_session.put(
        f"{BASE_URL}/api/profile/homeowner", json=homeowner_profile_payload, timeout=30
    )
    homeowner_profile.raise_for_status()
    homeowner_profile_id = homeowner_profile.json()["id"]

    contractor_profile_payload = {
        "company_name": "UI Test Roofing Co",
        "contact_name": CONTRACTOR["name"],
        "email": CONTRACTOR["email"],
        "phone": "555-010-9002",
        "website": "https://example.test",
        "service_areas": [{"country": "US", "regions": ["Texas"]}],
        "materials": ["Asphalt Shingle", "Metal"],
        "specialty": "Residential reroofing",
        "crew_size": 4,
        "monthly_capacity": 18,
        "financing_supported": True,
        "years_in_business": 7,
        "average_rating": 4.9,
        "review_count": 26,
        "insured_verified": True,
        "license_number": "TX-UI-TEST-01",
        "company_story": "UI test contractor story",
        "gallery_images": [
            "https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=800&q=60",
            "https://images.unsplash.com/photo-1632759145351-b9f6f8098f4d?auto=format&fit=crop&w=800&q=60",
        ],
        "review_highlights": [
            "Great communication and clean worksite.",
            "Fast quote turnaround and transparent pricing.",
        ],
        "certifications": ["GAF Certified"],
        "value_props": ["48-hour response"],
    }
    contractor_profile = contractor_session.put(
        f"{BASE_URL}/api/profile/contractor", json=contractor_profile_payload, timeout=30
    )
    contractor_profile.raise_for_status()
    contractor_profile_id = contractor_profile.json()["id"]

    measurement_payload = {
        "homeowner_profile_id": homeowner_profile_id,
        "project_name": "UI Test Roof Project",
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
    measurement = homeowner_session.post(f"{BASE_URL}/api/measurements", json=measurement_payload, timeout=30)
    measurement.raise_for_status()
    measurement_id = measurement.json()["id"]

    quote_payload = {
        "homeowner_profile_id": homeowner_profile_id,
        "measurement_id": measurement_id,
        "desired_timeline": "Need quotes this week",
        "preferred_material": "Asphalt Shingle",
        "urgency": "Within 30 days",
        "budget_range": "$12k-$20k",
        "financing_needed": False,
        "package_id": "homeowner_standard_match",
        "notes": "UI seeded quote",
    }
    quote = homeowner_session.post(f"{BASE_URL}/api/quotes", json=quote_payload, timeout=30)
    quote.raise_for_status()
    quote_id = quote.json()["id"]

    mongo_client = MongoClient(MONGO_URL)
    db = mongo_client[DB_NAME]
    db.quote_requests.update_one(
        {"id": quote_id},
        {
            "$set": {
                "payment_status": "paid",
                "status": "matched",
                "matches": [
                    {
                        "contractor_id": contractor_profile_id,
                        "contractor_name": CONTRACTOR["name"],
                        "region": "Texas",
                        "match_score": 95,
                        "specialty": "Residential reroofing",
                        "response_sla": "Same-day",
                        "monthly_plan": "contractor_monthly_core",
                        "message_ready": True,
                        "average_rating": 4.9,
                        "review_count": 26,
                        "insured_verified": True,
                        "gallery_preview": contractor_profile_payload["gallery_images"],
                        "review_highlights": contractor_profile_payload["review_highlights"],
                    }
                ],
            }
        },
    )

    subject = f"UI Seed Thread {datetime.now(timezone.utc).isoformat()}"
    conversation = homeowner_session.post(
        f"{BASE_URL}/api/conversations",
        json={
            "contractor_id": contractor_profile_id,
            "quote_id": quote_id,
            "subject": subject,
            "initial_message": "Hello from homeowner seed thread",
        },
        timeout=30,
    )
    conversation.raise_for_status()
    conversation_id = conversation.json()["id"]

    contractor_message = contractor_session.post(
        f"{BASE_URL}/api/conversations/{conversation_id}/messages",
        json={
            "content": "Contractor follow-up with files",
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
    contractor_message.raise_for_status()

    due_at = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    follow_up = homeowner_session.post(
        f"{BASE_URL}/api/conversations/{conversation_id}/follow-ups",
        json={"title": "Confirm inspection window", "due_at": due_at, "note": "UI seeded follow-up", "assignee_role": "contractor"},
        timeout=30,
    )
    follow_up.raise_for_status()

    mongo_client.close()

    print("Seed complete")
    print(f"HOMEOWNER_EMAIL={HOMEOWNER['email']}")
    print(f"HOMEOWNER_PASSWORD={HOMEOWNER['password']}")
    print(f"CONTRACTOR_EMAIL={CONTRACTOR['email']}")
    print(f"CONTRACTOR_PASSWORD={CONTRACTOR['password']}")
    print(f"CONVERSATION_ID={conversation_id}")


if __name__ == "__main__":
    main()
