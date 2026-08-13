import { join, normalize, resolve, sep } from "node:path";

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = process.env.PUBLIC_DIR;

function detectBaseUrl() {
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }

  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  }

  return `http://localhost:${PORT}`;
}

const BASE_URL = detectBaseUrl().replace(/\/$/, "");
const linksByCode = new Map();
const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function textResponse(text, status = 200, extraHeaders = {}) {
  return new Response(text, {
    status,
    headers: {
      ...corsHeaders(),
      "Content-Type": "text/plain; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function makeCode() {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    const randomByte = crypto.getRandomValues(new Uint8Array(1))[0];
    code += BASE62[randomByte % BASE62.length];
  }
  return code;
}

function createUniqueCode() {
  let code = makeCode();
  while (linksByCode.has(code)) {
    code = makeCode();
  }
  return code;
}

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function safePublicPath(requestPath) {
  if (!PUBLIC_DIR) {
    return null;
  }

  const root = resolve(PUBLIC_DIR);
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(requestPath);
  } catch {
    return null;
  }

  const relative = cleanPath === "/" ? "index.html" : cleanPath.replace(/^\/+/, "");
  const candidate = normalize(join(root, relative));

  if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) {
    return null;
  }

  return candidate;
}

async function tryServeStatic(urlPathname) {
  if (!PUBLIC_DIR) {
    return null;
  }

  const filePath = safePublicPath(urlPathname);
  if (!filePath) {
    return textResponse("Not found", 404);
  }

  const file = Bun.file(filePath);
  if (await file.exists()) {
    return new Response(file, {
      status: 200,
      headers: {
        ...corsHeaders(),
      },
    });
  }

  return null;
}

const server = Bun.serve({
  port: PORT,
  async fetch(request) {
    const { pathname } = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...corsHeaders(),
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    if (request.method === "POST" && pathname === "/api/links") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON body" }, 400);
      }

      if (!body || typeof body.url !== "string" || !isHttpUrl(body.url)) {
        return jsonResponse({ error: "url must be a valid http(s) URL" }, 400);
      }

      const code = createUniqueCode();
      const link = {
        code,
        url: body.url,
        shortUrl: `${BASE_URL}/${code}`,
        hits: 0,
        createdAt: new Date().toISOString(),
      };

      linksByCode.set(code, link);
      return jsonResponse(link, 201);
    }

    if (request.method === "GET" && pathname === "/api/links") {
      return jsonResponse([...linksByCode.values()]);
    }

    if (request.method === "GET" && PUBLIC_DIR) {
      const staticResponse = await tryServeStatic(pathname);
      if (staticResponse) {
        return staticResponse;
      }
    }

    if (request.method === "GET" && /^\/[0-9A-Za-z]{6}$/.test(pathname)) {
      const code = pathname.slice(1);
      const link = linksByCode.get(code);

      if (!link) {
        return textResponse("Not found", 404);
      }

      link.hits += 1;
      return new Response(null, {
        status: 302,
        headers: {
          ...corsHeaders(),
          Location: link.url,
        },
      });
    }

    return textResponse("Not found", 404);
  },
});

console.log(`Snip backend running on http://localhost:${server.port}`);
