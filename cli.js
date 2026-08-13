#!/usr/bin/env node

const { spawn } = require("node:child_process");

const API_BASE = (process.env.SNIP_API || "http://localhost:3000").replace(/\/$/, "");

function usage() {
  return [
    "Usage:",
    "  snip add <url>",
    "  snip ls",
    "  snip open <code>",
    "  snip help",
    "",
    `API base: ${API_BASE}`,
  ].join("\n");
}

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function httpErrorMessage(err) {
  if (err && err.cause && err.cause.code) {
    return `Request failed (${err.cause.code}). Is the backend reachable at ${API_BASE}?`;
  }
  return `Request failed. Is the backend reachable at ${API_BASE}?`;
}

async function addLink(url) {
  if (!url || !isHttpUrl(url)) {
    fail("add requires a valid http(s) URL.");
  }

  try {
    const response = await fetch(`${API_BASE}/api/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      let message = `Backend error (${response.status}).`;
      try {
        const body = await response.json();
        if (body && typeof body.error === "string") {
          message = body.error;
        }
      } catch {
        // Keep generic message when response is not JSON.
      }
      fail(message);
    }

    const body = await response.json();
    if (!body || typeof body.shortUrl !== "string") {
      fail("Unexpected response from backend.");
    }

    console.log(body.shortUrl);
  } catch (err) {
    fail(httpErrorMessage(err));
  }
}

function printLinksTable(links) {
  if (!Array.isArray(links) || links.length === 0) {
    console.log("No links yet.");
    return;
  }

  const codeHeader = "CODE";
  const hitsHeader = "HITS";
  const urlHeader = "URL";

  const codeWidth = Math.max(codeHeader.length, ...links.map((item) => String(item.code || "").length));
  const hitsWidth = Math.max(hitsHeader.length, ...links.map((item) => String(item.hits ?? "").length));

  const header = `${codeHeader.padEnd(codeWidth)}  ${hitsHeader.padStart(hitsWidth)}  ${urlHeader}`;
  console.log(header);
  console.log(`${"-".repeat(codeWidth)}  ${"-".repeat(hitsWidth)}  ${"-".repeat(urlHeader.length)}`);

  for (const item of links) {
    const code = String(item.code || "");
    const hits = String(item.hits ?? "");
    const url = String(item.url || "");
    console.log(`${code.padEnd(codeWidth)}  ${hits.padStart(hitsWidth)}  ${url}`);
  }
}

async function listLinks() {
  try {
    const response = await fetch(`${API_BASE}/api/links`);

    if (!response.ok) {
      fail(`Backend error (${response.status}).`);
    }

    const body = await response.json();
    printLinksTable(body);
  } catch (err) {
    fail(httpErrorMessage(err));
  }
}

function openInBrowser(targetUrl) {
  const platform = process.platform;
  let command;
  let args;

  if (platform === "win32") {
    command = "cmd";
    args = ["/c", "start", "", targetUrl];
  } else if (platform === "darwin") {
    command = "open";
    args = [targetUrl];
  } else {
    command = "xdg-open";
    args = [targetUrl];
  }

  const child = spawn(command, args, { stdio: "ignore", detached: true });
  child.on("error", () => {
    fail(`Could not open browser for ${targetUrl}`);
  });
  child.unref();
}

async function openCode(code) {
  if (!code || !/^[0-9A-Za-z]{6}$/.test(code)) {
    fail("open requires a 6-character base62 code.");
  }

  try {
    const response = await fetch(`${API_BASE}/${code}`, { redirect: "manual" });

    if (response.status === 404) {
      fail("Unknown short code.");
    }

    if (response.status < 300 || response.status > 399) {
      fail(`Expected redirect, got status ${response.status}.`);
    }

    const location = response.headers.get("location");
    if (!location) {
      fail("Redirect response was missing Location header.");
    }

    openInBrowser(location);
    console.log(location);
  } catch (err) {
    fail(httpErrorMessage(err));
  }
}

async function main() {
  const [, , command, arg] = process.argv;

  if (!command || command === "help" || command === "--help" || command === "-h") {
    console.log(usage());
    return;
  }

  if (command === "add") {
    await addLink(arg);
    return;
  }

  if (command === "ls") {
    await listLinks();
    return;
  }

  if (command === "open") {
    await openCode(arg);
    return;
  }

  fail(`Unknown command: ${command}\n\n${usage()}`);
}

main();
