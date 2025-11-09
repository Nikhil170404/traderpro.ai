import Link from "next/link";
import { ArrowRight, TrendingUp, Search } from "lucide-react";

export default function Home() {
  // Complete Nifty 50 stocks list + Featured stocks
  const nifty50Stocks = [
    { symbol: "ADANIPOWER", name: "Adani Power", featured: true },
    { symbol: "BSE", name: "BSE Limited", featured: true },
    { symbol: "RELIANCE", name: "Reliance Industries" },
    { symbol: "TCS", name: "Tata Consultancy Services" },
    { symbol: "HDFCBANK", name: "HDFC Bank" },
    { symbol: "INFY", name: "Infosys" },
    { symbol: "ICICIBANK", name: "ICICI Bank" },
    { symbol: "HINDUNILVR", name: "Hindustan Unilever" },
    { symbol: "ITC", name: "ITC Ltd" },
    { symbol: "SBIN", name: "State Bank of India" },
    { symbol: "BHARTIARTL", name: "Bharti Airtel" },
    { symbol: "BAJFINANCE", name: "Bajaj Finance" },
    { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank" },
    { symbol: "LT", name: "Larsen & Toubro" },
    { symbol: "HCLTECH", name: "HCL Technologies" },
    { symbol: "AXISBANK", name: "Axis Bank" },
    { symbol: "ASIANPAINT", name: "Asian Paints" },
    { symbol: "MARUTI", name: "Maruti Suzuki" },
    { symbol: "SUNPHARMA", name: "Sun Pharma" },
    { symbol: "TITAN", name: "Titan Company" },
    { symbol: "ULTRACEMCO", name: "UltraTech Cement" },
    { symbol: "WIPRO", name: "Wipro" },
    { symbol: "NESTLEIND", name: "Nestle India" },
    { symbol: "M&M", name: "Mahindra & Mahindra" },
    { symbol: "BAJAJFINSV", name: "Bajaj Finserv" },
    { symbol: "NTPC", name: "NTPC" },
    { symbol: "TECHM", name: "Tech Mahindra" },
    { symbol: "POWERGRID", name: "Power Grid Corporation" },
    { symbol: "ONGC", name: "Oil and Natural Gas Corporation" },
    { symbol: "TATAMOTORS", name: "Tata Motors" },
    { symbol: "ADANIENT", name: "Adani Enterprises" },
    { symbol: "COALINDIA", name: "Coal India" },
    { symbol: "TATASTEEL", name: "Tata Steel" },
    { symbol: "JSWSTEEL", name: "JSW Steel" },
    { symbol: "HINDALCO", name: "Hindalco Industries" },
    { symbol: "INDUSINDBK", name: "IndusInd Bank" },
    { symbol: "DIVISLAB", name: "Divi's Laboratories" },
    { symbol: "ADANIPORTS", name: "Adani Ports" },
    { symbol: "DRREDDY", name: "Dr. Reddy's Laboratories" },
    { symbol: "APOLLOHOSP", name: "Apollo Hospitals" },
    { symbol: "CIPLA", name: "Cipla" },
    { symbol: "EICHERMOT", name: "Eicher Motors" },
    { symbol: "BPCL", name: "Bharat Petroleum" },
    { symbol: "GRASIM", name: "Grasim Industries" },
    { symbol: "BRITANNIA", name: "Britannia Industries" },
    { symbol: "TATACONSUM", name: "Tata Consumer Products" },
    { symbol: "HEROMOTOCO", name: "Hero MotoCorp" },
    { symbol: "LTIM", name: "LTIMindtree" },
    { symbol: "SBILIFE", name: "SBI Life Insurance" },
    { symbol: "HINDZINC", name: "Hindustan Zinc" },
    { symbol: "VEDL", name: "Vedanta" },
    { symbol: "BEL", name: "Bharat Electronics" },
  ];

  const popularStocks = ["RELIANCE", "TCS", "HDFCBANK", "INFY", "ITC"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 sticky top-0 z-50 bg-slate-900/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            📊 ProTrader AI
          </h1>
          <p className="text-slate-400 hidden sm:block text-sm">
            Trading wisdom powered by AI
          </p>
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Trade Like a Pro
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mb-8">
            Real-time sentiment analysis + AI coaching for smarter trading
          </p>
          <p className="text-slate-500 text-xs sm:text-sm max-w-2xl mx-auto mb-8">
            Stop making emotional trades. Start understanding risk. Learn how professionals think.
          </p>
        </div>

        {/* Quick Start */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-6 sm:p-8 mb-12 text-center">
          <h3 className="text-white text-lg sm:text-2xl font-bold mb-4">
            Start Trading Smart
          </h3>
          <p className="text-blue-100 mb-6 text-sm sm:text-base">
            Select a stock and chat with your AI trading coach
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3">
            {popularStocks.map((stock) => (
              <Link
                key={stock}
                href={`/dashboard/${stock}`}
                className="bg-blue-700 hover:bg-blue-600 text-white py-2 px-3 rounded font-semibold text-sm transition"
              >
                {stock}
              </Link>
            ))}
          </div>
        </div>

        {/* Nifty 50 Stocks Section */}
        <div className="mb-12">
          <div className="bg-gradient-to-r from-slate-800 to-slate-700 border border-slate-600 rounded-lg p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-white text-2xl sm:text-3xl font-bold mb-2">
                  Nifty 50 Stocks
                </h3>
                <p className="text-slate-400 text-sm sm:text-base">
                  Click any stock to get real-time analysis and AI trading insights
                </p>
              </div>
              <Search className="w-8 h-8 text-blue-400 hidden sm:block" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {nifty50Stocks.map((stock) => (
                <Link
                  key={stock.symbol}
                  href={`/dashboard/${stock.symbol}`}
                  className="bg-slate-700 hover:bg-blue-600 border border-slate-600 hover:border-blue-500 rounded-lg p-3 transition-all group"
                >
                  <div className="font-bold text-white text-sm mb-1 group-hover:text-blue-100">
                    {stock.symbol}
                  </div>
                  <div className="text-slate-400 text-xs group-hover:text-blue-200 line-clamp-1">
                    {stock.name}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <TrendingUp className="w-8 h-8 text-green-400 mb-3" />
            <h4 className="text-white font-bold mb-2">Real-Time Sentiment</h4>
            <p className="text-slate-400 text-sm">
              Market sentiment from latest news via Gemini web search
            </p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <TrendingUp className="w-8 h-8 text-blue-400 mb-3" />
            <h4 className="text-white font-bold mb-2">AI Coaching</h4>
            <p className="text-slate-400 text-sm">
              Personalized trading guidance based on fundamentals and risk
            </p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <TrendingUp className="w-8 h-8 text-yellow-400 mb-3" />
            <h4 className="text-white font-bold mb-2">Risk Management</h4>
            <p className="text-slate-400 text-sm">
              Learn position sizing, stop losses, and reward:risk ratios
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Link
            href="/dashboard/TCS"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 py-3 rounded-lg font-semibold transition"
          >
            Start Trading Smart <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
