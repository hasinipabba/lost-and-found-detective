"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, CategoryIcon } from "@/components/Icons";
import { QuestionStep } from "@/components/QuestionStep";
import { CampusZone, ItemCategory, ItemType } from "@/lib/types";

const STEP_2_CATEGORIES: Array<{
  label: string;
  value: ItemCategory;
  icon: string;
}> = [
  { label: "ID CARD", value: "ID card", icon: "ID CARDS" },
  { label: "WALLET", value: "wallet", icon: "WALLETS" },
  { label: "PHONE", value: "phone", icon: "PHONES" },
  { label: "EARBUDS", value: "earbuds", icon: "OTHER" },
  { label: "KEYS", value: "keys", icon: "KEYS" },
  { label: "BAG / BACKPACK", value: "backpack", icon: "BAGS" },
  { label: "WATER BOTTLE", value: "water bottle", icon: "OTHER" },
  { label: "CHARGER / CABLE", value: "charger", icon: "OTHER" },
];

const COLOR_OPTIONS = [
  "Black",
  "Navy / Blue",
  "White / Silver",
  "Brown / Tan",
  "Red / Orange",
  "Olive / Green",
  "Gray",
  "Multicolor",
];

const MATERIAL_OPTIONS = [
  "Leather",
  "Metal / Steel",
  "Hard Plastic",
  "Canvas / Nylon",
  "Silicone / Rubber",
  "Fabric",
];

const SIZE_OPTIONS = ["Pocket-sized", "Small", "Medium", "Large"];

const BRAND_SUGGESTIONS: Record<ItemCategory, string[]> = {
  "ID card": ["Student ID", "Campus Pass", "Library Card", "Event Badge"],
  wallet: ["Tommy Hilfiger", "Fossil", "Levi's", "Wildcraft", "Unbranded"],
  phone: ["Apple iPhone", "Samsung Galaxy", "Google Pixel", "OnePlus"],
  earbuds: ["Apple AirPods", "Sony WF", "JBL", "Bose", "Samsung Buds"],
  keys: ["Honda", "Toyota", "Godrej", "Hostel Key", "Locker Key"],
  backpack: ["JanSport", "Wildcraft", "Nike", "American Tourister", "Herschel"],
  "water bottle": ["Hydro Flask", "Milton", "Cello", "Stanley", "Yeti"],
  charger: ["Apple", "Anker", "Samsung", "Lenovo", "UGREEN"],
};

const STEP_3_VENUES: Array<{ label: string; zone: CampusZone }> = [
  { label: "Library / Reading Hall", zone: "Library" },
  { label: "Canteen / Cafeteria / Coffee Counter", zone: "Canteen" },
  { label: "Main Block / Classrooms / Labs", zone: "Main Block" },
  { label: "Parking / Two-Wheeler Stand", zone: "Parking" },
  { label: "Sports Ground / Pavilion / Gym", zone: "Sports Ground" },
  { label: "Hostel Gate / Dorms / Event Hall", zone: "Hostel Gate" },
];

const SUB_LOCATIONS = [
  "Study Table / Reading Hall",
  "Classroom / Lab Bench",
  "Cafeteria / Coffee Counter",
  "Auditorium / Event Seats",
  "Bleachers / Pavilion",
  "Bike / Vehicle Stand",
  "Turnstile / Gate Booth",
  "Restroom / Locker Room",
];

const SETTING_TYPES = [
  "Indoor",
  "Outdoor",
  "Ground Floor",
  "2nd / Upper Floor",
  "3rd Floor / Quiet Pod",
];

const LANDMARK_SUGGESTIONS = [
  "Library 3rd Floor",
  "Main Block Room 204",
  "Canteen Coffee Counter",
  "Sports Ground Pavilion",
  "Parking Gate Booth",
  "Hostel Gate Turnstile",
];

const STEP_4_WHEN = [
  { label: "Today (within last few hours)", hoursAgo: 3 },
  { label: "Earlier today", hoursAgo: 9 },
  { label: "Yesterday", hoursAgo: 26 },
  { label: "This week", hoursAgo: 72 },
  { label: "Not sure", hoursAgo: 12 },
];

const STEP_5_LOST = ["Plain / Stock", "A few marks", "Very unique"];

const STEP_5_FOUND = [
  "With me",
  "Handed to Campus Help Desk / Security",
  "Left at the venue desk",
];

const CLUE_TAGS = [
  "Sticker / Decal",
  "Scratch / Dent",
  "Keychain / Charm",
  "Handwritten Initials",
  "Inside Card / Cash",
  "Custom Strap / Tape",
  "Crack / Broken Tab",
  "Lock Screen / Tag",
];

const STEP_6_HANDOVER = [
  "Campus Help Desk (Main Block, Ground Floor)",
  "Campus Security / Hostel Gate Desk",
  "Anonymous exchange with 6-char pickup code",
];

const SAMPLE_PHOTOS = [
  {
    id: "wallet",
    label: "BLACK WALLET",
    image: "/items/wallet-black.svg",
    category: "wallet" as ItemCategory,
    color: "Black",
    brand: "Tommy Hilfiger",
    material: "Leather",
    desc: "Black Tommy Hilfiger leather bifold wallet.",
    clues:
      "Has a small silver zipper inside the coin pocket, a folded 200-rupee note in the hidden slot, and a metro transit card with an orange corner sticker.",
  },
  {
    id: "id",
    label: "STUDENT ID CARD",
    image: "/items/id-card-blue.svg",
    category: "ID card" as ItemCategory,
    color: "Navy / Blue",
    brand: "Campus Pass",
    material: "Hard Plastic",
    desc: "Blue and white student ID card in a clear plastic sleeve on a dark blue lanyard.",
    clues:
      "Small yellow smiley sticker on the back of the sleeve, slight rust on the silver clip, and a folded paper bus ticket tucked behind the card.",
  },
  {
    id: "earbuds",
    label: "EARBUDS",
    image: "/items/earbuds-black.svg",
    category: "earbuds" as ItemCategory,
    color: "Black",
    brand: "Sony WF",
    material: "Hard Plastic",
    desc: "Matte black Sony wireless earbuds charging case.",
    clues:
      "Left earbud has a copper-colored foam tip, tiny scratch across the gold Sony logo, and clear tape reinforcing the hinge.",
  },
];

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();

  const initialType: ItemType =
    searchParams.get("type") === "found" ? "found" : "lost";

  const [step, setStep] = useState(1);
  const [flashingOption, setFlashingOption] = useState<string | null>(null);

  // Step 1
  const [reportType, setReportType] = useState<ItemType>(initialType);

  // Step 2: Detailed Item Info
  const [category, setCategory] = useState<ItemCategory>("wallet");
  const [itemColor, setItemColor] = useState("Black");
  const [itemBrand, setItemBrand] = useState("");
  const [itemMaterial, setItemMaterial] = useState("");
  const [itemSize, setItemSize] = useState("");
  const [itemDetailsText, setItemDetailsText] = useState("");

  // Step 3: Detailed Location Questions
  const [venueLabel, setVenueLabel] = useState("Library / Reading Hall");
  const [zone, setZone] = useState<CampusZone>("Library");
  const [subLocation, setSubLocation] = useState("");
  const [settingType, setSettingType] = useState("");
  const [landmark, setLandmark] = useState("");
  const [spotNotes, setSpotNotes] = useState("");

  // Step 4: Time
  const [whenLabel, setWhenLabel] = useState("Today (within last few hours)");
  const [hoursAgo, setHoursAgo] = useState(3);

  // Step 5: Distinctiveness / Location + Secret Clues Writing Space
  const [branchAnswer, setBranchAnswer] = useState("A few marks");
  const [selectedClueTags, setSelectedClueTags] = useState<string[]>([]);
  const [secretCluesText, setSecretCluesText] = useState("");

  // Step 6: Handover
  const [handover, setHandover] = useState("");

  // Step 7: Photo + Final Notes
  const [photoData, setPhotoData] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function advanceAfterFlash(optionKey: string, action: () => void) {
    setFlashingOption(optionKey);
    const delay = prefersReduced ? 0 : 120;
    setTimeout(() => {
      action();
      setFlashingOption(null);
      setStep((s) => Math.min(7, s + 1));
    }, delay);
  }

  function toggleClueTag(tag: string) {
    setSelectedClueTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoData(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function applySamplePhoto(sample: (typeof SAMPLE_PHOTOS)[number]) {
    setPhotoData(sample.image);
    setCategory(sample.category);
    setItemColor(sample.color);
    setItemBrand(sample.brand);
    setItemMaterial(sample.material);
    setItemDetailsText(sample.desc);
    setSecretCluesText(sample.clues);
    if (sample.id === "wallet") {
      setZone("Library");
      setVenueLabel("Library / Reading Hall");
      setLandmark("Library 3rd Floor");
    } else if (sample.id === "id") {
      setZone("Hostel Gate");
      setVenueLabel("Hostel Gate / Dorms / Event Hall");
      setLandmark("Hostel Gate Turnstile");
    } else if (sample.id === "earbuds") {
      setZone("Canteen");
      setVenueLabel("Canteen / Cafeteria / Coffee Counter");
      setLandmark("Canteen Coffee Counter");
    }
  }

  async function handleFinish() {
    setSubmitting(true);
    setError(null);
    try {
      const targetTimestamp = new Date(
        Date.now() - hoursAgo * 3600 * 1000
      ).toISOString();

      // Sentence 1: General public summary (kept safe by Vision fallback & Gemini)
      const publicSummary = [
        `${itemColor} ${itemBrand ? `${itemBrand} ` : ""}${category}`,
        itemMaterial ? `(${itemMaterial}${itemSize ? `, ${itemSize}` : ""})` : itemSize ? `(${itemSize})` : "",
        `${reportType === "lost" ? "lost" : "found"} near ${landmark || venueLabel}`,
        subLocation ? `at ${subLocation}` : "",
        settingType ? `(${settingType})` : "",
      ]
        .filter(Boolean)
        .join(" ")
        .trim() + ".";

      const extraPublicParts = [
        itemDetailsText.trim(),
        spotNotes.trim() ? `Spot details: ${spotNotes.trim()}` : "",
        `Timeframe: ${whenLabel}`,
        branchAnswer ? `Status: ${branchAnswer}` : "",
        handover ? `Handover: ${handover}` : "",
        extraNote.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const composedDescription = [
        publicSummary,
        extraPublicParts,
      ]
        .filter(Boolean)
        .join(" ");

      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: reportType,
          categoryHint: category,
          description: composedDescription,
          imageBase64: photoData.startsWith("data:image/") ? photoData : undefined,
          zone,
          timestamp: targetTimestamp,
          reporter_name: "Campus Reporter",
          private_details:
            secretCluesText.trim().length > 0
              ? secretCluesText
                  .split(/[.;,\n]+/)
                  .map((s) => s.trim())
                  .filter((s) => s.length > 4)
                  .slice(0, 5)
              : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit report");

      if (typeof window !== "undefined" && data.item?.id) {
        const prev = JSON.parse(
          localStorage.getItem("lfd_my_reports") || "[]"
        ) as string[];
        localStorage.setItem(
          "lfd_my_reports",
          JSON.stringify([data.item.id, ...prev.filter((id) => id !== data.item.id)])
        );
      }

      router.push(`/matches?from=${encodeURIComponent(data.item?.id ?? "")}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      setSubmitting(false);
    }
  }

  function OptionRow({
    optionKey,
    label,
    onClick,
    index,
    selected = false,
  }: {
    optionKey: string;
    label: string;
    onClick: () => void;
    index: number;
    selected?: boolean;
  }) {
    const isFlashing = flashingOption === optionKey;
    return (
      <motion.button
        type="button"
        onClick={onClick}
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReduced ? { duration: 0 } : { duration: 0.25, delay: index * 0.05 }
        }
        className={`w-full flex items-center justify-between border-2 border-[var(--ink)] px-5 py-3.5 text-left transition-colors ${
          isFlashing || selected
            ? "bg-[var(--accent)] text-[var(--ink)]"
            : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/30"
        }`}
      >
        <span className="font-display text-2xl sm:text-3xl leading-none">
          {label}
        </span>
        <ArrowRightIcon className="w-5 h-5 shrink-0" />
      </motion.button>
    );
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

      {/* Step 1/7 */}
      {step === 1 && (
        <QuestionStep
          stepKey={1}
          current={1}
          total={7}
          question="WHAT ARE YOU REPORTING?"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                {
                  key: "lost",
                  title: "I LOST SOMETHING",
                  sub: "Search open found items & verify",
                  icon: "WALLETS",
                },
                {
                  key: "found",
                  title: "I FOUND SOMETHING",
                  sub: "Log evidence & protect private clues",
                  icon: "KEYS",
                },
              ] as const
            ).map((card, i) => {
              const isFlashing = flashingOption === card.key;
              return (
                <motion.button
                  key={card.key}
                  type="button"
                  onClick={() =>
                    advanceAfterFlash(card.key, () => setReportType(card.key))
                  }
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    prefersReduced ? { duration: 0 } : { duration: 0.25, delay: i * 0.07 }
                  }
                  className={`hard-press border-2 border-[var(--ink)] p-6 text-left flex flex-col justify-between gap-6 ${
                    isFlashing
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
                    <p className="mt-2 font-mono-label text-[var(--ink)]/75">
                      {card.sub}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </QuestionStep>
      )}

      {/* Step 2/7: Category + Detailed Item Options & Writing Space */}
      {step === 2 && (
        <QuestionStep
          stepKey={2}
          current={2}
          total={7}
          question="WHAT KIND OF ITEM & DETAILS?"
          subtitle="Pick a category, select colour/brand/material, and add any specific item notes."
          onBack={() => setStep(1)}
        >
          <div className="space-y-6">
            {/* Category Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STEP_2_CATEGORIES.map((cat) => {
                const selected = category === cat.value;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`border-2 border-[var(--ink)] p-3 text-left flex flex-col gap-2 transition-colors ${
                      selected
                        ? "bg-[var(--accent)] text-[var(--ink)] hard-shadow"
                        : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
                    }`}
                  >
                    <CategoryIcon category={cat.icon} className="w-5 h-5" />
                    <span className="font-display text-xl leading-none">
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Detailed Item Selectors + Writing Space */}
            <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 space-y-5 hard-shadow">
              {/* Primary Colour */}
              <div className="space-y-2">
                <div className="font-mono-label font-semibold">
                  1. PRIMARY COLOUR
                </div>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setItemColor(c)}
                      className={`border-2 border-[var(--ink)] px-3 py-1 font-mono-label text-[11px] ${
                        itemColor === c
                          ? "bg-[var(--ink)] text-[var(--paper)]"
                          : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/30"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand / Model */}
              <div className="space-y-2">
                <label
                  htmlFor="item-brand-input"
                  className="block font-mono-label font-semibold"
                >
                  2. BRAND OR MODEL (SELECT OR TYPE)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(BRAND_SUGGESTIONS[category] ?? []).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setItemBrand(b)}
                      className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] ${
                        itemBrand === b
                          ? "bg-[var(--accent)] font-semibold"
                          : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <input
                  id="item-brand-input"
                  type="text"
                  value={itemBrand}
                  onChange={(e) => setItemBrand(e.target.value)}
                  placeholder="Type brand, model, or edition (e.g. Tommy Hilfiger, iPhone 15 Pro, 32oz)..."
                  className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
                />
              </div>

              {/* Material & Size */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="font-mono-label font-semibold">
                    3. MATERIAL (OPTIONAL)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MATERIAL_OPTIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setItemMaterial((prev) => (prev === m ? "" : m))
                        }
                        className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] ${
                          itemMaterial === m
                            ? "bg-[var(--ink)] text-[var(--paper)]"
                            : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-mono-label font-semibold">
                    4. SIZE (OPTIONAL)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SIZE_OPTIONS.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setItemSize((prev) => (prev === sz ? "" : sz))}
                        className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] ${
                          itemSize === sz
                            ? "bg-[var(--ink)] text-[var(--paper)]"
                            : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Writing Space for Item Details */}
              <div className="space-y-1.5">
                <label
                  htmlFor="item-details-text"
                  className="block font-mono-label font-semibold"
                >
                  5. WRITE MORE ABOUT THE ITEM (SHAPE, CASE, POCKETS, ACCESSORIES)
                </label>
                <textarea
                  id="item-details-text"
                  rows={3}
                  value={itemDetailsText}
                  onChange={(e) => setItemDetailsText(e.target.value)}
                  placeholder="Describe the item in your own words — e.g. matte bifold cut, clear MagSafe bumper case, braided USB-C cable, dark blue lanyard..."
                  className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)]"
            >
              <span className="font-display text-3xl leading-none">
                CONTINUE TO LOCATION
              </span>
              <ArrowRightIcon className="w-6 h-6" />
            </button>
          </div>
        </QuestionStep>
      )}

      {/* Step 3/7: Detailed Location Questions + Writing Space */}
      {step === 3 && (
        <QuestionStep
          stepKey={3}
          current={3}
          total={7}
          question="WHERE ON CAMPUS OR VENUE WAS IT?"
          subtitle="Select the campus zone, exact spot, and building/room details so the matcher narrows down the right area."
          onBack={() => setStep(2)}
        >
          <div className="space-y-5">
            {/* Q1: Venue Type */}
            <div className="space-y-2">
              <div className="font-mono-label font-semibold">
                1. TYPE OF PLACE
              </div>
              <div className="space-y-2">
                {STEP_3_VENUES.map((v, idx) => (
                  <OptionRow
                    key={v.label}
                    optionKey={v.label}
                    label={v.label.toUpperCase()}
                    index={idx}
                    selected={venueLabel === v.label}
                    onClick={() => {
                      setVenueLabel(v.label);
                      setZone(v.zone);
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Q2-Q5: Detailed Location Questions & Writing Box */}
            <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 space-y-5 hard-shadow">
              <div className="space-y-2">
                <div className="font-mono-label font-semibold">
                  2. EXACT SPOT / MICRO-LOCATION
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUB_LOCATIONS.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() =>
                        setSubLocation((prev) => (prev === sub ? "" : sub))
                      }
                      className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] ${
                        subLocation === sub
                          ? "bg-[var(--ink)] text-[var(--paper)]"
                          : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-mono-label font-semibold">
                  3. INDOOR / OUTDOOR OR FLOOR LEVEL
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SETTING_TYPES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setSettingType((prev) => (prev === st ? "" : st))
                      }
                      className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] ${
                        settingType === st
                          ? "bg-[var(--ink)] text-[var(--paper)]"
                          : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="landmark-input"
                  className="block font-mono-label font-semibold text-[var(--ink)]"
                >
                  4. BUILDING, ROOM, GATE, OR LANDMARK NAME
                </label>
                <input
                  id="landmark-input"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Library 3rd Floor, Main Block Room 204, Canteen Coffee Counter..."
                  className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
                />
                <div className="flex flex-wrap gap-1.5">
                  {LANDMARK_SUGGESTIONS.map((place) => (
                    <button
                      key={place}
                      type="button"
                      onClick={() => setLandmark(place)}
                      className={`border border-[var(--ink)] px-2 py-0.5 font-mono-label text-[11px] ${
                        landmark === place
                          ? "bg-[var(--accent)] font-semibold"
                          : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                      }`}
                    >
                      {place}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="spot-notes"
                  className="block font-mono-label font-semibold text-[var(--ink)]"
                >
                  5. WRITE LOCATION DETAILS (NEARBY SIGN, SEAT ROW, EXIT, OR PATH)
                </label>
                <textarea
                  id="spot-notes"
                  rows={3}
                  value={spotNotes}
                  onChange={(e) => setSpotNotes(e.target.value)}
                  placeholder="Describe where you last saw or found it — e.g. tucked between two chairs near the east exit, beside the coffee pickup counter..."
                  className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(4)}
              className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)]"
            >
              <span className="font-display text-3xl leading-none">
                CONTINUE TO TIME
              </span>
              <ArrowRightIcon className="w-6 h-6" />
            </button>
          </div>
        </QuestionStep>
      )}

      {/* Step 4/7 */}
      {step === 4 && (
        <QuestionStep
          stepKey={4}
          current={4}
          total={7}
          question="WHEN WAS IT?"
          onBack={() => setStep(3)}
        >
          <div className="space-y-2.5">
            {STEP_4_WHEN.map((w, idx) => (
              <OptionRow
                key={w.label}
                optionKey={w.label}
                label={w.label.toUpperCase()}
                index={idx}
                onClick={() =>
                  advanceAfterFlash(w.label, () => {
                    setWhenLabel(w.label);
                    setHoursAgo(w.hoursAgo);
                  })
                }
              />
            ))}
          </div>
        </QuestionStep>
      )}

      {/* Step 5/7 (Branching Lost vs Found + Distinguishing Clues Writing Space) */}
      {step === 5 && (
        <QuestionStep
          stepKey={`5-${reportType}`}
          current={5}
          total={7}
          question={
            reportType === "lost"
              ? "HOW DISTINCTIVE IS IT?"
              : "WHERE IS IT NOW & WHAT CLUES ARE ON IT?"
          }
          subtitle="These hidden details power the 3-question owner quiz and stay off public boards."
          onBack={() => setStep(4)}
        >
          <div className="space-y-5">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {(reportType === "lost" ? STEP_5_LOST : STEP_5_FOUND).map(
                (opt) => {
                  const selected = branchAnswer === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setBranchAnswer(opt)}
                      className={`border-2 border-[var(--ink)] px-4 py-3 text-left font-display text-2xl leading-none transition-colors ${
                        selected
                          ? "bg-[var(--accent)] text-[var(--ink)] hard-shadow"
                          : "bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--accent)]/25"
                      }`}
                    >
                      {opt.toUpperCase()}
                    </button>
                  );
                }
              )}
            </div>

            <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-5 space-y-4 hard-shadow">
              <div className="space-y-2">
                <div className="font-mono-label font-semibold">
                  SELECT ANY DISTINGUISHING CLUES PRESENT (MULTI-SELECT)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CLUE_TAGS.map((tag) => {
                    const active = selectedClueTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleClueTag(tag)}
                        className={`border border-[var(--ink)] px-2.5 py-1 font-mono-label text-[11px] ${
                          active
                            ? "bg-[var(--ink)] text-[var(--paper)]"
                            : "bg-[var(--paper)] hover:bg-[var(--accent)]/30"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="secret-clues-text"
                  className="block font-mono-label font-semibold text-[var(--ink)]"
                >
                  WRITE SECRET / OWNER-ONLY DETAILS (SEALED FOR VERIFICATION)
                </label>
                <textarea
                  id="secret-clues-text"
                  rows={4}
                  value={secretCluesText}
                  onChange={(e) => setSecretCluesText(e.target.value)}
                  placeholder="List 2–4 details only the real owner would know — e.g. yellow mountain sticker near base, initials R.K. under cap, folded 200-rupee note inside hidden slot, cracked bottom-right edge..."
                  className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(6)}
              className="hard-press w-full flex items-center justify-between border-2 border-[var(--ink)] bg-[var(--accent)] px-6 py-4 text-[var(--ink)]"
            >
              <span className="font-display text-3xl leading-none">
                CONTINUE TO HANDOVER
              </span>
              <ArrowRightIcon className="w-6 h-6" />
            </button>
          </div>
        </QuestionStep>
      )}

      {/* Step 6/7 */}
      {step === 6 && (
        <QuestionStep
          stepKey={6}
          current={6}
          total={7}
          question="HOW SHOULD IT BE HANDED OVER?"
          onBack={() => setStep(5)}
        >
          <div className="space-y-2.5">
            {STEP_6_HANDOVER.map((opt, idx) => (
              <OptionRow
                key={opt}
                optionKey={opt}
                label={opt.toUpperCase()}
                index={idx}
                onClick={() =>
                  advanceAfterFlash(opt, () => setHandover(opt))
                }
              />
            ))}
          </div>
        </QuestionStep>
      )}

      {/* Step 7/7 */}
      {step === 7 && (
        <QuestionStep
          stepKey={7}
          current={7}
          total={7}
          question="ADD A PHOTO & FINAL NOTES"
          subtitle="You'll land on a ranked list built from your answers, and can fine-tune it there."
          onBack={() => setStep(6)}
        >
          <div className="space-y-5">
            <label className="block cursor-pointer border-2 border-dashed border-[var(--ink)] bg-[var(--paper)] p-6 text-center hover:bg-[var(--accent)]/20 transition-colors">
              <div className="font-display text-3xl text-[var(--ink)]">
                {photoData ? "PHOTO ATTACHED · TAP TO REPLACE" : "DROP OR SELECT A PHOTO"}
              </div>
              <div className="mt-1 font-mono-label text-[var(--ink)]/70">
                ANALYZED BY VISION AGENT · PERSONAL DETAILS REDACTED
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {photoData && (
              <div className="border-2 border-[var(--ink)] p-2 bg-[var(--paper)] inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoData}
                  alt="Selected item preview"
                  className="h-28 w-40 object-cover border border-[var(--ink)]"
                />
              </div>
            )}

            {/* 3 Sample Photo Chips for Demo */}
            <div className="space-y-2">
              <div className="font-mono-label text-[var(--ink)]/75">
                OR TRY A DEMO SAMPLE:
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => applySamplePhoto(sample)}
                    className={`border-2 border-[var(--ink)] px-3 py-1.5 font-mono-label font-semibold ${
                      photoData === sample.image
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
              <label
                htmlFor="extraNote"
                className="block font-mono-label font-semibold text-[var(--ink)] mb-1.5"
              >
                ADDITIONAL NOTES FOR THE MATCHER (OPTIONAL)
              </label>
              <textarea
                id="extraNote"
                rows={4}
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="Write anything else that could help match your report — e.g. bus route number, nearby shop, reward/urgency notes..."
                className="w-full border-2 border-[var(--ink)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink)]/45 focus:outline-none focus:bg-[var(--accent)]/15"
              />
            </div>

            {/* Summary Strip */}
            <div className="border-2 border-[var(--ink)] bg-[var(--paper)] p-3.5 font-mono-label text-[11px] space-y-1">
              <div className="font-semibold">READY TO RUN AGENTS:</div>
              <div>
                {reportType.toUpperCase()} · {itemColor.toUpperCase()}{" "}
                {itemBrand ? `${itemBrand.toUpperCase()} ` : ""}
                {category.toUpperCase()} ·{" "}
                {(landmark || venueLabel).toUpperCase()}
                {subLocation ? ` (${subLocation.toUpperCase()})` : ""}
              </div>
            </div>

            {error && (
              <div className="border-2 border-[var(--ink)] bg-[var(--danger)] px-4 py-3 font-mono-label text-white">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleFinish}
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
