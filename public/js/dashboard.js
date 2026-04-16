/**
 * EVOLVE HR - Dashboard JavaScript
 * Handles ticket management, user interactions, and data fetching
 */

// Require authentication on page load
document.addEventListener('DOMContentLoaded', () => {
  requireAuth();
  initDashboard();
});

/**
 * Initialize dashboard
 */
async function initDashboard() {
  const user = getCurrentUser();

  // Show cached data immediately so the page doesn't look blank
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('profile-name').textContent = user.name;
  document.getElementById('profile-email').textContent = user.email;

  // Fetch fresh profile — corrects stale name/contactId from old sessions
  try {
    const res = await fetch('/api/auth/profile', { headers: getAuthHeader() });
    if (res.ok) {
      const data = await res.json();
      if (data.user?.name) {
        // Update the display
        document.getElementById('user-name').textContent = data.user.name;
        document.getElementById('profile-name').textContent = data.user.name;
        document.getElementById('profile-email').textContent = data.user.email;

        // Persist the corrected user data so the next page load is right
        localStorage.setItem('user', JSON.stringify(data.user));

        // If the backend issued a refreshed token (corrected contactId), store it
        // so all future ticket operations use the right contact
        if (data.token) {
          localStorage.setItem('authToken', data.token);
        }
      }
    }
  } catch (e) {
    // HubSpot unavailable — cached values already showing, nothing to do
  }

  // Load tickets
  await loadTickets();

  // Setup form handlers
  setupFormHandlers();
}

/**
 * Load tickets from API.
 * Pass silent=true to skip the "Loading..." flash during background polls.
 * Returns the array of tickets fetched (or null on error).
 */
async function loadTickets(silent = false) {
  const container = document.getElementById('tickets-container');

  if (!silent) {
    container.innerHTML = '<div class="loading">Loading tickets...</div>';
  }

  try {
    const response = await fetch('/api/tickets', { headers: getAuthHeader() });

    if (!response.ok) throw new Error('Failed to load tickets');

    const data = await response.json();

    if (data.count === 0) {
      // In silent mode, only replace content if there are no optimistic cards showing
      if (silent && container.querySelector('.ticket-card-new')) return [];
      container.innerHTML = '<div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 3rem; color: #999;">You have no tickets yet. <a href="#" onclick="showSection(\'new-ticket\')" style="color: #e94560;">Create one</a></div>';
      return [];
    }

    container.innerHTML = data.tickets.map(ticket => `
      <div class="ticket-card" data-status="${ticket.status.toLowerCase()}" onclick="viewTicket('${ticket.id}')">
        <div class="ticket-id">#${ticket.ticketId}</div>
        <div class="ticket-subject">${escapeHtml(ticket.subject)}</div>
        <div class="ticket-meta">
          <span class="ticket-status ${ticket.status.toLowerCase()}">${formatStatus(ticket.status)}</span>
          <span class="ticket-date">${ticket.created}</span>
        </div>
        <div class="ticket-date">Priority: ${ticket.priority}</div>
      </div>
    `).join('');

    return data.tickets;

  } catch (error) {
    console.error('Error loading tickets:', error);
    if (!silent) {
      container.innerHTML = '<div class="loading" style="color: #f44336;">Error loading tickets. Please try again.</div>';
    }
    return null;
  }
}

/**
 * Prepend a newly created ticket card to the top of the tickets list.
 * Used for optimistic UI — shows the ticket immediately without waiting
 * for HubSpot's association indexing delay.
 */
function prependTicketCard(ticket) {
  const container = document.getElementById('tickets-container');

  // Clear loading spinner or empty-state placeholder
  const loading = container.querySelector('.loading');
  const empty = container.querySelector('.empty-state');
  if (loading || empty) container.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'ticket-card ticket-card-new';
  card.setAttribute('data-status', (ticket.status || 'new').toLowerCase());
  if (ticket.id) card.setAttribute('data-ticket-id', ticket.id);
  if (ticket.id) card.setAttribute('onclick', `viewTicket('${ticket.id}')`);
  card.innerHTML = `
    <div class="ticket-id">${ticket.ticketId ? '#' + ticket.ticketId : ''}</div>
    <div class="ticket-subject">${escapeHtml(ticket.subject)}</div>
    <div class="ticket-meta">
      <span class="ticket-status new">${formatStatus(ticket.status)}</span>
      <span class="ticket-date">${ticket.created}</span>
    </div>
    <div class="ticket-date">Priority: ${ticket.priority}</div>
  `;

  container.insertBefore(card, container.firstChild);
}

/**
 * View ticket details
 */
async function viewTicket(ticketId) {
  const modal = document.getElementById('ticket-modal');
  const content = document.getElementById('ticket-detail-content');

  try {
    const response = await fetch(`/api/tickets/${ticketId}`, {
      headers: getAuthHeader()
    });

    if (!response.ok) {
      throw new Error('Failed to load ticket');
    }

    const data = await response.json();
    const ticket = data.ticket;

    content.innerHTML = `
      <div class="ticket-detail">
        <div class="detail-header">
          <div>
            <h2>${escapeHtml(ticket.subject)}</h2>
            <p class="ticket-id">#${ticket.ticketId}</p>
          </div>
          <span class="ticket-status ${ticket.status.toLowerCase()}">${formatStatus(ticket.status)}</span>
        </div>

        <div class="detail-info">
          <div class="info-row">
            <span class="label">Status:</span>
            <span>${formatStatus(ticket.status)}</span>
          </div>
          <div class="info-row">
            <span class="label">Priority:</span>
            <span>${ticket.priority}</span>
          </div>
          <div class="info-row">
            <span class="label">Created:</span>
            <span>${ticket.created}</span>
          </div>
          <div class="info-row">
            <span class="label">Updated:</span>
            <span>${ticket.updated}</span>
          </div>
        </div>

        <div class="detail-description">
          <h3>Description</h3>
          <p>${escapeHtml(ticket.description).replace(/\n/g, '<br>')}</p>
        </div>

        <div class="detail-actions">
          <button class="btn-primary" onclick="closeTicketModal()">Close</button>
        </div>
      </div>
    `;

    modal.style.display = 'flex';

  } catch (error) {
    console.error('Error loading ticket:', error);
    content.innerHTML = '<div class="loading" style="color: #f44336;">Error loading ticket details.</div>';
    modal.style.display = 'flex';
  }
}

/**
 * Close ticket modal
 */
function closeTicketModal() {
  document.getElementById('ticket-modal').style.display = 'none';
}

/**
 * Refresh tickets with a spinner on the refresh button
 */
async function refreshTickets() {
  const btn = document.getElementById('refresh-btn');
  btn.disabled = true;
  btn.textContent = '⏳ Refreshing...';
  await loadTickets();
  btn.disabled = false;
  btn.textContent = '↻ Refresh';
}

/**
 * Setup form handlers
 */
function setupFormHandlers() {
  const newTicketForm = document.getElementById('new-ticket-form');
  if (newTicketForm) {
    let submitting = false;

    newTicketForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (submitting) return;
      submitting = true;

      const submitBtn = newTicketForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      // Capture form values NOW — used for optimistic card regardless of API response
      const subject = document.getElementById('ticket-subject').value;
      const description = document.getElementById('ticket-description').value;
      const priority = document.getElementById('ticket-priority').value;
      const msgBox = document.getElementById('ticket-form-message');

      msgBox.style.display = 'none';
      msgBox.className = '';

      try {
        const response = await fetch('/api/tickets', {
          method: 'POST',
          headers: getAuthHeader(),
          body: JSON.stringify({ subject, description, priority })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to create ticket');
        }

        // Build optimistic ticket from form values — reliable even if API response
        // format varies or server hasn't been restarted with latest changes
        const optimisticTicket = {
          id: data.ticket?.id || data.ticketId || null,
          ticketId: data.ticket?.ticketId || null,
          subject,
          status: 'new',
          priority: priority.toUpperCase(),
          created: new Date().toLocaleDateString()
        };

        // Show success message
        msgBox.textContent = 'Ticket submitted successfully! Redirecting to My Tickets...';
        msgBox.className = 'form-message form-message-success';
        msgBox.style.display = 'block';

        setTimeout(async () => {
          try {
            newTicketForm.reset();
            msgBox.style.display = 'none';

            // Switch to My Tickets section
            document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
            document.getElementById('tickets-section').classList.add('active');
            document.querySelectorAll('.nav-item').forEach(item => {
              item.classList.remove('active');
              if (item.getAttribute('onclick')?.includes("'tickets'")) {
                item.classList.add('active');
              }
            });

            // Step 1: Show the new ticket card immediately (optimistic UI)
            prependTicketCard(optimisticTicket);

            // Step 2: Load real data from HubSpot in the background (silent)
            // This updates other tickets without wiping the optimistic card
            const existing = await loadTickets(true);

            // Step 3: If HubSpot returned the real ticket, replace the optimistic card
            // with the real data. Otherwise keep showing the optimistic card.
            if (existing && optimisticTicket.id &&
                existing.some(t => t.id === String(optimisticTicket.id))) {
              // Real ticket is in the list — do a visible reload to show it properly
              await loadTickets();
            }
            // If still not indexed, the optimistic card stays visible — user sees their ticket

          } catch (err) {
            console.error('Redirect error:', err);
            // Fallback: make sure the optimistic card is still visible
            const container = document.getElementById('tickets-container');
            if (!container.querySelector(`[data-ticket-id="${optimisticTicket.id}"]`)) {
              prependTicketCard(optimisticTicket);
            }
          }
        }, 2000);

      } catch (error) {
        console.error('Error creating ticket:', error);
        msgBox.textContent = error.message || 'Failed to create ticket. Please try again.';
        msgBox.className = 'form-message form-message-error';
        msgBox.style.display = 'block';
        submitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        return;
      }

      submitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    });
  }
}

/**
 * Show section
 */
function showSection(section) {
  // Hide all sections
  document.querySelectorAll('.content-section').forEach(s => {
    s.classList.remove('active');
  });

  // Show selected section
  const sectionId = section === 'tickets' ? 'tickets-section' : `${section}-section`;
  const selectedSection = document.getElementById(sectionId);
  if (selectedSection) {
    selectedSection.classList.add('active');
  }

  // Update nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  event.target.closest('.nav-item')?.classList.add('active');

  // Reload tickets if switching to tickets section
  if (section === 'tickets') {
    loadTickets();
  }
}

/**
 * Filter tickets by status
 */
function filterTickets() {
  const filter = document.getElementById('status-filter').value;
  const tickets = document.querySelectorAll('.ticket-card');

  tickets.forEach(ticket => {
    if (!filter) {
      ticket.style.display = '';
    } else {
      const status = ticket.getAttribute('data-status') || '';
      ticket.style.display = status === filter ? '' : 'none';
    }
  });
}

/**
 * Format status text
 */
function formatStatus(status) {
  const statusMap = {
    'new': 'New',
    'in_progress': 'In Progress',
    'waiting_customer': 'Waiting',
    'closed': 'Closed'
  };
  return statusMap[status] || status;
}

/**
 * Escape HTML
 */
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/* Add ticket detail styles */
const ticketDetailStyles = document.createElement('style');
ticketDetailStyles.textContent = `
  .ticket-detail {
    animation: fadeIn 0.3s ease-out;
  }

  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 2rem;
    border-bottom: 2px solid #e94560;
    padding-bottom: 1rem;
  }

  .detail-header h2 {
    font-size: 1.8rem;
    color: #1a1a2e;
    margin-bottom: 0.5rem;
  }

  .detail-header .ticket-id {
    color: #999;
    font-size: 0.9rem;
  }

  .detail-info {
    background: #f5f5f5;
    padding: 1.5rem;
    border-radius: 4px;
    margin-bottom: 1.5rem;
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem 0;
    border-bottom: 1px solid #ddd;
  }

  .info-row:last-child {
    border-bottom: none;
  }

  .info-row .label {
    font-weight: 600;
    color: #1a1a2e;
  }

  .detail-description {
    margin-bottom: 2rem;
  }

  .detail-description h3 {
    margin-bottom: 1rem;
    color: #1a1a2e;
  }

  .detail-description p {
    color: #666;
    line-height: 1.8;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .detail-actions {
    display: flex;
    gap: 1rem;
    justify-content: flex-end;
    padding-top: 1rem;
    border-top: 1px solid #ddd;
  }

  .empty-state {
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .empty-state a {
    text-decoration: none;
    font-weight: 600;
  }

  .empty-state a:hover {
    text-decoration: underline;
  }
`;
document.head.appendChild(ticketDetailStyles);
