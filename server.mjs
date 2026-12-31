import http from 'node:http';
import next from 'next';
import { WebSocketServer } from 'ws';
import { MAX_BINARY_FRAME_BYTES, RoomManager } from './server/room-manager.mjs';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || '0.0.0.0';
const port = Number.parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

const roomManager = new RoomManager();
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: MAX_BINARY_FRAME_BYTES,
});

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });
  roomManager.handleConnection(ws);
});

// Keepalive ping for reverse proxies (Nginx/Caddy) and stale socket cleanup
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      ws.terminate();
    }
  }
}, 25_000);

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/text-transfter' || url.pathname === '/text-transfter/') {
    res.writeHead(308, { Location: `/temp-file-transfer/${url.search}` });
    res.end();
    return;
  }

  if (url.pathname === '/api/health') {
    const stats = roomManager.getStats();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, ...stats }));
    return;
  }

  handle(req, res);
});

// Only intercept /api/ws upgrades so Next.js dev HMR sockets keep working
const nextUpgradeHandler = app.getUpgradeHandler();
server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/ws') {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  } else {
    nextUpgradeHandler(req, socket, head);
  }
});

server.on('close', () => {
  clearInterval(heartbeat);
});

server.listen(port, hostname, () => {
  const displayHost = hostname === '0.0.0.0' ? 'localhost' : hostname;
  console.log(`> Tools ready on http://${displayHost}:${port} (${dev ? 'dev' : 'prod'})`);
});
