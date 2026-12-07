const assert = require("node:assert/strict");
const { once } = require("node:events");
const { after, before, test } = require("node:test");
const server = require("../server");

let baseUrl;
before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

test("serves the app and manifest", async () => {
  const home = await fetch(baseUrl);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Clearpage/i);
  const manifest = await fetch(baseUrl + "/manifest.webmanifest");
  assert.equal(manifest.status, 200);
});

test("returns 400 for malformed requests on both API routes", async () => {
  for (const route of ["/api/ocr", "/api/assist"]) {
    for (const body of ["{", "null", "[]"]) {
      const response = await fetch(baseUrl + route, { method: "POST", body });
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "Expected a JSON object.");
    }
  }
});

test("requires an API key before calling a provider", async () => {
  const response = await fetch(baseUrl + "/api/ocr", {
    method: "POST",
    body: JSON.stringify({}),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /API key/);
});
