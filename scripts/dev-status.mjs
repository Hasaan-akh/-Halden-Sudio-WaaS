import http from 'node:http';

const port = Number(process.env.PORT || 3000);
const host = '0.0.0.0';

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Halden Studio — Monorepo Workspace Status</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: #0a0a0a;
        color: #f5f5f5;
        font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      }
      main {
        max-width: 620px;
        width: 100%;
        border: 1px solid #262626;
        background: #141414;
        padding: 32px;
      }
      .eyebrow {
        margin: 0 0 8px;
        font-size: 12px;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #a3a3a3;
      }
      h1 {
        margin: 0 0 12px;
        font-size: 28px;
        font-weight: 600;
      }
      p {
        margin: 0 0 16px;
        color: #d4d4d4;
        line-height: 1.6;
      }
      ul {
        margin: 0;
        padding-left: 20px;
        color: #d4d4d4;
        line-height: 1.8;
      }
      code {
        color: #ffffff;
        background: #262626;
        padding: 2px 6px;
        font-size: 13px;
      }
      .note {
        margin-top: 20px;
        padding-top: 16px;
        border-top: 1px solid #262626;
        font-size: 14px;
        color: #a3a3a3;
      }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">halden-studio · pnpm monorepo</p>
      <h1>Halden Studio</h1>
      <p>
        Placeholder workspace preview server running on port ${port}. The Next.js
        website engine (<code>apps/site-engine</code>) has not been built yet.
      </p>
      <ul>
        <li><strong>Block 1:</strong> Project Documentation &amp; Governance — Complete</li>
        <li><strong>Block 2:</strong> Monorepo Initialization — Complete</li>
        <li><strong>Next Block:</strong> Shared Types &amp; Zod Configuration Schema Engine</li>
      </ul>
      <p class="note">
        Temporary AI Studio port-${port} server (<code>scripts/dev-status.mjs</code>) using
        built-in Node.js <code>node:http</code> with zero extra dependencies.
      </p>
    </main>
  </body>
</html>
`;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, status: 'monorepo-initialized' }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(html);
});

server.listen(port, host, () => {
  console.log(`Halden Studio workspace status server listening on http://${host}:${port}`);
});
