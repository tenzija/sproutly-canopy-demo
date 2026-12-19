# Sproutly Canopy dashboard demo

Canopy is the interactive prototype for Sproutly's dashboard redesign. Explore the grove, try the daily quests, and switch between Day and Night. The demo uses sample data and saves progress in your browser.

[Open the hosted demo](https://sproutly-canopy-demo.vercel.app/) · [Open the live Sproutly dashboard](https://dashboard.sproutlyrwa.com/)

## Run locally

Open index.html in a browser, or start the included preview server with Node.js:

    node serve.mjs

Then visit http://localhost:4173. No package install or credentials are needed. The demo has no backend or wallet connection.

## What’s in the demo

- Use **My grove** to browse NFTrees, filter by species, and open tree details.
- Complete the three daily quests to move from 2,450 to 2,800 XP and unlock the Biodiverse Grove badge.
- Use **Replay intro** to revisit the opening or **Reset demo** to clear your local progress.
- On phones, use **More** in the bottom navigation to find the wallet, marketplace, and guide views.

The page uses static HTML, CSS, JavaScript, and local assets. A static host can serve index.html at the project root. The bundled Inter fonts are distributed under the [SIL Open Font License](assets/Inter-OFL.txt).

## Deploy the static demo

To generate a Vercel prebuilt deployment locally, run:

    node prepare-vercel.mjs

The build output is in .vercel/output. With the demo Vercel project linked to this checkout, deploy it with vercel deploy --prebuilt --prod.
