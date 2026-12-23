# Siddhant Swan's portfolio

The source for **[siddhantswan.vercel.app](https://siddhantswan.vercel.app)**: a single-page site with my projects, experience and résumé.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19 and TypeScript
- Tailwind CSS v4, with design tokens in `src/app/globals.css`
- Framer Motion for animation, Simple Icons for brand marks
- Hosted on Vercel, deployed from `main`

## How it works

- **Content is data.** Projects, roles, skills and credentials live in [`src/lib/content.ts`](src/lib/content.ts). The page, site search, metadata and social image all read from it.
- **Static, with fresh GitHub data.** The page is prerendered. The contribution calendar is fetched on the server and refreshed hourly, and the section says so when the data is unavailable.
- **Keyboard friendly.** `Ctrl K` or `⌘K` opens a menu that searches sections, projects and actions.
- **Themes and motion.** The light or dark theme is set before first paint, and animations respect the reduced-motion setting.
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
  app/          page, layout, global styles, sitemap, robots and social image
  components/   page sections and interactive UI
  lib/          content, GitHub data and the theme-toggle sound
public/         résumé, screenshots, logos and other assets
```

The visual system is documented in [DESIGN.md](DESIGN.md).

## Contact

[LinkedIn](https://www.linkedin.com/in/siddhantswan/) · [Email](mailto:swansiddhant9@gmail.com)
