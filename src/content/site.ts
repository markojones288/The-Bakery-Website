/**
 * Site copy, taken from the Figma file. Edit text here; the pages read from this file.
 * Lines marked "UPDATED" were changed from the Figma copy so they match direct online booking.
 */

export const NAV = [
  { href: "/", label: "Home", color: "var(--yellow)" },
  { href: "/about", label: "About", color: "var(--red-3)" },
  { href: "/studio-rental", label: "Studio Rental", color: "var(--pink-2)" },
  { href: "/photo-video", label: "Photo & Video", color: "var(--green)" },
  { href: "/portfolio", label: "Portfolio", color: "var(--tan)" },
  { href: "/events", label: "Events", color: "var(--teal)" },
  { href: "/faq", label: "FAQ", color: "var(--blue)" },
];

export const FOOTER_EXPLORE = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/studio-rental", label: "Studio Rental" },
  { href: "/photo-video", label: "Photo & Video" },
  { href: "/events", label: "Events" },
  { href: "/faq", label: "FAQ" },
];

// Photos from the Figma file. Each sits in the same slot as in the design.
import hero from "../../public/images/studio-hero.jpg"; // lounge + cyclorama (home/about/rental hero, photo band)
import detail from "../../public/images/studio-detail.jpg"; // ceiling + studio detail (home "the space", gallery circle)
import cyc from "../../public/images/studio-cyc.jpg"; // seamless paper wall + tether cart (home "why")
import gallery1 from "../../public/images/gallery-1.jpg"; // pop-up market (gallery)
import gallery2 from "../../public/images/gallery-2.jpg"; // paper rolls + camera stand (gallery)
import gallery4 from "../../public/images/gallery-4.jpg"; // lounge detail (gallery)
import map from "../../public/images/studio-map.jpg";

export const IMAGES = { hero, detail, cyc, map, gallery1, gallery2, gallery4 };

export const HOME = {
  title: ["shoot. style.", "gather."],
  intro:
    "This versatile photo and video studio in San Diego’s Barrio Logan neighborhood offers 2,000 sqft of creative production space — ideal for photo shoots, content creation, pop-ups, intimate events, and more.",
  event: { name: "b-sides market", dates: "sep 13-26", hours: "11am - 3pm" },
  space: {
    label: "THE SPACE",
    title: "industrial loft-style production space in barrio logan.",
    a: "Housed in a renovated 1940s warehouse with exposed rafters and worn concrete floors, the space has an authentic, industrial charm that’s rare to find in San Diego.",
    b: "The studio is designed for production teams, content creators and small gatherings. Natural afternoon light, a furnished mid-century lounge and a versatile layout make it easy to adapt the space to your shoot or event.",
  },
  ways: [
    {
      title: "Studio Rental",
      text: "Bring your own team and shape the space around your shoot. The studio includes a 14' x 11' white cyclorama, natural afternoon light through a street-facing roll-up door and a furnished mid-century lounge.",
      link: { label: "Explore Studio Rental ↗", href: "/studio-rental" },
    },
    {
      title: "Photo & Video Production",
      text: "Ideal for photo shoots, content creation, pop-ups and production sessions that need a flexible, industrial backdrop.",
      link: { label: "Explore Photo & Video ↗", href: "/photo-video" },
    },
    {
      title: "Intimate Events",
      text: "The space can also host pop-ups, small gatherings and intimate events that benefit from the studio’s industrial character and flexible layout.",
      link: { label: "Explore Events ↗", href: "/events" },
    },
  ],
  why: {
    label: "WHY THE BAKERY WORKS",
    title: ["a versatile space", "for production and events."],
    text: "The studio combines a 14' x 11' white cyclorama, natural afternoon light through a street-facing roll-up door and a furnished mid-century lounge. It is suited for photo shoots, content creation, pop-ups and intimate events.",
  },
  projects: [
    "Quiet Forms / Illustrative Brand & Product ↗",
    "In Good Light / Illustrative Portraits ↗",
    "Movement Study / Illustrative Creative Sessions ↗",
  ],
  // UPDATED: Figma described an inquiry process; these describe online booking.
  steps: [
    { title: "pick a time", text: "Choose a date, start time and how many hours you need. Availability is live." },
    { title: "add what you need", text: "Add lighting, paper or projection. Grip, furniture and the tether station are included." },
    { title: "pay and you’re booked", text: "Pay securely online and your booking is confirmed straight away, with arrival details to follow." },
  ],
  conversation: {
    title: "Let’s make room for your next idea.",
    // UPDATED: was "…before anything is confirmed."
    text: "Book online in a few minutes, or tell us what you have in mind and we’ll help you plan it.",
  },
};

export const ABOUT = {
  title: ["about", "the bakery."],
  paragraphs: [
    "Housed in a renovated 1940s warehouse with exposed rafters and worn concrete floors, the space has an authentic, industrial charm that’s rare to find in San Diego.",
    "Upon entry, guests are welcomed into a lounge filled with lush plants, a vintage hi-fi stereo system, and curated designer furniture pieces that can be rearranged for styling. Furniture brands include Herman Miller, Percival Lafer and Dellarobbia.",
  ],
  // Figma: "ourdoor space" (typo fixed)
  rooms: [
    { name: "photo room", color: "var(--yellow)" },
    { name: "lounge", color: "var(--red-3)" },
    { name: "360 wall mount", color: "var(--pink-2)" },
    { name: "washrooms", color: "var(--green)" },
    { name: "beauty station", color: "var(--tan)" },
    { name: "meeting room", color: "var(--teal)" },
    { name: "outdoor space", color: "var(--blue)" },
  ],
  pitch: ["Come shoot, style, or", "gather in one of San Diego’s", "most unique and flexible", "studio spaces!"],
  pitchText: "Tell us what you have in mind, or book the studio online in a few minutes.",
};

export const RENTAL = {
  intro:
    "Renovated 1940s warehouse with exposed rafters, worn concrete and afternoon light. The main studio includes a 14' x 11' white cyclorama, colored seamless rolls and easy load-in via a street-facing roll-up door. A rear workshop is available by request for hands-on set builds or styled shoots.",
  options: [
    {
      kicker: "Hourly rental",
      price: "$95",
      unit: "per hour",
      text: "Flexible hourly booking with a 2-hour minimum.",
      color: "var(--blue)",
      list: [
        "Minimum booking — 2 hours",
        "Discount — 10% off studio time for 8+ hours",
        "Included equipment — C-stands, combo stand, light stands, modifiers, umbrellas, tether station, camera stand, furniture and styling tools",
        "Add-ons — paid lighting and paper options below",
      ],
    },
    {
      kicker: "Paid lighting add-ons",
      price: "$25–55",
      unit: "flat fee per kit",
      text: "Optional lighting kits available for an additional fee.",
      color: "var(--yellow)",
      list: [
        "2 Amaran Ray 660c RGB lights — $55 flat fee",
        "ARRI SkyPanel — $45 flat fee",
        "Kit of two 600W strobes — $25 flat fee",
        "Kit of three 200W strobes — $25 flat fee",
        "ARRI Fresnels 150–1000W — available by request (price TBD)",
      ],
    },
    {
      kicker: "Other add-ons",
      price: "$25",
      unit: "flat fee each",
      text: "Additional options for paper and projection.",
      color: "var(--green)",
      list: ["Seamless paper backdrop — $25 flat fee", "4k DLP projector — $25 flat fee"],
    },
  ],
  // UPDATED: Figma said rates were listed on Peerspace and terms had to be confirmed with the host.
  footnote: "Book and pay online. Full refund if you cancel at least 24 hours before your start time. Sales tax and overtime terms — TBD.",
  details: [
    {
      title: "Loading & accessibility",
      text: "Street-level access and a street-facing roll-up door make load-in easy. Confirm door dimensions, step-free routes and accessible facilities with the host.",
    },
    {
      title: "Location & arrival",
      text: "Address, arrival instructions, public transit and parking — TBD. Arrival details are emailed the day before your booking.",
    },
    {
      title: "Use of the space",
      text: "For production groups of up to 20 people, with 24-hour bookable hours Monday–Sunday, subject to availability. Not soundproof; occasional street and neighbor noise. No AC; fans are available and summer daytime can be warm.",
    },
  ],
};

export const GALLERY = {
  intro:
    "A versatile 2,000 sqft production space in Barrio Logan for photo shoots, video content, castings, client meetings, styled productions and launch events.",
  steps: [
    { title: "Share your production needs", text: "Pick your date and time, then tell us your crew size, production type, lighting needs and any special requests." },
    { title: "Confirm details", text: "Add any paid gear and pay online. Your booking is confirmed straight away." },
    { title: "Shoot on site", text: "Use the cyclorama, lounge, tether station and included grip to support your photo and video production." },
    { title: "Wrap and depart", text: "Leave the space as you found it. A 30-minute reset follows every booking." },
  ],
};

export type Faq = { q: string; a: string };
export const FAQ: { title: string; sub: string; items: Faq[] }[] = [
  {
    title: "Studio Rental",
    sub: "SPACE / EQUIPMENT / ARRIVAL / AMENITIES",
    items: [
      {
        q: "What is included in the studio rental?",
        a: "Included: a 14' x 11' white cyclorama, six Matthews C-stands, one rolling combo stand, various stands/modifiers/umbrellas, an iMac tether station with Capture One and Lightroom, and a Foba camera stand. There is curated furniture, a lit makeup vanity, wardrobe rack, steamer, free Wi-Fi, kitchenette and a full bathroom with an available shower. The studio is cleaned thoroughly between bookings with HEPA vacuuming and sanitizing of high-touch/restroom surfaces; gloves, masks and wipes are available on request. Confirm specific equipment needs before booking.",
      },
      {
        q: "What are the rental hours and minimum booking?",
        a: "The studio is available 24 hours a day, Monday through Sunday, subject to availability. The minimum booking is 2 hours. Every booking is followed by a 30-minute cleaning reset, so plan setup and breakdown inside your booked time.",
      },
      {
        q: "What should I know about arrival, accessibility and load-in?",
        a: "The studio is located in Barrio Logan, San Diego. It features natural afternoon light through a roll-up door and easy street-level load-in. Confirm parking and access details with the host, especially if you have large equipment or specific mobility needs.",
      },
    ],
  },
  {
    title: "Photo & Video",
    sub: "CAPABILITIES / LIGHTING / AUDIO",
    items: [
      {
        q: "What kind of photo and video work is the studio best suited for?",
        a: "The 2,000 sqft studio supports photo shoots, video content, castings and styled productions with natural afternoon light and a white cyclorama. The 300 sqft rear workshop is available by request for set builds or styled shoots. There is no AC; fans are available, but summer daytime bookings can be warm.",
      },
      {
        q: "Are lighting packages included, and what is available?",
        a: "Lighting packages are optional paid add-ons you can choose when you book: Amaran 660c lights, an ARRI SkyPanel and strobe kits. ARRI Fresnels are available by request. Six Matthews C-stands, one rolling combo stand, various stands, modifiers and umbrellas are included. Photographer hire is not offered; confirm any staffing requirements with the host.",
      },
      {
        q: "Is the studio soundproofed?",
        a: "The studio is not soundproofed. You may hear ambient street noise and neighbor noise during your booking. For sensitive audio work, plan to use noise-rejection microphones such as lavs or shotguns.",
      },
    ],
  },
  {
    title: "Events",
    sub: "OCCASIONS / CAPACITY / SUPPLIERS",
    items: [
      {
        q: "Can I host an event here?",
        a: "The space welcomes pop-ups, intimate events, launch events and client meetings. Share the date, guest count and schedule with the host to confirm suitability. Wedding-specific services and packages are not offered.",
      },
      { q: "What is the event capacity?", a: "The listed capacity is 20 guests. Confirm the final capacity with the host based on your layout, guest count and event requirements." },
      {
        q: "What are the event policies for catering, suppliers and decorations?",
        a: "Event-specific policies for catering, suppliers, decorations, alcohol, noise and permits are TBD. Confirm each detail with the host before booking or making arrangements.",
      },
    ],
  },
  {
    // UPDATED: Figma answers described PeerSpace inquiries; these match direct booking.
    title: "Booking & Payment",
    sub: "AVAILABILITY / PAYMENT / CHANGES / CANCELLATION",
    items: [
      {
        q: "How do I book, and what is the rate?",
        a: "Book online: choose a date, start time and length, add any gear and pay. Your booking is confirmed as soon as payment goes through. The rate is $95/hr with a 2-hour minimum, and bookings of 8 hours or more get 10% off studio time.",
      },
      {
        q: "How does payment work?",
        a: "You pay the full amount when you book, by card through Stripe’s secure checkout. Card details never touch this site. Your time is held for 30 minutes while you pay. Sales tax — TBD.",
      },
      {
        q: "What is the cancellation policy?",
        a: "Full refund if you cancel at least 24 hours before your start time. Less than 24 hours before the start is nonrefundable. Note: this is 24 hours before your start time, not 24 hours after booking. Use the cancel link in your confirmation email.",
      },
    ],
  },
];
