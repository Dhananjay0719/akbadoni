# Ajay Kumar Badoni — Advocate · Website

Professional website in English and Hindi, with two private areas behind one sign-in:

- **`/diary`** — the advocate's case diary (dates, courts, parties, stages, next dates).
- **`/admin`** — website content: judgements, YouTube media, testimonials, gallery photographs,
  contact details and practice areas, so content changes never require code changes.

Only the advocate's own e-mail address (`ADMIN_EMAIL`) can sign in to either.

## Stack

| Part | Technology |
|---|---|
| Frontend | React 19 + React Router 7, built with Vite 6, styled with Tailwind CSS 3 |
| Server | Node.js (≥ 20.11) + Express 5 — serves the built site, the API, uploads, SEO tags, sitemap |
| Content store | Production: Neon Postgres + Vercel Blob. Local: JSON files + uploads in `STORAGE_DIR` (default `./storage`), seeded from `seed/` |
| Images | `sharp` — uploads are re-encoded to WebP at responsive sizes, with metadata stripped |
| Motion | GSAP (ScrollTrigger, SplitText, DrawSVG), Lenis smooth scrolling, three.js for the 3-D scales (loaded only when near) |
| PDF | `pdfkit` — the diary's A4 page, with Devanagari |
| Fonts | Self-hosted in `public/fonts` (SIL Open Font License) |

```
src/pages, src/home, src/components   Public website
src/i18n        All wording, English and Hindi (en.js / hi.js keep the same keys; content.hi.js translates stored content)
src/diary       Case diary (separate download, fetched only at /diary)
src/admin       Website administration and the shared sign-in (separate download)
src/lib         Motion (GSAP), smooth scrolling, language, read-aloud, page transitions
server/         Express server: api.js (routes), auth.js, schemas.js (validation), seo.js, store.js, uploads.js
server/diary    Case diary: model.js (rules), store-json.js / store-pg.js, routes.js, pdf.js
server/migrations.js   Content changes that ship with a release (each runs once, only over untouched text)
shared/         Code used by both (diary dates and rules, YouTube URL validation)
seed/           Initial content: verified judgements (+ repaired PDFs), gallery, settings
public/images/  Generated portrait crops and social share image
scripts/        prepare-assets.mjs (regenerates seed + images), hash-password.mjs, dev.mjs
docs/           JUDGEMENT_AUDIT.md — how every judgement was verified and re-linked
_archive/       Previous source and files removed from public/ (not deployed)
```

## Local development

```bash
npm install
cp .env.example .env          # then set NODE_ENV=development and ADMIN_PASSWORD=something (dev only), or ADMIN_PASSWORD_HASH
npm run dev                   # site on http://localhost:5173, API on :3001 (proxied)
```

Production-like run: `npm run build && npm start` → http://localhost:3001

Other commands: `npm run lint`, `npm test`, `npm run hash-password`, `npm run prepare-assets`.

## Case diary (`/diary`)

| Column | How it behaves |
|---|---|
| S.No. | Numbered by itself |
| Previous Date | Filled in by itself when a case is carried forward; may be typed on a case's first entry |
| Court, Case No, Party Name | Click and type; saved on leaving the field. Courts and cases already in the diary are suggested |
| Stage | Appearance, Evidence, Argument, Resolved — further stages can be added under *⋯ → Edit stages* |
| Next Date | Choosing a date writes the case on that date's page, with Previous Date filled in. *Resolved* clears it and stamps the case |

- A date whose Next Date was never given is listed under **Awaiting date** until it has one or is resolved.
- **Calendar**: month and year, with the number of cases on every date. Clicking a date shows its cases.
- **Print** and **PDF** produce the open page (A4 landscape). **Search** finds every case ever written.
- Shortcuts: `←` `→` day, `T` today, `N` new case, `C` calendar, `/` search, `P` print, `?` list.
- "Today" is the date in India, whatever the device's clock zone.
- The full opening plays once a day on each device, and a short one after that. Clicking the name replays it.

Privacy: every diary request needs the owner's session (checked twice, `requireAdmin` + `requireOwner`);
answers are never cached; signing out or an expired session removes the diary from the page; `/diary` is
`noindex` in a header and a tag and is not in the sitemap.

## Managing content (`/admin`)

| Section | What you can do |
|---|---|
| Dashboard | Counts, quick actions, latest enquiries |
| Judgements | Add / edit / delete, upload or replace the PDF, court, date, case details, summary, legal area, publish/unpublish, feature on homepage, keep the PDF private while showing the summary |
| Media / YouTube | Paste a YouTube link (`youtube.com/watch?v=…`, `youtu.be/…`, Shorts, Live). The link is validated and only the video ID is stored; videos are embedded from `youtube-nocookie.com` and load only when played. Title, description, date, category, optional custom thumbnail, featured, published |
| Testimonials | Name, designation, text, rating, optional photo, date, featured, published. The public section stays hidden until one is published |
| Gallery | Upload images (auto-resized), caption, alt text, category, order, featured, published |
| Enquiries | Messages from the contact form; mark read, reply by e-mail, delete |
| Site settings | Name, experience, biography, roles, courts, education, enrolment, associations, contact details, address, social links, practice areas |

Every editor has an **English | हिन्दी** switch. Hindi fields are optional: an empty one uses the built-in
translation (`src/i18n/content.hi.js`, shown in grey), and where there is none, the English.

Empty fields are hidden on the website. **Education, enrolment and associations are currently empty**
because they couldn't be verified from the material provided. Fill them in under *Site settings*.

## Deployment (Vercel + Neon + Vercel Blob)

Live project: **ajaykumarbadoni** on Vercel (team *dhananjaybadoni-1642's projects*, region `sin1`).

| Piece | Production | Local development |
|---|---|---|
| Pages, API | Vercel serverless function (`api/index.js` → `server/app.js`); static files from Vercel's CDN | `npm run dev` / `npm start` (`server/index.js`) |
| Content | Neon Postgres (`DATABASE_URL`, via Vercel Marketplace) | JSON files in `storage/` |
| Uploads | Vercel Blob (`BLOB_READ_WRITE_TOKEN`, store *ajaykumarbadoni-media*) | `storage/uploads/` |

The driver is picked automatically from those two variables (`server/store.js`, `server/filestore.js`).

**Deploy a change:** `npx vercel deploy --prod` (or connect a Git repository in the Vercel dashboard for automatic deploys).

**Environment variables (Vercel → Settings → Environment Variables):** `SITE_URL`, `ALLOW_INDEXING`,
`ADMIN_EMAIL` (defaults to akbadoni1971@gmail.com; the old `ADMIN_USERNAME` is no longer used), `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` (set), `DATABASE_URL` + `BLOB_READ_WRITE_TOKEN`
(added by the integrations), optional `RESEND_API_KEY` / `ENQUIRY_FROM` / `ENQUIRY_TO` for e-mail alerts.

**First request after deploying this release** (done on the live site on 4 Dec 2026): the diary's two tables (`diary_entries`, `diary_meta`) are created
and the stored settings move to content version 2 (contact details, *Ex Chief Legal Aid Defence Counsel*, new
practice areas). Text edited in `/admin` since the seed is left alone.

**Set or change the password** (diary and admin; sign-in e-mail akbadoni1971@gmail.com): run `npm run set-password`
in this folder. It asks for the password twice without showing it, saves only its scrypt hash as
`ADMIN_PASSWORD_HASH` (production, sensitive), rebuilds the live site and checks that sign-in works. Changing
the password signs every device out. Needs the Vercel CLI signed in (`npx vercel login`).

**E-mail for new enquiries** (to akbadoni1971@gmail.com): run `npm run set-mail` in this folder and paste a
[Resend](https://resend.com) API key (free plan). It sends a test e-mail first, then saves `RESEND_API_KEY`
(sensitive), `ENQUIRY_FROM` and `ENQUIRY_TO` and rebuilds the live site. Reply in an enquiry e-mail goes to the
person who wrote. Until `ajaykumarbadoni.com` is verified in Resend (three DNS records at GoDaddy), the e-mails come
from `onboarding@resend.dev`, which Resend only delivers to the address the Resend account was opened with. The
privacy policy mentions the e-mail copy only while it is switched on.

**First-time content import** (already done): `npx vercel env pull .env.production.local --environment=production`
then `npm run db:setup:prod`. It's safe to re-run, because collections that already contain data are skipped.

**Domain (GoDaddy DNS for ajaykumarbadoni.com):**

| Type | Name | Value |
|---|---|---|
| A | @ | 216.198.79.1 |
| A | @ | 64.29.17.1 |
| CNAME | www | 4047c8f05ed14bc5.vercel-dns-017.com |

Remove GoDaddy's default parking `A` records for `@`. Check with `npx vercel domains verify ajaykumarbadoni.com`.
HTTPS certificates are issued automatically.

Note: `vercel env pull` writes *sensitive* variables as the text `[SENSITIVE]`, so for local runs against
production services override `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` in the shell.

## Security notes

- Sign-in: one account by e-mail, scrypt-hashed password, HMAC-signed HttpOnly `SameSite=Strict` session cookie
  (12 h, or 30 days with *Keep me signed in*), rate-limited login. State-changing admin requests require a custom header and a
  same-origin `Origin`, which blocks CSRF.
- All input is validated server-side (`server/schemas.js`); stored text is always rendered as text,
  never HTML. Links must be `http(s)`. File paths must point inside the uploads folder.
- Uploads: PDFs are checked by their contents, not the claimed type; images are decoded and
  re-encoded; names are generated by the server; size limits apply.
- Unpublished or private judgement PDFs can't be downloaded by URL.
- Contact form: validation, honeypot, rate limit, required disclaimer acknowledgement.
- Headers: strict Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, frame protection, HSTS over HTTPS.
- No secrets are shipped to the browser. `.env` and `storage/` are git-ignored.
