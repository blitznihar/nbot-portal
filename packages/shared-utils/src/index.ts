import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentName } from "@agent-portal/shared-types";

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function requireNumberEnv(name: string): number {
  const value = Number.parseInt(requireEnv(name), 10);
  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }
  return value;
}

export function healthResponse(service: AgentName | "api-gateway" | "web-portal") {
  return {
    service,
    status: "ok" as const,
    version: "0.1.0",
    timestamp: new Date().toISOString()
  };
}

export function extractPolicyNumber(text: string): string | undefined {
  return text.match(/\b(?:(?:NB|IF)\d{4}|L\d{9})\b/i)?.[0]?.toUpperCase();
}

export async function readJsonFile<T>(filePath: string): Promise<T> {
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

export async function readSeedJson<T>(seedDir: string, fileName: string): Promise<T> {
  return readJsonFile<T>(join(seedDir, fileName));
}

export function source(system: string, detail: { collection?: string; table?: string; recordId?: string; url?: string }) {
  return { system, ...detail };
}
