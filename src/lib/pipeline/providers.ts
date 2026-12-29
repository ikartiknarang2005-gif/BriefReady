import { ProviderStatus } from "@/lib/types";

export function getProviderStatus(): ProviderStatus {
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const aiProviderEnv = process.env.AI_PROVIDER?.trim().toLowerCase();

  let aiConfigured = false;
  let aiProvider = "None (Demonstration Mode)";
  let aiModel = "Deterministic local pipeline";

  if ((aiProviderEnv === "openai" || (!aiProviderEnv && openAiKey)) && openAiKey) {
    aiConfigured = true;
    aiProvider = "OpenAI";
    aiModel = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
  } else if ((aiProviderEnv === "gemini" || (!aiProviderEnv && geminiKey)) && geminiKey) {
    aiConfigured = true;
    aiProvider = "Google Gemini";
    aiModel = process.env.AI_MODEL?.trim() || "gemini-2.0-flash";
  }

  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  const serperKey = process.env.SERPER_API_KEY?.trim();

  let searchConfigured = false;
  let searchProvider = "None (Demonstration dataset)";

  if (tavilyKey) {
    searchConfigured = true;
    searchProvider = "Tavily Search API";
  } else if (serperKey) {
    searchConfigured = true;
    searchProvider = "Serper Search API";
  }

  return {
    aiConfigured,
    aiProvider,
    aiModel,
    searchConfigured,
    searchProvider,
    mode: aiConfigured ? "live" : "demonstration",
  };
}
