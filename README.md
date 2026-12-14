# Connect 4

A two-player game for Vibe Arcade with local play and private online rooms, built with Vue, TypeScript, Vite, and Supabase Realtime.

Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Run `npm test` for the game rules and `npm run build` for a production build.

## Online rooms

Create a Supabase project, enable anonymous sign-ins, run `supabase/setup.sql` in the SQL editor, and copy `.env.example` to `.env` with the project URL and publishable key. The Red player hosts the authoritative board and must keep their tab open; Yellow joins through the generated invite link.

## GitHub Pages

Push the project to `git@github.com:josiah-williams2024/VibeArcade-Connect-4.git` and select **GitHub Actions** under **Settings → Pages**. The workflow tests and deploys the game on pushes to `main`. It builds for the repository-name path; change the base to `/` in the workflow for a custom domain or root site.
