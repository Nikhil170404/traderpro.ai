# API Setup Guide

This guide will help you get free API keys for the ProTrader AI platform.

## 1. Google Gemini API (Required)

### Get Your Free API Key:

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key

### Free Tier Limits:
- 1,500 requests per day
- 1 million tokens per month
- Perfect for personal use

### Add to `.env.local`:
```
NEXT_PUBLIC_GEMINI_API_KEY=your_key_here
```

## 2. MarketAux API (For Sentiment Analysis)

### Get Your Free API Key:

1. Go to [MarketAux](https://www.marketaux.com/)
2. Click "Get Free API Key"
3. Sign up with email
4. Verify your email
5. Copy your API token from the dashboard

### Free Tier Limits:
- 100 requests per day
- News data for all stocks
- No credit card required

### Add to `.env.local`:
```
NEXT_PUBLIC_MARKETAUX_KEY=your_key_here
```

## 3. Financial Modeling Prep (For Fundamentals)

### Get Your Free API Key:

1. Go to [FMP Developer Portal](https://site.financialmodelingprep.com/developer/docs/)
2. Click "Get your FREE API KEY"
3. Sign up with email
4. Verify your email
5. Copy your API key from the dashboard

### Free Tier Limits:
- 250 requests per day
- Access to company profiles, ratios, financials
- No credit card required

### Add to `.env.local`:
```
NEXT_PUBLIC_FMP_KEY=your_key_here
```

## Final `.env.local` File

Your complete `.env.local` should look like this:

```env
# Gemini API (Free tier)
NEXT_PUBLIC_GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# MarketAux (Sentiment - Free tier)
NEXT_PUBLIC_MARKETAUX_KEY=XXXXXXXXXXXXXXXXXXXXXXXXX

# FMP (Fundamentals - Free tier)
NEXT_PUBLIC_FMP_KEY=XXXXXXXXXXXXXXXXXXXXXXXXX

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Testing Your Setup

1. After adding all API keys, restart your development server:
```bash
npm run dev
```

2. Open [http://localhost:3000](http://localhost:3000)

3. Click on any stock (e.g., TCS)

4. Try asking the AI coach a question like "Should I buy this stock?"

## Troubleshooting

### "API key not found" error
- Make sure you've saved the `.env.local` file
- Restart the development server after adding keys
- Check for typos in the environment variable names

### "Rate limit exceeded" error
- Free tier limits hit for the day
- Wait 24 hours or upgrade to paid tier
- The app will use default/fallback data when APIs fail

### Sentiment or Fundamentals not loading
- Check if MarketAux/FMP API keys are valid
- The app shows default values if APIs are unavailable
- Free tiers might have slower response times

### AI responses not working
- Verify Gemini API key is correct
- Check Gemini API quotas in Google Cloud Console
- Try with a different Google account if issues persist

## Alternative Free APIs (If Above Don't Work)

### For Sentiment Analysis:
- [News API](https://newsapi.org/) - 100 requests/day
- [Alpha Vantage](https://www.alphavantage.co/) - News + sentiment

### For Fundamentals:
- [Yahoo Finance API](https://www.yahoofinanceapi.com/)
- [Alpha Vantage](https://www.alphavantage.co/) - Fundamentals data

## Cost Estimation

For **personal use** with ~50 queries per day:
- Gemini API: FREE (well within 1,500/day limit)
- MarketAux: FREE (well within 100/day limit)
- FMP: FREE (well within 250/day limit)

**Total monthly cost: ₹0**

## Upgrading to Paid (For Production)

If you want to deploy for many users:

### Gemini API Pricing:
- Pay-as-you-go: $0.00025 per 1K tokens
- ~$7.50 per million tokens

### MarketAux Pricing:
- Starter: $19/month (1,000 requests/day)
- Pro: $99/month (10,000 requests/day)

### FMP Pricing:
- Starter: $14/month (750 requests/day)
- Professional: $49/month (5,000 requests/day)

## Security Best Practices

1. **Never commit `.env.local` to Git** (already in `.gitignore`)
2. **Use different keys for dev/production**
3. **Rotate keys if exposed**
4. **Monitor usage in API dashboards**
5. **Set up usage alerts**

## Support

If you need help getting API keys:
- Google Gemini: [AI Studio Help](https://ai.google.dev/docs)
- MarketAux: support@marketaux.com
- FMP: [Support Portal](https://site.financialmodelingprep.com/contact)

Happy Trading!
