// PIXEL ARCADE server — بدون أي مكتبات خارجية (Node 18+)
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 3000;
const DATA = process.env.DATA_DIR || __dirname, UF = path.join(DATA, "users.json");
const TOPICS = new Set(["st", "chat", "dr"]);
const GAMES = new Set(["sj", "hr", "m", "o", "cn", "tb", "mt", "qz", "d", "cl", "ord", "ihn", "wd", "tl", "wh", "fk", "cr", "dm", "c4", "mm", "un"]);
const REACT = new Set(["👏", "😂", "🔥", "😮", "❤️", "🤔"]);
const ICON = Buffer.from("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", "base64");
const MANIFEST = JSON.stringify({ name: "PIXEL ARCADE", short_name: "PIXEL ARCADE", start_url: "/", display: "standalone", background_color: "#0f0c1d", theme_color: "#0f0c1d", lang: "ar", dir: "rtl", icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" }] });
let DB = { users: {}, secret: "" };
try { DB = JSON.parse(fs.readFileSync(UF, "utf8")); } catch (e) {}
if (!DB.secret) DB.secret = crypto.randomBytes(32).toString("hex");
const SECRET = process.env.SECRET || DB.secret;
const save = () => { try { fs.writeFileSync(UF, JSON.stringify(DB)); } catch (e) {} };
save();
const b64 = s => Buffer.from(s).toString("base64url");
const sig = b => crypto.createHmac("sha256", SECRET).update(b).digest("base64url");
const mkTok = n => { const b = b64(JSON.stringify({ n, x: Date.now() + 30 * 864e5 })); return b + "." + sig(b); };
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const chk = t => {
  try {
    const [b, s] = String(t || "").split(".");
    if (!b || !s || !same(s, sig(b))) return null;
    const d = JSON.parse(Buffer.from(b, "base64url"));
    return d.x > Date.now() ? (DB.users[String(d.n).toLowerCase()] || null) : null;
  } catch (e) { return null; }
};
const hash = (p, salt) => crypto.scryptSync(p, salt, 32).toString("hex");
const UN = /^[A-Za-z0-9_\u0600-\u06FF]{3,14}$/;
const tries = new Map(); setInterval(() => tries.clear(), 600000);
const limited = ip => { const n = (tries.get(ip) || 0) + 1; tries.set(ip, n); return n > 25; };
const json = (res, c, o) => res.writeHead(c, { "Content-Type": "application/json" }).end(JSON.stringify(o));
const body = (req, res, cb) => {
  let b = ""; req.on("data", c => { b += c; if (b.length > 8192) req.destroy(); });
  req.on("end", () => { try { cb(JSON.parse(b || "{}")); } catch (e) { json(res, 400, { err: "طلب غير صالح" }); } });
};
const bearer = req => String(req.headers.authorization || "").replace("Bearer ", "");

const rooms = new Map();
const roomsMeta = null;
const clean = s => String(s || "").slice(0, 60);
const snap = r => [...r].map(([peer, p]) => ({ peer, presence: p.presence }));
const sse = (res, o) => res.write("data: " + JSON.stringify(o) + "\n\n");
const bc = (r, o) => r.forEach(p => sse(p.res, o));

http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",")[0];

  if (req.method === "POST" && (u.pathname === "/api/register" || u.pathname === "/api/login")) {
    if (limited(ip)) return json(res, 429, { err: "محاولات كثيرة، انتظر شوي" });
    return body(req, res, d => {
      const name = String(d.u || ""), pw = String(d.p || ""), key = name.toLowerCase();
      if (u.pathname === "/api/register") {
        if (!UN.test(name)) return json(res, 400, { err: "الاسم من 3 إلى 14 حرف أو رقم بدون مسافات" });
        if (pw.length < 6 || pw.length > 60) return json(res, 400, { err: "كلمة السر 6 أحرف على الأقل" });
        if (DB.users[key]) return json(res, 400, { err: "الاسم مأخوذ، جرب اسم ثاني" });
        if (Object.keys(DB.users).length > 5000) return json(res, 503, { err: "التسجيل مغلق حالياً" });
        const salt = crypto.randomBytes(16).toString("hex");
        DB.users[key] = { name, emoji: String(d.e || "😎").slice(0, 4), salt, hash: hash(pw, salt) };
        save();
        return json(res, 200, { token: mkTok(name), name, emoji: DB.users[key].emoji });
      }
      const a = DB.users[key];
      if (!a || !same(a.hash, hash(pw, a.salt))) return json(res, 400, { err: "اسم المستخدم أو كلمة السر غلط" });
      json(res, 200, { token: mkTok(a.name), name: a.name, emoji: a.emoji });
    });
  }
  if (u.pathname === "/api/time") return json(res, 200, { t: Date.now() });
  if (u.pathname === "/icon.png") return res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" }).end(ICON);
  if (u.pathname === "/manifest.json") return res.writeHead(200, { "Content-Type": "application/manifest+json" }).end(MANIFEST);
  if (u.pathname === "/api/stats") {
    let pl = 0; rooms.forEach(r => { pl += r.size; });
    return json(res, 200, { players: pl, rooms: rooms.size });
  }
  if (u.pathname === "/api/rooms") {
    const L = [];
    rooms.forEach((r, rn) => { const m = r.meta; if (m && m.pub && m.ph === "lobby" && r.size) L.push({ c: rn.slice(2), g: m.g, n: r.size }); });
    return json(res, 200, { rooms: L.slice(0, 12) });
  }
  if (u.pathname === "/api/me") {
    const a = chk(bearer(req));
    return a ? json(res, 200, { name: a.name, emoji: a.emoji, st: a.st || { p: 0, w: 0, pt: 0, g: {} } }) : json(res, 401, { err: "سجّل دخول" });
  }
  if (u.pathname === "/api/top") {
    const L = Object.values(DB.users).filter(x => x.st && x.st.p).map(x => ({ name: x.name, emoji: x.emoji, p: x.st.p, w: x.st.w, pt: x.st.pt }));
    return json(res, 200, { pts: [...L].sort((a, b) => b.pt - a.pt).slice(0, 20), wins: [...L].sort((a, b) => b.w - a.w || b.pt - a.pt).slice(0, 20) });
  }
  if (req.method === "POST" && u.pathname === "/api/stat") {
    const a = chk(bearer(req));
    if (!a) return json(res, 401, { err: "سجّل دخول" });
    return body(req, res, d => {
      if (!GAMES.has(d.g)) return json(res, 400, { err: "x" });
      if (Date.now() - (a.last || 0) < 20000) return json(res, 429, { err: "x" });
      a.last = Date.now();
      const pt = Math.max(0, Math.min(3000, parseInt(d.pts) || 0)), w = d.win ? 1 : 0;
      a.st = a.st || { p: 0, w: 0, pt: 0, g: {} };
      a.st.p++; a.st.w += w; a.st.pt += pt;
      const g = a.st.g[d.g] = a.st.g[d.g] || { p: 0, w: 0 };
      g.p++; g.w += w;
      save();
      json(res, 200, { ok: 1 });
    });
  }

  if (u.pathname === "/events") {
    const acc = chk(u.searchParams.get("t"));
    if (!acc) return res.writeHead(401).end();
    const rn = clean(u.searchParams.get("room")), id = "u_" + acc.name.toLowerCase(), k = clean(u.searchParams.get("k"));
    if (!rn || k.length < 8) return res.writeHead(400).end();
    if (!rooms.has(rn)) rooms.set(rn, new Map());
    const r = rooms.get(rn);
    if (r.size >= 40 && !r.has(id)) return res.writeHead(503).end();
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    const old = r.get(id), label = acc.emoji + " " + acc.name;
    if (old) { try { old.res.end(); } catch (e) {} }
    r.set(id, { presence: old ? old.presence : { name: label }, res, k, label });
    bc(r, { t: "peers", peers: snap(r), joined: [id], left: [] });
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
    return body(req, res, d => {
      const r = rooms.get(clean(d.room)), me = r && r.get(clean(d.peer));
      if (!me || me.k !== clean(d.k)) return res.writeHead(403).end();
      if (u.pathname === "/emit") {
        if (!TOPICS.has(d.topic)) return res.writeHead(400).end();
        let data = d.data;
        if (d.topic === "chat") data = data && REACT.has(data.r) ? { n: me.label, r: data.r } : { n: me.label, t: String((data && data.t) || "").slice(0, 120) };
        if (d.topic === "st" && data && typeof data === "object") r.meta = { g: String(data.g || ""), ph: String(data.ph || ""), pub: !!data.pub };
        bc(r, { t: "msg", topic: d.topic, data, peer: clean(d.peer) });
      } else {
        const pr = me.presence, p = d.patch || {};
        for (const key in p) {
          if (!/^[a-z]{1,10}$/.test(key) || key === "name") continue;
          if (p[key] === null) delete pr[key]; else pr[key] = p[key];
        }
        if (JSON.stringify(pr).length > 3000) { for (const key in pr) if (key !== "name" && key !== "score") delete pr[key]; }
        bc(r, { t: "peers", peers: snap(r), joined: [], left: [] });
      }
      res.writeHead(204).end();
    });
  }
  if (u.pathname !== "/" && u.pathname !== "/index.html") return res.writeHead(404).end("Not found");
  fs.readFile(path.join(__dirname, "index.html"), (e, data) => {
    if (e) return res.writeHead(500).end("missing index.html");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(data);
  });
}).listen(PORT, () => console.log("PIXEL ARCADE شغّال على http://localhost:" + PORT));
