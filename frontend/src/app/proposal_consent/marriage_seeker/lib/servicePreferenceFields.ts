// Define the shape of our preference questions
export interface PreferenceField {
  key: string;
  label: string;
  options: string[];
}

/**
 * Normalizes the category label to match our VENDOR_CATEGORY_MAP keys.
 * Removes spaces, special characters, and converts to lowercase.
 * Example: "Hotel Booking" -> "hotelbooking"
 */
export function norm(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Returns the specific questions to ask based on the category clicked.
 * You can easily add more categories or change questions here.
 */
export function fieldsForCategory(categoryLabel: string): PreferenceField[] {
  const normalizedCategory = norm(categoryLabel);
  
  switch (normalizedCategory) {
    case "hotelbooking":
    case "receptionhall":
    case "venue":
      return [
        { key: "district", label: "District", options: ["Kandy", "Colombo", "Galle", "Nuwara Eliya", "Negombo"] },
        { key: "star_rating", label: "Star rating", options: ["3 Star", "4 Star", "5 Star", "Boutique / Unrated"] },
        { key: "guest_capacity", label: "Guest Capacity", options: ["Intimate (Under 100)", "Medium (100 - 250)", "Large (250+)"] },
        { key: "budget", label: "Budget Range", options: ["Standard", "Premium", "Luxury"] }
      ];
      
    case "photography":
      return [
        { key: "photo_style", label: "Photography Style", options: ["Traditional / Posed", "Candid / Photojournalistic", "Dark & Moody", "Light & Airy"] },
        { key: "deliverables", label: "Deliverables", options: ["Photos Only", "Photos + Short Video", "Full Video + Drone Coverage"] }
      ];
      
    case "transport":
      return [
        { key: "vehicle_type", label: "Vehicle Type", options: ["Vintage Classic Car", "Modern Luxury Sedan", "Limousine", "Horse Carriage"] }
      ];
      
    case "musicdj":
    case "music":
      return [
        { key: "music_type", label: "Entertainment Type", options: ["Live Band", "DJ", "Acoustic Soloist", "Cultural / Traditional Band"] },
        { key: "vibe", label: "Party Vibe", options: ["Chill & Romantic", "High Energy Dance Floor", "Family Friendly / Mix"] }
      ];
      
    case "weddingdress":
    case "dress":
      return [
        { key: "dress_style", label: "Dress Style", options: ["Kandyan", "Indian Saree", "Western Gown", "Lehenga"] },
        { key: "acquisition", label: "Purchase or Rent?", options: ["Buy Custom Made", "Buy Ready Made", "Rent"] }
      ];

    case "catering":
      return [
        { key: "meal_type", label: "Meal Style", options: ["Buffet", "Plated / Sit-down", "Food Stations", "Cocktail & Appetizers"] },
        { key: "cuisine", label: "Cuisine Focus", options: ["Sri Lankan / Traditional", "Western / Continental", "Indian", "Fusion / Mixed"] }
      ];

    case "decorations":
    case "decoration":
      return [
        { key: "decor_style", label: "Decor Theme", options: ["Floral & Romantic", "Minimalist & Elegant", "Glamorous / Sparkly", "Rustic / Boho"] },
        { key: "floral_pref", label: "Floral Preference", options: ["Fresh Flowers Only", "Mixed (Fresh & Artificial)", "Non-floral / Lights focused"] }
      ];

    case "jewellery":
      return [
        { key: "metal", label: "Preferred Metal", options: ["Yellow Gold", "White Gold / Platinum", "Rose Gold", "Mixed Metals"] },
        { key: "gemstone", label: "Main Stone", options: ["Diamond", "Sapphire / Ruby / Emerald", "Plain Gold (No Stones)", "Other Gemstones"] }
      ];

    case "cake":
      return [
        { key: "cake_style", label: "Cake Style", options: ["Traditional Tiered", "Fondant Design", "Rustic Semi-naked / Buttercream", "Modern / Geometric"] },
        { key: "cake_type", label: "Real vs Dummy", options: ["Fully Edible Real Cake", "Dummy Structure with Edible Pieces"] }
      ];

    case "weddingplanner":
    case "planning":
      return [
        { key: "service_level", label: "Service Level Required", options: ["Full Wedding Planning", "Partial Planning", "Month-of Coordination", "Day-of Coordination Only"] }
      ];

    // Fallback for any generic or custom category not explicitly defined above
    default:
      return [
        { key: "style", label: "Preferred Style", options: ["Traditional", "Modern", "Minimalist", "Extravagant"] },
        { key: "budget", label: "Budget Requirement", options: ["Cost-effective", "Mid-range", "Premium"] }
      ];
  }
}