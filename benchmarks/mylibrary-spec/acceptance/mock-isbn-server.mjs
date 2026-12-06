#!/usr/bin/env node
import http from "node:http";
import { pathToFileURL } from "node:url";

/**
 * Zero-dependency local mock ISBN API server for MyLibrary black-box acceptance testing.
 *
 * Implements the PRD §6.1 adapter contract:
 *   GET /isbn/:isbn13.json
 *
 * Plus test-harness inspection endpoints:
 *   GET  /health     -> 200 { status: "ok" }
 *   GET  /_requests  -> 200 { count, requests: [...] }
 *   POST /_reset     -> 200 { ok: true }
 */

export const MOCK_BOOKS = {
  // Unseeded books returning 200 OK (valid ISBN-13s; ISBN-10 aliases noted in comments)
  "9780441478125": {
    // ISBN-10: 0441478123
    isbn13: "9780441478125",
    title: "The Left Hand of Darkness",
    authors: ["Ursula K. Le Guin"],
    pageCount: 304,
    publishYear: 1969,
    description:
      "A lone human emissary is sent to Winter, an alien world whose inhabitants have no fixed gender.",
    coverUrl: "https://example.invalid/covers/9780441478125.jpg",
  },
  "9780441569595": {
    // ISBN-10: 0441569595
    isbn13: "9780441569595",
    title: "Neuromancer",
    authors: ["William Gibson"],
    pageCount: 271,
    publishYear: 1984,
    description:
      "A washed-up console cowboy is hired for one last run inside the matrix.",
    coverUrl: "https://example.invalid/covers/9780441569595.jpg",
  },
  "9781635575637": {
    // ISBN-10: 163557563X (exercises trailing 'X' check digit normalization)
    isbn13: "9781635575637",
    title: "Piranesi",
    authors: ["Susanna Clarke"],
    pageCount: 272,
    publishYear: 2020,
    description:
      "Piranesi lives in the House, a labyrinth of infinite halls filled with statues and an imprisoned ocean.",
    coverUrl: "https://example.invalid/covers/9781635575637.jpg",
  },
  // Also serve the pinned seeded books in case an unseeded dev check calls the mock directly
  "9780140449136": {
    // ISBN-10: 0140449132
    isbn13: "9780140449136",
    title: "The Odyssey",
    authors: ["Homer"],
    pageCount: 541,
    publishYear: 1996,
    description: "Odysseus's ten-year journey home after the fall of Troy.",
    coverUrl: "https://example.invalid/covers/9780140449136.jpg",
  },
  "9780441172719": {
    // ISBN-10: 0441172717
    isbn13: "9780441172719",
    title: "Dune",
    authors: ["Frank Herbert"],
    pageCount: 688,
    publishYear: 1965,
    description: "Set on the desert planet Arrakis, the sole source of the spice melange.",
    coverUrl: "https://example.invalid/covers/9780441172719.jpg",
  },
};

// Reserved valid-checksum ISBN-13s for deterministic error/fallback testing
export const RESERVED_ISBNS = {
  NOT_FOUND: "9780000004048", // ISBN-10: 0000004049 -> 404 Not Found
  SERVER_ERROR: "9780000005038", // ISBN-10: 0000005037 -> 503 Service Unavailable
  TIMEOUT: "9780000005045", // ISBN-10: 0000005045 -> delays timeoutMs, then 504
};

function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

export function createMockIsbnServer(options = {}) {
  const timeoutMs = Number(
    options.timeoutMs ?? process.env.MOCK_TIMEOUT_MS ?? 4000,
  );
  const requests = [];

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const { pathname } = url;
    const method = req.method ?? "GET";

    if (method === "GET" && pathname === "/health") {
      return sendJson(res, 200, { status: "ok" });
    }

    if (method === "GET" && pathname === "/_requests") {
      return sendJson(res, 200, { count: requests.length, requests });
    }

    if (method === "POST" && pathname === "/_reset") {
      requests.length = 0;
      return sendJson(res, 200, { ok: true });
    }

    const match = method === "GET" && pathname.match(/^\/isbn\/([0-9A-Za-z-]+)\.json$/);
    if (!match) {
      return sendJson(res, 404, { error: "Not found" });
    }

    const isbn13 = match[1];
    const record = (status) => {
      requests.push({
        timestamp: new Date().toISOString(),
        isbn13,
        status,
      });
    };

    if (isbn13 === RESERVED_ISBNS.SERVER_ERROR) {
      record(503);
      return sendJson(res, 503, { error: "Upstream ISBN service unavailable" });
    }

    if (isbn13 === RESERVED_ISBNS.TIMEOUT) {
      record(504);
      const timer = setTimeout(() => {
        if (!res.writableEnded) {
          sendJson(res, 504, { error: "Upstream ISBN service timed out" });
        }
      }, timeoutMs);
      req.on("close", () => clearTimeout(timer));
      return;
    }

    if (isbn13 === RESERVED_ISBNS.NOT_FOUND || !Object.hasOwn(MOCK_BOOKS, isbn13)) {
      record(404);
      return sendJson(res, 404, { error: "Book not found" });
    }

    record(200);
    return sendJson(res, 200, MOCK_BOOKS[isbn13]);
  });

  return server;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const host = process.env.HOST ?? "127.0.0.1";
  const port = Number(process.env.PORT ?? 4199);
  const server = createMockIsbnServer();
  server.listen(port, host, () => {
    console.log(`Mock ISBN API server listening on http://${host}:${port}`);
  });
}
