// PIXEL ARCADE server — بدون أي مكتبات خارجية (Node 18+)
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 3000;
const DATA = process.env.DATA_DIR || __dirname, UF = path.join(DATA, "users.json");
const TOPICS = new Set(["st", "chat", "dr"]);
const GAMES = new Set(["sj", "hr", "m", "o", "cn", "tb", "mt", "qz", "d", "cl", "ord"]);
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
        if (d.topic === "chat") data = { n: me.label, t: String((data && data.t) || "").slice(0, 120) };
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
