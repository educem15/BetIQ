# RoofPro Marketplace PRD

## Original Problem Statement
There is this website: roofle.com it has a lot of problema, because it uses geolocation to measure roofs and it never properly wirks. Can we research it, recreate it, check for the problem and replicate it better?

## User Choices & Business Direction
- Build for both homeowners and roofing companies
- Connect both sides in one marketplace and get paid in the middle
- Research Roofle pricing and charge 30% less
- Launch for US + Canada
- Improve the measurement flow using a more reliable approach than geolocation-only roof measurement
- Add missing product needs capture for profile pages and make the structure mobile-app-friendly

## Architecture Decisions
- React frontend with route-based pages: marketing homepage, measurement flow, marketplace dashboard
- FastAPI backend with MongoDB collections for homeowner profiles, contractor profiles, measurements, quote requests, and payment transactions
- Stripe Checkout integration for homeowner match fees and contractor activation payments
- Manual-correction measurement model using polygon points instead of geolocation-only estimation
- API-first data model so the product can later extend into native or store-distributed mobile apps
- PWA-style metadata added via web manifest and install-ready branding assets

## What Has Been Implemented
- Roofle research summary surfaced in-product with issue analysis and pricing benchmark
- Pricing strategy set 30% below Roofle benchmark: contractor monthly $245 + $1400 setup, annual $3850, homeowner fees $19/$39
- Homepage with premium positioning, research findings, monetization explanation, and contractor marketplace preview
- Homeowner profile wizard capturing contact details, property details, budget, urgency, financing, insurance, material preference, and timeline
- Measurement workspace with address search, sample roof loading, manual polygon roof outlining, live area/perimeter calculations, and saved measurement records
- Quote request creation with contractor match scoring based on region, materials, financing support, and capacity
- Dashboard with overview metrics, latest quote, contractor onboarding, contractor plan purchase flow, and admin pricing intelligence
- Stripe checkout session creation, payment transaction storage, status polling, webhook endpoint, and post-payment activation logic
- Package/entity validation to prevent mismatched payment flows
- Null-safe contractor matching logic verified after testing-agent fix
- Manifest and app icons for install-friendly web app presentation

## Testing & Validation
- Backend API self-tested with curl for research, plans, dashboard, homeowner creation, measurement creation, quote creation, and Stripe checkout session/status
- Frontend Playwright screenshot flows validated homepage load, measurement wizard progression, quote request creation path, and contractor checkout redirect
- Automated test suite present at /app/backend/tests/test_marketplace_api.py and verified with REACT_APP_BACKEND_URL set (6 passed)

## Prioritized Backlog
### P0
- Add true recurring contractor subscription lifecycle (renewal, billing retries, downgrade/cancel states)
- Complete real payment confirmation UX after successful Stripe payment return on both homeowner and contractor flows
- Add authenticated accounts and role-based sessions for homeowners, contractors, and admins
- Improve map UX with draggable/editable polygon handles and satellite imagery provider integration

### P1
- Add contractor lead inbox workflow with accept/decline states and follow-up tracking
- Add homeowner saved projects/history and downloadable quote summaries
- Add advanced admin analytics for CAC, lead quality, region demand, and conversion rate monitoring
- Add notifications (email/SMS) for new matches and payment confirmations

### P2
- Add financing partner integrations and proposal generation
- Add contractor reviews, trust badges, and homeowner comparison tools
- Add bilingual content and more regional launch templates beyond US/Canada
- Prepare native wrappers and mobile-specific onboarding for store submission

## Next Tasks
- Wire real account auth and role-specific persistence
- Add recurring billing and renewal management for contractors
- Upgrade the roof canvas into a more precise satellite/editing experience
- Build lead follow-up workflows that help contractors close more jobs
