"use client";

import { useState, useEffect } from "react";
import { Loader2, RefreshCw, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2 } from "lucide-react";
import SentimentCard from "./SentimentCard";
import FundamentalsPanel from "./FundamentalsPanel";
import PriceCard from "./PriceCard";
import type { ComprehensiveStockData } from "@/lib/geminiWebSearch";

export default function RealTimeStockData({ ticker }: { ticker: string }) {
  const [data, setData] = useState<ComprehensiveStockData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchStockData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/stock-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch stock data");
      }

      const result = await response.json();

      if (result.success && result.stockData) {
        setData(result.stockData);
        setLastUpdated(new Date());
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      console.error("Real-time data fetch error:", err);
      setError(err instanceof Error ? err.message : "Failed to load stock data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockData();

    // Auto-refresh every 5 minutes
    const interval = setInterval(() => {
      fetchStockData();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [ticker]);

  const handleManualRefresh = () => {
    fetchStockData();
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-6 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Fetching real-time data via Gemini...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-br from-red-900/30 to-red-800/20 border border-red-700/50 rounded-lg p-6">
          <p className="text-red-400 font-semibold mb-2">Failed to load data</p>
          <p className="text-slate-400 text-sm mb-4">{error}</p>
          <button
            onClick={handleManualRefresh}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Validation Badge */}
      {data.validation && (
        <div
          className={`rounded-lg p-3 flex gap-2 border ${
            data.validation.dataQuality === "High"
              ? "bg-green-900/20 border-green-700/50"
              : data.validation.dataQuality === "Medium"
              ? "bg-yellow-900/20 border-yellow-700/50"
              : "bg-red-900/20 border-red-700/50"
          }`}
        >
          {data.validation.dataQuality === "High" ? (
            <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <p
              className={`text-sm font-semibold ${
                data.validation.dataQuality === "High"
                  ? "text-green-300"
                  : "text-yellow-300"
              }`}
            >
              {data.validation.dataQuality === "High"
                ? "✓ Data Verified from Web Search"
                : "⚠️ Data Validated & Corrected"}
            </p>
            {data.validation.corrections.length > 0 && (
              <p className="text-xs text-slate-400 mt-1">
                {data.validation.corrections.slice(0, 2).join(" • ")}
              </p>
            )}
            {data.validation.warnings.length > 0 && (
              <p className="text-xs text-slate-400 mt-1">
                {data.validation.warnings.slice(0, 1).join(" • ")}
              </p>
            )}
            <p className="text-xs text-slate-500 mt-1">
              Industry: {data.validation.industry} • Quality: {data.validation.dataQuality}
            </p>
          </div>
        </div>
      )}

      {/* Refresh Button */}
      <div className="flex justify-between items-center">
        <div className="text-xs text-slate-500">
          {lastUpdated && `Last updated: ${lastUpdated.toLocaleTimeString()}`}
        </div>
        <button
          onClick={handleManualRefresh}
          disabled={loading}
          className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Price Card */}
      <PriceCard
        ticker={ticker}
        price={data.stockData.currentPrice}
        change={data.stockData.change}
        changePercent={data.stockData.changePercent}
        dayHigh={data.stockData.dayHigh}
        dayLow={data.stockData.dayLow}
      />

      {/* Sentiment Card */}
      <SentimentCard
        score={data.sentiment.score}
        bullish={data.sentiment.bullish}
        bearish={data.sentiment.bearish}
        neutral={data.sentiment.neutral}
        trend={data.sentiment.trend}
      />

      {/* Fundamentals Panel */}
      <FundamentalsPanel
        pe={data.fundamentals.peRatio}
        sectorPe={data.fundamentals.sectorPe}
        roe={data.fundamentals.roe}
        debtToEquity={data.fundamentals.debtToEquity}
        currentRatio={data.fundamentals.currentRatio}
        revenueGrowth={data.fundamentals.revenueGrowth}
        valuation={data.fundamentals.valuation}
      />

      {/* Analyst Ratings */}
      <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-700/50 rounded-lg p-4 sm:p-6">
        <h3 className="text-purple-300 font-bold text-sm sm:text-base mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Analyst Ratings
        </h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs sm:text-sm">Average Rating</span>
            <span className="text-purple-300 font-semibold text-sm sm:text-base">
              {data.analystRatings.averageRating}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs sm:text-sm">Target Price</span>
            <span className="text-purple-300 font-semibold text-sm sm:text-base">
              ₹{data.analystRatings.targetPrice.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 text-xs sm:text-sm">Analysts Covering</span>
            <span className="text-purple-300 font-semibold text-sm sm:text-base">
              {data.analystRatings.analystCount}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-purple-700/30">
            <div className="text-center">
              <div className="text-green-400 font-bold text-base sm:text-lg">
                {data.analystRatings.buyRatings}
              </div>
              <div className="text-slate-500 text-xs">Buy</div>
            </div>
            <div className="text-center">
              <div className="text-amber-400 font-bold text-base sm:text-lg">
                {data.analystRatings.holdRatings}
              </div>
              <div className="text-slate-500 text-xs">Hold</div>
            </div>
            <div className="text-center">
              <div className="text-red-400 font-bold text-base sm:text-lg">
                {data.analystRatings.sellRatings}
              </div>
              <div className="text-slate-500 text-xs">Sell</div>
            </div>
          </div>
        </div>
      </div>

      {/* Latest News */}
      {data.sentiment.topNews && data.sentiment.topNews.length > 0 && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4 sm:p-6">
          <h3 className="text-slate-300 font-bold text-sm sm:text-base mb-3">
            Latest News
          </h3>
          <ul className="space-y-2">
            {data.sentiment.topNews.map((news, index) => (
              <li
                key={index}
                className="text-slate-400 text-xs sm:text-sm flex items-start gap-2"
              >
                <span className="text-blue-400 flex-shrink-0">•</span>
                <span>{news}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
