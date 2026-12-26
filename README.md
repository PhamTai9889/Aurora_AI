# Aurora AI · Manchester và Selene

[**Mở trang web**](https://phamtai9889.github.io/Aurora_AI/) · [Vào thành phố 3D](https://phamtai9889.github.io/Aurora_AI/aurora.html) · [Tải gói đầy đủ](https://github.com/PhamTai9889/Aurora_AI/archive/refs/heads/main.zip)

![Máy bay trên thành phố Aurora](assets/jet.webp)

Xây thành phố, điều hành xưởng, tự lái máy bay và trực thăng, phóng vệ tinh ở AU 07 và khám phá Mặt Trăng. Mọi hoạt động là mô phỏng 3D. Giao diện, hướng dẫn và lệnh bằng tiếng Việt.

## Bắt đầu

- **Trên điện thoại** mở trang web rồi chạm vào khu vực muốn tới. Có thể vuốt ngang ảnh đầu trang để chuyển giữa thành phố, trực thăng và Selene. Trình duyệt hỗ trợ ứng dụng web có thể lưu trang ra màn hình chính. Sau khi dòng “Sẵn sàng ngoại tuyến” xuất hiện, mở lại cùng địa chỉ để chơi khi mất mạng.
- **Trên máy tính** mở `index.html` trong thư mục đã giải nén để xem trang chủ hoặc mở trực tiếp `aurora.html` bằng trình duyệt hỗ trợ WebGL. Không cần biên dịch. Nếu trang chủ và trò chơi mở bằng tệp riêng, trình duyệt có thể tách bộ nhớ của hai tệp. Dùng bản web hoặc chạy máy chủ cục bộ để xem thống kê chung.
- **Trong thành phố** nhấn logo AURORA hoặc phím J để mở Trung tâm Aurora. Chọn đồ họa nhẹ, lưu ảnh PNG, xem chín huy hiệu hoặc tìm lối tắt. Phím L chuyển giữa ban ngày, hoàng hôn, ban đêm và tự động. Nút #7 mở tượng Lê Trung Hiếu.
- **Đổi thiết bị** vào AURORA → Dữ liệu → Tải bản lưu JSON ở nơi cũ rồi chọn Nhập bản lưu ở nơi mới. Web và máy chủ cục bộ lưu riêng.

## Kết nối Zalo Bot trên máy tính

Trang GitHub Pages cung cấp nút **Zalo Bot** để thử lệnh trực tiếp trong mô hình. Các nút thử không gửi tin ra Zalo. Kết nối thật chạy trên máy tính qua máy chủ Node.js riêng ở địa chỉ vòng lặp. Không đặt token trong HTML, URL trang web, bản lưu hay kho Git.

1. Cài [Node.js](https://nodejs.org/) 22 trở lên. Giải nén gói đầy đủ trên nhánh main. Không cần cài gói npm bổ sung.
2. Trên Windows, mở **Start-Aurora.cmd** và giữ cửa sổ đó chạy. Trên macOS hoặc Linux, chạy `node bridge/server.mjs` tại thư mục dự án. Mở [trang cục bộ](http://127.0.0.1:4317/).
3. Dùng một bot riêng được cấp qua Zalo Bot Manager theo [hướng dẫn tạo bot](https://docs.zaloplatforms.com/docs/BOT/create_bot). Nếu bot đang kết nối webhook, Aurora sẽ dừng ghép và giữ nguyên webhook. Không chạy thêm một bộ đọc tin khác trên cùng bot.
4. Chọn **Zalo Bot** trên trang cục bộ. Nhập Bot Token trong ô bảo mật, nhấn **Kiểm tra và ghép nối**. Máy chủ cũng hỗ trợ biến môi trường `ZALO_BOT_TOKEN` nếu được cấu hình trước. Chỉ dùng máy tính cá nhân tin cậy. Các tiến trình khác có quyền trên máy có thể truy cập dịch vụ cục bộ.
5. Nhắn riêng lệnh ghép do Aurora hiển thị đến bot trong vòng 3 phút. Giữ mã ghép riêng tư. Tài khoản đầu tiên gửi đúng mã được ghép. Khi hiển thị **Đã ghép nối**, chọn **Gửi tin thử** nếu muốn. Thông báo tự động mặc định tắt, có thể bật riêng. Tin gửi dùng hạn mức Zalo.
6. Để **một cửa sổ mô hình** hoạt động ở phía trước. Lệnh chưa xử lý hết hạn sau 60 giây. Nhấn **Ngắt kết nối** khi xong, dùng Ctrl+C để tắt máy chủ. Khởi động lại cần ghép lại. Nếu cấu hình qua biến môi trường, cần xóa biến ở nơi đã cấu hình khi không còn dùng.

| Lệnh nhắn riêng | Tác dụng |
| --- | --- |
| `/trogiup` | Xem danh sách lệnh |
| `/trangthai` | Xem số máy bay, vệ tinh, lượt tiếp vận, công trình và huy hiệu |
| `/ngay` hoặc `/dem` | Đổi ánh sáng thành phố |
| `/maybay` hoặc `/tenlua` | Yêu cầu một đơn sản xuất. Tại bản đồ thành phố, chọn xác nhận hoặc bỏ qua |

Bot chỉ tiếp nhận các lệnh liệt kê, không thực thi mã, không điều khiển tài khoản cá nhân và không thể ra lệnh phóng. Thông báo tự động chỉ dùng mẫu có sẵn cho các mốc bàn giao, bay, phóng và xây dựng trên Selene. Token nhập trên trang cục bộ được giữ trong bộ nhớ máy chủ trong phiên. Khi kết nối, máy chủ gọi [getMe](https://docs.zaloplatforms.com/docs/BOT/apis/getMe), [getWebhookInfo](https://docs.zaloplatforms.com/docs/BOT/apis/getWebhookInfo), [getUpdates](https://docs.zaloplatforms.com/docs/BOT/apis/getUpdates) và [sendMessage](https://docs.zaloplatforms.com/docs/BOT/apis/sendMessage). Đây là tích hợp cục bộ dùng long polling, không phải dịch vụ bot chạy liên tục trên GitHub Pages.

## Cấu trúc và kiểm thử

- `index.html`, `assets/` tạo trang chủ. `aurora.html` chứa bộ mô phỏng, âm thanh và tài nguyên 3D.
- `sw.js`, `manifest.webmanifest`, hai biểu tượng PNG và `.nojekyll` phục vụ bản web. Khi thay tài nguyên, cập nhật phiên bản bộ nhớ đệm trong `sw.js`.
- `bridge/`, `Start-Aurora.cmd` và `tests/` dành cho máy tính. Chạy `node --test tests/bot.test.mjs` để kiểm tra ghép bot với dữ liệu giả lập, không cần token.
- Khi triển khai lên kho khác, chọn nguồn xuất bản GitHub Pages tại thư mục gốc của nhánh chứa các tệp tĩnh theo [tài liệu GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Không cần chuyển máy chủ Zalo lên Pages.


## Ba hành trình để thử

### Trực thăng AU-H01

Chọn **Trực thăng** trong trung tâm hoặc gửi lệnh “Sản xuất trực thăng”. Tại bãi H, xem nhân viên, robot và tay máy lắp ráp qua sáu bước. Lần sau có thể lên chiếc đã bàn giao. Chọn **Tự giao hàng** để xem toàn chuyến đến mái Bệnh viện Aurora, bàn giao và trở về sân bay. Nếu thành phố cũ thiếu bãi H bệnh viện, nhiệm vụ dùng sân đỗ A1.

Muốn tự lái, giữ **Lên** đến khi có hướng dẫn xoay hoặc tiến. Hướng mũi về ký hiệu H trên radar, giảm tốc khi đến gần, rồi giữ **Hạ** trong vòng đáp. Khi nhân viên đã nhận hàng, bay trở về theo chỉ dẫn để nhận huy hiệu. Có thể bật hỗ trợ khi đang bay hoặc chạm phím lái để tiếp quản.

| Điều khiển trực thăng | Phím |
| --- | --- |
| Nâng và hạ thẳng đứng | ↑ và ↓ |
| Xoay trái và phải | ← và → |
| Tiến và lùi | W và S |
| Bay treo và phanh | Nhả phím hoặc giữ Space |
| Bật hoặc tắt tự động | H |
| Đổi giữa ba góc nhìn | C |
| Tạm dừng hoặc về thành phố | Esc, sau đó chọn thao tác |

### Máy bay và vệ tinh

- Chọn **Sản xuất** hoặc nhập “Sản xuất máy bay và tên lửa”. Hai xưởng có thể chạy đồng thời. Theo dõi các bước lắp ráp, kiểm tra và vận chuyển. **Chạy cả hai xưởng** dành cho máy bay và tên lửa. Trực thăng có lệnh riêng tại sân bay.
- Sau khi máy bay đến A1, chọn **Bay ngắm cảnh** cho chuyến tự động hoặc **Tự lái máy bay**. Dùng W và S chỉnh ga, ↑ nâng mũi, ↓ hạ mũi, ← và → rẽ, Space phanh. Khi bay tự do, nhấn H để được hỗ trợ hạ cánh. C đổi góc nhìn.
- Khi tên lửa vào bệ, mở **Trạm AU 07**, chọn **Kiểm tra** rồi **Phóng vệ tinh**. Có thể hủy trong lúc đếm ngược. Chuyến thăm Mặt Trăng dùng vé riêng.

### Mặt Trăng

- Mở **Trạm Selene**, chọn ghế, mua vé bằng CR trong mô phỏng, lên tàu và khởi hành. Sau khi hạ cánh, dùng **Xuống tàu** để đi bộ hoặc lái xe thám hiểm.
- Dùng **Đường đi** để ghé trạm Selene, vào bên trong và giao nhiệm vụ cho sáu nhân viên. Có thể dùng điều khiển cảm ứng hoặc WASD, kéo để nhìn quanh, E để tương tác.
- Chọn **Mở rộng → Giao việc cho đội**. Khi cả hai thành viên hoàn thành, chọn **Xây dựng**. Có ba dự án gồm trạm liên lạc, vườn sinh thái và nhà mẫu đá. Chọn **Đến tham quan** để đi tới từng công trình. Có thể theo dõi tiến độ trong những chuyến sau.

## Lưu và chuyển tiến độ

Tiến độ lưu trên trình duyệt. Mở tệp HTML, đổi trình duyệt, đổi thiết bị hoặc dùng một địa chỉ web khác có thể tạo kho lưu riêng. Để chuyển thành phố, vào **AURORA → Dữ liệu → Tải bản lưu JSON** trên thiết bị cũ, sau đó dùng **Nhập bản lưu** ở nơi mới. Khi nhập có xác nhận và tùy chọn khôi phục bản trước lần nhập gần nhất. Không đưa tệp tiến độ cá nhân vào kho công khai.

Bản lưu gồm khu đã hoàn thành, ngân quỹ, trạng thái sản xuất, trực thăng, huy hiệu, vé và tiến độ Selene. Không ghi lại vị trí giữa chuyến bay, hội thoại hay lệnh xây thành phố còn dở. Đếm ngược AU 07 phải khởi động lại nếu mở lại trang.

## Dữ liệu kèm theo

Mô hình, thư viện 3D, phông chữ và âm thanh của bản gốc đã được nhúng trong HTML. Chế độ **Quy tắc ngoại tuyến** xử lý các lệnh thông dụng. Chế độ Qwen tùy chọn cần mạng khi tải mô hình và thiết bị hỗ trợ WebGPU. ZIP không chứa máy chủ AI. Trước khi công khai, hãy kiểm tra quyền chia sẻ hình ảnh, chân dung, âm thanh và các tư liệu gốc.


