# Nobody Knows What This Button Does

**[Enter the relay](https://nobody-knows-relay.vercel.app/)** · [Report an anomaly](https://github.com/LucasLi1337Unknown/nobody-knows-what-this-button-does/issues)

Somewhere above the tree line, an abandoned radio tower is still transmitting. Its control panel has ten switches. The mountain has nineteen more panels. Everyone on the site is wired to the same sky.

Try **003**. Now ask yourself what only works when it's raining.

![The relay during a two-operator rainstorm](docs/rain.jpg)

## Your first shift

- Click a switch or press **1–9 / 0**. One effect stays powered per station. Press again to switch it off. Other stations keep running.
- Travel with **← / →** or the station menu. Start with 100 switches. Every ten personal finds through 80 opens a station. Two more stations listen for hidden sequences.
- Watch for an echo. Memorize the digits, then play them back in the indicated direction. Seven circuits need two different operators within eight seconds. The rest work alone.
- Open **Field guide** to claim an unfiled observation using a preset hint after testing a switch. **Radio** carries six preset messages. **Records** tracks eight badges and the top fifteen explorers.
- Guest saves live on the server. The key stays in this browser. Clearing site data loses guest access. To keep a save across devices, register and finish signing in on the original browser first.

![The same mountain after midnight](docs/night.jpg)

<details><summary>See the phone controls</summary>

<img src="docs/mobile.jpg" alt="Ten switches in two rows on a phone" width="320">
</details>

## Run a separate world

Use Node 24, npm and a fresh Supabase project.

1. Run the two files in `supabase/migrations` in filename order in the SQL editor, or use `supabase link` and `supabase db push`. Use an empty database with the standard Supabase schemas and Realtime publication.
2. Enable email/password in Auth. Set Site URL to your deployment origin and allow the local development origin for redirects. Configure SMTP for public signup. Guest passes work independently of Supabase anonymous Auth.
3. Run the commands below. Fill in `VITE_URL` with the project URL and `VITE_KEY` with its publishable key. Never use a service role or secret key.

```sh
npm ci
cp .env.example .env.local
# Edit .env.local before starting Vite
npm run dev
```

For Vercel, import the repository with the Vite preset, configure those two public variables, build with `npm run build` and serve `dist`. Each deployment using the same database shares the same world. The linked demo is a static build deployed independently.

## Test

```sh
npm test
npm run build
npx playwright install chromium
# With the dev server running against a disposable project
node tests/live.mjs
```

The PGlite suite applies the migrations and exercises all 200 IDs, gates, grants, cooldowns, pairs, hint filing and account transfer. The browser test opens two isolated sessions, pairs 010, enables 002, checks propagation and reloads. Start with a clean world. It changes real state and writes screenshots to docs. Set URL to target a staging deployment.

## Inside the relay

React and TypeScript run the keyboard, touch controls and account dialogs. SVG glyphs identify switches. A Canvas 2D scene composites weather, wildlife, optics and terrain. The first ten banks have individual effects. The later banks combine ten silhouettes with ten trajectories.

PostgreSQL owns the world. The client calls `public.operate`. A locked world row serializes shared changes. Private tables hold saves, first finds, reports and the latest sixteen events. The only Realtime payload is a revision counter. Clients refetch their own snapshot and fall back to polling if the socket drops. Presence counts operators seen within 35 seconds, including you.

Supabase Auth identifies registered players. Guests use 256-bit browser-generated bearer passes, stored as hashes on the server. Gameplay actions have a 350 ms cooldown and radio has a four-second cooldown. Guest creation is capped globally at 120 per minute. These controls suit a small shared world. Before high traffic, add edge abuse controls, monitor database load and split the single world lock by region. Never post a guest pass in an issue.

## Invent a switch

Open an issue with a name, a visible consequence, a clue and one surprising interaction. Include what happens on a second press and when motion is paused. For code contributions, fork and branch from main.

- Add the name and symbol in `src/catalog.ts` and `src/main.tsx`. Draw the effect in `src/Scene.tsx`.
- Put rule changes in a new migration. Keep existing IDs stable for old saves. Extend bank limits, counts and tests together if adding a station.
- Run both suites on a disposable world. Include desktop and mobile captures in your pull request. Keep communication preset-only.

## Roadmap

Next experiments include an accessible text description of each active layer, a cooperative puzzle for three stations, and a replay viewer for past skies.

## License

[MIT](LICENSE). Barlow Condensed and IBM Plex Mono are distributed by Fontsource under their respective SIL Open Font Licenses.
