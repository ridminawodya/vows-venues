export const couple = {
  id: "WL-2024-0047",
  groomName: "Nimal Karunaratne",
  brideName: "Kavya Perera",
  initials: "NK",
  email: "nimal.k@gmail.com",
  phone: "+94 77 123 4567",
  weddingDate: "2026-02-14",
  weddingDateDisplay: "14 February 2026",
  guestCount: 180,
  budgetMin: 1000000,
  budgetMax: 1400000,
  notes: "Traditional Sinhala Buddhist ceremony. Vegetarian option required for 40 guests. No pork.",
  verified: true,
};

export const systemProposal = {
  id: "PROP-2024-0047",
  status: "pencil_booked", // pending | accepted | rejected | pencil_booked | confirmed
  pencilDeadline: "2026-06-30",
  hoursRemaining: 55,
  items: [
    { id: 1, category: "Venue", vendor: "Grand Monarch Hall", package: "Silver package", detail: "Capacity 300 · AC banquet · 8 hrs", price: 350000 },
    { id: 2, category: "Photography", vendor: "Capture Moments Studio", package: "Full day photography", detail: "2 photographers · edited album · 500 prints", price: 180000 },
    { id: 3, category: "Catering", vendor: "Royal Catering Co.", package: "Buffet package", detail: "150 pax · Sri Lankan & Western menu", price: 270000 },
    { id: 4, category: "Music", vendor: "Colombo Beats", package: "Live band 4 hrs", detail: "6 piece ensemble · MC included", price: 120000 },
    { id: 5, category: "Decor", vendor: "Blooms & Bliss", package: "Full decoration", detail: "Stage, tables, entrance arch", price: 85000 },
  ],
  serviceFeeRate: 0.03,
  advanceRate: 0.30,
};

export const vendors = [
  {
    id: "v1", category: "Venue", name: "Grand Monarch Hall",
    description: "Premium AC banquet hall in Colombo 7", rating: 4.8,
    packages: [
      { id: "p1a", name: "Silver package", detail: "300 pax · 8 hrs · basic setup", price: 350000 },
      { id: "p1b", name: "Gold package", detail: "300 pax · 10 hrs · premium setup + valet", price: 450000 },
    ],
  },
  {
    id: "v2", category: "Venue", name: "Orchid Gardens",
    description: "Outdoor garden venue · Battaramulla", rating: 4.5,
    packages: [
      { id: "p2a", name: "Garden ceremony", detail: "200 pax · natural setting", price: 280000 },
      { id: "p2b", name: "Canopy gala", detail: "200 pax · draped canopy + lighting", price: 380000 },
    ],
  },
  {
    id: "v3", category: "Photography", name: "Capture Moments Studio",
    description: "Award-winning wedding photographers", rating: 4.9,
    packages: [
      { id: "p3a", name: "Full day", detail: "2 photographers · edited album · 500 prints", price: 180000 },
      { id: "p3b", name: "Full day + drone", detail: "2 photographers + drone · cinematic reel", price: 260000 },
    ],
  },
  {
    id: "v4", category: "Photography", name: "LensArt Studio",
    description: "Contemporary fine-art photography", rating: 4.6,
    packages: [
      { id: "p4a", name: "Half day", detail: "1 photographer · digital gallery", price: 140000 },
      { id: "p4b", name: "Full day", detail: "1 photographer + assistant · album", price: 190000 },
    ],
  },
  {
    id: "v5", category: "Catering", name: "Royal Catering Co.",
    description: "Multi-cuisine banquet catering", rating: 4.7,
    packages: [
      { id: "p5a", name: "Buffet 150 pax", detail: "Sri Lankan & Western menu", price: 270000 },
      { id: "p5b", name: "Plated 200 pax", detail: "5-course plated · live stations", price: 380000 },
    ],
  },
  {
    id: "v6", category: "Catering", name: "Spice Garden",
    description: "Authentic Sri Lankan cuisine", rating: 4.4,
    packages: [
      { id: "p6a", name: "Traditional 100", detail: "Sri Lankan rice & curry spread", price: 210000 },
      { id: "p6b", name: "Extended 150", detail: "Traditional + dessert counter", price: 300000 },
    ],
  },
  {
    id: "v7", category: "Music", name: "Colombo Beats",
    description: "Premier live band & entertainment", rating: 4.8,
    packages: [
      { id: "p7a", name: "Live band 4 hrs", detail: "6 piece ensemble · MC included", price: 120000 },
      { id: "p7b", name: "Full evening 6 hrs", detail: "Band + DJ switchover · MC + lighting", price: 175000 },
    ],
  },
  {
    id: "v8", category: "Music", name: "Melody Events",
    description: "DJ & sound production", rating: 4.3,
    packages: [
      { id: "p8a", name: "DJ 4 hrs", detail: "Pro DJ · PA system · lights", price: 65000 },
      { id: "p8b", name: "DJ 8 hrs", detail: "Full evening · smoke machine incl.", price: 95000 },
    ],
  },
  {
    id: "v9", category: "Decor", name: "Blooms & Bliss",
    description: "Floral & draping specialists", rating: 4.7,
    packages: [
      { id: "p9a", name: "Full decoration", detail: "Stage · tables · entrance arch", price: 85000 },
      { id: "p9b", name: "Premium floral", detail: "Full decor + fresh import flowers", price: 145000 },
    ],
  },
  {
    id: "v10", category: "Decor", name: "Silk & Petal",
    description: "Elegant minimalist décor", rating: 4.5,
    packages: [
      { id: "p10a", name: "Classic set", detail: "White & gold theme · stage + tables", price: 72000 },
      { id: "p10b", name: "Luxury set", detail: "Chandelier · draping · full venue", price: 130000 },
    ],
  },
];

export const categories = ["Venue", "Photography", "Catering", "Music", "Decor"];

export type Vendor = typeof vendors[0];
export type Package = typeof vendors[0]["packages"][0];
export type ProposalItem = typeof systemProposal["items"][0];

export function calcProposalTotals(items: ProposalItem[]) {
  const subtotal = items.reduce((s, i) => s + i.price, 0);
  const fee = Math.round(subtotal * systemProposal.serviceFeeRate);
  const total = subtotal + fee;
  const advance = Math.round(total * systemProposal.advanceRate);
  const balance = total - advance;
  return { subtotal, fee, total, advance, balance };
}

export function calcCustomTotals(selectedPkgs: Package[]) {
  const subtotal = selectedPkgs.reduce((s, p) => s + p.price, 0);
  const fee = Math.round(subtotal * 0.03);
  const total = subtotal + fee;
  const advance = Math.round(total * 0.30);
  const balance = total - advance;
  return { subtotal, fee, total, advance, balance };
}

export function formatLKR(n: number) {
  return "LKR " + n.toLocaleString("en-LK");
}

export function daysUntil(dateStr: string) {
  const d = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(d / 86400000));
}
