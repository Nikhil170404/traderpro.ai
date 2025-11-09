import { NextRequest, NextResponse } from "next/server";
import { searchAndAnalyzeStock, generateTradingAnalysis } from "@/lib/geminiWebSearch";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ticker, query } = body;

    if (!ticker) {
      return NextResponse.json(
        { error: "Missing ticker symbol" },
        { status: 400 }
      );
    }

    // Fetch ALL stock data via Gemini web search
    const stockData = await searchAndAnalyzeStock(ticker, query);

    // Generate trading analysis if user has a query
    let analysis = null;
    if (query) {
      analysis = await generateTradingAnalysis(ticker, stockData, query);
    }

    return NextResponse.json({
      ticker,
      stockData,
      analysis,
      success: true,
    });
  } catch (error) {
    console.error("Stock data API error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to fetch stock data",
        success: false,
      },
      { status: 500 }
    );
  }
}
