export const STORE_CONFIG = {
  name: "THE 3D LAB",
  shortName: "3D LAB",
  tagline: "Where Imagination Takes Shape.",
  description:
    "Precision 3D printed desk gear, planters, collectibles, and custom STL prints made in India.",
  currency: "INR" as const,
  freeShippingThresholdPaise: 99900, // ₹999
  flatShippingPaise: 7900, // ₹79 fallback before Shiprocket live quote
  gstIncluded: true,
  pickupCity: "Bengaluru",
  contact: {
    email: "hello@the3dlab.in",
    whatsappNumber: "+91 98765 43210",
    whatsappUrl: "https://wa.me/919876543210",
    instagramHandle: "@the3dlab.in",
    instagramUrl: "https://instagram.com/the3dlab.in",
  },
  theme: {
    defaultAccent: "#ff5a1f",
    surface: "#faf5ef",
    surfaceAlt: "#f3eadf",
    ink: "#17110e",
  },
  materials: ["PLA", "PETG", "Resin"] as const,
} as const;
