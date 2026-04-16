const express = require('express');
const router = express.Router();
const HubSpotService = require('../services/hubspotService');
const { verifyAuth } = require('../middleware/auth');
const axios = require('axios');

/**
 * Map HubSpot pipeline stage IDs → normalised status keys used by the frontend.
 * Default Support Pipeline stage IDs (adjust if you use a custom pipeline).
 */
function normaliseStatus(stage) {
  const map = {
    '1': 'new',
    '2': 'waiting_customer',
    '3': 'in_progress',
    '4': 'closed',
    // text values (e.g. from optimistic card) pass through unchanged
    'new': 'new',
    'in_progress': 'in_progress',
    'waiting_customer': 'waiting_customer',
    'closed': 'closed'
  };
  return map[String(stage).toLowerCase()] || 'new';
}

/**
 * GET /api/tickets/debug/all
 * Get ALL tickets (for debugging)
 */
router.get('/debug/all', verifyAuth, async (req, res) => {
  try {
    console.log('DEBUG: Fetching ALL tickets without filtering');
    const hubspotClient = axios.create({
      baseURL: 'https://api.hubapi.com',
      headers: {
        'Authorization': `Bearer ${process.env.HUBSPOT_PRIVATE_APP_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const response = await hubspotClient.get(`/crm/v3/objects/tickets`, {
      params: {
        limit: 100,
        properties: [
          'hs_ticket_id',
          'subject',
          'content',
          'hs_pipeline_stage',
          'hs_ticket_priority',
          'createdate',
          'notes_last_updated'
        ]
      }
    });
    
    console.log(`DEBUG: Found ${response.data.results.length} total tickets`);
    
    res.json({
      success: true,
      debug: true,
      totalCount: response.data.results.length,
      tickets: response.data.results.map(t => ({
        id: t.id,
        subject: t.properties.subject,
        created: t.properties.createdate
      }))
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/tickets
 * Get all tickets for authenticated user
 */
router.get('/', verifyAuth, async (req, res) => {
  try {
    const contactId = req.user.contactId;
    console.log(`GET /api/tickets - Fetching tickets for contact: ${contactId}`);
    
    const tickets = await HubSpotService.getTicketsByContact(contactId);
    console.log(`Retrieved ${tickets.length} tickets for contact ${contactId}`);
    
    // Format tickets response
    const formattedTickets = tickets.map(ticket => ({
      id: ticket.id,
      ticketId: ticket.properties.hs_ticket_id,
      subject: ticket.properties.subject,
      description: ticket.properties.content,
      status: normaliseStatus(ticket.properties.hs_pipeline_stage),
      priority: ticket.properties.hs_ticket_priority,
      created: new Date(ticket.properties.createdate).toLocaleDateString(),
      updated: ticket.properties.notes_last_updated
        ? new Date(ticket.properties.notes_last_updated).toLocaleDateString()
        : 'N/A'
    }));

    res.json({
      success: true,
      count: formattedTickets.length,
      tickets: formattedTickets
    });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/tickets/:id
 * Get specific ticket by ID
 */
router.get('/:id', verifyAuth, async (req, res) => {
  try {
    const ticketId = req.params.id;
    
    const ticket = await HubSpotService.getTicketById(ticketId);

    res.json({
      success: true,
      ticket: {
        id: ticket.id,
        ticketId: ticket.properties.hs_ticket_id,
        subject: ticket.properties.subject,
        description: ticket.properties.content,
        status: normaliseStatus(ticket.properties.hs_pipeline_stage),
        priority: ticket.properties.hs_ticket_priority,
        created: new Date(ticket.properties.createdate).toLocaleDateString(),
        updated: ticket.properties.notes_last_updated
          ? new Date(ticket.properties.notes_last_updated).toLocaleDateString()
          : 'N/A'
      }
    });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/tickets
 * Create new ticket
 */
router.post('/', verifyAuth, async (req, res) => {
  try {
    const { subject, description, priority } = req.body;
    const contactId = req.user.contactId;

    // Validation
    if (!subject || !description) {
      return res.status(400).json({ error: 'Subject and description required' });
    }

    const newTicket = await HubSpotService.createTicket(
      subject,
      description,
      contactId,
      priority || 'MEDIUM'
    );

    res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      ticket: {
        id: newTicket.id,
        ticketId: newTicket.properties.hs_ticket_id || null,
        subject: newTicket.properties.subject || subject,
        description: newTicket.properties.content || description,
        status: 'new',
        priority: (priority || 'MEDIUM').toUpperCase(),
        created: new Date().toLocaleDateString()
      }
    });
  } catch (error) {
    console.error('Create ticket error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PATCH /api/tickets/:id/status
 * Update ticket status
 */
router.patch('/:id/status', verifyAuth, async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status required' });
    }

    const updated = await HubSpotService.updateTicketStatus(ticketId, status);

    res.json({
      success: true,
      message: 'Ticket status updated',
      ticketId: updated.id
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/tickets/:id/notes
 * Add note to ticket
 */
router.post('/:id/notes', verifyAuth, async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { note } = req.body;

    if (!note) {
      return res.status(400).json({ error: 'Note required' });
    }

    await HubSpotService.addNoteToTicket(ticketId, note);

    res.status(201).json({
      success: true,
      message: 'Note added successfully'
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
