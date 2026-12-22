import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";

const app = express();
const port = process.env.PORT || 3000;
const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

app.use(helmet());
app.use(express.json({ limit: "20kb" }));
app.use("/api/", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
}));

app.use(express.static("."));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/generate", async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI is not configured on the server yet. Add GEMINI_API_KEY to the server environment." });
  }

  const { task, topic, platform, tone, audience, language } = req.body || {};
  const allowedTasks = [
    "YouTube video titles and hooks",
    "YouTube description and SEO tags",
    "Short-form video ideas from a long video",
    "A video script",
    "Instagram caption and hashtags",
  ];
  const allowedPlatforms = ["YouTube", "YouTube Shorts", "Instagram Reels", "Instagram", "Multi-platform"];
  const allowedLanguages = ["Hinglish", "English", "Hindi"];

  if (typeof topic !== "string" || !topic.trim() || topic.length > 3000) {
    return res.status(400).json({ error: "Please enter a topic (maximum 3,000 characters)." });
  }
  if (!allowedTasks.includes(task) || !allowedPlatforms.includes(platform) || !allowedLanguages.includes(language)) {
    return res.status(400).json({ error: "Please choose a valid task, platform, and language." });
  }
  if (typeof tone !== "string" || tone.length > 120 || (audience != null && (typeof audience !== "string" || audience.length > 200))) {
    return res.status(400).json({ error: "Please check the tone and audience fields." });
  }

  const prompt = `You are CreatorFlow, an expert social-video content assistant for independent creators.

Create: ${task}
Topic / brief: ${topic.trim()}
Platform: ${platform}
Target audience: ${(audience || "people interested in this topic").trim()}
Tone: ${tone}
Language: ${language}

Requirements:
- Produce original, specific, ready-to-use content.
- Use natural, fluent ${language}. For Hinglish, use conversational Hindi-English in Roman script unless the brief asks otherwise.
- Avoid generic filler and explain choices only when useful.
- Do not invent facts, statistics, quotes, game details, or sources. Clearly flag claims that need verification.
- Match the format and conventions of the selected platform.
- Put the strongest recommended result first, then useful alternatives where appropriate.
- For YouTube tags, provide one comma-separated line and keep it concise.
- Do not claim to have watched or analyzed a video unless its content was provided.`;

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const retryDelays = [800, 1800, 3500];
  let lastError;

  // Retry temporary capacity errors (503 / UNAVAILABLE) with exponential backoff.
  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { maxOutputTokens: 1800, temperature: 0.8 },
      });
      const generatedText = response.text?.trim();
      if (!generatedText) {
        return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
      }
      return res.json({ text: generatedText, model });
    } catch (error) {
      lastError = error;
      const message = String(error?.message || error);
      const status = Number(error?.status || error?.statusCode || error?.code);
      const isTemporaryCapacityError =
        status === 503 || /503|UNAVAILABLE|high demand|overloaded/i.test(message);

      if (!isTemporaryCapacityError || attempt === retryDelays.length) break;

      console.warn(`Gemini temporarily unavailable; retrying attempt ${attempt + 1}/${retryDelays.length}.`);
      await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
    }
  }

  console.error("Gemini request failed:", lastError?.message || lastError);
  const lastMessage = String(lastError?.message || lastError);
  if (/503|UNAVAILABLE|high demand|overloaded/i.test(lastMessage)) {
    return res.status(503).json({
      error: "Gemini is temporarily busy. CreatorFlow retried automatically; please wait a minute and try again.",
    });
  }
  return res.status(502).json({
    error: "Gemini could not generate a response. Check your API key, model access, and quota, then try again.",
  });
});

app.listen(port, () => {
  console.log(`CreatorFlow server running at http://localhost:${port}`);
});
