/**
 * Data Consolidation Engine
 * Takes multiple data sources and consolidates into single source of truth
 * Resolves conflicts using confidence scoring and consensus
 */

export interface DataSource {
  name: string;
  values: Record<string, any>;
  confidence: number; // 0-100
  timestamp: Date;
}

export interface ConsolidatedDataPoint {
  value: any;
  source: string;
  confidence: "High" | "Medium" | "Low";
  sourceUrl: string;
  timestamp: Date;
  alternativeSources?: Array<{
    source: string;
    value: any;
    difference: string;
  }>;
}

export interface ConsolidationResult {
  consolidated: Record<string, ConsolidatedDataPoint>;
  quality: "High" | "Medium" | "Low";
  conflictFlags: string[];
}

/**
 * Consolidate stock data from multiple sources
 */
export function consolidateStockData(
  sources: DataSource[]
): ConsolidationResult {
  const consolidated: Record<string, ConsolidatedDataPoint> = {};
  const conflictFlags: string[] = [];

  // Define all metrics to consolidate
  const metrics = [
    "peRatio",
    "sectorPe",
    "roe",
    "debtToEquity",
    "revenueGrowth",
    "currentPrice",
    "change",
    "changePercent",
    "dayHigh",
    "dayLow",
    "marketCap",
    "sentimentScore",
    "volume",
    "week52High",
    "week52Low",
  ];

  for (const metric of metrics) {
    // Collect all values for this metric from sources
    const values = sources
      .filter((s) => s.values[metric] !== undefined && s.values[metric] !== null)
      .map((s) => ({
        source: s.name,
        value: s.values[metric],
        confidence: s.confidence,
        timestamp: s.timestamp,
      }))
      .sort((a, b) => b.confidence - a.confidence); // Sort by confidence

    if (values.length === 0) continue;

    // Use highest confidence source as primary
    const primary = values[0];

    // Check for conflicts between sources
    if (values.length > 1) {
      const variance = calculateVariance(values.map((v) => v.value));
      const acceptableVariance = getAcceptableVariance(metric);
      const hasConflict = variance > acceptableVariance;

      if (hasConflict) {
        conflictFlags.push(
          `${metric}: ${formatValue(primary.value)} (${primary.source}) vs others (variance: ${variance.toFixed(2)}%)`
        );
      }

      // Determine confidence level based on variance
      const confidenceLevel =
        variance < acceptableVariance * 0.5
          ? "High"
          : variance < acceptableVariance
          ? "Medium"
          : "Low";

      consolidated[metric] = {
        value: primary.value,
        source: primary.source,
        confidence: confidenceLevel,
        sourceUrl: getSourceUrl(primary.source),
        timestamp: primary.timestamp,
        alternativeSources:
          values.length > 1
            ? values.slice(1, 3).map((v) => ({
                source: v.source,
                value: v.value,
                difference: calculateDifference(primary.value, v.value),
              }))
            : undefined,
      };
    } else {
      // Single source - mark as high confidence if it's a trusted source
      consolidated[metric] = {
        value: primary.value,
        source: primary.source,
        confidence: primary.confidence > 80 ? "High" : "Medium",
        sourceUrl: getSourceUrl(primary.source),
        timestamp: primary.timestamp,
      };
    }
  }

  // Determine overall data quality
  const overallQuality =
    conflictFlags.length === 0
      ? "High"
      : conflictFlags.length <= 2
      ? "Medium"
      : "Low";

  return {
    consolidated,
    quality: overallQuality,
    conflictFlags,
  };
}

/**
 * Consolidate news from multiple sources (remove duplicates)
 */
export function consolidateNews(
  newsArticles: Array<{
    headline: string;
    link?: string;
    source: string;
    impactScore: number;
    sentiment?: string;
    date?: string;
  }>
): Array<{
  headline: string;
  link?: string;
  source: string;
  impactScore: number;
  sentiment?: string;
  date?: string;
}> {
  const consolidated: typeof newsArticles = [];
  const seenHeadlines = new Map<string, typeof newsArticles[0]>();

  for (const article of newsArticles) {
    const normalizedHeadline = normalizeHeadline(article.headline);

    if (!seenHeadlines.has(normalizedHeadline)) {
      seenHeadlines.set(normalizedHeadline, article);
      consolidated.push(article);
    } else {
      // Keep higher impact score version
      const existing = seenHeadlines.get(normalizedHeadline)!;
      if (article.impactScore > existing.impactScore) {
        const idx = consolidated.indexOf(existing);
        if (idx !== -1) {
          consolidated[idx] = article;
          seenHeadlines.set(normalizedHeadline, article);
        }
      }
    }
  }

  // Sort by impact score
  return consolidated.sort((a, b) => b.impactScore - a.impactScore);
}

/**
 * Consolidate analyst ratings from multiple sources
 */
export function consolidateAnalystRatings(
  ratingsSources: Array<{
    source: string;
    buy: number;
    hold: number;
    sell: number;
    targetPrice: number;
    confidence?: number;
  }>
): {
  rating: string;
  buy: number;
  hold: number;
  sell: number;
  totalAnalysts: number;
  targetPrice: number;
  confidence: "High" | "Medium" | "Low";
  sources: string[];
} {
  if (ratingsSources.length === 0) {
    return {
      rating: "N/A",
      buy: 0,
      hold: 0,
      sell: 0,
      totalAnalysts: 0,
      targetPrice: 0,
      confidence: "Low",
      sources: [],
    };
  }

  let totalBuy = 0;
  let totalHold = 0;
  let totalSell = 0;
  let totalAnalysts = 0;
  const targetPrices: number[] = [];
  const sources: string[] = [];

  for (const source of ratingsSources) {
    totalBuy += source.buy || 0;
    totalHold += source.hold || 0;
    totalSell += source.sell || 0;
    totalAnalysts += (source.buy || 0) + (source.hold || 0) + (source.sell || 0);
    if (source.targetPrice > 0) {
      targetPrices.push(source.targetPrice);
    }
    sources.push(source.source);
  }

  // Calculate consensus target (median)
  const avgTargetPrice =
    targetPrices.length > 0
      ? targetPrices.sort((a, b) => a - b)[Math.floor(targetPrices.length / 2)]
      : 0;

  // Determine rating based on buy/hold/sell distribution
  let rating = "Hold";
  if (totalAnalysts > 0) {
    const buyPercent = totalBuy / totalAnalysts;
    const sellPercent = totalSell / totalAnalysts;

    if (buyPercent > 0.65) rating = "Strong Buy";
    else if (buyPercent > 0.45) rating = "Buy";
    else if (sellPercent > 0.4) rating = "Sell";
    else if (sellPercent > 0.25) rating = "Underperform";
  }

  // Determine confidence based on number of sources
  const confidence: "High" | "Medium" | "Low" =
    ratingsSources.length >= 3 ? "High" : ratingsSources.length === 2 ? "Medium" : "Low";

  return {
    rating,
    buy: totalBuy,
    hold: totalHold,
    sell: totalSell,
    totalAnalysts,
    targetPrice: avgTargetPrice,
    confidence,
    sources,
  };
}

/**
 * Helper: Calculate acceptable variance by metric type
 */
function getAcceptableVariance(metric: string): number {
  const variances: Record<string, number> = {
    peRatio: 5, // ±5% acceptable for P/E
    sectorPe: 5,
    roe: 3, // ±3% for ROE
    debtToEquity: 10, // ±10% for D/E (more variable)
    revenueGrowth: 5, // ±5% for growth
    currentPrice: 2, // ±2% for live price
    change: 5,
    changePercent: 1, // ±1% for daily change
    dayHigh: 2,
    dayLow: 2,
    marketCap: 3,
    sentimentScore: 10, // ±10% for sentiment (subjective)
    volume: 15, // ±15% for volume (highly variable)
    week52High: 2,
    week52Low: 2,
  };

  return variances[metric] || 5;
}

/**
 * Helper: Calculate variance between values
 */
function calculateVariance(values: any[]): number {
  if (values.length < 2) return 0;

  // Convert to numbers
  const numValues = values
    .map((v) => {
      if (typeof v === "number") return v;
      if (typeof v === "string") return parseFloat(v);
      return NaN;
    })
    .filter((v) => !isNaN(v));

  if (numValues.length < 2) return 0;

  const max = Math.max(...numValues);
  const min = Math.min(...numValues);
  const avg = numValues.reduce((a, b) => a + b) / numValues.length;

  if (avg === 0) return 0;

  return ((max - min) / avg) * 100;
}

/**
 * Helper: Calculate percentage difference between two values
 */
function calculateDifference(val1: any, val2: any): string {
  const num1 = typeof val1 === "number" ? val1 : parseFloat(val1);
  const num2 = typeof val2 === "number" ? val2 : parseFloat(val2);

  if (isNaN(num1) || isNaN(num2) || num1 === 0) return "N/A";

  const diff = ((num2 - num1) / num1) * 100;
  return `${diff > 0 ? "+" : ""}${diff.toFixed(1)}%`;
}

/**
 * Helper: Normalize headline for duplicate detection
 */
function normalizeHeadline(headline: string): string {
  return headline
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, 50); // First 50 chars for matching
}

/**
 * Helper: Get source URL by source name
 */
function getSourceUrl(source: string): string {
  const urls: Record<string, string> = {
    "Screener.in": "https://www.screener.in",
    Moneycontrol: "https://www.moneycontrol.com",
    "Economic Times": "https://economictimes.indiatimes.com",
    LiveMint: "https://www.livemint.com",
    "Investing.com": "https://in.investing.com",
    TradingView: "https://in.tradingview.com",
    "NSE India": "https://www.nseindia.com",
    "BSE India": "https://www.bseindia.com",
  };

  return urls[source] || "#";
}

/**
 * Helper: Format value for display
 */
function formatValue(value: any): string {
  if (typeof value === "number") {
    return value.toFixed(2);
  }
  return String(value);
}

/**
 * Format consolidated data for display
 */
export function formatConsolidatedData(consolidated: Record<string, ConsolidatedDataPoint>) {
  return {
    price: {
      current: consolidated.currentPrice?.value,
      change: consolidated.change?.value,
      changePercent: consolidated.changePercent?.value,
      dayHigh: consolidated.dayHigh?.value,
      dayLow: consolidated.dayLow?.value,
      week52High: consolidated.week52High?.value,
      week52Low: consolidated.week52Low?.value,
      volume: consolidated.volume?.value,
    },
    fundamentals: {
      peRatio: consolidated.peRatio?.value,
      sectorPe: consolidated.sectorPe?.value,
      roe: consolidated.roe?.value,
      debtToEquity: consolidated.debtToEquity?.value,
      revenueGrowth: consolidated.revenueGrowth?.value,
      marketCap: consolidated.marketCap?.value,
    },
    sentiment: {
      score: consolidated.sentimentScore?.value,
    },
    metadata: {
      priceSource: consolidated.currentPrice?.source,
      fundamentalsSource: consolidated.peRatio?.source,
    },
  };
}
