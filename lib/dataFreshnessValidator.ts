/**
 * Data Freshness Validator
 * Validates that news articles and data are truly fresh (< 48 hours)
 * Rejects stale data from 2022, 2023, or old timestamps
 */

export interface FreshnessCheckResult {
  isFresh: boolean;
  reason?: string;
  detectedDate?: string;
  ageInHours?: number;
}

export interface NewsArticle {
  headline: string;
  link: string;
  source: string;
  publicationDate: string;
  sentiment: string;
  impactScore: number;
  impactReason: string;
  keyInsight: string;
}

/**
 * Extract date from URL patterns commonly used by news sites
 * Examples:
 * - livemint.com/...11667785412022.html -> 2022
 * - economictimes.com/...20231115.cms -> 2023-11-15
 * - moneycontrol.com/news/...20250109... -> 2025-01-09
 */
function extractDateFromUrl(url: string): Date | null {
  try {
    // Pattern 1: Timestamp ending with year (11667785412022 = year 2022)
    const yearEndPattern = /(\d{10,13})(202[0-9])/;
    const yearMatch = url.match(yearEndPattern);
    if (yearMatch) {
      const year = parseInt(yearMatch[2]);
      // If we found a year pattern, return that year
      return new Date(`${year}-01-01`);
    }

    // Pattern 2: YYYYMMDD format (20250109)
    const datePattern = /(202[0-9])(\d{2})(\d{2})/;
    const dateMatch = url.match(datePattern);
    if (dateMatch) {
      const [, year, month, day] = dateMatch;
      return new Date(`${year}-${month}-${day}`);
    }

    // Pattern 3: URL path with date segments (/2025/11/09/)
    const pathDatePattern = /\/(202[0-9])\/(\d{2})\/(\d{2})\//;
    const pathMatch = url.match(pathDatePattern);
    if (pathMatch) {
      const [, year, month, day] = pathMatch;
      return new Date(`${year}-${month}-${day}`);
    }

    return null;
  } catch (error) {
    return null;
  }
}

/**
 * Check if a URL contains old year markers (2022, 2023, early 2024)
 */
function hasOldYearMarker(url: string | null | undefined): boolean {
  if (!url) return false;

  const currentYear = new Date().getFullYear();
  const oldYears = ["2022", "2023"];

  return oldYears.some(year => url.includes(year));
}

/**
 * Calculate age of an article in hours
 */
function calculateAgeInHours(articleDate: Date): number {
  const now = new Date();
  const diffMs = now.getTime() - articleDate.getTime();
  return diffMs / (1000 * 60 * 60); // Convert to hours
}

/**
 * Check if headline is relevant to the specific ticker
 */
function isHeadlineRelevant(headline: string, ticker: string): boolean {
  const headlineLower = headline.toLowerCase();
  const tickerLower = ticker.toLowerCase();

  // Stock ticker mapping to company names
  const tickerToCompany: Record<string, string[]> = {
    'BSE': ['bse', 'bombay stock exchange', 'bse limited'],
    'ADANIPOWER': ['adani power', 'adani pwr'],
    'RELIANCE': ['reliance', 'ril'],
    'TCS': ['tcs', 'tata consultancy'],
    'INFY': ['infosys'],
    'HDFCBANK': ['hdfc bank'],
    'ICICIBANK': ['icici bank'],
    'WIPRO': ['wipro'],
    'BHARTIARTL': ['bharti airtel', 'airtel'],
    'SBIN': ['sbi', 'state bank'],
    'LT': ['larsen', 'l&t'],
    'HINDUNILVR': ['hindustan unilever', 'hul'],
    'ITC': ['itc'],
    'AXISBANK': ['axis bank'],
    'KOTAKBANK': ['kotak mahindra', 'kotak bank'],
    'BAJFINANCE': ['bajaj finance'],
    'ASIANPAINT': ['asian paints'],
    'MARUTI': ['maruti suzuki', 'maruti'],
    'TITAN': ['titan'],
    'SUNPHARMA': ['sun pharma'],
    'ULTRACEMCO': ['ultratech cement'],
    'NESTLEIND': ['nestle india', 'nestle'],
    'POWERGRID': ['power grid'],
    'NTPC': ['ntpc'],
    'TECHM': ['tech mahindra'],
    'HCLTECH': ['hcl tech'],
    'ONGC': ['ongc'],
    'TATAMOTORS': ['tata motors'],
    'TATASTEEL': ['tata steel'],
    'INDUSINDBK': ['indusind bank'],
    'ADANIENT': ['adani enterprises'],
    'COALINDIA': ['coal india'],
    'JSWSTEEL': ['jsw steel'],
    'GRASIM': ['grasim'],
    'DRREDDY': ['dr reddy', 'dr. reddy'],
    'EICHERMOT': ['eicher motors'],
    'SHREECEM': ['shree cement'],
    'DIVISLAB': ['divi', 'divis lab'],
    'BAJAJFINSV': ['bajaj finserv'],
    'APOLLOHOSP': ['apollo hospital'],
    'BRITANNIA': ['britannia'],
    'CIPLA': ['cipla'],
    'HEROMOTOCO': ['hero motocorp', 'hero'],
    'TATACONSUM': ['tata consumer'],
    'HINDALCO': ['hindalco'],
    'BPCL': ['bpcl', 'bharat petroleum'],
    'UPL': ['upl'],
    'ADANIPORTS': ['adani ports']
  };

  // Get possible company names for this ticker
  const companyNames = tickerToCompany[ticker.toUpperCase()] || [tickerLower];

  // Check if headline contains ticker or any company name variation
  if (headlineLower.includes(tickerLower)) {
    return true;
  }

  for (const companyName of companyNames) {
    if (headlineLower.includes(companyName.toLowerCase())) {
      return true;
    }
  }

  return false;
}

/**
 * Validate if a news article is fresh (< 7 days old) and relevant
 */
export function validateArticleFreshness(
  article: NewsArticle,
  ticker?: string
): FreshnessCheckResult {
  const MAX_AGE_HOURS = 7 * 24; // 7 days = 168 hours

  // Check 0: Headline relevance (if ticker provided)
  if (ticker && !isHeadlineRelevant(article.headline, ticker)) {
    return {
      isFresh: false,
      reason: `Headline not relevant to ${ticker} (appears to be general market news or about another company)`
    };
  }

  // Check 1: URL contains old year markers
  if (hasOldYearMarker(article.link)) {
    return {
      isFresh: false,
      reason: `URL contains old year marker (2022/2023): ${article.link}`,
      detectedDate: "2022 or 2023"
    };
  }

  // Check 2: Extract date from URL
  const urlDate = extractDateFromUrl(article.link);
  if (urlDate) {
    const ageHours = calculateAgeInHours(urlDate);

    if (ageHours > MAX_AGE_HOURS) {
      return {
        isFresh: false,
        reason: `Article from URL date is ${Math.floor(ageHours / 24)} days old`,
        detectedDate: urlDate.toISOString(),
        ageInHours: ageHours
      };
    }
  }

  // Check 3: Validate publicationDate field
  try {
    const pubDate = new Date(article.publicationDate);
    const ageHours = calculateAgeInHours(pubDate);

    if (ageHours > MAX_AGE_HOURS) {
      return {
        isFresh: false,
        reason: `Publication date is ${Math.floor(ageHours / 24)} days old`,
        detectedDate: article.publicationDate,
        ageInHours: ageHours
      };
    }

    // Article passes all checks
    return {
      isFresh: true,
      detectedDate: article.publicationDate,
      ageInHours: ageHours
    };
  } catch (error) {
    return {
      isFresh: false,
      reason: `Invalid publication date format: ${article.publicationDate}`
    };
  }
}

/**
 * Filter an array of news articles to only include fresh and relevant ones
 */
export function filterFreshArticles(
  articles: NewsArticle[],
  ticker?: string
): {
  freshArticles: NewsArticle[];
  staleArticles: Array<NewsArticle & { freshnessCheck: FreshnessCheckResult }>;
} {
  const freshArticles: NewsArticle[] = [];
  const staleArticles: Array<NewsArticle & { freshnessCheck: FreshnessCheckResult }> = [];

  articles.forEach(article => {
    const freshnessCheck = validateArticleFreshness(article, ticker);

    if (freshnessCheck.isFresh) {
      freshArticles.push(article);
    } else {
      staleArticles.push({
        ...article,
        freshnessCheck
      });
    }
  });

  return { freshArticles, staleArticles };
}

/**
 * Validate overall data quality based on freshness
 */
export function assessDataQuality(
  totalArticles: number,
  freshArticles: number,
  staleArticles: number
): "High" | "Medium" | "Low" {
  const freshPercentage = (freshArticles / totalArticles) * 100;

  if (freshPercentage >= 80) {
    return "High";
  } else if (freshPercentage >= 50) {
    return "Medium";
  } else {
    return "Low";
  }
}
