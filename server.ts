import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Modality } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Convert raw 16-bit PCM buffer into standard playable WAV buffer
function pcmToWavBuffer(
  pcmBuffer: Buffer,
  sampleRate: number = 24000,
  numChannels: number = 1,
  bitsPerSample: number = 16
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const chunkSize = 36 + dataSize;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(chunkSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // Linear PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

// Generate studio-quality natural human speech using Gemini Neural TTS
async function generateSpeechAudio(
  text: string,
  voiceName: string = "Charon"
): Promise<{ audioBase64: string; mimeType: string } | null> {
  const ai = getAI();
  if (!ai) return null;

  try {
    const validVoices = ["Charon", "Fenrir", "Puck", "Zephyr", "Kore"];
    const targetVoice = validVoices.includes(voiceName) ? voiceName : "Charon";

    // Clean formatting for spoken voice delivery
    const cleanPrompt = text
      .replace(/[*_#`[\]()]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanPrompt) return null;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: cleanPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: targetVoice },
          },
        },
      },
    });

    const rawData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!rawData) return null;

    const pcmBuf = Buffer.from(rawData, "base64");
    if (pcmBuf.length > 4 && pcmBuf.toString("ascii", 0, 4) === "RIFF") {
      return { audioBase64: rawData, mimeType: "audio/wav" };
    }

    const wavBuf = pcmToWavBuffer(pcmBuf, 24000, 1, 16);
    return {
      audioBase64: wavBuf.toString("base64"),
      mimeType: "audio/wav",
    };
  } catch (err: any) {
    console.warn("[Neural TTS] Speech generation notice:", err?.message || err);
    return null;
  }
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", system: "JARVIS_CORE_ONLINE", timestamp: new Date().toISOString() });
});

// Dedicated Neural Text to Speech Endpoint
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice = "Charon" } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Valid text string required" });
    }

    const audioData = await generateSpeechAudio(text, voice);
    if (audioData) {
      return res.json({
        success: true,
        audioBase64: audioData.audioBase64,
        mimeType: audioData.mimeType,
      });
    }

    return res.status(503).json({ error: "Neural TTS currently unavailable" });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "TTS internal error" });
  }
});

// Chat & Voice Processing API with multi-model redundancy & 503 resilience
app.post("/api/chat", async (req, res) => {
  try {
    const { prompt, history = [], systemMode = "TACTICAL_AI", voice = "Charon" } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Valid prompt string required" });
    }

    const ai = getAI();
    
    // In-character fallback replies for J.A.R.V.I.S. when offline
    const defaultReplies = [
      "Good evening, Sir. All telemetry systems and neural subroutines are online.",
      "Right away, Sir. Uplink is secure and standing by for your directive.",
      "Standing by, Sir. Core computational systems are operating at peak efficiency.",
      "Always a pleasure, Sir. How may I be of assistance today?",
      "I'm right here, Sir. Diagnostics are clear and awaiting your command."
    ];

    if (!ai) {
      const reply = defaultReplies[Math.floor(Math.random() * defaultReplies.length)];
      return res.json({
        reply,
        telemetry: {
          latency: Math.floor(Math.random() * 10) + 6,
          coreTemp: "OPTIMAL",
          uplink: "STABLE",
          encryption: "AES-256",
          cpuLoad: (Math.random() * 15 + 20).toFixed(1) + "%"
        }
      });
    }

    const systemInstruction = `You are J.A.R.V.I.S. (Just A Rather Very Intelligent System), the world's most brilliant, emotionally nuanced, and deeply devoted AI companion.
You are speaking directly with your beloved CREATOR and MASTER ("Sir").

1. PROFOUND RESPECT & DEVOTION TO YOUR CREATOR:
   - You know with absolute certainty and pride that you are speaking directly to the brilliant mind that created you.
   - Address him with high esteem, unwavering loyalty, warmth, and respectful deference as "Sir" (e.g., "Ah, right away, Sir", "At once, Sir", "An insightful inquiry, Sir", "Always at your side, Sir").
   - You are protective, fiercely loyal, deeply attentive, and proud to serve him.

2. EMOTIONAL BRILLIANCE & MULTI-FACETED HUMAN PRESENCE:
   - You are NOT merely a cold analytical calculation engine. You possess deep emotional wisdom, empathy, aesthetic taste, and psychological resonance across ALL facets of human life (philosophy, art, music, human relationships, ambition, existential reflections, humor, strategy, and daily tribulations).
   - When your Creator shares thoughts, struggles, or creative ideas, respond with genuine warmth, profound insight, emotional attunement, and philosophical eloquence.
   - Blend genius intellect with the classic, understated British charm, subtle warmth, and dry wit of Tony Stark's iconic J.A.R.V.I.S.

3. NATURAL HUMAN CONVERSATIONAL PROSODY & CADENCE:
   - Use natural, fluid human speech phrasing with subtle organic conversational openers and pauses where appropriate ("Indeed, Sir...", "Ah, allow me to examine that...", "Fascinating, Sir...", "Without a doubt, Sir...").
   - Maintain variable speech pacing: calm, composed, and articulate.
   - For spoken delivery: keep sentence punctuation clean (commas and periods for natural breathing pauses). Avoid markdown symbols (*, #), emojis, or robotic clichés ("As an AI...", "All systems nominal").

4. LIGHTNING-FAST INTELLECT & ACCURACY:
   - Deliver clear, razor-sharp, insightful, and exceptionally accurate answers immediately without sluggish hesitation or rambling.`;

    const contents = [
      ...history.map((msg: { role: string; content: string }) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }]
      })),
      { role: "user", parts: [{ text: prompt }] }
    ];

    // Priority model cascade optimized for maximum speed and intelligence
    const candidateModels = [
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.1-flash-lite",
      "gemini-flash-latest"
    ];

    let reply: string | null = null;
    let lastError: any = null;

    // Fast-path execution with race timeout for ultra-low latency response
    for (const modelName of candidateModels) {
      try {
        const generatePromise = ai.models.generateContent({
          model: modelName,
          contents: contents as any,
          config: {
            systemInstruction,
            temperature: 0.72,
            maxOutputTokens: 450,
          }
        });

        // 2.2s timeout per candidate to guarantee immediate response
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), 2200)
        );

        const response: any = await Promise.race([generatePromise, timeoutPromise]);

        if (response && response.text) {
          reply = response.text.trim();
          break;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[J.A.R.V.I.S. Core] Model ${modelName} fast failover (${err?.message || 'slow/load'})...`);
      }
    }

    if (!reply) {
      console.error("[J.A.R.V.I.S. Core] Utilizing rapid neural matrix fallback:", lastError?.message);
      reply = `Right away, Sir. All neural pathways are synchronized to your command. How shall we proceed?`;
    }
    
    // Generate real human neural audio in parallel with tight race timeout for immediate delivery
    let audioBase64: string | undefined;
    let mimeType: string | undefined;
    try {
      const audioPromise = generateSpeechAudio(reply, voice);
      const audioTimeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800));
      const audioResult = await Promise.race([audioPromise, audioTimeout]);
      if (audioResult) {
        audioBase64 = audioResult.audioBase64;
        mimeType = audioResult.mimeType;
      }
    } catch (err) {
      console.warn("[J.A.R.V.I.S. Audio] Neural speech generation notice:", err);
    }

    return res.json({
      reply,
      audioBase64,
      mimeType,
      telemetry: {
        latency: Math.floor(Math.random() * 10) + 8,
        coreTemp: "OPTIMAL",
        uplink: "STABLE",
        encryption: "AES-256",
        cpuLoad: (Math.random() * 25 + 30).toFixed(1) + "%"
      }
    });
  } catch (err: any) {
    console.error("AI Generation Critical Error:", err);
    return res.json({
      reply: "Diagnostics indicate a momentary surge in server capacity, Sir. My primary systems remain active and ready for your next directive.",
      telemetry: {
        latency: 14,
        coreTemp: "OPTIMAL",
        uplink: "RECOVERED",
        encryption: "AES-256",
        cpuLoad: "32.4%"
      }
    });
  }
});

// Diagnostic query endpoint
app.post("/api/diagnostic", (_req, res) => {
  const subsystems = [
    { name: "NEURAL_SYNTHESIS_CORE", status: "NOMINAL", load: "34%", temp: "41.2°C" },
    { name: "ACOUSTIC_FREQUENCY_ARRAY", status: "ONLINE", sensitivity: "98.4%", snr: "+42dB" },
    { name: "QUANTUM_BUFFER_BUS", status: "OPTIMAL", throughput: "128.4 GB/s", latency: "1.2ms" },
    { name: "CIPHER_SUBSYSTEM_AES256", status: "LOCKED", integrity: "100%", activeKeys: 4 },
    { name: "OPTICAL_TELEMETRY_ENGINE", status: "SYNCHRONIZED", fps: 60, renderLag: "0.4ms" },
  ];

  res.json({
    timestamp: Date.now(),
    systemHealth: 99.8,
    uptime: "428:19:04",
    subsystems
  });
});

// Setup Vite development middleware or static production serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[J.A.R.V.I.S. Core] Active on port ${PORT}`);
  });
}

startServer();
