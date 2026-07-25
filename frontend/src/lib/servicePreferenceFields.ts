/**
 * Single source of truth for "per-category preference" form fields.
 *
 * Used on BOTH sides of the wedding-services <-> vendor-packages match:
 *  - Marriage seekers pick these on the Wedding Services cards
 *    (proposal_consent/marriage_seeker/wedding-services/page.tsx).
 *  - Vendors fill the same fields per package category
 *    (marketplace/vendor-dashboard/packages/page.jsx) so a package's
 *    details line up with what seekers are choosing.
 *
 * Keyed by normalized category label (see `norm`). Vendor registration
 * category names (Decoration, Music, Dress, Venue, ...) don't match the
 * wedding-services category labels (Decorations, Music & DJ, Wedding
 * Dress, Hotel Booking, ...) word-for-word, so both spellings point at
 * the same field array below.
 */

export type PreferenceField = { key: string; label: string; options: string[] };

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const dowryPlanning: PreferenceField[] = [
  { key: "budget", label: "Budget range", options: ["Under 500k", "500k–1M", "1M–2M", "Above 2M"] },
  { key: "type", label: "Type", options: ["Cash", "Property", "Mixed"] },
];

const hotelBooking: PreferenceField[] = [
  { key: "district", label: "District", options: ["Colombo", "Kandy", "Galle", "Negombo"] },
  { key: "rating", label: "Star rating", options: ["3 Star", "4 Star", "5 Star"] },
];

const photography: PreferenceField[] = [
  { key: "style", label: "Style", options: ["Candid", "Traditional", "Cinematic"] },
  { key: "package", label: "Package", options: ["Photo only", "Photo + Video"] },
];

const catering: PreferenceField[] = [
  { key: "cuisine", label: "Cuisine", options: ["Sri Lankan", "Indian", "Chinese", "Mixed"] },
  { key: "service", label: "Service style", options: ["Buffet", "Plated"] },
];

const transport: PreferenceField[] = [
  { key: "vehicle", label: "Vehicle", options: ["Luxury Car", "Vintage Car", "Van", "Limousine"] },
  { key: "count", label: "Vehicles", options: ["1", "2", "3+"] },
];

const decorations: PreferenceField[] = [
  { key: "theme", label: "Theme", options: ["Floral", "Modern", "Traditional", "Rustic"] },
  { key: "color", label: "Colour", options: ["Pink", "Gold", "White", "Red"] },
];

const musicDj: PreferenceField[] = [
  { key: "type", label: "Type", options: ["DJ", "Live Band", "Both"] },
  { key: "genre", label: "Genre", options: ["Pop", "Traditional", "Mixed"] },
];

const cake: PreferenceField[] = [
  { key: "flavor", label: "Flavour", options: ["Chocolate", "Vanilla", "Fruit", "Red Velvet"] },
  { key: "tiers", label: "Tiers", options: ["1", "2", "3", "4+"] },
];

const weddingDress: PreferenceField[] = [
  { key: "style", label: "Style", options: ["Ball Gown", "Mermaid", "A-Line", "Saree"] },
  { key: "color", label: "Colour", options: ["White", "Ivory", "Red", "Gold"] },
];

const jewellery: PreferenceField[] = [
  { key: "metal", label: "Metal", options: ["Gold", "Platinum", "White Gold"] },
  { key: "budget", label: "Budget", options: ["Under 200k", "200k–500k", "Above 500k"] },
];

const invitations: PreferenceField[] = [
  { key: "style", label: "Style", options: ["Digital", "Printed", "Both"] },
  { key: "qty", label: "Quantity", options: ["Under 100", "100–300", "300+"] },
];

const makeup: PreferenceField[] = [
  { key: "style", label: "Style", options: ["Bridal", "Party", "Editorial"] },
  { key: "trial", label: "Trial session", options: ["Included", "Not included"] },
];

const planning: PreferenceField[] = [
  { key: "scope", label: "Scope", options: ["Full Planning", "Partial Planning", "Day-of Coordination"] },
  { key: "experience", label: "Experience level", options: ["Beginner", "Experienced", "Premium"] },
];

export const SERVICE_PREFERENCE_FIELDS: Record<string, PreferenceField[]> = {
  // Wedding-services (marriage seeker) category labels
  dowryplanning: dowryPlanning,
  hotelbooking: hotelBooking,
  photography,
  catering,
  transport,
  decorations,
  musicdj: musicDj,
  cake,
  weddingdress: weddingDress,
  jewellery,
  invitations,

  // Vendor registration category labels — aliased onto the closest
  // seeker-side field set so a vendor's package preferences line up
  // with what a seeker picks, even though the wording differs.
  decoration: decorations,
  music: musicDj,
  dress: weddingDress,
  venue: hotelBooking,
  makeup,
  planning,
};

export const DEFAULT_PREFERENCE_FIELDS: PreferenceField[] = [
  { key: "budget", label: "Budget range", options: ["Low", "Medium", "High"] },
  { key: "priority", label: "Priority", options: ["Nice to have", "Important", "Must have"] },
];

export function fieldsForCategory(label: string): PreferenceField[] {
  return SERVICE_PREFERENCE_FIELDS[norm(label)] ?? DEFAULT_PREFERENCE_FIELDS;
}
