import { GoogleGenerativeAI } from "@google/generative-ai";

// API Key rotation
let currentKeyIndex = 0;
const API_KEYS = [
  process.env.NEXT_PUBLIC_GEMINI_API_KEY!,
  process.env.NEXT_PUBLIC_GEMINI_API_KEY_BACKUP!,
].filter(Boolean);

function getActiveAPI() {
  return new GoogleGenerativeAI(API_KEYS[currentKeyIndex]);
}

function switchToBackupKey() {
  currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
  console.log(`[CompleteAnalysis] Switched to backup key ${currentKeyIndex + 1}`);
}

/**
 * Generate COMPLETE professional stock analysis with ALL metrics
 */
export async function generateCompleteStockAnalysis(
  ticker: string,
  retryCount = 0
): Promise<any> {
  try {
    const genAI = getActiveAPI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
      tools: [{ googleSearch: {} } as any],
    });

    const comprehensivePrompt = `You are a brutally accurate professional stock analyst with REAL-TIME WEB SEARCH capability.

YOUR TASK: Analyze ${ticker} NSE stock with MAXIMUM ACCURACY using LIVE web data.

MANDATORY WEB SEARCHES (Execute ALL of these RIGHT NOW):

PRICE & FUNDAMENTALS:
1. "${ticker} NSE live price today ${new Date().toLocaleDateString()}" - TODAY's price ONLY
2. "${ticker} screener.in" - P/E, ROE, Debt/Equity, sector averages
3. "${ticker} moneycontrol fundamentals" - Cross-verify P/E, ROE, market cap
4. "${ticker} latest quarterly results Q2 FY25 revenue profit" - MUST be latest quarter
5. "${ticker} screener.in quarterly results" - YoY revenue growth, profit growth
6. "${ticker} 52 week high low 2025" - Current year range

STOCK-SPECIFIC NEWS:
7. "${ticker} share price news today" - ONLY ${ticker} company news (NOT general market)
8. "${ticker} stock latest news ${new Date().toLocaleDateString()}" - Headline MUST mention ${ticker}
9. "${ticker} company announcements board meeting" - Corporate actions
10. "${ticker} earnings call Q2 2025 highlights" - Management commentary

ANALYST & INSTITUTIONAL:
11. "${ticker} analyst rating upgrade downgrade latest 2025" - Recent analyst actions
12. "${ticker} target price brokerages latest" - Current target prices
13. "${ticker} FII DII holdings latest" - Institutional buying/selling
14. "${ticker} mutual fund holdings Q2 2025" - Fund manager activity

MACRO & SECTOR FACTORS:
15. "FII DII cash market data today ${new Date().toLocaleDateString()}" - Overall market flows
16. "${ticker} sector news latest 2025" - Industry-wide trends affecting ${ticker}
17. "NSE Nifty today ${new Date().toLocaleDateString()}" - Overall market sentiment
18. "${ticker} sector peers comparison 2025" - How ${ticker} compares to competitors

CRITICAL NEWS FILTERING:
❌ REJECT: General market news (Sensex, Nifty, FII trends, other company news)
❌ REJECT: News about OTHER companies (like Lenskart, Infosys, Torrent Pharma)
❌ REJECT: Any URL with 2022, 2023, or old timestamps (like 116677854120)
❌ REJECT: Articles published > 48 hours ago (> 2 days)
✅ ACCEPT: ONLY news where headline mentions "${ticker}" or the company name
✅ ACCEPT: Only articles from last 7 days maximum (prefer last 48 hours)
✅ VERIFY: Extract publication date from URL pattern and validate it's current

CRITICAL: marketNews.criticalNews MUST contain ONLY news ABOUT ${ticker} stock specifically.
- Each headline MUST mention ${ticker} or the company name
- NO general market news allowed
- If no ${ticker}-specific news found in last 7 days, return empty array []
- Better to return NO news than WRONG news

CRITICAL DATA QUALITY RULES:
- ALL price data must be from TODAY ${new Date().toLocaleDateString()} (not sample/old data)
- ALL news must be from LAST 7 DAYS (prefer last 48 hours)
- Sentiment must be calculated from ACTUAL news headlines (not guessed)
- P/E, ROE, Debt/Equity must be from screener.in or moneycontrol (cross-verify both)
- Revenue Growth YoY must be from LATEST quarterly results (Q2 FY25 or later)
- FII/DII data must be from TODAY's cash market data
- If you cannot find REAL data, mark field as null and note in conflictFlags
- CROSS-VERIFY all fundamentals from multiple sources (screener.in AND moneycontrol)
- Revenue growth must match latest quarterly report (verify QoQ and YoY from earnings)

Return ONLY valid JSON with NO markdown formatting:

{
  "stockData": {
    "ticker": "${ticker}",
    "currentPrice": <number from search>,
    "priceChange": <number>,
    "priceChangePercent": <number>,
    "dayHigh": <number>,
    "dayLow": <number>,
    "week52High": <number>,
    "week52Low": <number>,
    "volume": <number>,
    "marketCap": "<string with Cr>",
    "source": "Moneycontrol/NSE",
    "lastUpdated": "${new Date().toISOString()}"
  },
  "fundamentals": {
    "peRatio": {
      "value": <number from screener.in>,
      "sectorAverage": <number>,
      "comparison": "Above sector average" | "Below sector average" | "At sector average",
      "source": "Screener.in"
    },
    "roe": {
      "value": <number from screener.in>,
      "industryAverage": <number>,
      "rating": "Excellent" | "Good" | "Average" | "Low",
      "source": "Screener.in"
    },
    "debtToEquity": {
      "value": <number from screener.in>,
      "sectorAverage": <number>,
      "safety": "Very Safe" | "Safe" | "Moderate" | "High Risk",
      "reasoning": "<Why this D/E ratio is good/bad for this industry>"
    },
    "revenueGrowth": {
      "yoy": <number percentage>,
      "trend": "Accelerating" | "Stable" | "Slowing",
      "note": "<Key drivers from latest quarterly results>"
    },
    "valuation": {
      "verdict": "Undervalued" | "Fair Value" | "Overvalued",
      "reasoning": "<Compare P/E to sector, growth rate, ROE quality>",
      "supportingMetrics": [
        "<Metric 1: e.g., P/E 24.9x vs sector 22x = +13% premium>",
        "<Metric 2: e.g., ROE 27.3% strong (above 20% threshold)>",
        "<Metric 3: e.g., Growth +8% modest for sector>"
      ]
    }
  },
  "sentiment": {
    "overallScore": <number 0-100, where 50=neutral, >50=bullish, <50=bearish>,
    "distribution": {
      "bullish": <number 0-100>,
      "neutral": <number 0-100>,
      "bearish": <number 0-100>
    },
    "calculation": {
      "newsHeadlines": "<Count bullish vs bearish headlines from search>",
      "analystActions": "<Recent upgrades vs downgrades>",
      "priceAction": "<Stock up/down today?>",
      "volumeTrend": "<High volume = increased interest>",
      "finalScore": "<Weighted average: 40% news + 30% analysts + 20% price + 10% volume>"
    },
    "trend": "Rising" | "Stable" | "Falling",
    "reasoning": "<Specific: e.g., '3 bullish news vs 1 bearish, 2 analyst upgrades, price +2.5% today = 65% bullish'>"
  },
  "marketNews": {
    "criticalNews": [
      {
        "headline": "<Actual headline from search>",
        "link": "<Actual URL>",
        "source": "Economic Times" | "Moneycontrol" | "LiveMint",
        "publicationDate": "<YYYY-MM-DD from search>",
        "sentiment": "Bullish" | "Bearish" | "Neutral",
        "impactScore": <number 0-100>,
        "impactReason": "<Why this news matters for traders>",
        "keyInsight": "<Actionable insight>"
      }
    ],
    "upcomingCatalysts": [
      {
        "event": "<e.g., Q3 Results Expected>",
        "date": "<YYYY-MM-DD>",
        "expectedImpact": "High" | "Medium" | "Low"
      }
    ]
  },
  "analystConsensus": {
    "rating": {
      "average": "Strong Buy" | "Buy" | "Hold" | "Sell",
      "distribution": {
        "buy": <number>,
        "hold": <number>,
        "sell": <number>,
        "totalAnalysts": <number>
      },
      "confidence": "High" | "Medium" | "Low"
    },
    "targetPrice": {
      "median": <number>,
      "mean": <number>,
      "lowTarget": <number>,
      "highTarget": <number>,
      "impliedUpside": <number percentage>
    },
    "recentChanges": [
      {
        "analyst": "<Firm name>",
        "action": "Upgraded" | "Downgraded" | "Initiated",
        "newRating": "Buy" | "Hold" | "Sell",
        "targetPrice": <number>,
        "date": "<YYYY-MM-DD>"
      }
    ]
  },
  "riskAnalysis": {
    "keyRisks": [
      {
        "risk": "<Specific risk from industry/company>",
        "probability": "High" | "Medium" | "Low",
        "impact": "<Quantify impact if possible>",
        "mitigation": "<How company mitigates this>"
      }
    ],
    "opportunities": [
      {
        "opportunity": "<Specific opportunity>",
        "probability": "High" | "Medium" | "Low",
        "upside": "<Potential upside>"
      }
    ]
  },
  "technicalSignals": {
    "trend": "Strong Uptrend" | "Uptrend" | "Neutral" | "Downtrend",
    "supportLevels": [
      { "level": <number>, "significance": "<e.g., 20-day MA>" }
    ],
    "resistanceLevels": [
      { "level": <number>, "significance": "<e.g., 52-week high>" }
    ],
    "rsi": <number 0-100>,
    "movingAverage200": <number>
  },
  "tradingFramework": {
    "conservative": {
      "entry": { "price": <number>, "reasoning": "<Why this entry>" },
      "stopLoss": <number>,
      "target": <number>,
      "riskRewardRatio": "<e.g., 1:2.5>",
      "positionSize": "<e.g., 1% of account>"
    },
    "moderate": {
      "entry": { "price": <number>, "reasoning": "<Why this entry>" },
      "stopLoss": <number>,
      "target": <number>,
      "riskRewardRatio": "<e.g., 1:2>",
      "positionSize": "<e.g., 2% of account>"
    },
    "aggressive": {
      "entry": { "price": <number>, "reasoning": "<Why this entry>" },
      "stopLoss": <number>,
      "target": <number>,
      "riskRewardRatio": "<e.g., 1:3>",
      "positionSize": "<e.g., 1% of account>"
    }
  },
  "educationalInsights": {
    "whyPeMatters": "<Explain P/E in context of this specific stock>",
    "whyRoeMatters": "<Explain ROE significance for this company>",
    "whyDebtMatters": "<Explain debt levels for this industry>",
    "whyNewsMatters": "<Connect news to stock movement>",
    "proVsRetail": "<How pros analyze differently than retail>"
  },
  "macroFactors": {
    "marketSentiment": {
      "niftyChange": <number percentage from today's search>,
      "sectorTrend": "Outperforming" | "Underperforming" | "InLine",
      "impact": "<How overall market affects ${ticker} today>"
    },
    "institutionalActivity": {
      "fiiDiiToday": {
        "fiiNet": <number in Cr from today>,
        "diiNet": <number in Cr from today>,
        "trend": "Buying" | "Selling" | "Neutral",
        "impact": "<Overall market FII/DII activity impact>",
        "source": "NSE/SEBI data"
      },
      "stockHoldings": {
        "promoter": <number percentage from latest quarter>,
        "fii": <number percentage or null>,
        "dii": <number percentage or null>,
        "public": <number percentage>,
        "trend": "<Any significant changes in last quarter>",
        "note": "<Promoter pledge status if any>"
      }
    },
    "regulatoryUpdates": [
      {
        "type": "SEBI" | "RBI" | "Government" | "Sector",
        "update": "<Recent policy/regulation affecting ${ticker}>",
        "date": "<YYYY-MM-DD>",
        "impact": "Positive" | "Negative" | "Neutral",
        "explanation": "<Why this matters for ${ticker}>"
      }
    ],
    "sectorFactors": {
      "peerComparison": "<How ${ticker} compares to sector peers on valuation>",
      "industryTrend": "<Key sector trends affecting ${ticker}>",
      "competitivePosition": "<${ticker}'s market position and advantages>"
    }
  },
  "dataQuality": {
    "overallQuality": "High" | "Medium" | "Low",
    "sourcesUsed": ["<source 1>", "<source 2>"],
    "conflictFlags": [],
    "lastVerified": "${new Date().toISOString()}"
  }
}

CRITICAL QUALITY CHECKS (You MUST pass ALL of these):

✅ PRICE DATA VALIDATION:
- currentPrice must be LIVE (from today's search, not sample data)
- priceChangePercent must match calculation: (change/previousClose)*100
- dayHigh >= currentPrice >= dayLow (basic sanity check)
- 52WeekHigh >= currentPrice >= 52WeekLow

✅ SENTIMENT VALIDATION:
- distribution (bullish + neutral + bearish) MUST = 100 (not 99, not 101, exactly 100)
- overallScore must align with distribution (if 60% bullish, score should be ~60-70)
- Must be calculated from ACTUAL news sentiment (not random guess)
- Show calculation breakdown in reasoning

✅ NEWS VALIDATION:
- ALL news must be from last 48 HOURS maximum (check publicationDate)
- Minimum 3 news articles required
- Each article needs: real headline, real URL, real source, impact score
- impactScore must be justified (earnings = 80-90, regulatory = 70-80, normal = 40-60)

✅ FUNDAMENTALS VALIDATION:
- P/E ratio must be from screener.in or moneycontrol (verified source)
- sectorAverage must be realistic for the industry
- ROE > 100% = data error (check again)
- Debt/Equity < 0 = data error (impossible)

✅ ANALYST DATA VALIDATION:
- totalAnalysts = buy + hold + sell (must match)
- targetPrice must be reasonable (within ±50% of current price typically)
- If no analyst data found, set all to 0 and note in conflictFlags

✅ OVERALL QUALITY:
- If price from today + news from last 48hrs + fundamentals verified = "High"
- If price from today + old news OR unverified fundamentals = "Medium"
- If sample/placeholder data used = "Low" (note in conflictFlags)

ABSOLUTELY NO PLACEHOLDER DATA:
❌ Do NOT use: "N/A", "TBD", "Sample", "Example", "Placeholder"
❌ Do NOT guess numbers if not found in search
✅ If data not found: use null AND explain in conflictFlags array

Return ONLY the JSON object. No markdown, no code blocks, no explanation.`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: comprehensivePrompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4000,
      },
    });

    const text = result.response.text();

    // Extract JSON from response
    let jsonText = text.trim();

    // Remove markdown code blocks if present
    jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");

    // Try to find JSON object
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const data = JSON.parse(jsonMatch[0]);

    // Validate sentiment adds to 100
    const sentimentTotal =
      data.sentiment.distribution.bullish +
      data.sentiment.distribution.neutral +
      data.sentiment.distribution.bearish;

    if (Math.abs(sentimentTotal - 100) > 1) {
      // Normalize to 100
      const scale = 100 / sentimentTotal;
      data.sentiment.distribution.bullish = Math.round(
        data.sentiment.distribution.bullish * scale
      );
      data.sentiment.distribution.neutral = Math.round(
        data.sentiment.distribution.neutral * scale
      );
      data.sentiment.distribution.bearish =
        100 -
        data.sentiment.distribution.bullish -
        data.sentiment.distribution.neutral;
    }

    return data;
  } catch (error: any) {
    // Check for rate limit and retry with backup key
    if (error?.status === 429 && retryCount < API_KEYS.length - 1) {
      console.log(`[CompleteAnalysis] Rate limit hit, switching to backup key...`);
      switchToBackupKey();
      return generateCompleteStockAnalysis(ticker, retryCount + 1);
    }

    console.error("Complete analysis error:", error);
    throw error;
  }
}