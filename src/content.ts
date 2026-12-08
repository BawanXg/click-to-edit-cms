/**
 * Every word on the site lives here, in one typed object.
 *
 * The page components never hard-code text: they read it from this object
 * (with any saved edits applied on top, see src/cms/patches.ts). That is what
 * makes every field editable from /admin without extra wiring.
 *
 * Juniper Café is a fictional business made up for this demo.
 */

export type MenuItem = {
  name: string;
  description: string;
  /** In euros. A number, so it is rendered with a data attribute, not a tag. */
  price: number;
};

export type OpeningHours = {
  days: string;
  hours: string;
};

export type SiteContent = {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    cta: string;
  };
  menu: {
    heading: string;
    items: MenuItem[];
  };
  about: {
    heading: string;
    body: string;
  };
  hours: {
    heading: string;
    rows: OpeningHours[];
  };
  contact: {
    heading: string;
    address: string;
    /** Used inside a mailto: link, so it must never carry an invisible tag. */
    email: string;
    phone: string;
  };
  footer: {
    note: string;
  };
};

export const content: SiteContent = {
  hero: {
    eyebrow: "Neighbourhood coffee since 2019",
    title: "Juniper Café",
    subtitle:
      "Slow coffee, warm bread and a quiet corner to read in. Come as you are.",
    cta: "See the menu",
  },
  menu: {
    heading: "On the counter today",
    items: [
      {
        name: "Juniper Flat White",
        description: "Double ristretto, steamed oat milk, a pinch of cardamom.",
        price: 3.8,
      },
      {
        name: "Sourdough Toast",
        description: "Toasted house loaf with salted butter and fig jam.",
        price: 4.5,
      },
      {
        name: "Lemon Poppy Cake",
        description: "Baked every morning. Gone by three, most days.",
        price: 3.2,
      },
    ],
  },
  about: {
    heading: "About us",
    body: "Juniper is a small café run by two friends who wanted a place that felt like a living room. We roast in small batches, bake everything in-house and keep the music low.",
  },
  hours: {
    heading: "Opening hours",
    rows: [
      { days: "Monday – Friday", hours: "7:30 – 18:00" },
      { days: "Saturday", hours: "9:00 – 17:00" },
      { days: "Sunday", hours: "Closed" },
    ],
  },
  contact: {
    heading: "Find us",
    address: "12 Willow Lane, Riverside",
    email: "hello@juniper-cafe.example",
    phone: "+00 123 456 789",
  },
  footer: {
    note: "Juniper Café is a fictional business, made up for this demo.",
  },
};
