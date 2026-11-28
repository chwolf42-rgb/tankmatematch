import { createClient } from "@supabase/supabase-js";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "").trim();

function finish(value) {
  process.stdout.write(JSON.stringify(value));
}

if (!url || !anonKey) {
  finish(null);
  process.exit(0);
}

const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 8000);

try {
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: controller.signal }),
    },
  });
  const db = client.schema("tankmatematch");

  async function readTable(table) {
    const pageSize = 1000;
    const records = [];
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await db
        .from(table)
        .select("record")
        .order("position", { ascending: true })
        .order("slug", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error) throw new Error("content read failed");
      const rows = data ?? [];
      for (const row of rows) records.push(row.record);
      if (rows.length < pageSize) return records;
    }
  }

  const species = await readTable("species");
  if (species.length === 0) {
    finish(null);
    process.exit(0);
  }
  const pairingPages = await readTable("pairing_pages");
  const speciesNeeds = await readTable("species_needs");
  finish({ species, pairingPages, speciesNeeds });
} catch {
  finish(null);
} finally {
  clearTimeout(timer);
}
