# HRC Creative client portal

A portal where each HRC Creative client sees their designs, captions, content calendar and brand kit, approves posts, leaves notes and uploads photos. LaundryMax is the first client.

**To put it online, follow [SETUP.md](SETUP.md).**

## What's in this first version

- **Logins.** Email and password, or an emailed login link. The owner (HRC Creative) sees every client. Each client only sees their own portal, enforced by the database itself.
- **Owner view.** All clients at a glance, changes they asked for, latest notes, and an Add a client form (brand colors, fonts, voice, logo, who can log in).
- **Client portal in their brand colors:**
  - **Home:** this month at a glance, what needs approval, coming up, new designs, latest notes.
  - **Designs:** search, filter by type, goal and new this month, favorites, post and story versions, one-tap caption copy, downloads. The owner uploads designs and schedules them from here.
  - **Calendar:** month, list and Instagram feed preview. Each day shows posts with approve, ask for changes, notes, and **Send to Meta** (download, copy caption, open Meta Business Suite, mark as posted).
  - **Photos:** clients upload photos and videos into folders and star brand favorites.
  - **Brand:** logo, colors, fonts, voice and audience, plus who can log in.
- **Phone layout** with bottom tabs.

Left for later: automatic metrics, ads and Google profile sections, monthly plan and shot list, link in bio, billing, approval reminders and the AI brand assistant.

## For developers

```
npm install
cp .env.example .env.local   # add your Supabase URL and publishable key
npm run dev
```

- React + TypeScript + Vite, hosted on Netlify (`netlify.toml`).
- Supabase for auth, Postgres and storage. The whole database, including row level security and storage rules, is in `supabase/schema.sql`.
- Clients can only change a post's status through the `set_post_status` function (approve, ask for changes, mark as posted).
