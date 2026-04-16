# EVOLVE HR - Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                              │
├──────────────────────┬──────────────────────┬──────────────────────┤
│  Marketing Site      │  Login/Register      │  Client Dashboard    │
│  - Hero Section      │  Modal               │  - Ticket View       │
│  - Services          │  - Auth Forms        │  - New Ticket        │
│  - Contact Form      │  - Validation        │  - Profile           │
└──────────────────────┴──────────────────────┴──────────────────────┘
           │                    │                        │
           └────────────────────┼────────────────────────┘
                                │
                    HTTP/HTTPS  │  REST API
                                │
                    ┌───────────▼──────────┐
                    │   Express Server     │
                    │   (Node.js)          │
                    ├──────────────────────┤
                    │  Middleware Layer    │
                    │  - CORS              │
                    │  - Session           │
                    │  - Body Parser       │
                    ├──────────────────────┤
                    │  Route Handlers      │
                    │  - /api/auth         │
                    │  - /api/tickets      │
                    │  - /api/contact      │
                    │  - /api/hubspot      │
                    ├──────────────────────┤
                    │  Services            │
                    │  - AuthService       │
                    │  - HubSpotService    │
                    └──────────┬───────────┘
                               │
                ┌──────────────┼──────────────┐
                │              │              │
                │              │              │
         ┌──────▼────┐  ┌──────▼────┐  ┌──────▼────┐
         │ Sessions  │  │   JWT     │  │ Memory    │
         │ (Cookie)  │  │  (Token)  │  │ (Cache)   │
         └───────────┘  └───────────┘  └───────────┘
                │
                │         HubSpot API
                │         (HTTPS)
         ┌──────▼──────────────────────────┐
         │    HubSpot CRM                   │
         ├──────────────────────────────────┤
         │  Contacts                        │
         │  - Email                         │
         │  - Name                          │
         │  - Company                       │
         │  - Phone                         │
         ├──────────────────────────────────┤
         │  Tickets                         │
         │  - Subject                       │
         │  - Description                   │
         │  - Status                        │
         │  - Priority                      │
         │  - Associated Contact            │
         └──────────────────────────────────┘
```

## Data Flow Diagrams

### Registration Flow
```
User Input
  │
  ├─→ Frontend Validation
  │      │
  │      ├─→ POST /api/auth/register
  │             │
  │             ├─→ Backend Validation
  │             │      │
  │             │      ├─→ Check Email Exists
  │             │      │      │
  │             │      │      └─→ HubSpot API: searchContacts(email)
  │             │      │
  │             │      ├─→ Create Contact in HubSpot
  │             │      │      │
  │             │      │      └─→ HubSpot API: createContact(data)
  │             │      │
  │             │      ├─→ Generate JWT Token
  │             │      │
  │             │      └─→ Create Session
  │             │
  │             └─→ Return Token + User Data
  │
  └─→ Store Token & Redirect to Dashboard
```

### Login Flow
```
User Input (Email + Password)
  │
  ├─→ Frontend Validation
  │      │
  │      ├─→ POST /api/auth/login
  │             │
  │             ├─→ Backend Validation
  │             │      │
  │             │      ├─→ Fetch Contact from HubSpot
  │             │      │      │
  │             │      │      └─→ HubSpot API: getContactByEmail(email)
  │             │      │
  │             │      ├─→ Verify Password (custom logic)
  │             │      │
  │             │      ├─→ Generate JWT Token
  │             │      │
  │             │      └─→ Create Session
  │             │
  │             └─→ Return Token + User Data
  │
  └─→ Store Token & Redirect to Dashboard
```

### Ticket Creation Flow
```
User Input (Subject + Description)
  │
  ├─→ Frontend Validation
  │      │
  │      ├─→ POST /api/tickets
  │             (Authorization Header: Bearer TOKEN)
  │             │
  │             ├─→ Verify JWT Token
  │             │      │
  │             │      └─→ Extract ContactID from Token
  │             │
  │             ├─→ Backend Validation
  │             │      │
  │             │      ├─→ Validate Subject & Description
  │             │      │
  │             │      └─→ Create Ticket in HubSpot
  │             │             │
  │             │             ├─→ HubSpot API: createTicket(data)
  │             │             │
  │             │             └─→ Associate with Contact
  │             │
  │             └─→ Return Success + TicketID
  │
  └─→ Refresh Tickets List & Show Notification
```

### Contact Form Submission Flow
```
User Input (Name, Email, Message)
  │
  ├─→ Frontend Validation
  │      │
  │      ├─→ POST /api/contact
  │             (No Authorization Required)
  │             │
  │             ├─→ Backend Validation
  │             │      │
  │             │      ├─→ Check if Contact Exists
  │             │      │      │
  │             │      │      └─→ HubSpot API: getContactByEmail(email)
  │             │      │
  │             │      ├─→ Create Contact (if new)
  │             │      │      │
  │             │      │      └─→ HubSpot API: createContact(data)
  │             │      │
  │             │      ├─→ Create Ticket for Inquiry
  │             │      │      │
  │             │      │      └─→ HubSpot API: createTicket(data)
  │             │      │             └─→ Associate with Contact
  │             │      │
  │             │      └─→ Send Response
  │             │
  │             └─→ Return Success Message
  │
  └─→ Show Confirmation & Clear Form
```

## Module Interactions

### Frontend Modules
```
┌────────────────────────────────────┐
│         main.js                    │
│  - Modal Management                │
│  - Navigation                      │
│  - Page Interactions               │
└────────────────┬───────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
┌───────▼──────────┐  ┌──▼─────────────┐
│    auth.js       │  │  dashboard.js  │
│  - Login Form    │  │  - Tickets     │
│  - Register      │  │  - Create Form │
│  - Token Mgmt    │  │  - Profile     │
│  - Auth Helpers  │  │  - Settings    │
└──────────────────┘  └────────────────┘
```

### Backend Modules
```
┌──────────────────────────────────┐
│       index.js (Express App)     │
│  - Middleware Setup              │
│  - Route Registration            │
│  - Error Handling                │
└──────────────┬───────────────────┘
               │
      ┌────────┼────────┐
      │        │        │
 ┌────▼─────┐ │   ┌───▼──────┐
 │ Routes   │ │   │Services   │
 │ - auth   │◄┤   │ - Auth    │
 │ - tickets│ │   │ - HubSpot │
 │ - contact│ │   └───┬───────┘
 │ - hubspot│ │       │
 └──────────┘ │   ┌───▼──────────┐
              │   │  Middleware  │
              │   │  - Token Auth│
              │   │  - Session   │
              │   └──────────────┘
              └──────────────┐
                             │
                      ┌──────▼───────┐
                      │ HubSpot API  │
                      └──────────────┘
```

## Authentication Architecture

### Token-Based (JWT)
```
Login → Generate JWT Token → Store in localStorage
            │
            ├─ Header: JWT algorithms & type
            ├─ Payload: contactId, email, name, exp
            └─ Signature: Signed with JWT_SECRET

Each Request:
  Header: Authorization: Bearer <JWT_TOKEN>
    │
    ├─ Middleware: Verify & Decode Token
    ├─ Extract: contactId, email, name
    └─ Attach: req.user
```

### Session-Based
```
Login → Create Session → Store Session ID in Cookie
          │
          ├─ Session Storage: In-memory (session library)
          ├─ Cookie: httpOnly, Secure, SameSite
          └─ Session Data: user object

Each Request:
  Cookie: connect.sid=<session_id>
    │
    ├─ Middleware: Retrieve Session
    ├─ Verify: Session exists & valid
    └─ Attach: req.session.user
```

### Dual Auth (Token + Session)
- Token for API calls (mobile apps, external clients)
- Session for web browser (traditional web app)
- Can use either, middleware checks both

## Security Architecture

### Frontend Security
```
User Input → Validation → Sanitization → API Call
                │           │
                │           └─ escapeHtml()
                │
                └─ Required fields
                  └─ Email format
                  └─ Password strength

Response Data:
  - XSS Prevention: escapeHtml()
  - CSRF: Implicit via session/token
  - Local Storage: No sensitive data except token
```

### Backend Security
```
Request → Auth Middleware → Route Handler → Service
            │
            ├─ Verify JWT
            ├─ Check Session
            ├─ Extract User ID
            └─ Attach to req.user

Service Layer:
  - Validate Input
  - Check Permissions
  - Query HubSpot
  - Return Data

Response:
  - Don't expose errors
  - Use appropriate status codes
  - Log sensitive operations
```

### API Security
```
HTTPS ─ Encrypted communication
  │
  ├─ CORS ─ Restrict origins
  ├─ Rate Limiting ─ Prevent abuse
  ├─ Input Validation ─ Prevent injection
  └─ Error Handling ─ No stack traces exposed
```

## Scalability Considerations

### Current (Single Server)
```
All-in-one:
  - Node.js server
  - Express app
  - Session memory
  - HubSpot API calls
```

### Future (Multiple Servers)
```
Load Balancer
    │
    ├─→ Server 1 ┐
    ├─→ Server 2 ├─→ Redis (Sessions)
    └─→ Server 3 ┘      │
                         └─→ Database (Cache)
                              │
                              └─→ HubSpot API
```

## Performance Optimization

### Frontend
- Static asset caching
- CSS/JS minification
- Image optimization
- Lazy loading

### Backend
- Response caching (Redis)
- Database query optimization
- API rate limiting
- Load balancing

### API Calls
- Batch requests where possible
- Cache HubSpot responses
- Implement pagination
- Use webhook notifications

## Monitoring & Observability

```
┌─────────────────────────────────┐
│    Application Monitoring       │
├─────────────────────────────────┤
│  PM2 Plus (Process)             │
│  - CPU, Memory                  │
│  - Restart Count                │
│  - Error Rate                   │
├─────────────────────────────────┤
│  Sentry (Error Tracking)        │
│  - Frontend Errors              │
│  - Backend Exceptions           │
│  - Source Maps                  │
├─────────────────────────────────┤
│  LogRocket (Session Replay)     │
│  - User Actions                 │
│  - Network Requests             │
│  - Console Logs                 │
├─────────────────────────────────┤
│  Custom Logging                 │
│  - HubSpot API Calls            │
│  - Auth Events                  │
│  - Error Details                │
└─────────────────────────────────┘
```

## Deployment Architecture

```
┌──────────────────────────────────────┐
│        Domain: evolvehrteam.com      │
└──────────────────────┬───────────────┘
                       │
            ┌──────────▼───────────┐
            │    Reverse Proxy     │
            │    (nginx/Apache)    │
            │  - SSL/TLS           │
            │  - Load Balancing    │
            │  - Caching           │
            └──────────┬───────────┘
                       │
      ┌────────────────┼────────────────┐
      │                │                │
   ┌──▼──┐         ┌──▼──┐         ┌──▼──┐
   │Prod │         │Prod │         │Prod │
   │App1 │         │App2 │         │App3 │
   └──┬──┘         └──┬──┘         └──┬──┘
      │                │                │
      └────────────────┼────────────────┘
                       │
            ┌──────────▼───────────┐
            │  Session Store       │
            │  (Redis)             │
            └──────────────────────┘
                       │
            ┌──────────▼───────────┐
            │  HubSpot API         │
            │  (External)          │
            └──────────────────────┘
```

---

**This architecture ensures scalability, security, and maintainability of the EVOLVE HR platform.**
