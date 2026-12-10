import { StoreData } from "./types";

/**
 * Generates deterministic realistic seed data:
 * - 12 lost items + 12 found items
 * - 6 true pairs (same object described differently by loser vs finder)
 * - 6 distractors per side across the 8 categories
 * - Initial system boot log
 */
export function getSeedData(): StoreData {
  // Base time relative to a recent campus day so timestamps look realistic and consistent
  const base = new Date("2026-12-10T08:00:00.000Z").getTime();
  const hoursAgo = (h: number) => new Date(base - h * 3600 * 1000).toISOString();

  return {
    items: [
      // =========================================================
      // 6 TRUE PAIRS (Lost side: L-01..L-06, Found side: F-01..F-06)
      // =========================================================

      // PAIR 1: Water Bottle (Hydro Flask navy)
      {
        id: "L-01",
        type: "lost",
        category: "water bottle",
        title: "Navy blue insulated steel bottle",
        color: "navy blue",
        brand: "Hydro Flask",
        public_description:
          "32oz matte navy insulated water bottle with a black loop cap, left near the third floor study tables.",
        private_details: [
          "Yellow mountain peak sticker near the base",
          "Small dent on the bottom right rim",
          "Initials R.K. written in silver marker under the cap",
        ],
        zone: "Library",
        timestamp: hoursAgo(18),
        image_url: "/items/bottle-navy.svg",
        status: "open",
        reporter_name: "Rohan Kapoor",
      },
      {
        id: "F-01",
        type: "found",
        category: "water bottle",
        title: "Dark blue metal flask with sticker",
        color: "navy blue",
        brand: "Hydro Flask",
        public_description:
          "Heavy dark blue stainless water bottle found beside a power outlet in the Library reading hall.",
        private_details: [
          "Has a yellow outdoor mountain decal near the bottom",
          "Dented base edge on one side",
          "Handwritten R.K. on the underside of the lid",
        ],
        zone: "Library",
        timestamp: hoursAgo(15),
        image_url: "/items/bottle-navy.svg",
        status: "open",
        reporter_name: "Library Desk Staff",
      },

      // PAIR 2: Earbuds (Sony WF-1000XM4 black)
      {
        id: "L-02",
        type: "lost",
        category: "earbuds",
        title: "Black wireless earbuds in charging case",
        color: "black",
        brand: "Sony",
        public_description:
          "Matte black Sony noise-canceling earbuds case slipped out of my hoodie pocket after lunch.",
        private_details: [
          "Left earbud has a copper-colored foam tip",
          "Tiny scratch across the gold Sony logo on top",
          "Thin clear silicone bumper taped on the hinge",
        ],
        zone: "Canteen",
        timestamp: hoursAgo(26),
        image_url: "/items/earbuds-black.svg",
        status: "open",
        reporter_name: "Ananya Verma",
      },
      {
        id: "F-02",
        type: "found",
        category: "earbuds",
        title: "Sony matte black earbud pod case",
        color: "black",
        brand: "Sony",
        public_description:
          "Found a small black charging case with both buds inside on a bench between Canteen and Main Block.",
        private_details: [
          "Mismatched copper foam ear tip on the left bud",
          "Scuff right over the gold lettering on the lid",
          "Clear tape reinforcing the back hinge",
        ],
        zone: "Main Block",
        timestamp: hoursAgo(23),
        image_url: "/items/earbuds-black.svg",
        status: "open",
        reporter_name: "Vikram Nair",
      },

      // PAIR 3: Backpack (JanSport olive green)
      {
        id: "L-03",
        type: "lost",
        category: "backpack",
        title: "Olive green canvas college backpack",
        color: "olive green",
        brand: "JanSport",
        public_description:
          "Medium olive green backpack with brown suede bottom left by the bleachers during evening practice.",
        private_details: [
          "Brass NASA enamel pin on the front pocket",
          "Spiral notebook with physics formulas inside",
          "Broken zipper pull replaced with a blue paracord loop",
        ],
        zone: "Sports Ground",
        timestamp: hoursAgo(30),
        image_url: "/items/backpack-olive.svg",
        status: "open",
        reporter_name: "Siddharth Menon",
      },
      {
        id: "F-03",
        type: "found",
        category: "backpack",
        title: "Green JanSport bag with suede base",
        color: "olive green",
        brand: "JanSport",
        public_description:
          "Picked up an unattended green fabric rucksack near the Sports Ground pavilion bench.",
        private_details: [
          "Space agency metal pin pinned to front pouch",
          "Contains a spiral physics notebook",
          "Front zip uses a tied blue cord instead of original tab",
        ],
        zone: "Sports Ground",
        timestamp: hoursAgo(28),
        image_url: "/items/backpack-olive.svg",
        status: "open",
        reporter_name: "Coach Verma",
      },

      // PAIR 4: Charger (Apple 67W USB-C MacBook charger)
      {
        id: "L-04",
        type: "lost",
        category: "charger",
        title: "White laptop USB-C power adapter",
        color: "white",
        brand: "Apple",
        public_description:
          "White MacBook brick charger with long braided USB-C cable forgotten in Room 204 after lab.",
        private_details: [
          "Neon green cable tie wrapped near the brick",
          "Faint pencil mark 'CS-302' on the side of adapter",
          "Slightly bent left metal prong on the plug",
        ],
        zone: "Main Block",
        timestamp: hoursAgo(12),
        image_url: "/items/charger-white.svg",
        status: "open",
        reporter_name: "Meera Iyer",
      },
      {
        id: "F-04",
        type: "found",
        category: "charger",
        title: "Apple white brick charger & cord",
        color: "white",
        brand: "Apple",
        public_description:
          "Found a white Apple USB-C power brick plugged into the wall strip in Main Block second floor.",
        private_details: [
          "Bright green velcro strap tied on the cable",
          "Handwritten CS-302 in pencil on the adapter housing",
          "One plug pin is slightly crooked",
        ],
        zone: "Main Block",
        timestamp: hoursAgo(10),
        image_url: "/items/charger-white.svg",
        status: "open",
        reporter_name: "Lab Assistant",
      },

      // PAIR 5: Keys (Honda bike key + brass hostel tag)
      {
        id: "L-05",
        type: "lost",
        category: "keys",
        title: "Motorcycle key with red rubber fob",
        color: "silver and red",
        brand: "Honda",
        public_description:
          "Set of two keys on a split ring dropped somewhere along the two-wheeler stand lane.",
        private_details: [
          "Small brass tag stamped with number 412",
          "Keychain has a miniature Rubik's cube charm",
          "Black Honda key head has a chipped corner",
        ],
        zone: "Parking",
        timestamp: hoursAgo(14),
        image_url: "/items/keys-red.svg",
        status: "open",
        reporter_name: "Arjun Patel",
      },
      {
        id: "F-05",
        type: "found",
        category: "keys",
        title: "Bike key bunch with puzzle charm",
        color: "silver and red",
        brand: "Honda",
        public_description:
          "Found a pair of keys with a red tag lying near the Main Block parking exit footpath.",
        private_details: [
          "Brass oval tag engraved 412",
          "Mini Rubik's cube plastic keychain attached",
          "Chipped plastic edge on the main Honda key",
        ],
        zone: "Parking",
        timestamp: hoursAgo(11),
        image_url: "/items/keys-red.svg",
        status: "open",
        reporter_name: "Campus Security",
      },

      // PAIR 6: ID Card (Student Smart ID in clear sleeve)
      {
        id: "L-06",
        type: "lost",
        category: "ID card",
        title: "Student campus ID card in clear holder",
        color: "blue and white",
        brand: "Campus Pass",
        public_description:
          "Plastic university ID card in a transparent sleeve with a dark blue lanyard, lost walking to the hostel.",
        private_details: [
          "Small smiley sticker on the back of the sleeve",
          "Lanyard clip is silver with a slight rust spot",
          "Tucked folded bus pass behind the ID card",
        ],
        zone: "Hostel Gate",
        timestamp: hoursAgo(20),
        image_url: "/items/id-card-blue.svg",
        status: "open",
        reporter_name: "Neha Sharma",
      },
      {
        id: "F-06",
        type: "found",
        category: "ID card",
        title: "University ID badge on blue strap",
        color: "blue and white",
        brand: "Campus Pass",
        public_description:
          "Turned in a student ID badge inside a clear plastic pouch found near the Hostel Gate turnstile.",
        private_details: [
          "Yellow smiley sticker stuck on the rear plastic",
          "Folded paper bus ticket tucked behind the card",
          "Metal swivel hook shows minor rust",
        ],
        zone: "Hostel Gate",
        timestamp: hoursAgo(18),
        image_url: "/items/id-card-blue.svg",
        status: "open",
        reporter_name: "Hostel Warden",
      },

      // =========================================================
      // 6 LOST DISTRACTORS (L-07..L-12)
      // =========================================================

      {
        id: "L-07",
        type: "lost",
        category: "phone",
        title: "Midnight blue iPhone 15 in silicone case",
        color: "dark blue",
        brand: "Apple",
        public_description:
          "iPhone 15 with a dark blue MagSafe case left on a table near the Canteen coffee counter.",
        private_details: [
          "Lock screen wallpaper shows a golden retriever",
          "Small hairline crack near the bottom speaker grille",
          "Emergency contact note slipped inside the case",
        ],
        zone: "Canteen",
        timestamp: hoursAgo(8),
        image_url: "/items/phone-blue.svg",
        status: "open",
        reporter_name: "Kabir Das",
      },
      {
        id: "L-08",
        type: "lost",
        category: "wallet",
        title: "Tan leather slim cardholder wallet",
        color: "tan brown",
        brand: "Fossil",
        public_description:
          "Thin tan Fossil card wallet slipped out near the Parking bicycle racks.",
        private_details: [
          "Embossed monogram 'D.S.' on bottom corner",
          "Contains a green gym membership card",
          "Stitched seam coming loose on the back pocket",
        ],
        zone: "Parking",
        timestamp: hoursAgo(36),
        image_url: "/items/wallet-tan.svg",
        status: "open",
        reporter_name: "Dev Singh",
      },
      {
        id: "L-09",
        type: "lost",
        category: "water bottle",
        title: "Silver steel flask with black cap",
        color: "silver",
        brand: "Milton",
        public_description:
          "Plain brushed silver 1-liter steel water bottle missing from the Sports Ground dugout.",
        private_details: [
          "Blue rubber band wrapped around the neck",
          "Name 'Tanya' scratched lightly on the base",
          "Inside cap has a missing silicone ring",
        ],
        zone: "Sports Ground",
        timestamp: hoursAgo(22),
        image_url: "/items/bottle-silver.svg",
        status: "open",
        reporter_name: "Tanya Joshi",
      },
      {
        id: "L-10",
        type: "lost",
        category: "earbuds",
        title: "White AirPods Pro case",
        color: "white",
        brand: "Apple",
        public_description:
          "Glossy white AirPods Pro charging case dropped near the Main Block auditorium steps.",
        private_details: [
          "Black sharpie dot inside the lid",
          "Right earbud stem has a tiny ink smudge",
          "Serial ends in 7Q9",
        ],
        zone: "Main Block",
        timestamp: hoursAgo(16),
        image_url: "/items/earbuds-white.svg",
        status: "open",
        reporter_name: "Ishaan Roy",
      },
      {
        id: "L-11",
        type: "lost",
        category: "backpack",
        title: "Black nylon laptop backpack",
        color: "black",
        brand: "Wildcraft",
        public_description:
          "Black padded laptop bag with two side mesh pockets misplaced at the Hostel Gate parcel desk.",
        private_details: [
          "Red luggage tag with 'BLR' inside side pocket",
          "Contains a silver scientific calculator",
          "Left shoulder strap buckle is cracked",
        ],
        zone: "Hostel Gate",
        timestamp: hoursAgo(40),
        image_url: "/items/backpack-black.svg",
        status: "open",
        reporter_name: "Pranav Rao",
      },
      {
        id: "L-12",
        type: "lost",
        category: "charger",
        title: "Black 65W GaN fast charger",
        color: "black",
        brand: "Anker",
        public_description:
          "Compact matte black Anker dual-port charger left at the Library quiet pod.",
        private_details: [
          "Wrapped with a white cable twist-tie",
          "Small piece of yellow masking tape on top",
          "USB-A port has dust cap inserted",
        ],
        zone: "Library",
        timestamp: hoursAgo(9),
        image_url: "/items/charger-black.svg",
        status: "open",
        reporter_name: "Sanya Gupta",
      },

      // =========================================================
      // 6 FOUND DISTRACTORS (F-07..F-12)
      // Note: F-07 is a black leather wallet near Library, ready for the Demo story!
      // =========================================================

      {
        id: "F-07",
        type: "found",
        category: "wallet",
        title: "Black bifold leather wallet",
        color: "black",
        brand: "Tommy Hilfiger",
        public_description:
          "Classic black leather bifold wallet found tucked between chairs on the Library ground floor.",
        private_details: [
          "Small silver zipper inside the coin pocket",
          "One folded 200-rupee note in the hidden slot",
          "Metro transit card with an orange corner sticker",
        ],
        zone: "Library",
        timestamp: hoursAgo(4),
        image_url: "/items/wallet-black.svg",
        status: "open",
        reporter_name: "Library Desk Staff",
      },
      {
        id: "F-08",
        type: "found",
        category: "phone",
        title: "Black Samsung Galaxy smartphone",
        color: "black",
        brand: "Samsung",
        public_description:
          "Black Android phone in a clear rugged bumper case found near the Parking gate booth.",
        private_details: [
          "Lock screen shows a mountain sunset photo",
          "Tiny sticker of a cat on the inside of the clear case",
          "SIM tray edge slightly scuffed",
        ],
        zone: "Parking",
        timestamp: hoursAgo(6),
        image_url: "/items/phone-black.svg",
        status: "open",
        reporter_name: "Parking Attendant",
      },
      {
        id: "F-09",
        type: "found",
        category: "ID card",
        title: "Faculty visitor badge on red lanyard",
        color: "red and white",
        brand: "Campus Pass",
        public_description:
          "Red-lanyard campus access card found on a Canteen outdoor table.",
        private_details: [
          "Printed barcode has a small pen mark next to it",
          "Lanyard clasp has a black rubber loop",
          "Corner of the badge is slightly bent",
        ],
        zone: "Canteen",
        timestamp: hoursAgo(19),
        image_url: "/items/id-card-red.svg",
        status: "open",
        reporter_name: "Canteen Cashier",
      },
      {
        id: "F-10",
        type: "found",
        category: "water bottle",
        title: "Matte black Cello insulated bottle",
        color: "black",
        brand: "Cello",
        public_description:
          "Slim matte black steel bottle found near the Main Block water cooler.",
        private_details: [
          "White vinyl lightning sticker near top",
          "Scratch line down the back side",
          "Cap strap is missing",
        ],
        zone: "Main Block",
        timestamp: hoursAgo(13),
        image_url: "/items/bottle-black.svg",
        status: "open",
        reporter_name: "Maintenance Staff",
      },
      {
        id: "F-11",
        type: "found",
        category: "keys",
        title: "Single silver locker key on yellow band",
        color: "silver and yellow",
        brand: "Godrej",
        public_description:
          "One small locker key attached to a yellow coiled wrist band found near the Sports Ground lockers.",
        private_details: [
          "Number 19 stamped on the key head",
          "Yellow coil has a black plastic connector clip",
          "Tiny green paint fleck on the key teeth base",
        ],
        zone: "Sports Ground",
        timestamp: hoursAgo(27),
        image_url: "/items/keys-yellow.svg",
        status: "open",
        reporter_name: "Gym Monitor",
      },
      {
        id: "F-12",
        type: "found",
        category: "earbuds",
        title: "JBL blue wireless earbuds case",
        color: "blue",
        brand: "JBL",
        public_description:
          "Compact navy-blue JBL charging case with one earbud inside found near Hostel Gate benches.",
        private_details: [
          "Only the right earbud is inside the case",
          "White paint smudge on the USB-C charging flap",
          "Tiny lanyard loop attached on the side",
        ],
        zone: "Hostel Gate",
        timestamp: hoursAgo(25),
        image_url: "/items/earbuds-blue.svg",
        status: "open",
        reporter_name: "Gate Security",
      },
    ],
    matches: [],
    verifications: [],
    jev_decisions: {},
    logs: [
      {
        id: "log-init-1",
        timestamp: hoursAgo(1),
        agent: "System",
        message:
          "Case board initialized with 12 lost reports and 12 found evidence submissions across 6 campus zones.",
      },
    ],
  };
}
