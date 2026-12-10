import { CampusZone, ItemCategory, ItemType } from "@/lib/types";

export interface QuizDraft {
  reportType: ItemType;
  category: ItemCategory;
  itemColor: string;
  itemBrand: string;
  itemMaterial: string;
  itemSize: string;
  itemDetailsText: string;
  venueLabel: string;
  zone: CampusZone;
  subLocation: string;
  settingType: string;
  landmark: string;
  spotNotes: string;
  whenLabel: string;
  hoursAgo: number;
  branchAnswer: string;
  selectedClueTags: string[];
  secretCluesText: string;
  handover: string;
  photoData: string;
  extraNote: string;
}

export const STEP_2_CATEGORIES: Array<{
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

export const COLOR_OPTIONS = [
  "Black",
  "Navy / Blue",
  "White / Silver",
  "Brown / Tan",
  "Red / Orange",
  "Olive / Green",
  "Gray",
  "Multicolor",
];

export const MATERIAL_OPTIONS = [
  "Leather",
  "Metal / Steel",
  "Hard Plastic",
  "Canvas / Nylon",
  "Silicone / Rubber",
  "Fabric",
];

export const SIZE_OPTIONS = ["Pocket-sized", "Small", "Medium", "Large"];

export const BRAND_SUGGESTIONS: Record<ItemCategory, string[]> = {
  "ID card": ["Student ID", "Campus Pass", "Library Card", "Event Badge"],
  wallet: ["Tommy Hilfiger", "Fossil", "Levi's", "Wildcraft", "Unbranded"],
  phone: ["Apple iPhone", "Samsung Galaxy", "Google Pixel", "OnePlus"],
  earbuds: ["Apple AirPods", "Sony WF", "JBL", "Bose", "Samsung Buds"],
  keys: ["Honda", "Toyota", "Godrej", "Hostel Key", "Locker Key"],
  backpack: ["JanSport", "Wildcraft", "Nike", "American Tourister", "Herschel"],
  "water bottle": ["Hydro Flask", "Milton", "Cello", "Stanley", "Yeti"],
  charger: ["Apple", "Anker", "Samsung", "Lenovo", "UGREEN"],
};

export const STEP_3_VENUES: Array<{ label: string; zone: CampusZone }> = [
  { label: "Library / Reading Hall", zone: "Library" },
  { label: "Canteen / Cafeteria / Coffee Counter", zone: "Canteen" },
  { label: "Main Block / Classrooms / Labs", zone: "Main Block" },
  { label: "Parking / Two-Wheeler Stand", zone: "Parking" },
  { label: "Sports Ground / Pavilion / Gym", zone: "Sports Ground" },
  { label: "Hostel Gate / Dorms / Event Hall", zone: "Hostel Gate" },
];

export const SUB_LOCATIONS = [
  "Study Table / Reading Hall",
  "Classroom / Lab Bench",
  "Cafeteria / Coffee Counter",
  "Auditorium / Event Seats",
  "Bleachers / Pavilion",
  "Bike / Vehicle Stand",
  "Turnstile / Gate Booth",
  "Restroom / Locker Room",
];

export const SETTING_TYPES = [
  "Indoor",
  "Outdoor",
  "Ground Floor",
  "2nd / Upper Floor",
  "3rd Floor / Quiet Pod",
];

export const LANDMARK_SUGGESTIONS = [
  "Library 3rd Floor",
  "Main Block Room 204",
  "Canteen Coffee Counter",
  "Sports Ground Pavilion",
  "Parking Gate Booth",
  "Hostel Gate Turnstile",
];

export const STEP_4_WHEN = [
  { label: "Today (within last few hours)", hoursAgo: 3 },
  { label: "Earlier today", hoursAgo: 9 },
  { label: "Yesterday", hoursAgo: 26 },
  { label: "This week", hoursAgo: 72 },
  { label: "Not sure", hoursAgo: 12 },
];

export const STEP_5_LOST = ["Plain / Stock", "A few marks", "Very unique"];

export const STEP_5_FOUND = [
  "With me",
  "Handed to Campus Help Desk / Security",
  "Left at the venue desk",
];

export const CLUE_TAGS = [
  "Sticker / Decal",
  "Scratch / Dent",
  "Keychain / Charm",
  "Handwritten Initials",
  "Inside Card / Cash",
  "Custom Strap / Tape",
  "Crack / Broken Tab",
  "Lock Screen / Tag",
];

export const STEP_6_HANDOVER = [
  "Campus Help Desk (Main Block, Ground Floor)",
  "Campus Security / Hostel Gate Desk",
  "Anonymous exchange with 6-char pickup code",
];

export const SAMPLE_PHOTOS = [
  {
    id: "wallet",
    label: "BLACK WALLET",
    image: "/items/wallet-black.svg",
    category: "wallet" as ItemCategory,
    color: "Black",
    brand: "Tommy Hilfiger",
    material: "Leather",
    zone: "Library" as CampusZone,
    venueLabel: "Library / Reading Hall",
    landmark: "Library 3rd Floor",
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
    zone: "Hostel Gate" as CampusZone,
    venueLabel: "Hostel Gate / Dorms / Event Hall",
    landmark: "Hostel Gate Turnstile",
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
    zone: "Canteen" as CampusZone,
    venueLabel: "Canteen / Cafeteria / Coffee Counter",
    landmark: "Canteen Coffee Counter",
    desc: "Matte black Sony wireless earbuds charging case.",
    clues:
      "Left earbud has a copper-colored foam tip, tiny scratch across the gold Sony logo, and clear tape reinforcing the hinge.",
  },
];
