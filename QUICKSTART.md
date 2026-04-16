# EVOLVE HR - Quick Start Guide

Get the project up and running in 5 minutes.

## Prerequisites

- Node.js 16+ ([Download](https://nodejs.org/))
- npm or yarn
- HubSpot account (free tier works)
- Git (optional)

## Step 1: Get HubSpot API Token (2 minutes)

1. Go to https://app.hubspot.com/
2. Click settings (⚙️) → Integrations → Private Apps
3. Click "Create a private app"
4. Name: "EVOLVE HR"
5. Go to "Scopes" tab and add:
   - `crm.objects.contacts.read`
   - `crm.objects.contacts.write`
   - `crm.objects.tickets.read`
   - `crm.objects.tickets.write`
   - `crm.associations.read`
6. Click "Create app"
7. Click "Show token" and copy it

## Step 2: Setup Project (2 minutes)

```bash
# Navigate to project
cd evolve-hr

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add your HubSpot token
nano .env
# Add: HUBSPOT_PRIVATE_APP_TOKEN=your_token_here
```

## Step 3: Start Development Server (1 minute)

```bash
# Start the server
npm run dev

# Server runs at: http://localhost:3000
```

## Step 4: Test It Out

### Marketing Site
1. Open http://localhost:3000
2. See hero section, services, contact form

### Register New Account
1. Click "EVOLVE NOW" button
2. Switch to "Sign up" tab
3. Fill form and submit
4. Check HubSpot for new contact

### Login & Dashboard
1. Login with your credentials
2. View tickets (initially empty)
3. Create new ticket
4. Check HubSpot for new ticket

### Contact Form
1. Scroll to "Get in Touch" section
2. Fill contact form
3. Submit
4. Check HubSpot for new contact + ticket

## Quick Commands

```bash
# Development server
npm run dev

# Production server
npm start

# Install new package
npm install package-name

# View logs
tail -f logs/error.log
```

## API Testing with cURL

```bash
# Health check
curl http://localhost:3000/api/health

# Test HubSpot connection
curl http://localhost:3000/api/hubspot/health

# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@example.com",
    "password":"password123",
    "firstName":"John",
    "lastName":"Doe",
    "company":"Acme Inc"
  }'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@example.com",
    "password":"password123"
  }'
```

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 npm run dev
```

### HubSpot Connection Error
- Verify API token is correct
- Check token has all required scopes
- Test with: `curl http://localhost:3000/api/hubspot/health`

### Login Not Working
- Make sure contact exists in HubSpot
- Clear browser cache and localStorage
- Check browser console for errors

### Frontend Not Loading
- Clear browser cache
- Check server is running: `curl http://localhost:3000`
- Check browser console for errors

## File Structure Quick Reference

```
evolve-hr/
├── public/              ← Frontend files (HTML, CSS, JS)
│   ├── index.html       ← Marketing site
│   ├── dashboard.html   ← Portal
│   ├── css/             ← Stylesheets
│   └── js/              ← Frontend JavaScript
├── server/              ← Backend files
│   ├── index.js         ← Express app
│   ├── routes/          ← API endpoints
│   ├── middleware/      ← Auth middleware
│   └── services/        ← Business logic
├── .env                 ← Configuration (create this!)
├── package.json         ← Dependencies
└── README.md           ← Full documentation
```

## Next Steps

### Development
- [ ] Customize colors in `public/css/style.css`
- [ ] Update company info in `public/index.html`
- [ ] Modify services in `public/index.html`
- [ ] Add more features to dashboard

### Deployment
- [ ] Add SSL certificate
- [ ] Configure production environment
- [ ] Deploy to hosting (Heroku, AWS, DigitalOcean)
- [ ] Set up monitoring

### Features
- [ ] Email notifications
- [ ] Advanced analytics
- [ ] Document uploads
- [ ] Chatbot support

## Resources

- **Node.js Docs**: https://nodejs.org/docs/
- **HubSpot API**: https://developers.hubspot.com/
- **Express.js**: https://expressjs.com/
- **MDN Web Docs**: https://developer.mozilla.org/

## Need Help?

Check these files for more info:
- `README.md` - Full documentation
- `ARCHITECTURE.md` - System design
- Server logs: `logs/error.log`
- Browser console (F12)

---

**You're all set! Happy coding! 🚀**
