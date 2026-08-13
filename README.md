# Snip Superproject

Snip is a tiny URL shortener organized as one backend with two clients:

- Backend API (`backend`): Bun server storing links in memory
- Web client (`frontend`): Angular app
- Terminal client (`cli`): Node CLI

This `main` branch is a superproject that mounts each layer as a Git submodule.

## API Contract

All clients use the same backend contract:

| Method | Path | Request | Response |
| --- | --- | --- | --- |
| POST | `/api/links` | `{ "url": "https://..." }` | `201 { code, url, shortUrl, hits, createdAt }` or `400 { error }` |
| GET | `/api/links` | - | `200` array of links |
| GET | `/:code` | - | `302` redirect to original URL and increment hits, or `404` |

## Branch-Per-Layer Layout

Each layer has its own branch history and is mounted here:

```text
snip-demo/
├── backend/   (tracks branch: backend)
├── frontend/  (tracks branch: frontend)
├── cli/       (tracks branch: cli)
├── bundle/    (tracks branch: bundle, generated release output)
└── .gitmodules
```

## Clone

Use recursive clone so submodule folders are populated:

```bash
git clone --recurse-submodules https://github.com/Sinn3d-A/snip-demo.git
cd snip-demo
```

If you already cloned without recursion:

```bash
git submodule update --init --recursive
```

## Run All Three Pieces

From the `main` checkout, open three terminals:

```bash
cd backend
bun start
```

```bash
cd frontend
npm install
npx ng serve
```

```bash
cd cli
node cli.js ls
```

## Build Generated Bundle Branch

The `bundle` submodule is generated output (not hand-edited source). Build it from
the `main` superproject with:

```bash
node scripts/build-bundle.mjs
```

Run with push to publish both the `bundle` branch commit and the `main` pointer bump:

```bash
node scripts/build-bundle.mjs --push
```

## Update Workflow (Submodule Pointer Bump)

1. Make and push changes inside a submodule folder.
2. In the superproject (`main`), move the submodule pointer:

```bash
git submodule update --remote <path>
git add <path>
git commit -m "Bump <path> submodule"
git push
```

Example:

```bash
git submodule update --remote backend
git add backend
git commit -m "Bump backend submodule"
git push
```
