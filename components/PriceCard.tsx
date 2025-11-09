"use client";

import { TrendingUp, TrendingDown } from "lucide-react";

interface PriceCardProps {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
}

export default function PriceCard({
  ticker,
  price,
  change,
  changePercent,
  dayHigh,
  dayLow,
}: PriceCardProps) {
  const isPositive = changePercent >= 0;

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4 sm:p-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-slate-400 font-semibold text-sm">Live Price</h3>
        {isPositive ? (
          <TrendingUp className="w-5 h-5 text-green-400" />
        ) : (
          <TrendingDown className="w-5 h-5 text-red-400" />
        )}
      </div>

      <div className="mb-4">
        <div className="text-3xl sm:text-4xl font-bold text-white mb-1">
          ₹{price.toFixed(2)}
        </div>
        <div className={`text-sm sm:text-base font-semibold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {isPositive ? '+' : ''}{change.toFixed(2)} ({isPositive ? '+' : ''}{changePercent.toFixed(2)}%)
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
        <div className="bg-slate-700/50 p-2 sm:p-3 rounded border border-slate-600">
          <p className="text-slate-400 text-xs mb-1">Day High</p>
          <p className="text-white font-semibold">₹{dayHigh.toFixed(2)}</p>
        </div>
        <div className="bg-slate-700/50 p-2 sm:p-3 rounded border border-slate-600">
          <p className="text-slate-400 text-xs mb-1">Day Low</p>
          <p className="text-white font-semibold">₹{dayLow.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}
