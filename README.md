# LV TEAM Gallery

## Cách dùng hằng ngày (cho nhân viên)
Mở trang tạo link: **https://album.lvteam.workers.dev/tao/**
1. Dán link thư mục Google Drive (thư mục để chế độ "Bất kỳ ai có đường liên kết").
2. Kiểm tra tên cô dâu chú rể và ngày (tự đoán từ tên thư mục).
3. Ảnh bìa tự chọn ảnh trang trí không có người. Muốn đổi thì bấm ảnh khác.
4. Bấm **Sao chép** để lấy link ngắn gửi khách, ví dụ `https://album.lvteam.workers.dev/my-the`.

Trang khách đọc thẳng thư mục Drive mỗi lần mở, nên up thêm ảnh là album tự cập nhật.
Cùng một thư mục Drive thì luôn giữ đúng một link. Tạo lại chỉ cập nhật tên, ngày và ảnh bìa.

## Bản chốt (tag `chot-v1`, 05/12/2026)
- **Trang tạo link** (`tao/`): đọc Drive bằng API key. Gợi ý ảnh bìa bằng nhận diện khuôn mặt (face-api SSD) và nhận diện người (coco-ssd) để loại ảnh có người, rồi chấm điểm độ nét và độ sáng.
- **Trang khách** (`g/`):
  - Nền xanh thương hiệu, bìa phủ tối với tên cô dâu chú rể to ở giữa.
  - Lưới ảnh 4 cột tràn viền.
  - Thả tim, mục Yêu thích (lưu trên máy khách), tick chọn ảnh để tải gốc, tải hết ảnh yêu thích.
- **Cập nhật 09/12/2026**:
  - Nút **Tải tất cả** (trên bìa và thanh trên cùng). Chrome/Edge máy tính: gom thành 1 file ZIP. Điện thoại, Safari: tải từng ảnh (iPhone lưu theo đợt 10 ảnh). Có thêm link tải qua Google Drive.
  - Lưới ảnh xếp từng ảnh vào cột thấp nhất, ảnh đã hiện không bị dời chỗ khi cuộn tải thêm, đọc từ trái sang phải đúng thứ tự.
  - Xem ảnh lớn hiện tên file ở góc trên bên trái.
  - Ảnh bìa: trang tạo link chọn sẵn 5 ảnh (tối đa 8), lưu vào trường `cs`. Trang khách mở ngẫu nhiên 1 ảnh và tự chuyển sau 5 giây. Album tạo trước ngày này chỉ có 1 ảnh bìa, muốn tự chuyển thì tạo lại link (giữ nguyên link cũ).
- **Cập nhật 11/12/2026**: ngày nào có nhiều thư mục máy (ví dụ `28.11/LV TEAM 1`, `28.11/LV TEAM 2`) thì trang khách hiện nút chọn từng máy dưới tên ngày, không trộn chung. Ngày chỉ có 1 máy thì như cũ. Ảnh để lẻ ngoài thư mục máy nằm ở mục "Ảnh khác".
- **Cập nhật 14/12/2026 (Lễ / Tiệc)**: thư mục máy nào chụp cả lễ và tiệc thì thợ tạo 2 thư mục con trong đó, ví dụ `28.11/LV TEAM 1/Lễ` và `28.11/LV TEAM 1/Tiệc`. Trang khách hiện thêm hàng nút Lễ / Tiệc dưới nút chọn máy, bấm phần nào ra ảnh phần đó. Máy chỉ chụp lễ hoặc chỉ chụp tiệc thì để ảnh thẳng trong thư mục máy như cũ. Album không có thư mục ngày (`LV TEAM 1/Lễ`) thì Lễ / Tiệc hiện ngay ở hàng nút dưới tên máy. Ngày chỉ có 1 máy chia Lễ / Tiệc thì hàng nút là Lễ / Tiệc luôn. Album đã tạo link không cần tạo lại.
- **Cập nhật 14/12/2026 (chọn mốc Lễ / Tiệc)**: không cần chia thư mục trên Drive. Trang tạo link có bước 4 "Chia Lễ / Tiệc": bấm nút ở từng máy, trang tải ảnh nhỏ của cả máy, so màu, độ sáng và bố cục để tìm chỗ chuyển từ lễ sang tiệc, rồi hiện các ảnh quanh mốc để thợ kiểm tra hoặc bấm chọn lại. Mốc lưu trong trường `sp` của album (`{id thư mục máy: id ảnh đầu tiên của Tiệc}`). Trang tạo link đọc lại album đã lưu qua `GET /api/album?f=<folderId>`, nên máy khác mở lại vẫn thấy mốc cũ.
- **Cập nhật 29/12/2026 (khách gửi ảnh đã thả tim)**: mục Yêu thích có nút "Gửi ảnh cho LV TEAM" (Làm SNP / Làm Slide / Làm Photobook). Thả tim chỉ là "thích": trong hộp gửi, khách tick riêng ảnh cho từng loại (SNP, slide ngang, slide dọc, album), một ảnh dùng cho nhiều loại được. Trang điền giúp form Google SNP / Slide ngang / Slide 60s / Album, khách không cần đăng nhập. Ô Lưu ý chứa danh sách `tên file | id Drive` và link "Ảnh khách chọn" (trường `pk`: dãy bit trên toàn bộ ảnh của album xếp theo id, nên thêm/bớt ảnh sau đó thì link có thể lệch; danh sách id vẫn đúng). Launchd `vn.lvteam.bao-anh-khach-chon` đọc bảng 5 phút/lần và báo Telegram; mã ở `TÀI LIỆU ORCA/anh-khach-chon/`, bản chạy ở `~/Library/Application Support/lvteam-anh-chon/` (sửa xong phải chép sang).
- **Link sản phẩm (29/12/2026)**: SNP, slide, phim, album in, video thiệp cũng gửi bằng link web (tên dạng `SNP | A - B` → `/snp-a-b`). Công cụ `TÀI LIỆU ORCA/doi-link-web/doi_link.py` đổi link Drive sang link web qua `POST /api/album`; sửa xong chạy `chep-sang.sh` để chép sang bản chạy nền.
- **Thứ tự ảnh**: theo giờ chụp (EXIF) nếu file còn giữ, không thì theo tên file. Muốn xếp theo giờ chụp, lúc xuất ảnh để Metadata là "All Metadata".
- **Link ngắn**: Cloudflare Worker `album` (mã nguồn ở `cloudflare/worker.js`, dán vào trình sửa của Worker).
  - Lấy trang từ GitHub Pages, gắn tiêu đề `ALBUM | Tên` kèm ảnh bìa khi gửi qua Zalo/Messenger.
  - Lưu album trong KV `lvalbum_albums` (binding `ALBUMS`): `a:<slug>` lưu thông tin album, `f:<folderId>` lưu slug.
- **Tài khoản**:
  - GitHub `long151098vn1-ship-it` (GitHub Pages, nhánh main).
  - Cloudflare đăng nhập bằng Google lvmedia123456.
  - Google Cloud project `lv-team-gallery`: API key chỉ bật Drive API, chỉ cho phép `*.github.io` và `album.lvteam.workers.dev`.
- Sửa code xong: push lên main, đợi GitHub Pages cập nhật (khoảng 1 phút). Riêng `cloudflare/worker.js` phải dán lại vào Cloudflare rồi bấm Deploy.
- Khi đổi `assets/*.js` thì tăng số `?v=` trong `tao/index.html` và `g/index.html` để trình duyệt không dùng bản cũ.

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
