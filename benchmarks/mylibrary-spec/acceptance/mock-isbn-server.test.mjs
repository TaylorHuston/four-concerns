import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  createMockIsbnServer,
  MOCK_BOOKS,
  RESERVED_ISBNS,
} from "./mock-isbn-server.mjs";

describe("mock-isbn-server", () => {
  let server;
  let baseUrl;

  before(async () => {
    server = createMockIsbnServer({ timeoutMs: 80 });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(async () => {
    const res = await fetch(`${baseUrl}/_reset`, { method: "POST" });
    assert.equal(res.status, 200);
  });

  it("responds 200 on /health without recording an ISBN request", async () => {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });

    const log = await (await fetch(`${baseUrl}/_requests`)).json();
    assert.equal(log.count, 0);
  });

  it("returns 200 book metadata for known unseeded ISBNs and records the request", async () => {
    const isbn = "9781635575637";
    const res = await fetch(`${baseUrl}/isbn/${isbn}.json`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), MOCK_BOOKS[isbn]);

    const log = await (await fetch(`${baseUrl}/_requests`)).json();
    assert.equal(log.count, 1);
    assert.equal(log.requests[0].isbn13, isbn);
    assert.equal(log.requests[0].status, 200);
  });

  it("returns 404 for the reserved not-found ISBN and unknown ISBNs", async () => {
    const res = await fetch(`${baseUrl}/isbn/${RESERVED_ISBNS.NOT_FOUND}.json`);
    assert.equal(res.status, 404);

    const unknown = await fetch(`${baseUrl}/isbn/9780000000002.json`);
    assert.equal(unknown.status, 404);

    const log = await (await fetch(`${baseUrl}/_requests`)).json();
    assert.equal(log.count, 2);
  });

  it("returns 503 for the reserved server-error ISBN", async () => {
    const res = await fetch(`${baseUrl}/isbn/${RESERVED_ISBNS.SERVER_ERROR}.json`);
    assert.equal(res.status, 503);
  });

  it("delays and returns 504 for the reserved timeout ISBN", async () => {
    const start = Date.now();
    const res = await fetch(`${baseUrl}/isbn/${RESERVED_ISBNS.TIMEOUT}.json`);
    const elapsed = Date.now() - start;
    assert.equal(res.status, 504);
    assert.ok(elapsed >= 70, `expected delay >= 70ms, got ${elapsed}ms`);
  });

  it("clears request history on POST /_reset", async () => {
    await fetch(`${baseUrl}/isbn/9780441478125.json`);
    let log = await (await fetch(`${baseUrl}/_requests`)).json();
    assert.equal(log.count, 1);

    await fetch(`${baseUrl}/_reset`, { method: "POST" });
    log = await (await fetch(`${baseUrl}/_requests`)).json();
    assert.equal(log.count, 0);
  });
});
