// A stand-in for Claude, for tests on your own computer only.
import http from 'node:http';
let n = 0, failNext = 0; const seen = [];
export const mock = { seen, failDrafts: (k) => { failNext = k; } };
export function startMock(port) {
  const server = http.createServer(async (req, res) => {
    let raw = ''; for await (const c of req) raw += c;
    const send = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    const body = raw ? JSON.parse(raw) : {};
    if (!req.url.startsWith('/v1/messages')) return send(404, {});
    seen.push(body);
    const text = body.messages[0].content, props = body.output_config.format.schema.properties;
    let out, stop = 'end_turn';
    {
      if (failNext > 0) { failNext--; stop = 'refusal'; }
      const per = +/Each day has (\d+) lines/.exec(body.system)[1];
      const sp = body.system.includes('Write {name} instead');
      const line = (i) => `I meet this moment${sp && i % 3 === 0 ? ' with {name}' : ''} calmly, in my own way, ${++n}.`;
      out = { days: [...text.matchAll(/^Day (\d+):/gm)].map((m) => ({ day: +m[1], ...Object.fromEntries(['morning', 'afternoon', 'night'].map((t) => [t, Array.from({ length: per }, (_, k) => line(k))])) })) };
    }
    send(200, { id: 'msg_mock', type: 'message', role: 'assistant', model: body.model, stop_reason: stop, stop_sequence: null, content: stop === 'refusal' ? [] : [{ type: 'text', text: JSON.stringify(out) }], usage: { input_tokens: 1, output_tokens: 1 } });
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}
