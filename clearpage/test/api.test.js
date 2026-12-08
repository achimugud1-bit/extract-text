const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createServer } = require('../server');

const key = 'fixture-invalid-key';
const image = 'data:image/png;base64,' + fs.readFileSync('public/demo/workshop.png').toString('base64');
const expected = fs.readFileSync('public/demo/expected.txt', 'utf8').trim();

async function withServer(provider, run, options) {
  const server = createServer({ fetchProvider: provider, ...options });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    await run((path, data, headers = {'Content-Type': 'application/json'}) => fetch(base + path, {
      method: 'POST', headers, body: typeof data === 'string' ? data : JSON.stringify(data),
    }));
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

const ocr = { key, image };
test('OCR forwards the synthetic fixture and returns the scripted transcript', async () => {
  await withServer(async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer ' + key);
    assert.equal(options.redirect, 'error');
    assert.equal(JSON.parse(options.body).messages[0].content[1].image_url.url, image);
    return Response.json({ choices: [{ message: { content: expected }, finish_reason: 'stop' }] });
  }, async post => {
    const result = await post('/api/ocr', ocr);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { text: expected, finish_reason: 'stop' });
  });
});

test('assistant forwards bounded text to its own fixed provider', async () => {
  await withServer(async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    assert.match(JSON.parse(options.body).messages[1].content, /Room B-12/);
    return Response.json({ choices: [{ message: { content: 'Room B-12' } }] });
  }, async post => {
    const result = await post('/api/assist', { key, context: expected, question: 'Which room?' });
    assert.equal(result.status, 200);
    assert.equal((await result.json()).text, 'Room B-12');
  });
});

test('malformed or oversized bodies, bad image and missing key fail before dispatch', async () => {
  await withServer(async () => assert.fail('Provider called with invalid input'), async post => {
    for (const input of ['{', 'null', '[]', {}, { key, image: 'data:image/png;base64,AAAA' }]) {
      assert.equal((await post('/api/ocr', input)).status, 400);
    }
    assert.equal((await post('/api/ocr', ocr, {'Content-Type': 'text/plain'})).status, 415);
    assert.equal((await post('/api/ocr', {key, image: 'x'.repeat(21 * 1024 * 1024)})).status, 413);
  });
});

test('provider errors are classified without echoing provider content or key', async () => {
  for (const [status, response] of [
    [429, () => new Response(key, {status: 429, headers: {'Retry-After': '12'}})],
    [422, () => new Response(key, {status: 401})],
    [502, () => new Response(key, {status: 503})],
    [502, () => new Response('not json')],
    [502, () => Response.json({choices: []})],
  ]) {
    await withServer(response, async post => {
      const result = await post('/api/ocr', ocr);
      assert.equal(result.status, status);
      if (status === 429) assert.equal(result.headers.get('retry-after'), '12');
      assert.ok(!(await result.text()).includes(key));
    });
  }
});

test('timeout becomes a recoverable gateway error', async () => {
  const provider = async (_url, {signal}) => new Promise((resolve, reject) =>
    signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  await withServer(provider, async post => {
    assert.equal((await post('/api/ocr', ocr)).status, 504);
  }, {providerTimeout: 10});
});

test('concurrency limit rejects excess work and releases its slot', async () => {
  let resumed;
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  const pending = new Promise(resolve => { resumed = resolve; });
  const provider = async () => {
    entered();
    await pending;
    return Response.json({choices: [{message: {content: expected}}]});
  };
  await withServer(provider, async post => {
    const request = post('/api/ocr', ocr);
    await started;
    try {
      assert.equal((await post('/api/ocr', ocr)).status, 429);
    } finally {
      resumed();
    }
    assert.equal((await request).status, 200);
    assert.equal((await post('/api/ocr', ocr)).status, 200);
  }, {maxActive: 1});
});
