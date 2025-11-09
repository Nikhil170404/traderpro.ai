"use client";

import { useEffect, useState } from "react";
import { RefreshCw, AlertTriangle, CheckCircle, ExternalLink, TrendingUp, TrendingDown, Activity, BarChart3 } from "lucide-react";

interface UltimateStockDataProps {
  ticker: string;
}

export default function UltimateStockData({ ticker }: UltimateStockDataProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/complete-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch complete analysis");
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error("Error fetching complete analysis:", err);
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5 * 60 * 1000); // Refresh every 5 minutes
    return () => clearInterval(interval);
  }, [ticker]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 animate-pulse">
          <div className="h-8 bg-slate-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-slate-700 rounded w-full"></div>
            <div className="h-4 bg-slate-700 rounded w-3/4"></div>
            <div className="h-4 bg-slate-700 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-red-900/20 border border-red-700 rounded-lg p-4">
        <div className="flex items-center gap-2 text-red-400 mb-2">
          <AlertTriangle className="w-5 h-5" />
          <p className="font-semibold">Failed to load data</p>
        </div>
        <p className="text-slate-400 text-sm mb-3">{error}</p>
        <button
          onClick={fetchData}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm transition"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const qualityBadgeClass =
    data.dataQuality?.overallQuality === "High"
      ? "bg-green-900/30 border-green-700"
      : data.dataQuality?.overallQuality === "Medium"
      ? "bg-yellow-900/30 border-yellow-700"
      : "bg-red-900/30 border-red-700";

  const qualityTextClass =
    data.dataQuality?.overallQuality === "High"
      ? "text-green-300"
      : data.dataQuality?.overallQuality === "Medium"
      ? "text-yellow-300"
      : "text-red-300";

  const priceChangeClass =
    (data.stockData?.priceChangePercent || 0) >= 0
      ? "text-green-400"
      : "text-red-400";

  const priceChangeIcon =
    (data.stockData?.priceChangePercent || 0) >= 0 ? (
      <TrendingUp className="w-5 h-5" />
    ) : (
      <TrendingDown className="w-5 h-5" />
    );

  return (
    <div className="space-y-4">
      {/* Top: Data Quality + Refresh */}
      <div className={`border rounded-lg p-4 ${qualityBadgeClass}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2 flex-1">
            {data.dataQuality === "High" ? (
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${qualityTextClass}`} />
            )}
            <div className="flex-1">
              <p className={`font-bold text-sm ${qualityTextClass}`}>
                {data.dataQuality === "High"
                  ? "✅ High Quality Data"
                  : data.dataQuality === "Medium"
                  ? "⚠️ Medium Quality Data"
                  : "❌ Low Quality Data"}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {data.sourcesUsed?.length || 0} sources • Consolidated & Verified
              </p>
            </div>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 hover:bg-slate-700/50 rounded transition disabled:opacity-50 flex-shrink-0"
            title="Refresh data"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {data.conflicts && data.conflicts.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-600/50">
            <p className="text-xs font-semibold text-slate-300 mb-1">
              ⚠️ Conflicts Detected (Resolved):
            </p>
            <div className="space-y-1">
              {data.conflicts.slice(0, 2).map((conflict: string, idx: number) => (
                <p key={idx} className="text-xs text-slate-400">
                  • {conflict}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Price Card - BIG & PROMINENT */}
      <div className="bg-gradient-to-br from-blue-900/40 via-blue-800/30 to-blue-900/40 border-2 border-blue-700/60 rounded-lg p-5 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            <h3 className="text-white font-bold text-lg">Live Price</h3>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs px-2 py-1 rounded font-semibold ${
                data.consolidatedData?.price?.confidence === "High"
                  ? "bg-green-600 text-white"
                  : data.consolidatedData?.price?.confidence === "Medium"
                  ? "bg-yellow-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {data.consolidatedData?.price?.confidence || "N/A"}
            </span>
          </div>
        </div>

        <div className="flex items-end gap-4 mb-4">
          <div>
            <p className="text-4xl font-bold text-white">
              ₹{data.consolidatedData?.price?.current?.toFixed(2) || "N/A"}
            </p>
          </div>
          <div className={`flex items-center gap-1 mb-1 ${priceChangeClass}`}>
            {priceChangeIcon}
            <p className="text-2xl font-bold">
              {data.consolidatedData?.price?.changePercent?.toFixed(2) || "0.00"}%
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-slate-900/50 p-3 rounded border border-slate-700">
            <p className="text-slate-400 text-xs mb-1">Day High</p>
            <p className="text-white font-bold text-lg">
              ₹{data.consolidatedData?.price?.dayHigh?.toFixed(2) || "N/A"}
            </p>
          </div>
          <div className="bg-slate-900/50 p-3 rounded border border-slate-700">
            <p className="text-slate-400 text-xs mb-1">Day Low</p>
            <p className="text-white font-bold text-lg">
              ₹{data.consolidatedData?.price?.dayLow?.toFixed(2) || "N/A"}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-blue-700/30">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Source: {data.consolidatedData?.price?.source || "Multiple"}
            </p>
            <p className="text-xs text-slate-500">
              {data.timestamp && new Date(data.timestamp).toLocaleTimeString()}
            </p>
          </div>
        </div>
      </div>

      {/* Fundamentals Grid - COMPREHENSIVE */}
      {data.consolidatedData?.fundamentals && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-400" />
              <h3 className="text-white font-bold">Fundamentals</h3>
            </div>
            <span className="text-xs bg-purple-600 px-2 py-1 rounded text-white font-semibold">
              Consolidated
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* P/E Ratio */}
            {data.consolidatedData.fundamentals.peRatio && (
              <div className="bg-slate-900/50 p-3 rounded border border-slate-600">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-slate-400 text-xs">P/E Ratio</p>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${
                      data.consolidatedData.fundamentals.peRatio.confidence === "High"
                        ? "bg-green-600/80"
                        : "bg-yellow-600/80"
                    } text-white`}
                  >
                    {data.consolidatedData.fundamentals.peRatio.confidence}
                  </span>
                </div>
                <p className="text-white font-bold text-2xl mb-1">
                  {data.consolidatedData.fundamentals.peRatio.value?.toFixed(1)}x
                </p>
                {data.consolidatedData.fundamentals.sectorPe && (
                  <p className="text-slate-400 text-xs">
                    Sector: {data.consolidatedData.fundamentals.sectorPe.value?.toFixed(1)}x
                  </p>
                )}
                <a
                  href={`https://www.screener.in/company/${ticker}/consolidated/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1 mt-2 transition"
                >
                  Verify on Screener
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {/* ROE */}
            {data.consolidatedData.fundamentals.roe && (
              <div className="bg-slate-900/50 p-3 rounded border border-slate-600">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-slate-400 text-xs">ROE</p>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${
                      data.consolidatedData.fundamentals.roe.confidence === "High"
                        ? "bg-green-600/80"
                        : "bg-yellow-600/80"
                    } text-white`}
                  >
                    {data.consolidatedData.fundamentals.roe.confidence}
                  </span>
                </div>
                <p className="text-green-400 font-bold text-2xl mb-1">
                  {data.consolidatedData.fundamentals.roe.value?.toFixed(1)}%
                </p>
                <p className="text-slate-500 text-xs">Return on Equity</p>
              </div>
            )}

            {/* Debt/Equity */}
            {data.consolidatedData.fundamentals.debtToEquity && (
              <div className="bg-slate-900/50 p-3 rounded border border-slate-600">
                <p className="text-slate-400 text-xs mb-2">Debt/Equity</p>
                <p className="text-white font-bold text-2xl mb-1">
                  {data.consolidatedData.fundamentals.debtToEquity.value?.toFixed(2)}
                </p>
                <p className="text-slate-500 text-xs">
                  {data.consolidatedData.fundamentals.debtToEquity.value < 0.5
                    ? "Low Leverage"
                    : data.consolidatedData.fundamentals.debtToEquity.value < 1
                    ? "Moderate"
                    : "High Leverage"}
                </p>
              </div>
            )}

            {/* Revenue Growth */}
            {data.consolidatedData.fundamentals.revenueGrowth && (
              <div className="bg-slate-900/50 p-3 rounded border border-slate-600">
                <p className="text-slate-400 text-xs mb-2">Revenue Growth</p>
                <p className="text-blue-400 font-bold text-2xl mb-1">
                  {data.consolidatedData.fundamentals.revenueGrowth.value > 0 ? "+" : ""}
                  {data.consolidatedData.fundamentals.revenueGrowth.value?.toFixed(1)}%
                </p>
                <p className="text-slate-500 text-xs">Year-over-Year</p>
              </div>
            )}
          </div>

          {/* Source Attribution */}
          <div className="mt-3 pt-3 border-t border-slate-600">
            <p className="text-xs text-slate-500">
              Data from: {data.consolidatedData.fundamentals.peRatio?.source || "Multiple sources"}
            </p>
          </div>
        </div>
      )}

      {/* Analyst Consensus - UNIFIED */}
      {data.consolidatedData?.analystRatings && data.consolidatedData.analystRatings.totalAnalysts > 0 && (
        <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-purple-300 font-bold flex items-center gap-2">
              <span>Analyst Consensus</span>
            </h3>
            <span className="text-xs bg-purple-600 px-2 py-1 rounded text-white font-semibold">
              {data.consolidatedData.analystRatings.totalAnalysts} Analysts
            </span>
          </div>

          <div className="space-y-4">
            {/* Rating */}
            <div className="bg-purple-900/30 p-3 rounded border border-purple-700/30">
              <p className="text-slate-400 text-xs mb-1">Average Rating</p>
              <p className="text-purple-300 font-bold text-2xl">
                {data.consolidatedData.analystRatings.rating}
              </p>
            </div>

            {/* Target Price */}
            {data.consolidatedData.analystRatings.targetPrice > 0 && (
              <div className="bg-purple-900/30 p-3 rounded border border-purple-700/30">
                <p className="text-slate-400 text-xs mb-1">Target Price (Median)</p>
                <p className="text-purple-300 font-bold text-2xl">
                  ₹{data.consolidatedData.analystRatings.targetPrice.toFixed(2)}
                </p>
                <p className="text-slate-500 text-xs mt-1">
                  {data.consolidatedData.analystRatings.confidence} Confidence
                </p>
              </div>
            )}

            {/* Buy/Hold/Sell Distribution */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-green-900/30 border border-green-700/50 p-3 rounded text-center">
                <div className="text-green-400 font-bold text-xl">
                  {data.consolidatedData.analystRatings.buy}
                </div>
                <div className="text-slate-400 text-xs mt-1">Buy</div>
              </div>
              <div className="bg-amber-900/30 border border-amber-700/50 p-3 rounded text-center">
                <div className="text-amber-400 font-bold text-xl">
                  {data.consolidatedData.analystRatings.hold}
                </div>
                <div className="text-slate-400 text-xs mt-1">Hold</div>
              </div>
              <div className="bg-red-900/30 border border-red-700/50 p-3 rounded text-center">
                <div className="text-red-400 font-bold text-xl">
                  {data.consolidatedData.analystRatings.sell}
                </div>
                <div className="text-slate-400 text-xs mt-1">Sell</div>
              </div>
            </div>

            {/* Sources */}
            <p className="text-xs text-slate-500 pt-2 border-t border-purple-700/30">
              Consolidated from: {data.consolidatedData.analystRatings.sources?.join(", ") || "Multiple sources"}
            </p>
          </div>
        </div>
      )}

      {/* Latest News - DEDUPLICATED WITH IMPACT SCORES */}
      {data.consolidatedData?.news && data.consolidatedData.news.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-bold">Market-Moving News</h3>
            <span className="text-xs bg-orange-600 px-2 py-1 rounded text-white font-semibold">
              {data.consolidatedData.news.length} Articles
            </span>
          </div>

          <div className="space-y-3">
            {data.consolidatedData.news.slice(0, 5).map((news: any, idx: number) => {
              const impactColor =
                news.impactScore >= 75
                  ? "from-red-900/40 to-red-800/30 border-red-700/60"
                  : news.impactScore >= 50
                  ? "from-orange-900/40 to-orange-800/30 border-orange-700/60"
                  : "from-yellow-900/40 to-yellow-800/30 border-yellow-700/60";

              const impactBadge =
                news.impactScore >= 75
                  ? "bg-red-600 text-white"
                  : news.impactScore >= 50
                  ? "bg-orange-600 text-white"
                  : "bg-gray-600 text-white";

              return (
                <div
                  key={idx}
                  className={`bg-gradient-to-br ${impactColor} border p-3 rounded-lg`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <p className="text-white font-semibold text-sm flex-1">
                      {news.headline}
                    </p>
                    <span className={`px-2 py-1 rounded text-xs font-bold flex-shrink-0 ${impactBadge}`}>
                      {news.impactScore}/100
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">{news.source}</span>
                    {news.link && (
                      <a
                        href={news.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 flex items-center gap-1 transition"
                      >
                        Read more
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-600">
            Deduplicated from multiple sources • Impact scores calculated by AI
          </p>
        </div>
      )}
    </div>
  );
}
