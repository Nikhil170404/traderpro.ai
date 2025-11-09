"use client";

import { TrendingUp, TrendingDown } from "lucide-react";

interface SentimentProps {
  score: number;
  bullish: number;
  bearish: number;
  neutral: number;
  trend: string;
}

export default function SentimentCard({
  score,
  bullish,
  bearish,
  neutral,
  trend,
}: SentimentProps) {
  const getColor = () => {
    if (score >= 65) return "text-green-400 bg-green-900/20";
    if (score >= 50) return "text-yellow-400 bg-yellow-900/20";
    return "text-red-400 bg-red-900/20";
  };

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold text-sm sm:text-base">
          Market Sentiment
        </h3>
        {trend === "Rising" ? (
          <TrendingUp className="w-5 h-5 text-green-400" />
        ) : (
          <TrendingDown className="w-5 h-5 text-red-400" />
        )}
      </div>

      <div
        className={`text-2xl sm:text-3xl font-bold mb-4 p-3 sm:p-4 rounded-lg ${getColor()}`}
      >
        {score}% Bullish
      </div>

      <div className="space-y-2 text-xs sm:text-sm">
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Bullish</span>
          <div className="flex items-center gap-2">
            <div className="w-24 sm:w-32 bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className="bg-green-500 h-full"
                style={{ width: `${bullish}%` }}
              ></div>
            </div>
            <span className="text-green-400 font-semibold w-8 sm:w-10 text-right">
              {bullish}%
            </span>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-400">Neutral</span>
          <div className="flex items-center gap-2">
            <div className="w-24 sm:w-32 bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className="bg-yellow-500 h-full"
                style={{ width: `${neutral}%` }}
              ></div>
            </div>
            <span className="text-yellow-400 font-semibold w-8 sm:w-10 text-right">
              {neutral}%
            </span>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-400">Bearish</span>
          <div className="flex items-center gap-2">
            <div className="w-24 sm:w-32 bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className="bg-red-500 h-full"
                style={{ width: `${bearish}%` }}
              ></div>
            </div>
            <span className="text-red-400 font-semibold w-8 sm:w-10 text-right">
              {bearish}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
