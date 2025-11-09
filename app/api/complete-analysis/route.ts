import { NextRequest, NextResponse } from "next/server";
import { generateCompleteStockAnalysis } from "@/lib/completeStockAnalysis";
import { filterFreshArticles, assessDataQuality } from "@/lib/dataFreshnessValidator";

export async function POST(request: NextRequest) {
  try {
    const { ticker } = await request.json();

    if (!ticker) {
      return NextResponse.json({ error: "Missing ticker" }, { status: 400 });
    }

    console.log(`[${new Date().toISOString()}] Generating complete analysis for ${ticker}...`);

    const analysis = await generateCompleteStockAnalysis(ticker);

    // Validate news article freshness and relevance
    if (analysis.marketNews?.criticalNews) {
      const { freshArticles, staleArticles } = filterFreshArticles(
        analysis.marketNews.criticalNews,
        ticker
      );

      console.log(`[${ticker}] News freshness: ${freshArticles.length} fresh, ${staleArticles.length} stale`);

      // Log stale articles for debugging
      if (staleArticles.length > 0) {
        console.warn(`[${ticker}] STALE ARTICLES DETECTED:`);
        staleArticles.forEach(article => {
          console.warn(`  - ${article.headline}`);
          console.warn(`    URL: ${article.link}`);
          console.warn(`    Reason: ${article.freshnessCheck.reason}`);
        });
      }

      // Replace with only fresh articles
      analysis.marketNews.criticalNews = freshArticles;

      // Update data quality assessment
      const totalArticles = freshArticles.length + staleArticles.length;
      const quality = assessDataQuality(totalArticles, freshArticles.length, staleArticles.length);

      analysis.dataQuality.overallQuality = quality;

      // Add freshness warnings to conflict flags
      if (staleArticles.length > 0) {
        analysis.dataQuality.conflictFlags.push(
          `Removed ${staleArticles.length} stale news articles (older than 48 hours or from 2022/2023)`
        );
      }

      // Add freshness metadata
      analysis.dataQuality.freshnessCheck = {
        totalArticlesRetrieved: totalArticles,
        freshArticles: freshArticles.length,
        staleArticlesRemoved: staleArticles.length,
        staleArticleReasons: staleArticles.map(a => ({
          headline: a.headline,
          link: a.link,
          reason: a.freshnessCheck.reason
        }))
      };
    }

    return NextResponse.json(analysis);
  } catch (error) {
    console.error("Complete analysis API error:", error);
    return NextResponse.json(
      {
        error: "Failed to generate complete analysis",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
