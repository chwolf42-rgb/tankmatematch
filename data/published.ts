import { bindCatalog } from "../lib/checker";
import { toProfile } from "../lib/content-rows";
import { loadRemoteContent } from "../lib/load-remote-content";
import type { Species } from "../lib/types";
import { speciesNeeds as localSpeciesNeeds, type SpeciesNeeds } from "./needs";
import { pairingPages as localPairingPages, type PairingPage } from "./pairing-pages";
import { species as localSpecies } from "./species";

const remote = loadRemoteContent();

/** True only when a build actually read a non-empty species set from Supabase. */
export const usingRemoteContent = remote !== null;

export const species: Species[] = remote?.species ?? localSpecies;
export const pairingPages: PairingPage[] = remote?.pairingPages ?? localPairingPages;
export const speciesNeeds: SpeciesNeeds[] = remote?.speciesNeeds ?? localSpeciesNeeds;

if (remote) bindCatalog(remote.species.map(toProfile));

export function needsBySlug(slug: string): SpeciesNeeds | undefined {
  return speciesNeeds.find((entry) => entry.slug === slug);
}
