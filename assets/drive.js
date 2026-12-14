// Đọc thư mục Google Drive công khai bằng Drive API (API key), dùng chung cho trang tạo link và gallery.
(function () {
  const C = window.LV_CONFIG || {};
  const IMG = /\.(jpe?g|png|webp)$/i, VID = /\.(mp4|mov|m4v|webm)$/i;
  const FOLDER = "application/vnd.google-apps.folder";
  const nat = (a, b) => a.localeCompare(b, "vi", {numeric: true, sensitivity: "base"});

  class DriveError extends Error {
    constructor(kind, msg) { super(msg); this.kind = kind; }
  }

  async function api(path, params) {
    if (!C.key) throw new DriveError("nokey", "Chưa cài API key");
    const qs = new URLSearchParams({...params, key: C.key, supportsAllDrives: "true"});
    let r;
    try { r = await fetch(`${C.api}/${path}?${qs}`); }
    catch (e) { throw new DriveError("network", "Không kết nối được Google Drive"); }
    if (r.ok) return r.json();
    if (r.status === 404) throw new DriveError("notfound", "Không mở được thư mục. Kiểm tra link và quyền chia sẻ.");
    throw new DriveError("api", `Google Drive báo lỗi ${r.status}`);
  }

  async function list(parent) {
    const out = [];
    let pageToken;
    do {
      const p = {
        q: `'${parent}' in parents and trashed = false`,
        fields: "nextPageToken,files(id,name,mimeType,imageMediaMetadata(width,height,rotation,time))",
        pageSize: "1000", includeItemsFromAllDrives: "true",
      };
      if (pageToken) p.pageToken = pageToken;
      const r = await api("files", p);
      out.push(...r.files);
      pageToken = r.nextPageToken;
    } while (pageToken);
    return out;
  }

  // Lấy toàn bộ file trong một thư mục (kể cả thư mục con bên trong).
  async function walk(folder, onFile) {
    const items = await list(folder);
    const subs = [];
    for (const f of items) {
      if (f.mimeType === FOLDER) subs.push(f);
      else onFile(f);
    }
    await Promise.all(subs.sort((a, b) => nat(a.name, b.name)).map(s => walk(s.id, onFile)));
  }

  // Trả về {name, sections:[{name, items:[[id, tên, rộng, cao, giờ chụp]], groups:[{name, items}]}], films:[{id, name}]}
  // groups: các thư mục con trực tiếp (từng máy chụp) trong thư mục ngày; items: gộp toàn bộ ảnh của ngày đó.
  // group.parts (nếu có): thư mục con trong thư mục máy, ví dụ Lễ / Tiệc.
  async function loadGallery(folderId, onProgress, sp) {
    const [meta, top] = await Promise.all([
      api(`files/${folderId}`, {fields: "id,name,mimeType"}),
      list(folderId),
    ]);
    if (meta.mimeType !== FOLDER) throw new DriveError("notfolder", "Link này là một file, không phải thư mục.");
    let count = 0;
    const films = [];
    const sec = (name, id) => ({name, id, items: [], groups: []});
    const sections = [];
    const add = (s, day = s.name) => f => {
      if (IMG.test(f.name)) {
        const m = f.imageMediaMetadata || {};
        let w = m.width || 0, h = m.height || 0;
        if (m.rotation === 1 || m.rotation === 3) [w, h] = [h, w];
        s.items.push([f.id, f.name, w, h, m.time || ""]);
        if (++count % 200 === 0 && onProgress) onProgress(count);
      } else if (VID.test(f.name) || (f.mimeType || "").startsWith("video/")) {
        films.push({id: f.id, name: f.name.replace(/\.[^.]+$/, "").replace(/[|_]+/g, " ").trim(), path: day});
      }
    };
    const root = sec("Ảnh", folderId);
    top.filter(f => f.mimeType !== FOLDER).forEach(add(root));
    const subs = top.filter(f => f.mimeType === FOLDER).sort((a, b) => nat(a.name, b.name));
    await Promise.all(subs.map(async f => {
      const s = sec(f.name, f.id);
      sections.push(s);
      const loose = sec("Ảnh khác");
      const inner = await list(f.id);
      inner.filter(x => x.mimeType !== FOLDER).forEach(add(loose, f.name));
      await Promise.all(inner.filter(x => x.mimeType === FOLDER).map(async x => {
        const g = sec(x.name, x.id);
        s.groups.push(g);
        // Thư mục máy có thư mục con (ví dụ "Lễ", "Tiệc") thì giữ riêng từng phần trong g.parts
        const kids = await list(x.id);
        const kf = kids.filter(k => k.mimeType === FOLDER);
        if (!kf.length) return kids.forEach(add(g, f.name));
        const other = sec("Ảnh khác");
        kids.filter(k => k.mimeType !== FOLDER).forEach(add(other, f.name));
        g.parts = [];
        await Promise.all(kf.map(async k => {
          const pt = sec(k.name);
          g.parts.push(pt);
          await walk(k.id, add(pt, f.name));
        }));
        g.parts.sort((a, b) => nat(a.name, b.name));
        g.parts.push(other);
        g.parts = g.parts.filter(pt => pt.items.length);
        g.items = g.parts.flatMap(pt => pt.items);
        if (g.parts.length < 2) delete g.parts;
      }));
      // Thư mục ảnh sửa ("Fix") xếp sau các máy
      const fix = g => /\bfix\b/i.test(g.name) ? 1 : 0;
      s.groups.sort((a, b) => fix(a) - fix(b) || nat(a.name, b.name));
      s.groups.push(loose);
      s.groups = s.groups.filter(g => g.items.length);
      s.items = s.groups.flatMap(g => g.items);
    }));
    sections.sort((a, b) => nat(a.name, b.name));
    if (root.items.length) sections.unshift(root);
    // Xếp theo giờ chụp (EXIF "2026:11:29 10:12:33"); ảnh không có giờ chụp xếp theo tên, để cuối
    const byTime = (a, b) => (a[4] || "~").localeCompare(b[4] || "~") || nat(a[1], b[1]);
    sections.forEach(s => { s.items.sort(byTime); s.groups.forEach(g => { g.items.sort(byTime); (g.parts || []).forEach(pt => pt.items.sort(byTime)); }); });
    // Chia Lễ / Tiệc theo ảnh mốc đã chọn ở trang tạo link (sp: {id thư mục máy: id ảnh đầu tiên của Tiệc})
    sections.forEach(s => {
      s.groups.forEach(g => { if (!g.parts) g.parts = cut(g, sp); if (!g.parts) delete g.parts; });
      // Ngày chỉ có 1 máy mà máy đó chia Lễ/Tiệc thì hiện luôn các phần đó làm nút chọn
      if (s.groups.length === 1 && s.groups[0].parts) s.groups = s.groups[0].parts;
      else if (s.groups.length <= 1) { const p = cut(s, sp); if (p) s.groups = p; }
    });
    films.sort((a, b) => nat(a.path + a.name, b.path + b.name));
    return {name: meta.name, sections: sections.filter(s => s.items.length), films};
  }

  function cut(u, sp) {
    const k = sp && u.id && sp[u.id];
    const i = k ? u.items.findIndex(it => it[0] === k) : -1;
    return i > 0 ? [{name: "Lễ", items: u.items.slice(0, i)}, {name: "Tiệc", items: u.items.slice(i)}] : null;
  }
  // Các bộ ảnh có thể chia Lễ / Tiệc: từng máy (chưa có thư mục con), hoặc cả ngày nếu ngày chỉ có 1 máy.
  function splitUnits(d) {
    const out = [];
    d.sections.forEach(s => {
      const named = s.groups.filter(g => g.id);
      if (s.groups.length <= 1 && !named.length) out.push({id: s.id, name: s.name, items: s.items});
      else named.forEach(g => { if (!g.parts) out.push({id: g.id, name: d.sections.length > 1 && s.groups.length > 1 ? `${s.name} · ${g.name}` : g.name, items: g.items}); });
    });
    return out.filter(u => u.items.length >= 20);
  }

  function parseFolderId(text) {
    text = (text || "").trim();
    const m = text.match(/\/folders\/([\w-]{10,})/) || text.match(/[?&]id=([\w-]{10,})/) || text.match(/^([\w-]{20,})$/);
    return m ? m[1] : null;
  }

  // Thông tin gallery được gói gọn trong phần # của link (không cần lưu ở đâu cả).
  function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let s = ""; bytes.forEach(b => s += String.fromCharCode(b));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decode(str) {
    try {
      const s = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0))));
    } catch (e) { return null; }
  }

  const thumb = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;

  window.LVDrive = {loadGallery, splitUnits, parseFolderId, encode, decode, thumb, DriveError};
})();
