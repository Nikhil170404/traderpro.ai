# Deployment Guide

Quick guide to deploy ProTrader AI to production.

## Option 1: Vercel (Recommended - Easiest)

Vercel is the company behind Next.js and provides the best deployment experience.

### Steps:

1. **Push code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/yourusername/trader-ai.git
   git push -u origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New Project"
   - Import your GitHub repository
   - Vercel will auto-detect Next.js

3. **Add Environment Variables**
   - In Vercel dashboard, go to Settings → Environment Variables
   - Add each variable:
     ```
     NEXT_PUBLIC_GEMINI_API_KEY=your_key
     NEXT_PUBLIC_MARKETAUX_KEY=your_key
     NEXT_PUBLIC_FMP_KEY=your_key
     NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
     ```

4. **Deploy**
   - Click "Deploy"
   - Wait 2-3 minutes
   - Your app is live!

### Vercel Features:
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Auto-scaling
- ✅ Preview deployments
- ✅ FREE for hobby projects

### Custom Domain (Optional):
- Settings → Domains → Add
- Follow DNS instructions
- Free SSL included

---

## Option 2: Netlify

Another great option with similar features.

### Steps:

1. **Push to GitHub** (same as above)

2. **Deploy to Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Click "Add new site" → "Import from Git"
   - Select your repository

3. **Build Settings**
   - Build command: `npm run build`
   - Publish directory: `.next`

4. **Environment Variables**
   - Site settings → Environment → Edit variables
   - Add all `NEXT_PUBLIC_*` variables

5. **Deploy**
   - Click "Deploy site"

---

## Option 3: Self-Hosted (VPS/Cloud)

For deployment on your own server.

### Requirements:
- Ubuntu 22.04 LTS (or similar)
- Node.js 18+
- Nginx (reverse proxy)
- PM2 (process manager)

### Steps:

1. **Install Dependencies**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y

   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt install -y nodejs

   # Install PM2
   sudo npm install -g pm2

   # Install Nginx
   sudo apt install -y nginx
   ```

2. **Clone & Setup**
   ```bash
   cd /var/www
   git clone https://github.com/yourusername/trader-ai.git
   cd trader-ai
   npm install
   ```

3. **Add Environment Variables**
   ```bash
   nano .env.local
   # Add all your API keys
   ```

4. **Build**
   ```bash
   npm run build
   ```

5. **Run with PM2**
   ```bash
   pm2 start npm --name "trader-ai" -- start
   pm2 startup
   pm2 save
   ```

6. **Configure Nginx**
   ```bash
   sudo nano /etc/nginx/sites-available/trader-ai
   ```

   Add this configuration:
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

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

   Enable site:
   ```bash
   sudo ln -s /etc/nginx/sites-available/trader-ai /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

7. **SSL with Let's Encrypt**
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.com
   ```

---

## Option 4: Railway.app

Simple alternative with generous free tier.

1. Go to [railway.app](https://railway.app)
2. Connect GitHub repository
3. Add environment variables
4. Deploy

**Free tier**: 500 hours/month, $5 credit

---

## Option 5: Render.com

Another simple option.

1. Go to [render.com](https://render.com)
2. New Web Service → Connect repository
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add environment variables
6. Deploy

**Free tier**: Limited hours, auto-sleep after inactivity

---

## Production Checklist

Before going live, ensure:

- [ ] All API keys are added to production environment
- [ ] `NEXT_PUBLIC_APP_URL` points to production URL
- [ ] Test all features in production
- [ ] Set up analytics (optional)
- [ ] Configure custom domain (optional)
- [ ] Enable HTTPS (automatic on Vercel/Netlify)
- [ ] Test on mobile devices
- [ ] Check API rate limits are sufficient
- [ ] Set up error monitoring (Sentry, etc.)

---

## Monitoring & Scaling

### Monitor API Usage:
- Google Gemini: [Google Cloud Console](https://console.cloud.google.com)
- MarketAux: Dashboard at marketaux.com
- FMP: Dashboard at financialmodelingprep.com

### When to Upgrade:

Upgrade to paid tiers if:
- 100+ daily active users
- API rate limits being hit
- Need faster response times
- Require more API calls

### Cost Estimates for 1000 Users/Day:

**Vercel/Netlify Hosting**: FREE (hobby tier)

**API Costs**:
- Gemini: ~$5-10/month
- MarketAux: $19/month (Starter)
- FMP: $14/month (Starter)

**Total**: ~$40-50/month for 1000 daily users

---

## Updating Production

### For Vercel/Netlify:
Just push to GitHub:
```bash
git add .
git commit -m "Update feature"
git push
```
Auto-deploys in 2-3 minutes.

### For Self-Hosted:
```bash
cd /var/www/trader-ai
git pull
npm install
npm run build
pm2 restart trader-ai
```

---

## Troubleshooting

### Build Fails:
- Check Node.js version (need 18+)
- Ensure all dependencies installed
- Check environment variables

### API Errors in Production:
- Verify environment variables are set correctly
- Check API key validity
- Monitor rate limits

### Slow Performance:
- Enable caching in Next.js
- Use CDN for static assets (automatic on Vercel)
- Optimize images
- Consider paid API tiers for faster responses

---

## Support

For deployment issues:
- Vercel: [Vercel Docs](https://vercel.com/docs)
- Netlify: [Netlify Docs](https://docs.netlify.com)
- Next.js: [Next.js Deployment](https://nextjs.org/docs/deployment)

---

## Recommended: Start with Vercel

For most users, Vercel is the best choice because:
- ✅ Zero configuration
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ FREE for personal projects
- ✅ Easy custom domains
- ✅ Built-in analytics

Deploy in 5 minutes and scale later if needed!
