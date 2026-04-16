/**
 * EVOLVE HR - Main JavaScript
 * Handles navigation, modals, and page interactions
 */

document.addEventListener('DOMContentLoaded', () => {
  // Auth state
  const token = localStorage.getItem('authToken');
  if (token) updateNavForLoggedInUser();

  // Scroll-based header: remove .alt class once user scrolls past banner
  const header = document.getElementById('header');
  if (header) {
    const onScroll = () => {
      const bannerH = (document.getElementById('banner') || {}).offsetHeight || window.innerHeight;
      if (window.scrollY > bannerH * 0.25) {
        header.classList.remove('alt');
      } else {
        header.classList.add('alt');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Spectral mobile menu toggle (.menuToggle → #menu)
  const menuToggle = document.querySelector('.menuToggle');
  const menu       = document.getElementById('menu');
  if (menuToggle && menu) {
    menuToggle.addEventListener('click', (e) => {
      e.preventDefault();
      menu.classList.toggle('is-active');
    });
    // Close on link click inside menu
    menu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => menu.classList.remove('is-active'));
    });
    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (menu.classList.contains('is-active') &&
          !menu.contains(e.target) &&
          e.target !== menuToggle) {
        menu.classList.remove('is-active');
      }
    });
  }

  // Remove preload class so animations run after first paint
  setTimeout(() => document.body.classList.remove('is-preload'), 100);
});

/**
 * Open authentication modal
 */
function goToAuth() {
  const token = localStorage.getItem('authToken');
  if (token) {
    // If already logged in, go to dashboard
    window.location.href = '/dashboard.html';
  } else {
    // Otherwise, open login modal
    openAuthModal();
  }
}

/**
 * Open auth modal
 */
function openAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.style.display = 'flex';
  }
}

/**
 * Close auth modal
 */
function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.style.display = 'none';
  }
}

/**
 * Switch between login and register tabs
 */
function switchTab(tab) {
  // Hide all tabs
  document.querySelectorAll('.auth-tab').forEach(t => {
    t.classList.remove('active');
  });

  // Show selected tab
  const selectedTab = document.getElementById(`${tab}-tab`);
  if (selectedTab) {
    selectedTab.classList.add('active');
  }
}

/**
 * Update navigation for logged-in users
 */
function updateNavForLoggedInUser() {
  const navLoginBtn = document.getElementById('nav-login-btn');
  if (navLoginBtn) {
    navLoginBtn.textContent = 'Dashboard';
    navLoginBtn.onclick = () => window.location.href = '/dashboard.html';
  }
}

/**
 * Close modal when clicking outside
 */
window.addEventListener('click', (event) => {
  const modal = document.getElementById('auth-modal');
  if (event.target === modal) {
    closeAuthModal();
  }
});

/**
 * Smooth scroll for navigation links
 */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href === '#login') {
      e.preventDefault();
      goToAuth();
    } else if (href === '#menu') {
      // Handled by menuToggle listener — do nothing
    } else if (href !== '#') {
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });
});

/**
 * Show notification message
 */
function showNotification(message, type = 'success') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    background: ${type === 'success' ? '#4caf50' : '#f44336'};
    color: white;
    border-radius: 4px;
    z-index: 3000;
    animation: slideIn 0.3s ease-out;
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

/**
 * Add notification animations
 */
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);
