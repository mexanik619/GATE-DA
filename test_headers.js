import http from "http";
import fetch from "node-fetch";

const server = http.createServer((req, res) => {
  console.log("=== RECEIVED HEADERS ===");
  console.log(req.headers);
  console.log("========================");
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
});

server.listen(3001, async () => {
  try {
    console.log("Local server listening on 3001. Making request...");
    const res = await fetch("http://localhost:3001/test");
    await res.json();
  } catch (err) {
    console.error("Fetch failed:", err.message);
  } finally {
    server.close();
  }
});
