import { GoogleGenerativeAI, Tool } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(
  process.env.NEXT_PUBLIC_GEMINI_API_KEY!
);

export function getGeminiModel() {
  return genAI.getGenerativeModel({
    model: "gemini-2.0-flash-exp",
    generationConfig: {
      temperature: 0.7,
      topP: 0.9,
      topK: 40,
      maxOutputTokens: 1024,
    },
  });
}

export async function generateTraderCoachResponse(
  ticker: string,
  query: string,
  systemPrompt: string
): Promise<string> {
  try {
    const model = getGeminiModel();

    // Enable Google Search grounding for real-time data
    const googleSearchTool = {
      googleSearch: {}
    };

    const response = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${systemPrompt}\n\nIMPORTANT: Use Google Search to find the latest news, earnings reports, and market data for ${ticker} stock in India. Summarize recent developments and provide actionable insights.\n\nUser Question: ${query}`,
            },
          ],
        },
      ],
      tools: [googleSearchTool as any],
    });

    return (
      response.response.text() ||
      "Unable to generate response. Try again."
    );
  } catch (error) {
    console.error("Gemini error:", error);
    throw error;
  }
}
