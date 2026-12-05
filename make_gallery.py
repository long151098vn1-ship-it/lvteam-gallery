#!/usr/bin/env python3
"""Tạo trang gallery giao ảnh từ một thư mục Google Drive công khai.

Cách dùng:
    rclone --config rclone.conf --drive-root-folder-id <FOLDER_ID> \
        lsjson -R --files-only --no-modtime --no-mimetype gdrive: > files.json
    python3 -I make_gallery.py files.json <slug> "<Tên cặp đôi>" "<ngày>" <FOLDER_ID> [ID ảnh bìa]

- Mỗi thư mục con có ảnh .jpg thành một mục (tab). Thư mục "Film" chứa video thành mục Phim.
- Ảnh hiển thị qua link thumbnail công khai của Drive (thư mục Drive phải để "ai có link đều xem được").
- Kết quả: <slug>/index.html
"""
import html
import json
import os
import sys

src, slug, title, date, folder_id = sys.argv[1:6]
cover = sys.argv[6] if len(sys.argv) > 6 else None

files = json.load(open(src))
sections, films = {}, []
for f in sorted(files, key=lambda x: x["Path"]):
    name = f["Name"]
    top = f["Path"].split("/")[0] if "/" in f["Path"] else ""
    ext = name.rsplit(".", 1)[-1].lower()
    if ext in ("jpg", "jpeg", "png", "webp"):
        sections.setdefault(top or "Ảnh", []).append([f["ID"], name])
    elif ext in ("mp4", "mov", "m4v"):
        films.append({"id": f["ID"], "name": name.rsplit(".", 1)[0].replace("|", " ").strip(" .")})

data = {
    "title": title,
    "date": date,
    "folder": folder_id,
    "cover": cover or next(iter(sections.values()))[0][0],
    "sections": [{"name": k, "items": v} for k, v in sections.items()],
    "films": films,
}

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "template.html"), encoding="utf-8").read()
out = tpl.replace("__TITLE__", html.escape(title)).replace("__DATA__", json.dumps(data, ensure_ascii=False, separators=(",", ":")))
os.makedirs(slug, exist_ok=True)
open(os.path.join(slug, "index.html"), "w", encoding="utf-8").write(out)
print(f"{slug}/index.html: {sum(len(s['items']) for s in data['sections'])} ảnh, {len(films)} phim")
