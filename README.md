# SiteKarigar

Static websites for small businesses in Pune. One template. One folder per client. No server and no database.

Owners mostly open these on a phone. Before a sales visit, build a demo with their name and show it there.

## Add a client

1. Copy `examples/brief.json` and fill in the name, address, phone, and business type (`restaurant`, `banquet`, `hotel`, `clinic`, or `salon`).
2. Run:

```bash
npm install
npm run new-client -- examples/brief.json
```

3. Edit `clients/<slug>/site.json`. Text is in English (`en`), Marathi (`mr`), and Hindi (`hi`).
4. Replace the pictures in `clients/<slug>/images/`. Use `.jpg` or `.png`. Names must match `site.json`.

`npm run check` tells you if a required field or image is missing.

## Build and preview

```bash
npm run dev -- ivory-courtyard
npm run build -- ivory-courtyard
npm run preview -- ivory-courtyard
```

`dev` is the live preview at http://localhost:4321 . Restart it after you edit `site.json`.

## What each site includes

- Hero, about, menu or services, photo gallery with a lightbox, hours in IST (open or closed), map, enquiry form, footer
- Sticky phone bar on small screens: Call, WhatsApp, Directions
- Language switch: EN / मरा / हिं
- Per-client title, description, Open Graph image, LocalBusiness JSON-LD, sitemap, and robots.txt

Pitch previews (`pitch: true` in `site.json`) add a “Demo preview by SiteKarigar” badge and `noindex`. They should not contain invented reviews or prices.

Themes: banquet, restaurant, hotel, clinic, salon. Each has its own colours, type, and hero.

## Deploy

See [DEPLOY.md](DEPLOY.md). Host on Cloudflare Pages. Set `CLIENT` to the folder name.

## Demos in this repo

Fictional samples:

- `clients/ivory-courtyard` — banquet lawn in Wagholi
- `clients/malhar-dining` — restaurant in Koregaon Park

Pitch previews, using only public facts. Photos are stock, not the business’s own:

- `clients/elephant-and-co` — gastropub, Baner
- `clients/deena-villa` — private villa, Tungarli, Lonavala
- `clients/mantra-inn` — hotel, Wagholi

## Photo credits

Stock photos are from Unsplash and Pexels under their free licences. Each site lists the photographer and source in the footer and in `photoCredits` inside `site.json`.
