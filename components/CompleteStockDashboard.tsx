"use client";

import { useEffect, useState } from "react";
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  Target,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

interface CompleteStockDashboardProps {
  ticker: string;
}

export default function CompleteStockDashboard({ ticker }: CompleteStockDashboardProps) {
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
      console.error("Error:", err);
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5 * 60 * 1000);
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

  const qualityBadge =
    data.dataQuality?.overallQuality === "High"
      ? "bg-green-900/30 border-green-700 text-green-300"
      : data.dataQuality?.overallQuality === "Medium"
      ? "bg-yellow-900/30 border-yellow-700 text-yellow-300"
      : "bg-red-900/30 border-red-700 text-red-300";

  const priceChangeClass =
    (data.stockData?.priceChangePercent || 0) >= 0
      ? "text-green-400"
      : "text-red-400";

  return (
    <div className="space-y-4">
      {/* Data Quality Header */}
      <div className={`border rounded-lg p-3 ${qualityBadge}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <p className="font-bold text-sm">
              {data.dataQuality?.overallQuality || "High"} Quality Data
            </p>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-1.5 hover:bg-slate-700/50 rounded transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <p className="text-xs mt-1 opacity-80">
          {data.dataQuality?.sourcesUsed?.length || 0} sources • Web search verified
        </p>

        {/* Freshness Check */}
        {data.dataQuality?.freshnessCheck && (
          <div className="mt-2 pt-2 border-t border-current/20">
            <div className="flex items-center justify-between text-xs">
              <span>
                Fresh articles: {data.dataQuality.freshnessCheck.freshArticles} / {data.dataQuality.freshnessCheck.totalArticlesRetrieved}
              </span>
              {data.dataQuality.freshnessCheck.staleArticlesRemoved > 0 && (
                <span className="opacity-80">
                  Removed {data.dataQuality.freshnessCheck.staleArticlesRemoved} stale
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Freshness Warnings */}
      {data.dataQuality?.conflictFlags && data.dataQuality.conflictFlags.length > 0 && (
        <div className="bg-orange-900/20 border border-orange-700/50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-orange-400" />
            <p className="font-bold text-sm text-orange-300">Data Quality Warnings</p>
          </div>
          <ul className="text-xs space-y-1 text-orange-200/80">
            {data.dataQuality.conflictFlags.map((flag: string, idx: number) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-0.5">•</span>
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Live Price - BIG */}
      <div className="bg-gradient-to-br from-blue-900/40 to-blue-800/30 border-2 border-blue-700/60 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2">
          <Activity className="w-4 h-4 text-blue-400" />
          <h3 className="text-white font-bold">Live Price</h3>
        </div>

        <p className="text-4xl font-bold text-white mb-1">
          ₹{data.stockData?.currentPrice?.toFixed(2) || "N/A"}
        </p>

        <div className={`flex items-center gap-2 mb-3 ${priceChangeClass}`}>
          {(data.stockData?.priceChangePercent || 0) >= 0 ? (
            <TrendingUp className="w-5 h-5" />
          ) : (
            <TrendingDown className="w-5 h-5" />
          )}
          <p className="text-xl font-bold">
            {(data.stockData?.priceChangePercent || 0) >= 0 ? "+" : ""}
            {data.stockData?.priceChangePercent?.toFixed(2) || "0.00"}%
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900/50 p-2 rounded text-sm">
            <p className="text-slate-400 text-xs">Day High</p>
            <p className="text-white font-semibold">
              ₹{data.stockData?.dayHigh?.toFixed(2) || "N/A"}
            </p>
          </div>
          <div className="bg-slate-900/50 p-2 rounded text-sm">
            <p className="text-slate-400 text-xs">Day Low</p>
            <p className="text-white font-semibold">
              ₹{data.stockData?.dayLow?.toFixed(2) || "N/A"}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-2">
          Source: {data.stockData?.source || "N/A"}
        </p>
      </div>

      {/* Market Sentiment - COMPLETE WITH BARS */}
      {data.sentiment && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white font-bold">Market Sentiment</h3>
            <span className="text-2xl font-bold text-white">
              {data.sentiment.overallScore}/100
            </span>
          </div>

          <div className="space-y-2 mb-3">
            {/* Bullish */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-green-400 font-semibold">Bullish</span>
                <span className="text-green-400">{data.sentiment.distribution.bullish}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div
                  className="bg-green-500 h-full rounded-full transition-all"
                  style={{ width: `${data.sentiment.distribution.bullish}%` }}
                ></div>
              </div>
            </div>

            {/* Neutral */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-yellow-400 font-semibold">Neutral</span>
                <span className="text-yellow-400">{data.sentiment.distribution.neutral}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-full rounded-full transition-all"
                  style={{ width: `${data.sentiment.distribution.neutral}%` }}
                ></div>
              </div>
            </div>

            {/* Bearish */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-red-400 font-semibold">Bearish</span>
                <span className="text-red-400">{data.sentiment.distribution.bearish}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div
                  className="bg-red-500 h-full rounded-full transition-all"
                  style={{ width: `${data.sentiment.distribution.bearish}%` }}
                ></div>
              </div>
            </div>
          </div>

          <p className="text-slate-400 text-xs">
            Trend: {data.sentiment.trend} | {data.sentiment.reasoning}
          </p>
        </div>
      )}

      {/* Fundamentals - COMPLETE */}
      {data.fundamentals && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-purple-400" />
            <h3 className="text-white font-bold">Fundamentals</h3>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            {/* P/E Ratio */}
            {data.fundamentals.peRatio && (
              <div className="bg-slate-900/50 p-3 rounded">
                <p className="text-slate-400 text-xs mb-1">P/E Ratio</p>
                <p className="text-white font-bold text-xl">
                  {data.fundamentals.peRatio.value?.toFixed(1)}x
                </p>
                <p className="text-slate-300 text-xs mt-1">
                  Sector: {data.fundamentals.peRatio.sectorAverage?.toFixed(1)}x
                </p>
                <p className="text-blue-400 text-xs mt-1">
                  {data.fundamentals.peRatio.comparison}
                </p>
              </div>
            )}

            {/* ROE */}
            {data.fundamentals.roe && (
              <div className="bg-slate-900/50 p-3 rounded">
                <p className="text-slate-400 text-xs mb-1">ROE</p>
                <p className="text-green-400 font-bold text-xl">
                  {data.fundamentals.roe.value?.toFixed(1)}%
                </p>
                <p className="text-slate-300 text-xs mt-1">
                  Industry: {data.fundamentals.roe.industryAverage?.toFixed(1)}%
                </p>
                <p className="text-green-400 text-xs mt-1 font-semibold">
                  {data.fundamentals.roe.rating}
                </p>
              </div>
            )}

            {/* Debt/Equity */}
            {data.fundamentals.debtToEquity && (
              <div className="bg-slate-900/50 p-3 rounded">
                <p className="text-slate-400 text-xs mb-1">Debt/Equity</p>
                <p className="text-white font-bold text-xl">
                  {data.fundamentals.debtToEquity.value?.toFixed(2)}
                </p>
                <p className="text-slate-300 text-xs mt-1">
                  Sector: {data.fundamentals.debtToEquity.sectorAverage?.toFixed(2)}
                </p>
                <p className="text-green-400 text-xs mt-1 font-semibold">
                  {data.fundamentals.debtToEquity.safety}
                </p>
              </div>
            )}

            {/* Revenue Growth */}
            {data.fundamentals.revenueGrowth && (
              <div className="bg-slate-900/50 p-3 rounded">
                <p className="text-slate-400 text-xs mb-1">Revenue Growth</p>
                <p className="text-blue-400 font-bold text-xl">
                  +{data.fundamentals.revenueGrowth.yoy?.toFixed(1)}%
                </p>
                <p className="text-slate-300 text-xs mt-1">
                  YoY | {data.fundamentals.revenueGrowth.trend}
                </p>
              </div>
            )}
          </div>

          {/* Valuation Verdict */}
          {data.fundamentals.valuation && (
            <div
              className={`p-3 rounded border ${
                data.fundamentals.valuation.verdict === "Overvalued"
                  ? "bg-red-900/20 border-red-700"
                  : data.fundamentals.valuation.verdict === "Undervalued"
                  ? "bg-green-900/20 border-green-700"
                  : "bg-yellow-900/20 border-yellow-700"
              }`}
            >
              <p
                className={`font-bold text-sm mb-1 ${
                  data.fundamentals.valuation.verdict === "Overvalued"
                    ? "text-red-300"
                    : data.fundamentals.valuation.verdict === "Undervalued"
                    ? "text-green-300"
                    : "text-yellow-300"
                }`}
              >
                Valuation: {data.fundamentals.valuation.verdict}
              </p>
              <p className="text-slate-300 text-xs">{data.fundamentals.valuation.reasoning}</p>
            </div>
          )}
        </div>
      )}

      {/* Analyst Consensus */}
      {data.analystConsensus && (
        <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-700/50 rounded-lg p-4">
          <h3 className="text-purple-300 font-bold mb-3">Analyst Consensus</h3>

          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <p className="text-slate-400 text-xs mb-1">Rating</p>
              <p className="text-purple-300 font-bold text-lg">
                {data.analystConsensus.rating.average}
              </p>
            </div>
            <div>
              <p className="text-slate-400 text-xs mb-1">Target Price</p>
              <p className="text-purple-300 font-bold text-lg">
                ₹{data.analystConsensus.targetPrice?.median?.toFixed(2) || "N/A"}
              </p>
              <p className="text-green-300 text-xs">
                +{data.analystConsensus.targetPrice?.impliedUpside?.toFixed(1) || "0"}% upside
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-green-900/30 p-2 rounded text-center">
              <div className="text-green-400 font-bold text-lg">
                {data.analystConsensus.rating.distribution.buy}
              </div>
              <div className="text-slate-400 text-xs">Buy</div>
            </div>
            <div className="bg-amber-900/30 p-2 rounded text-center">
              <div className="text-amber-400 font-bold text-lg">
                {data.analystConsensus.rating.distribution.hold}
              </div>
              <div className="text-slate-400 text-xs">Hold</div>
            </div>
            <div className="bg-red-900/30 p-2 rounded text-center">
              <div className="text-red-400 font-bold text-lg">
                {data.analystConsensus.rating.distribution.sell}
              </div>
              <div className="text-slate-400 text-xs">Sell</div>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-2">
            {data.analystConsensus.rating.distribution.totalAnalysts} analysts •{" "}
            {data.analystConsensus.rating.confidence} confidence
          </p>
        </div>
      )}

      {/* Market News */}
      {data.marketNews?.criticalNews && data.marketNews.criticalNews.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <h3 className="text-white font-bold mb-3">Market-Moving News</h3>

          <div className="space-y-3">
            {data.marketNews.criticalNews.slice(0, 3).map((news: any, idx: number) => {
              const impactBadge =
                news.impactScore >= 75
                  ? "bg-red-600"
                  : news.impactScore >= 50
                  ? "bg-orange-600"
                  : "bg-gray-600";

              return (
                <div
                  key={idx}
                  className={`p-3 rounded border ${
                    news.sentiment === "Bullish"
                      ? "bg-green-900/20 border-green-700"
                      : news.sentiment === "Bearish"
                      ? "bg-red-900/20 border-red-700"
                      : "bg-yellow-900/20 border-yellow-700"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <p className="text-white font-semibold text-sm flex-1">{news.headline}</p>
                    <span className={`px-2 py-1 rounded text-xs font-bold text-white ${impactBadge}`}>
                      {news.impactScore}/100
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mb-1">{news.impactReason}</p>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500">{news.source}</span>
                    {news.link && (
                      <a
                        href={news.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                      >
                        Read <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Risks & Opportunities */}
      {data.riskAnalysis && (
        <div className="grid grid-cols-2 gap-3">
          {/* Risks */}
          {data.riskAnalysis.keyRisks && data.riskAnalysis.keyRisks.length > 0 && (
            <div className="bg-red-900/20 border border-red-700 rounded-lg p-3">
              <h4 className="text-red-300 font-bold text-sm mb-2 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Key Risks
              </h4>
              <ul className="text-red-200 text-xs space-y-1">
                {data.riskAnalysis.keyRisks.slice(0, 2).map((risk: any, idx: number) => (
                  <li key={idx}>
                    • {risk.risk} ({risk.probability})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Opportunities */}
          {data.riskAnalysis.opportunities && data.riskAnalysis.opportunities.length > 0 && (
            <div className="bg-green-900/20 border border-green-700 rounded-lg p-3">
              <h4 className="text-green-300 font-bold text-sm mb-2 flex items-center gap-1">
                <Target className="w-3.5 h-3.5" />
                Opportunities
              </h4>
              <ul className="text-green-200 text-xs space-y-1">
                {data.riskAnalysis.opportunities.slice(0, 2).map((opp: any, idx: number) => (
                  <li key={idx}>
                    • {opp.opportunity}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Trading Framework */}
      {data.tradingFramework && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4">
          <h3 className="text-white font-bold mb-3">Trading Framework</h3>

          <div className="grid grid-cols-3 gap-2 text-xs">
            {["conservative", "moderate", "aggressive"].map((strategy) => {
              const fw = data.tradingFramework[strategy];
              if (!fw) return null;

              return (
                <div key={strategy} className="bg-slate-700/50 p-2 rounded">
                  <p className="text-slate-300 font-semibold mb-1 capitalize">{strategy}</p>
                  <div className="space-y-1 text-slate-400">
                    <p>Entry: ₹{fw.entry?.price || "N/A"}</p>
                    <p>Stop: ₹{fw.stopLoss || "N/A"}</p>
                    <p>Target: ₹{fw.target || "N/A"}</p>
                    <p className="text-green-400 font-semibold">R:R {fw.riskRewardRatio || "N/A"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 text-center">
        Last updated: {data.dataQuality?.lastVerified ? new Date(data.dataQuality.lastVerified).toLocaleTimeString() : "N/A"}
      </p>
    </div>
  );
}
