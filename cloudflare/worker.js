// Cloudflare Worker cho link ngắn của LV TEAM (dán vào trình sửa code của Worker "album").
// - /<ten-album>  -> trang album, tiêu đề "ALBUM | Tên" + ảnh bìa khi gửi qua Zalo/Messenger
// - POST /api/album -> lưu album, trả về link ngắn
// - Các đường dẫn khác (/tao/, /assets/...) lấy nguyên từ GitHub Pages
// - GET /api/album?f=<folderId> -> thông tin album đã lưu của thư mục đó (để trang tạo link mở lại mốc Lễ/Tiệc)
// Cần binding KV tên ALBUMS. Bản ghi: "a:<slug>" -> {f,t,d,c,cs,sp,at}; "f:<folderId>" -> slug.
const ORIGIN = "https://long151098vn1-ship-it.github.io/lvteam-gallery";
const RESERVED = new Set(["tao", "g", "assets", "api", "index", "cloudflare", "functions"]);

const slugify = t => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "album";
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}});
const ID = /^[\w-]{10,80}$/;

async function createAlbum(request, env) {
  let b;
  try { b = await request.json(); } catch (e) { return json({error: "bad json"}, 400); }
  const f = String(b.f || "");
  if (!ID.test(f)) return json({error: "bad folder"}, 400);
  const rec = {f, t: String(b.t || "").slice(0, 80), d: String(b.d || "").slice(0, 40), c: ID.test(b.c || "") ? b.c : "", at: Date.now()};
  // Danh sách ảnh bìa (tự chuyển trên trang khách)
  const cs = Array.isArray(b.cs) ? [...new Set(b.cs.filter(x => typeof x === "string" && ID.test(x)))].slice(0, 8) : [];
  if (cs.length > 1) rec.cs = cs;
  // Mốc chia Lễ / Tiệc: {id thư mục máy: id ảnh đầu tiên của Tiệc}
  if (b.sp && typeof b.sp === "object") {
    const sp = Object.entries(b.sp).filter(([k, v]) => ID.test(k) && typeof v === "string" && ID.test(v)).slice(0, 30);
    if (sp.length) rec.sp = Object.fromEntries(sp);
  }
  // Cùng thư mục Drive thì giữ link cũ, chỉ cập nhật tên/ngày/ảnh bìa
  let slug = await env.ALBUMS.get("f:" + f);
  if (!slug) {
    const base = slugify(rec.t);
    for (let i = 1; i < 500; i++) {
      const s = i === 1 ? base : `${base}-${i}`;
      if (RESERVED.has(s)) continue;
      if (!(await env.ALBUMS.get("a:" + s))) { slug = s; break; }
    }
    await env.ALBUMS.put("f:" + f, slug);
  }
  await env.ALBUMS.put("a:" + slug, JSON.stringify(rec));
  return json({slug, url: new URL("/" + slug, request.url).href});
}

async function getAlbum(url, env) {
  const f = url.searchParams.get("f") || "";
  const slug = ID.test(f) ? await env.ALBUMS.get("f:" + f) : null;
  const raw = slug ? await env.ALBUMS.get("a:" + slug) : null;
  if (!raw) return json({error: "not found"}, 404);
  return json({slug, url: url.origin + "/" + slug, ...JSON.parse(raw)});
}

async function proxy(path, request) {
  const r = await fetch(ORIGIN + path, {headers: {"accept": request.headers.get("accept") || "*/*"}, cf: {cacheTtl: 60}});
  const h = new Headers(r.headers);
  h.delete("x-github-request-id"); h.set("cache-control", "public, max-age=60");
  return new Response(r.body, {status: r.status, headers: h});
}

async function album(slug, request, env) {
  const raw = await env.ALBUMS.get("a:" + slug);
  if (!raw) return null;
  const a = JSON.parse(raw);
  const page = await fetch(ORIGIN + "/g/", {cf: {cacheTtl: 60}});
  const title = `ALBUM | ${a.t}`;
  const img = a.c ? `https://lh3.googleusercontent.com/d/${a.c}=w1200` : "";
  const meta = `
<meta property="og:type" content="website">
<meta property="og:site_name" content="LV TEAM">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc((a.d ? a.d + " · " : "") + "LV TEAM · Phóng sự cưới ấn tượng")}">
${img ? `<meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta name="twitter:card" content="summary_large_image">` : ""}
<meta property="og:url" content="${esc(new URL(request.url).origin + "/" + slug)}">
<script>window.LV_ALBUM=${JSON.stringify(a).replace(/</g, "\\x3c")};</script>`;
  const out = new HTMLRewriter()
    .on("title", {element(e) { e.setInnerContent(title); }})
    .on("head", {element(e) { e.append(meta, {html: true}); }})
    .transform(new Response(page.body, {headers: {"content-type": "text/html; charset=utf-8"}}));
  return new Response(out.body, {headers: {"content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60"}});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (p === "/api/album" && request.method === "POST") return createAlbum(request, env);
    if (p === "/api/album" && request.method === "GET") return getAlbum(url, env);
    if (p === "/" || p === "/tao") return Response.redirect(url.origin + "/tao/", 302);
    const m = p.match(/^\/([a-z0-9-]{1,60})\/?$/i);
    if (m && !RESERVED.has(m[1].toLowerCase())) {
      const r = await album(m[1].toLowerCase(), request, env);
      if (r) return r;
    }
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Not allowed", {status: 405});
    return proxy(p + url.search, request);
  },
};
