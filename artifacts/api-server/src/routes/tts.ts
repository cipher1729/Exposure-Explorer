import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.get("/tts", async (req, res) => {
  const { text, voice = "nova" } = req.query as { text?: string; voice?: string };

  if (!text) {
    res.status(400).json({ error: "text is required" });
    return;
  }

  try {
    const response = await openai.audio.speech.create({
      model: "tts-1",
      voice: voice as "nova" | "alloy" | "echo" | "fable" | "onyx" | "shimmer",
      input: text,
    });

    const buffer = Buffer.from(await response.arrayBuffer());
    res.set("Content-Type", "audio/mpeg");
    res.set("Content-Length", buffer.length.toString());
    res.set("Cache-Control", "public, max-age=3600");
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? "TTS failed" });
  }
});

export default router;
