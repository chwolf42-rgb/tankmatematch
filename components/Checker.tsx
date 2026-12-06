"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { buildQuery, checkSelection, MAX_SPECIES, parseQuery, parseTankGallons, selectionNotes, tankFit } from "@/lib/checker";
import { useClientCatalog } from "@/lib/use-client-catalog";
import { formatRange } from "@/lib/format";
import type { SpeciesProfile } from "@/lib/types";
import { RangeChart } from "./RangeChart";
import { SpeciesPicker } from "./SpeciesPicker";
import { TankActions } from "./TankActions";
import { VerdictPill, verdictCard } from "./VerdictPill";

const TANK_PRESETS = [10, 20, 29, 40];

function minimumLabel(animal: SpeciesProfile): string {
  const parts: string[] = [];
  if (animal.minTank.gallons != null) parts.push(`${animal.minTank.gallons} gal`);
  if (animal.minTank.lengthIn != null) parts.push(`${animal.minTank.lengthIn} in long`);
  else if (animal.minTank.lengthCm != null) parts.push(`${animal.minTank.lengthCm} cm long`);
  return parts.length > 0 ? parts.join(", ") : "no published gallon minimum";
}

function sizeProblem(gallons: number, selected: SpeciesProfile[]): string | null {
  const blocked = selected.filter((animal) =>
    tankFit(animal, gallons).reasons.some((reason) => reason.severity === "incompatible"),
  );
  if (blocked.length === 0) return null;
  return `Too small for ${blocked.map((animal) => animal.commonName).join(", ")}`;
}

export function Checker() {
  const tankId = useId();
  const [ready, setReady] = useState(false);
  const [slugs, setSlugs] = useState<string[]>([]);
  const [tank, setTank] = useState("");
  const [limitNote, setLimitNote] = useState("");
  const [linkNotes, setLinkNotes] = useState<string[]>([]);
  const [mateLimit, setMateLimit] = useState(8);
  const [details, setDetails] = useState(false);
  const { picker, catalog, error } = useClientCatalog(details || slugs.length > 0);
  const species = useMemo(() => catalog ?? [], [catalog]);

  useEffect(() => {
    if (!picker) return;
    function applyLocation() {
      const parsed = parseQuery(window.location.search, picker ?? []);
      setSlugs(parsed.slugs);
      setTank(parsed.tank != null ? String(parsed.tank) : "");
      setLinkNotes(selectionNotes(parsed));
      setReady(true);
    }
    applyLocation();
    window.addEventListener("popstate", applyLocation);
    return () => window.removeEventListener("popstate", applyLocation);
  }, [picker]);

  useEffect(() => {
    if (!ready) return;
    const safeTank = parseTankGallons(tank).tank;
    const next = `${window.location.pathname}${buildQuery(slugs, safeTank)}`;
    if (`${window.location.pathname}${window.location.search}` === next) return;
    const state = window.history.state;
    window.history.replaceState(state, "", next);
  }, [ready, slugs, tank]);

  const selected = slugs.flatMap((slug) => {
    const animal = species.find((item) => item.slug === slug);
    return animal ? [animal] : [];
  });

  const parsedTank = parseTankGallons(tank);
  const safeTank = parsedTank.tank;
  const result = ready && catalog ? checkSelection(slugs, safeTank, catalog) : null;
  const tankBlocked =
    safeTank != null &&
    selected.some((animal) => tankFit(animal, safeTank).reasons.some((reason) => reason.severity === "incompatible"));
  const mateTank = tankBlocked ? null : safeTank;

  const mateChoices = useMemo(() => {
    if (slugs.length === 0) return [];
    return species
      .filter((animal) => !slugs.includes(animal.slug))
      .map((animal) => ({
        animal,
        report: checkSelection([...slugs, animal.slug], mateTank, species),
      }));
  }, [slugs, mateTank, species]);
  const goodMates = mateChoices.filter((item) => item.report.verdict === "compatible");
  const cautionMates = mateChoices.filter((item) => item.report.verdict === "caution");
  const mateTitle =
    selected.length === 1
      ? `Good tank mates for ${selected[0].commonName}`
      : `Good tank mates for ${selected.map((animal) => animal.commonName).join(" and ")}`;

  function addSlug(slug: string) {
    if (slugs.includes(slug)) return;
    if (slugs.length >= MAX_SPECIES) {
      setLimitNote(`The checker compares up to ${MAX_SPECIES} species at a time.`);
      return;
    }
    setLimitNote("");
    setLinkNotes([]);
    setMateLimit(8);
    setSlugs((current) => [...current, slug]);
  }

  function applySelection(next: string[], gallons: number | null) {
    setLimitNote("");
    setLinkNotes([]);
    setSlugs(next.slice(0, MAX_SPECIES));
    setTank(gallons == null ? "" : String(gallons));
  }

  function clearSelection() {
    setSlugs([]);
    setLimitNote("");
    setLinkNotes([]);
  }

  function removeSlug(slug: string) {
    setSlugs((current) => current.filter((item) => item !== slug));
    setLimitNote("");
    setLinkNotes([]);
  }

  function updateTank(value: string) {
    setTank(value);
    setLinkNotes([]);
  }

  const visibleGood = goodMates.slice(0, mateLimit);
  const visibleCaution = cautionMates.slice(0, mateLimit);
  const usedReasonIds = new Set<string>();
  function reasonAnchor(slug: string): string | undefined {
    if (usedReasonIds.has(slug)) return undefined;
    usedReasonIds.add(slug);
    return `pair-reason-${slug}`;
  }

  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-amber-900">{error}</p> : null}
      {picker === null && !error ? <p className="text-sm text-slate-600">Loading the species list.</p> : null}
      {linkNotes.length > 0 ? (
        <div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {linkNotes.map((note) => (
            <p key={note} className="mt-1 first:mt-0">
              {note}
            </p>
          ))}
        </div>
      ) : null}
    <div className="mx-auto w-full min-w-0 max-w-3xl space-y-5">
      <form
        className="space-y-5 text-slate-900"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <SpeciesPicker
          slugs={slugs}
          tankGallons={safeTank}
          limitNote={limitNote}
          picker={picker ?? []}
          catalog={catalog}
          onEngage={() => setDetails(true)}
          onAdd={addSlug}
          onRemove={removeSlug}
          onReplace={applySelection}
          onClear={clearSelection}
        />

        <fieldset className="min-w-0">
          <legend className="text-base font-semibold text-slate-900">2. Pick tank size</legend>
          <p className="mt-1 text-sm text-slate-600">Tap a size, or type gallons. A red size is too small for a fish you already added.</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Common tank sizes">
            <button
              type="button"
              aria-pressed={tank.trim() === ""}
              className={`inline-flex min-h-11 max-w-full touch-manipulation items-center rounded-full border px-3 text-sm font-semibold ${
                tank.trim() === "" ? "border-deep bg-deep text-white" : "border-slate-300 bg-white text-slate-800"
              }`}
              onClick={() => updateTank("")}
            >
              Any size
            </button>
            {TANK_PRESETS.map((gallons) => {
              const pressed = Number(tank) === gallons;
              const problem = sizeProblem(gallons, selected);
              return (
                <button
                  key={gallons}
                  type="button"
                  aria-pressed={pressed}
                  disabled={Boolean(problem) && !pressed}
                  title={problem ?? undefined}
                  className={`inline-flex min-h-11 max-w-full touch-manipulation items-center rounded-full border px-3 text-sm font-semibold disabled:cursor-not-allowed ${
                    problem
                      ? "border-red-200 bg-red-50 text-red-900"
                      : pressed
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-slate-300 bg-white text-slate-800"
                  }`}
                  onClick={() => {
                    if (!problem) updateTank(String(gallons));
                  }}
                >
                  {gallons} gal
                </button>
              );
            })}
          </div>
          {selected.length > 0 ? (
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {selected.map((animal) => (
                <li key={animal.slug}>
                  <span className="font-semibold">{animal.commonName}</span> needs {minimumLabel(animal)}.
                </li>
              ))}
            </ul>
          ) : null}
          <label htmlFor={tankId} className="mt-3 block text-sm text-slate-600">
            Or type gallons
          </label>
          <input
            id={tankId}
            inputMode="decimal"
            value={tank}
            onChange={(event) => updateTank(event.target.value)}
            placeholder="Leave blank for any size"
            className="mt-1 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 placeholder:text-slate-500 sm:max-w-xs"
          />
        </fieldset>
      </form>
      <section id="checker-result" className="min-w-0 scroll-mt-24 space-y-4" aria-live="polite">
        <h2 className="text-base font-semibold text-slate-900">3. See result / Save tank</h2>
        {slugs.length === 0 ? (
          <p className="text-sm text-slate-600">Add a fish in step 1. The result and Save this tank show up here.</p>
        ) : (
          <TankActions
            slugs={slugs}
            tank={safeTank}
            names={selected.map((animal) => animal.commonName)}
            tankIgnored={parsedTank.invalid}
          />
        )}
        {!result || selected.length === 0 ? null : (
          <>
            {result.verdict === "compatible" ? (
              <div className={`rounded-2xl border-2 p-5 sm:p-6 ${verdictCard.compatible}`}>
                <VerdictPill verdict="compatible" />
                <h2 className="mt-3 text-2xl font-semibold tracking-tight">These can share a tank.</h2>
                <p className="mt-2 text-sm leading-relaxed">{result.headline}</p>
              </div>
            ) : null}

            <div className="rounded-2xl border border-emerald-700 bg-emerald-50 p-4 text-emerald-950 sm:p-5">
              <h2 className="text-lg font-semibold tracking-tight">{mateTitle}</h2>
              {tankBlocked ? (
                <p className="mt-1 text-sm">
                  This list ignores {safeTank} gallons, because that tank is too small. These fish work together in a large enough tank.
                </p>
              ) : (
                <p className="mt-1 text-sm">Tap a name to add it.</p>
              )}
              {goodMates.length === 0 ? (
                <p className="mt-3 text-sm">
                  None of the other fish in this set are an unqualified yes. The cautious options below are the ones that can work.
                </p>
              ) : (
                <ul className="mt-3 grid gap-2">
                  {visibleGood.map(({ animal }) => (
                    <li key={animal.slug}>
                      <button
                        type="button"
                        onClick={() => addSlug(animal.slug)}
                        className="flex min-h-11 w-full touch-manipulation items-center justify-between rounded-xl border border-emerald-700 bg-white px-3 py-2 text-left text-emerald-950"
                      >
                        <span>
                          <span className="block font-semibold">{animal.commonName}</span>
                          <span className="block text-sm italic text-emerald-900">{animal.scientificName}</span>
                        </span>
                        <span className="text-sm font-semibold">Add</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {goodMates.length > visibleGood.length ? (
                <button type="button" className="mt-3 min-h-11 text-sm font-semibold" onClick={() => setMateLimit((count) => count + 12)}>
                  Show more compatible tank mates
                </button>
              ) : null}
            </div>

            {cautionMates.length > 0 ? (
              <div className="rounded-2xl border border-amber-700 bg-amber-50 p-4 text-amber-950 sm:p-5">
                <h2 className="text-lg font-semibold tracking-tight">Caution, still possible</h2>
                <ul className="mt-3 grid gap-2">
                  {visibleCaution.map(({ animal, report }) => {
                    const reason = mateReason(report);
                    return (
                      <li key={animal.slug}>
                        <button
                          type="button"
                          onClick={() => addSlug(animal.slug)}
                          className="flex min-h-11 w-full touch-manipulation items-center justify-between gap-3 rounded-xl border border-amber-700 bg-white px-3 py-2 text-left text-amber-950"
                        >
                          <span>
                            <span className="block font-semibold">{animal.commonName}</span>
                            <span className="block text-sm text-amber-900">{reason}</span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold">Add</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {cautionMates.length > visibleCaution.length ? (
                  <button type="button" className="mt-3 min-h-11 text-sm font-semibold" onClick={() => setMateLimit((count) => count + 12)}>
                    Show more cautious tank mates
                  </button>
                ) : null}
              </div>
            ) : null}

            {result.verdict !== "compatible" ? (
              <div className={`rounded-2xl border-2 p-5 sm:p-6 ${verdictCard[result.verdict]}`}>
                <VerdictPill verdict={result.verdict} />
                <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                  {result.verdict === "incomplete" ? "Add a tank mate from the list above." : result.headline}
                </h2>
                {result.verdict !== "incomplete" && result.window.tempF && result.window.pH ? (
                  <p className="mt-3 text-sm leading-relaxed">
                    Shared window: {formatRange(result.window.tempF, "°F")}, {formatRange(result.window.pH, "pH")}
                    {result.window.hardnessDGH ? `, ${formatRange(result.window.hardnessDGH, "dGH")}` : ""}
                    {result.window.hardnessSkipped.length > 0
                      ? `. Hardness was skipped for ${result.window.hardnessSkipped.join(" and ")}.`
                      : "."}
                  </p>
                ) : null}
                {selected.length >= 2 && result.window.tempF ? (
                  <RangeChart
                    label="Temperature"
                    unit="°F"
                    rows={selected.flatMap((animal) => (animal.tempF ? [{ name: animal.commonName, range: animal.tempF }] : []))}
                  />
                ) : null}
                {selected.length >= 2 && result.window.pH ? (
                  <RangeChart
                    label="pH"
                    unit="pH"
                    rows={selected.flatMap((animal) => (animal.pH ? [{ name: animal.commonName, range: animal.pH }] : []))}
                  />
                ) : null}
                <div className="mt-4 space-y-3">
                  {result.pairs.map((pair) => {
                    const a = species.find((item) => item.slug === pair.a);
                    const b = species.find((item) => item.slug === pair.b);
                    if (!a || !b) return null;
                    const aAnchor = reasonAnchor(a.slug);
                    const bAnchor = reasonAnchor(b.slug);
                    return (
                      <article
                        key={`${pair.a}-${pair.b}`}
                        id={aAnchor}
                        tabIndex={aAnchor ? -1 : undefined}
                        className="scroll-mt-24 rounded-xl border border-slate-200 bg-white/80 p-4 text-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-lg font-semibold">
                            <Link href={`/species/${a.slug}`} className="text-teal-900">
                              {a.commonName}
                            </Link>
                            <span className="font-normal text-slate-700"> and </span>
                            <Link href={`/species/${b.slug}`} id={bAnchor} className="scroll-mt-24 text-teal-900">
                              {b.commonName}
                            </Link>
                          </h3>
                          <VerdictPill verdict={pair.verdict} />
                        </div>
                        <div className="mt-2 space-y-2 text-sm leading-relaxed text-slate-800">
                          {pair.reasons.map((reason) => (
                            <p key={reason.code} className={reason.severity === "note" ? "text-slate-600" : undefined}>
                              {reason.text}
                            </p>
                          ))}
                        </div>
                      </article>
                    );
                  })}
                </div>
                {result.tankReasons.length > 0 ? (
                  <div className="mt-4 space-y-2 text-sm leading-relaxed">
                    {result.tankReasons.map((reason) => (
                      <p key={reason.code} className={reason.severity === "note" ? "text-slate-700" : "rounded-lg bg-white/80 p-3"}>
                        {reason.text}
                      </p>
                    ))}
                  </div>
                ) : null}
                {result.stockingNotes.length > 0 ? (
                  <ul className="mt-4 space-y-1 text-sm">
                    {result.stockingNotes.map((note) => (
                      <li key={note.text}>{note.text}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <Details resultReady={result} selected={selected} />
            )}
          </>
        )}
      </section>
    </div>
    </div>
  );
}

function mateReason(report: ReturnType<typeof checkSelection>): string {
  const reason = [...report.pairs.flatMap((pair) => pair.reasons), ...report.tankReasons].find(
    (item) => item.severity === "caution" || item.severity === "incompatible",
  );
  return reason?.text ?? "Check the ranges before you commit.";
}

function Details({
  resultReady,
  selected,
}: {
  resultReady: NonNullable<ReturnType<typeof checkSelection>>;
  selected: SpeciesProfile[];
}) {
  return (
    <div className={`rounded-2xl border-2 p-5 sm:p-6 ${verdictCard.compatible}`}>
      {resultReady.window.tempF && resultReady.window.pH ? (
        <p className="text-sm leading-relaxed">
          Shared window: {formatRange(resultReady.window.tempF, "°F")}, {formatRange(resultReady.window.pH, "pH")}
          {resultReady.window.hardnessDGH ? `, ${formatRange(resultReady.window.hardnessDGH, "dGH")}` : ""}.
        </p>
      ) : null}
      {selected.length >= 2 && resultReady.window.tempF ? (
        <RangeChart
          label="Temperature"
          unit="°F"
          rows={selected.flatMap((animal) => (animal.tempF ? [{ name: animal.commonName, range: animal.tempF }] : []))}
        />
      ) : null}
      {selected.length >= 2 && resultReady.window.pH ? (
        <RangeChart
          label="pH"
          unit="pH"
          rows={selected.flatMap((animal) => (animal.pH ? [{ name: animal.commonName, range: animal.pH }] : []))}
        />
      ) : null}
    </div>
  );
}
