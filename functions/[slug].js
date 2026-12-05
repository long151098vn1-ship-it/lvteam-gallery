// Cloudflare Pages Function: /<slug> -> trang album, kèm tiêu đề "ALBUM | Tên" và ảnh bìa cho Zalo/Messenger.
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

export async function onRequestGet(ctx) {
  const {params, env, request, next} = ctx;
  const raw = await env.ALBUMS.get("a:" + String(params.slug).toLowerCase());
  if (!raw) return next();
  const a = JSON.parse(raw);
  const page = await env.ASSETS.fetch(new URL("/g/", request.url));
  const title = `ALBUM | ${a.t}`;
  const img = a.c ? `https://lh3.googleusercontent.com/d/${a.c}=w1200` : "";
  const meta = `
<meta property="og:type" content="website">
<meta property="og:site_name" content="LV TEAM">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc((a.d ? a.d + " · " : "") + "LV TEAM · Phóng sự cưới ấn tượng")}">
${img ? `<meta property="og:image" content="${img}"><meta name="twitter:card" content="summary_large_image">` : ""}
<meta property="og:url" content="${esc(new URL(request.url).origin + "/" + params.slug)}">
<script>window.LV_ALBUM=${JSON.stringify(a).replace(/</g, "\\u003c")};</script>`;
  const res = new HTMLRewriter()
    .on("title", {element(e) { e.setInnerContent(title); }})
    .on("head", {element(e) { e.append(meta, {html: true}); }})
    .transform(page);
  const h = new Headers(res.headers);
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "public, max-age=60");
  return new Response(res.body, {status: 200, headers: h});
}
