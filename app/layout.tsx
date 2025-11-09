import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProTrader AI - Trading Coach",
  description: "AI-powered trading coach with real-time sentiment analysis",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
