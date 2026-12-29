import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listProjects, saveProject } from "@/lib/db";
import { runDeterministicAnalysis } from "@/lib/pipeline/analyzer";
import { getProviderStatus } from "@/lib/pipeline/providers";

const createSchema = z.object({
  name: z.string().min(2, "Project name must be at least 2 characters").max(160),
  originalRequest: z
    .string()
    .min(15, "Please paste at least 15 characters of the client request.")
    .max(50000, "Request is too long (maximum 50,000 characters)."),
  optionalDomain: z.string().optional(),
  optionalAudience: z.string().optional(),
  optionalBusinessContext: z.string().optional(),
  optionalMarket: z.string().optional(),
});

export async function GET() {
  const data = listProjects();
  return NextResponse.json({
    ...data,
    providers: getProviderStatus(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const project = runDeterministicAnalysis(parsed.data);
    const saved = saveProject(project, true);
    return NextResponse.json({ project: saved }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to analyse project request" },
      { status: 500 }
    );
  }
}
