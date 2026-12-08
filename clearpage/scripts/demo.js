const { readFileSync } = require('node:fs');
const { createServer } = require('../server');

const expected = readFileSync('public/demo/expected.txt', 'utf8').trim();
const image = 'data:image/png;base64,' + readFileSync('public/demo/workshop.png').toString('base64');
const fetchProvider = async (url, options) => {
  const payload = JSON.parse(options.body);
  if (url.startsWith('https://api.groq.com/') && payload.messages[0].content[1].image_url.url !== image) {
    return new Response(null, { status: 400 });
  }
  const content = url.startsWith('https://api.groq.com/') ? expected : 'Scripted answer: the workshop is in Room B-12.';
  return Response.json({ choices: [{ message: { content }, finish_reason: 'stop' }] });
};

createServer({ fetchProvider }).listen(Number(process.env.PORT || 5333), '127.0.0.1', () => {
  console.log('Local scripted demo. Download /demo/workshop.png and use the placeholder key demo-only.');
});
