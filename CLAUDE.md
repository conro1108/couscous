# couscous

A four-mode couscous "simulator" — one static site, four toys behind a menu.

## Git

This project merges straight to `main` — no feature branches or PRs.

Always commit and push after completing a piece of work, without asking for
confirmation first. Always `git pull` before pushing, in case downstream
changes have landed — this is still single-threaded on `main`, just cheap
insurance.

## Deploy

Vercel builds from `main` automatically. Output is a static `dist/` — no
server, no API routes, no env vars. Don't add anything that needs a runtime.
