"use client";

import React, { Suspense, useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { prependLocalId } from "@/lib/clientCache";
import { ItemType } from "@/lib/types";
import { QuizDraft, SAMPLE_PHOTOS } from "@/components/quiz/quizConfig";
import {
  Step1Type,
  Step2ItemDetails,
  Step3LocationDetails,
  Step4When,
  Step5Clues,
  Step6Handover,
  Step7PhotoSummary,
} from "@/components/quiz/QuizSteps";

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();

  const initialType: ItemType =
    searchParams.get("type") === "found" ? "found" : "lost";

  const [step, setStep] = useState(1);
  const [flashingOption, setFlashingOption] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState<QuizDraft>({
    reportType: initialType,
    category: "wallet",
    itemColor: "Black",
    itemBrand: "",
    itemMaterial: "",
    itemSize: "",
    itemDetailsText: "",
    venueLabel: "Library / Reading Hall",
    zone: "Library",
    subLocation: "",
    settingType: "",
    landmark: "",
    spotNotes: "",
    whenLabel: "Today (within last few hours)",
    hoursAgo: 3,
    branchAnswer: "A few marks",
    selectedClueTags: [],
    secretCluesText: "",
    handover: "",
    photoData: "",
    extraNote: "",
  });

  const updateDraft = useCallback(
    <K extends keyof QuizDraft>(key: K, value: QuizDraft[K]) => {
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  function advanceAfterFlash(optionKey: string, apply: () => void) {
    setFlashingOption(optionKey);
    const delay = prefersReduced ? 0 : 120;
    setTimeout(() => {
      apply();
      setFlashingOption(null);
      setStep((s) => Math.min(7, s + 1));
    }, delay);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") updateDraft("photoData", reader.result);
    };
    reader.readAsDataURL(file);
  }

  function applySamplePhoto(sample: (typeof SAMPLE_PHOTOS)[number]) {
    setDraft((prev) => ({
      ...prev,
      photoData: sample.image,
      category: sample.category,
      itemColor: sample.color,
      itemBrand: sample.brand,
      itemMaterial: sample.material,
      itemDetailsText: sample.desc,
      secretCluesText: sample.clues,
      zone: sample.zone,
      venueLabel: sample.venueLabel,
      landmark: sample.landmark,
    }));
  }

  async function handleFinish() {
    setSubmitting(true);
    setError(null);
    try {
      const targetTimestamp = new Date(
        Date.now() - draft.hoursAgo * 3600 * 1000
      ).toISOString();

      const sizeNote = draft.itemMaterial
        ? `(${draft.itemMaterial}${draft.itemSize ? `, ${draft.itemSize}` : ""})`
        : draft.itemSize
          ? `(${draft.itemSize})`
          : "";

      const publicSummary =
        [
          `${draft.itemColor} ${draft.itemBrand ? `${draft.itemBrand} ` : ""}${draft.category}`,
          sizeNote,
          `${draft.reportType === "lost" ? "lost" : "found"} near ${
            draft.landmark || draft.venueLabel
          }`,
          draft.subLocation ? `at ${draft.subLocation}` : "",
          draft.settingType ? `(${draft.settingType})` : "",
        ]
          .filter(Boolean)
          .join(" ")
          .trim() + ".";

      const extraPublicParts = [
        draft.itemDetailsText.trim(),
        draft.spotNotes.trim() ? `Spot details: ${draft.spotNotes.trim()}` : "",
        `Timeframe: ${draft.whenLabel}`,
        draft.branchAnswer ? `Status: ${draft.branchAnswer}` : "",
        draft.handover ? `Handover: ${draft.handover}` : "",
        draft.extraNote.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const secretCluesCombined = [
        draft.selectedClueTags.length > 0
          ? `Distinguishing features: ${draft.selectedClueTags.join(", ")}.`
          : "",
        draft.secretCluesText.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const composedDescription = [publicSummary, extraPublicParts, secretCluesCombined]
        .filter(Boolean)
        .join(" ");

      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: draft.reportType,
          categoryHint: draft.category,
          description: composedDescription,
          imageBase64: draft.photoData.startsWith("data:image/")
            ? draft.photoData
            : undefined,
          zone: draft.zone,
          timestamp: targetTimestamp,
          reporter_name: "Campus Reporter",
          private_details:
            draft.secretCluesText.trim().length > 0
              ? draft.secretCluesText
                  .split(/[.;,\n]+/)
                  .map((s) => s.trim())
                  .filter((s) => s.length > 4)
                  .slice(0, 5)
              : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit report");

      if (data.item?.id) {
        prependLocalId("lfd_my_reports", data.item.id);
      }

      router.push(`/matches?from=${encodeURIComponent(data.item?.id ?? "")}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b-[3px] border-[var(--ink)] pb-5 space-y-2">
        <h1 className="font-display hero-shadow text-5xl sm:text-7xl leading-[0.88] text-[var(--ink)]">
          HELP ME FIND IT.
        </h1>
        <p className="text-sm sm:text-base font-medium text-[var(--ink)]/85">
          Tap options and add specific item &amp; location notes. Better details give sharper matches.
        </p>
      </div>

      {step === 1 && (
        <Step1Type
          flashingOption={flashingOption}
          onSelectType={(t) =>
            advanceAfterFlash(t, () => updateDraft("reportType", t))
          }
        />
      )}
      {step === 2 && (
        <Step2ItemDetails
          draft={draft}
          updateDraft={updateDraft}
          onNext={() => setStep(3)}
          onBack={() => setStep(1)}
        />
      )}
      {step === 3 && (
        <Step3LocationDetails
          draft={draft}
          updateDraft={updateDraft}
          onNext={() => setStep(4)}
          onBack={() => setStep(2)}
        />
      )}
      {step === 4 && (
        <Step4When
          flashingOption={flashingOption}
          onBack={() => setStep(3)}
          onSelectWhen={(label, hrs) =>
            advanceAfterFlash(label, () => {
              updateDraft("whenLabel", label);
              updateDraft("hoursAgo", hrs);
            })
          }
        />
      )}
      {step === 5 && (
        <Step5Clues
          draft={draft}
          updateDraft={updateDraft}
          onNext={() => setStep(6)}
          onBack={() => setStep(4)}
        />
      )}
      {step === 6 && (
        <Step6Handover
          flashingOption={flashingOption}
          onBack={() => setStep(5)}
          onSelectHandover={(opt) =>
            advanceAfterFlash(opt, () => updateDraft("handover", opt))
          }
        />
      )}
      {step === 7 && (
        <Step7PhotoSummary
          draft={draft}
          updateDraft={updateDraft}
          onApplySample={applySamplePhoto}
          onUploadFile={handleFileUpload}
          onSubmit={handleFinish}
          submitting={submitting}
          error={error}
          onBack={() => setStep(6)}
        />
      )}
    </div>
  );
}

export default function HelpMeFindItPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12">
          <div className="skeleton-shimmer h-64 w-full border-2 border-[var(--ink)]/20" />
        </div>
      }
    >
      <QuizContent />
    </Suspense>
  );
}
