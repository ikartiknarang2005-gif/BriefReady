import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProjectById, saveProject } from "@/lib/db";
import { compareScopeMessage } from "@/lib/pipeline/scope-comparator";

const schema = z.object({
  sourceLabel: z.string().min(2).max(160),
  rawMessage: z.string().min(10, "Please paste at least 10 characters of the new message."),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const existing = getProjectById(id);
  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const record = compareScopeMessage(existing, parsed.data.sourceLabel, parsed.data.rawMessage);
  const updated = {
    ...existing,
    scopeChanges: [record, ...existing.scopeChanges],
    activity: [
      {
        id: `act-${Date.now()}`,
        projectId: existing.id,
        timestamp: new Date().toISOString(),
        action: "Scope change analysed",
        detail: `Compared "${record.sourceLabel}" against baseline (${record.items.length} item(s) flagged).`,
        category: "scope" as const,
      },
      ...existing.activity,
    ].slice(0, 30),
  };
  const saved = saveProject(updated);
  return NextResponse.json({ project: saved, record }, { status: 201 });
}
