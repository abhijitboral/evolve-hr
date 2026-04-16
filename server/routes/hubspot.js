const express = require('express');
const router = express.Router();
const HubSpotService = require('../services/hubspotService');

/**
 * GET /api/hubspot/health
 * Test HubSpot connection
 */
router.get('/health', async (req, res) => {
  try {
    // Try to fetch a test contact
    const contact = await HubSpotService.getContactByEmail('test@example.com');
    
    res.json({
      status: 'connected',
      hubspot: 'reachable',
      message: 'HubSpot API is properly configured'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      hubspot: 'unreachable',
      error: error.message
    });
  }
});

/**
 * POST /api/hubspot/test-contact
 * Create a test contact (dev only)
 */
router.post('/test-contact', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Not available in production' });
  }

  try {
    const contact = await HubSpotService.createContact(
      `test-${Date.now()}@example.com`,
      'Test',
      'User',
      '+1-555-0123',
      'Test Company'
    );

    res.json({
      success: true,
      contact: {
        id: contact.id,
        email: contact.properties.email,
        name: `${contact.properties.firstname} ${contact.properties.lastname}`
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/hubspot/contacts
 * List all contacts (dev only)
 */
router.get('/contacts', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Not available in production' });
  }

  try {
    const axios = require('axios');
    const response = await axios.get('https://api.hubapi.com/crm/v3/objects/contacts', {
      headers: {
        'Authorization': `Bearer ${process.env.HUBSPOT_PRIVATE_APP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      params: {
        limit: 100,
        properties: ['email', 'firstname', 'lastname']
      }
    });

    const contacts = response.data.results.map(contact => ({
      id: contact.id,
      email: contact.properties.email,
      firstName: contact.properties.firstname,
      lastName: contact.properties.lastname
    }));

    res.json({
      success: true,
      total: contacts.length,
      contacts: contacts
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      status: error.response?.status,
      data: error.response?.data
    });
  }
});

/**
 * DELETE /api/hubspot/contacts/:id
 * Delete a contact (dev only)
 */
router.delete('/contacts/:id', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Not available in production' });
  }

  try {
    const axios = require('axios');
    await axios.delete(`https://api.hubapi.com/crm/v3/objects/contacts/${req.params.id}`, {
      headers: {
        'Authorization': `Bearer ${process.env.HUBSPOT_PRIVATE_APP_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    res.json({
      success: true,
      message: `Contact ${req.params.id} deleted`
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      status: error.response?.status
    });
  }
});

module.exports = router;
