import fs from "node:fs";
import path from "node:path";

export interface MediaImage {
  src: string;
  sm: string;
  w: number;
  h: number;
  alt: { en: string; mr: string; hi: string };
}

export interface Site {
  slug: string;
  type: "banquet" | "restaurant" | "hotel" | "clinic" | "salon";
  demo?: boolean;
  pitch?: boolean;
  indexable?: boolean;
  hero?: string;
  header?: string;
  url: string;
  monogram: string;
  shortName: { en: string; mr: string; hi: string };
  form: { provider: "web3forms" | "formspree"; accessKey: string };
  rating?: { value: number; count: number };
  contact: {
    phoneE164: string;
    phoneDisplay: string;
    whatsapp: string;
    email?: string;
    instagram?: string;
    instagramUrl?: string;
    directionsUrl: string;
    reviewsUrl: string;
    address: {
      street: string;
      locality: string;
      city: string;
      region: string;
      postalCode: string;
      country: string;
      lat: number;
      lng: number;
    };
  };
  seo: { title: { en: string; mr: string; hi: string }; description: string };
  schema?: {
    type?: string;
    priceRange?: string;
    servesCuisine?: string[];
    maximumAttendeeCapacity?: number;
  };
  facts: { value: string; en: string; mr: string; hi: string }[];
  points: { en: Bit; mr: Bit; hi: Bit }[];
  categories: {
    en: { title: string };
    mr: { title: string };
    hi: { title: string };
    items: { en: Item; mr: Item; hi: Item }[];
  }[];
  reviews: { stars: number; en: Quote; mr: Quote; hi: Quote }[];
  extras?: { en: Extra; mr: Extra; hi: Extra };
  hours?: { day: string; closed?: boolean; shifts?: { open: string; close: string }[] }[];
  photoCredits: { author: string; source: string; sourceUrl: string; label: string }[];
  i18n: Record<"en" | "mr" | "hi", Copy>;
  media: {
    hero: MediaImage;
    about: MediaImage;
    break?: MediaImage;
    gallery: MediaImage[];
    og: string;
    favicon: string;
  };
  computed: { mapsEmbed: string };
}

interface Bit {
  title: string;
  text: string;
}

interface Item {
  name: string;
  detail: string;
  price: string;
  unit: string;
}

interface Quote {
  quote: string;
  author: string;
  meta: string;
}

interface Extra {
  title: string;
  intro: string;
  items: { title: string; text: string }[];
}

export interface Copy {
  name: string;
  tagline: string;
  eyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  aboutTitle: string;
  aboutParagraphs: string[];
  servicesTitle: string;
  servicesIntro: string;
  galleryTitle: string;
  galleryIntro: string;
  reviewsTitle: string;
  reviewsIntro: string;
  hoursTitle?: string;
  hoursNote?: string;
  locationTitle: string;
  locationNote: string;
  addressLines: string[];
  directionsLabel: string;
  mapTitle: string;
  formTitle: string;
  formIntro: string;
  formDateLabel: string;
  formGuestsLabel: string;
  footerBlurb: string;
  whatsappMessage: string;
}

let cache: { mtime: number; data: Site } | null = null;

export function getSite(): Site {
  const file = path.resolve("src/generated/site.json");
  const mtime = fs.statSync(file).mtimeMs;
  if (!cache || cache.mtime !== mtime) {
    cache = { mtime, data: JSON.parse(fs.readFileSync(file, "utf8")) as Site };
  }
  return cache.data;
}
