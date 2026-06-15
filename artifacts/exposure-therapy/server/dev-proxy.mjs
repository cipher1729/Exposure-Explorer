import http from "node:http";
import net from "node:net";

const EXPO_PORT = parseInt(process.env.EXPO_INTERNAL_PORT, 10);
const API_PORT = 8080;
const PORT = parseInt(process.env.PORT || "3000", 10);

if (!EXPO_PORT || isNaN(EXPO_PORT)) {
  console.error("[proxy] EXPO_INTERNAL_PORT is not set");
  process.exit(1);
}

function proxyHttp(req, res, targetPort) {
  const headers = { ...req.headers, host: `localhost:${targetPort}` };
  if (targetPort === EXPO_PORT) {
    delete headers["origin"];
    delete headers["referer"];
  }
  const options = {
    hostname: "127.0.0.1",
    port: targetPort,
    path: req.url,
    method: req.method,
    headers,
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on("error", (err) => {
    if (!res.headersSent) {
      res.writeHead(502);
      res.end("Bad Gateway: " + err.message);
    }
  });

  req.pipe(proxyReq, { end: true });
}

const server = http.createServer((req, res) => {
  const path = req.url || "/";
  const isApi = path.startsWith("/api/") || path === "/api";
  proxyHttp(req, res, isApi ? API_PORT : EXPO_PORT);
});

server.on("upgrade", (req, socket, head) => {
  socket.on("error", (err) => console.error("[proxy] socket error:", err.message));

  const conn = net.connect(EXPO_PORT, "127.0.0.1", () => {
    const headers = Object.entries(req.headers)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\r\n");
    conn.write(`${req.method} ${req.url} HTTP/1.1\r\n${headers}\r\n\r\n`);
    if (head?.length) conn.write(head);
    socket.pipe(conn);
    conn.pipe(socket);
  });

  conn.on("error", (err) => {
    console.error("[proxy] ws conn error:", err.message);
    socket.destroy();
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[proxy] :${PORT} → expo:${EXPO_PORT}, api:${API_PORT}`);
});
