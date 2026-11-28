import { execFileSync } from "node:child_process";
import { join } from "node:path";
import type { SpeciesNeeds } from "../data/needs";
import type { PairingPage } from "../data/pairing-pages";
import { needsFromRow, pairingFromRow, speciesFromRow } from "./content-rows";
import type { Species } from "./types";

export interface RemoteContent {
  species: Species[];
  pairingPages: PairingPage[];
  speciesNeeds: SpeciesNeeds[];
}

/**
 * Build-time content credentials.
 * Either the public pair (also used for optional email sign-in) or the server pair is enough.
 * Missing values mean "use the TypeScript files". The key is never logged.
 */
export function contentDatabaseEnv(): { url: string; anonKey: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "").trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/**
 * Reads published content from schema tankmatematch.
 * Returns null when the env is unset, the request fails, or species comes back empty.
 * Callers keep the local TypeScript data in that case. This function does not throw.
 * The read is synchronous because the static export and the test runner both import it at load.
 * With the env unset it does not spawn a process and does not open a connection.
 */
export function loadRemoteContent(): RemoteContent | null {
  if (!contentDatabaseEnv()) return null;
  try {
    const stdout = execFileSync(process.execPath, [join(process.cwd(), "scripts", "read-remote-content.mjs")], {
      encoding: "utf8",
      timeout: 9000,
      maxBuffer: 32 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const parsed = JSON.parse(stdout) as {
      species?: unknown[];
      pairingPages?: unknown[];
      speciesNeeds?: unknown[];
    } | null;
    if (!parsed || !Array.isArray(parsed.species) || parsed.species.length === 0) return null;
    return {
      species: parsed.species.map(speciesFromRow),
      pairingPages: (parsed.pairingPages ?? []).map(pairingFromRow),
      speciesNeeds: (parsed.speciesNeeds ?? []).map(needsFromRow),
    };
  } catch {
    return null;
  }
}
