// PIXEL ARCADE server — بدون أي مكتبات خارجية (Node 18+)
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = process.env.PORT || 3000, PUB = path.join(__dirname, "public");
const TOPICS = new Set(["st", "chat", "dr"]);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
const rooms = new Map();
const clean = s => String(s || "").slice(0, 60);
const snap = r => [...r].map(([peer, p]) => ({ peer, presence: p.presence }));
const sse = (res, o) => res.write("data: " + JSON.stringify(o) + "\n\n");
const bc = (r, o) => r.forEach(p => sse(p.res, o));

http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/events") {
    const rn = clean(u.searchParams.get("room")), id = clean(u.searchParams.get("peer")), k = clean(u.searchParams.get("k"));
    if (!rn || !id || k.length < 8) return res.writeHead(400).end();
    if (!rooms.has(rn)) rooms.set(rn, new Map());
    const r = rooms.get(rn);
    if (r.size >= 40 && !r.has(id)) return res.writeHead(503).end();
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    const old = r.get(id);
    r.set(id, { presence: old ? old.presence : {}, res, k });
    bc(r, { t: "peers", peers: snap(r), joined: old ? [] : [id], left: [] });
    const ka = setInterval(() => res.write(": k\n\n"), 20000);
    req.on("close", () => {
      clearInterval(ka);
      const cur = r.get(id);
      if (cur && cur.res === res) r.delete(id); else return;
      if (!r.size) rooms.delete(rn); else bc(r, { t: "peers", peers: snap(r), joined: [], left: [id] });
    });
    return;
  }
  if (req.method === "POST" && (u.pathname === "/emit" || u.pathname === "/presence")) {
    let b = "";
    req.on("data", c => { b += c; if (b.length > 8192) req.destroy(); });
    req.on("end", () => {
      try {
        const d = JSON.parse(b), r = rooms.get(clean(d.room)), me = r && r.get(clean(d.peer));
        if (!me || me.k !== clean(d.k)) return res.writeHead(403).end();
        if (u.pathname === "/emit") {
          if (!TOPICS.has(d.topic)) return res.writeHead(400).end();
          bc(r, { t: "msg", topic: d.topic, data: d.data, peer: clean(d.peer) });
        } else {
          const pr = me.presence, p = d.patch || {};
          for (const key in p) {
            if (!/^[a-z]{1,10}$/.test(key)) continue;
            if (p[key] === null) delete pr[key]; else pr[key] = p[key];
          }
          if (JSON.stringify(pr).length > 3000) { for (const key in pr) if (key !== "name" && key !== "score") delete pr[key]; }
          bc(r, { t: "peers", peers: snap(r), joined: [], left: [] });
        }
        res.writeHead(204).end();
      } catch (e) { res.writeHead(400).end(); }
    });
    return;
  }
  if (u.pathname !== "/" && u.pathname !== "/index.html") return res.writeHead(404).end("Not found");
  fs.readFile(path.join(__dirname, "index.html"), (e, data) => {
    if (e) return res.writeHead(500).end("missing index.html");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(data);
  });
}).listen(PORT, () => console.log("PIXEL ARCADE شغّال على http://localhost:" + PORT));
