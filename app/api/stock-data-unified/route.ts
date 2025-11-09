import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  consolidateStockData,
  consolidateNews,
  consolidateAnalystRatings,
  type DataSource,
} from "@/lib/dataConsolidation";

// API Key rotation system - switches to backup on rate limit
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
  console.log(`[API] Switched to backup key ${currentKeyIndex + 1}`);
}

/**
 * Unified API Route - Fetches from multiple sources and consolidates
 */
export async function POST(request: NextRequest) {
  try {
    const { ticker, query } = await request.json();

    if (!ticker || !query) {
      return NextResponse.json(
        { error: "Missing ticker or query" },
        { status: 400 }
      );
    }

    console.log(`[${new Date().toISOString()}] Fetching unified data for ${ticker}...`);

    // Step 1: Fetch from multiple sources in parallel using Gemini web search
    const [source1Data, source2Data, source3Data] = await Promise.all([
      fetchFromScreener(ticker),
      fetchFromMoneycontrol(ticker),
      fetchFromMarketData(ticker),
    ]);

    // Step 2: Consolidate stock data from all sources
    const dataSources: DataSource[] = [
      {
        name: "Screener.in",
        values: source1Data,
        confidence: 95, // Screener.in is highly reliable for fundamentals
        timestamp: new Date(),
      },
      {
        name: "Moneycontrol",
        values: source2Data,
        confidence: 90, // Moneycontrol is reliable
        timestamp: new Date(),
      },
      {
        name: "Market Data",
        values: source3Data,
        confidence: 85, // General market data
        timestamp: new Date(),
      },
    ].filter((s) => Object.keys(s.values).length > 0); // Remove empty sources

    const consolidated = consolidateStockData(dataSources);

    // Step 3: Consolidate news (remove duplicates)
    const allNews = [
      ...(source1Data.news || []),
      ...(source2Data.news || []),
      ...(source3Data.news || []),
    ];
    const consolidatedNews = consolidateNews(allNews);

    // Step 4: Consolidate analyst ratings
    const consolidatedRatings = consolidateAnalystRatings([
      {
        source: "Screener.in",
        buy: source1Data.analystBuy || 0,
        hold: source1Data.analystHold || 0,
        sell: source1Data.analystSell || 0,
        targetPrice: source1Data.targetPrice || 0,
      },
      {
        source: "Moneycontrol",
        buy: source2Data.analystBuy || 0,
        hold: source2Data.analystHold || 0,
        sell: source2Data.analystSell || 0,
        targetPrice: source2Data.targetPrice || 0,
      },
    ].filter((r) => r.buy + r.hold + r.sell > 0));

    // Step 5: Generate AI analysis using consolidated data
    const genAI = getActiveAPI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
    });

    const priceData = consolidated.consolidated.currentPrice;
    const peData = consolidated.consolidated.peRatio;
    const roeData = consolidated.consolidated.roe;
    const debtData = consolidated.consolidated.debtToEquity;

    const systemPrompt = `You are a professional trading coach analyzing ${ticker}.

CONSOLIDATED DATA (Single Source of Truth):

💰 PRICE DATA:
Current Price: ₹${priceData?.value?.toFixed(2) || "N/A"} (${consolidated.consolidated.changePercent?.value?.toFixed(2) || "0"}%)
Day High: ₹${consolidated.consolidated.dayHigh?.value?.toFixed(2) || "N/A"}
Day Low: ₹${consolidated.consolidated.dayLow?.value?.toFixed(2) || "N/A"}
Source: ${priceData?.source || "Multiple sources"}
Confidence: ${priceData?.confidence || "N/A"}

📊 FUNDAMENTALS (Verified & Consolidated):
P/E Ratio: ${peData?.value?.toFixed(2) || "N/A"}x (Sector Avg: ${consolidated.consolidated.sectorPe?.value?.toFixed(1) || "N/A"}x)
ROE: ${roeData?.value?.toFixed(1) || "N/A"}%
Debt/Equity: ${debtData?.value?.toFixed(2) || "N/A"}
Revenue Growth: ${consolidated.consolidated.revenueGrowth?.value?.toFixed(1) || "N/A"}%
Source: ${peData?.source || "Multiple sources"}
Confidence: ${peData?.confidence || "N/A"}

👥 ANALYST CONSENSUS (Consolidated from ${consolidatedRatings.sources.length} sources):
Rating: ${consolidatedRatings.rating}
Target Price: ₹${consolidatedRatings.targetPrice?.toFixed(2) || "N/A"}
Coverage: ${consolidatedRatings.totalAnalysts} analysts
  • ${consolidatedRatings.buy} Buy
  • ${consolidatedRatings.hold} Hold
  • ${consolidatedRatings.sell} Sell
Confidence: ${consolidatedRatings.confidence}

📰 LATEST NEWS (${consolidatedNews.length} unique articles, deduplicated):
${consolidatedNews
  .slice(0, 3)
  .map((n, i) => `${i + 1}. ${n.headline} (Impact: ${n.impactScore}/100)`)
  .join("\n")}

✅ DATA QUALITY: ${consolidated.quality}
${
  consolidated.conflictFlags.length > 0
    ? `\n⚠️ CONFLICTS DETECTED:\n${consolidated.conflictFlags.slice(0, 3).join("\n")}`
    : "✓ All sources agree - High confidence"
}

INSTRUCTIONS:
1. Base your analysis ONLY on this consolidated data
2. Mention the data quality level (${consolidated.quality})
3. If conflicts exist, note that data has been cross-verified
4. Focus on actionable insights for trading
5. Consider analyst consensus in your recommendation

User Question: ${query}

Provide professional analysis based on this unified, verified data.`;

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

    return NextResponse.json({
      ticker,
      analysis: result.response.text() || "Analysis not available.",
      consolidatedData: {
        price: {
          current: priceData?.value,
          change: consolidated.consolidated.change?.value,
          changePercent: consolidated.consolidated.changePercent?.value,
          dayHigh: consolidated.consolidated.dayHigh?.value,
          dayLow: consolidated.consolidated.dayLow?.value,
          source: priceData?.source,
          confidence: priceData?.confidence,
        },
        fundamentals: {
          peRatio: peData,
          sectorPe: consolidated.consolidated.sectorPe,
          roe: roeData,
          debtToEquity: debtData,
          revenueGrowth: consolidated.consolidated.revenueGrowth,
        },
        analystRatings: consolidatedRatings,
        news: consolidatedNews.slice(0, 5),
      },
      dataQuality: consolidated.quality,
      conflicts: consolidated.conflictFlags,
      sourcesUsed: dataSources.map((s) => s.name),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Unified API error:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch unified data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

/**
 * Fetch data from Screener.in using Gemini web search with auto-retry on rate limit
 */
async function fetchFromScreener(ticker: string, retryCount = 0): Promise<Record<string, any>> {
  try {
    const genAI = getActiveAPI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
      tools: [{ googleSearch: {} } as any],
    });

    const prompt = `Search for ${ticker} stock on Screener.in and extract ONLY these metrics:
- P/E Ratio
- Sector P/E Average
- ROE (Return on Equity)
- Debt to Equity
- Revenue Growth (YoY)
- Current Price
- Market Cap

Search: "${ticker} screener.in fundamentals"

Return ONLY valid JSON with this structure:
{
  "peRatio": <number>,
  "sectorPe": <number>,
  "roe": <number>,
  "debtToEquity": <number>,
  "revenueGrowth": <number>,
  "currentPrice": <number>,
  "marketCap": "<string with Cr>",
  "analystBuy": <number>,
  "analystHold": <number>,
  "analystSell": <number>,
  "targetPrice": <number>
}`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 1000 },
    });

    const text = result.response.text();
    const jsonText = text.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    return JSON.parse(jsonText);
  } catch (error: any) {
    // Check if it's a rate limit error (429)
    if (error?.status === 429 && retryCount < API_KEYS.length - 1) {
      console.log(`[Screener] Rate limit hit, switching to backup key...`);
      switchToBackupKey();
      return fetchFromScreener(ticker, retryCount + 1);
    }
    console.error("Screener fetch error:", error);
    return {};
  }
}

/**
 * Fetch data from Moneycontrol using Gemini web search with auto-retry on rate limit
 */
async function fetchFromMoneycontrol(ticker: string, retryCount = 0): Promise<Record<string, any>> {
  try {
    const genAI = getActiveAPI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
      tools: [{ googleSearch: {} } as any],
    });

    const prompt = `Search for ${ticker} stock on Moneycontrol and extract:
- Current stock price
- Day high and day low
- P/E ratio
- ROE
- Latest news headlines (top 2)

Search: "${ticker} moneycontrol stock price today"

Return ONLY valid JSON:
{
  "currentPrice": <number>,
  "change": <number>,
  "changePercent": <number>,
  "dayHigh": <number>,
  "dayLow": <number>,
  "peRatio": <number>,
  "roe": <number>,
  "news": [
    {"headline": "<string>", "source": "Moneycontrol", "impactScore": <0-100>}
  ]
}`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 1000 },
    });

    const text = result.response.text();
    const jsonText = text.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    return JSON.parse(jsonText);
  } catch (error: any) {
    if (error?.status === 429 && retryCount < API_KEYS.length - 1) {
      console.log(`[Moneycontrol] Rate limit hit, switching to backup key...`);
      switchToBackupKey();
      return fetchFromMoneycontrol(ticker, retryCount + 1);
    }
    console.error("Moneycontrol fetch error:", error);
    return {};
  }
}

/**
 * Fetch general market data using Gemini web search with auto-retry on rate limit
 */
async function fetchFromMarketData(ticker: string, retryCount = 0): Promise<Record<string, any>> {
  try {
    const genAI = getActiveAPI();
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp",
      tools: [{ googleSearch: {} } as any],
    });

    const prompt = `Search for ${ticker} NSE stock and get:
- Live price
- Day change %
- Latest news (top 2 market-moving headlines)

Search: "${ticker} NSE stock price today news"

Return ONLY valid JSON:
{
  "currentPrice": <number>,
  "changePercent": <number>,
  "dayHigh": <number>,
  "dayLow": <number>,
  "news": [
    {"headline": "<string>", "source": "Economic Times", "impactScore": <0-100>}
  ]
}`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 1000 },
    });

    const text = result.response.text();
    const jsonText = text.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    return JSON.parse(jsonText);
  } catch (error: any) {
    if (error?.status === 429 && retryCount < API_KEYS.length - 1) {
      console.log(`[MarketData] Rate limit hit, switching to backup key...`);
      switchToBackupKey();
      return fetchFromMarketData(ticker, retryCount + 1);
    }
    console.error("Market data fetch error:", error);
    return {};
  }
}
