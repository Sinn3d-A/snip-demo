# Snip CLI

Zero-dependency Node CLI for the Snip URL shortener backend.

## Commands

- `snip add <url>`: create a short link and print `shortUrl`
- `snip ls`: list links as a code/hits/url table
- `snip open <code>`: resolve a short code and open the target URL in your OS browser
- `snip help`: print usage

## Environment

- `SNIP_API` sets the backend base URL (default: `http://localhost:3000`)

## Run

- `node cli.js help`
- `node cli.js ls`
