import { mkdirSync, writeFileSync } from "node:fs";
import { profiles } from "../data/profiles";
import { species, usingRemoteContent } from "../data/published";
import { toClientProfile, toPickerAnimal } from "../lib/client-catalog";
import { toProfile } from "../lib/content-rows";

const catalog = usingRemoteContent ? species.map(toProfile) : profiles;
mkdirSync("public", { recursive: true });
writeFileSync("public/checker-catalog.json", JSON.stringify(catalog.map(toClientProfile)));
writeFileSync("public/picker.json", JSON.stringify(catalog.map(toPickerAnimal)));
console.log(`Wrote picker.json and checker-catalog.json for ${catalog.length} animals`);
