# OpenCut (Legacy)

This is the original OpenCut codebase. It's archived and no longer maintained.

The rewrite is happening at [opencut-app/opencut](https://github.com/opencut-app/opencut).

## Sponsors

Thanks to [Vercel](https://vercel.com?utm_source=github-opencut&utm_campaign=oss) and [fal.ai](https://fal.ai?utm_source=github-opencut&utm_campaign=oss) for their support of open-source software.

<a href="https://vercel.com/oss">
  <img alt="Vercel OSS Program" src="https://vercel.com/oss/program-badge.svg" />
</a>

<a href="https://fal.ai">
  <img alt="Powered by fal.ai" src="https://img.shields.io/badge/Powered%20by-fal.ai-000000?style=flat&logo=data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJMMTMuMDkgOC4yNkwyMCAxMEwxMy4wOSAxNS43NEwxMiAyMkwxMC45MSAxNS43NEw0IDEwTDEwLjkxIDguMjZMMTIgMloiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo=" />
</a>

## Why?

- **Privacy**: Your videos stay on your device
- **Free features**: Most basic CapCut features are now paywalled 
- **Simple**: People want editors that are easy to use - CapCut proved that

## Project Structure

- `apps/web/`: Next.js web application
- `apps/desktop/`: Native desktop app built with GPUI (in progress)
- `rust/`: Platform-agnostic core: GPU compositor, effects, masks, and WASM bindings. We're actively migrating business logic here from TypeScript.
- `docs/`: Architecture and subsystem documentation

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/docs/installation)
- **Option A:** [Docker](https://docs.docker.com/get-docker/) + [Docker Compose](https://docs.docker.com/compose/install/) (recommended — one command)
- **Option B:** Manual setup without Docker (see below)

> **Note:** Docker is optional. The database and Redis are only needed for auth and rate limiting. If you only want to work on frontend features, you can skip the infrastructure entirely.

### Option A: Quick start with Docker

1. Fork and clone the repository

2. Copy the environment file:

   ```bash
   cp apps/web/.env.example apps/web/.env.local
   ```

3. Start everything:

   ```bash
   docker compose up -d
   ```

4. Install dependencies and start the dev server:

   ```bash
   bun install
   bun dev:web
   ```

The app will be at [http://localhost:3000](http://localhost:3000).

### Option B: Manual setup (no Docker)

If you already have PostgreSQL and Redis running locally (e.g. via Homebrew), you can skip Docker entirely.

1. **Install PostgreSQL and Redis** (if not already running):

   ```bash
   brew install postgresql@14 redis
   brew services start postgresql@14
   brew services start redis
   ```

2. **Create the database user and database:**

   ```bash
   psql -U "$(whoami)" -d postgres -c "CREATE ROLE opencut WITH LOGIN PASSWORD 'opencut';"
   psql -U "$(whoami)" -d postgres -c "CREATE DATABASE opencut OWNER opencut;"
   psql -U "$(whoami)" -d opencut -c "GRANT ALL ON SCHEMA public TO opencut;"
   ```

3. **Set up environment** (copy from `.env.example` or use the defaults):

   ```bash
   cp apps/web/.env.example apps/web/.env.local
   ```

   Generate a real auth secret:

   ```bash
   openssl rand -base64 32 | pbcopy  # paste into .env.local as BETTER_AUTH_SECRET
   ```

4. **Install dependencies:**

   ```bash
   bun install
   ```

5. **Run database migrations:**

   ```bash
   cd apps/web
   bun run db:push:local
   ```

6. **Start the Redis HTTP proxy** (in one terminal; the Upstash SDK speaks HTTP REST, so a local proxy translates it to the Redis wire protocol):

   ```bash
   node scripts/redis-proxy.mjs
   ```

7. **Start the dev server** (in another terminal):

   ```bash
   cd apps/web
   bun run dev
   ```

The app will be at [http://localhost:3000](http://localhost:3000).

#### Next time you develop

PostgreSQL and Redis auto-start on boot (if you ran `brew services start`). You only need:

```bash
# Terminal 1: Redis HTTP proxy
node scripts/redis-proxy.mjs

# Terminal 2: Dev server
cd apps/web && bun run dev
```

### Desktop setup

Desktop is opt-in. If you're only working on the web app, skip this entirely.

If you want to get ready for `apps/desktop`, see [`apps/desktop/README.md`](apps/desktop/README.md). It's a two-step setup: Rust toolchain first, then desktop native dependencies.

### Local WASM development

Only needed if you're editing `rust/wasm` and want the web app to use your local build instead of the published package.

**Prerequisites** — install these once before anything else:

```bash
# Rust toolchain
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# build the WASM package
cargo install wasm-pack

# reruns the build on file changes, used by bun dev:wasm
cargo install cargo-watch
```

1. Build the package once from the repo root:

   ```bash
   bun run build:wasm
   ```

2. Register the generated package for linking:

   ```bash
   cd rust/wasm/pkg
   bun link
   ```

3. Link `apps/web` to the local package:

   ```bash
   cd apps/web
   bun link opencut-wasm
   ```

4. Rebuild on changes while you work:

   ```bash
   bun dev:wasm
   ```

To switch `apps/web` back to the published package, run:

```bash
cd apps/web
bun add opencut-wasm
```

### Self-Hosting with Docker

To run everything (including a production build of the app) in Docker:

```bash
docker compose up -d
```

The app will be available at [http://localhost:3100](http://localhost:3100).

## Contributing

We welcome contributions! While we're actively developing and refactoring certain areas, there are plenty of opportunities to contribute effectively.

**🎯 Focus areas:** Timeline functionality, project management, performance, bug fixes, and UI improvements outside the preview panel.

**⚠️ Avoid for now:** Preview panel enhancements (fonts, stickers, effects) and export functionality - we're refactoring these with a new binary rendering approach.

See our [Contributing Guide](.github/CONTRIBUTING.md) for detailed setup instructions, development guidelines, and complete focus area guidance.

**Quick start for contributors:**

- Fork the repo and clone locally
- Follow the setup instructions in CONTRIBUTING.md
- Working on `apps/desktop`? See [`apps/desktop/README.md`](apps/desktop/README.md) for setup
- Create a feature branch and submit a PR

## License

[MIT LICENSE](LICENSE)

---

![Star History Chart](https://api.star-history.com/svg?repos=opencut-app/opencut&type=Date)

