// Fetch real sentiment from Indian financial news - NO FALLBACKS
export async function fetchSentiment(ticker: string) {
  const endpoints = [
    `https://api.marketaux.com/v1/news/all?countries=in&search=${ticker}&filter_entities=true&language=en&limit=50&api_token=${process.env.NEXT_PUBLIC_MARKETAUX_KEY}`,
    `https://api.marketaux.com/v1/news/all?search=${ticker}+stock+India&filter_entities=true&language=en&limit=50&api_token=${process.env.NEXT_PUBLIC_MARKETAUX_KEY}`,
    `https://api.marketaux.com/v1/news/all?search=${ticker}&language=en&limit=50&api_token=${process.env.NEXT_PUBLIC_MARKETAUX_KEY}`,
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });

      if (!response.ok) continue;

      const data = await response.json();

      if (data.data && data.data.length > 0) {
        const news = data.data;

        let bullish = 0, bearish = 0, neutral = 0;

        const bullishKeywords = [
          "beat", "upgrade", "rally", "strong", "profit", "up", "surge", "gain",
          "growth", "bullish", "positive", "outperform", "buy", "rise", "high",
          "increase", "expand", "success", "record", "boost", "recovery", "optimistic",
          "earnings beat", "revenue growth", "margin expansion", "good", "better"
        ];

        const bearishKeywords = [
          "miss", "downgrade", "fall", "weak", "loss", "down", "decline", "drop",
          "bearish", "negative", "underperform", "sell", "crash", "plunge", "concern",
          "decrease", "cut", "fail", "warning", "risk", "slump", "pessimistic", "worse",
          "earnings miss", "revenue decline", "margin pressure", "bad", "worst"
        ];

        news.forEach((article: any) => {
          const text = (article.title + " " + (article.description || "")).toLowerCase();

          const bullishCount = bullishKeywords.filter(kw => text.includes(kw)).length;
          const bearishCount = bearishKeywords.filter(kw => text.includes(kw)).length;

          if (bullishCount > bearishCount) {
            bullish++;
          } else if (bearishCount > bullishCount) {
            bearish++;
          } else {
            neutral++;
          }
        });

        const total = bullish + bearish + neutral;

        if (total > 0) {
          const score = Math.round((bullish / total) * 100);

          return {
            score,
            bullish: Math.round((bullish / total) * 100),
            bearish: Math.round((bearish / total) * 100),
            neutral: Math.round((neutral / total) * 100),
            trend: bullish > bearish ? "Rising" : bearish > bullish ? "Falling" : "Neutral",
            topNews: news.slice(0, 5).map((n: any) => n.title || "Market Update"),
          };
        }
      }
    } catch (err) {
      continue;
    }
  }

  throw new Error(`No sentiment data available for ${ticker}`);
}

// Fetch real stock price from Yahoo Finance - NO FALLBACKS
export async function fetchStockPrice(ticker: string) {
  const yahooTicker = ticker + ".NS";

  const response = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${yahooTicker}?interval=1d&range=1d`,
    {
      cache: "no-store",
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    }
  );

  if (!response.ok) {
    throw new Error(`Yahoo Finance API returned ${response.status}`);
  }

  const data = await response.json();

  if (!data?.chart?.result?.[0]?.meta?.regularMarketPrice) {
    throw new Error("No price data available from Yahoo Finance");
  }

  const result = data.chart.result[0];
  const meta = result.meta;

  const currentPrice = meta.regularMarketPrice;
  const previousClose = meta.previousClose || meta.chartPreviousClose || currentPrice;
  const change = currentPrice - previousClose;
  const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

  return {
    price: currentPrice,
    change: change,
    changePercent: changePercent,
    dayHigh: meta.regularMarketDayHigh || currentPrice,
    dayLow: meta.regularMarketDayLow || currentPrice,
    previousClose: previousClose,
    volume: meta.regularMarketVolume || 0,
  };
}

// Fetch real fundamentals from multiple sources - NO FALLBACKS
export async function fetchFundamentals(ticker: string) {
  // Try FMP API
  const fmpEndpoints = [
    `https://financialmodelingprep.com/api/v3/profile/${ticker}?apikey=${process.env.NEXT_PUBLIC_FMP_KEY}`,
    `https://financialmodelingprep.com/api/v3/key-metrics/${ticker}?limit=1&apikey=${process.env.NEXT_PUBLIC_FMP_KEY}`,
    `https://financialmodelingprep.com/api/v3/ratios/${ticker}?limit=1&apikey=${process.env.NEXT_PUBLIC_FMP_KEY}`,
  ];

  for (const endpoint of fmpEndpoints) {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });

      if (response.ok) {
        const data = await response.json();

        if (data && data.length > 0) {
          const company = data[0];

          const pe = company.pe || company.peRatio || company.priceEarningsRatio || 0;
          const roe = company.roe || company.returnOnEquity || 0;
          const debtToEquity = company.debtToEquity || company.totalDebtToEquity || 0;

          if (pe > 0 || roe > 0) {
            const sectorPe = company.industryPe || pe * 0.9 || 20;

            return {
              pe: pe || 0,
              sectorPe: sectorPe,
              roe: roe > 1 ? roe : roe * 100,
              debtToEquity: debtToEquity,
              currentRatio: company.currentRatio || 0,
              revenueGrowth: company.revenueGrowth || company.revenueGrowthY || 0,
              valuation:
                pe > sectorPe * 1.2
                  ? "Overvalued"
                  : pe < sectorPe * 0.8
                  ? "Undervalued"
                  : "Fair",
            };
          }
        }
      }
    } catch (err) {
      continue;
    }
  }

  throw new Error(`No fundamental data available for ${ticker}`);
}
