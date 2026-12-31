# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences carry equal weight (confirmed):

- **Recruiters and hiring managers** screening for Software Engineer, AI/ML Engineer or Full-Stack roles. They skim, often on a phone, and decide quickly whether to open the resume or send a message.
- **Interviewing engineers** who want to judge the work itself. They open a project, follow its Source link and read code.

Success is any of: a message through the contact form or email, a resume open, or a repository visit. Typical arrival paths are the resume PDF, LinkedIn, the GitHub profile README and links pasted into applications. [inferred from how the site is referenced, not confirmed]

## Product Purpose

A single-page personal portfolio for Siddhant Swan, a 2026 B.Tech graduate (Electronics & Telecommunication, VIT Pune) seeking a full-time software role. It exists to turn a resume line into a credible, verifiable body of shipped work and to make contacting him effortless. Live at https://siddhantswan.vercel.app.

## Positioning

He ships end to end: deployed, authenticated, latency-measured systems rather than notebooks or tutorials (confirmed). Every project claim on the site should therefore be verifiable by a visitor through a live deployment, a source repository, or both. Where neither exists, the site says so rather than implying otherwise.

## Operating Context

- Content lives in `src/lib/content.ts`, the single source of truth. `DESIGN.md` documents the visual system, in which the whole page is a road.
- Deployed on Vercel from the `main` branch of github.com/SiddhantSwan12/Portfolio. Dev server: `npm run dev` on port 3000; production check: `npm run build` then `npm run start`.
- The GitHub activity calendar, inside Contributions, fetches public GitHub data server-side with hourly revalidation and is left out when that data is unavailable.
- The contact form posts to Web3Forms with a public access key; the resume is served from `public/resume.pdf`.
- Two live demos sleep on free tiers (Render for FairWork, Streamlit Community Cloud for the quant dashboard). FairWork wakes on the first visit, which can take a minute or so; the Streamlit app waits for the visitor to press its wake-up button. Their cards say so.

## Capabilities and Constraints

- Stack: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, TypeScript, and WebGL 2 for the hero.
- Sections in order: hero, about, projects (Traffic Intelligence, SecureWallet, Quorum, OpenDictate and four earlier ones), experience (four roles), skills, contributions (merged pull requests and GitHub activity), education, certificates, contact. The header links to them on wide screens and the menu does everywhere. One committed look, with no light or dark switch.
- Facts on the site must match `public/resume.pdf` for titles, dates and figures.
- Open: the resume links a different LinkedIn slug than the site, and the X handle on the site was taken from the GitHub profile README; both need the owner's confirmation.
- Open: whether Rust/Tauri and security tooling join the Skills section.

## Brand Commitments

None are binding (confirmed). The 2026-12 redesign retired the illustrated avatar, the samurai banner, the lofi player and the keyboard sounds. The name, email address and social handles are facts, not brand choices.

## Evidence on Hand

- `public/resume.pdf`: the authoritative record of roles, dates, figures and certifications.
- `public/projects/quorum.png`: the Quorum terminal, from its own repository.
- `public/data/junction.bin.gz`: 947 tracks exported from the Traffic Intelligence repository, smoothed and eased apart by `scripts/traffic.mjs`. 844 are in the replay and all 947 are in the long exposure. If a new bake changes those numbers, change them in `README.md` and `DESIGN.md` too.
- No photograph of the owner is on hand.
- Merged pull requests, each linked from the site: [usemoss/moss#373](https://github.com/usemoss/moss/pull/373) and [Sravan1011/Slingshot#1](https://github.com/Sravan1011/Slingshot/pull/1).
- Live demos and repositories are listed per project in `src/lib/content.ts`; the GitHub profile README at github.com/SiddhantSwan12 carries the same project claims and figures.
- Not on hand: testimonials, press, client logos, or usage metrics beyond the self-reported figures in the resume. Future work must not fabricate them.

## Product Principles

1. **Verifiable over impressive.** Every claim links to something a visitor can open; a claim that cannot be opened is stated as such or left out.
2. **The work leads.** Anything on the page that competes with the projects for attention must justify itself against the two audiences' jobs.
3. **Current by default.** Dates, availability and the newest work stay in sync with GitHub and the resume; stale copy costs more than less copy.
4. **One pass serves both audiences.** A recruiter can act within a minute and an engineer can go deep without leaving for a second site.
5. **Phones are a first-class reader**, not a fallback.
