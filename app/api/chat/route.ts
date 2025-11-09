import { NextRequest, NextResponse } from "next/server";
import {
  TRADING_COACH_SYSTEM_PROMPT,
  EMOTIONAL_TRADING_DETECTOR_PROMPT,
  QUARTERLY_RESULTS_PROMPT,
  RISK_CALCULATOR_PROMPT,
} from "@/lib/prompts";
import { generateTraderCoachResponse } from "@/lib/gemini";
import { fetchSentiment, fetchFundamentals, fetchStockPrice } from "@/lib/dataFetcher";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ticker, query, type = "coach" } = body;

    if (!ticker || !query) {
      return NextResponse.json(
        { error: "Missing ticker or query" },
        { status: 400 }
      );
    }

    let response: string;

    if (type === "coach") {
      // Fetch real-time data - fetch ONLY real data, no fallbacks
      const [sentimentResult, fundamentalsResult, priceDataResult] = await Promise.allSettled([
        fetchSentiment(ticker),
        fetchFundamentals(ticker),
        fetchStockPrice(ticker),
      ]);

      const sentiment = sentimentResult.status === 'fulfilled' ? sentimentResult.value : null;
      const fundamentals = fundamentalsResult.status === 'fulfilled' ? fundamentalsResult.value : null;
      const priceData = priceDataResult.status === 'fulfilled' ? priceDataResult.value : null;

      const systemPrompt = TRADING_COACH_SYSTEM_PROMPT(
        ticker,
        sentiment,
        fundamentals,
        priceData
      );

      response = await generateTraderCoachResponse(
        ticker,
        query,
        systemPrompt
      );
    } else if (type === "emotional") {
      const systemPrompt = EMOTIONAL_TRADING_DETECTOR_PROMPT(body.metrics);
      response = await generateTraderCoachResponse(
        ticker,
        query,
        systemPrompt
      );
    } else if (type === "earnings") {
      const systemPrompt = QUARTERLY_RESULTS_PROMPT(ticker, body.earnings);
      response = await generateTraderCoachResponse(
        ticker,
        query,
        systemPrompt
      );
    } else if (type === "risk") {
      const systemPrompt = RISK_CALCULATOR_PROMPT(body.setup);
      response = await generateTraderCoachResponse(
        ticker,
        query,
        systemPrompt
      );
    } else {
      return NextResponse.json(
        { error: "Invalid type" },
        { status: 400 }
      );
    }

    return NextResponse.json({ response });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to generate response" },
      { status: 500 }
    );
  }
}
