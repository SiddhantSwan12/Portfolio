# Siddhant Swan's portfolio

The source for **[siddhantswan.vercel.app](https://siddhantswan.vercel.app)**: a single page where the main projects can be operated, not only read about. The whole page is a road. It opens on my name painted across a junction in Pune, with road users my Traffic Intelligence project tracked there driving over it.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19 and TypeScript
- Tailwind CSS v4, with design tokens in `src/app/globals.css`
- WebGL 2 for the hero, written directly with no 3D library
- Hosted on Vercel, deployed from `main`

## How it works

- **The hero is real data.** [`scripts/bake-junction.mjs`](scripts/bake-junction.mjs) maps the tracker's output from image to ground coordinates and packs it into `public/data/junction.bin.gz` (about 160 KB). [`src/lib/junction`](src/lib/junction) decodes and draws it.
- **The traffic is cleaned.** Tracked boxes shiver and overlap, and solid vehicles can't. [`scripts/traffic.mjs`](scripts/traffic.mjs) sizes each road user from its box, smooths its path, turns it only as far as it rolls, and eases it clear of the others and of the divider. That moves road users 0.15 m at the median and under 1.4 m for 95% of the replay. 844 of the 947 tracks are replayed; the rest were duplicates, stayed off the road or could not be cleared. The long exposure draws all 947.
- **Scenes run project logic.** The wallet race, the position sizing and the dictation cleaner follow the code in their repositories.
- **The gist comes first.** Right after the opening, an overhead sign says who I am and points to projects, experience, contributions, education and certificates. Its figures are counted from the content. A jump to a far section goes through a full-screen zebra crossing ([`Crossing.tsx`](src/components/Crossing.tsx)).
- **Content is data.** Projects, roles, skills, contributions and credentials live in [`src/lib/content.ts`](src/lib/content.ts). The page, menu and metadata read from it.
- **Static, with fresh GitHub data.** The page is prerendered. The contribution calendar is fetched on the server and refreshed hourly, and is left out when the data is unavailable.
- **Keyboard friendly.** `Ctrl K` or `⌘K` opens a menu that searches sections, projects and actions.
- **Motion follows the scroll.** [`src/lib/scroll.ts`](src/lib/scroll.ts) gives each scene its progress, and CSS does the rest. Reduced motion gets finished scenes, plain jumps and a still junction, and the traffic can be paused.
- **Contact form.** Messages go through [Web3Forms](https://web3forms.com), so there is no backend to run. Its access key is public by design. Drafts stay in the browser tab until sent.

## Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No environment variables are needed.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build, including the type check |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

## Project layout

```
src/
  app/          page, layout, global styles, sitemap, robots, icons and social image
  components/   the opening, one component per scene, the menu and the contact form
  lib/          content, GitHub data, the junction scene and project logic
scripts/        turns tracker output into the opening's data file, and the typeface into road lettering and a font
public/         résumé, capture data and images
```

The visual system is documented in [DESIGN.md](DESIGN.md).

## Contact

[LinkedIn](https://www.linkedin.com/in/siddhantswan/) · [Email](mailto:swansiddhant9@gmail.com)
