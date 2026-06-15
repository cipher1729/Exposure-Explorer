import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.post("/generate-emotion-session", async (req, res) => {
  const { emotion } = req.body as { emotion: string };

  if (!emotion?.trim()) {
    res.status(400).json({ error: "emotion is required" });
    return;
  }

  const systemPrompt = `You are a therapist specializing in emotional processing. Your job is to write voice cues that guide someone to fully experience a specific emotion — not to analyze it, not to fix it, not to make it pass faster. The goal is complete emotional surrender and presence.

Critical rules:
- Write in second person present tense ("Notice where...")
- No toxic positivity — do NOT say "this will pass", "you are healing", "you are strong"
- No analysis or explanation of the emotion — only direct experience language
- No distancing language ("observe", "notice from a distance", "witness") — this is immersion, not observation
- Short, direct sentences — 2-3 per cue, spoken aloud in ~15 seconds
- Language that pulls the person deeper INTO the feeling, not to the side of it
- The final phase should acknowledge survival without being congratulatory

Respond with valid JSON only — no markdown, no explanation.`;

  const userPrompt = `The emotion the person needs to fully feel: "${emotion.trim()}"

Write a 5-phase emotional immersion guide. Each phase has a name and 3 voice cues (cue_a, cue_b, cue_c spoken 20 seconds apart within that phase).

Phase themes:
1. NOTICE — locate it in the body right now; it's already here; stop pretending it isn't
2. OPEN — stop bracing against it; the resistance costs more than the feeling; let it get bigger
3. FLOOD — open the door completely; stop managing it; let the full wave in with nothing held back
4. SURRENDER — stop trying to understand it, fix it, shorten it, or explain it; just feel it
5. PRESENT — you let it fully in and you are still here; you can hold this and still exist

Each cue must reference the specific emotion directly. Use the word "${emotion}" or variants of it in at least one cue per phase.

JSON format:
{
  "levels": [
    {
      "number": 1,
      "name": "Notice",
      "cue_a": "...",
      "cue_b": "...",
      "cue_c": "..."
    },
    ... 5 phases total
  ]
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 2000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    const parsed = JSON.parse(content);
    res.json(parsed);
  } catch (err: any) {
    console.error("Emotion session generation error:", err?.message);
    res.status(500).json({ error: err?.message ?? "Generation failed" });
  }
});

export default router;
