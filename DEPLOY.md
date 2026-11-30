# Deploy on Cloudflare Pages

One Pages project per client. The site is static. There is no server and no database.

## Settings

- Build command: `npm run build`
- Build output directory: `dist`
- Node version: 22
- Environment variable: `CLIENT` = the folder name in `clients/`

Example: `CLIENT=ivory-courtyard`

The build reads that folder, optimises its images, and writes `dist/`.

## Pitch previews

`elephant-and-co`, `deena-villa`, and `mantra-inn` are private previews. Each page sends `noindex`, and `robots.txt` disallows crawlers. Do not point a public domain at them unless the owner asks.

## Form

The enquiry form posts to [Web3Forms](https://web3forms.com) when `form.accessKey` in `site.json` is a real key. `DEMO` keeps the form on screen and does not send mail. Formspree works too: set `form.provider` to `formspree` and put the form id in `accessKey`.

## Check a build locally

```bash
npm run build -- ivory-courtyard
npm run preview -- ivory-courtyard
```

Build every client into `dist/<slug>`:

```bash
npm run build -- all
```
