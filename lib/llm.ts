/**
 * Shared Gemini Flash helper for all AI agent calls.
 * Strips markdown fences and returns parsed JSON.
 */

const GEMINI_MODEL = "gemini-2.5-flash";

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

/**
 * Strips ```json ... ``` or ``` ... ``` fences and parses JSON safely.
 */
function parseJsonResponse<T>(rawText: string): T {
  let cleaned = rawText.trim();
  // Remove leading/trailing markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

  // Fallback: extract first JSON object or array if surrounded by commentary
  const firstBrace = cleaned.indexOf("{");
  const firstBracket = cleaned.indexOf("[");
  const start =
    firstBrace === -1
      ? firstBracket
      : firstBracket === -1
        ? firstBrace
        : Math.min(firstBrace, firstBracket);

  if (start > 0) {
    cleaned = cleaned.slice(start);
  }

  return JSON.parse(cleaned) as T;
}

/**
 * Calls Gemini Flash with a system prompt, user prompt, and optional base64 image.
 * Returns parsed JSON of type T.
 */
export async function callLLM<T = Record<string, unknown>>(
  systemPrompt: string,
  userPrompt: string,
  imageBase64?: string
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in .env");
  }

  const parts: Array<Record<string, unknown>> = [{ text: userPrompt }];

  if (imageBase64 && imageBase64.trim().length > 0) {
    let mimeType = "image/jpeg";
    let data = imageBase64.trim();

    const dataUrlMatch = data.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataUrlMatch) {
      mimeType = dataUrlMatch[1];
      data = dataUrlMatch[2];
    }

    parts.push({
      inline_data: {
        mime_type: mimeType,
        data,
      },
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini API returned an empty response");
  }

  return parseJsonResponse<T>(rawText);
}
