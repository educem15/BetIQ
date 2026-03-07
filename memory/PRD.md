# RoofPro Marketplace PRD

## Original Problem Statement
There is this website: roofle.com it has a lot of problema, because it uses geolocation to measure roofs and it never properly wirks. Can we research it, recreate it, check for the problem and replicate it better?

## User Choices & Product Direction
- Build for both homeowners and roofing companies
- Connect both sides in one marketplace and get paid in the middle
- Research Roofle pricing and target pricing roughly 30% lower
- Launch for US + Canada
- Improve measurement with a more reliable user-guided approach than geolocation-only measurement
- Add a real landing page, role-separated pricing, login, Google sign-in, profile pages, gated messaging, and stronger UI trust signals
- UI goals: modern, intuitive, clean, secure-feeling, transparent, beautiful, and easy to use

## Architecture Decisions
- React frontend with public pages and protected role-aware routes
- FastAPI backend with MongoDB for users, sessions, homeowner profiles, contractor profiles, measurements, quote requests, conversations, messages, and payment transactions
- Session-cookie auth for email/password plus Emergent-managed Google sign-in callback/session exchange
- Role-aware workspaces: homeowner profile, contractor profile, dashboard, measurement flow, messages inbox
- Messaging rule enforced in backend: only homeowners can start a conversation, contractors can reply only after receiving a homeowner-created thread
- Roof measurement uses manual polygon input for transparency and correction
- Stripe Checkout remains the billing path for homeowner unlock fees and contractor plan activation
- Install-friendly web app metadata added for future mobile/PWA evolution

## What Has Been Implemented
### Public Experience
- Modern landing page explaining what the product does and how it works
- Header/menu with pricing entry separated from the homepage narrative
- Pricing page with role switcher for homeowner vs contractor pricing
- Upgraded UI language and layout to feel cleaner, more trustworthy, and more premium

### Auth & Access
- Email/password signup and login for homeowners and contractors
- Google sign-in entry flow with Emergent auth redirect/session exchange plumbing
- Protected routes for dashboard, profiles, messages, and measurement flow
- Secure session cookie handling and logout flow

### Role-Specific Product Surfaces
- Homeowner profile page with detailed project/profile fields
- Contractor profile page with company/service coverage, materials, certifications, and value props
- Role-aware dashboard with quick links, status cards, pricing intelligence, and workspace summaries
- Messages page with secure thread view for both roles

### Marketplace & Messaging Rules
- Homeowners can initiate contact only from matched contractor results
- Contractors cannot start conversations; they reply after homeowner initiation
- Messaging is gated behind paid homeowner match unlock status
- Conversations and messages stored and retrieved via protected APIs

### Quote & Measurement Flow
- Authenticated homeowner measurement wizard
- Address search + sample roof + manual polygon outline workspace
- Measurement save, quote request creation, and routed contractor preview
- Homeowner package selection before unlock payment

### Business Model / Pricing Intelligence
- Roofle benchmark research preserved in-product and in admin intelligence APIs
- Role-separated pricing surface rather than aggressive homepage pricing exposure
- Contractor pricing and homeowner unlock packages remain available in structured pricing flows

### Test / Quality State
- Pytest regression coverage now includes marketplace APIs and new auth/profile/conversation flows
- UI smoke coverage validated landing, pricing, signup/login, protected routing, profile pages, messages, measurement flow, dashboard, and role-aware behavior

## Prioritized Backlog
### P0
- Complete full end-to-end Google sign-in callback verification inside the full user journey
- Add complete paid-checkout completion UX polish for both homeowner and contractor post-payment returns
- Add account recovery, password reset, and stronger auth session management UX
- Add richer contractor lead-response workflows and unread indicators in messaging

### P1
- Add editable polygon handles / better satellite map options for more precise roof correction
- Add saved project history and downloadable quote/measurement summaries for homeowners
- Add contractor gallery/reviews/trust badges and lead response SLAs in profile pages
- Add recurring contractor subscription lifecycle management (renewals, cancellations, retries)

### P2
- Native/mobile packaging refinement for app-store distribution
- Notifications (email/SMS/push) for new matches and conversation activity
- Advanced admin analytics for conversion, pricing, and lead quality
- Multi-market rollout support beyond US + Canada

## Next Tasks
- Polish payments and Google sign-in end-to-end completion states
- Expand inbox UX with unread states, attachments, and better contractor follow-up tools
- Upgrade roof canvas precision and add more trust-building contractor profile content
