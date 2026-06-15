import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.post("/generate-scenarios", async (req, res) => {
  const { situation, fears, avoidances } = req.body as {
    situation: string;
    fears: string[];
    avoidances: string[];
  };

  if (!situation) {
    res.status(400).json({ error: "situation is required" });
    return;
  }

  const fearsText = fears.length > 0 ? fears.join(", ") : "the worst outcome";
  const avoidText = avoidances.length > 0 ? avoidances.join(", ") : "avoiding the situation";

  const systemPrompt = `You are a clinical exposure therapy assistant. Your job is to write vivid, specific, second-person present-tense narration scripts that guide a patient through imaginal exposure to their feared situation.

Rules:
- Write in second person ("You open the app. You see…")
- Be HYPER-SPECIFIC to the exact situation — real details, real moments, real physical sensations
- Each level escalates — more concrete, more visceral, more emotionally intense
- Do NOT use generic anxiety language like "you feel anxious" — instead describe the SCENE and let emotion arise
- Each level has 3 cues (spoken 20 seconds apart). Each cue is 2-4 sentences max — short enough to be spoken in ~15 seconds
- The final cue of level 5 should be a moment of hard-won endurance, not triumph

Respond with valid JSON only, no markdown.`;

  const userPrompt = `Situation: "${situation}"
Primary fears: ${fearsText}
Avoidance behaviors: ${avoidText}

Write a 5-level imaginal exposure script. Each level has a name and 3 voice cues (cue_a, cue_b, cue_c spoken 20 seconds apart).

Level themes:
1. APPROACH — the situation is beginning, first signs of dread
2. ACKNOWLEDGE — the feared thing is becoming real, acknowledge the fear directly  
3. INHABIT — you are fully inside the worst moment, don't look away
4. CHALLENGE — the peak of fear, confronting the catastrophe head-on
5. CONFRONT — full flood, resisting all urges to escape, staying to the end

JSON format:
{
  "levels": [
    {
      "number": 1,
      "name": "Approach",
      "cue_a": "...",
      "cue_b": "...",
      "cue_c": "..."
    },
    ...5 levels total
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
    console.error("Scenario generation error:", err?.message);
    res.status(500).json({ error: err?.message ?? "Generation failed" });
  }
});

export default router;
