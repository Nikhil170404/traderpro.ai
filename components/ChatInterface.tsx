"use client";

import { useState, useRef, useEffect } from "react";
import { Send, AlertCircle, Loader2 } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export default function ChatInterface({
  ticker,
  sentiment,
  fundamentals,
}: {
  ticker: string;
  sentiment: any;
  fundamentals: any;
}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: `👋 Hi! I'm your ${ticker} trading coach.\n\nAsk me anything:\n• "Should I buy ${ticker}?"\n• "Explain the latest news"\n• "Is this risky?"\n• "What's a good entry?"\n\nI'll teach you to trade like a professional.`,
      timestamp: new Date(),
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/stock-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker,
          query: input,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();

      // Add validation note if data was corrected
      let content = data.analysis || "Analysis not available. Please try again.";

      if (data.stockData?.validation?.corrections?.length > 0 || data.stockData?.validation?.warnings?.length > 0) {
        const validationNote = `\n\n📊 DATA VALIDATION:\n${data.stockData.validation.report}`;
        content = content + validationNote;
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError("Error getting response. Please try again.");
      console.error("Chat error:", err);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white px-4 py-3 sm:px-6 sm:py-4">
        <h3 className="font-bold text-base sm:text-lg">{ticker} Trading Coach</h3>
        <p className="text-xs sm:text-sm text-blue-100">
          Real-time sentiment • Professional guidance • Risk management
        </p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 sm:gap-3 ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role === "assistant" && (
              <div className="flex-shrink-0 w-6 sm:w-8 h-6 sm:h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white font-bold">
                AI
              </div>
            )}

            <div
              className={`max-w-xs sm:max-w-lg px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-xs sm:text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-blue-600 text-white rounded-br-none"
                  : "bg-slate-700 text-slate-100 rounded-bl-none border border-slate-600 whitespace-pre-line"
              }`}
            >
              {msg.content}
            </div>

            {msg.role === "user" && (
              <div className="flex-shrink-0 w-6 sm:w-8 h-6 sm:h-8 rounded-full bg-slate-600 flex items-center justify-center text-xs text-white font-bold">
                Y
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-2 sm:gap-3 justify-start">
            <div className="flex-shrink-0 w-6 sm:w-8 h-6 sm:h-8 rounded-full bg-blue-600 flex items-center justify-center text-white">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-slate-700 px-3 sm:px-4 py-2 sm:py-3 rounded-lg rounded-bl-none border border-slate-600 text-slate-300 text-xs sm:text-sm">
              🤔 Analyzing...
            </div>
          </div>
        )}

        {error && (
          <div className="flex gap-2 px-3 sm:px-4 py-2 sm:py-3 bg-red-900/20 border border-red-700 rounded-lg text-red-200 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form
        onSubmit={handleSendMessage}
        className="border-t border-slate-700 bg-slate-800 p-3 sm:p-4 flex gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about sentiment, risk, entry..."
          className="flex-1 bg-slate-700 border border-slate-600 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-3 sm:px-4 py-2 rounded-lg font-medium transition-colors text-xs sm:text-sm flex items-center gap-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
