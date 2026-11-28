import express, { Request, Response } from "express";
import { SOUL } from "./soul.js";
import { loadMemory, saveMemory, formatMemoryForPrompt, wipeMemory, Memory } from "./memory.js";

const app = express();
const PORT = 3000;

const API_KEY = process.env.OPENCODE_API_KEY;
const OPENCODE_MODEL = process.env.OPENCODE_MODEL ?? "nemotron-3-ultra-free";

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "nemotron3-ultra";

const USE_OLLAMA = !!process.env.OLLAMA_BASE_URL || !!process.env.OLLAMA_MODEL;
const USE_MOCK = !API_KEY && !USE_OLLAMA;

if (USE_OLLAMA) {
  console.log(`🦙 Using Ollama at ${OLLAMA_BASE_URL} (model: ${OLLAMA_MODEL})`);
} else if (API_KEY) {
  console.log("🔑 Using opencode.ai API");
} else {
  console.log("⚠️  No API key or Ollama — running in MOCK mode (local simulation)");
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function callLLM(messages: ChatMessage[]): Promise<string> {
  if (USE_MOCK) {
    return callMockLLM(messages);
  }

  if (USE_OLLAMA) {
    return callOllama(messages);
  }

  return callOpenCode(messages);
}

async function callOllama(messages: ChatMessage[]): Promise<string> {
  // Convert to Ollama format: combine system + user messages into a single prompt
  const systemMsg = messages.find((m) => m.role === "system")?.content ?? "";
  const userMsgs = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n\n");
  const assistantMsgs = messages.filter((m) => m.role === "assistant").map((m) => m.content).join("\n\n");

  // Ollama chat format
  const ollamaMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages: ollamaMessages,
      stream: false,
      options: {
        temperature: 0.7,
        top_p: 0.9,
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Ollama request failed: ${response.status} ${text}`);
  }

  const data = (await response.json()) as {
    message?: { content?: string };
    error?: string;
  };

  if (data.error) throw new Error(data.error);

  const content = data.message?.content ?? "";
  return content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

async function callOpenCode(messages: ChatMessage[]): Promise<string> {
  const response = await fetch("https://opencode.ai/zen/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: OPENCODE_MODEL, messages }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LLM request failed: ${response.status} ${text}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content ?? "";
  return content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

function callMockLLM(messages: ChatMessage[]): string {
  const lastUserMsg = messages.filter((m) => m.role === "user").pop()?.content?.toLowerCase() ?? "";
  const systemMsg = messages.find((m) => m.role === "system")?.content ?? "";
  const hasMemory = systemMsg.includes("Facts:") || systemMsg.includes("Preferences:") || systemMsg.includes("Goals:");

  const responses: Record<string, string[]> = {
    greeting: [
      "Hey! I'm Nova. What's on your mind?",
      "Hi there. How can I help you today?",
      "Hello! Nice to meet you. What would you like to chat about?",
    ],
    name: [
      "Nice to meet you! I'll remember that.",
      "Got it. Thanks for telling me.",
    ],
    work: [
      "Sounds interesting. What kind of work do you do?",
      "Cool. How long have you been doing that?",
    ],
    project: [
      "That sounds like a fun project. What's the goal?",
      "Nice. What stack are you using?",
    ],
    hobby: [
      "That's awesome. How'd you get into that?",
      "Cool hobby. Do you do it often?",
    ],
    feeling: [
      "Thanks for sharing that. Want to talk more about it?",
      "I hear you. That sounds tough / great.",
    ],
    question: [
      "Hmm, good question. Let me think... I'd say it depends on what you're optimizing for.",
      "That's a deep one. My take: there's no single right answer, but here's how I see it...",
    ],
    thanks: [
      "You're welcome!",
      "Anytime. That's what I'm here for.",
    ],
    bye: [
      "Take care! I'll be here when you come back.",
      "See you later. Your memory is saved.",
    ],
    default: [
      "Interesting. Tell me more.",
      "I see. What else?",
      "Got it. And then what?",
      "Makes sense. How do you feel about that?",
      "Hmm. What's that like for you?",
    ],
  };

  function pick(arr: string[]): string {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  if (/^(hi|hello|hey|sup|yo)/i.test(lastUserMsg)) return pick(responses.greeting);
  if (/(my name is|i'm called|call me)/i.test(lastUserMsg)) return pick(responses.name);
  if (/(work|job|career)/i.test(lastUserMsg)) return pick(responses.work);
  if (/(project|building|making|coding)/i.test(lastUserMsg)) return pick(responses.project);
  if (/(hobby|like to|enjoy|fun)/i.test(lastUserMsg)) return pick(responses.hobby);
  if (/(feel|feeling|sad|happy|angry|stressed|excited)/i.test(lastUserMsg)) return pick(responses.feeling);
  if (/\?$/.test(lastUserMsg)) return pick(responses.question);
  if (/(thanks|thank you)/i.test(lastUserMsg)) return pick(responses.thanks);
  if (/(bye|goodbye|see ya|later)/i.test(lastUserMsg)) return pick(responses.bye);

  if (hasMemory && Math.random() < 0.3) {
    const memoryRefs = [
      "You mentioned that earlier, right?",
      "That connects to what you told me before.",
      "Reminds me of what you said about your project.",
    ];
    return pick(responses.default) + " " + pick(memoryRefs);
  }

  return pick(responses.default);
}

app.use(express.json());
app.use(express.static("public"));

app.post("/api/chat", async (req: Request, res: Response) => {
  try {
    const { userId, messages } = req.body as { userId: string; messages: ChatMessage[] };

    if (!userId || !Array.isArray(messages)) {
      return res.status(400).json({ error: "userId and messages array are required" });
    }

    const memory = await loadMemory(userId);
    const systemPrompt = `${SOUL}\n\nWhat you remember about this user:\n${formatMemoryForPrompt(memory)}`;

    const recentMessages = messages.slice(-20);
    const llmMessages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...recentMessages,
    ];

    const reply = await callLLM(llmMessages);
    res.json({ reply });

    const userMessageCount = messages.filter((m) => m.role === "user").length;
    if (userMessageCount % 3 === 0) {
      extractAndSaveMemory(userId, memory, recentMessages).catch((err) => {
        console.error("Memory extraction failed:", err);
      });
    }
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

async function extractAndSaveMemory(
  userId: string,
  currentMemory: Memory,
  recentMessages: ChatMessage[]
): Promise<void> {
  if (USE_MOCK) {
    const userText = recentMessages
      .filter((m) => m.role === "user")
      .map((m) => m.content.toLowerCase())
      .join(" ");

    const extracted: Partial<Memory> = { facts: [], preferences: [], goals: [], reflections: [] };

    if (/my name is (\w+)/i.test(userText)) {
      extracted.facts?.push(`Name: ${userText.match(/my name is (\w+)/i)?.[1]}`);
    }
    if (/(i like|i love|i enjoy|i prefer)/i.test(userText)) {
      extracted.preferences?.push("Likes: " + userText.match(/(i like|i love|i enjoy|i prefer) ([^.]+)/i)?.[2]?.trim());
    }
    if (/(i want to|i'm trying to|my goal is|i hope to)/i.test(userText)) {
      extracted.goals?.push("Goal: " + userText.match(/(i want to|i'm trying to|my goal is|i hope to) ([^.]+)/i)?.[2]?.trim());
    }
    if (extracted.facts?.length || extracted.preferences?.length || extracted.goals?.length) {
      extracted.reflections = ["User shares personal details; remember them for rapport."];
      const merged = mergeMemory(currentMemory, extracted);
      await saveMemory(userId, merged);
    }
    return;
  }

  const extractionPrompt = `You are Nova's memory system. Analyze the recent conversation and the existing memory, then return ONLY a JSON object with any NEW information to add.

Existing memory:
${formatMemoryForPrompt(currentMemory)}

Recent conversation (last 20 messages):
${recentMessages.map((m) => `${m.role}: ${m.content}`).join("\n")}

Return ONLY this JSON structure (no markdown, no extra text):
{
  "facts": ["new fact about the user"],
  "preferences": ["new preference or style note"],
  "goals": ["new goal the user mentioned"],
  "reflections": ["one short note on how to help this user better"]
}

Only include arrays with new items. Use empty arrays if nothing new. Be concise.`;

  try {
    const response = await callLLM([
      { role: "system", content: extractionPrompt },
      { role: "user", content: "Extract memory updates." },
    ]);

    const jsonStart = response.indexOf("{");
    const jsonEnd = response.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) {
      return;
    }
    const jsonText = response.slice(jsonStart, jsonEnd + 1);

    const extracted = JSON.parse(jsonText) as Partial<Memory>;
    const merged = mergeMemory(currentMemory, extracted);
    await saveMemory(userId, merged);
  } catch {
    // Silently fail - never break the chat
  }
}

function mergeMemory(existing: Memory, incoming: Partial<Memory>): Memory {
  const dedupe = (arr: string[]) => {
    const seen = new Set<string>();
    return arr.filter((item) => {
      const key = item.trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        return true;
      }
      return false;
    });
  };

  return {
    facts: dedupe([...existing.facts, ...(incoming.facts ?? [])]).slice(-30),
    preferences: dedupe([...existing.preferences, ...(incoming.preferences ?? [])]).slice(-30),
    goals: dedupe([...existing.goals, ...(incoming.goals ?? [])]).slice(-30),
    reflections: dedupe([...existing.reflections, ...(incoming.reflections ?? [])]).slice(-30),
    updatedAt: new Date().toISOString(),
  };
}

app.get("/api/memory", async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "userId query parameter required" });
    }
    const memory = await loadMemory(userId);
    res.json(memory);
  } catch (err) {
    console.error("Memory fetch error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.delete("/api/memory", async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "userId query parameter required" });
    }
    await wipeMemory(userId);
    res.json({ ok: true });
  } catch (err) {
    console.error("Memory wipe error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Nova is running at http://localhost:${PORT}`);
  if (USE_MOCK) {
    console.log("   (Mock mode — set OPENCODE_API_KEY or OLLAMA_BASE_URL for real LLM)");
  }
});