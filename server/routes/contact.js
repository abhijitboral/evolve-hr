const express = require('express');
const router = express.Router();
const HubSpotService = require('../services/hubspotService');

/**
 * POST /api/contact
 * Submit contact form
 */
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, company, subject, message } = req.body;

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message required' });
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase();
    
    // Check if contact exists
    let contact = await HubSpotService.getContactByEmail(normalizedEmail);

    // Create contact if doesn't exist
    if (!contact) {
      const [firstName, ...lastNameParts] = name.split(' ');
      const lastName = lastNameParts.join(' ') || 'Contact';
      
      contact = await HubSpotService.createContact(
        normalizedEmail,
        firstName,
        lastName,
        phone || '',
        company || ''
      );
    } else {
      // Update existing contact with new info
      const properties = {};
      if (phone) properties.phone = phone;
      if (company) properties.company = company;
      
      if (Object.keys(properties).length > 0) {
        await HubSpotService.updateContact(contact.id, properties);
      }
    }

    // Create a ticket for this inquiry
    const ticket = await HubSpotService.createTicket(
      subject || `New Inquiry from ${name}`,
      `Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'N/A'}\nCompany: ${company || 'N/A'}\n\nMessage:\n${message}`,
      contact.id,
      'MEDIUM'
    );

    res.status(201).json({
      success: true,
      message: 'Thank you! Your inquiry has been received. We will get back to you shortly.',
      ticketId: ticket.id,
      contactId: contact.id
    });
  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ 
      error: 'Failed to process your inquiry',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;
