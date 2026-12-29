import { NextRequest, NextResponse } from "next/server";
import { getProjectById, saveProject } from "@/lib/db";
import { reanalyseProject } from "@/lib/pipeline/analyzer";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const existing = getProjectById(id);
  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  const updated = reanalyseProject(existing);
  const saved = saveProject(updated);
  return NextResponse.json({ project: saved });
}
