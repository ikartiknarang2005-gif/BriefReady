import { NextRequest, NextResponse } from "next/server";

const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const EXTRACTION_PROMPT = `Extract all visible text and project-relevant details from this image accurately.
Preserve wording verbatim where readable (requirements, features, deadlines, budgets, emails, notes, lists, tables, or UI annotations).
Do NOT invent, assume, or add requirements that are not visibly present in the image.
If parts of the image are illegible or cropped, mark them clearly as [illegible].
Return plain, cleanly formatted text ready to paste into a project brief input.`;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("image");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }

    const mimeType = file.type.toLowerCase();
    if (!ALLOWED_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image format. Please upload a PNG, JPEG, WebP, or GIF image." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "The uploaded image file is empty." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image is too large. Maximum supported size is 5 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    if (geminiKey) {
      const model = process.env.AI_MODEL?.trim() || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

      const geminiRes = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: EXTRACTION_PROMPT },
                {
                  inlineData: {
                    mimeType: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
                    data: base64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
          },
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!geminiRes.ok) {
        return NextResponse.json(
          {
            error: `Image extraction failed (Gemini HTTP ${geminiRes.status}). Check your GEMINI_API_KEY or model quota.`,
          },
          { status: 502 }
        );
      }

      const data = (await geminiRes.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("\n")
          .trim() ?? "";

      if (!text) {
        return NextResponse.json(
          { error: "No readable text could be extracted from this image." },
          { status: 200 }
        );
      }

      return NextResponse.json({ text, provider: "Google Gemini", model });
    }

    if (openAiKey) {
      const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
      const openAiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 2048,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: EXTRACTION_PROMPT },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType === "image/jpg" ? "image/jpeg" : mimeType};base64,${base64}`,
                  },
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!openAiRes.ok) {
        return NextResponse.json(
          {
            error: `Image extraction failed (OpenAI HTTP ${openAiRes.status}). Check your OPENAI_API_KEY or quota.`,
          },
          { status: 502 }
        );
      }

      const data = (await openAiRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim() ?? "";

      if (!text) {
        return NextResponse.json(
          { error: "No readable text could be extracted from this image." },
          { status: 200 }
        );
      }

      return NextResponse.json({ text, provider: "OpenAI", model });
    }

    return NextResponse.json(
      {
        error:
          "Image extraction requires GEMINI_API_KEY or OPENAI_API_KEY configured in .env.local. No simulated extraction was performed.",
      },
      { status: 503 }
    );
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "Image extraction timed out after 25 seconds. Please try a smaller image or retry."
          : "Network error while extracting text from image. Please retry.",
      },
      { status: 502 }
    );
  }
}
