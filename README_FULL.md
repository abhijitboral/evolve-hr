# EVOLVE HR - High-End HR Services Platform

A production-ready web application for HR services marketing and client portal with HubSpot integration.

## 🚀 Project Overview

EVOLVE HR is a comprehensive HR services platform featuring:

- **Marketing Site** - Modern, responsive landing page
- **Client Portal** - Secure dashboard for ticket management
- **HubSpot Integration** - Seamless CRM integration
- **Authentication** - JWT + Session-based auth
- **Ticket Management** - Create, track, and manage support tickets

## ✨ Features

### Frontend
- Beautiful, responsive UI with gradient design
- Hero section with animated backgrounds
- Service showcases with hover effects
- Contact form integration
- Secure login/registration modal
- Client dashboard with ticket management
- Profile and settings pages

### Backend
- Node.js + Express server
- RESTful API endpoints
- JWT authentication with token refresh
- Session-based authentication
- HubSpot CRM integration
- Ticket management system
- Contact form processing

### Security
- JWT token-based authentication
- Session management with httpOnly cookies
- HTTPS-ready configuration
- CORS protection
- Input validation and sanitization
- Secure password hashing with bcryptjs

## 🛠️ Tech Stack

### Frontend
- HTML5, CSS3, JavaScript (ES6+)
- Responsive design (mobile-first)
- No external framework dependencies (vanilla JS)
- Smooth animations and transitions

### Backend
- Node.js (v14+)
- Express.js (v4.18+)
- Axios (HTTP client)
- JWT (jsonwebtoken)
- bcryptjs (password hashing)
- dotenv (environment variables)

### Integrations
- HubSpot CRM API (Private App)

## 📁 Project Structure

```
evolve-hr/
├── public/
│   ├── index.html              # Marketing site homepage
│   ├── dashboard.html          # Client portal dashboard
│   ├── css/
│   │   ├── style.css           # Main styles & layout
│   │   ├── hero.css            # Hero section animations
│   │   ├── features.css        # Features & services
│   │   └── dashboard.css       # Dashboard styling
│   └── js/
│       ├── main.js             # Page interactions
│       ├── auth.js             # Authentication logic
│       └── dashboard.js        # Dashboard functionality
├── server/
│   ├── index.js                # Express server entry point
│   ├── middleware/
│   │   └── auth.js             # Authentication middleware
│   ├── routes/
│   │   ├── auth.js             # Auth endpoints
│   │   ├── tickets.js          # Ticket endpoints
│   │   ├── contact.js          # Contact form endpoint
│   │   └── hubspot.js          # HubSpot utilities
│   └── services/
│       ├── hubspotService.js   # HubSpot API wrapper
│       └── authService.js      # Auth utilities
├── .env.example                # Environment template
├── package.json                # Dependencies
└── README.md                   # This file
```

## 🚀 Getting Started

### Prerequisites
- Node.js 14.0 or higher
- npm 6.0 or higher
- HubSpot account with API access

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd evolve-hr
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment configuration**
   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables**
   ```ini
   PORT=3000
   NODE_ENV=development
   HUBSPOT_PRIVATE_APP_TOKEN=pat-xxx-xxx-xxx
   JWT_SECRET=your_secret_key_here
   SESSION_SECRET=your_session_secret_here
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - Marketing site: http://localhost:3000
   - Dashboard: http://localhost:3000/dashboard.html

## 🔐 Authentication

### Registration
1. Click "Sign Up" in auth modal
2. Fill registration form
3. Backend creates HubSpot contact
4. JWT token generated
5. Redirected to dashboard

### Login
1. Enter email and password
2. Backend verifies against HubSpot
3. JWT token issued
4. Token stored in localStorage
5. Access dashboard

## 🔗 HubSpot Setup

1. Create Private App in HubSpot Developer Dashboard
2. Add these scopes:
   - `crm.objects.contacts.read`
   - `crm.objects.contacts.write`
   - `crm.objects.tickets.read`
   - `crm.objects.tickets.write`
3. Copy token to `.env` as `HUBSPOT_PRIVATE_APP_TOKEN`
4. Test with: `curl http://localhost:3000/api/hubspot/health`

## 🚢 Deployment

### Heroku
```bash
heroku create evolve-hr
heroku config:set JWT_SECRET=your_secret
git push heroku main
```

### Docker
```bash
docker build -t evolve-hr .
docker run -p 3000:3000 --env-file .env evolve-hr
```

### AWS/DigitalOcean
- Install Node.js
- Clone repository
- `npm install && npm start`
- Use PM2 or systemd for process management

## 📊 API Endpoints

### Auth
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/profile` - Get profile
- `POST /api/auth/logout` - Logout

### Tickets
- `GET /api/tickets` - List tickets
- `GET /api/tickets/:id` - Get ticket
- `POST /api/tickets` - Create ticket
- `PATCH /api/tickets/:id/status` - Update status

### Contact
- `POST /api/contact` - Submit form

## 🧪 Testing

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'
```

**Get Tickets:**
```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:3000/api/tickets
```

## 🐛 Troubleshooting

### HubSpot connection failed
- Verify API token is correct
- Check token hasn't expired
- Confirm scopes are enabled

### Login not working
- Clear browser localStorage
- Verify JWT_SECRET is set
- Check user exists in HubSpot

### Tickets not appearing
- Confirm ticket created in HubSpot
- Verify contact association
- Check API response

## 📞 Support

Contact EVOLVE HR team at contact@evolvehrteam.com

## 📄 License

MIT License

---

**Built with ❤️ by EVOLVE HR Team**
