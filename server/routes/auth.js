const express = require('express');
const router = express.Router();
const AuthService = require('../services/authService');
const HubSpotService = require('../services/hubspotService');
const { verifyAuth } = require('../middleware/auth');

/**
 * POST /api/auth/login
 * Authenticate user with email and password
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase();
    
    // Get contact from HubSpot
    const contact = await HubSpotService.getContactByEmail(normalizedEmail);
    if (!contact) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // For demo: accept any password. In production, store hashed password in HubSpot custom field
    // const passwordMatch = await AuthService.comparePassword(password, contact.properties.hs_password_hash);
    // if (!passwordMatch) {
    //   return res.status(401).json({ error: 'Invalid credentials' });
    // }

    // Generate token
    const token = AuthService.generateToken({
      contactId: contact.id,
      email: normalizedEmail,
      name: `${contact.properties.firstname} ${contact.properties.lastname}`
    });

    // Set session
    req.session.user = {
      contactId: contact.id,
      email: normalizedEmail,
      name: `${contact.properties.firstname} ${contact.properties.lastname}`
    };

    res.json({
      success: true,
      token,
      user: req.session.user
    });
  } catch (error) {
    console.error('Login error:', error);
    
    // Distinguish between different error types
    let statusCode = 500;
    let message = error.message;
    
    if (error.message.includes('Failed to fetch contact')) {
      statusCode = 503;
      message = 'Service temporarily unavailable. Please try again later.';
    }
    
    res.status(statusCode).json({ error: message });
  }
});

/**
 * POST /api/auth/register
 * Register new user
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, company, phone } = req.body;

    // Validation
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase();
    
    // Check if contact already exists
    console.log(`Checking if email exists: ${normalizedEmail}`);
    const existing = await HubSpotService.getContactByEmail(normalizedEmail);
    console.log(`Contact lookup result:`, existing ? `Found contact ID: ${existing.id}` : 'No contact found');
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Create contact in HubSpot
    const newContact = await HubSpotService.createContact(
      normalizedEmail,
      firstName,
      lastName,
      phone,
      company
    );

    // Generate token
    const token = AuthService.generateToken({
      contactId: newContact.id,
      email: normalizedEmail,
      name: `${firstName} ${lastName}`
    });

    // Set session
    req.session.user = {
      contactId: newContact.id,
      email: normalizedEmail,
      name: `${firstName} ${lastName}`
    };

    res.status(201).json({
      success: true,
      token,
      user: req.session.user,
      contactId: newContact.id
    });
  } catch (error) {
    console.error('Registration error:', error);
    
    // Distinguish between different error types
    let statusCode = 500;
    let message = error.message;
    
    // Check if error is from HubSpot API
    if (error.message.includes('Failed to create contact')) {
      statusCode = 400;
      message = 'Failed to create account. Please check your information and try again.';
    } else if (error.message.includes('Failed to fetch contact')) {
      statusCode = 503;
      message = 'Service temporarily unavailable. Please try again later.';
    }
    
    res.status(statusCode).json({ error: message });
  }
});

/**
 * GET /api/auth/profile
 * Get authenticated user profile
 */
router.get('/profile', verifyAuth, async (req, res) => {
  try {
    // Look up the contact by the login email — this is always correct in the JWT
    // even when the contactId is stale (e.g. pointed at a sample contact)
    const contact = await HubSpotService.getContactByEmail(req.user.email);
    if (!contact) {
      return res.json({ user: req.user, authenticated: true });
    }

    const firstName = contact.properties.firstname || '';
    const lastName  = contact.properties.lastname  || '';
    const name = `${firstName} ${lastName}`.trim() || req.user.name;

    const user = {
      contactId: contact.id,    // correct contactId
      email: req.user.email,    // the email the user actually logged in with
      name
    };

    // Issue a fresh token with the corrected contactId so all future API calls
    // (ticket creation, fetching) use the right contact
    const token = AuthService.generateToken(user);

    res.json({ user, token, authenticated: true });
  } catch (error) {
    // HubSpot unavailable — fall back to JWT data
    res.json({ user: req.user, authenticated: true });
  }
});

/**
 * POST /api/auth/logout
 * Logout user
 */
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

/**
 * POST /api/auth/refresh
 * Refresh JWT token
 */
router.post('/refresh', verifyAuth, (req, res) => {
  const newToken = AuthService.generateToken({
    contactId: req.user.contactId,
    email: req.user.email,
    name: req.user.name
  });

  res.json({
    token: newToken,
    user: req.user
  });
});

module.exports = router;
