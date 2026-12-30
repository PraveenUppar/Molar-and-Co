# Molar & Co

A dental clinic website with a WhatsApp assistant and a staff dashboard. It opens with a 3D tooth: as you scroll, a scan line passes down it and shows the nerve inside, then an implant. Patients see the price of every treatment and book a free slot. The assistant answers the same questions on WhatsApp and on the site.

Molar & Co is a fictional clinic, built as a portfolio piece.

## For patients

- A real-time 3D tooth to scroll through, drawn by code with no model file
- Treatments with prices, dentists and the days they work
- Booking from the clinic's real free slots, which can never be given to two people
- An assistant for fees, timings, directions and bookings, in English, Kannada and Hindi

## For the clinic, at `/staff`

- **Appointments:** confirm or decline, and the patient is told on WhatsApp
- **Chats:** read every conversation and take over. The assistant stays quiet until you hand it back
- **This month:** enquiries, requests, confirmed visits and ratings
- Reminders the day before a visit and a follow-up the day after

Medical questions always go to the staff. The assistant does not diagnose or suggest medicines.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
cp .dev.vars.example .dev.vars   # then choose a STAFF_PASSWORD
npm run preview
```

It works without any keys: the assistant then uses built-in answers, which can book in English.

| Command | What it does |
|---|---|
| `npm run preview` | Builds and runs the site, assistant and database on your computer |
| `npm run sample-data` | Adds made-up patients to the dashboard on your computer |
| `npm test` | Checks the date rules |
| `npm run test:live` | Runs the real server with stand-ins for Claude and WhatsApp, and walks through booking, chatting and the dashboard |
| `npm run images` | Prepares the pictures in `assets-original/images` for the site |
| `npm run deploy` | Deploys to Cloudflare Workers |

Going live, connecting WhatsApp and running costs: [docs/setup.md](docs/setup.md). Picture prompts: [docs/image-prompts.md](docs/image-prompts.md).

## Where things are

- `src/content.ts`: every fact about the clinic. The site and the assistant both read it
- `src/sections/`: the page, in the order set in `src/App.tsx`
- `src/staff/`: the dashboard
- `worker/`: bookings, the assistant, WhatsApp and reminders
- `src/tooth/`: the 3D tooth. `shape.ts` is its form, `scene.ts` its light and materials
- `src/index.css`: colours and fonts

## Built with

Vite, React, TypeScript, Tailwind v4, shadcn/ui, Three.js, Motion, GSAP and Lenis. Cloudflare Workers and D1, the Claude API and the WhatsApp Cloud API.
