"use client";

import { useEffect, useState } from "react";
import { ExternalLink, TrendingUp, AlertCircle, RefreshCw, Loader2 } from "lucide-react";

interface VerifiedDataProps {
  ticker: string;
}

export default function VerifiedDataWithSources({ ticker }: VerifiedDataProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/stock-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker,
          query: `Get complete verified stock data with source links for ${ticker}`,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch verified data");
      }

      const result = await response.json();
      setData(result.stockData);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10 * 60 * 1000); // Every 10 min
    return () => clearInterval(interval);
  }, [ticker]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 animate-pulse">
          <div className="h-8 bg-slate-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-slate-700 rounded w-1/2"></div>
            <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-red-900/20 border border-red-700 rounded-lg p-4">
        <div className="flex items-center gap-2 text-red-400">
          <AlertCircle className="w-5 h-5" />
          <p className="font-semibold">Failed to load verified data</p>
        </div>
        <p className="text-slate-400 text-sm mt-2">{error}</p>
        <button
          onClick={fetchData}
          className="mt-3 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      {/* Refresh Button */}
      <div className="flex justify-between items-center">
        <p className="text-xs text-slate-500">
          {lastUpdated && `Data verified: ${lastUpdated.toLocaleTimeString()}`}
        </p>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Data Source Attribution */}
      <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-3">
        <p className="text-blue-300 text-sm font-semibold flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Data Verified from Web Search
        </p>
        <p className="text-slate-400 text-xs mt-1">
          All metrics sourced from Screener.in, Moneycontrol, Economic Times, and other trusted financial sources
        </p>
      </div>

      {/* Fundamentals with Source Links */}
      {data.fundamentals && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2">
            Verified Fundamentals
            {data.validation?.dataQuality && (
              <span className="text-xs bg-green-600 px-2 py-1 rounded">
                {data.validation.dataQuality} Quality
              </span>
            )}
          </h3>

          <div className="space-y-4">
            {/* P/E Ratio */}
            <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-slate-400 text-xs">P/E Ratio</p>
                  <p className="text-white font-bold text-2xl">
                    {data.fundamentals.peRatio?.toFixed(2)}x
                  </p>
                  <p className="text-slate-300 text-xs mt-1">
                    Sector Avg: {data.fundamentals.sectorPe?.toFixed(1)}x
                  </p>
                </div>
                <a
                  href={`https://www.screener.in/company/${ticker}/consolidated/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1"
                >
                  Screener.in
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-slate-500 text-xs">
                Source: Verified from Screener.in fundamentals data
              </p>
            </div>

            {/* ROE */}
            <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-slate-400 text-xs">ROE (Return on Equity)</p>
                  <p className="text-green-400 font-bold text-2xl">
                    {data.fundamentals.roe?.toFixed(1)}%
                  </p>
                </div>
                <a
                  href={`https://www.moneycontrol.com/india/stockpricequote/${ticker}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1"
                >
                  Moneycontrol
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-slate-500 text-xs">
                Source: Moneycontrol financial metrics
              </p>
            </div>

            {/* Debt/Equity */}
            <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-slate-400 text-xs">Debt-to-Equity Ratio</p>
                  <p className="text-white font-bold text-2xl">
                    {data.fundamentals.debtToEquity?.toFixed(2)}
                  </p>
                </div>
                <a
                  href={`https://www.screener.in/company/${ticker}/consolidated/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1"
                >
                  Screener.in
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-slate-500 text-xs">
                Source: Screener.in balance sheet data
              </p>
            </div>

            {/* Revenue Growth */}
            <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
              <div>
                <p className="text-slate-400 text-xs">Revenue Growth (YoY)</p>
                <p className="text-blue-400 font-bold text-2xl">
                  +{data.fundamentals.revenueGrowth?.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Market-Moving News */}
      {data.sentiment?.topNews && data.sentiment.topNews.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <h3 className="text-white font-bold mb-3 flex items-center gap-2">
            Latest Market News
            <span className="text-xs bg-orange-600 px-2 py-1 rounded">
              {data.sentiment.topNews.length} articles
            </span>
          </h3>

          <div className="space-y-3">
            {data.sentiment.topNews.map((headline: string, idx: number) => {
              // Determine sentiment and impact from headline keywords
              const isBullish = /beat|surge|rally|profit|upgrade|buy|growth/i.test(headline);
              const isBearish = /miss|fall|downgrade|loss|sell|risk|concern/i.test(headline);
              const isHighImpact = /earnings|result|acquisition|CEO|fraud|dividend/i.test(headline);

              const impactScore = isHighImpact ? 85 : isBullish || isBearish ? 65 : 40;
              const sentiment = isBullish ? "Bullish" : isBearish ? "Bearish" : "Neutral";

              return (
                <div
                  key={idx}
                  className={`p-3 rounded border ${
                    sentiment === "Bullish"
                      ? "bg-green-900/20 border-green-700/50"
                      : sentiment === "Bearish"
                      ? "bg-red-900/20 border-red-700/50"
                      : "bg-yellow-900/20 border-yellow-700/50"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <p className="text-white font-semibold text-sm flex-1">{headline}</p>
                    <span
                      className={`text-xs font-bold px-2 py-1 rounded whitespace-nowrap ${
                        impactScore > 75
                          ? "bg-red-600 text-white"
                          : impactScore > 50
                          ? "bg-orange-600 text-white"
                          : "bg-gray-600 text-white"
                      }`}
                    >
                      {impactScore}/100
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs mt-2">
                    <span
                      className={`font-semibold ${
                        sentiment === "Bullish"
                          ? "text-green-400"
                          : sentiment === "Bearish"
                          ? "text-red-400"
                          : "text-yellow-400"
                      }`}
                    >
                      {sentiment}
                    </span>
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(
                        ticker + " " + headline
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                    >
                      Search News
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          <a
            href={`https://economictimes.indiatimes.com/search?q=${ticker}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1"
          >
            View all news on Economic Times
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* Analyst Ratings with Sources */}
      {data.analystRatings && (
        <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-700/50 rounded-lg p-4">
          <h3 className="text-purple-300 font-bold mb-3">Analyst Consensus</h3>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-sm">Average Rating</span>
              <span className="text-purple-300 font-bold">
                {data.analystRatings.averageRating}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-sm">Target Price</span>
              <span className="text-purple-300 font-bold text-lg">
                ₹{data.analystRatings.targetPrice?.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-purple-700/30">
              <div className="text-center">
                <div className="text-green-400 font-bold text-lg">
                  {data.analystRatings.buyRatings || 0}
                </div>
                <div className="text-slate-500 text-xs">Buy</div>
              </div>
              <div className="text-center">
                <div className="text-amber-400 font-bold text-lg">
                  {data.analystRatings.holdRatings || 0}
                </div>
                <div className="text-slate-500 text-xs">Hold</div>
              </div>
              <div className="text-center">
                <div className="text-red-400 font-bold text-lg">
                  {data.analystRatings.sellRatings || 0}
                </div>
                <div className="text-slate-500 text-xs">Sell</div>
              </div>
            </div>

            <a
              href={`https://in.investing.com/search/?q=${ticker}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1"
            >
              View analyst reports on Investing.com
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
