# Báo cáo kiểm thử E2E InternHub

Chạy bằng Playwright Chromium; thời điểm tạo báo cáo: 23:51:27 26/12/2026 GMT+7.

**Tổng số:** Đạt 33 / Lỗi 2 / Bỏ qua 0 — **35/94 case**.
**Lượt Đợt 3 + hồi quy 28 case Đạt:** Đạt 33 / Lỗi 2 / Bỏ qua 0 — 35 case.
**Riêng Đợt 3:** E2E Đạt 5 / Lỗi 2 / Bỏ qua 0. AD09, AD07 và E03 được thao tác UI thủ công; luồng gỡ tin và xử lý/ưu tiên báo cáo hoạt động.
**Lịch sử:** Baseline ban đầu Đạt 22 / Lỗi 44 / Bỏ qua 28; Đợt 1 Đạt 21 / Lỗi 8 / Bỏ qua 4; Đợt 2 + hồi quy Đạt 28 / Lỗi 0 / Bỏ qua 6. 59 case không nằm trong lượt chạy Đợt 3.

| Mã | Ưu tiên | Kết quả | Phân loại | Lý do hoặc mô tả lỗi | Đường dẫn ảnh/trace |
|---|---|---|---|---|---|
| AD02 | P1 | Đạt | — | Các assertion đạt. | — |
| AD07 | P1 | Lỗi | Test/dữ liệu | Assertion mong đợi 2 nhóm, nhưng giao diện hiển thị 3 nhóm: hai báo cáo mẫu chưa xử lý cho tin chờ duyệt tạo thêm một nhóm. Kiểm tra UI thủ công xác nhận nhóm có ít nhất 3 báo cáo được ưu tiên. | `test-results/p1-AD07---P1-Báo-cáo-được--14d0b-u-tiên-tin-có-từ-ba-báo-cáo/test-failed-1.png`; `trace.zip` cùng thư mục |
| AD09 | P1 | Đạt | — | E2E xác nhận nút Gỡ tin. UI thủ công: lý do ngắn bị chặn; lý do hợp lệ gỡ tin, xử lý báo cáo và gửi thông báo NTD/người báo cáo/ứng viên có hồ sơ. Không lỗi console/pageerror. | — |
| AD10 | P1 | Đạt | — | Các assertion đạt. | — |
| AD11 | P1 | Đạt | — | Khóa NTD gỡ tin Đã đăng của tài khoản; tin không còn trong danh sách công khai. | — |
| AD12 | P2 | Đạt | — | Các assertion đạt. | — |
| AD13 | P2 | Đạt | — | Các assertion đạt. | — |
| AD17 | P3 | Đạt | — | Các assertion đạt. | — |
| CB01 | P1 | Đạt | — | Các assertion đạt. | — |
| CB03 | P1 | Đạt | — | Các assertion đạt. | — |
| CB04 | P2 | Đạt | — | Các assertion đạt. | — |
| E02 | P1 | Đạt | — | Các assertion đạt. | — |
| E03 | P1 | Lỗi | Test/dữ liệu | Assertion mong đợi 4 báo cáo; dữ liệu mẫu có sẵn 2 và test tạo thêm 4 nên giao diện hiển thị 6. Kiểm tra UI thủ công xác nhận ưu tiên nhóm đủ 3 báo cáo và thông báo tới NTD/người báo cáo sau khi xử lý. | `test-results/e-E03---P1-Ba-báo-cáo-được-tiếp-nhận-ở-hàng-đợi-Admin/test-failed-1.png`; `trace.zip` cùng thư mục |
| GD01 | P1 | Đạt | — | Các assertion đạt. | — |
| NT01 | P1 | Đạt | — | Các assertion đạt. | — |
| NT06 | P1 | Đạt | — | Các assertion đạt. | — |
| NT09 | P1 | Đạt | — | Các assertion đạt. | — |
| NT11 | P1 | Đạt | — | Các assertion đạt. | — |
| NT12 | P1 | Đạt | — | Các assertion đạt. | — |
| NT14 | P1 | Đạt | — | Các assertion đạt. | — |
| NT17 | P3 | Đạt | — | Các assertion đạt. | — |
| TB01 | P1 | Đạt | — | Các assertion đạt. | — |
| TK02 | P1 | Đạt | — | Các assertion đạt. | — |
| TK05 | P1 | Đạt | — | Các assertion đạt. | — |
| TK07 | P2 | Đạt | — | Các assertion đạt. | — |
| TK10 | P1 | Đạt | — | Các assertion đạt. | — |
| TV07 | P1 | Đạt | — | Các assertion đạt. | — |
| TV08 | P1 | Đạt | — | Các assertion đạt. | — |
| UV01 | P1 | Đạt | — | Các assertion đạt. | — |
| UV08 | P1 | Đạt | — | Các assertion đạt. | — |
| UV09 | P2 | Đạt | — | Các assertion đạt. | — |
| UV14 | P1 | Đạt | — | Các assertion đạt. | — |
| UV16 | P1 | Đạt | — | Các assertion đạt. | — |
| UV17 | P1 | Đạt | — | Các assertion đạt. | — |
| UV19 | P2 | Đạt | — | Các assertion đạt. | — |

## Ma trận E01–E03 theo trình duyệt

| Trình duyệt | E01 | E02 | E03 | Ghi chú |
|---|---|---|---|---|
| Chromium | Lỗi (test) | Đạt | Lỗi (assertion dữ liệu) | E01 test không nhập tên công ty bắt buộc. E03 dừng tại số lượng báo cáo (6 thực tế, 4 mong đợi); luồng xử lý đã kiểm tra thủ công. |
| Firefox | Chưa chạy | Chưa chạy | Chưa chạy | — |
| WebKit | Chưa chạy | Chưa chạy | Chưa chạy | — |

## Lỗi của ứng dụng — xếp P1 trước

Không ghi nhận lỗi ứng dụng trong các luồng Đợt 3 đã kiểm tra. Hai lỗi E2E bên dưới là xung đột giữa số lượng trong assertion và dữ liệu mẫu; không xóa dữ liệu mẫu hoặc sửa assertion.

- **AD07 (P1):** test tạo báo cáo cho hai tin nhưng bộ dữ liệu sạch đã có hai báo cáo chưa xử lý cho một tin thứ ba. Kết quả là 3 nhóm, không phải 2. Giao diện gom theo tin và ưu tiên đúng; kiểm tra thủ công xác nhận.
- **E03 (P1):** test tạo 4 báo cáo trong khi dữ liệu sạch đã có 2, nên tổng là 6 chứ không phải 4. Kiểm tra thủ công xác nhận nhóm ưu tiên và thông báo sau xử lý.

## Nhóm lỗi theo nguyên nhân gốc

Hai assertion lỗi có cùng nguyên nhân gốc: test không tính đến báo cáo mẫu đang chờ xử lý; cả hai kỳ vọng số lượng thấp hơn dữ liệu khởi tạo thực tế.

## Những gì tự động chưa xác nhận được / cần xem bằng mắt

- Đợt 3 chỉ chạy Chromium; Firefox/WebKit chưa chạy.
- E2E E03 dừng tại assertion tổng số trước khi tự động chạy các bước xử lý; các thao tác ưu tiên, đóng báo cáo và thông báo đã được kiểm tra thủ công.
- E2E AD09 chỉ xác nhận nút Gỡ tin; kiểm tra lý do ngắn/hợp lệ, gỡ và thông báo ba bên được thao tác thủ công.
- 59 case khác không chạy lại trong lượt Đợt 3; 6 case `test.skip` ở lượt Đợt 2 vẫn chưa được tự động chạy.
- Test tự động không đánh giá được chất lượng thiết kế/khả năng đọc bằng mắt; GD01 chỉ đo cuộn ngang ở các route đã truy cập.

## Chạy lại

```powershell
# Đợt 3 và 28 case Đạt hồi quy
node .\node_modules\playwright\cli.js test --grep "UV19 -|AD07 -|AD09 -|AD10 -|AD11 -|TB01 -|E03 -|AD02 -|AD12 -|AD13 -|AD17 -|CB01 -|CB03 -|CB04 -|E02 -|GD01 -|NT01 -|NT06 -|NT09 -|NT11 -|NT12 -|NT14 -|NT17 -|TK02 -|TK05 -|TK07 -|TK10 -|TV07 -|TV08 -|UV01 -|UV08 -|UV09 -|UV14 -|UV16 -|UV17 -"

# Toàn bộ suite
npm.cmd run test:e2e
```

Cấu hình khởi chạy Vite tự động tại `http://127.0.0.1:4173`; ảnh và trace lỗi nằm trong `test-results/`.
