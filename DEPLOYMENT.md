# EVOLVE HR - Deployment Guide

Complete guide for deploying EVOLVE HR to production environments.

## Table of Contents
1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Local Production Testing](#local-production-testing)
3. [Heroku Deployment](#heroku-deployment)
4. [AWS EC2 Deployment](#aws-ec2-deployment)
5. [DigitalOcean Deployment](#digitalocean-deployment)
6. [Docker Deployment](#docker-deployment)
7. [Post-Deployment](#post-deployment)
8. [Monitoring & Maintenance](#monitoring--maintenance)

## Pre-Deployment Checklist

### Security
- [ ] JWT_SECRET changed from default (use strong random string)
- [ ] SESSION_SECRET changed from default
- [ ] HubSpot Private App token validated
- [ ] All credentials removed from code
- [ ] HTTPS/SSL certificate obtained
- [ ] CORS origins properly configured
- [ ] Rate limiting implemented (optional)
- [ ] Security headers configured

### Configuration
- [ ] `.env` file created with all required variables
- [ ] Database (if used) configured and tested
- [ ] Email service configured (if needed)
- [ ] Analytics tracking configured (optional)
- [ ] Logging configured
- [ ] Error tracking configured (Sentry, etc.)

### Testing
- [ ] All API endpoints tested
- [ ] Authentication flows tested
- [ ] Ticket creation/retrieval tested
- [ ] Contact form tested
- [ ] HubSpot integration verified
- [ ] Cross-browser testing done
- [ ] Mobile responsiveness verified
- [ ] Load testing done

### Performance
- [ ] Assets minified
- [ ] Images optimized
- [ ] Gzip compression enabled
- [ ] Database queries optimized
- [ ] Caching configured
- [ ] CDN configured (optional)

## Local Production Testing

### 1. Set Production Environment Variables

Create `.env.production`:
```ini
PORT=3000
NODE_ENV=production
HUBSPOT_PRIVATE_APP_TOKEN=pat-xxx-xxx-xxx
JWT_SECRET=generate_strong_secret_here
SESSION_SECRET=generate_strong_secret_here
FRONTEND_URL=https://your-domain.com
BACKEND_URL=https://your-domain.com
```

### 2. Test Production Build Locally

```bash
# Install dependencies
npm install

# Set production environment
export NODE_ENV=production

# Start server
npm start

# Test endpoints
curl http://localhost:3000/api/health
```

### 3. Test All Critical Flows

```bash
# Test registration
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@example.com",
    "password":"password123",
    "firstName":"Test",
    "lastName":"User",
    "company":"Test Corp"
  }'

# Test login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email":"test@example.com",
    "password":"password123"
  }'
```

## Heroku Deployment

### Prerequisites
- Heroku account
- Heroku CLI installed: https://devcenter.heroku.com/articles/heroku-cli

### Step 1: Prepare for Deployment

```bash
# Login to Heroku
heroku login

# Create new app
heroku create evolve-hr-prod

# Or add remote to existing app
heroku git:remote -a evolve-hr-prod
```

### Step 2: Configure Environment Variables

```bash
heroku config:set NODE_ENV=production
heroku config:set PORT=3000
heroku config:set JWT_SECRET=your_strong_jwt_secret
heroku config:set SESSION_SECRET=your_strong_session_secret
heroku config:set HUBSPOT_PRIVATE_APP_TOKEN=pat-xxx-xxx-xxx
heroku config:set FRONTEND_URL=https://your-heroku-app.herokuapp.com
heroku config:set BACKEND_URL=https://your-heroku-app.herokuapp.com
```

### Step 3: Deploy

```bash
# Deploy code
git push heroku main

# View logs
heroku logs --tail

# Restart app if needed
heroku restart
```

### Step 4: Verify Deployment

```bash
# Test health endpoint
curl https://your-heroku-app.herokuapp.com/api/health

# Check logs for errors
heroku logs --tail
```

### Troubleshooting Heroku

```bash
# View all logs
heroku logs

# Check app status
heroku ps

# Scale dynos
heroku ps:scale web=1

# Run commands
heroku run node -c "server/index.js"
```

## AWS EC2 Deployment

### Prerequisites
- AWS account
- EC2 instance running Amazon Linux 2
- Security group with ports 80, 443, 22 open

### Step 1: Connect to Instance

```bash
chmod 400 your-key.pem
ssh -i your-key.pem ec2-user@your-instance-ip
```

### Step 2: Install Node.js

```bash
# Update system
sudo yum update -y

# Install Node.js 16.x
curl -fsSL https://rpm.nodesource.com/setup_16.x | sudo bash -
sudo yum install -y nodejs

# Verify installation
node --version
npm --version
```

### Step 3: Clone Repository

```bash
cd /home/ec2-user
git clone <your-repo-url> evolve-hr
cd evolve-hr
```

### Step 4: Install Dependencies

```bash
npm install --production

# Or for both dev and prod
npm install
```

### Step 5: Configure Environment

```bash
# Create .env file
nano .env

# Add your configuration
PORT=3000
NODE_ENV=production
HUBSPOT_PRIVATE_APP_TOKEN=pat-xxx-xxx-xxx
JWT_SECRET=your_secret
SESSION_SECRET=your_secret
FRONTEND_URL=https://your-domain.com
BACKEND_URL=https://your-domain.com

# Save (Ctrl+O, Enter, Ctrl+X)
```

### Step 6: Install PM2 Process Manager

```bash
sudo npm install -g pm2

# Start application
pm2 start npm --name "evolve-hr" -- start

# Make PM2 start on system boot
pm2 startup
pm2 save

# View status
pm2 list
pm2 logs
```

### Step 7: Setup Nginx as Reverse Proxy

```bash
# Install Nginx
sudo yum install -y nginx

# Create Nginx config
sudo nano /etc/nginx/conf.d/evolve-hr.conf
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Test Nginx config
sudo nginx -t

# Start Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### Step 8: Setup SSL with Let's Encrypt

```bash
# Install Certbot
sudo yum install -y certbot python2-certbot-nginx

# Get certificate
sudo certbot certonly --standalone -d your-domain.com

# Update Nginx config to use SSL
sudo nano /etc/nginx/conf.d/evolve-hr.conf
```

Update to:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Reload Nginx
sudo systemctl reload nginx

# Setup auto-renewal
sudo systemctl enable certbot.timer
```

## DigitalOcean Deployment

### Option 1: App Platform (Easiest)

1. Push your code to GitHub
2. Log in to DigitalOcean Dashboard
3. Create new App
4. Select GitHub repository
5. Configure:
   - **Build Command:** `npm install`
   - **Run Command:** `npm start`
6. Add environment variables:
   - All variables from `.env`
7. Create database (optional)
8. Deploy

### Option 2: Droplet (VPS)

Similar to AWS EC2 deployment above. Use Ubuntu 20.04 instead:

```bash
# Install Node.js on Ubuntu
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# Follow same steps as AWS EC2
```

## Docker Deployment

### Step 1: Create Dockerfile

```dockerfile
FROM node:16-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application
COPY . .

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["npm", "start"]
```

### Step 2: Build Image

```bash
docker build -t evolve-hr:latest .

# Tag for registry
docker tag evolve-hr:latest your-registry/evolve-hr:latest
```

### Step 3: Run Container

```bash
docker run -d \
  -p 3000:3000 \
  --env-file .env \
  --name evolve-hr \
  evolve-hr:latest
```

### Step 4: Docker Compose (Optional)

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  evolve-hr:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 5s
```

Run with:
```bash
docker-compose up -d
docker-compose logs -f
```

## Post-Deployment

### 1. Verify Application

```bash
# Test health endpoint
curl https://your-domain.com/api/health

# Test login endpoint
curl -X POST https://your-domain.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test"}'

# Check HubSpot connection
curl https://your-domain.com/api/hubspot/health
```

### 2. Setup Monitoring

Configure:
- Error tracking (Sentry, Rollbar)
- Application monitoring (New Relic, DataDog)
- Log aggregation (CloudWatch, Loggly)
- Uptime monitoring (UptimeRobot, StatusPage)

### 3. Setup Backups

- Schedule regular backups
- Test restore procedures
- Document backup location

### 4. SSL Certificate Renewal

```bash
# For Let's Encrypt (auto-renewal)
sudo systemctl enable certbot.timer

# Or manual renewal
sudo certbot renew --dry-run
```

## Monitoring & Maintenance

### Daily Checks
- [ ] Application is running
- [ ] No errors in logs
- [ ] HubSpot integration working
- [ ] Response times acceptable

### Weekly Checks
- [ ] Security updates available
- [ ] Database health
- [ ] Backup completion
- [ ] Error rate normal

### Monthly Checks
- [ ] Review performance metrics
- [ ] Update dependencies
- [ ] Review security logs
- [ ] Test disaster recovery

### Log Monitoring

```bash
# SSH into server and check logs
ssh -i key.pem ec2-user@instance-ip
pm2 logs evolve-hr

# Or for Docker
docker logs evolve-hr -f

# Or for Heroku
heroku logs --tail
```

### Performance Optimization

1. Monitor response times
2. Check database query performance
3. Optimize API endpoints
4. Enable caching where possible
5. Use CDN for static assets

### Scaling

As traffic increases:
1. Monitor CPU and memory usage
2. Add caching layer (Redis)
3. Implement database read replicas
4. Use load balancer
5. Scale horizontally with multiple instances

## Troubleshooting

### Application won't start
- Check logs: `pm2 logs` or `docker logs`
- Verify environment variables
- Check HubSpot connection
- Verify database connection (if used)

### High error rate
- Check recent code changes
- Review API response times
- Check HubSpot API status
- Monitor server resources

### SSL certificate issues
- Check certificate expiration: `openssl s_client -connect your-domain.com:443`
- Renew certificate: `sudo certbot renew`
- Verify certificate paths in config

### Performance degradation
- Check database query performance
- Monitor API response times
- Review application logs
- Check server resources (CPU, memory, disk)

---

**For questions or issues, contact EVOLVE HR team.**
