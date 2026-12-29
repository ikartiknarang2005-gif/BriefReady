import { NextRequest, NextResponse } from "next/server";
import { resetToSampleData, setActiveProject, updateWorkspaceName } from "@/lib/db";

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { activeProjectId?: string; workspaceName?: string };
  if (body.activeProjectId) {
    const project = setActiveProject(body.activeProjectId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (body.workspaceName !== undefined) {
    const db = updateWorkspaceName(body.workspaceName);
    return NextResponse.json({ workspaceName: db.workspaceName, activeProjectId: db.activeProjectId });
  }
  return NextResponse.json({ ok: true });
}

export async function POST() {
  const db = resetToSampleData();
  return NextResponse.json(db);
}
