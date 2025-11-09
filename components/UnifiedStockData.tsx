"use client";

import { useEffect, useState } from "react";
import { RefreshCw, AlertTriangle, CheckCircle, ExternalLink, TrendingUp, TrendingDown } from "lucide-react";

interface UnifiedDataProps {
  ticker: string;
}

export default function UnifiedStockData({ ticker }: UnifiedDataProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/stock-data-unified", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker,
          query: `Get complete unified and consolidated stock data for ${ticker}`,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch unified data");
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error("Error fetching unified data:", err);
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
        <div className="flex items-center gap-2 text-red-400 mb-2">
          <AlertTriangle className="w-5 h-5" />
          <p className="font-semibold">Failed to load unified data</p>
        </div>
        <p className="text-slate-400 text-sm">{error}</p>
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

  const qualityBadgeClass =
    data.dataQuality === "High"
      ? "bg-green-900/30 border-green-700"
      : data.dataQuality === "Medium"
      ? "bg-yellow-900/30 border-yellow-700"
      : "bg-red-900/30 border-red-700";

  const qualityTextClass =
    data.dataQuality === "High"
      ? "text-green-300"
      : data.dataQuality === "Medium"
      ? "text-yellow-300"
      : "text-red-300";

  const priceChangeClass =
    (data.consolidatedData?.price?.changePercent || 0) >= 0
      ? "text-green-400"
      : "text-red-400";

  return (
    <div className="space-y-4">
      {/* Data Quality Header */}
      <div className={`border rounded-lg p-4 ${qualityBadgeClass}`}>
        <div className="flex items-start gap-2 mb-2">
          {data.dataQuality === "High" ? (
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${qualityTextClass}`} />
          )}
          <div className="flex-1">
            <p className={`font-bold ${qualityTextClass}`}>
              Data Quality: {data.dataQuality}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {data.dataQuality === "High"
                ? "✅ Verified from multiple sources with high confidence"
                : data.dataQuality === "Medium"
                ? "⚠️ Consolidated from multiple sources, minor variations detected"
                : "❌ Conflicting data detected across sources"}
            </p>
          </div>
        </div>

        {data.sourcesUsed && data.sourcesUsed.length > 0 && (
          <p className="text-xs text-slate-500 mt-2">
            Sources: {data.sourcesUsed.join(", ")}
          </p>
        )}

        {data.conflicts && data.conflicts.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-600/50">
            <p className="text-xs font-semibold text-slate-300 mb-1">
              Conflicts Detected:
            </p>
            <div className="space-y-1">
              {data.conflicts.slice(0, 3).map((conflict: string, idx: number) => (
                <p key={idx} className="text-xs text-slate-400">
                  • {conflict}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Refresh Button */}
      <div className="flex justify-between items-center">
        <p className="text-xs text-slate-500">
          {data.timestamp && `Updated: ${new Date(data.timestamp).toLocaleTimeString()}`}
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

      {/* Price Card - UNIFIED */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="text-white font-bold mb-1">Live Price</h3>
            <p className="text-xs text-slate-400">
              {data.consolidatedData?.price?.source || "Multiple sources"}
            </p>
          </div>
          <span
            className={`text-xs px-2 py-1 rounded ${
              data.consolidatedData?.price?.confidence === "High"
                ? "bg-green-600"
                : data.consolidatedData?.price?.confidence === "Medium"
                ? "bg-yellow-600"
                : "bg-red-600"
            } text-white`}
          >
            {data.consolidatedData?.price?.confidence || "N/A"}
          </span>
        </div>

        <p className="text-3xl font-bold text-white mb-1">
          ₹{data.consolidatedData?.price?.current?.toFixed(2) || "N/A"}
        </p>
        <div className="flex items-center gap-2 mb-3">
          {(data.consolidatedData?.price?.changePercent || 0) >= 0 ? (
            <TrendingUp className="w-4 h-4 text-green-400" />
          ) : (
            <TrendingDown className="w-4 h-4 text-red-400" />
          )}
          <p className={`text-lg font-semibold ${priceChangeClass}`}>
            {data.consolidatedData?.price?.changePercent?.toFixed(2) || "0.00"}% (
            {data.consolidatedData?.price?.change >= 0 ? "+" : ""}
            {data.consolidatedData?.price?.change?.toFixed(2) || "0.00"})
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700/50 p-2 rounded border border-slate-600">
            <p className="text-slate-400 text-xs">Day High</p>
            <p className="text-white font-semibold">
              ₹{data.consolidatedData?.price?.dayHigh?.toFixed(2) || "N/A"}
            </p>
          </div>
          <div className="bg-slate-700/50 p-2 rounded border border-slate-600">
            <p className="text-slate-400 text-xs">Day Low</p>
            <p className="text-white font-semibold">
              ₹{data.consolidatedData?.price?.dayLow?.toFixed(2) || "N/A"}
            </p>
          </div>
        </div>
      </div>

      {/* Fundamentals - CONSOLIDATED */}
      {data.consolidatedData?.fundamentals && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <h3 className="text-white font-bold mb-3 flex items-center justify-between">
            <span>Fundamentals (Consolidated)</span>
            <span className="text-xs bg-blue-600 px-2 py-1 rounded">
              Single Source of Truth
            </span>
          </h3>

          <div className="space-y-3">
            {/* P/E Ratio */}
            {data.consolidatedData.fundamentals.peRatio && (
              <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="text-slate-400 text-xs">P/E Ratio</p>
                    <p className="text-white font-bold text-xl">
                      {data.consolidatedData.fundamentals.peRatio.value?.toFixed(2)}x
                    </p>
                    {data.consolidatedData.fundamentals.sectorPe && (
                      <p className="text-slate-300 text-xs mt-1">
                        Sector Avg: {data.consolidatedData.fundamentals.sectorPe.value?.toFixed(1)}x
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded ${
                      data.consolidatedData.fundamentals.peRatio.confidence === "High"
                        ? "bg-green-600"
                        : "bg-yellow-600"
                    } text-white`}
                  >
                    {data.consolidatedData.fundamentals.peRatio.confidence}
                  </span>
                </div>
                <p className="text-slate-500 text-xs mt-2">
                  Source: {data.consolidatedData.fundamentals.peRatio.source}
                </p>
              </div>
            )}

            {/* ROE */}
            {data.consolidatedData.fundamentals.roe && (
              <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
                <p className="text-slate-400 text-xs">ROE (Return on Equity)</p>
                <p className="text-green-400 font-bold text-xl">
                  {data.consolidatedData.fundamentals.roe.value?.toFixed(1)}%
                </p>
                <p className="text-slate-500 text-xs mt-1">
                  ✓ {data.consolidatedData.fundamentals.roe.confidence} confidence
                </p>
              </div>
            )}

            {/* Debt/Equity */}
            {data.consolidatedData.fundamentals.debtToEquity && (
              <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
                <p className="text-slate-400 text-xs">Debt-to-Equity Ratio</p>
                <p className="text-white font-bold text-xl">
                  {data.consolidatedData.fundamentals.debtToEquity.value?.toFixed(2)}
                </p>
              </div>
            )}

            {/* Revenue Growth */}
            {data.consolidatedData.fundamentals.revenueGrowth && (
              <div className="bg-slate-700/50 p-3 rounded border border-slate-600">
                <p className="text-slate-400 text-xs">Revenue Growth (YoY)</p>
                <p className="text-blue-400 font-bold text-xl">
                  +{data.consolidatedData.fundamentals.revenueGrowth.value?.toFixed(1)}%
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Analyst Consensus - UNIFIED */}
      {data.consolidatedData?.analystRatings && data.consolidatedData.analystRatings.totalAnalysts > 0 && (
        <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-700/50 rounded-lg p-4">
          <h3 className="text-purple-300 font-bold mb-3 flex items-center justify-between">
            <span>Analyst Consensus</span>
            <span className="text-xs bg-purple-600 px-2 py-1 rounded">
              {data.consolidatedData.analystRatings.confidence} Confidence
            </span>
          </h3>

          <div className="space-y-3">
            <div>
              <p className="text-slate-400 text-xs">Average Rating</p>
              <p className="text-purple-300 font-bold text-lg">
                {data.consolidatedData.analystRatings.rating}
              </p>
            </div>

            {data.consolidatedData.analystRatings.targetPrice > 0 && (
              <div>
                <p className="text-slate-400 text-xs">Target Price (Median)</p>
                <p className="text-purple-300 font-bold text-xl">
                  ₹{data.consolidatedData.analystRatings.targetPrice.toFixed(2)}
                </p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-purple-700/30">
              <div className="text-center">
                <div className="text-green-400 font-bold text-lg">
                  {data.consolidatedData.analystRatings.buy}
                </div>
                <div className="text-slate-500 text-xs">Buy</div>
              </div>
              <div className="text-center">
                <div className="text-amber-400 font-bold text-lg">
                  {data.consolidatedData.analystRatings.hold}
                </div>
                <div className="text-slate-500 text-xs">Hold</div>
              </div>
              <div className="text-center">
                <div className="text-red-400 font-bold text-lg">
                  {data.consolidatedData.analystRatings.sell}
                </div>
                <div className="text-slate-500 text-xs">Sell</div>
              </div>
            </div>

            <p className="text-xs text-slate-500 pt-2 border-t border-purple-700/30">
              Consolidated from {data.consolidatedData.analystRatings.sources?.length || 0} sources •{" "}
              {data.consolidatedData.analystRatings.totalAnalysts} analysts
            </p>
          </div>
        </div>
      )}

      {/* Latest News - DEDUPLICATED */}
      {data.consolidatedData?.news && data.consolidatedData.news.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <h3 className="text-white font-bold mb-3 flex items-center justify-between">
            <span>Latest News</span>
            <span className="text-xs bg-orange-600 px-2 py-1 rounded">
              {data.consolidatedData.news.length} unique articles
            </span>
          </h3>

          <div className="space-y-3">
            {data.consolidatedData.news.slice(0, 3).map((news: any, idx: number) => {
              const impactColor =
                news.impactScore > 75
                  ? "bg-red-900/30 border-red-700/50"
                  : news.impactScore > 50
                  ? "bg-orange-900/30 border-orange-700/50"
                  : "bg-yellow-900/30 border-yellow-700/50";

              return (
                <div key={idx} className={`p-3 rounded border ${impactColor}`}>
                  <p className="text-white font-semibold text-sm mb-2">
                    {news.headline}
                  </p>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">{news.source}</span>
                    <span
                      className={`px-2 py-1 rounded font-bold ${
                        news.impactScore > 75
                          ? "bg-red-600 text-white"
                          : news.impactScore > 50
                          ? "bg-orange-600 text-white"
                          : "bg-gray-600 text-white"
                      }`}
                    >
                      {news.impactScore}/100
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
