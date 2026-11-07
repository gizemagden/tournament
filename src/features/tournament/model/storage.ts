import { DEFAULT_CONFIG, DEFAULT_SCHEDULE, createTournament } from "./core.ts";
import type { Tournament } from "./types.ts";

const LIST_KEY = "bracket-studio:tournaments:v2";

export function loadTournaments(): Tournament[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Tournament[];
    return Array.isArray(parsed) ? parsed.filter((t) => t && t.v === 2) : [];
  } catch {
    return [];
  }
}

export function saveTournaments(list: Tournament[]): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: the app still works for this session */
  }
}

function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromB64Url(value: string): Uint8Array {
  const n = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(n + "=".repeat((4 - (n.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const buf = new Uint8Array(data).buffer as ArrayBuffer;
  const out = new Blob([buf]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Share links carry the whole tournament, deflated when the browser supports it. */
export async function encodeTournament(t: Tournament): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(t));
  if (typeof CompressionStream !== "undefined") {
    try {
      return "z" + toB64Url(await pipe(bytes, new CompressionStream("deflate-raw")));
    } catch {
      /* fall through */
    }
  }
  return "p" + toB64Url(bytes);
}

interface LegacyMatch {
  teamA: string | null;
  teamB: string | null;
  score: { a: number | null; b: number | null };
  winner: string | null;
}

interface LegacyBracket {
  name: string;
  rounds: Array<{ matches: LegacyMatch[] }>;
}

function fromLegacy(old: LegacyBracket): Tournament | null {
  const first = old.rounds?.[0]?.matches;
  if (!first || first.length === 0) return null;
  const teams: Array<{ name: string }> = [];
  // seed order for a 16 team bracket is not recoverable; keep pairing order
  for (const m of first) {
    if (m.teamA) teams.push({ name: m.teamA });
    if (m.teamB) teams.push({ name: m.teamB });
  }
  return createTournament({
    name: old.name || "Imported bracket",
    teams,
    config: { ...DEFAULT_CONFIG, format: "single" },
    schedule: DEFAULT_SCHEDULE,
  });
}

export async function decodeTournament(value: string | null): Promise<Tournament | null> {
  if (!value) return null;
  try {
    let json: string;
    const tag = value[0];
    if (tag === "z") {
      json = new TextDecoder().decode(await pipe(fromB64Url(value.slice(1)), new DecompressionStream("deflate-raw")));
    } else if (tag === "p") {
      json = new TextDecoder().decode(fromB64Url(value.slice(1)));
    } else {
      json = new TextDecoder().decode(fromB64Url(value)); // legacy v1 links
    }
    const parsed = JSON.parse(json) as Tournament | LegacyBracket;
    if ((parsed as Tournament).v === 2) return parsed as Tournament;
    return fromLegacy(parsed as LegacyBracket);
  } catch {
    return null;
  }
}
