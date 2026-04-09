# Post Review App

Internal SvelteKit application for reviewing social media drafts with GPT-5.4.

## What it does

- Creates project workspaces with short brand guidance.
- Stores brand reference images in R2.
- Reviews caption-only or caption-plus-image drafts.
- Saves every review result per project in D1.
- Uses Cloudflare Access for app-level auth, not an in-app account system.

## Stack

- SvelteKit 2 + Svelte 5
- `@sveltejs/adapter-cloudflare`
- Cloudflare Workers + D1 + R2
- OpenAI Responses API with structured outputs
- Vitest + Playwright

## Runtime model

The deployed app expects Cloudflare bindings.

For local development and Playwright runs, the app automatically falls back to an in-memory runtime when Cloudflare bindings are not present. That keeps the browser flows testable without a local D1 or R2 instance.

## Requirements

- Node `24.13.x`
- `nvm` available locally
- Cloudflare account with:
  - one D1 database
  - one R2 bucket
  - one Cloudflare Access application protecting the deployed hostname
- OpenAI API key with access to `gpt-5.4`

## Install

Use the pinned Node version first:

```sh
nvm use
```

Install dependencies with:

```sh
npm install --ignore-scripts
```

`--ignore-scripts` is intentional here. One indirect package in the current toolchain attempts to build `sharp` during install on this machine, even though the app itself does not need that package to build, run checks, or run tests.

Create local env vars if you want real model calls during development:

```sh
cp .env.example .env
```

If you are running through Wrangler or Cloudflare local preview, use:

```sh
cp .dev.vars.example .dev.vars
```

## Local development

Start the app:

```sh
npm run dev
```

In local mode:

- data is stored in memory
- asset uploads are stored in memory
- reviews use a deterministic local mock when `OPENAI_API_KEY` is missing

If you want real model calls locally, set the values in `.env`, `.dev.vars`, or export them directly:

```sh
export OPENAI_API_KEY=...
export OPENAI_MODEL=gpt-5.4
```

For Wrangler-based local development, prefer `.dev.vars`. Local Node development also falls back to `.dev.vars` when the process env is empty, so the same key works across both local entrypoints.

## Tests

Typecheck:

```sh
npm run check
```

Unit + browser tests:

```sh
npm test
```

Install Playwright browsers if needed:

```sh
npm run test:e2e:install
```

## Cloudflare setup

The Worker config lives in [`wrangler.toml`](./wrangler.toml).

Create and bind the production resources:

```sh
npx wrangler d1 create post-review-app
npx wrangler r2 bucket create post-review-app-assets
```

Update `wrangler.toml` with the real D1 `database_id` and bucket names, then apply migrations:

```sh
npx wrangler d1 migrations apply post-review-app
```

Set the OpenAI key as a secret:

```sh
npx wrangler secret put OPENAI_API_KEY
```

`OPENAI_MODEL` defaults to `gpt-5.4`, so it only needs changing if you want another model.

## Deploy

Build locally:

```sh
npm run build
```

Preview the built Worker locally through Wrangler if desired:

```sh
npm run preview:worker
```

For Wrangler local preview with real model calls, create `.dev.vars` first:

```sh
cp .dev.vars.example .dev.vars
```

Deploy:

```sh
npm run deploy
```

## Cloudflare Access

This app assumes Cloudflare Access is configured outside the repo and protects the whole application hostname.

The app only reads the authenticated email header for audit metadata:

- `cf-access-authenticated-user-email`

No in-app user/session tables are used.
