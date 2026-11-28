import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { speciesNeeds } from "../data/needs";
import { pairingPages } from "../data/pairing-pages";
import { species } from "../data/species";
import { renderSeedSql } from "../lib/content-seed";

const out = join("supabase", "seed", "tankmatematch.sql");
mkdirSync(dirname(out), { recursive: true });
const sql = renderSeedSql({ species, pairingPages, speciesNeeds });
writeFileSync(out, sql);
console.log(`Wrote ${out} (${sql.length} chars, ${species.length} species)`);
