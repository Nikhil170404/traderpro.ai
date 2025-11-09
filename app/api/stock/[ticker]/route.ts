import { NextRequest, NextResponse } from "next/server";
import { fetchSentiment, fetchFundamentals, fetchStockPrice } from "@/lib/dataFetcher";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  try {
    const { ticker } = await params;

    if (!ticker) {
      return NextResponse.json(
        { error: "Missing ticker" },
        { status: 400 }
      );
    }

    // Fetch all data in parallel - fetch ONLY real data, no fallbacks
    const [sentimentResult, fundamentalsResult, priceDataResult] = await Promise.allSettled([
      fetchSentiment(ticker),
      fetchFundamentals(ticker),
      fetchStockPrice(ticker),
    ]);

    const sentiment = sentimentResult.status === 'fulfilled' ? sentimentResult.value : null;
    const fundamentals = fundamentalsResult.status === 'fulfilled' ? fundamentalsResult.value : null;
    const priceData = priceDataResult.status === 'fulfilled' ? priceDataResult.value : null;

    // Log errors for debugging
    if (sentimentResult.status === 'rejected') {
      console.error('Sentiment fetch failed:', sentimentResult.reason);
    }
    if (fundamentalsResult.status === 'rejected') {
      console.error('Fundamentals fetch failed:', fundamentalsResult.reason);
    }
    if (priceDataResult.status === 'rejected') {
      console.error('Price fetch failed:', priceDataResult.reason);
    }

    // Return whatever real data we got (can be partial)
    return NextResponse.json({
      sentiment,
      fundamentals,
      priceData,
    });
  } catch (error) {
    console.error("Stock data API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch stock data" },
      { status: 500 }
    );
  }
}
