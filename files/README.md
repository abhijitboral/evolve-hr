# EVOLVE HR - Marketing Site + HubSpot Client Portal

A production-ready HR services website with integrated HubSpot client portal, ticket management, and authentication system.

## Overview

EVOLVE HR provides:
- **Marketing Site**: High-end landing page with service showcase
- **Client Portal**: Secure dashboard for ticket management
- **HubSpot Integration**: Seamless CRM integration for contact and ticket management
- **Authentication**: JWT + Session-based auth system
- **Contact Form**: Automated contact submission to HubSpot

## Tech Stack

### Frontend
- HTML5, CSS3 with responsive design
- Vanilla JavaScript (no frameworks required)
- CSS animations and gradients
- Mobile-optimized

### Backend
- Node.js + Express
- JWT & Express Session authentication
- Axios for HTTP requests
- CORS enabled

### APIs
- HubSpot CRM API (tickets, contacts)
- RESTful endpoints

### Deployment Ready
- Environment-based configuration
- Security best practices
- Error handling & logging

## Project Structure

```
evolve-hr/
├── public/
│   ├── index.html              # Marketing site
│   ├── dashboard.html          # Client portal
│   ├── css/
│   │   ├── style.css          # Main styles
│   │   ├── hero.css           # Hero section
│   │   └── features.css       # Features & services
│   │   └── dashboard.css      # Dashboard styles
│   └── js/
│       ├── main.js            # Main interactions
│       ├── auth.js            # Auth logic
│       └── dashboard.js       # Dashboard logic
├── server/
│   ├── index.js               # Express app
│   ├── middleware/
│   │   └── auth.js            # Auth middleware
│   ├── routes/
│   │   ├── auth.js            # Authentication
│   │   ├── tickets.js         # Ticket management
│   │   ├── contact.js         # Contact form
│   │   └── hubspot.js         # HubSpot utilities
│   └── services/
│       ├── hubspotService.js  # HubSpot API client
│       └── authService.js     # Auth utilities
├── .env.example               # Environment template
├── package.json               # Dependencies
└── README.md                  # This file
```

## Setup Instructions

### Prerequisites
- Node.js 16+ and npm
- HubSpot account with API access
- HubSpot Private App Token

### 1. Clone & Install

```bash
cd evolve-hr
npm install
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
nano .env
```

Required environment variables:
```
PORT=3000
NODE_ENV=development
HUBSPOT_PRIVATE_APP_TOKEN=your_token_here
JWT_SECRET=change_in_production
SESSION_SECRET=change_in_production
```

### 3. Get HubSpot API Token

1. Go to HubSpot settings → Integrations → Private Apps
2. Create a new private app
3. Grant scopes:
   - `crm.objects.contacts.read`
   - `crm.objects.contacts.write`
   - `crm.objects.tickets.read`
   - `crm.objects.tickets.write`
   - `crm.associations.read`
4. Copy the token to `.env`

### 4. Start Development Server

```bash
npm run dev
```

Server runs at `http://localhost:3000`

### 5. Test the Application

**Marketing Site:**
- Home page: http://localhost:3000/
- Hero section with CTA button
- Service showcase
- Contact form

**Authentication:**
- Click "Login" or "EVOLVE NOW"
- Register new account
- Login with credentials

**Dashboard:**
- View tickets after login
- Create new tickets
- View profile and settings

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/register` - Register new user
- `GET /api/auth/profile` - Get profile (requires auth)
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh token

### Tickets
- `GET /api/tickets` - Get user's tickets (requires auth)
- `GET /api/tickets/:id` - Get ticket details (requires auth)
- `POST /api/tickets` - Create ticket (requires auth)
- `PATCH /api/tickets/:id/status` - Update status (requires auth)
- `POST /api/tickets/:id/notes` - Add note (requires auth)

### Contact
- `POST /api/contact` - Submit contact form (public)

### Utilities
- `GET /api/health` - Health check
- `GET /api/hubspot/health` - Test HubSpot connection
- `POST /api/hubspot/test-contact` - Create test contact (dev only)

## Authentication Flow

### Login
1. User enters email/password
2. Backend verifies contact in HubSpot
3. JWT token generated
4. Session created
5. User redirected to dashboard

### Token Management
- JWT stored in localStorage
- Token expires in 7 days
- Refresh endpoint available
- Session cookie with httpOnly flag

### Security
- Passwords not stored in HubSpot (custom implementation)
- JWT signed with secret key
- CORS enabled for same-origin
- HTTPS recommended for production

## HubSpot Integration

### Contact Management
- Contacts created on registration
- Updated via contact form
- Email-based authentication
- Custom fields for metadata

### Ticket Management
- Tickets associated with contacts
- Status tracking (new, in_progress, waiting, closed)
- Priority levels (LOW, MEDIUM, HIGH)
- Notes and updates

### Data Flow
```
Contact Form → HubSpot Contact → Ticket Created
        ↓              ↓              ↓
User Details   Associated CRM   Support Pipeline
```

## Frontend Features

### Marketing Site
- Responsive design (mobile, tablet, desktop)
- Animated hero section
- Service cards with hover effects
- Contact form with validation
- Modal login/register
- Smooth scrolling navigation

### Client Dashboard
- Ticket grid view
- Status filtering
- Ticket detail modal
- Create new ticket form
- Profile management
- Settings panel
- Logout functionality

### UI Components
- Gradient backgrounds
- Smooth animations
- Interactive buttons
- Form validation
- Loading states
- Error messages
- Success notifications

## Deployment Guide

### Production Checklist
- [ ] Update environment variables in production
- [ ] Change JWT_SECRET to strong random string
- [ ] Change SESSION_SECRET to strong random string
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS
- [ ] Update FRONTEND_URL and BACKEND_URL
- [ ] Configure CORS origins
- [ ] Set up error logging
- [ ] Configure email notifications (optional)

### Deploy to VPS/Cloud

**Heroku:**
```bash
heroku create evolve-hr
git push heroku main
heroku config:set HUBSPOT_PRIVATE_APP_TOKEN=your_token
```

**DigitalOcean / AWS:**
1. SSH into server
2. Install Node.js
3. Clone repository
4. Configure environment
5. Use PM2 for process management:
```bash
npm install -g pm2
pm2 start server/index.js --name "evolve-hr"
pm2 startup
pm2 save
```

### SSL Certificate
```bash
# Using Let's Encrypt
sudo certbot certonly --standalone -d evolvehrteam.com
```

## Database (Optional)

Current implementation stores data in HubSpot. To add a database:

1. Add database credentials to `.env`
2. Choose database (PostgreSQL recommended):
```bash
npm install pg sequelize
```

3. Create models for users, tickets, notes
4. Update services to use database alongside HubSpot

## Email Notifications (Optional)

Add email support:

```bash
npm install nodemailer
```

Update `.env` with SMTP credentials and enable in contact form.

## Testing

### Test Endpoints
```bash
# Health check
curl http://localhost:3000/api/health

# Test HubSpot connection
curl http://localhost:3000/api/hubspot/health

# Create test contact (dev only)
curl -X POST http://localhost:3000/api/hubspot/test-contact
```

### Manual Testing
1. Register new account
2. Login with credentials
3. Create ticket
4. View ticket details
5. Submit contact form
6. Check HubSpot for new contacts/tickets

## Troubleshooting

### HubSpot Connection Issues
- Verify API token is correct
- Check token has required scopes
- Ensure token is not expired
- Test with `/api/hubspot/health`

### Authentication Issues
- Clear localStorage and session cookies
- Verify JWT_SECRET is set
- Check email exists in HubSpot
- Review server logs

### CORS Issues
- Update CORS origin in server/index.js
- Ensure frontend and backend URLs match
- Test with Postman to isolate issue

### Contact Form Not Creating Tickets
- Verify HubSpot API token permissions
- Check contact is created first
- Review server logs for API errors
- Test with `/api/hubspot/test-contact`

## Performance Optimization

### Frontend
- Minify CSS/JS for production
- Lazy load images
- Cache static assets
- Enable gzip compression

### Backend
- Implement rate limiting
- Cache HubSpot responses
- Use database for frequently accessed data
- Monitor API response times

## Monitoring & Logging

### Recommended Tools
- PM2 Plus for process monitoring
- LogRocket for frontend errors
- Sentry for backend errors
- New Relic for performance

## Support & Maintenance

### Regular Tasks
- Monitor API quotas
- Review error logs
- Update dependencies
- Test contact form
- Verify HubSpot sync

## Future Enhancements

- [ ] Email notifications
- [ ] Chatbot support
- [ ] Analytics dashboard
- [ ] Multi-language support
- [ ] Two-factor authentication
- [ ] Document uploads
- [ ] Knowledge base
- [ ] Video tutorials

## License

MIT License - See LICENSE file

## Contact

For questions or issues:
- Email: contact@evolvehrteam.com
- Website: www.evolvehrteam.com

---

**Built with ❤️ for EVOLVE HR**
