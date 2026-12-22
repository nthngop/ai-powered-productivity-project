import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";

const app = express();
const port = process.env.PORT || 3000;
const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

app.use(helmet());
app.use(express.json({ limit: "25kb" }));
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

const taskInstructions = {
  "YouTube video titles and hooks": `Create a title and opening-hook package.
Return:
1. BEST TITLE (one strongest choice, not a list of near-duplicates)
2. 5 ALTERNATIVE TITLES (each uses a genuinely different angle)
3. OPENING HOOK (first 5–12 seconds; create curiosity without misleading)
4. WHY THE BEST OPTION WORKS (one concise explanation)
5. THUMBNAIL CONCEPT (visual subject + 2–4 word text)
Avoid fake urgency, vague superlatives and generic phrases like "You won't believe". Make every title specific to the supplied details.`,
  "YouTube description and SEO tags": `Create a publish-ready YouTube metadata package.
Return:
1. FIRST TWO LINES (compelling, accurate, keyword-aware; these appear before "Show more")
2. FULL DESCRIPTION (natural language, useful context, clear viewer promise; no keyword stuffing)
3. CHAPTERS (only if timestamps were supplied; never invent timestamps)
4. SEARCH PHRASES (8–12 realistic phrases viewers might search)
5. TAGS (one comma-separated line, under 500 characters)
6. PINNED COMMENT (one specific conversation starter)
Do not invent links, timestamps, product details or claims.`,
  "Short-form video ideas from a long video": `Turn the supplied material into short-form concepts that can stand alone and make viewers want the full video.
For each of 5 ideas return:
- Short title / central premise
- Exact opening line (first 1–2 seconds)
- Beat-by-beat structure (setup, payoff, ending)
- Suggested on-screen text
- What footage or moment is needed
- Natural bridge to the full video (not a desperate "watch full video" line)
Prioritize distinct moments and angles. Do not invent moments that are not in the supplied material. If no transcript or detailed content is provided, say these are concepts, not verified clips.`,
  "A video script": `Write a recording-ready script, not an essay.
Start with 3 different hook options, then choose the strongest and write the full script.
Use short spoken sentences, clear transitions, concrete examples and a satisfying ending. Avoid repeating the same point in different words.
Include optional visual/B-roll notes in [square brackets], separate from spoken dialogue.
Respect the requested language and creator voice. Do not fabricate facts; mark anything that needs fact-checking as [VERIFY]. End with a natural CTA that fits the topic.`,
  "Instagram caption and hashtags": `Create an Instagram package.
Return:
1. PRIMARY CAPTION (strong first line, natural voice, specific value, one relevant CTA)
2. 2 ALTERNATIVE OPENING LINES with different angles
3. HASHTAGS (8–15 relevant, specific tags; mix niche and discovery tags, no spam)
4. ON-SCREEN COVER TEXT (short and readable)
Avoid generic "level up", "game changer", "don't miss out" language unless genuinely relevant. Do not stuff keywords.`
};

app.post("/api/generate", async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI is not configured. Add GEMINI_API_KEY to the server environment." });
  }

  const {
    task, topic, platform, tone, audience, language,
    niche, angle, creatorStyle, goal
  } = req.body || {};

  const allowedTasks = Object.keys(taskInstructions);
  const allowedPlatforms = ["YouTube", "YouTube Shorts", "Instagram Reels", "Instagram", "Multi-platform"];
  const allowedLanguages = ["Hinglish", "English", "Hindi"];
  const optionalFields = { niche: 120, angle: 600, creatorStyle: 500, goal: 120, audience: 200, tone: 120 };

  if (typeof topic !== "string" || !topic.trim() || topic.length > 5000) {
    return res.status(400).json({ error: "Please enter a useful brief (maximum 5,000 characters)." });
  }
  if (!allowedTasks.includes(task) || !allowedPlatforms.includes(platform) || !allowedLanguages.includes(language)) {
    return res.status(400).json({ error: "Please choose a valid task, platform, and language." });
  }
  for (const [field, max] of Object.entries(optionalFields)) {
    if (req.body[field] != null && (typeof req.body[field] !== "string" || req.body[field].length > max)) {
      return res.status(400).json({ error: `Please check the ${field} field (maximum ${max} characters).` });
    }
  }

  const brief = [
    `CONTENT TASK: ${task}`,
    `PLATFORM: ${platform}`,
    `TOPIC / RAW MATERIAL: ${topic.trim()}`,
    `NICHE: ${niche?.trim() || "Not specified"}`,
    `TARGET AUDIENCE: ${audience?.trim() || "Infer only from the brief; do not assume demographics"}`,
    `CREATOR'S UNIQUE ANGLE: ${angle?.trim() || "Find a specific angle from the supplied material; do not invent personal experience"}`,
    `CREATOR VOICE: ${creatorStyle?.trim() || "Natural, confident, human; avoid corporate marketing language"}`,
    `GOAL: ${goal?.trim() || "Earn attention and deliver genuine value"}`,
    `TONE: ${tone || "Engaging and conversational"}`,
    `LANGUAGE: ${language}`
  ].join("\n");

  const prompt = `You are a sharp, experienced content strategist and scriptwriter working with independent creators. Your job is to produce publishable work that sounds like a real creator, not an AI template.

NON-NEGOTIABLE QUALITY RULES:
- Be concrete. Use the actual names, details, stakes, opinions and examples in the brief. If the brief is thin, ask for missing information inside a short "What would make this stronger" note rather than filling gaps with made-up details.
- Never pad the answer with generic advice, motivational filler, repeated points or empty phrases.
- Avoid stock AI language: "In today's world", "Are you ready", "game-changer", "unlock", "dive into", "get ready", "without further ado", and fake suspense.
- Do not invent statistics, quotes, personal experiences, gameplay moments, features, dates, links or sources. Mark uncertain factual claims [VERIFY].
- Make alternatives meaningfully different in premise, not just synonyms.
- Respect platform norms and the requested language. For Hinglish, use natural conversational Hindi-English in Roman script, not stiff literal translation.
- Write for speech when creating scripts: varied sentence lengths, natural rhythm, and lines a person can comfortably say aloud.
- Do not claim to have watched a video or seen footage unless a transcript or content is included.
- Prioritize usefulness and originality over length. Do not explain your hidden reasoning.

TASK-SPECIFIC DELIVERABLE:
${taskInstructions[task]}

CREATOR BRIEF:
${brief}

Before finalizing, silently remove clichés, repetition and unsupported claims. Return only the requested deliverable and any brief clarification note that is genuinely needed.`;

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const retryDelays = [800, 1800, 3500];
  let lastError;

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { maxOutputTokens: 2600, temperature: 0.95 },
      });
      const generatedText = response.text?.trim();
      if (!generatedText) return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
      return res.json({ text: generatedText, model });
    } catch (error) {
      lastError = error;
      const message = String(error?.message || error);
      const status = Number(error?.status || error?.statusCode || error?.code);
      const temporary = status === 503 || /503|UNAVAILABLE|high demand|overloaded/i.test(message);
      if (!temporary || attempt === retryDelays.length) break;
      console.warn(`Gemini temporarily unavailable; retrying attempt ${attempt + 1}/${retryDelays.length}.`);
      await new Promise(resolve => setTimeout(resolve, retryDelays[attempt]));
    }
  }

  console.error("Gemini request failed:", lastError?.message || lastError);
  const message = String(lastError?.message || lastError);
  if (/503|UNAVAILABLE|high demand|overloaded/i.test(message)) {
    return res.status(503).json({ error: "Gemini is temporarily busy. CreatorFlow retried automatically; please wait a minute and try again." });
  }
  return res.status(502).json({ error: "Gemini could not generate a response. Check your API key, model access, and quota, then try again." });
});

app.listen(port, () => console.log(`CreatorFlow server running at http://localhost:${port}`));
