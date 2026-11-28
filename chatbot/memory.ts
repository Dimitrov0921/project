import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");

export interface Memory {
  facts: string[];
  preferences: string[];
  goals: string[];
  reflections: string[];
  updatedAt: string;
}

const MAX_ITEMS = 30;

function sanitizeUserId(userId: string): string {
  return userId.replace(/[^a-zA-Z0-9-]/g, "");
}

function getMemoryPath(userId: string): string {
  const safeId = sanitizeUserId(userId);
  return join(DATA_DIR, `${safeId}.json`);
}

function emptyMemory(): Memory {
  return {
    facts: [],
    preferences: [],
    goals: [],
    reflections: [],
    updatedAt: new Date().toISOString(),
  };
}

function deduplicateAndCap(arr: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of arr) {
    const trimmed = item.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      result.push(trimmed);
    }
  }
  return result.slice(-MAX_ITEMS);
}

function mergeMemory(existing: Memory, incoming: Partial<Memory>): Memory {
  return {
    facts: deduplicateAndCap([...existing.facts, ...(incoming.facts ?? [])]),
    preferences: deduplicateAndCap([...existing.preferences, ...(incoming.preferences ?? [])]),
    goals: deduplicateAndCap([...existing.goals, ...(incoming.goals ?? [])]),
    reflections: deduplicateAndCap([...existing.reflections, ...(incoming.reflections ?? [])]),
    updatedAt: new Date().toISOString(),
  };
}

export async function loadMemory(userId: string): Promise<Memory> {
  const path = getMemoryPath(userId);
  try {
    const data = await readFile(path, "utf-8");
    const parsed = JSON.parse(data) as Memory;
    return {
      facts: Array.isArray(parsed.facts) ? parsed.facts : [],
      preferences: Array.isArray(parsed.preferences) ? parsed.preferences : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return emptyMemory();
    }
    throw err;
  }
}

export async function saveMemory(userId: string, memory: Memory): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const path = getMemoryPath(userId);
  await writeFile(path, JSON.stringify(memory, null, 2), "utf-8");
}

export function formatMemoryForPrompt(memory: Memory): string {
  const sections: string[] = [];
  if (memory.facts.length) sections.push(`Facts: ${memory.facts.join("; ")}`);
  if (memory.preferences.length) sections.push(`Preferences: ${memory.preferences.join("; ")}`);
  if (memory.goals.length) sections.push(`Goals: ${memory.goals.join("; ")}`);
  if (memory.reflections.length) sections.push(`Reflections: ${memory.reflections.join("; ")}`);
  return sections.length ? sections.join("\n") : "(nothing yet)";
}

export async function wipeMemory(userId: string): Promise<void> {
  const path = getMemoryPath(userId);
  try {
    await writeFile(path, JSON.stringify(emptyMemory(), null, 2), "utf-8");
  } catch {
    // ignore
  }
}