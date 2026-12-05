// Cloudflare Pages Function: lưu thông tin album và trả về link ngắn (vd. /my-the).
// KV binding: ALBUMS. Bản ghi: "a:<slug>" -> {f,t,d,c,at}; "f:<folderId>" -> slug.
const RESERVED = new Set(["tao", "g", "assets", "api", "functions", "diem-dang", "index", "favicon.ico", "robots.txt"]);

export function slugify(t) {
  return (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "album";
}

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"},
});

export async function onRequestPost({request, env}) {
  let b;
  try { b = await request.json(); } catch (e) { return json({error: "bad json"}, 400); }
  const f = String(b.f || "");
  if (!/^[\w-]{10,80}$/.test(f)) return json({error: "bad folder"}, 400);
  const rec = {f, t: String(b.t || "").slice(0, 80), d: String(b.d || "").slice(0, 40), c: /^[\w-]{10,80}$/.test(b.c || "") ? b.c : "", at: Date.now()};

  // Cùng một thư mục Drive thì giữ nguyên link cũ, chỉ cập nhật tên/ngày/ảnh bìa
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
