"use client";

interface FundamentalsProps {
  pe?: number;
  sectorPe?: number;
  roe?: number;
  debtToEquity?: number;
  currentRatio?: number;
  revenueGrowth?: number;
  valuation?: string;
}

export default function FundamentalsPanel({
  pe,
  sectorPe,
  roe,
  debtToEquity,
  currentRatio,
  revenueGrowth,
  valuation,
}: FundamentalsProps) {
  const getValuationColor = () => {
    switch (valuation) {
      case "Undervalued":
        return "text-green-400 bg-green-900/20";
      case "Overvalued":
        return "text-red-400 bg-red-900/20";
      default:
        return "text-yellow-400 bg-yellow-900/20";
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-4 sm:p-6 space-y-4">
      <h3 className="text-white font-semibold text-sm sm:text-base">
        Financial Health
      </h3>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
        <div className="bg-slate-700/50 p-2 sm:p-3 rounded border border-slate-600">
          <p className="text-slate-400 text-xs">P/E Ratio</p>
          <p className="text-white font-bold text-base sm:text-lg">
            {pe ? pe.toFixed(1) : "N/A"}x
          </p>
          {sectorPe && (
            <p className="text-slate-300 text-xs mt-1">
              Sector: {sectorPe.toFixed(1)}x
            </p>
          )}
        </div>

        <div className="bg-slate-700/50 p-2 sm:p-3 rounded border border-slate-600">
          <p className="text-slate-400 text-xs">ROE</p>
          <p className={`font-bold text-base sm:text-lg ${roe && roe > 15 ? "text-green-400" : "text-yellow-400"}`}>
            {roe ? roe.toFixed(1) : "N/A"}%
          </p>
          {roe && (
            <p className="text-slate-300 text-xs mt-1">{roe > 15 ? "✓ Good" : "⚠️ Avg"}</p>
          )}
        </div>

        <div className="bg-slate-700/50 p-2 sm:p-3 rounded border border-slate-600">
          <p className="text-slate-400 text-xs">Debt/Equity</p>
          <p className={`font-bold text-base sm:text-lg ${debtToEquity && debtToEquity < 1 ? "text-green-400" : "text-yellow-400"}`}>
            {debtToEquity ? debtToEquity.toFixed(2) : "N/A"}
          </p>
          {debtToEquity !== undefined && (
            <p className="text-slate-300 text-xs mt-1">{debtToEquity < 1 ? "✓ Safe" : "⚠️ Watch"}</p>
          )}
        </div>

        <div className="bg-slate-700/50 p-2 sm:p-3 rounded border border-slate-600">
          <p className="text-slate-400 text-xs">Revenue Growth</p>
          <p className={`font-bold text-base sm:text-lg ${revenueGrowth && revenueGrowth > 8 ? "text-green-400" : "text-yellow-400"}`}>
            {revenueGrowth ? `+${revenueGrowth.toFixed(1)}` : "N/A"}%
          </p>
          <p className="text-slate-300 text-xs mt-1">YoY</p>
        </div>
      </div>

      {valuation && (
        <div className={`p-3 sm:p-4 rounded border ${getValuationColor()} border-opacity-30`}>
          <p className="text-slate-400 text-xs mb-1">Valuation</p>
          <p className="font-bold text-sm sm:text-base">{valuation}</p>
        </div>
      )}

      {pe && sectorPe && (
        <div className="bg-blue-900/30 border border-blue-700 rounded p-3 text-blue-200 text-xs">
          <p className="font-semibold mb-1">💡 Quick Check</p>
          <p>
            {pe < sectorPe
              ? "P/E below sector average - potentially good value"
              : pe > sectorPe
              ? "P/E above sector average - premium pricing"
              : "P/E in line with sector average"}
          </p>
        </div>
      )}
    </div>
  );
}
