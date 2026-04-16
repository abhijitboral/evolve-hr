# 📥 EVOLVE HR - How to Download & Use This Project

## ⬇️ DOWNLOAD INSTRUCTIONS

The **complete project is ready in the outputs folder** above. Here's how to get it:

### Option 1: Download as Folder (Recommended)
1. Look for the **`evolve-hr`** folder in the outputs
2. Click on it
3. Use your browser's **"Save folder"** or **"Download"** option
4. The entire project will download as a ZIP file

### Option 2: Download Individual Files
1. Go to the **`evolve-hr`** folder
2. Click on any file you want to review
3. You can download files one by one

### Option 3: Copy-Paste Method
If download isn't working:
1. Open each file from the outputs folder
2. Copy the entire contents (Ctrl+A, Ctrl+C)
3. Paste into your local text editor (VS Code, etc.)
4. Save locally with the same filename

---

## 📂 PROJECT STRUCTURE

Once you've downloaded, your folder should look like this:

```
evolve-hr/
├── 📄 QUICKSTART.md           ← START HERE (5 minute setup)
├── 📄 README.md               ← Project overview
├── 📄 DEPLOYMENT.md           ← How to deploy to production
├── 📄 ARCHITECTURE.md         ← System design
├── 📄 PROJECT_SUMMARY.md      ← Complete overview
│
├── 📁 public/                 # Frontend files
│   ├── index.html            # Marketing homepage
│   ├── dashboard.html        # Client portal
│   ├── css/                  # 4 CSS files
│   │   ├── style.css
│   │   ├── hero.css
│   │   ├── features.css
│   │   └── dashboard.css
│   └── js/                   # 3 JavaScript files
│       ├── main.js
│       ├── auth.js
│       └── dashboard.js
│
├── 📁 server/                # Backend files
│   ├── index.js              # Express server
│   ├── middleware/
│   │   └── auth.js          # Authentication
│   ├── routes/
│   │   ├── auth.js          # Auth endpoints
│   │   ├── tickets.js       # Ticket endpoints
│   │   ├── contact.js       # Contact form
│   │   └── hubspot.js       # HubSpot utilities
│   └── services/
│       ├── hubspotService.js # HubSpot API
│       └── authService.js    # Auth utilities
│
├── 📄 package.json           # Dependencies
├── 📄 .env.example           # Configuration template
├── 📄 Dockerfile             # Docker setup
└── 📄 docker-compose.yml     # Docker compose
```

---

## 🚀 QUICK START (5 MINUTES)

### Step 1: Open Terminal/Command Prompt
Navigate to your downloaded folder:
```bash
cd path/to/evolve-hr
```

### Step 2: Install Dependencies
```bash
npm install
```
⏱️ This takes about 1-2 minutes

### Step 3: Get HubSpot API Token
1. Go to: https://app.hubspot.com/developers
2. Click "Create app"
3. Name it: "EVOLVE HR"
4. Go to "Scopes" tab
5. Add these scopes:
   - crm.objects.contacts.read
   - crm.objects.contacts.write
   - crm.objects.tickets.read
   - crm.objects.tickets.write
6. Click "Create app"
7. Go to "Auth" tab
8. Copy your **Private app token**

### Step 4: Configure Environment
```bash
cp .env.example .env
```

Then open the `.env` file in a text editor and replace:
```
HUBSPOT_PRIVATE_APP_TOKEN=your_token_here
```

With your actual token from step 3.

### Step 5: Start the Server
```bash
npm run dev
```

You should see:
```
🚀 EVOLVE HR Server running on http://localhost:3000
```

### Step 6: Open Your Browser
Go to: **http://localhost:3000**

You should see the beautiful EVOLVE HR marketing website! 🎉

---

## ✅ FIRST-TIME TESTING

Once the server is running:

### Test 1: Marketing Site
- Open http://localhost:3000
- You should see the homepage with:
  - EVOLVE title
  - Hero section
  - Services showcase
  - Contact form

### Test 2: Register New Account
1. Click "EVOLVE NOW" button
2. Click "Sign up"
3. Fill in the form:
   - First Name: Test
   - Last Name: User
   - Email: test@example.com
   - Password: anything
   - Company: Test Corp
4. Click "Create Account"
5. You should be redirected to the dashboard

### Test 3: Create a Ticket
1. In dashboard, click "New Ticket"
2. Enter:
   - Subject: "Test ticket"
   - Description: "This is a test"
   - Priority: Medium
3. Click "Submit Ticket"
4. You should see it in "My Tickets" section

### Test 4: Test Contact Form
1. Scroll down to "Get in Touch"
2. Fill the contact form
3. Click "Send Message"
4. You should see success message

---

## 🔧 TROUBLESHOOTING

### "npm: command not found"
**Solution:** Install Node.js from https://nodejs.org/

### "Port 3000 already in use"
**Solution:** Use a different port:
```bash
PORT=3001 npm run dev
```
Then access: http://localhost:3001

### "Cannot connect to HubSpot"
**Solution:** 
- Check your `.env` file has the correct token
- Verify the token in HubSpot hasn't expired
- Make sure all scopes are enabled

### "Module not found" error
**Solution:**
```bash
rm -rf node_modules
npm install
```

### "EACCES permission denied"
**Solution:** Try with sudo:
```bash
sudo npm install
```

---

## 📝 NEXT STEPS

### Short Term (Today)
1. ✅ Download the project
2. ✅ Follow the 5-minute quickstart
3. ✅ Test all features locally

### Medium Term (This Week)
1. Read the full documentation:
   - `README.md` - Project overview
   - `ARCHITECTURE.md` - How it works
   - `DEPLOYMENT.md` - Production deployment
2. Customize the branding (colors, text, etc.)
3. Test edge cases and error handling

### Long Term (This Month)
1. Deploy to production (see `DEPLOYMENT.md`)
2. Set up monitoring
3. Configure custom domain
4. Go live!

---

## 📚 DOCUMENTATION FILES

Read these in order:

1. **QUICKSTART.md** (in your folder)
   - 5-minute setup guide
   - Quick troubleshooting

2. **README.md** (in your folder)
   - Project overview
   - Feature description

3. **ARCHITECTURE.md** (in your folder)
   - System design
   - How components work together

4. **DEPLOYMENT.md** (in your folder)
   - How to deploy to production
   - Heroku, AWS, Docker, DigitalOcean instructions

5. **PROJECT_SUMMARY.md** (in your folder)
   - Complete project details
   - API reference
   - Technology stack

---

## 💻 SYSTEM REQUIREMENTS

Before starting, make sure you have:

✅ **Node.js 14.0 or higher**
- Download: https://nodejs.org/
- Check: `node --version`

✅ **npm 6.0 or higher**
- Usually comes with Node.js
- Check: `npm --version`

✅ **HubSpot account**
- Sign up: https://www.hubspot.com/
- Get API token from developer dashboard

✅ **Text Editor** (optional but recommended)
- VS Code: https://code.visualstudio.com/
- Or any text editor you prefer

✅ **Terminal/Command Prompt**
- Windows: cmd.exe or PowerShell
- Mac: Terminal.app
- Linux: Any terminal

---

## 🔐 IMPORTANT SECURITY NOTES

### Before Going to Production:
1. **Change JWT_SECRET** in `.env`
   - Use a long random string
   - Don't use the default

2. **Change SESSION_SECRET** in `.env`
   - Use a long random string
   - Don't use the default

3. **Use HTTPS**
   - Get an SSL certificate
   - Never use HTTP in production

4. **Never commit .env file**
   - Add to `.gitignore` (already done)
   - Keep secrets private

5. **Keep dependencies updated**
   - Run `npm update` regularly
   - Check for security vulnerabilities: `npm audit`

---

## 🚢 DEPLOYMENT OPTIONS

### Easiest: Heroku (5 minutes)
```bash
heroku login
heroku create your-app-name
git push heroku main
```
See `DEPLOYMENT.md` for details

### Docker (10 minutes)
```bash
docker build -t evolve-hr .
docker run -p 3000:3000 --env-file .env evolve-hr
```

### AWS EC2 (30 minutes)
SSH into server and follow instructions in `DEPLOYMENT.md`

### DigitalOcean (15 minutes)
Use App Platform, connect GitHub, deploy

See `DEPLOYMENT.md` for complete step-by-step guides for each option.

---

## 📞 GETTING HELP

If something doesn't work:

1. **Check the docs** - Most answers are in the documentation
2. **Read troubleshooting section** - Common issues and fixes
3. **Check browser console** - Press F12, click "Console"
4. **Check server logs** - Look at terminal where you ran `npm run dev`
5. **Verify configuration** - Check `.env` file has correct token

---

## 🎯 WHAT YOU HAVE

✅ Complete frontend (HTML, CSS, JavaScript)
✅ Complete backend (Express.js)
✅ HubSpot integration
✅ Authentication system
✅ 13 API endpoints
✅ Production-ready code
✅ Full documentation
✅ Multiple deployment options

---

## 🎉 YOU'RE ALL SET!

Everything you need is included. Just:

1. Download the `evolve-hr` folder
2. Follow the 5-minute quickstart
3. Test it locally
4. Deploy to production

Good luck! 🚀

---

## 💡 QUICK COMMAND REFERENCE

```bash
# Setup
npm install                 # Install dependencies
cp .env.example .env        # Create config

# Development
npm run dev                 # Start dev server
npm start                   # Start production

# Testing
curl http://localhost:3000/api/health
curl -X POST http://localhost:3000/api/auth/login

# Stop Server
Ctrl + C                    # Stop the server

# Other useful commands
npm --version              # Check npm version
node --version             # Check Node.js version
npm audit                  # Check for security issues
npm update                 # Update packages
```

---

**Ready to get started? Download the `evolve-hr` folder and follow the QUICKSTART.md! 🚀**
