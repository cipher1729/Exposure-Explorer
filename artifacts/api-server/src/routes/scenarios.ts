import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.post("/generate-scenarios", async (req, res) => {
  const { situation, details, worstCase, fears, avoidances } = req.body as {
    situation: string;
    details?: string;
    worstCase?: string;
    fears: string[];
    avoidances: string[];
  };

  if (!situation) {
    res.status(400).json({ error: "situation is required" });
    return;
  }

  const fearsText = fears.length > 0 ? fears.join(", ") : "the feared outcome";
  const avoidText = avoidances.length > 0 ? avoidances.join(", ") : "avoiding the situation";
  const detailsBlock = details?.trim()
    ? `\nUser's description of what's happening:\n"${details.trim()}"`
    : "";
  const worstCaseBlock = worstCase?.trim()
    ? `\nUser's stated worst-case outcome:\n"${worstCase.trim()}"`
    : "";

  const systemPrompt = `You are a clinical exposure therapy assistant. Your job is to write vivid, second-person present-tense narration scripts for imaginal exposure sessions.

Critical rules:
- Use ONLY the specific details the user has provided — real numbers, real timelines, real people, real apps, real consequences they mentioned
- Write in second person present tense ("You open the app. You see…")
- Do NOT use generic anxiety language like "you feel anxious" or "you are nervous" — describe the SCENE and let the emotion emerge from the details
- Every cue must contain a specific sensory or situational detail from the user's context — nothing generic
- Each level escalates in emotional intensity and specificity
- Each cue is 2-4 sentences max — short enough to be spoken aloud in ~15 seconds
- The final level should feel like the full weight of the catastrophe landing, not a pep talk

Respond with valid JSON only — no markdown, no explanation.`;

  const userPrompt = `Situation: "${situation}"
Primary fears: ${fearsText}
Avoidance behaviors: ${avoidText}${detailsBlock}${worstCaseBlock}

Write a 5-level imaginal exposure script. Each level has a name and 3 voice cues (cue_a, cue_b, cue_c spoken 20 seconds apart within that level).

Level themes:
1. APPROACH — the situation is just beginning; the first signs of dread appear; nothing has gone wrong yet but the threat is visible
2. ACKNOWLEDGE — the feared thing is becoming undeniably real; name it directly; the body is responding
3. INHABIT — fully inside the worst moment; concrete consequences unfolding; resist all urge to escape the scene
4. CHALLENGE — at the absolute peak; the catastrophe is happening; feel the full weight without flinching
5. CONFRONT — the flood; everything they feared has materialized; sit in the ruins; resist the urge to fix or escape

Each cue must reference something SPECIFIC from the user's details (a number, a date, a platform, a person, a dollar amount, a physical sensation tied to their exact situation).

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
    ... 5 levels total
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
