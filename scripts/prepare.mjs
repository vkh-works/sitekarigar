import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { themes } from "../src/lib/themes.mjs";
import { loadClient, validateSite } from "./validate.mjs";

function altOf(photo) {
  return { en: photo.en, mr: photo.mr, hi: photo.hi };
}

async function emit(input, mediaDir, name) {
  const rotated = sharp(input).rotate();
  const meta = await rotated.metadata();
  const fullWidth = Math.min(1600, meta.width || 1600);
  const full = await sharp(input)
    .rotate()
    .resize({ width: fullWidth, withoutEnlargement: true })
    .webp({ quality: 74 })
    .toBuffer({ resolveWithObject: true });
  const smallWidth = Math.min(800, full.info.width);
  const small = await sharp(input)
    .rotate()
    .resize({ width: smallWidth, withoutEnlargement: true })
    .webp({ quality: 68 })
    .toBuffer({ resolveWithObject: true });
  fs.writeFileSync(path.join(mediaDir, `${name}.webp`), full.data);
  fs.writeFileSync(path.join(mediaDir, `${name}-sm.webp`), small.data);
  return {
    src: `/media/${name}.webp`,
    sm: `/media/${name}-sm.webp`,
    w: full.info.width,
    h: full.info.height,
  };
}

async function one(photo, imageRoot, mediaDir) {
  const base = path.parse(photo.file).name;
  const input = path.join(imageRoot, photo.file);
  const sized = await emit(input, mediaDir, base);
  return { ...sized, alt: altOf(photo) };
}

export async function prepare(slug) {
  const root = path.resolve("clients", slug);
  const site = loadClient(slug);
  const errors = validateSite(site, { imageRoot: path.join(root, "images") });
  if (site.slug !== slug) errors.unshift(`${slug}: folder name and slug do not match`);
  if (errors.length) {
    throw new Error(`Cannot build ${slug}\n${errors.join("\n")}`);
  }

  const mediaDir = path.resolve("public/media");
  fs.rmSync(mediaDir, { recursive: true, force: true });
  fs.mkdirSync(mediaDir, { recursive: true });
  const imageRoot = path.join(root, "images");

  const hero = await one(site.images.hero, imageRoot, mediaDir);
  const about = await one(site.images.about, imageRoot, mediaDir);
  const gallery = [];
  for (const photo of site.images.gallery) gallery.push(await one(photo, imageRoot, mediaDir));
  const breakImage = site.images.break ? await one(site.images.break, imageRoot, mediaDir) : undefined;

  const heroInput = path.join(imageRoot, site.images.hero.file);
  await sharp(heroInput)
    .rotate()
    .resize(1200, 630, { fit: "cover", position: "attention" })
    .jpeg({ quality: 78 })
    .toFile(path.join(mediaDir, "og.jpg"));

  const theme = themes[site.type];
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${theme.faviconRadius}" fill="${theme.colors.accent}"/>
  <text x="32" y="40" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="${theme.colors.accentInk}">${escapeXml(site.monogram)}</text>
</svg>`;
  fs.writeFileSync(path.join(mediaDir, "favicon.svg"), svg);

  const { lat, lng } = site.contact.address;
  const generated = {
    ...site,
    media: {
      hero,
      about,
      break: breakImage,
      gallery,
      og: "/media/og.jpg",
      favicon: "/media/favicon.svg",
    },
    computed: {
      mapsEmbed: `https://maps.google.com/maps?q=${lat},${lng}&z=15&hl=en&output=embed`,
    },
  };

  const outDir = path.resolve("src/generated");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "site.json"), JSON.stringify(generated));
  return generated;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
