import { config } from "../config.js";

/**
 * Asks the configured AI one question and returns its text, or null when it failed. Never throws, and logs only the
 * kind of failure, because the request carries the key and the customer's words. `image` is an optional photo as a
 * data URL.
 */
export async function askAi(system: string, question: string, image?: string): Promise<string | null> {
  const ai = config.ai;
  if (!ai) return null;
  try {
    const [, mimeType, data] = /^data:([^;]+);base64,(.+)$/.exec(image ?? "") ?? [];
    const gemini = ai.provider === "gemini";
    const response = await fetch(
      gemini
        ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ai.model)}:generateContent`
        : `${ai.baseUrl}/chat/completions`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(gemini ? { "x-goog-api-key": ai.key } : { authorization: `Bearer ${ai.key}` }),
        },
        body: JSON.stringify(
          gemini
            ? {
                systemInstruction: { parts: [{ text: system }] },
                contents: [
                  { role: "user", parts: [{ text: question }, ...(data ? [{ inlineData: { mimeType, data } }] : [])] },
                ],
                generationConfig: { maxOutputTokens: 800, temperature: 0.2 },
              }
            : {
                model: ai.model,
                messages: [
                  { role: "system", content: system },
                  {
                    role: "user",
                    content: image
                      ? [
                          { type: "text", text: question },
                          { type: "image_url", image_url: { url: image } },
                        ]
                      : question,
                  },
                ],
                max_tokens: 500,
                temperature: 0.2,
              },
        ),
        // A photo takes longer to read than a short question.
        signal: AbortSignal.timeout(image ? 25_000 : 15_000),
      },
    );
    if (!response.ok) {
      // The reply explains the problem (a retired model, a bad key). It never holds the key.
      const why = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      console.error("The AI refused the question: HTTP", response.status, why?.error?.message?.slice(0, 160) ?? "");
      return null;
    }
    const body = (await response.json().catch(() => null)) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      choices?: { message?: { content?: string } }[];
    } | null;
    const text = gemini
      ? body?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("")
      : body?.choices?.[0]?.message?.content;
    return text?.trim() || null;
  } catch (error) {
    console.error("The AI is not answering:", error instanceof Error ? error.name : "unknown error");
    return null;
  }
}
