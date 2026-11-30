import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { themeNames } from "../src/lib/themes.mjs";
import { shiftsOf, parseHHMM } from "../src/lib/hours.mjs";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const LANGS = ["en", "mr", "hi"];
const COPY_STRINGS = [
  "name",
  "tagline",
  "eyebrow",
  "heroTitle",
  "heroSubtitle",
  "ctaPrimary",
  "ctaSecondary",
  "aboutTitle",
  "servicesTitle",
  "servicesIntro",
  "galleryTitle",
  "galleryIntro",
  "reviewsTitle",
  "reviewsIntro",
  "locationTitle",
  "locationNote",
  "directionsLabel",
  "mapTitle",
  "formTitle",
  "formIntro",
  "formDateLabel",
  "footerBlurb",
  "whatsappMessage",
];
// hoursTitle and hoursNote are required only when hours are listed.

function fail(slug, message) {
  return `${slug}: ${message}`;
}

export function validateSite(site, { imageRoot } = {}) {
  const errors = [];
  const slug = site.slug || "(missing slug)";
  const bad = (message) => errors.push(fail(slug, message));

  if (!site.slug) bad("slug is required");
  if (!themeNames.includes(site.type)) bad(`type must be one of ${themeNames.join(", ")}`);
  if (!site.url || !/^https:\/\//.test(site.url)) bad("url must start with https://");
  if (!site.monogram) bad("monogram is required");
  for (const lang of LANGS) {
    if (!site.shortName?.[lang]) bad(`shortName.${lang} is required`);
    if (!site.seo?.title?.[lang]) bad(`seo.title.${lang} is required`);
  }
  if (!site.seo?.description) bad("seo.description is required");
  if (!["web3forms", "formspree"].includes(site.form?.provider)) bad("form.provider must be web3forms or formspree");
  if (!site.form?.accessKey) bad("form.accessKey is required (use DEMO until you have one)");

  const phone = site.contact?.phoneE164 || "";
  if (!/^\+\d{10,15}$/.test(phone)) bad("contact.phoneE164 must look like +9198...");
  if (!/^\d{10,15}$/.test(site.contact?.whatsapp || "")) bad("contact.whatsapp must be digits, no plus");
  if (!site.contact?.phoneDisplay) bad("contact.phoneDisplay is required");
  if (site.contact?.email && !site.contact.email.includes("@")) bad("contact.email must be an email address");
  if (!site.contact?.directionsUrl) bad("contact.directionsUrl is required");
  if (!site.contact?.reviewsUrl) bad("contact.reviewsUrl is required");
  const address = site.contact?.address;
  for (const key of ["street", "locality", "city", "region", "postalCode", "country"]) {
    if (!address?.[key]) bad(`contact.address.${key} is required`);
  }
  if (typeof address?.lat !== "number" || typeof address?.lng !== "number") bad("lat and lng must be numbers");

  const days = (site.hours || []).map((row) => row.day);
  if (days.length && (days.length !== 7 || DAYS.some((day) => !days.includes(day)))) {
    bad("hours must list all 7 weekdays");
  }
  for (const row of site.hours || []) {
    for (const shift of shiftsOf(row)) {
      if (parseHHMM(shift.open) == null || parseHHMM(shift.close) == null) {
        bad(`bad hours on ${row.day}`);
      }
    }
  }

  for (const lang of LANGS) {
    const copy = site.i18n?.[lang];
    if (!copy) {
      bad(`i18n.${lang} is required`);
      continue;
    }
    const required = [...COPY_STRINGS];
    if (site.hours?.length) required.push("hoursTitle", "hoursNote");
    for (const key of required) {
      if (typeof copy[key] !== "string" || !copy[key].trim()) bad(`i18n.${lang}.${key} is empty`);
    }
    if (!Array.isArray(copy.aboutParagraphs) || copy.aboutParagraphs.length < 1) {
      bad(`i18n.${lang}.aboutParagraphs needs at least one paragraph`);
    }
    if (!Array.isArray(copy.addressLines) || copy.addressLines.length < 1) {
      bad(`i18n.${lang}.addressLines is required`);
    }
  }

  if (!Array.isArray(site.points) || site.points.length < 1) bad("points needs at least one item");
  for (const point of site.points || []) {
    for (const lang of LANGS) {
      if (!point[lang]?.title || !point[lang]?.text) bad(`each point needs ${lang}.title and ${lang}.text`);
    }
  }

  if (!Array.isArray(site.categories) || site.categories.length < 1) bad("categories needs at least one group");
  for (const category of site.categories || []) {
    for (const lang of LANGS) {
      if (!category[lang]?.title) bad(`each category needs ${lang}.title`);
    }
    if (!category.items?.length) bad("each category needs items");
    for (const item of category.items || []) {
      for (const lang of LANGS) {
        if (!item[lang]?.name || !item[lang]?.detail) bad(`menu item missing ${lang} name or detail`);
      }
      const priced = LANGS.filter((lang) => item[lang]?.price);
      if (priced.length && priced.length !== LANGS.length) bad("a price must be set in every language, or in none");
      for (const lang of priced) {
        if (!item[lang]?.unit) bad(`menu item with a price is missing ${lang}.unit`);
      }
    }
  }

  if (site.pitch) {
    if (site.reviews?.length) bad("pitch previews cannot include review quotes");
    for (const category of site.categories || []) {
      for (const item of category.items || []) {
        if (LANGS.some((lang) => item[lang]?.price)) bad("pitch previews cannot include prices");
      }
    }
  }

  if (site.rating) {
    if (typeof site.rating.value !== "number" || typeof site.rating.count !== "number") {
      bad("rating.value and rating.count must be numbers");
    }
  }

  if (!Array.isArray(site.reviews)) bad("reviews must be an array");
  for (const review of site.reviews || []) {
    if (review.stars < 1 || review.stars > 5) bad("review stars must be 1 to 5");
    for (const lang of LANGS) {
      if (!review[lang]?.quote || !review[lang]?.author || !review[lang]?.meta) {
        bad(`each review needs ${lang}.quote, author, and meta`);
      }
    }
  }

  const images = site.images || {};
  for (const key of ["hero", "about"]) {
    if (!images[key]?.file) bad(`images.${key}.file is required`);
    for (const lang of LANGS) {
      if (!images[key]?.[lang]) bad(`images.${key}.${lang} alt text is required`);
    }
  }
  if (images.break) {
    for (const lang of LANGS) {
      if (!images.break[lang]) bad(`images.break.${lang} alt text is required`);
    }
  }
  if (!Array.isArray(images.gallery) || images.gallery.length < 3) bad("gallery needs at least 3 photos");
  for (const photo of images.gallery || []) {
    if (!photo.file) bad("gallery photo is missing a file");
    for (const lang of LANGS) {
      if (!photo[lang]) bad(`gallery alt missing for ${photo.file} (${lang})`);
    }
  }

  if (imageRoot) {
    const files = [images.hero?.file, images.about?.file, images.break?.file, ...(images.gallery || []).map((photo) => photo.file)];
    for (const file of files) {
      if (!file) continue;
      const full = path.join(imageRoot, file);
      if (!fs.existsSync(full)) bad(`missing image file ${file}`);
    }
  }

  if (!Array.isArray(site.photoCredits) || site.photoCredits.length < 1) bad("photoCredits is required");
  for (const credit of site.photoCredits || []) {
    if (!credit.author || !credit.source || !credit.sourceUrl || !credit.label) {
      bad("each photo credit needs author, source, sourceUrl, and label");
    }
  }

  return errors;
}

function clientsRoot() {
  return path.resolve("clients");
}

export function listClients() {
  const root = clientsRoot();
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

export function loadClient(slug) {
  const file = path.join(clientsRoot(), slug, "site.json");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function main() {
  const slugs = listClients();
  if (!slugs.length) {
    console.error("No clients in clients/.");
    process.exit(1);
  }
  const errors = [];
  for (const slug of slugs) {
    const site = loadClient(slug);
    if (site.slug !== slug) errors.push(`${slug}: folder name and slug do not match`);
    errors.push(...validateSite(site, { imageRoot: path.join(clientsRoot(), slug, "images") }));
  }
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log(`Checked ${slugs.length} client${slugs.length === 1 ? "" : "s"}: ${slugs.join(", ")}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
