# Auth Testing Notes

## Implemented Auth Flows
- Email/password registration and login for `homeowner` and `contractor` roles
- Emergent-managed Google sign-in button and session exchange flow via `/api/auth/oauth/session`
- Session cookie auth with protected profile, measurement, dashboard, and messages routes

## Redirect Rules
- Google auth redirect URL in frontend uses `window.location.origin + "/dashboard"`
- After callback/session exchange, users are routed by role:
  - homeowner -> `/homeowner/profile`
  - contractor -> `/contractor/profile`

## Role Rules
- Homeowners can access quote measurement flow and initiate conversations
- Contractors can access contractor profile and reply only after homeowner-created thread exists

## Messaging Rules
- Conversation creation requires:
  - authenticated homeowner
  - matched contractor from that homeowner's quote
  - paid homeowner match fee
- Contractors cannot start conversations; they can only reply inside an existing thread
