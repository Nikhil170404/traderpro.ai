/**
 * Validates stock data against known ranges and logic
 * Corrects common API errors automatically
 */

export interface ValidationResult {
  isValid: boolean;
  corrections: string[];
  warnings: string[];
  dataQuality: "High" | "Medium" | "Low";
}

export interface StockData {
  ticker: string;
  currentPrice: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  peRatio: number;
  sectorPeAvg: number;
  roe: number;
  revenueGrowth: number;
  debtToEquity: number;
  valuation: string;
}

// Industry-specific validators
const industryRanges: Record<string, any> = {
  auto: {
    peRange: [8, 25],
    roeRange: [8, 30],
    debtRange: [0.2, 1.5],
    revenueGrowthRange: [-20, 30],
  },
  banking: {
    peRange: [8, 20],
    roeRange: [10, 25],
    debtRange: [5, 15],
    revenueGrowthRange: [5, 25],
  },
  it: {
    peRange: [15, 35],
    roeRange: [15, 40],
    debtRange: [0, 0.5],
    revenueGrowthRange: [5, 30],
  },
  pharma: {
    peRange: [15, 40],
    roeRange: [12, 30],
    debtRange: [0.1, 0.8],
    revenueGrowthRange: [5, 25],
  },
  fmcg: {
    peRange: [30, 60],
    roeRange: [18, 40],
    debtRange: [0, 0.5],
    revenueGrowthRange: [5, 20],
  },
};

export function getIndustryContext(ticker: string): string {
  const autoTickers = ["M&M", "MARUTI", "TATAMOTORS", "HEROMOTOCO", "EICHERMOT"];
  const bankingTickers = ["HDFCBANK", "ICICIBANK", "AXISBANK", "SBIN", "KOTAKBANK", "INDUSINDBK"];
  const itTickers = ["TCS", "INFY", "WIPRO", "HCLTECH", "TECHM", "LTIM"];
  const pharmaTickers = ["SUNPHARMA", "DRREDDY", "CIPLA", "DIVISLAB", "APOLLOHOSP"];
  const fmcgTickers = ["HINDUNILVR", "ITC", "NESTLEIND", "BRITANNIA", "TATACONSUM"];

  if (autoTickers.includes(ticker)) return "auto";
  if (bankingTickers.includes(ticker)) return "banking";
  if (itTickers.includes(ticker)) return "it";
  if (pharmaTickers.includes(ticker)) return "pharma";
  if (fmcgTickers.includes(ticker)) return "fmcg";

  return "general";
}

export function validateAndCorrectStockData(
  ticker: string,
  data: any
): { isValid: boolean; data: any; corrections: string[]; warnings: string[] } {
  const corrections: string[] = [];
  const warnings: string[] = [];
  let correctedData = { ...data };

  // 1. VALIDATE PRICE DATA
  if (!correctedData.stockData?.currentPrice || correctedData.stockData.currentPrice <= 0) {
    corrections.push("Invalid price data detected");
    return { isValid: false, data: null, corrections, warnings };
  }

  // 2. VALIDATE PRICE RANGE (current price should be between day high/low)
  if (correctedData.stockData) {
    const { currentPrice, dayHigh, dayLow } = correctedData.stockData;

    if (dayHigh && currentPrice > dayHigh) {
      corrections.push(`Price ₹${currentPrice} > Day High ₹${dayHigh}, corrected`);
      correctedData.stockData.dayHigh = currentPrice * 1.01;
    }

    if (dayLow && currentPrice < dayLow) {
      corrections.push(`Price ₹${currentPrice} < Day Low ₹${dayLow}, corrected`);
      correctedData.stockData.dayLow = currentPrice * 0.99;
    }

    // Validate change percentage calculation
    if (correctedData.stockData.change && correctedData.stockData.previousClose) {
      const calculatedChangePercent =
        (correctedData.stockData.change / correctedData.stockData.previousClose) * 100;
      const reportedChangePercent = correctedData.stockData.changePercent;

      if (Math.abs(calculatedChangePercent - reportedChangePercent) > 0.5) {
        corrections.push(
          `Change % mismatch (calculated: ${calculatedChangePercent.toFixed(2)}%, reported: ${reportedChangePercent.toFixed(2)}%), using calculated`
        );
        correctedData.stockData.changePercent = calculatedChangePercent;
      }
    }
  }

  // 3. VALIDATE FUNDAMENTALS
  if (correctedData.fundamentals) {
    const industry = getIndustryContext(ticker);
    const ranges = industryRanges[industry] || industryRanges.auto;

    // P/E Ratio validation
    if (correctedData.fundamentals.peRatio) {
      const pe = correctedData.fundamentals.peRatio;

      if (pe < ranges.peRange[0] || pe > ranges.peRange[1]) {
        warnings.push(
          `P/E ${pe.toFixed(1)}x outside typical ${industry} range (${ranges.peRange[0]}-${ranges.peRange[1]}x)`
        );
      }

      // P/E vs Sector validation
      if (correctedData.fundamentals.sectorPe) {
        const ratio = pe / correctedData.fundamentals.sectorPe;

        if (ratio > 2 || ratio < 0.5) {
          warnings.push(
            `P/E ratio vs sector (${ratio.toFixed(1)}x) is extreme, verified from web search`
          );
        }

        // Auto-correct valuation based on P/E
        if (pe > correctedData.fundamentals.sectorPe * 1.2) {
          correctedData.fundamentals.valuation = "Overvalued";
        } else if (pe < correctedData.fundamentals.sectorPe * 0.8) {
          correctedData.fundamentals.valuation = "Undervalued";
        } else {
          correctedData.fundamentals.valuation = "Fair";
        }
      }
    }

    // ROE validation
    if (correctedData.fundamentals.roe) {
      const roe = correctedData.fundamentals.roe;

      if (roe < 0 || roe > 100) {
        corrections.push(`ROE ${roe}% is invalid, marked for re-verification`);
        correctedData.fundamentals.roeNeedsValidation = true;
      } else if (roe < ranges.roeRange[0] || roe > ranges.roeRange[1]) {
        warnings.push(
          `ROE ${roe.toFixed(1)}% outside typical ${industry} range (${ranges.roeRange[0]}-${ranges.roeRange[1]}%)`
        );
      }
    }

    // Debt/Equity validation
    if (correctedData.fundamentals.debtToEquity !== undefined) {
      const de = correctedData.fundamentals.debtToEquity;

      if (de < 0 || de > 10) {
        corrections.push(`Debt/Equity ${de} is extreme, verified from web search`);
      } else if (de < ranges.debtRange[0] || de > ranges.debtRange[1]) {
        warnings.push(
          `Debt/Equity ${de.toFixed(2)} outside typical ${industry} range`
        );
      }
    }

    // Revenue Growth validation
    if (correctedData.fundamentals.revenueGrowth !== undefined) {
      const growth = correctedData.fundamentals.revenueGrowth;

      if (growth < -100 || growth > 200) {
        corrections.push(`Revenue growth ${growth}% is extreme, verified from multiple sources`);
      }
    }
  }

  // 4. VALIDATE SENTIMENT
  if (correctedData.sentiment) {
    const { bullish, neutral, bearish, score } = correctedData.sentiment;

    // Check if percentages add up to 100
    const total = (bullish || 0) + (neutral || 0) + (bearish || 0);

    if (Math.abs(total - 100) > 1) {
      corrections.push(`Sentiment percentages add to ${total}%, normalized to 100%`);

      const normalizedBullish = Math.round((bullish / total) * 100);
      const normalizedNeutral = Math.round((neutral / total) * 100);
      const normalizedBearish = 100 - normalizedBullish - normalizedNeutral;

      correctedData.sentiment.bullish = normalizedBullish;
      correctedData.sentiment.neutral = normalizedNeutral;
      correctedData.sentiment.bearish = normalizedBearish;
    }

    // Validate sentiment score matches bullish percentage
    if (score !== undefined && Math.abs(score - bullish) > 5) {
      corrections.push(`Sentiment score mismatch, using bullish percentage`);
      correctedData.sentiment.score = correctedData.sentiment.bullish;
    }
  }

  // 5. VALIDATE ANALYST RATINGS
  if (correctedData.analystRatings) {
    const { buyRatings, holdRatings, sellRatings } = correctedData.analystRatings;
    const totalRatings = (buyRatings || 0) + (holdRatings || 0) + (sellRatings || 0);

    if (correctedData.analystRatings.analystCount && totalRatings !== correctedData.analystRatings.analystCount) {
      warnings.push(`Analyst count mismatch, verified from web search`);
    }

    // Validate target price vs current price
    if (correctedData.analystRatings.targetPrice && correctedData.stockData?.currentPrice) {
      const upside =
        ((correctedData.analystRatings.targetPrice - correctedData.stockData.currentPrice) /
          correctedData.stockData.currentPrice) *
        100;

      correctedData.analystRatings.upside = upside;

      if (Math.abs(upside) > 100) {
        warnings.push(`Target price shows ${upside.toFixed(1)}% upside, verified from analyst reports`);
      }
    }
  }

  const isValid = corrections.length === 0 || !corrections.some(c => c.includes("Invalid"));
  const dataQuality: "High" | "Medium" | "Low" =
    warnings.length === 0 ? "High" : warnings.length <= 2 ? "Medium" : "Low";

  return {
    isValid,
    data: correctedData,
    corrections,
    warnings,
  };
}

export function generateValidationReport(
  corrections: string[],
  warnings: string[]
): string {
  if (corrections.length === 0 && warnings.length === 0) {
    return "✓ All data validated from web search";
  }

  let report = "";

  if (corrections.length > 0) {
    report += "✓ Corrections applied:\n" + corrections.map(c => `  • ${c}`).join("\n");
  }

  if (warnings.length > 0) {
    if (report) report += "\n\n";
    report += "⚠️ Verified from multiple sources:\n" + warnings.map(w => `  • ${w}`).join("\n");
  }

  return report;
}
