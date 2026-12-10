"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, CategoryIcon } from "@/components/Icons";
import { QuestionStep } from "@/components/QuestionStep";
import { ItemCategory, ItemType } from "@/lib/types";
import {
  BRAND_SUGGESTIONS,
  CLUE_TAGS,
  COLOR_OPTIONS,
  LANDMARK_SUGGESTIONS,
  MATERIAL_OPTIONS,
  QuizDraft,
  SAMPLE_PHOTOS,
  SETTING_TYPES,
  SIZE_OPTIONS,
  STEP_2_CATEGORIES,
  STEP_3_VENUES,
  STEP_4_WHEN,
  STEP_5_FOUND,
  STEP_5_LOST,
  STEP_6_HANDOVER,
  SUB_LOCATIONS,
} from "./quizConfig";
import { PillSelector, QuizOptionRow } from "./QuizOptionRow";

interface StepProps {
  draft: QuizDraft;
  updateDraft: <K extends keyof QuizDraft>(key: K, value: QuizDraft[K]) => void;
  onNext: () => void;
  onBack?: () => void;
}

export function Step1Type({
  flashingOption,
  onSelectType,
}: {
  flashingOption: string | null;
  onSelectType: (type: ItemType) => void;
}) {
  const prefersReduced = useReducedMotion();

  const cards = [
    {
      key: "lost" as const,
      title: "I LOST SOMETHING",
      sub: "Search open found items & verify",
      icon: "WALLETS",
    },
    {
      key: "found" as const,
      title: "I FOUND SOMETHING",
      sub: "Log evidence & protect private clues",
      icon: "KEYS",
    },
  ];

  return (
    <QuestionStep stepKey={1} current={1} total={7} question="WHAT ARE YOU REPORTING?">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card, i) => (
          <motion.button
            key={card.key}
            type="button"
            onClick={() => onSelectType(card.key)}
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced ? { duration: 0 } : { duration: 0.25, delay: i * 0.07 }
            }
            className={`hard-press border-2 border-[var(--ink)] p-6 text-left flex flex-col justify-between gap-6 ${
              flashingOption === card.key
                ? "bg-[var(--accent)]"
                : "bg-[var(--paper)] hover:bg-[var(--accent)]/25"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="border-2 border-[var(--ink)] bg-[var(--accent)] p-2">
                <CategoryIcon category={card.icon} className="w-6 h-6" />
              </span>
              <ArrowRightIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-3xl sm:text-4xl leading-none text-[var(--ink)]">
                {card.title}
              </div>
              <p className="mt-2 font-mono-label text-[var(--ink)]/75">{card.sub}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </QuestionStep>
  );
}

export function Step2ItemDetails({ draft, updateDraft, onNext, onBack }: StepProps) {
  return (
    <QuestionStep
      stepKey={2}
      current={2}
      total={7}
      question="WHAT KIND OF ITEM & DETAILS?"
      subtitle="Pick a category, select colour/brand/material, and add any specific item notes."
      onBack={onBack}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {STEP_2_CATEGORIES.map((cat) => {
            const selected = draft.category === cat.value;
            return (
              <button
                key={cat.label}
                type="button"
                aria-pressed={selected}
                onClick={() => updateDraft("category", cat.value)}
                className={`border-2 border-[var(--ink)] p-3 text-left flex flex-col gap-2 transition-colors ${
                  selected
                    ? "bg-[var(--accent)] text-[var(--ink)] hard-shadow"
                    : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
                }`}
              >
                <CategoryIcon category={cat.icon} className="w-5 h-5" />
                <span className="font-display text-xl leading-none">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 space-y-5 hard-shadow">
          <div className="space-y-2">
            <div className="font-mono-label font-semibold">1. PRIMARY COLOUR</div>
            <PillSelector
              options={COLOR_OPTIONS}
              isSelected={(c) => draft.itemColor === c}
              onSelect={(c) => updateDraft("itemColor", c)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="item-brand-input" className="block font-mono-label font-semibold">
              2. BRAND OR MODEL (SELECT OR TYPE)
            </label>
            <PillSelector
              options={BRAND_SUGGESTIONS[draft.category as ItemCategory] ?? []}
              variant="accent"
              isSelected={(b) => draft.itemBrand === b}
              onSelect={(b) => updateDraft("itemBrand", b)}
            />
            <input
              id="item-brand-input"
              type="text"
              value={draft.itemBrand}
              onChange={(e) => updateDraft("itemBrand", e.target.value)}
              placeholder="Type brand, model, or edition (e.g. Tommy Hilfiger, iPhone 15 Pro, 32oz)..."
              className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="font-mono-label font-semibold">3. MATERIAL (OPTIONAL)</div>
              <PillSelector
                options={MATERIAL_OPTIONS}
                isSelected={(m) => draft.itemMaterial === m}
                onSelect={(m) =>
                  updateDraft("itemMaterial", draft.itemMaterial === m ? "" : m)
                }
              />
            </div>

            <div className="space-y-2">
              <div className="font-mono-label font-semibold">4. SIZE (OPTIONAL)</div>
              <PillSelector
                options={SIZE_OPTIONS}
                isSelected={(sz) => draft.itemSize === sz}
                onSelect={(sz) =>
                  updateDraft("itemSize", draft.itemSize === sz ? "" : sz)
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="item-details-text" className="block font-mono-label font-semibold">
              5. WRITE MORE ABOUT THE ITEM (SHAPE, CASE, POCKETS, ACCESSORIES)
            </label>
            <textarea
              id="item-details-text"
              rows={3}
              value={draft.itemDetailsText}
              onChange={(e) => updateDraft("itemDetailsText", e.target.value)}
              placeholder="Describe the item in your own words — e.g. matte bifold cut, clear MagSafe bumper case, braided USB-C cable, dark blue lanyard..."
              className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)]"
        >
          <span className="font-display text-3xl leading-none">CONTINUE TO LOCATION</span>
          <ArrowRightIcon className="w-6 h-6" />
        </button>
      </div>
    </QuestionStep>
  );
}

export function Step3LocationDetails({ draft, updateDraft, onNext, onBack }: StepProps) {
  return (
    <QuestionStep
      stepKey={3}
      current={3}
      total={7}
      question="WHERE ON CAMPUS OR VENUE WAS IT?"
      subtitle="Select the campus zone, exact spot, and building/room details so the matcher narrows down the right area."
      onBack={onBack}
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="font-mono-label font-semibold">1. TYPE OF PLACE</div>
          <div className="space-y-2">
            {STEP_3_VENUES.map((v, idx) => (
              <QuizOptionRow
                key={v.label}
                label={v.label.toUpperCase()}
                index={idx}
                selected={draft.venueLabel === v.label}
                onClick={() => {
                  updateDraft("venueLabel", v.label);
                  updateDraft("zone", v.zone);
                }}
              />
            ))}
          </div>
        </div>

        <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 space-y-5 hard-shadow">
          <div className="space-y-2">
            <div className="font-mono-label font-semibold">2. EXACT SPOT / MICRO-LOCATION</div>
            <PillSelector
              options={SUB_LOCATIONS}
              isSelected={(sub) => draft.subLocation === sub}
              onSelect={(sub) =>
                updateDraft("subLocation", draft.subLocation === sub ? "" : sub)
              }
            />
          </div>

          <div className="space-y-2">
            <div className="font-mono-label font-semibold">
              3. INDOOR / OUTDOOR OR FLOOR LEVEL
            </div>
            <PillSelector
              options={SETTING_TYPES}
              isSelected={(st) => draft.settingType === st}
              onSelect={(st) =>
                updateDraft("settingType", draft.settingType === st ? "" : st)
              }
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="landmark-input" className="block font-mono-label font-semibold">
              4. BUILDING, ROOM, GATE, OR LANDMARK NAME
            </label>
            <input
              id="landmark-input"
              type="text"
              value={draft.landmark}
              onChange={(e) => updateDraft("landmark", e.target.value)}
              placeholder="e.g. Library 3rd Floor, Main Block Room 204, Canteen Coffee Counter..."
              className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
            />
            <PillSelector
              options={LANDMARK_SUGGESTIONS}
              variant="accent"
              isSelected={(place) => draft.landmark === place}
              onSelect={(place) => updateDraft("landmark", place)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="spot-notes" className="block font-mono-label font-semibold">
              5. WRITE LOCATION DETAILS (NEARBY SIGN, SEAT ROW, EXIT, OR PATH)
            </label>
            <textarea
              id="spot-notes"
              rows={3}
              value={draft.spotNotes}
              onChange={(e) => updateDraft("spotNotes", e.target.value)}
              placeholder="Describe where you last saw or found it — e.g. tucked between two chairs near the east exit, beside the coffee pickup counter..."
              className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)]"
        >
          <span className="font-display text-3xl leading-none">CONTINUE TO TIME</span>
          <ArrowRightIcon className="w-6 h-6" />
        </button>
      </div>
    </QuestionStep>
  );
}

export function Step4When({
  flashingOption,
  onSelectWhen,
  onBack,
}: {
  flashingOption: string | null;
  onSelectWhen: (label: string, hoursAgo: number) => void;
  onBack: () => void;
}) {
  return (
    <QuestionStep stepKey={4} current={4} total={7} question="WHEN WAS IT?" onBack={onBack}>
      <div className="space-y-2.5">
        {STEP_4_WHEN.map((w, idx) => (
          <QuizOptionRow
            key={w.label}
            label={w.label.toUpperCase()}
            index={idx}
            flashing={flashingOption === w.label}
            onClick={() => onSelectWhen(w.label, w.hoursAgo)}
          />
        ))}
      </div>
    </QuestionStep>
  );
}

export function Step5Clues({ draft, updateDraft, onNext, onBack }: StepProps) {
  function toggleClueTag(tag: string) {
    const next = draft.selectedClueTags.includes(tag)
      ? draft.selectedClueTags.filter((t) => t !== tag)
      : [...draft.selectedClueTags, tag];
    updateDraft("selectedClueTags", next);
  }

  return (
    <QuestionStep
      stepKey={`5-${draft.reportType}`}
      current={5}
      total={7}
      question={
        draft.reportType === "lost"
          ? "HOW DISTINCTIVE IS IT?"
          : "WHERE IS IT NOW & WHAT CLUES ARE ON IT?"
      }
      subtitle="These hidden details power the 3-question owner quiz and stay off public boards."
      onBack={onBack}
    >
      <div className="space-y-5">
        <div className="grid gap-2.5 sm:grid-cols-3">
          {(draft.reportType === "lost" ? STEP_5_LOST : STEP_5_FOUND).map((opt) => (
            <button
              key={opt}
              type="button"
              aria-pressed={draft.branchAnswer === opt}
              onClick={() => updateDraft("branchAnswer", opt)}
              className={`border-2 border-[var(--ink)] px-4 py-3 text-left font-display text-2xl leading-none transition-colors ${
                draft.branchAnswer === opt
                  ? "bg-[var(--accent)] text-[var(--ink)] hard-shadow"
                  : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
              }`}
            >
              {opt.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 space-y-4 hard-shadow">
          <div className="space-y-2">
            <div className="font-mono-label font-semibold">
              SELECT ANY DISTINGUISHING CLUES PRESENT (MULTI-SELECT)
            </div>
            <PillSelector
              options={CLUE_TAGS}
              isSelected={(tag) => draft.selectedClueTags.includes(tag)}
              onSelect={toggleClueTag}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="secret-clues-text" className="block font-mono-label font-semibold">
              WRITE SECRET / OWNER-ONLY DETAILS (SEALED FOR VERIFICATION)
            </label>
            <textarea
              id="secret-clues-text"
              rows={4}
              value={draft.secretCluesText}
              onChange={(e) => updateDraft("secretCluesText", e.target.value)}
              placeholder="List 2–4 details only the real owner would know — e.g. yellow mountain sticker near base, initials R.K. under cap, folded 200-rupee note inside hidden slot, cracked bottom-right edge..."
              className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)]"
        >
          <span className="font-display text-3xl leading-none">CONTINUE TO HANDOVER</span>
          <ArrowRightIcon className="w-6 h-6" />
        </button>
      </div>
    </QuestionStep>
  );
}

export function Step6Handover({
  flashingOption,
  onSelectHandover,
  onBack,
}: {
  flashingOption: string | null;
  onSelectHandover: (opt: string) => void;
  onBack: () => void;
}) {
  return (
    <QuestionStep
      stepKey={6}
      current={6}
      total={7}
      question="HOW SHOULD IT BE HANDED OVER?"
      onBack={onBack}
    >
      <div className="space-y-2.5">
        {STEP_6_HANDOVER.map((opt, idx) => (
          <QuizOptionRow
            key={opt}
            label={opt.toUpperCase()}
            index={idx}
            flashing={flashingOption === opt}
            onClick={() => onSelectHandover(opt)}
          />
        ))}
      </div>
    </QuestionStep>
  );
}

export function Step7PhotoSummary({
  draft,
  updateDraft,
  onApplySample,
  onUploadFile,
  onSubmit,
  submitting,
  error,
  onBack,
}: {
  draft: QuizDraft;
  updateDraft: <K extends keyof QuizDraft>(key: K, value: QuizDraft[K]) => void;
  onApplySample: (sample: (typeof SAMPLE_PHOTOS)[number]) => void;
  onUploadFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
}) {
  return (
    <QuestionStep
      stepKey={7}
      current={7}
      total={7}
      question="ADD A PHOTO & FINAL NOTES"
      subtitle="You'll land on a ranked list built from your answers, and can fine-tune it there."
      onBack={onBack}
    >
      <div className="space-y-5">
        <label className="block cursor-pointer border-2 border-dashed border-[var(--ink)] bg-[var(--paper)] p-6 text-center hover:bg-[var(--accent)]/20 transition-colors">
          <div className="font-display text-3xl text-[var(--ink)]">
            {draft.photoData ? "PHOTO ATTACHED · TAP TO REPLACE" : "DROP OR SELECT A PHOTO"}
          </div>
          <div className="mt-1 font-mono-label text-[var(--ink)]/70">
            ANALYZED BY VISION AGENT · PERSONAL DETAILS REDACTED
          </div>
          <input type="file" accept="image/*" onChange={onUploadFile} className="hidden" />
        </label>

        {draft.photoData && (
          <div className="border-2 border-[var(--ink)] p-2 bg-[var(--paper)] inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.photoData}
              alt="Selected item preview"
              className="h-28 w-40 object-cover border border-[var(--ink)]"
            />
          </div>
        )}

        <div className="space-y-2">
          <div className="font-mono-label text-[var(--ink)]/75">OR TRY A DEMO SAMPLE:</div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PHOTOS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onApplySample(sample)}
                className={`border-2 border-[var(--ink)] px-3 py-1.5 font-mono-label font-semibold ${
                  draft.photoData === sample.image
                    ? "bg-[var(--accent)] text-[var(--ink)]"
                    : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/35"
                }`}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="extraNote" className="block font-mono-label font-semibold mb-1.5">
            ADDITIONAL NOTES FOR THE MATCHER (OPTIONAL)
          </label>
          <textarea
            id="extraNote"
            rows={4}
            value={draft.extraNote}
            onChange={(e) => updateDraft("extraNote", e.target.value)}
            placeholder="Write anything else that could help match your report — e.g. bus route number, nearby shop, reward/urgency notes..."
            className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
          />
        </div>

        <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-3.5 font-mono-label text-[11px] space-y-1">
          <div className="font-semibold">READY TO RUN AGENTS:</div>
          <div>
            {draft.reportType.toUpperCase()} · {draft.itemColor.toUpperCase()}{" "}
            {draft.itemBrand ? `${draft.itemBrand.toUpperCase()} ` : ""}
            {draft.category.toUpperCase()} · {(draft.landmark || draft.venueLabel).toUpperCase()}
            {draft.subLocation ? ` (${draft.subLocation.toUpperCase()})` : ""}
          </div>
        </div>

        {error && (
          <div className="border-2 border-[var(--ink)] bg-[var(--danger)] px-4 py-3 font-mono-label text-white">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)] disabled:opacity-60"
        >
          <span className="font-display text-3xl leading-none">
            {submitting ? "RUNNING VISION & MATCHER..." : "SEE RANKED MATCHES"}
          </span>
          <ArrowRightIcon className="w-6 h-6" />
        </button>
      </div>
    </QuestionStep>
  );
}
