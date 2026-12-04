"use client";

import React, { useMemo, useState } from "react";
import {
  ACTIVE_REFERENCE_MATRIX,
  CONDITION_LIBRARY,
  ConditionGuideItem,
} from "@/lib/derma/knowledgeBase";
import { ArrowRightIcon, BookIcon } from "./Icons";

interface ConditionsLibraryProps {
  onLoadConditionIntoIntake: (condition: ConditionGuideItem) => void;
}

export function ConditionsLibrary({
  onLoadConditionIntoIntake,
}: ConditionsLibraryProps) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"conditions" | "actives">("conditions");

  const filteredConditions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CONDITION_LIBRARY;
    return CONDITION_LIBRARY.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.firstLineActives.some((a) => a.toLowerCase().includes(q))
    );
  }, [query]);

  const filteredActives = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ACTIVE_REFERENCE_MATRIX;
    return ACTIVE_REFERENCE_MATRIX.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.classLabel.toLowerCase().includes(q) ||
        a.targets.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Derma Solution · Clinical Reference Atlas
          </div>
          <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
            Facial Dermatoses & Evidence-Based Active Matrix
          </h2>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
            Inspect diagnostic criteria, preferred anatomical distributions,
            first-line prescription concentrations, and active pairing rules.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-md border border-neutral-200 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setView("conditions")}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              view === "conditions"
                ? "bg-white text-neutral-900 shadow-2xs"
                : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            Conditions ({CONDITION_LIBRARY.length})
          </button>
          <button
            type="button"
            onClick={() => setView("actives")}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              view === "actives"
                ? "bg-white text-neutral-900 shadow-2xs"
                : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            Actives Formulary ({ACTIVE_REFERENCE_MATRIX.length})
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            view === "conditions"
              ? "Search conditions, ICD codes, rosacea, melasma, azelaic..."
              : "Search actives: tretinoin, adapalene, azelaic, niacinamide..."
          }
          className="w-full rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-base sm:text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
        />
      </div>

      {view === "conditions" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredConditions.map((cond) => (
            <article
              key={cond.id}
              className="border border-neutral-200 rounded-lg bg-white p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] tabular-nums uppercase tracking-wider text-neutral-500">
                      {cond.category} · ICD {cond.icdCode}
                    </div>
                    <h3 className="text-sm font-semibold text-neutral-900 mt-0.5">
                      {cond.name}
                    </h3>
                  </div>
                  <BookIcon className="w-4 h-4 text-neutral-400 shrink-0" />
                </div>

                <p className="text-xs text-neutral-600 leading-relaxed">
                  {cond.summary}
                </p>

                <div className="space-y-1">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                    Hallmark Presentation
                  </div>
                  <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                    {cond.hallmarkSigns.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-neutral-200 text-[11px]">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                      First-Line Protocol
                    </span>
                    <div className="tabular-nums text-neutral-800 mt-0.5">
                      {cond.firstLineActives.join(" · ")}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                      Contraindicated / Avoid
                    </span>
                    <div className="text-neutral-600 mt-0.5">
                      {cond.avoidTriggers.join(", ")}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onLoadConditionIntoIntake(cond)}
                className="w-full py-2 px-3 rounded-md border border-neutral-200 bg-neutral-50 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 text-xs font-medium text-neutral-800 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <span>Start Consultation with Pattern</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filteredActives.map((act) => (
              <div
                key={`m-${act.name}`}
                className="border border-neutral-200 rounded-lg bg-white p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-neutral-900">{act.name}</div>
                    <div className="text-[11px] text-neutral-500">{act.classLabel}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] border shrink-0 ${
                      act.pregnancySafe
                        ? "bg-white border-neutral-300 text-neutral-900"
                        : "bg-neutral-900 border-neutral-900 text-white"
                    }`}
                  >
                    {act.pregnancySafe ? "PREG SAFE" : "AVOID PREG"}
                  </span>
                </div>
                <div className="text-[11px] text-neutral-800 font-medium">
                  Conc: {act.typicalConc} · Tier {act.evidenceGrade}
                </div>
                <div className="text-neutral-700">{act.targets}</div>
                <div className="text-[11px] text-neutral-500 pt-1 border-t border-neutral-100">
                  Avoid stacking: {act.conflictWith.join("; ")}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto border border-neutral-200 rounded-lg bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Active Molecule</th>
                  <th className="px-4 py-3">Pharmacologic Class</th>
                  <th className="px-4 py-3">Concentration</th>
                  <th className="px-4 py-3">Clinical Targets</th>
                  <th className="px-4 py-3">Pregnancy</th>
                  <th className="px-4 py-3">Key Incompatibilities</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredActives.map((act) => (
                  <tr key={act.name}>
                    <td className="px-4 py-3 font-semibold text-neutral-900">
                      <div>{act.name}</div>
                      <div className="text-[10px] text-neutral-400 font-normal">
                        Tier {act.evidenceGrade}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{act.classLabel}</td>
                    <td className="px-4 py-3 text-neutral-900">
                      {act.typicalConc}
                    </td>
                    <td className="px-4 py-3 text-neutral-700">{act.targets}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] border ${
                          act.pregnancySafe
                            ? "bg-white border-neutral-300 text-neutral-900"
                            : "bg-neutral-900 border-neutral-900 text-white"
                        }`}
                      >
                        {act.pregnancySafe ? "SAFE" : "AVOID"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {act.conflictWith.join("; ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
