const axios = require('axios');

const HUBSPOT_API_KEY = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
const HUBSPOT_BASE_URL = 'https://api.hubapi.com';

const hubspotClient = axios.create({
  baseURL: HUBSPOT_BASE_URL,
  headers: {
    'Authorization': `Bearer ${HUBSPOT_API_KEY}`,
    'Content-Type': 'application/json'
  }
});

class HubSpotService {
  /**
   * Get all tickets for a contact
   */
  static async getTicketsByContact(contactId) {
    try {
      console.log(`Fetching tickets for contact: ${contactId}`);

      const ticketProperties = [
        'hs_ticket_id',
        'subject',
        'content',
        'hs_pipeline_stage',
        'hs_ticket_priority',
        'createdate',
        'notes_last_updated',
        'contact_id_link'
      ];

      // Primary method: use v3 associations API to get ticket IDs linked to this contact
      try {
        const assocResponse = await hubspotClient.get(
          `/crm/v3/objects/contacts/${contactId}/associations/tickets`
        );

        const associations = assocResponse.data.results || [];
        console.log(`Found ${associations.length} ticket associations for contact ${contactId}`);

        if (associations.length > 0) {
          const ticketIds = associations.map(a => String(a.id));

          // Batch-read full ticket details
          const batchResponse = await hubspotClient.post('/crm/v3/objects/tickets/batch/read', {
            inputs: ticketIds.map(id => ({ id })),
            properties: ticketProperties
          });

          console.log(`Batch-fetched ${batchResponse.data.results.length} tickets for contact ${contactId}`);
          return batchResponse.data.results;
        }
      } catch (assocError) {
        console.warn('v3 association lookup failed, trying contact_id_link search:', assocError.message);
      }

      // Fallback: search by the contact_id_link custom property
      try {
        const searchResponse = await hubspotClient.post('/crm/v3/objects/tickets/search', {
          filterGroups: [{
            filters: [{
              propertyName: 'contact_id_link',
              operator: 'EQ',
              value: contactId
            }]
          }],
          limit: 100,
          properties: ticketProperties
        });

        console.log(`Found ${searchResponse.data.results.length} tickets via contact_id_link for contact ${contactId}`);
        return searchResponse.data.results;
      } catch (searchError) {
        console.warn('contact_id_link search failed:', searchError.message);
      }

      console.log(`No tickets found for contact ${contactId}`);
      return [];
    } catch (error) {
      console.error('HubSpot Error - Get Tickets:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      throw new Error('Failed to fetch tickets from HubSpot');
    }
  }

  /**
   * Get a specific ticket by ID
   */
  static async getTicketById(ticketId, properties = []) {
    try {
      const response = await hubspotClient.get(`/crm/v3/objects/tickets/${ticketId}`, {
        params: {
          properties: properties.length > 0 ? properties : [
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
      return response.data;
    } catch (error) {
      console.error('HubSpot Error - Get Ticket:', error.response?.data || error.message);
      throw new Error('Failed to fetch ticket');
    }
  }

  /**
   * Get a contact by ID
   */
  static async getContactById(contactId) {
    try {
      const response = await hubspotClient.get(`/crm/v3/objects/contacts/${contactId}`, {
        params: {
          properties: ['email', 'firstname', 'lastname', 'phone', 'company']
        }
      });
      return response.data;
    } catch (error) {
      console.error('HubSpot Error - Get Contact By ID:', error.response?.data || error.message);
      throw new Error('Failed to fetch contact');
    }
  }

  /**
   * Create a new contact
   */
  static async createContact(email, firstName, lastName, phone = '', company = '') {
    try {
      // Normalize email to lowercase
      const normalizedEmail = email.toLowerCase();
      const response = await hubspotClient.post('/crm/v3/objects/contacts', {
        properties: {
          email: normalizedEmail,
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

  /**
   * Get contact by email
   */
  static async getContactByEmail(email) {
    try {
      // Normalize email to lowercase for case-insensitive matching
      const normalizedEmail = email.toLowerCase();
      // Must use the Search API (POST) — the GET list endpoint ignores filterGroups
      const response = await hubspotClient.post(`/crm/v3/objects/contacts/search`, {
        filterGroups: [{
          filters: [{
            propertyName: 'email',
            operator: 'EQ',
            value: normalizedEmail
          }]
        }],
        limit: 1,
        properties: ['email', 'firstname', 'lastname', 'phone', 'company']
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

  /**
   * Update contact properties
   */
  static async updateContact(contactId, properties) {
    try {
      const response = await hubspotClient.patch(`/crm/v3/objects/contacts/${contactId}`, {
        properties
      });
      return response.data;
    } catch (error) {
      console.error('HubSpot Error - Update Contact:', error.response?.data || error.message);
      throw new Error('Failed to update contact');
    }
  }

  /**
   * Create a new ticket
   */
  static async createTicket(subject, description, contactId, priority = 'MEDIUM') {
    try {
      console.log(`Creating ticket for contact: ${contactId}`);
      
      // Create ticket (no custom contact_id_link — use native HubSpot association instead)
      const ticketBody = {
        properties: {
          subject,
          content: description,
          hs_ticket_priority: priority.toUpperCase(),
          hs_pipeline_stage: '1'
        }
      };

      const ticketResponse = await hubspotClient.post('/crm/v3/objects/tickets', ticketBody);
      const ticketId = ticketResponse.data.id;
      console.log(`Ticket created with ID: ${ticketId} for contact: ${contactId}`);

      // Associate ticket with contact using v3 named association type (no numeric ID needed)
      try {
        console.log(`Associating ticket ${ticketId} with contact ${contactId}`);
        await hubspotClient.put(
          `/crm/v3/objects/tickets/${ticketId}/associations/contacts/${contactId}/ticket_to_contact`
        );
        console.log(`Successfully associated ticket ${ticketId} with contact ${contactId}`);
      } catch (assocError) {
        console.warn('Association creation failed:', assocError.message);
      }
      
      return ticketResponse.data;
    } catch (error) {
      console.error('HubSpot Error - Create Ticket:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      throw new Error(`Failed to create ticket: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Update ticket status
   */
  static async updateTicketStatus(ticketId, status) {
    try {
      const response = await hubspotClient.patch(`/crm/v3/objects/tickets/${ticketId}`, {
        properties: {
          hs_pipeline_stage: status
        }
      });
      return response.data;
    } catch (error) {
      console.error('HubSpot Error - Update Ticket:', error.response?.data || error.message);
      throw new Error('Failed to update ticket');
    }
  }

  /**
   * Add note to ticket
   */
  static async addNoteToTicket(ticketId, note) {
    try {
      const response = await hubspotClient.post(`/crm/v3/objects/tickets/${ticketId}/associations/notes`, {
        properties: {
          hs_note_body: note
        }
      });
      return response.data;
    } catch (error) {
      console.error('HubSpot Error - Add Note:', error.response?.data || error.message);
      throw new Error('Failed to add note');
    }
  }
}

module.exports = HubSpotService;
