# LV TEAM Gallery

## Cách dùng hằng ngày (cho nhân viên)
Mở trang tạo link: https://long151098vn1-ship-it.github.io/lvteam-gallery/tao/
Dán link thư mục Drive, kiểm tra tên/ngày, chọn ảnh bìa, rồi bấm Sao chép link để gửi khách.
Trang khách (`g/`) đọc thẳng thư mục Drive mỗi lần mở, nên up thêm ảnh thì album tự cập nhật.
Cần Google API key (chỉ bật Drive API, giới hạn cho trang github.io này) điền vào `assets/config.js`.

## Cách cũ (tạo trang tĩnh bằng script)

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
