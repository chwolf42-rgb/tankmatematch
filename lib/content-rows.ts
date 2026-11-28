import type { SpeciesNeeds } from "../data/needs";
import type { PairingPage } from "../data/pairing-pages";
import type { AnimalKind, Species, SpeciesProfile } from "./types";

/** Published content lives only in this schema. Saved tanks stay in public. */
export const CONTENT_SCHEMA = "tankmatematch";

export type RuleKind = "incompatible" | "caution" | "endorsed";

export interface CompatibilityRule {
  speciesSlug: string;
  otherSlug: string;
  ruleKind: RuleKind;
  verdict: string | null;
  summary: string | null;
  detail: string | null;
  note: string | null;
}

export function animalKind(animal: Species): AnimalKind {
  return animal.kind ?? "fish";
}

/** Checker input. Essays stay on the species record and off the browser catalog. */
export function toProfile(animal: Species): SpeciesProfile {
  const { lede, husbandry, tankMateIntro, faqs, ...profile } = animal;
  void lede;
  void husbandry;
  void tankMateIntro;
  void faqs;
  return profile;
}

/** Normalized pair rows. The species record remains the source of the same facts. */
export function rulesFromSpecies(species: Species[]): CompatibilityRule[] {
  const rules: CompatibilityRule[] = [];
  for (const animal of species) {
    for (const item of animal.incompatibleWith) {
      rules.push({
        speciesSlug: animal.slug,
        otherSlug: item.slug,
        ruleKind: "incompatible",
        verdict: item.verdict,
        summary: item.summary,
        detail: item.detail,
        note: null,
      });
    }
    for (const item of animal.cautionWith) {
      rules.push({
        speciesSlug: animal.slug,
        otherSlug: item.slug,
        ruleKind: "caution",
        verdict: item.verdict,
        summary: item.summary,
        detail: item.detail,
        note: null,
      });
    }
    for (const item of animal.endorsedWith) {
      rules.push({
        speciesSlug: animal.slug,
        otherSlug: item.slug,
        ruleKind: "endorsed",
        verdict: null,
        summary: null,
        detail: null,
        note: item.note,
      });
    }
  }
  return rules;
}

function asRecord(record: unknown, label: string): Record<string, unknown> {
  const value = typeof record === "string" ? (JSON.parse(record) as unknown) : record;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} record is not an object`);
  }
  if (typeof (value as { slug?: unknown }).slug !== "string" || (value as { slug: string }).slug.length === 0) {
    throw new Error(`${label} record is missing a slug`);
  }
  return value as Record<string, unknown>;
}

export function speciesFromRow(record: unknown): Species {
  return asRecord(record, "species") as unknown as Species;
}

export function pairingFromRow(record: unknown): PairingPage {
  return asRecord(record, "pairing") as unknown as PairingPage;
}

export function needsFromRow(record: unknown): SpeciesNeeds {
  return asRecord(record, "needs") as unknown as SpeciesNeeds;
}
