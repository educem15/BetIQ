# RoofPro Marketplace PRD

## Original Problem Statement
There is this website: roofle.com it has a lot of problema, because it uses geolocation to measure roofs and it never properly wirks. Can we research it, recreate it, check for the problem and replicate it better?

## Current Product Direction
- Roofing marketplace for homeowners + contractors in US/Canada
- Better measurement than Roofle via guided user-corrected roof outlining
- Platform monetizes through homeowner unlock fees + contractor plans
- Role-based product with separated pricing, secure auth, gated messaging, strong trust signals, and mobile-friendly UX

## Architecture Decisions
- React frontend with public pages + protected role-aware routes
- FastAPI + MongoDB backend for users, sessions, profiles, measurements, quotes, payments, conversations, messages, and follow-ups
- Session-cookie auth for email/password plus Emergent Google sign-in flow
- Conversation model supports unread counters, attachments (images/PDFs), and follow-up items
- Logged-in mobile navigation is provided via a bottom nav to move the app closer to app-store-ready UX

## What Is Implemented
### Public / Growth UX
- Modern landing page explaining what the platform does and how it works
- Pricing page with homeowner vs contractor role switcher
- Auth page with email/password + Google sign-in entry point

### Role-Specific Product UX
- Homeowner profile page with detailed project needs, payment status card, and enriched contractor trust cards
- Contractor profile page with company story, insurance/license details, gallery images, review highlights, ratings, and payment snapshot
- Role-aware dashboard with workspace cards and payment return banner/status handling
- Logged-in-only mobile bottom navigation for app-style movement between core pages

### Messaging / Inbox UX
- Homeowner-first conversation model remains enforced
- Richer inbox with unread states, attachment staging, image/PDF message attachments, and follow-up tools
- Conversation threads auto-mark read when opened and show attachment previews/downloads

### Quote / Payment / Measurement
- Guided measurement flow remains intact and tied to homeowner profiles
- Improved payment-return handling so invalid checkout session IDs no longer crash the backend
- Homeowner and contractor workspaces both surface latest payment snapshots

### Stability / Verification
- Loading issue addressed and homepage verified as loading successfully
- Backend regression suite now passes 16/16 tests, including conversation enhancements and payment-status hardening
- Browser checks validated homepage load, protected auth flows, enriched messages UI, and new attachment/follow-up surfaces

## Prioritized Backlog
### P0
- Complete polished live payment success/processing UX on every post-checkout entry path
- Fully validate Google sign-in callback end-to-end in production UX
- Add secure file storage service for larger attachments instead of storing inline payloads
- Add push/email notifications for new messages and follow-up reminders

### P1
- Add deeper contractor trust surfaces: reviews module, before/after gallery management, certifications badges
- Add mobile-first chat refinements: better small-screen composer, attachment camera flow, and unread tabs
- Add recurring contractor subscription lifecycle management (renewal, cancellation, retries)
- Add quote/project history timeline for homeowners

### P2
- Native app packaging / install polish for app-store distribution
- Admin analytics for conversion, retention, message responsiveness, and lead quality
- Multi-market expansion beyond US + Canada

## Next Tasks
- Build true push-style notifications and message reminder system
- Add production-ready attachment storage and richer media previews
- Expand contractor trust layer with reviews/gallery management and stronger public-facing proof
