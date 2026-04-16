# EVOLVE HR - Complete Code Analysis

## Executive Summary
The EVOLVE HR application is a Node.js/Express-based HR services portal integrated with HubSpot. The root cause of the "Email already registered" error issue stems from **case-sensitive email filtering** combined with **inadequate error handling** and **session state management issues**.

---

## 1. COMPLETE AUTHENTICATION FLOW

### Registration Flow (`POST /api/auth/register`)
```
1. User submits: email, password, firstName, lastName, company, phone
2. Server validates required fields (email, password, firstName, lastName)
3. Calls: HubSpotService.getContactByEmail(email)
   - Makes API call with case-sensitive EQ filter
   - Returns contact object if found, null if not found
4. If contact exists:
   - Returns 409: "Email already registered"
5. If contact NOT found:
   - Creates new contact in HubSpot
   - Generates JWT token
   - Sets req.session.user (MemoryStore)
   - Returns 201 with token + user data
```

**Storage On Success:**
- Client: localStorage.setItem('authToken', token)
- Client: localStorage.setItem('user', JSON.stringify(user))
- Server: req.session.user = {...}

---

## 2. LOGIN FLOW (`POST /api/auth/login`)
```
1. User submits: email, password
2. Calls: HubSpotService.getContactByEmail(email)
3. If contact NOT found:
   - Returns 401: "Invalid credentials"
4. If contact found:
   - Generates JWT token
   - Sets req.session.user (MemoryStore)
   - Returns 200 with token + user data
```

---

## 3. DATA STORAGE ANALYSIS

### ❌ NO Local Database Found
- No SQLite, MongoDB, MySQL files
- No JSON-based data files for contact storage
- Backend relies 100% on HubSpot API calls

### Server-Side Session Storage
**Location:** `server/index.js` (lines 19-27)
```javascript
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict'
  }
}));
```

**Issue:** Uses default **MemoryStore**
- Sessions stored in server RAM only
- Lost on server restart
- No persistence across instances
- Suitable for single-server dev only
- Memory leak potential over time

### Client-Side Storage
**Location:** `public/js/auth.js` (lines 33-34, 85-86)
```javascript
localStorage.setItem('authToken', data.token);
localStorage.setItem('user', JSON.stringify(data.user));

// Later retrieval:
function getAuthHeader() {
  const token = localStorage.getItem('authToken');
  return { 'Authorization': `Bearer ${token}`, ... };
}
```

---

## 4. HUBSPOT SERVICE ANALYSIS

### Email Lookup Implementation
**File:** `server/services/hubspotService.js` (lines 110-130)
```javascript
static async getContactByEmail(email) {
  try {
    const response = await hubspotClient.get(`/crm/v3/objects/contacts`, {
      params: {
        limit: 1,
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: 'EQ',           // ← CASE-SENSITIVE!
            value: email              // ← No normalization
          }]
        }]
      }
    });
    
    return response.data.results.length > 0 ? response.data.results[0] : null;
  } catch (error) {
    // Error thrown if API fails
    throw new Error(...);
  }
}
```

### Create Contact Implementation
**File:** `server/services/hubspotService.js` (lines 89-110)
```javascript
static async createContact(email, firstName, lastName, phone = '', company = '') {
  try {
    const response = await hubspotClient.post('/crm/v3/objects/contacts', {
      properties: {
        email,                // ← No normalization!
        firstname: firstName,
        lastname: lastName,
        phone: phone || '',
        company: company || ''
      }
    });
    return response.data;
  } catch (error) {
    throw new Error(...);
  }
}
```

---

## 5. BUGS IDENTIFIED

### 🔴 BUG #1: Case-Sensitive Email Filter (PRIMARY ROOT CAUSE)
**Severity:** HIGH  
**Location:** `server/services/hubspotService.js` line 117

**Problem:**
```
HubSpot's 'EQ' operator is CASE-SENSITIVE
- Email: "John@Example.com" ≠ "john@example.com"
- Registration with "John@Example.com" stores it as-is
- Login attempt with "john@example.com" doesn't find it
- Could create DUPLICATE contacts with same email, different cases
```

**Impact:**
- Users can register same email multiple times with different cases
- "Email already registered" error occurs inconsistently
- Contact data scattered across HubSpot with variations

**Example:**
```
POST /api/auth/register { email: "TEST@EXAMPLE.COM", ... }
→ Creates contact, returns 201

POST /api/auth/register { email: "test@example.com", ... }
→ getContactByEmail() doesn't find it (case mismatch)
→ Creates ANOTHER contact, returns 201

Result: Two contacts in HubSpot with same email, different cases
```

---

### 🔴 BUG #2: No Email Normalization
**Severity:** HIGH  
**Locations:** 
- `server/services/hubspotService.js` line 99 (createContact)
- `server/services/hubspotService.js` line 117 (getContactByEmail)
- `server/routes/auth.js` line 64 (register endpoint)

**Problem:**
Email addresses should always be lowercased before lookup/storage
- RFC 5321: Email local parts are case-sensitive
- RFC 5321: Email domain parts are case-insensitive
- Industry standard: normalize to lowercase for comparison

**Current Code:** No normalization
```javascript
// Should be:
const normalizedEmail = email.toLowerCase().trim();
```

---

### 🔴 BUG #3: Inadequate Error Handling in Registration
**Severity:** MEDIUM  
**Location:** `server/routes/auth.js` lines 63-68

**Problem:**
```javascript
const existing = await HubSpotService.getContactByEmail(email);
console.log(`Contact lookup result:`, existing ? `Found contact ID: ${existing.id}` : 'No contact found');
if (existing) {
  return res.status(409).json({ error: 'Email already registered' });
}
```

If `getContactByEmail()` throws an error (network timeout, auth error, API limit), it propagates to the general error handler and returns 500.

**User doesn't know:**
- Is the email really registered?
- Is it an API error?
- Should they retry?

**Should differentiate:**
```javascript
try {
  const existing = await HubSpotService.getContactByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }
} catch (checkError) {
  // Different handling for API errors vs business logic
  console.error('Could not verify email availability:', checkError);
  return res.status(503).json({ 
    error: 'Service unavailable. Please try again later.',
    retryable: true 
  });
}
```

---

### 🟡 BUG #4: Memory-Only Session Store (Session Loss)
**Severity:** MEDIUM (Production) / LOW (Development)  
**Location:** `server/index.js` lines 19-27

**Problem:**
```javascript
app.use(session({
  // ... no 'store' parameter specified
  // Defaults to MemoryStore
}));
```

**Issues:**
1. Sessions lost on server restart (exit code 137 seen in terminal history)
2. Each server instance has separate session memory
3. Load balancer would break sessions across instances
4. Memory leak: sessions never persist/garbage collected properly
5. No session persistence possible

**Example:**
```
1. User registers, session created in RAM
2. Server crashes/restarts (exit code 137)
3. User's session vanishes
4. User must re-login
```

---

### 🟡 BUG #5: No API Token Validation at Startup
**Severity:** LOW  
**Location:** `server/index.js` missing startup check

**Problem:**
No verification that `HUBSPOT_PRIVATE_APP_TOKEN` is valid before starting server
- If token is expired/invalid, server starts successfully but all API calls fail
- Users get unclear error messages
- No early notification of configuration issues

**Current Code:**
```javascript
app.listen(PORT, () => {
  console.log(`🔌 HubSpot Integration: ${process.env.HUBSPOT_PRIVATE_APP_TOKEN ? '✓ Configured' : '✗ Not configured'}`);
  // Only checks if token EXISTS, not if it's VALID
});
```

---

### 🟡 BUG #6: Contact Route Has Same Issues
**Severity:** MEDIUM  
**Location:** `server/routes/contact.js` lines 10-20

```javascript
let contact = await HubSpotService.getContactByEmail(email);
if (!contact) {
  // Parse name
  const [firstName, ...lastNameParts] = name.split(' ');
  const lastName = lastNameParts.join(' ') || 'Contact';
  
  // Create contact
  contact = await HubSpotService.createContact(...);
}
```

Same case-sensitivity and normalization issues as registration flow.
Could create duplicate contacts from contact form submissions.

---

### 🟡 BUG #7: Missing Error Context in API Responses
**Severity:** LOW  
**Locations:** Multiple service methods

**Problem:**
Error responses don't include enough context:
```javascript
throw new Error(`Failed to fetch contact: ${error.response?.data?.message || error.message}`);
```

This gets caught in route handlers and returns:
```javascript
res.status(500).json({ error: error.message });
```

Better approach:
```javascript
{
  error: 'Failed to verify email',
  code: 'EMAIL_VERIFICATION_FAILED',
  retryable: true,
  timestamp: new Date().toISOString()
}
```

---

## 6. ROOT CAUSE OF "EMAIL ALREADY REGISTERED" ERROR

### Most Likely Scenario:
1. User registers with email: `John@Example.com`
2. HubSpot stores it exactly as provided (case preserved)
3. User tries to register again with: `john@example.com`
4. getContactByEmail uses case-sensitive 'EQ' filter
5. Filter doesn't match: `john@example.com` ≠ `John@Example.com`
6. Returns null
7. System tries to create new contact with `john@example.com`
8. HubSpot rejects it: "Email already exists in system"
9. Error propagates to user

### Secondary Scenario:
1. Contact created through contact form submission
2. Email has different case than registration attempt
3. getContactByEmail doesn't find it (case mismatch)
4. Reg flow checks if it exists (doesn't find it due to case)
5. Tries to create → HubSpot says duplicate

### Why HubSpot Shows No Contacts But Error Occurs:
- HubSpot UI may be showing case-normalized view or filtered list
- Contacts exist but in different cases than user expects
- API call uses 'EQ' operator (case-sensitive)
- HubSpot's duplicate detection is case-INSENSITIVE (correct behavior)
- Result: System allows duplicate case variations, but backend only finds one

---

## 7. RECOMMENDED FIXES

### Priority 1: Critical Fixes

#### Fix 1A: Email Normalization in getContactByEmail()
**File:** `server/services/hubspotService.js` line 117

```javascript
static async getContactByEmail(email) {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    const response = await hubspotClient.get(`/crm/v3/objects/contacts`, {
      params: {
        limit: 1,
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: 'EQ',
            value: normalizedEmail  // ← Use normalized email
          }]
        }]
      }
    });
    
    return response.data.results.length > 0 ? response.data.results[0] : null;
  } catch (error) {
    console.error('HubSpot Error - Get Contact:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    throw new Error(`Failed to fetch contact: ${error.response?.data?.message || error.message}`);
  }
}
```

#### Fix 1B: Email Normalization in createContact()
**File:** `server/services/hubspotService.js` line 99

```javascript
static async createContact(email, firstName, lastName, phone = '', company = '') {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    const response = await hubspotClient.post('/crm/v3/objects/contacts', {
      properties: {
        email: normalizedEmail,  // ← Use normalized email
        firstname: firstName,
        lastname: lastName,
        phone: phone || '',
        company: company || ''
      }
    });
    return response.data;
  } catch (error) {
    console.error('HubSpot Error - Create Contact:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    throw new Error(`Failed to create contact: ${error.response?.data?.message || error.message}`);
  }
}
```

#### Fix 1C: Email Normalization in Auth Routes
**File:** `server/routes/auth.js` lines 64 and 12

```javascript
// In register endpoint (line 64)
const normalizedEmail = email.toLowerCase().trim();
console.log(`Checking if email exists: ${normalizedEmail}`);
const existing = await HubSpotService.getContactByEmail(normalizedEmail);

// In login endpoint (line 12)
const normalizedEmail = email.toLowerCase().trim();
const contact = await HubSpotService.getContactByEmail(normalizedEmail);
```

### Priority 2: Important Fixes

#### Fix 2A: Better Error Handling for Registration
**File:** `server/routes/auth.js` lines 63-68

```javascript
// Check if contact already exists
console.log(`Checking if email exists: ${normalizedEmail}`);
let existing;
try {
  existing = await HubSpotService.getContactByEmail(normalizedEmail);
} catch (checkError) {
  console.error('Email verification failed:', checkError);
  return res.status(503).json({ 
    error: 'Unable to verify email availability. Please try again later.',
    code: 'EMAIL_VERIFICATION_FAILED',
    retryable: true
  });
}

if (existing) {
  return res.status(409).json({ error: 'Email already registered' });
}
```

#### Fix 2B: Persistent Session Store
**File:** `server/index.js` - Add to dependencies first

Install: `npm install connect-redis redis` or `npm install connect-mongo mongoose`

Replace session middleware:
```javascript
const RedisStore = require('connect-redis').default;
const { createClient } = require('redis');

// Create Redis client
const redisClient = createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
});
redisClient.connect();

app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  }
}));
```

### Priority 3: Enhancement Fixes

#### Fix 3A: API Token Validation at Startup
**File:** `server/index.js` before listening

```javascript
// Validate HubSpot configuration
async function validateHubSpotConnection() {
  try {
    if (!process.env.HUBSPOT_PRIVATE_APP_TOKEN) {
      throw new Error('HUBSPOT_PRIVATE_APP_TOKEN not set in environment');
    }
    
    // Test with a simple API call
    const testResponse = await axios.get('https://api.hubapi.com/crm/v3/objects/contacts', {
      headers: {
        'Authorization': `Bearer ${process.env.HUBSPOT_PRIVATE_APP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      params: { limit: 1 }
    });
    
    console.log('✓ HubSpot API connection verified');
    return true;
  } catch (error) {
    console.error('✗ HubSpot API connection failed:', error.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1); // Exit on production if API down
    }
    return false;
  }
}

// Before starting server:
validateHubSpotConnection().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 EVOLVE HR Server running on http://localhost:${PORT}`);
  });
});
```

#### Fix 3B: Add Retry Logic for API Failures
**File:** `server/services/hubspotService.js`

```javascript
static async getContactByEmailWithRetry(email, maxRetries = 2) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await this.getContactByEmail(email);
    } catch (error) {
      if (attempt === maxRetries) throw error;
      if (error.response?.status === 429) { // Rate limited
        await new Promise(resolve => 
          setTimeout(resolve, Math.pow(2, attempt) * 1000)
        );
      }
    }
  }
}
```

#### Fix 3C: Use Case-Insensitive Filter When Available
**File:** `server/services/hubspotService.js`

```javascript
// HubSpot supports 'CONTAINS_TOKEN' and 'MATCHES_ANY' operators
// For now, normalize locally as shown in Fix 1A-1C
```

---

## 8. TESTING RECOMMENDATIONS

### Test Case 1: Case Sensitivity
```javascript
// Before fix: Create 2 contacts
await register({ email: "TEST@EXAMPLE.COM", firstName: "Test", lastName: "User" });
await register({ email: "test@example.com", firstName: "Test", lastName: "User" });
// Result: 2 contacts created (BUG)

// After fix: Should fail on second
// Result: "Email already registered" (409)
```

### Test Case 2: Email Normalization
```javascript
// Before fix: Different case on login
await register({ email: "John@Example.com", ... });
await login({ email: "john@example.com", password: "..." });
// Result: "Invalid credentials" (BUG)

// After fix: Should work
// Result: Login successful
```

### Test Case 3: Session Persistence
```javascript
// Before fix: After restart, session lost
await register({ email: "user@example.com", ... });
// Get JWT, set in localStorage
// ... server restarts ...
// Session in memory is gone, but JWT still valid

// After fix with Redis: Session persists
```

---

## 9. SUMMARY TABLE

| Issue | Severity | File | Line | Type | Fix |
|-------|----------|------|------|------|-----|
| Case-sensitive email filter | HIGH | hubspotService.js | 117 | Logic | Normalize to lowercase |
| No email normalization | HIGH | Multiple | Various | Logic | .toLowerCase().trim() |
| Inadequate error handling | MEDIUM | auth.js | 63-68 | Error Handling | Distinguish API errors |
| Memory-only session store | MEDIUM | index.js | 19-27 | Infrastructure | Use Redis/MongoDB |
| No token validation | LOW | index.js | - | Startup | Validate token on startup |
| Contact route duplicates | MEDIUM | contact.js | 10-20 | Logic | Apply same fixes |
| Missing error context | LOW | Multiple | Various | API | Better error objects |

---

## 10. IMPLEMENTATION PRIORITY

1. **Week 1 (Critical):** Implement email normalization (Fixes 1A, 1B, 1C)
2. **Week 1 (Critical):** Better error handling (Fix 2A)  
3. **Week 2 (Important):** Persistent session store (Fix 2B)
4. **Week 2 (Important):** Fix contact route (Apply Fix 1A-1C there)
5. **Week 3 (Enhancement):** API token validation (Fix 3A)
6. **Week 3 (Enhancement):** Retry logic (Fix 3B)

---

## 11. CURRENT CODE FLOW DIAGRAM

```
USER REGISTRATION
    ↓
register endpoint (auth.js:57)
    ↓
getContactByEmail(email) ← CASE-SENSITIVE ISSUE HERE
    ↓
    ├─ If exists → Return 409
    └─ If not exists → Continue
    ↓
createContact(email, ...) ← NO NORMALIZATION
    ↓
HubSpot API stores as-is
    ↓
JWT generated
Session stored in RAM ← MEMORY-ONLY ISSUE HERE
    ↓
Return token to client
    ↓
Client stores in localStorage

RESULT: Email queries fail on case mismatch, duplicates possible
```

---

**Generated:** 2026-04-16  
**Analysis Complete:** All server files reviewed  
**No local database found:** Confirmed - HubSpot API only
