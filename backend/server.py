import logging
import math
import os
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

import requests
from dotenv import load_dotenv
from emergentintegrations.payments.stripe.checkout import (
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    CheckoutStatusResponse,
    StripeCheckout,
)
from fastapi import APIRouter, FastAPI, HTTPException, Request, Response
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from pymongo import ReturnDocument
from starlette.middleware.cors import CORSMiddleware


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="RoofPro Marketplace API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)
password_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SESSION_DURATION_DAYS = 7
OAUTH_SESSION_DATA_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

ROOFLE_BENCHMARK = {
    "monthly": 350,
    "setup_fee": 2000,
    "annual": 5500,
    "sources": [
        "https://offers.roofle.com/plans",
        "https://catalog.roofle.com/roof-quote-pro",
    ],
}

CONTRACTOR_PLANS = [
    {
        "id": "contractor_monthly_core",
        "label": "Contractor Core Monthly",
        "audience": "contractor",
        "price": 245.0,
        "currency": "usd",
        "billing_cycle": "monthly",
        "setup_fee": 1400.0,
        "duration_days": 30,
        "highlight": "30% less than Roofle's monthly subscription and setup",
        "features": [
            "Qualified homeowner matches",
            "Manual-correction measurement workflow",
            "Lead inbox, profile, and market coverage controls",
            "US + Canada marketplace visibility",
        ],
    },
    {
        "id": "contractor_annual_scale",
        "label": "Contractor Scale Annual",
        "audience": "contractor",
        "price": 3850.0,
        "currency": "usd",
        "billing_cycle": "annual",
        "setup_fee": 0.0,
        "duration_days": 365,
        "highlight": "30% below Roofle annual benchmark with onboarding included",
        "features": [
            "Annual savings and featured placement boosts",
            "Unlimited team seats in this MVP",
            "Regional analytics and lead quality scoring",
            "Priority support queue for matched leads",
        ],
    },
]

HOMEOWNER_PACKAGES = [
    {
        "id": "homeowner_standard_match",
        "label": "Standard Match",
        "audience": "homeowner",
        "price": 19.0,
        "currency": "usd",
        "billing_cycle": "one_time",
        "duration_days": 1,
        "highlight": "Low-friction fee to unlock up to 3 contractor matches",
        "features": [
            "Roof measurement summary",
            "Up to 3 matched contractors",
            "Financing-preference capture",
            "Timeline and urgency tagging",
        ],
    },
    {
        "id": "homeowner_priority_match",
        "label": "Priority Match",
        "audience": "homeowner",
        "price": 39.0,
        "currency": "usd",
        "billing_cycle": "one_time",
        "duration_days": 1,
        "highlight": "Faster routing and emergency-priority queue",
        "features": [
            "Everything in Standard Match",
            "Priority contractor routing",
            "Storm / leak urgency signal",
            "Concierge-ready intake notes",
        ],
    },
]

PAYMENT_PACKAGES = {
    package["id"]: package for package in CONTRACTOR_PLANS + HOMEOWNER_PACKAGES
}

RESEARCH_SUMMARY = {
    "issues_found": [
        {
            "title": "Geolocation-only measurement creates trust gaps",
            "detail": "Roofle leans on instant geodata, but when roof shape or imagery is off, homeowners have little control. We replace this with address search plus manual polygon correction.",
        },
        {
            "title": "Contractor-first language leaves homeowner needs under-modeled",
            "detail": "Roofle sells lead generation well, but the homeowner journey captures fewer decision signals. We add budget, urgency, financing, material preference, and timeline into profiles.",
        },
        {
            "title": "Pricing is premium and opaque until late in the funnel",
            "detail": "Roofle lists $350/month + $2K setup or $5.5K annual. We benchmark 30% lower while keeping a paid marketplace model for healthier margins.",
        },
        {
            "title": "Instant quote UX is fast but not transparent enough",
            "detail": "This rebuild shows the inputs, the roof outline, and the confidence score so the user understands how the estimate was created.",
        },
    ],
    "business_model_takeaways": [
        "Roofle monetizes contractors with subscription pricing and setup fees.",
        "The strongest profitability upgrade is a hybrid model: contractor subscriptions + homeowner request fee + priority routing upsells.",
        "Better homeowner intake data improves match quality, which improves contractor retention and lifetime value.",
    ],
    "recommended_positioning": "A premium-but-clear roofing marketplace that measures better, matches better, and charges less than Roofle.",
}


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def normalize_path(path: str) -> str:
    if not path:
        return "/dashboard"
    return path if path.startswith("/") else f"/{path}"


def serialize(document: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if document is None:
        return None
    clean_doc = {key: value for key, value in document.items() if key != "_id"}
    return clean_doc


def get_package_checkout_amount(package: Dict[str, Any]) -> float:
    if package["audience"] == "contractor" and package["billing_cycle"] == "monthly":
        return float(package["price"] + package.get("setup_fee", 0.0))
    return float(package["price"])


def validate_package_for_entity(package: Dict[str, Any], entity_type: str) -> None:
    expected_audience = "homeowner" if entity_type == "quote_request" else "contractor"
    if package["audience"] != expected_audience:
        raise HTTPException(status_code=400, detail="Selected package does not match the payment flow.")


def hash_password(password: str) -> str:
    return password_context.hash(password)


def verify_password(password: str, password_hash: Optional[str]) -> bool:
    if not password_hash:
        return False
    return password_context.verify(password, password_hash)


def normalize_expiry(value: Any) -> datetime:
    if isinstance(value, str):
        value = datetime.fromisoformat(value)
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value


async def create_user_session(user_id: str, session_token: Optional[str] = None) -> str:
    token = session_token or secrets.token_urlsafe(32)
    await db.user_sessions.insert_one(
        {
            "id": new_id("sess"),
            "user_id": user_id,
            "session_token": token,
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=SESSION_DURATION_DAYS)).isoformat(),
            "created_at": utc_now_iso(),
        }
    )
    return token


def set_session_cookie(response: Response, session_token: str) -> None:
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=SESSION_DURATION_DAYS * 24 * 60 * 60,
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key="session_token",
        path="/",
        secure=True,
        samesite="none",
    )


async def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    return await db.users.find_one({"email": email.lower()}, {"_id": 0})


def get_session_token_from_request(request: Request) -> Optional[str]:
    cookie_token = request.cookies.get("session_token")
    if cookie_token:
        return cookie_token

    authorization = request.headers.get("Authorization", "")
    if authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1]
    return None


async def get_current_user_doc(request: Request) -> Dict[str, Any]:
    session_token = get_session_token_from_request(request)
    if not session_token:
        raise HTTPException(status_code=401, detail="Authentication required.")

    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session.")

    expires_at = normalize_expiry(session_doc["expires_at"])
    if expires_at < datetime.now(timezone.utc):
        await db.user_sessions.delete_one({"session_token": session_token})
        raise HTTPException(status_code=401, detail="Session expired.")

    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found.")
    return user_doc


def ensure_role(user_doc: Dict[str, Any], expected_role: str) -> None:
    if user_doc.get("role") != expected_role:
        raise HTTPException(status_code=403, detail="You do not have access to this area.")


async def get_accessible_conversation(conversation_id: str, user_doc: Dict[str, Any]) -> Dict[str, Any]:
    conversation = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    if user_doc["role"] == "homeowner" and conversation.get("homeowner_user_id") != user_doc["user_id"]:
        raise HTTPException(status_code=403, detail="Conversation access denied.")
    if user_doc["role"] == "contractor" and conversation.get("contractor_user_id") != user_doc["user_id"]:
        raise HTTPException(status_code=403, detail="Conversation access denied.")
    return conversation


def sanitize_attachments(attachments: List["MessageAttachmentInput"]) -> List[Dict[str, Any]]:
    sanitized: List[Dict[str, Any]] = []
    for attachment in attachments:
        if not (
            attachment.mime_type.startswith("image/")
            or attachment.mime_type == "application/pdf"
        ):
            raise HTTPException(status_code=400, detail="Only images and PDFs are allowed.")
        if attachment.size_bytes > 4 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Each attachment must be 4MB or smaller.")
        sanitized.append(
            {
                "id": new_id("att"),
                "file_name": attachment.file_name,
                "mime_type": attachment.mime_type,
                "size_bytes": attachment.size_bytes,
                "data_url": attachment.data_url,
            }
        )
    return sanitized


async def get_latest_payment(entity_type: str, entity_id: Optional[str]) -> Optional[Dict[str, Any]]:
    if not entity_id:
        return None
    payments = (
        await db.payment_transactions.find(
            {"entity_type": entity_type, "entity_id": entity_id},
            {"_id": 0},
        )
        .sort("created_at", -1)
        .to_list(1)
    )
    return payments[0] if payments else None


async def mark_conversation_as_read(conversation_id: str, role: str) -> Dict[str, Any]:
    field_prefix = "homeowner" if role == "homeowner" else "contractor"
    await db.conversations.update_one(
        {"id": conversation_id},
        {
            "$set": {
                f"{field_prefix}_last_read_at": utc_now_iso(),
                f"unread_{field_prefix}_count": 0,
            }
        },
    )
    refreshed = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
    if not refreshed:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return refreshed


def polygon_metrics(points: List["RoofPoint"]) -> Dict[str, float]:
    if len(points) < 3:
        raise HTTPException(status_code=400, detail="At least 3 polygon points are required.")

    avg_lat_rad = math.radians(sum(point.lat for point in points) / len(points))
    earth_radius = 6378137
    projected: List[tuple[float, float]] = []
    for point in points:
        x = math.radians(point.lng) * earth_radius * math.cos(avg_lat_rad)
        y = math.radians(point.lat) * earth_radius
        projected.append((x, y))

    area_sq_m = 0.0
    perimeter_m = 0.0
    for index, current in enumerate(projected):
        next_point = projected[(index + 1) % len(projected)]
        area_sq_m += (current[0] * next_point[1]) - (next_point[0] * current[1])
        perimeter_m += math.dist(current, next_point)

    area_sq_m = abs(area_sq_m) / 2
    confidence_score = min(98, 72 + (len(points) * 4))
    return {
        "area_sqft": round(area_sq_m * 10.7639, 1),
        "perimeter_ft": round(perimeter_m * 3.28084, 1),
        "confidence_score": confidence_score,
    }


async def get_stripe_checkout(request: Request) -> StripeCheckout:
    api_key = os.environ["STRIPE_API_KEY"]
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    return StripeCheckout(api_key=api_key, webhook_url=webhook_url)


async def build_quote_matches(
    homeowner: Dict[str, Any],
    measurement: Dict[str, Any],
    preferred_material: str,
    financing_needed: bool,
) -> List[Dict[str, Any]]:
    contractors = await db.contractor_profiles.find({}, {"_id": 0}).to_list(100)
    matches: List[Dict[str, Any]] = []
    region = (measurement.get("region") or homeowner.get("region") or "").lower()
    country = (measurement.get("country") or homeowner.get("country") or "").lower()
    preferred_material_lower = preferred_material.lower()

    for contractor in contractors:
        score = 45
        service_areas = contractor.get("service_areas", [])
        countries = [area.get("country", "").lower() for area in service_areas]
        all_regions = [item.lower() for area in service_areas for item in area.get("regions", [])]
        materials = [item.lower() for item in contractor.get("materials", [])]

        if country and country in countries:
            score += 20
        if region and region in all_regions:
            score += 18
        if preferred_material_lower and preferred_material_lower in materials:
            score += 12
        if contractor.get("financing_supported") and financing_needed:
            score += 5
        if contractor.get("monthly_capacity", 0) >= 20:
            score += 6
        if contractor.get("plan_status") == "active":
            score += 4

        matches.append(
            {
                "contractor_id": contractor["id"],
                "contractor_name": contractor["company_name"],
                "region": ", ".join(all_regions[:2]) or "Multi-region",
                "match_score": min(score, 99),
                "specialty": contractor.get("specialty", "Residential roofing"),
                "response_sla": contractor.get("response_sla", "Same-day"),
                "monthly_plan": contractor.get("subscription_plan") or "contractor_monthly_core",
                "message_ready": bool(contractor.get("user_id")),
                "average_rating": float(contractor.get("average_rating", 4.8)),
                "review_count": int(contractor.get("review_count", 0)),
                "insured_verified": bool(contractor.get("insured_verified", False)),
                "gallery_preview": contractor.get("gallery_images", [])[:3],
                "review_highlights": contractor.get("review_highlights", [])[:2],
            }
        )

    matches.sort(key=lambda item: item["match_score"], reverse=True)
    return matches[:3]


async def apply_payment_effects(session_id: str) -> Dict[str, Any]:
    now = utc_now_iso()
    transaction = await db.payment_transactions.find_one_and_update(
        {
            "session_id": session_id,
            "processed": {"$ne": True},
            "payment_status": "paid",
            "processing": {"$ne": True},
        },
        {"$set": {"processing": True, "updated_at": now}},
        projection={"_id": 0},
        return_document=ReturnDocument.AFTER,
    )

    if not transaction:
        existing = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
        return serialize(existing) or {"session_id": session_id}

    package = PAYMENT_PACKAGES[transaction["package_id"]]
    if transaction["entity_type"] == "quote_request":
        await db.quote_requests.update_one(
            {"id": transaction["entity_id"]},
            {
                "$set": {
                    "payment_status": "paid",
                    "status": "matched",
                    "package_id": transaction["package_id"],
                    "updated_at": now,
                }
            },
        )
    elif transaction["entity_type"] == "contractor_subscription":
        active_until = (datetime.now(timezone.utc) + timedelta(days=package["duration_days"])).isoformat()
        await db.contractor_profiles.update_one(
            {"id": transaction["entity_id"]},
            {
                "$set": {
                    "plan_status": "active",
                    "subscription_plan": transaction["package_id"],
                    "subscription_active_until": active_until,
                    "updated_at": now,
                }
            },
        )

    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {
            "$set": {
                "processed": True,
                "processing": False,
                "processed_at": now,
                "updated_at": now,
            }
        },
    )

    updated = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    return serialize(updated) or {"session_id": session_id}


class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: str = Field(default_factory=utc_now_iso)


class StatusCheckCreate(BaseModel):
    client_name: str


class ServiceArea(BaseModel):
    country: str
    regions: List[str] = Field(default_factory=list)


class AppUser(BaseModel):
    model_config = ConfigDict(extra="ignore")

    user_id: str
    email: EmailStr
    name: str
    role: Literal["homeowner", "contractor"]
    auth_provider: str
    picture: Optional[str] = None
    homeowner_profile_id: Optional[str] = None
    contractor_profile_id: Optional[str] = None
    created_at: str
    updated_at: str


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Literal["homeowner", "contractor"]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class OAuthSessionExchangeRequest(BaseModel):
    session_id: str
    role: Literal["homeowner", "contractor"] = "homeowner"


class HomeownerProfileCreate(BaseModel):
    full_name: str
    email: EmailStr
    phone: str
    property_address: str
    city: str
    region: str
    country: str
    property_type: str
    budget_range: str
    urgency: str
    preferred_material: str
    financing_needed: bool = False
    insurance_claim: bool = False
    timeline: str
    notes: str = ""


class HomeownerProfile(HomeownerProfileCreate):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("home"))
    user_id: Optional[str] = None
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class ContractorProfileCreate(BaseModel):
    company_name: str
    contact_name: str
    email: EmailStr
    phone: str
    website: str = ""
    service_areas: List[ServiceArea]
    materials: List[str] = Field(default_factory=list)
    specialty: str
    crew_size: int
    monthly_capacity: int
    financing_supported: bool = False
    years_in_business: int = 0
    average_rating: float = 4.8
    review_count: int = 0
    insured_verified: bool = False
    license_number: str = ""
    company_story: str = ""
    gallery_images: List[str] = Field(default_factory=list)
    review_highlights: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    value_props: List[str] = Field(default_factory=list)


class ContractorProfile(ContractorProfileCreate):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("con"))
    user_id: Optional[str] = None
    plan_status: str = "draft"
    subscription_plan: Optional[str] = None
    subscription_active_until: Optional[str] = None
    response_sla: str = "Same-day"
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class RoofPoint(BaseModel):
    lat: float
    lng: float


class MeasurementCreate(BaseModel):
    homeowner_profile_id: str
    project_name: str
    address: str
    city: str
    region: str
    country: str
    roof_pitch: str
    structure_count: int = 1
    points: List[RoofPoint]


class Measurement(MeasurementCreate):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("mea"))
    area_sqft: float
    perimeter_ft: float
    confidence_score: int
    created_at: str = Field(default_factory=utc_now_iso)


class QuoteMatch(BaseModel):
    contractor_id: str
    contractor_name: str
    region: str
    match_score: int
    specialty: str
    response_sla: str
    monthly_plan: str
    message_ready: bool = False
    average_rating: float = 4.8
    review_count: int = 0
    insured_verified: bool = False
    gallery_preview: List[str] = Field(default_factory=list)
    review_highlights: List[str] = Field(default_factory=list)


class QuoteRequestCreate(BaseModel):
    homeowner_profile_id: str
    measurement_id: str
    desired_timeline: str
    preferred_material: str
    urgency: str
    budget_range: str
    financing_needed: bool = False
    package_id: str = "homeowner_standard_match"
    notes: str = ""


class QuoteRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("quote"))
    homeowner_profile_id: str
    measurement_id: str
    desired_timeline: str
    preferred_material: str
    urgency: str
    budget_range: str
    financing_needed: bool = False
    package_id: str = "homeowner_standard_match"
    notes: str = ""
    matches: List[QuoteMatch] = Field(default_factory=list)
    homeowner_fee_due: float
    payment_status: str = "pending"
    status: str = "payment_required"
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class CheckoutInitRequest(BaseModel):
    package_id: str
    origin_url: str
    return_path: str = "/dashboard"
    entity_type: Literal["quote_request", "contractor_subscription"]
    entity_id: str


class PaymentCheckoutResponse(BaseModel):
    url: str
    session_id: str


class ConversationStartRequest(BaseModel):
    contractor_id: str
    quote_id: str
    subject: str
    initial_message: str


class MessageAttachmentInput(BaseModel):
    file_name: str
    mime_type: str
    size_bytes: int
    data_url: str


class MessageAttachment(MessageAttachmentInput):
    id: str = Field(default_factory=lambda: new_id("att"))


class FollowUpCreateRequest(BaseModel):
    title: str
    due_at: str
    note: str = ""
    assignee_role: Literal["homeowner", "contractor"] = "contractor"


class FollowUpItem(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("fup"))
    title: str
    due_at: str
    note: str = ""
    assignee_role: Literal["homeowner", "contractor"] = "contractor"
    status: Literal["open", "done"] = "open"
    created_at: str = Field(default_factory=utc_now_iso)


class ConversationMessageRequest(BaseModel):
    content: str = ""
    attachments: List[MessageAttachmentInput] = Field(default_factory=list)


class ConversationMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("msg"))
    conversation_id: str
    sender_user_id: str
    sender_role: Literal["homeowner", "contractor"]
    content: str
    attachments: List[MessageAttachment] = Field(default_factory=list)
    created_at: str = Field(default_factory=utc_now_iso)


class ConversationThread(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: new_id("conv"))
    quote_id: str
    subject: str
    homeowner_user_id: str
    contractor_user_id: str
    homeowner_profile_id: str
    contractor_profile_id: str
    homeowner_name: str
    contractor_name: str
    contractor_company_name: str
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)
    last_message_at: str = Field(default_factory=utc_now_iso)
    last_message_preview: str = ""
    homeowner_last_read_at: Optional[str] = None
    contractor_last_read_at: Optional[str] = None
    unread_homeowner_count: int = 0
    unread_contractor_count: int = 0
    has_attachments: bool = False
    follow_ups: List[FollowUpItem] = Field(default_factory=list)


@app.on_event("startup")
async def seed_contractors() -> None:
    seed_definitions = [
        {
            "name": "Ava Brooks",
            "picture": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?crop=faces&fit=crop&w=200&h=200",
            "profile": ContractorProfile(
                company_name="Summit Ridge Roofing",
                contact_name="Ava Brooks",
                email="ava@summitridge.example",
                phone="(214) 555-0148",
                website="https://summitridge.example",
                service_areas=[ServiceArea(country="US", regions=["Texas", "Oklahoma"])],
                materials=["Asphalt Shingle", "Metal"],
                specialty="Storm restoration and residential replacement",
                crew_size=4,
                monthly_capacity=24,
                financing_supported=True,
                certifications=["GAF Certified", "Owens Corning Preferred"],
                value_props=["48-hour site visit", "Insurance supplement support"],
                plan_status="active",
                subscription_plan="contractor_annual_scale",
                subscription_active_until=(datetime.now(timezone.utc) + timedelta(days=240)).isoformat(),
            ).model_dump(),
        },
        {
            "name": "Liam Carter",
            "picture": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?crop=faces&fit=crop&w=200&h=200",
            "profile": ContractorProfile(
                company_name="NorthPeak Exteriors",
                contact_name="Liam Carter",
                email="liam@northpeak.example",
                phone="(403) 555-0111",
                website="https://northpeak.example",
                service_areas=[ServiceArea(country="Canada", regions=["Alberta", "British Columbia"])],
                materials=["Metal", "Composite"],
                specialty="High-slope roofs and premium metal systems",
                crew_size=3,
                monthly_capacity=16,
                financing_supported=False,
                certifications=["COR Safety", "IKO ShieldPRO"],
                value_props=["Snow-load planning", "Photo-rich proposals"],
                plan_status="active",
                subscription_plan="contractor_monthly_core",
                subscription_active_until=(datetime.now(timezone.utc) + timedelta(days=26)).isoformat(),
            ).model_dump(),
        },
        {
            "name": "Noah Chen",
            "picture": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?crop=faces&fit=crop&w=200&h=200",
            "profile": ContractorProfile(
                company_name="BlueLine Roofing Co.",
                contact_name="Noah Chen",
                email="noah@blueline.example",
                phone="(206) 555-0107",
                website="https://blueline.example",
                service_areas=[ServiceArea(country="US", regions=["Washington", "Oregon"])],
                materials=["Asphalt Shingle", "Composite"],
                specialty="Insurance-backed reroof projects",
                crew_size=5,
                monthly_capacity=30,
                financing_supported=True,
                certifications=["CertainTeed SELECT ShingleMaster"],
                value_props=["Weekend consultation slots", "Material visualization"],
                plan_status="active",
                subscription_plan="contractor_monthly_core",
                subscription_active_until=(datetime.now(timezone.utc) + timedelta(days=18)).isoformat(),
            ).model_dump(),
        },
        {
            "name": "Sofia Martin",
            "picture": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?crop=faces&fit=crop&w=200&h=200",
            "profile": ContractorProfile(
                company_name="Maple Crown Roofing",
                contact_name="Sofia Martin",
                email="sofia@maplecrown.example",
                phone="(647) 555-0199",
                website="https://maplecrown.example",
                service_areas=[ServiceArea(country="Canada", regions=["Ontario", "Quebec"])],
                materials=["Asphalt Shingle", "Metal"],
                specialty="Urban reroofs and leak response",
                crew_size=2,
                monthly_capacity=12,
                financing_supported=True,
                certifications=["BP Canada Certified"],
                value_props=["Emergency tarping", "Multi-family expertise"],
                plan_status="active",
                subscription_plan="contractor_annual_scale",
                subscription_active_until=(datetime.now(timezone.utc) + timedelta(days=300)).isoformat(),
            ).model_dump(),
        },
    ]

    for seed in seed_definitions:
        profile_doc = seed["profile"]
        existing_profile = await db.contractor_profiles.find_one({"email": profile_doc["email"]}, {"_id": 0})
        if existing_profile:
            contractor_profile_id = existing_profile["id"]
        else:
            await db.contractor_profiles.insert_one(profile_doc)
            contractor_profile_id = profile_doc["id"]

        existing_user = await db.users.find_one({"email": profile_doc["email"]}, {"_id": 0})
        if existing_user:
            user_id = existing_user["user_id"]
            await db.users.update_one(
                {"user_id": user_id},
                {
                    "$set": {
                        "role": "contractor",
                        "contractor_profile_id": contractor_profile_id,
                        "picture": seed["picture"],
                        "updated_at": utc_now_iso(),
                    }
                },
            )
        else:
            user_id = new_id("user")
            await db.users.insert_one(
                {
                    "user_id": user_id,
                    "email": profile_doc["email"].lower(),
                    "name": seed["name"],
                    "role": "contractor",
                    "auth_provider": "seed",
                    "picture": seed["picture"],
                    "contractor_profile_id": contractor_profile_id,
                    "homeowner_profile_id": None,
                    "created_at": utc_now_iso(),
                    "updated_at": utc_now_iso(),
                }
            )

        await db.contractor_profiles.update_one(
            {"id": contractor_profile_id},
            {"$set": {"user_id": user_id, "updated_at": utc_now_iso()}},
        )

    logger.info("Seeded contractor marketplace data and linked contractor users.")


@api_router.get("/")
async def root() -> Dict[str, str]:
    return {"message": "RoofPro Marketplace API"}


@api_router.post("/auth/register", response_model=AppUser)
async def register_user(payload: RegisterRequest, response: Response) -> AppUser:
    existing_user = await get_user_by_email(str(payload.email))
    if existing_user:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    now = utc_now_iso()
    user_doc = {
        "user_id": new_id("user"),
        "email": str(payload.email).lower(),
        "name": payload.name,
        "role": payload.role,
        "auth_provider": "local",
        "picture": None,
        "password_hash": hash_password(payload.password),
        "homeowner_profile_id": None,
        "contractor_profile_id": None,
        "created_at": now,
        "updated_at": now,
    }
    await db.users.insert_one(user_doc)
    session_token = await create_user_session(user_doc["user_id"])
    set_session_cookie(response, session_token)
    return AppUser(**{k: v for k, v in user_doc.items() if k != "password_hash"})


@api_router.post("/auth/login", response_model=AppUser)
async def login_user(payload: LoginRequest, response: Response) -> AppUser:
    user_doc = await get_user_by_email(str(payload.email))
    if not user_doc or not verify_password(payload.password, user_doc.get("password_hash")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    session_token = await create_user_session(user_doc["user_id"])
    set_session_cookie(response, session_token)
    return AppUser(**{k: v for k, v in user_doc.items() if k != "password_hash"})


@api_router.post("/auth/oauth/session", response_model=AppUser)
async def exchange_oauth_session(
    payload: OAuthSessionExchangeRequest,
    response: Response,
) -> AppUser:
    oauth_response = requests.get(
        OAUTH_SESSION_DATA_URL,
        headers={"X-Session-ID": payload.session_id},
        timeout=30,
    )
    if oauth_response.status_code != 200:
        raise HTTPException(status_code=401, detail="Unable to verify Google session.")

    session_data = oauth_response.json()
    existing_user = await get_user_by_email(session_data["email"])
    now = utc_now_iso()

    if existing_user:
        await db.users.update_one(
            {"user_id": existing_user["user_id"]},
            {
                "$set": {
                    "name": session_data.get("name") or existing_user["name"],
                    "picture": session_data.get("picture"),
                    "auth_provider": "google",
                    "updated_at": now,
                }
            },
        )
        user_doc = await db.users.find_one({"user_id": existing_user["user_id"]}, {"_id": 0})
    else:
        user_doc = {
            "user_id": new_id("user"),
            "email": session_data["email"].lower(),
            "name": session_data.get("name") or session_data["email"].split("@")[0],
            "role": payload.role,
            "auth_provider": "google",
            "picture": session_data.get("picture"),
            "password_hash": None,
            "homeowner_profile_id": None,
            "contractor_profile_id": None,
            "created_at": now,
            "updated_at": now,
        }
        await db.users.insert_one(user_doc)

    await db.user_sessions.delete_many({"session_token": session_data["session_token"]})
    await create_user_session(user_doc["user_id"], session_data["session_token"])
    set_session_cookie(response, session_data["session_token"])
    fresh_user = await db.users.find_one({"user_id": user_doc["user_id"]}, {"_id": 0})
    return AppUser(**{k: v for k, v in fresh_user.items() if k != "password_hash"})


@api_router.get("/auth/me", response_model=AppUser)
async def get_authenticated_user(request: Request) -> AppUser:
    user_doc = await get_current_user_doc(request)
    return AppUser(**{k: v for k, v in user_doc.items() if k != "password_hash"})


@api_router.post("/auth/logout")
async def logout_user(request: Request, response: Response) -> Dict[str, str]:
    session_token = get_session_token_from_request(request)
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    clear_session_cookie(response)
    return {"status": "logged_out"}


@api_router.get("/profile/homeowner")
async def get_homeowner_workspace(request: Request) -> Dict[str, Any]:
    user_doc = await get_current_user_doc(request)
    ensure_role(user_doc, "homeowner")
    profile = None
    quotes: List[Dict[str, Any]] = []
    if user_doc.get("homeowner_profile_id"):
        profile = await db.homeowner_profiles.find_one({"id": user_doc["homeowner_profile_id"]}, {"_id": 0})
        quotes = await db.quote_requests.find(
            {"homeowner_profile_id": user_doc["homeowner_profile_id"]}, {"_id": 0}
        ).sort("created_at", -1).to_list(10)

    conversations = await db.conversations.find(
        {"homeowner_user_id": user_doc["user_id"]}, {"_id": 0}
    ).sort("updated_at", -1).to_list(10)
    latest_payment = await get_latest_payment("quote_request", quotes[0]["id"] if quotes else None)
    return {
        "user": {k: v for k, v in user_doc.items() if k != "password_hash"},
        "profile": profile,
        "quotes": quotes,
        "latest_matches": quotes[0].get("matches", []) if quotes else [],
        "conversations": conversations,
        "latest_payment": latest_payment,
    }


@api_router.put("/profile/homeowner", response_model=HomeownerProfile)
async def upsert_homeowner_workspace(
    payload: HomeownerProfileCreate,
    request: Request,
) -> HomeownerProfile:
    user_doc = await get_current_user_doc(request)
    ensure_role(user_doc, "homeowner")
    now = utc_now_iso()

    if user_doc.get("homeowner_profile_id"):
        await db.homeowner_profiles.update_one(
            {"id": user_doc["homeowner_profile_id"]},
            {"$set": {**payload.model_dump(), "user_id": user_doc["user_id"], "updated_at": now}},
        )
        updated_profile = await db.homeowner_profiles.find_one(
            {"id": user_doc["homeowner_profile_id"]}, {"_id": 0}
        )
        return HomeownerProfile(**updated_profile)

    profile = HomeownerProfile(**payload.model_dump(), user_id=user_doc["user_id"])
    await db.homeowner_profiles.insert_one(profile.model_dump())
    await db.users.update_one(
        {"user_id": user_doc["user_id"]},
        {"$set": {"homeowner_profile_id": profile.id, "updated_at": now}},
    )
    return profile


@api_router.get("/profile/contractor")
async def get_contractor_workspace(request: Request) -> Dict[str, Any]:
    user_doc = await get_current_user_doc(request)
    ensure_role(user_doc, "contractor")
    profile = None
    if user_doc.get("contractor_profile_id"):
        profile = await db.contractor_profiles.find_one({"id": user_doc["contractor_profile_id"]}, {"_id": 0})

    conversations = await db.conversations.find(
        {"contractor_user_id": user_doc["user_id"]}, {"_id": 0}
    ).sort("updated_at", -1).to_list(10)
    latest_payment = await get_latest_payment(
        "contractor_subscription",
        profile["id"] if profile else None,
    )
    return {
        "user": {k: v for k, v in user_doc.items() if k != "password_hash"},
        "profile": profile,
        "conversations": conversations,
        "plan_catalog": CONTRACTOR_PLANS,
        "latest_payment": latest_payment,
    }


@api_router.put("/profile/contractor", response_model=ContractorProfile)
async def upsert_contractor_workspace(
    payload: ContractorProfileCreate,
    request: Request,
) -> ContractorProfile:
    user_doc = await get_current_user_doc(request)
    ensure_role(user_doc, "contractor")
    now = utc_now_iso()

    if user_doc.get("contractor_profile_id"):
        await db.contractor_profiles.update_one(
            {"id": user_doc["contractor_profile_id"]},
            {"$set": {**payload.model_dump(), "user_id": user_doc["user_id"], "updated_at": now}},
        )
        updated_profile = await db.contractor_profiles.find_one(
            {"id": user_doc["contractor_profile_id"]}, {"_id": 0}
        )
        return ContractorProfile(**updated_profile)

    profile = ContractorProfile(**payload.model_dump(), user_id=user_doc["user_id"])
    await db.contractor_profiles.insert_one(profile.model_dump())
    await db.users.update_one(
        {"user_id": user_doc["user_id"]},
        {"$set": {"contractor_profile_id": profile.id, "updated_at": now}},
    )
    return profile


@api_router.get("/conversations")
async def list_conversations(request: Request) -> Dict[str, Any]:
    user_doc = await get_current_user_doc(request)
    query = (
        {"homeowner_user_id": user_doc["user_id"]}
        if user_doc["role"] == "homeowner"
        else {"contractor_user_id": user_doc["user_id"]}
    )
    conversations = await db.conversations.find(query, {"_id": 0}).sort("updated_at", -1).to_list(100)
    return {"items": conversations}


@api_router.post("/conversations", response_model=ConversationThread)
async def start_conversation(payload: ConversationStartRequest, request: Request) -> ConversationThread:
    user_doc = await get_current_user_doc(request)
    ensure_role(user_doc, "homeowner")

    homeowner_profile_id = user_doc.get("homeowner_profile_id")
    if not homeowner_profile_id:
        raise HTTPException(status_code=400, detail="Complete your homeowner profile first.")

    quote_doc = await db.quote_requests.find_one(
        {"id": payload.quote_id, "homeowner_profile_id": homeowner_profile_id}, {"_id": 0}
    )
    if not quote_doc:
        raise HTTPException(status_code=404, detail="Quote request not found.")

    matched_contractor_ids = {match["contractor_id"] for match in quote_doc.get("matches", [])}
    if quote_doc.get("payment_status") != "paid":
        raise HTTPException(status_code=403, detail="Pay the homeowner match fee before messaging contractors.")
    if payload.contractor_id not in matched_contractor_ids:
        raise HTTPException(status_code=403, detail="You can only message contractors matched to your quote.")

    contractor_profile = await db.contractor_profiles.find_one({"id": payload.contractor_id}, {"_id": 0})
    if not contractor_profile or not contractor_profile.get("user_id"):
        raise HTTPException(status_code=400, detail="This contractor cannot receive messages yet.")

    existing_conversation = await db.conversations.find_one(
        {
            "quote_id": payload.quote_id,
            "homeowner_user_id": user_doc["user_id"],
            "contractor_profile_id": payload.contractor_id,
        },
        {"_id": 0},
    )
    if existing_conversation:
        return ConversationThread(**existing_conversation)

    initial_message_preview = payload.initial_message[:120]
    conversation = ConversationThread(
        quote_id=payload.quote_id,
        subject=payload.subject,
        homeowner_user_id=user_doc["user_id"],
        contractor_user_id=contractor_profile["user_id"],
        homeowner_profile_id=homeowner_profile_id,
        contractor_profile_id=payload.contractor_id,
        homeowner_name=user_doc["name"],
        contractor_name=contractor_profile.get("contact_name") or contractor_profile.get("company_name"),
        contractor_company_name=contractor_profile["company_name"],
        last_message_preview=initial_message_preview,
        homeowner_last_read_at=utc_now_iso(),
        unread_contractor_count=1,
    )
    await db.conversations.insert_one(conversation.model_dump())
    message = ConversationMessage(
        conversation_id=conversation.id,
        sender_user_id=user_doc["user_id"],
        sender_role="homeowner",
        content=payload.initial_message,
    )
    await db.messages.insert_one(message.model_dump())
    return conversation


@api_router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str, request: Request) -> Dict[str, Any]:
    user_doc = await get_current_user_doc(request)
    await get_accessible_conversation(conversation_id, user_doc)
    conversation = await mark_conversation_as_read(conversation_id, user_doc["role"])
    messages = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("created_at", 1).to_list(200)
    return {"conversation": conversation, "messages": messages}


@api_router.post("/conversations/{conversation_id}/messages", response_model=ConversationMessage)
async def add_conversation_message(
    conversation_id: str,
    payload: ConversationMessageRequest,
    request: Request,
) -> ConversationMessage:
    user_doc = await get_current_user_doc(request)
    conversation = await get_accessible_conversation(conversation_id, user_doc)
    attachments = sanitize_attachments(payload.attachments)
    if not payload.content.strip() and not attachments:
        raise HTTPException(status_code=400, detail="Message content or attachments are required.")

    now = utc_now_iso()
    message = ConversationMessage(
        conversation_id=conversation_id,
        sender_user_id=user_doc["user_id"],
        sender_role=user_doc["role"],
        content=payload.content.strip(),
        attachments=[MessageAttachment(**attachment) for attachment in attachments],
    )
    await db.messages.insert_one(message.model_dump())

    unread_updates = {
        "updated_at": now,
        "last_message_at": message.created_at,
        "last_message_preview": payload.content[:120] or f"Sent {len(attachments)} attachment(s)",
        "has_attachments": conversation.get("has_attachments", False) or bool(attachments),
    }
    if user_doc["role"] == "homeowner":
        unread_updates["homeowner_last_read_at"] = now
        unread_updates["unread_homeowner_count"] = 0
        unread_updates["unread_contractor_count"] = conversation.get("unread_contractor_count", 0) + 1
    else:
        unread_updates["contractor_last_read_at"] = now
        unread_updates["unread_contractor_count"] = 0
        unread_updates["unread_homeowner_count"] = conversation.get("unread_homeowner_count", 0) + 1

    await db.conversations.update_one(
        {"id": conversation_id},
        {"$set": unread_updates},
    )
    return message


@api_router.post("/conversations/{conversation_id}/follow-ups", response_model=FollowUpItem)
async def add_conversation_follow_up(
    conversation_id: str,
    payload: FollowUpCreateRequest,
    request: Request,
) -> FollowUpItem:
    user_doc = await get_current_user_doc(request)
    await get_accessible_conversation(conversation_id, user_doc)
    follow_up = FollowUpItem(**payload.model_dump())
    await db.conversations.update_one(
        {"id": conversation_id},
        {
            "$push": {"follow_ups": follow_up.model_dump()},
            "$set": {"updated_at": utc_now_iso()},
        },
    )
    return follow_up


@api_router.post("/conversations/{conversation_id}/follow-ups/{follow_up_id}/toggle")
async def toggle_follow_up_status(
    conversation_id: str,
    follow_up_id: str,
    request: Request,
) -> Dict[str, Any]:
    user_doc = await get_current_user_doc(request)
    conversation = await get_accessible_conversation(conversation_id, user_doc)
    updated_follow_ups: List[Dict[str, Any]] = []
    found = False
    for follow_up in conversation.get("follow_ups", []):
        if follow_up["id"] == follow_up_id:
            found = True
            follow_up["status"] = "done" if follow_up.get("status") != "done" else "open"
        updated_follow_ups.append(follow_up)
    if not found:
        raise HTTPException(status_code=404, detail="Follow-up not found.")
    await db.conversations.update_one(
        {"id": conversation_id},
        {"$set": {"follow_ups": updated_follow_ups, "updated_at": utc_now_iso()}},
    )
    return {"status": "updated"}


@api_router.get("/research/summary")
async def research_summary() -> Dict[str, Any]:
    return {
        **RESEARCH_SUMMARY,
        "roofle_benchmark": ROOFLE_BENCHMARK,
        "our_pricing": {
            "monthly": 245,
            "setup_fee": 1400,
            "annual": 3850,
        },
    }


@api_router.get("/plans")
async def get_plans() -> Dict[str, Any]:
    return {
        "roofle_benchmark": ROOFLE_BENCHMARK,
        "contractor_plans": [
            {**plan, "checkout_amount": get_package_checkout_amount(plan)} for plan in CONTRACTOR_PLANS
        ],
        "homeowner_packages": [
            {**plan, "checkout_amount": get_package_checkout_amount(plan)} for plan in HOMEOWNER_PACKAGES
        ],
        "recommended_mix": "Contractor subscriptions + homeowner match fee + priority routing is the healthiest V1 monetization blend.",
    }


@api_router.get("/contractors/featured", response_model=List[ContractorProfile])
async def get_featured_contractors() -> List[ContractorProfile]:
    contractors = await db.contractor_profiles.find({}, {"_id": 0}).sort("plan_status", -1).to_list(6)
    return [ContractorProfile(**contractor) for contractor in contractors]


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input_data: StatusCheckCreate) -> StatusCheck:
    status_obj = StatusCheck(client_name=input_data.client_name)
    await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks() -> List[StatusCheck]:
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    return [StatusCheck(**check) for check in status_checks]


@api_router.post("/homeowners/profile", response_model=HomeownerProfile)
async def create_homeowner_profile(payload: HomeownerProfileCreate) -> HomeownerProfile:
    homeowner = HomeownerProfile(**payload.model_dump())
    await db.homeowner_profiles.insert_one(homeowner.model_dump())
    return homeowner


@api_router.get("/homeowners/{profile_id}", response_model=HomeownerProfile)
async def get_homeowner_profile(profile_id: str) -> HomeownerProfile:
    homeowner = await db.homeowner_profiles.find_one({"id": profile_id}, {"_id": 0})
    if not homeowner:
        raise HTTPException(status_code=404, detail="Homeowner profile not found.")
    return HomeownerProfile(**homeowner)


@api_router.post("/contractors/profile", response_model=ContractorProfile)
async def create_contractor_profile(payload: ContractorProfileCreate) -> ContractorProfile:
    contractor = ContractorProfile(**payload.model_dump())
    await db.contractor_profiles.insert_one(contractor.model_dump())
    return contractor


@api_router.get("/contractors/{contractor_id}", response_model=ContractorProfile)
async def get_contractor_profile(contractor_id: str) -> ContractorProfile:
    contractor = await db.contractor_profiles.find_one({"id": contractor_id}, {"_id": 0})
    if not contractor:
        raise HTTPException(status_code=404, detail="Contractor profile not found.")
    return ContractorProfile(**contractor)


@api_router.post("/measurements", response_model=Measurement)
async def create_measurement(payload: MeasurementCreate) -> Measurement:
    homeowner = await db.homeowner_profiles.find_one({"id": payload.homeowner_profile_id}, {"_id": 0})
    if not homeowner:
        raise HTTPException(status_code=404, detail="Homeowner profile not found.")

    metrics = polygon_metrics(payload.points)
    measurement = Measurement(**payload.model_dump(), **metrics)
    await db.measurements.insert_one(measurement.model_dump())
    return measurement


@api_router.get("/measurements/{measurement_id}", response_model=Measurement)
async def get_measurement(measurement_id: str) -> Measurement:
    measurement = await db.measurements.find_one({"id": measurement_id}, {"_id": 0})
    if not measurement:
        raise HTTPException(status_code=404, detail="Measurement not found.")
    return Measurement(**measurement)


@api_router.post("/quotes", response_model=QuoteRequest)
async def create_quote_request(payload: QuoteRequestCreate) -> QuoteRequest:
    homeowner = await db.homeowner_profiles.find_one({"id": payload.homeowner_profile_id}, {"_id": 0})
    measurement = await db.measurements.find_one({"id": payload.measurement_id}, {"_id": 0})
    if not homeowner or not measurement:
        raise HTTPException(status_code=404, detail="Homeowner profile or measurement not found.")
    if payload.package_id not in PAYMENT_PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid package selected.")

    matches = await build_quote_matches(
        homeowner=homeowner,
        measurement=measurement,
        preferred_material=payload.preferred_material,
        financing_needed=payload.financing_needed,
    )
    quote_request = QuoteRequest(
        **payload.model_dump(),
        matches=[QuoteMatch(**match) for match in matches],
        homeowner_fee_due=PAYMENT_PACKAGES[payload.package_id]["price"],
    )
    await db.quote_requests.insert_one(quote_request.model_dump())
    return quote_request


@api_router.get("/quotes/{quote_id}", response_model=QuoteRequest)
async def get_quote_request(quote_id: str) -> QuoteRequest:
    quote_request = await db.quote_requests.find_one({"id": quote_id}, {"_id": 0})
    if not quote_request:
        raise HTTPException(status_code=404, detail="Quote request not found.")
    return QuoteRequest(**quote_request)


@api_router.get("/quotes/{quote_id}/matches")
async def get_quote_matches(quote_id: str) -> Dict[str, Any]:
    quote_request = await db.quote_requests.find_one({"id": quote_id}, {"_id": 0})
    if not quote_request:
        raise HTTPException(status_code=404, detail="Quote request not found.")
    return {
        "quote_id": quote_id,
        "status": quote_request["status"],
        "payment_status": quote_request["payment_status"],
        "matches": quote_request.get("matches", []),
    }


@api_router.get("/dashboard/overview")
async def get_dashboard_overview() -> Dict[str, Any]:
    recent_quotes = await db.quote_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    contractors = await db.contractor_profiles.find({}, {"_id": 0}).to_list(50)
    homeowners = await db.homeowner_profiles.count_documents({})
    measurements = await db.measurements.count_documents({})
    active_contractors = sum(1 for contractor in contractors if contractor.get("plan_status") == "active")

    top_regions: Dict[str, int] = {}
    for contractor in contractors:
        for area in contractor.get("service_areas", []):
            for region in area.get("regions", []):
                top_regions[region] = top_regions.get(region, 0) + 1

    return {
        "summary_cards": [
            {"label": "Active Contractors", "value": active_contractors, "detail": "US + Canada marketplace supply"},
            {"label": "Homeowner Profiles", "value": homeowners, "detail": "Needs-aware customer intake"},
            {"label": "Measurements", "value": measurements, "detail": "Manual-corrected roof polygons"},
            {"label": "Quote Requests", "value": len(recent_quotes), "detail": "Recent paid or pending matches"},
        ],
        "recent_quotes": recent_quotes,
        "featured_contractors": contractors[:4],
        "pricing_benchmark": {
            "roofle": ROOFLE_BENCHMARK,
            "ours": {"monthly": 245, "setup_fee": 1400, "annual": 3850},
        },
        "top_regions": [
            {"region": region, "contractor_count": count}
            for region, count in sorted(top_regions.items(), key=lambda item: item[1], reverse=True)[:6]
        ],
        "profit_playbook": [
            "Charge contractors monthly or annually for access to qualified matches.",
            "Charge homeowners a small seriousness fee to unlock contractor introductions.",
            "Use priority routing and financing-ready tagging to increase contractor ROI and retention.",
        ],
    }


@api_router.get("/admin/pricing-intelligence")
async def get_pricing_intelligence() -> Dict[str, Any]:
    return {
        "roofle_benchmark": ROOFLE_BENCHMARK,
        "recommended_pricing": {
            "contractor_monthly": 245,
            "contractor_setup": 1400,
            "contractor_monthly_due_today": 1645,
            "contractor_annual": 3850,
            "homeowner_standard_fee": 19,
            "homeowner_priority_fee": 39,
        },
        "why_this_model": [
            "Lower monthly barrier increases contractor adoption versus Roofle.",
            "Setup fee still protects onboarding economics.",
            "Homeowner request fee filters low-intent shoppers while remaining affordable.",
        ],
    }


@api_router.post("/payments/checkout/session", response_model=PaymentCheckoutResponse)
async def create_checkout_session(payload: CheckoutInitRequest, request: Request) -> PaymentCheckoutResponse:
    if payload.package_id not in PAYMENT_PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid package selected.")

    if payload.entity_type == "quote_request":
        entity = await db.quote_requests.find_one({"id": payload.entity_id}, {"_id": 0})
    else:
        entity = await db.contractor_profiles.find_one({"id": payload.entity_id}, {"_id": 0})

    if not entity:
        raise HTTPException(status_code=404, detail="Payment target not found.")

    package = PAYMENT_PACKAGES[payload.package_id]
    validate_package_for_entity(package, payload.entity_type)
    checkout_amount = get_package_checkout_amount(package)
    stripe_checkout = await get_stripe_checkout(request)
    return_path = normalize_path(payload.return_path)
    success_url = f"{payload.origin_url.rstrip('/')}{return_path}?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payload.origin_url.rstrip('/')}{return_path}"
    metadata = {
        "package_id": payload.package_id,
        "entity_type": payload.entity_type,
        "entity_id": payload.entity_id,
        "product_label": package["label"],
    }

    session_request = CheckoutSessionRequest(
        amount=checkout_amount,
        currency=package["currency"],
        success_url=success_url,
        cancel_url=cancel_url,
        metadata=metadata,
    )
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(session_request)

    transaction = {
        "id": new_id("pay"),
        "session_id": session.session_id,
        "amount": checkout_amount,
        "currency": package["currency"],
        "package_id": payload.package_id,
        "entity_type": payload.entity_type,
        "entity_id": payload.entity_id,
        "payment_status": "unpaid",
        "status": "initiated",
        "metadata": metadata,
        "processed": False,
        "processing": False,
        "created_at": utc_now_iso(),
        "updated_at": utc_now_iso(),
    }
    await db.payment_transactions.insert_one(transaction)
    return PaymentCheckoutResponse(url=session.url, session_id=session.session_id)


@api_router.get("/payments/checkout/status/{session_id}")
async def get_checkout_status(session_id: str, request: Request) -> Dict[str, Any]:
    stripe_checkout = await get_stripe_checkout(request)
    try:
        checkout_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    except Exception as exc:
        error_message = str(exc).lower()
        if "resource_missing" in error_message or "no such checkout.session" in error_message:
            raise HTTPException(status_code=404, detail="Checkout session not found.") from exc
        logger.exception("Stripe checkout status lookup failed for session %s", session_id)
        raise HTTPException(status_code=502, detail="Unable to retrieve checkout status right now.") from exc
    now = utc_now_iso()
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {
            "$set": {
                "status": checkout_status.status,
                "payment_status": checkout_status.payment_status,
                "metadata": checkout_status.metadata,
                "updated_at": now,
            }
        },
    )
    if checkout_status.payment_status == "paid":
        await apply_payment_effects(session_id)

    return {
        "status": checkout_status.status,
        "payment_status": checkout_status.payment_status,
        "amount_total": checkout_status.amount_total,
        "currency": checkout_status.currency,
        "metadata": checkout_status.metadata,
    }


@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request) -> Dict[str, Any]:
    stripe_checkout = await get_stripe_checkout(request)
    body = await request.body()
    webhook_response = await stripe_checkout.handle_webhook(
        body,
        request.headers.get("Stripe-Signature"),
    )

    await db.payment_transactions.update_one(
        {"session_id": webhook_response.session_id},
        {
            "$set": {
                "status": webhook_response.event_type,
                "payment_status": webhook_response.payment_status,
                "updated_at": utc_now_iso(),
            }
        },
    )
    if webhook_response.payment_status == "paid":
        await apply_payment_effects(webhook_response.session_id)

    return {
        "event_type": webhook_response.event_type,
        "event_id": webhook_response.event_id,
        "session_id": webhook_response.session_id,
        "payment_status": webhook_response.payment_status,
        "metadata": webhook_response.metadata,
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client() -> None:
    client.close()