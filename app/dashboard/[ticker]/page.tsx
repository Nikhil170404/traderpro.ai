"use client";

import { useParams } from "next/navigation";
import ChatInterface from "@/components/ChatInterface";
import CompleteStockDashboard from "@/components/CompleteStockDashboard";

export default function StockPage() {
  const { ticker } = useParams() as { ticker: string };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
            {ticker}
          </h1>
          <p className="text-slate-400 text-sm sm:text-base">
            Complete Professional Analysis • All Metrics • Web Search Verified
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left: Chat (takes 2 columns on large screens) */}
          <div className="lg:col-span-2 flex flex-col" style={{ minHeight: '600px', maxHeight: '700px' }}>
            <ChatInterface ticker={ticker} sentiment={null} fundamentals={null} />
          </div>

          {/* Right: Sidebar - Complete professional dashboard */}
          <div>
            <CompleteStockDashboard ticker={ticker} />
          </div>
        </div>

        {/* Education Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mt-6 sm:mt-8">
          <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 border border-blue-700/50 rounded-lg p-4 sm:p-6">
            <h3 className="text-blue-300 font-bold text-sm sm:text-base mb-2">
              📚 Before You Trade
            </h3>
            <ul className="text-blue-200 text-xs sm:text-sm space-y-2">
              <li>✓ Understand the catalyst (why is it moving?)</li>
              <li>✓ Check fundamentals vs peers</li>
              <li>✓ Define risk:reward ratio (1:2+)</li>
              <li>✓ Set stop loss before entering</li>
            </ul>
          </div>

          <div className="bg-gradient-to-br from-amber-900/30 to-amber-800/20 border border-amber-700/50 rounded-lg p-4 sm:p-6">
            <h3 className="text-amber-300 font-bold text-sm sm:text-base mb-2">
              ⚠️ Risk Management
            </h3>
            <ul className="text-amber-200 text-xs sm:text-sm space-y-2">
              <li>⚡ Risk max 2% per trade</li>
              <li>⚡ Never revenge trade after loss</li>
              <li>⚡ Stick to your trading plan</li>
              <li>⚡ Take breaks when emotional</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
