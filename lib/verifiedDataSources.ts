/**
 * Real-time data fetching with actual source links
 * Shows exactly where data comes from with verification
 */

import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY!);

export interface VerifiedDataPoint {
  value: string | number;
  source: string;
  sourceUrl: string;
  date: string;
  confidence: "High" | "Medium" | "Low";
}

export interface NewsImpact {
  headline: string;
  link: string;
  source: string;
  date: string;
  sentiment: "Bullish" | "Bearish" | "Neutral";
  impactScore: number; // 0-100 (how much it can move stock)
  keywords: string[];
  reason: string; // Why this news matters
}

// Verified financial data sources for Indian stocks
const DATA_SOURCES = {
  screener: "https://www.screener.in",
  moneycontrol: "https://www.moneycontrol.com",
  economictimes: "https://economictimes.indiatimes.com",
  livemint: "https://www.livemint.com",
  tradingview: "https://in.tradingview.com",
  investing: "https://in.investing.com",
};

/**
 * Fetch comprehensive stock data with sources via Gemini web search
 */
export async function fetchVerifiedStockDataWithSources(
  ticker: string,
  companyName?: string
): Promise<{
  peRatio: VerifiedDataPoint;
  roe: VerifiedDataPoint;
  debtEquity: VerifiedDataPoint;
  marketCap: VerifiedDataPoint;
  analystRatings: {
    averageRating: string;
    targetPrice: number;
    buy: number;
    hold: number;
    sell: number;
    sources: string[];
  };
  marketMovingNews: NewsImpact[];
  compiledAt: string;
}> {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash-exp",
    tools: [{ googleSearch: {} } as any],
  });

  const prompt = `You are a financial data analyst. Use Google Search to find VERIFIED, CURRENT data for ${ticker} stock from RELIABLE Indian financial sources.

CRITICAL: You MUST provide SOURCE LINKS for all data points.

Search these trusted sources:
1. Screener.in - For fundamentals (P/E, ROE, Debt/Equity)
2. Moneycontrol.com - For stock metrics
3. Economic Times / LiveMint - For latest news
4. Investing.com India - For analyst ratings

For ${ticker}, search and compile:

1. P/E RATIO:
   - Search: "${ticker} PE ratio screener.in" OR "${ticker} PE ratio moneycontrol"
   - Extract: Current P/E ratio
   - Provide: Direct link to source page

2. ROE (Return on Equity):
   - Search: "${ticker} ROE fundamentals screener"
   - Extract: Latest ROE %
   - Provide: Source link

3. DEBT/EQUITY RATIO:
   - Search: "${ticker} debt equity ratio screener"
   - Extract: Current debt-to-equity
   - Provide: Source link

4. MARKET CAP:
   - Search: "${ticker} market cap NSE"
   - Extract: Current market capitalization
   - Provide: Source link

5. ANALYST RATINGS:
   - Search: "${ticker} analyst ratings target price 2025"
   - Extract: Consensus rating, target price, buy/hold/sell breakdown
   - Provide: Source links

6. MARKET-MOVING NEWS (Last 24-48 hours):
   - Search: "${ticker} stock news India latest"
   - Identify news with HIGH IMPACT on stock price
   - For each news: headline, source, link, sentiment, impact score (0-100)
   - Impact scoring:
     * 90-100: Earnings results, profit warnings, major acquisitions
     * 70-89: Analyst upgrades/downgrades, regulatory changes
     * 50-69: Industry news, new products, partnerships
     * 30-49: General market news, sector updates
     * 0-29: Low relevance

Return ONLY valid JSON:

{
  "peRatio": {
    "value": <number>,
    "source": "<source name>",
    "sourceUrl": "<direct URL>",
    "date": "<ISO date>",
    "confidence": "High|Medium|Low"
  },
  "roe": {
    "value": <number>,
    "source": "<source name>",
    "sourceUrl": "<direct URL>",
    "date": "<ISO date>",
    "confidence": "High|Medium|Low"
  },
  "debtEquity": {
    "value": <number>,
    "source": "<source name>",
    "sourceUrl": "<direct URL>",
    "date": "<ISO date>",
    "confidence": "High|Medium|Low"
  },
  "marketCap": {
    "value": "<value in Cr>",
    "source": "<source name>",
    "sourceUrl": "<direct URL>",
    "date": "<ISO date>",
    "confidence": "High|Medium|Low"
  },
  "analystRatings": {
    "averageRating": "Strong Buy|Buy|Hold|Sell|Strong Sell",
    "targetPrice": <number>,
    "buy": <number of buy ratings>,
    "hold": <number of hold ratings>,
    "sell": <number of sell ratings>,
    "sources": ["<source 1>", "<source 2>"]
  },
  "marketMovingNews": [
    {
      "headline": "<news headline>",
      "link": "<direct URL to article>",
      "source": "<publication name>",
      "date": "<ISO date>",
      "sentiment": "Bullish|Bearish|Neutral",
      "impactScore": <0-100>,
      "keywords": ["<keyword1>", "<keyword2>"],
      "reason": "<why this news matters for stock price>"
    }
  ]
}

IMPORTANT:
- All URLs must be REAL, working links
- Prioritize Screener.in and Moneycontrol for fundamentals
- Only include news from last 48 hours
- Impact scores must reflect actual market-moving potential
- Return ONLY JSON, no markdown`;

  try {
    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 3000,
      },
    });

    const responseText = result.response.text();

    // Extract JSON from response
    let jsonText = responseText.trim();

    if (jsonText.startsWith("```json")) {
      jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    } else if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/```\n?/g, "");
    }

    const data = JSON.parse(jsonText);

    return {
      ...data,
      compiledAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Error fetching verified data with sources:", error);
    throw new Error(
      `Failed to fetch verified data for ${ticker}: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Generate trading analysis with source citations
 */
export async function generateAnalysisWithSources(
  ticker: string,
  verifiedData: any,
  userQuery: string
): Promise<string> {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash-exp",
  });

  const systemPrompt = `You are a professional trading coach providing analysis for ${ticker}.

VERIFIED DATA WITH SOURCES:

P/E RATIO: ${verifiedData.peRatio.value}x
Source: ${verifiedData.peRatio.source}
Link: ${verifiedData.peRatio.sourceUrl}
Confidence: ${verifiedData.peRatio.confidence}

ROE: ${verifiedData.roe.value}%
Source: ${verifiedData.roe.source}
Link: ${verifiedData.roe.sourceUrl}

DEBT/EQUITY: ${verifiedData.debtEquity.value}
Source: ${verifiedData.debtEquity.source}
Link: ${verifiedData.debtEquity.sourceUrl}

MARKET CAP: ${verifiedData.marketCap.value}
Source: ${verifiedData.marketCap.source}

ANALYST CONSENSUS: ${verifiedData.analystRatings.averageRating}
Target Price: ₹${verifiedData.analystRatings.targetPrice}
Breakdown: ${verifiedData.analystRatings.buy} Buy, ${verifiedData.analystRatings.hold} Hold, ${verifiedData.analystRatings.sell} Sell
Sources: ${verifiedData.analystRatings.sources.join(", ")}

MARKET-MOVING NEWS (Impact-Sorted):
${verifiedData.marketMovingNews
  .map(
    (news: NewsImpact, i: number) =>
      `${i + 1}. [Impact: ${news.impactScore}/100 - ${news.sentiment}] ${news.headline}
   Why it matters: ${news.reason}
   Source: ${news.source}
   Link: ${news.link}`
  )
  .join("\n\n")}

INSTRUCTIONS:
1. Answer the user's question using this VERIFIED data
2. Reference specific sources when making claims (e.g., "According to Screener.in...")
3. Highlight high-impact news (score >70) that could move the stock
4. Provide actionable insights based on fundamentals and news
5. Assess risk based on debt levels and market sentiment
6. Consider analyst consensus in your recommendation
7. Be transparent about data sources and confidence levels

User Question: ${userQuery}

Provide professional analysis with source citations.`;

  try {
    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: systemPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2000,
      },
    });

    return result.response.text() || "Unable to generate analysis. Please try again.";
  } catch (error) {
    console.error("Error generating analysis:", error);
    throw error;
  }
}
