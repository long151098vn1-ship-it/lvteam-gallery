# LV TEAM Gallery

Trang gallery giao ảnh cho khách, ảnh lấy trực tiếp từ thư mục Google Drive công khai (không lưu ảnh trong repo).

Tạo gallery mới:
```bash
cd "/Volumes/SanDisk 2TB/rclone-tool"
./rclone --config rclone.conf --drive-root-folder-id <FOLDER_ID> lsjson -R --files-only --no-modtime --no-mimetype gdrive: > files.json
cd "/Volumes/SanDisk 2TB/lvteam-gallery"
python3 -I make_gallery.py files.json <slug> "<Tên cặp đôi>" "<ngày>" <FOLDER_ID> [ID ảnh bìa]
git add -A && git commit -m "<slug>" && git push
```
Link: `https://<tài khoản>.github.io/lvteam-gallery/<slug>/`

Thư mục Drive phải để "Bất kỳ ai có đường liên kết đều xem được".
