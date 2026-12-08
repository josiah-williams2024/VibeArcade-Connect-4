# Connect 4

A two-player, shared-screen game for Vibe Arcade, built with Vue, TypeScript, and Vite.

Requires Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Run `npm test` for the game rules and `npm run build` for a production build. The game is local only; players take turns on the same device.

## GitHub Pages

Push the project to `git@github.com:josiah-williams2024/VibeArcade-Connect-4.git` and select **GitHub Actions** under **Settings → Pages**. The workflow tests and deploys the game on pushes to `main`. It builds for the repository-name path; change the base to `/` in the workflow for a custom domain or root site.
