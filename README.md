# Snip Backend

Tiny Bun backend for a URL shortener.

## API

- `POST /api/links` with `{ "url": "https://example.com" }` creates a short link.
- `GET /api/links` returns all links.
- `GET /:code` redirects to the original URL and increments hit count.

## Run

```bash
bun start
```

## Environment

- `PORT` defaults to `3000`.
- `BASE_URL` controls the origin in generated `shortUrl` values.
- `RAILWAY_PUBLIC_DOMAIN` is used as `https://$RAILWAY_PUBLIC_DOMAIN` if `BASE_URL` is unset.
- `PUBLIC_DIR` optionally serves static files (with `/` mapped to `index.html`).
