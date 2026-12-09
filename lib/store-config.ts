export const STORE_CONFIG = {
  name: "THE 3D LAB",
  shortName: "3D LAB",
  tagline: "Where Imagination Takes Shape.",
  description:
    "Collectible 3D prints, articulated desk buddies, fidgets, mini decor, and custom STL creations made in India.",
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
  collections: [
    {
      slug: "flexi-collection",
      name: "Flexi Collection",
      subtitle: "Articulated Dragons & Movable Figures",
    },
    {
      slug: "figure-collection",
      name: "Figure Collection",
      subtitle: "Collectible Figurines & Miniatures",
    },
    {
      slug: "play-collection",
      name: "Play Collection",
      subtitle: "Desk Toys, Fidgets & Mini Decor",
    },
  ] as const,
  materials: ["PLA", "Silk PLA", "PETG", "TPU", "UV Resin"] as const,
} as const;
