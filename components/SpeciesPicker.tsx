"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { MAX_SPECIES, speciesSelectionStatus, type SpeciesChipStatus } from "@/lib/checker";
import type { PickerAnimal } from "@/lib/client-catalog";
import { buildSpeciesPresets, presetChoiceLabels, type SpeciesPreset } from "@/lib/presets";
import { MIN_SPECIES_QUERY, searchSpecies } from "@/lib/species-search";
import type { SpeciesProfile } from "@/lib/types";

const BROWSE_PAGE = 40;

const TEMPERAMENTS = [
  { id: "all", label: "All temperaments" },
  { id: "peaceful", label: "Peaceful" },
  { id: "semi-aggressive", label: "Semi-aggressive" },
] as const;

const KINDS = [
  { id: "all", label: "All animals" },
  { id: "fish", label: "Fish" },
  { id: "shrimp", label: "Shrimp" },
  { id: "snail", label: "Snails" },
  { id: "crayfish", label: "Crayfish" },
  { id: "other-invertebrate", label: "Other invertebrates" },
] as const;

const CHIP_STATUS: Record<SpeciesChipStatus, { label: string; className: string }> = {
  neutral: { label: "", className: "border-teal-200 bg-foam text-deep" },
  compatible: { label: "Compatible", className: "border-emerald-800 bg-emerald-50 text-emerald-950" },
  "works-if": { label: "Works if", className: "border-sky-800 bg-sky-50 text-sky-950" },
  caution: { label: "Caution", className: "border-amber-800 bg-amber-50 text-amber-950" },
  incompatible: { label: "Not compatible", className: "border-red-800 bg-red-50 text-red-950" },
};

export function SpeciesPicker({
  slugs,
  tankGallons,
  limitNote,
  picker,
  catalog,
  onEngage,
  onAdd,
  onRemove,
  onReplace,
  onClear,
}: {
  slugs: string[];
  tankGallons: number | null;
  limitNote: string;
  picker: PickerAnimal[];
  catalog: SpeciesProfile[] | null;
  onEngage?: () => void;
  onAdd: (slug: string) => void;
  onRemove: (slug: string) => void;
  onReplace: (slugs: string[], gallons: number | null) => void;
  onClear: () => void;
}) {
  const helpId = useId();
  const listId = useId();
  const inputId = useId();
  const familyId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [browse, setBrowse] = useState(false);
  const [temperament, setTemperament] = useState<(typeof TEMPERAMENTS)[number]["id"]>("all");
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
  const [family, setFamily] = useState("all");
  const [browseCount, setBrowseCount] = useState(BROWSE_PAGE);
  const presets = useMemo(() => (catalog ? buildSpeciesPresets(catalog) : []), [catalog]);
  const [pendingPreset, setPendingPreset] = useState<string | null>(null);
  const families = useMemo(
    () => [...new Set(picker.map((animal) => animal.family))].sort((a, b) => a.localeCompare(b)),
    [picker],
  );
  const selected = slugs.flatMap((slug) => {
    const animal = picker.find((item) => item.slug === slug);
    return animal ? [animal] : [];
  });
  const trimmedQuery = query.trim();
  const showList = trimmedQuery.length >= MIN_SPECIES_QUERY;
  const options = useMemo(
    () => (showList ? searchSpecies(trimmedQuery, picker, slugs) : []),
    [showList, trimmedQuery, slugs, picker],
  );
  const activeIndex = options.length === 0 ? 0 : Math.min(active, options.length - 1);
  const visible = useMemo(() => {
    return picker
      .filter((animal) => (kind === "all" ? true : animal.kind === kind))
      .filter((animal) => (temperament === "all" ? true : animal.temperament === temperament))
      .filter((animal) => (family === "all" ? true : animal.family === family))
      .slice()
      .sort((a, b) => a.commonName.localeCompare(b.commonName, "en"));
  }, [picker, temperament, family, kind]);
  const shown = visible.slice(0, browseCount);

  function applyPreset(slugsNext: string[], gallons: number | null) {
    setQuery("");
    setActive(0);
    onReplace(slugsNext, gallons);
  }

  useEffect(() => {
    if (!pendingPreset || catalog === null) return;
    const preset = presets.find((item) => item.id === pendingPreset);
    setPendingPreset(null);
    if (!preset) return;
    setQuery("");
    setActive(0);
    onReplace(preset.slugs, preset.gallons);
  }, [pendingPreset, catalog, presets, onReplace]);

  function presetPressed(preset: SpeciesPreset): boolean {
    if (preset.gallons !== tankGallons) return false;
    if (preset.slugs.length !== slugs.length) return false;
    return preset.slugs.every((slug) => slugs.includes(slug));
  }

  function showSpeciesReason(slug: string) {
    const node = document.getElementById(`pair-reason-${slug}`) ?? document.getElementById("checker-result");
    if (!node) return;
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
    node.scrollIntoView({ behavior: "smooth", block: "start" });
    node.focus({ preventScroll: true });
  }

  return (
    <div className="min-w-0 max-w-full">
      <h2 className="text-base font-semibold text-slate-900">1. Add fish</h2>
      <p className="mt-1 text-sm font-medium text-slate-800">How to build a tank: add fish, pick a size, then save.</p>
      <p id={helpId} className="mt-1 text-sm text-slate-600">
        Tap a starter tank or search to add fish. Type 3 letters of a common or scientific name.
      </p>
      <ul className="mt-3 flex max-w-full flex-wrap gap-2" aria-label="Preset tanks">
        {presetChoiceLabels().map((choice) => {
          const preset = presets.find((item) => item.id === choice.id);
          const pressed = preset ? presetPressed(preset) : false;
          return (
            <li key={choice.id} className="max-w-full">
              <button
                type="button"
                aria-pressed={pressed}
                className={`inline-flex min-h-11 max-w-full touch-manipulation items-center whitespace-normal rounded-xl border px-3 py-2 text-left text-sm font-semibold ${
                  pressed ? "border-deep bg-deep text-white" : "border-slate-300 bg-white text-slate-900"
                }`}
                onClick={() => {
                  if (preset) {
                    applyPreset(preset.slugs, preset.gallons);
                    return;
                  }
                  onEngage?.();
                  setPendingPreset(choice.id);
                }}
              >
                Load: {choice.label}
                {preset ? <span className="sr-only">. {preset.detail}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>

      <label htmlFor={inputId} className="mb-1.5 mt-3 block text-sm font-semibold text-slate-800">
        Search species
      </label>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={showList && options.length > 0}
        aria-controls={showList && options.length > 0 ? listId : undefined}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-describedby={helpId}
        aria-activedescendant={showList && options[activeIndex] ? `${listId}-${options[activeIndex].slug}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        value={query}
        placeholder="Type 3 or more letters"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-lg text-slate-900 placeholder:text-slate-500"
        onFocus={() => onEngage?.()}
        onChange={(event) => {
          onEngage?.();
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setQuery("");
            setActive(0);
            return;
          }
          if (!showList) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((current) => Math.min(current + 1, Math.max(options.length - 1, 0)));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((current) => Math.max(current - 1, 0));
          } else if (event.key === "Enter" && options[activeIndex]) {
            event.preventDefault();
            onAdd(options[activeIndex].slug);
            setQuery("");
            setActive(0);
          }
        }}
      />
      {trimmedQuery.length > 0 && trimmedQuery.length < MIN_SPECIES_QUERY ? (
        <p className="mt-2 text-sm text-slate-600">Type {MIN_SPECIES_QUERY} letters to see fish you can add.</p>
      ) : null}
      {showList && options.length === 0 ? (
        <p role="status" className="mt-2 text-sm text-slate-600">
          No match in this list of {picker.length} species. Type another common or scientific name, or tap a starter tank.
        </p>
      ) : null}
      {showList && options.length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matching species"
          className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white text-slate-900"
        >
          {options.map((animal, index) => (
            <li key={animal.slug} role="presentation" className="border-t border-slate-100 first:border-t-0">
              <button
                type="button"
                role="option"
                id={`${listId}-${animal.slug}`}
                aria-selected={index === activeIndex}
                className={`flex min-h-11 w-full min-w-0 max-w-full touch-manipulation items-center justify-between gap-3 px-3 py-2 text-left ${
                  index === activeIndex ? "bg-foam" : "bg-white"
                }`}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onAdd(animal.slug);
                  setQuery("");
                  setActive(0);
                }}
              >
                <span className="min-w-0">
                  <span className="block break-words font-semibold text-slate-900">{animal.commonName}</span>
                  <span className="block break-words text-sm italic text-slate-600">
                    {animal.scientificName}
                    {"kind" in animal && animal.kind && animal.kind !== "fish" ? ` · ${animal.kind.replace("-", " ")}` : ""}
                  </span>
                </span>
                <span className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-deep px-3 text-sm font-semibold text-white">
                  + Add
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <ul className="mt-3 flex max-w-full flex-wrap gap-2" aria-label="Selected species">
        {selected.map((animal) => {
          const status = catalog ? speciesSelectionStatus(animal.slug, slugs, tankGallons, catalog) : "neutral";
          const tone = CHIP_STATUS[status];
          return (
            <li
              key={animal.slug}
              className={`flex max-w-full flex-wrap items-center gap-1 rounded-2xl border py-1 pl-2 pr-1 text-sm font-semibold ${tone.className}`}
            >
              <button
                type="button"
                className="inline-flex min-h-11 min-w-0 max-w-full touch-manipulation items-center break-words px-2 text-left underline decoration-current/40 underline-offset-2"
                onClick={() => showSpeciesReason(animal.slug)}
              >
                {animal.commonName}
              </button>
              {tone.label ? (
                <span className="inline-flex items-center rounded-md border border-current bg-white px-2 py-1 text-xs font-bold uppercase tracking-wide">
                  {tone.label}
                </span>
              ) : null}
              <button
                type="button"
                aria-label={`Remove ${animal.commonName}`}
                className="inline-flex min-h-11 touch-manipulation items-center justify-center rounded-lg border border-current bg-white px-3 text-sm font-semibold text-slate-900"
                onClick={() => onRemove(animal.slug)}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
      {selected.length > 0 ? (
        <p className="mt-2 text-sm text-slate-700">Tap a name to jump to its result. Remove takes that animal off the tank.</p>
      ) : null}
      {selected.length > 1 ? (
        <p className="mt-2 text-sm text-slate-700">
          Each word is this animal against the others selected, plus its own published tank minimum. A compatible chip
          is not a stocking approval for the whole tank. The result below names the reason.
        </p>
      ) : selected.some((animal) => (catalog ? speciesSelectionStatus(animal.slug, slugs, tankGallons, catalog) : "neutral") !== "neutral") ? (
        <p className="mt-2 text-sm text-slate-700">
          The word on the chip is this animal against its published tank minimum. The result below names the reason.
        </p>
      ) : null}
      {limitNote ? <p className="mt-2 text-sm text-amber-900">{limitNote}</p> : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          aria-expanded={browse}
          className="inline-flex min-h-11 touch-manipulation items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800"
          onClick={() => {
            onEngage?.();
            setBrowse((open) => !open);
          }}
        >
          {browse ? "Hide species list" : "Browse all species"}
        </button>
        <button
          type="button"
          className="inline-flex min-h-11 touch-manipulation items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={slugs.length === 0}
          onClick={onClear}
        >
          Clear all
        </button>
      </div>
      {browse ? (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by animal kind">
            {KINDS.map((option) => {
              const pressed = kind === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={pressed}
                  className={`inline-flex min-h-11 touch-manipulation items-center rounded-lg border px-3 text-sm font-semibold ${
                    pressed ? "border-deep bg-deep text-white" : "border-slate-300 bg-white text-slate-800"
                  }`}
                  onClick={() => setKind(option.id)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by temperament">
            {TEMPERAMENTS.map((option) => {
              const pressed = temperament === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={pressed}
                  className={`inline-flex min-h-11 touch-manipulation items-center rounded-lg border px-3 text-sm font-semibold ${
                    pressed ? "border-deep bg-deep text-white" : "border-slate-300 bg-white text-slate-800"
                  }`}
                  onClick={() => setTemperament(option.id)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <label htmlFor={familyId} className="mt-3 block text-sm font-semibold text-slate-800">
            Family
          </label>
          <select
            id={familyId}
            value={family}
            onChange={(event) => setFamily(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base text-slate-900"
          >
            <option value="all">All families</option>
            {families.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <p className="mt-3 text-sm text-slate-600">
            {visible.length} of {picker.length}. The checker holds {MAX_SPECIES} at a time.
          </p>
          <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto" aria-label="All species">
            {shown.map((animal) => (
              <SpeciesCheck key={animal.slug} animal={animal} checked={slugs.includes(animal.slug)} onAdd={onAdd} onRemove={onRemove} />
            ))}
          </ul>
          {shown.length < visible.length ? (
            <button
              type="button"
              className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-teal-800"
              onClick={() => setBrowseCount((count) => count + BROWSE_PAGE)}
            >
              Show {Math.min(BROWSE_PAGE, visible.length - shown.length)} more
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function SpeciesCheck({
  animal,
  checked,
  onAdd,
  onRemove,
}: {
  animal: PickerAnimal;
  checked: boolean;
  onAdd: (slug: string) => void;
  onRemove: (slug: string) => void;
}) {
  const id = useId();
  return (
    <li>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-white px-2 text-sm">
        <input
          id={id}
          type="checkbox"
          className="size-5 shrink-0 accent-teal-800"
          checked={checked}
          onChange={() => (checked ? onRemove(animal.slug) : onAdd(animal.slug))}
        />
        <span>
          <span className="font-semibold text-slate-900">{animal.commonName}</span>
          <span className="italic text-slate-600"> {animal.scientificName}</span>
        </span>
      </label>
    </li>
  );
}
