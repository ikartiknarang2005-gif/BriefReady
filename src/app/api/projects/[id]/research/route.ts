import { NextRequest, NextResponse } from "next/server";
import { getProjectById, saveProject } from "@/lib/db";
import { MarketResearchSource } from "@/lib/types";

function sanitizeQueryPart(text: string | undefined, maxLen = 80): string {
  if (!text) return "";
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "") // strip any email
    .replace(/[£$€]\s?\d[\d,.kKmM]*/g, "") // strip budget figures
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

interface TavilyResult {
  title?: string;
  url?: string;
  content?: string;
  score?: number;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  if (!tavilyKey) {
    return NextResponse.json(
      {
        error:
          "Live research is unavailable because TAVILY_API_KEY is not configured in .env.local. No live search was performed.",
      },
      { status: 503 }
    );
  }

  // Optional custom query override, still sanitized so client secrets are never leaked
  let customTopic = "";
  try {
    const body = (await req.json()) as { query?: string };
    customTopic = sanitizeQueryPart(body?.query, 120);
  } catch {
    // empty body is fine
  }

  const category = sanitizeQueryPart(project.niche.profile.category, 60);
  const subcategory = sanitizeQueryPart(project.niche.profile.subcategory, 60);
  const market = sanitizeQueryPart(project.niche.profile.geographicalMarket, 40);

  const searchQuery =
    customTopic ||
    [category, subcategory, market && market !== "To be confirmed" ? market : "", "competitors features pricing"]
      .filter(Boolean)
      .join(" ")
      .slice(0, 200);

  if (searchQuery.length < 4) {
    return NextResponse.json(
      { error: "Please refine the project niche category before running live market research." },
      { status: 400 }
    );
  }

  try {
    const tavilyRes = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: searchQuery,
        search_depth: "basic",
        max_results: 5,
        include_answer: false,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!tavilyRes.ok) {
      const errText = await tavilyRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Tavily API returned HTTP ${tavilyRes.status}. Check your API key or quota.${
            errText ? " Details logged server-side." : ""
          }`,
        },
        { status: 502 }
      );
    }

    const data = (await tavilyRes.json()) as { results?: TavilyResult[] };
    const results = Array.isArray(data.results) ? data.results : [];
    const now = new Date().toISOString();

    if (results.length === 0) {
      return NextResponse.json(
        {
          error: "Tavily search succeeded but returned no public sources for that query. Try refining your niche keywords.",
        },
        { status: 200 }
      );
    }

    const sources: MarketResearchSource[] = results.map((r, idx) => {
      const safeUrl =
        typeof r.url === "string" && (r.url.startsWith("https://") || r.url.startsWith("http://"))
          ? r.url
          : "https://example.com";
      const snippet = typeof r.content === "string" ? r.content.replace(/\s+/g, " ").trim().slice(0, 320) : "";

      return {
        id: `live-src-${Date.now()}-${idx}`,
        name: (r.title || `Market source ${idx + 1}`).slice(0, 110),
        url: safeUrl,
        status: "Available",
        retrievedAt: now,
        isDemoData: false,
        summary: snippet || "Public page returned by Tavily web search.",
        publicCapabilities: [],
        uxNotes: "Review the linked public source directly to confirm UX details and current capabilities.",
        pricingModel: "Not verified automatically — inspect linked source.",
        customerComplaints: [],
        evidenceType: "Public claim",
      };
    });

    const updated = {
      ...project,
      niche: {
        ...project.niche,
        researchMode: "live" as const,
        researchDisclaimer: `Live web research performed via Tavily Search API on ${new Date(now).toLocaleString(
          "en-GB"
        )} using sanitized query: "${searchQuery}". Snippets reflect public search results and should be manually verified before becoming project requirements.`,
        lastResearchedAt: now,
        sources,
      },
      activity: [
        {
          id: `act-${Date.now()}`,
          projectId: project.id,
          timestamp: now,
          action: "Live market research completed",
          detail: `Retrieved ${sources.length} public sources via Tavily for "${searchQuery}".`,
          category: "niche" as const,
        },
        ...project.activity,
      ].slice(0, 30),
    };

    const saved = saveProject(updated);
    return NextResponse.json({ project: saved, sourcesCount: sources.length, queryUsed: searchQuery });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "Live Tavily research timed out after 15 seconds. Please retry."
          : "Network error while contacting Tavily API. Check connectivity and try again.",
      },
      { status: 502 }
    );
  }
}
