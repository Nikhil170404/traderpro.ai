import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  validateAndCorrectStockData,
  getIndustryContext,
  generateValidationReport,
} from "./dataValidation";

const genAI = new GoogleGenerativeAI(
  process.env.NEXT_PUBLIC_GEMINI_API_KEY!
);

export interface StockData {
  currentPrice: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  previousClose: number;
  volume: number;
}

export interface Fundamentals {
  peRatio: number;
  sectorPe: number;
  roe: number;
  debtToEquity: number;
  currentRatio: number;
  revenueGrowth: number;
  valuation: string;
}

export interface Sentiment {
  score: number;
  bullish: number;
  bearish: number;
  neutral: number;
  trend: string;
  topNews: string[];
}

export interface AnalystRatings {
  averageRating: string;
  targetPrice: number;
  analystCount: number;
  buyRatings: number;
  holdRatings: number;
  sellRatings: number;
}

export interface ComprehensiveStockData {
  stockData: StockData;
  fundamentals: Fundamentals;
  sentiment: Sentiment;
  analystRatings: AnalystRatings;
  lastUpdated: string;
  validation?: {
    isValid: boolean;
    corrections: string[];
    warnings: string[];
    dataQuality: "High" | "Medium" | "Low";
    industry: string;
    report: string;
  };
}

export function getGeminiModelWithSearch() {
  return genAI.getGenerativeModel({
    model: "gemini-2.0-flash-exp",
    generationConfig: {
      temperature: 0.3,
      topP: 0.9,
      topK: 40,
      maxOutputTokens: 2048,
    },
    tools: [{ googleSearch: {} } as any],
  });
}

export async function searchAndAnalyzeStock(
  ticker: string,
  additionalQuery?: string
): Promise<ComprehensiveStockData> {
  const model = getGeminiModelWithSearch();
  const industry = getIndustryContext(ticker);

  const prompt = `You are a professional stock analyst for the Indian stock market (NSE). Use Google Search to find REAL-TIME, VERIFIED data for ${ticker} stock.

INDUSTRY CONTEXT: ${ticker} is in the ${industry} sector.

CRITICAL INSTRUCTIONS - VERIFY DATA ACCURACY:
1. Search for "${ticker} NSE stock price today" to get CURRENT price
2. Verify price is between day high and day low (if not, search again)
3. Search for "${ticker} stock news India latest" for recent sentiment
4. Search for "${ticker} PE ratio ROE fundamentals" and VERIFY against ${industry} sector averages
5. Search for "${ticker} analyst ratings target price 2025" for latest analyst views
6. Cross-verify all financial ratios make sense for ${industry} sector

You MUST return ONLY a valid JSON object (no markdown, no explanation) with this exact structure:

{
  "stockData": {
    "currentPrice": <current price in INR as number>,
    "change": <today's change in INR as number>,
    "changePercent": <today's change as percentage number>,
    "dayHigh": <today's high as number>,
    "dayLow": <today's low as number>,
    "previousClose": <previous close as number>,
    "volume": <trading volume as number>
  },
  "fundamentals": {
    "peRatio": <P/E ratio as number>,
    "sectorPe": <sector average P/E as number>,
    "roe": <return on equity as percentage number>,
    "debtToEquity": <debt to equity ratio as number>,
    "currentRatio": <current ratio as number>,
    "revenueGrowth": <revenue growth YoY as percentage number>,
    "valuation": "<Overvalued|Fair|Undervalued>"
  },
  "sentiment": {
    "score": <overall sentiment 0-100 as number>,
    "bullish": <bullish percentage 0-100 as number>,
    "bearish": <bearish percentage 0-100 as number>,
    "neutral": <neutral percentage 0-100 as number>,
    "trend": "<Rising|Falling|Neutral>",
    "topNews": ["<news headline 1>", "<news headline 2>", "<news headline 3>"]
  },
  "analystRatings": {
    "averageRating": "<Strong Buy|Buy|Hold|Sell|Strong Sell>",
    "targetPrice": <average target price as number>,
    "analystCount": <number of analysts covering as number>,
    "buyRatings": <number of buy ratings as number>,
    "holdRatings": <number of hold ratings as number>,
    "sellRatings": <number of sell ratings as number>
  },
  "lastUpdated": "<current date and time in ISO format>"
}

IMPORTANT RULES:
- All numeric values must be actual numbers, not strings
- Use web search to find the MOST RECENT data available
- Calculate sentiment from latest news articles (last 24-48 hours)
- If exact data is not available, use reasonable estimates based on web search results
- Ensure bullish + bearish + neutral = 100
- Compare PE ratio with sector average to determine valuation
- Return ONLY the JSON object, no additional text

${additionalQuery ? `\nAdditional context: ${additionalQuery}` : ""}`;

  try {
    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
    });

    const responseText = result.response.text();

    // Extract JSON from response (in case there's markdown formatting)
    let jsonText = responseText.trim();

    // Remove markdown code blocks if present
    if (jsonText.startsWith("```json")) {
      jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    } else if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/```\n?/g, "");
    }

    let data = JSON.parse(jsonText);

    // Validate the data structure
    if (!data.stockData || !data.fundamentals || !data.sentiment || !data.analystRatings) {
      throw new Error("Incomplete data structure returned from Gemini");
    }

    // VALIDATION STEP: Validate and correct data
    const validation = validateAndCorrectStockData(ticker, data);

    if (!validation.isValid) {
      console.warn(`Data validation failed for ${ticker}:`, validation.corrections);
    }

    // Use corrected data
    const correctedData = validation.data || data;

    // Add validation report
    const validationReport = {
      isValid: validation.isValid,
      corrections: validation.corrections,
      warnings: validation.warnings,
      dataQuality: (validation.corrections.length === 0 && validation.warnings.length === 0)
        ? "High" as const
        : validation.corrections.length > 0
        ? "Medium" as const
        : "Low" as const,
      industry,
      report: generateValidationReport(validation.corrections, validation.warnings),
    };

    return {
      ...correctedData,
      validation: validationReport,
    } as ComprehensiveStockData;
  } catch (error) {
    console.error("Gemini web search error:", error);
    throw new Error(`Failed to fetch stock data for ${ticker}: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

export async function generateTradingAnalysis(
  ticker: string,
  stockData: ComprehensiveStockData,
  userQuery: string
): Promise<string> {
  const model = getGeminiModelWithSearch();

  // Get dynamic time context
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // Calculate current quarter for Indian Financial Year
  let currentQuarter: string;
  let financialYear: number;

  if (currentMonth >= 4 && currentMonth <= 6) {
    currentQuarter = "Q1";
    financialYear = currentYear + 1;
  } else if (currentMonth >= 7 && currentMonth <= 9) {
    currentQuarter = "Q2";
    financialYear = currentYear + 1;
  } else if (currentMonth >= 10 && currentMonth <= 12) {
    currentQuarter = "Q3";
    financialYear = currentYear + 1;
  } else {
    currentQuarter = "Q4";
    financialYear = currentYear;
  }

  const quarterMap = { "Q1": "Q4", "Q2": "Q1", "Q3": "Q2", "Q4": "Q3" };
  const previousQuarter = quarterMap[currentQuarter as keyof typeof quarterMap];
  const previousQuarterFY = currentQuarter === "Q1" ? financialYear - 1 : financialYear;

  const latestQuarterLabel = `${previousQuarter} FY${previousQuarterFY.toString().slice(-2)}`;
  const todayDate = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  // Prepare data for strict trading coach prompt
  const priceData = {
    price: stockData.stockData.currentPrice,
    dayLow: stockData.stockData.dayLow,
    dayHigh: stockData.stockData.dayHigh,
    changePercent: stockData.stockData.changePercent,
  };

  const sentiment = {
    score: stockData.sentiment.score,
    bullish: stockData.sentiment.bullish,
    bearish: stockData.sentiment.bearish,
    neutral: stockData.sentiment.neutral,
    trend: stockData.sentiment.trend,
    topNews: stockData.sentiment.topNews,
  };

  const fundamentals = {
    pe: stockData.fundamentals.peRatio,
    sectorPe: stockData.fundamentals.sectorPe,
    roe: stockData.fundamentals.roe,
    debtToEquity: stockData.fundamentals.debtToEquity,
    revenueGrowth: stockData.fundamentals.revenueGrowth,
    valuation: stockData.fundamentals.valuation,
  };

  const hasPrice = priceData && priceData.price > 0;
  const hasFundamentals = fundamentals && fundamentals.pe > 0;

  const analysisPrompt = `You are a professional trading coach for retail Indian traders. Keep responses CONCISE and chat-friendly.

🕒 CURRENT CONTEXT:
- TODAY: ${todayDate}
- LATEST QUARTER: ${latestQuarterLabel} (most recent earnings available)
- CURRENT YEAR: ${currentYear}

STOCK: ${ticker} (Indian NSE)

${hasPrice ? `LIVE PRICE DATA:
Current Price: ₹${priceData.price.toFixed(2)}
Day Range: ₹${priceData.dayLow.toFixed(2)} - ₹${priceData.dayHigh.toFixed(2)}
Change Today: ${priceData.changePercent >= 0 ? '+' : ''}${priceData.changePercent.toFixed(2)}%
` : ''}
${sentiment ? `Market Sentiment: ${sentiment.score}% bullish (${sentiment.bullish}% bull, ${sentiment.bearish}% bear, ${sentiment.neutral}% neutral)
Trend: ${sentiment.trend}
${sentiment.topNews && sentiment.topNews.length > 0 ? `Recent News: ${sentiment.topNews.join(' | ')}` : ''}
` : ''}
${hasFundamentals ? `Fundamentals:
P/E: ${fundamentals.pe.toFixed(1)}x vs Sector ${fundamentals.sectorPe.toFixed(1)}x
ROE: ${fundamentals.roe.toFixed(1)}% | D/E: ${fundamentals.debtToEquity.toFixed(2)} | Growth: ${fundamentals.revenueGrowth.toFixed(1)}%
Valuation: ${fundamentals.valuation}
` : ''}

🔍 IMPORTANT: Use Google Search to find LATEST data AS OF ${todayDate}:
1. Latest ${ticker} news from ${todayDate} (earnings, guidance, management changes)
2. Recent price movements and analyst ratings for ${currentYear}
3. ${ticker} sector trends for ${currentYear}
4. Any recent announcements or regulatory filings in ${currentYear}
5. Latest quarterly results (${latestQuarterLabel} or most recent available)

USER QUESTION: ${userQuery}

STRICT RESPONSE RULES (ZERO VIOLATIONS):
1. MAX 120 words - count every word, no exceptions
2. VERDICT = exactly one word: BUY or SELL or WAIT
3. Maximum 2 bullets total in "Why" section - not 3, not 4, exactly 2
4. NO soft language: "consider", "might", "look for", "monitor", "if you're"
5. ONLY exact numbers: "₹1970" never "near ₹1970" or "₹1960-1970"
${hasPrice ? `6. Calculate from ₹${priceData.price.toFixed(2)} - no ranges, no approximations` : '6. State catalysts only'}
7. Cite sources with ACTUAL quarter: "${latestQuarterLabel}" not "recent quarter", use REAL dates not "recently"

EXACT FORMAT (copy this structure):

**VERDICT: [BUY/SELL/WAIT]** at ₹[number]

**Why:**
• [Catalyst with specific data: "Q2 profit ₹X (+Y% YoY)"]
• [Risk with number: "Block deal Z Cr shares today"]

${hasPrice ? `**Setup:**
Entry ₹${priceData.price.toFixed(2)} | Stop ₹[number] | Target ₹[number] (R:R 1:[number])` : ''}

**Watch:** [Single event: "Break above ₹2050" OR "Q3 results Nov 15"]

**Risk:** [One danger only: "Dip to ₹1950 if selling continues"]

**Action:** [Command: "Buy at ₹1970" OR "Wait for ₹1950" OR "Sell now"]

---
*Data: [Sources: "${latestQuarterLabel} results, NSE data ${todayDate}, analyst target"]*

BANNED PHRASES (use = instant failure):
❌ "Here's what I recommend"
❌ "Consider a partial entry"
❌ "Don't rush in"
❌ "Monitor volume"
❌ "Wait for confirmation"
❌ "If you're keen"
❌ Any conditional advice

REQUIRED STYLE:
✅ Commands: "Buy at ₹1970", "Sell now", "Wait"
✅ Facts: "Q2 profit ₹346 Cr (+203%)"
✅ Direct: "Avoid" not "might want to avoid"

TONE: Trading desk orders. Zero fluff. Every word earns its place.`;

  try {
    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: analysisPrompt }],
        },
      ],
    });

    return result.response.text() || "Unable to generate analysis. Please try again.";
  } catch (error) {
    console.error("Trading analysis generation error:", error);
    throw error;
  }
}
