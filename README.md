# InternHub

Mock nền tảng tuyển dụng nội bộ cho thực tập sinh và Fresher, xây dựng bằng React, Vite và TypeScript.

## Chạy dự án

```powershell
npm.cmd install
npm.cmd run dev
```

Mở URL được Vite cung cấp, thường là `http://localhost:5173`.

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Ứng viên | ungvien@internhub.vn | demo123 |
| Nhà tuyển dụng | ntd@internhub.vn | demo123 |
| Quản trị viên | admin@internhub.vn | demo123 |

## Luồng demo Phase 1

1. Mở trang chủ và tìm tin theo từ khóa hoặc địa điểm.
2. Mở chi tiết một tin tuyển dụng.
3. Đăng nhập bằng tài khoản ứng viên.
4. Nộp đơn tại trang chi tiết; đơn xuất hiện trong trang tài khoản.
5. Mở biểu tượng chuông để xem thông báo.
6. Đăng nhập tài khoản NTD hoặc admin để kiểm tra route theo vai trò.
7. Dùng nút “Đặt lại dữ liệu demo” ở footer để khôi phục trạng thái ban đầu.

## Luồng demo NTD và duyệt tin

1. Đặt lại dữ liệu demo ở footer để nạp bộ dữ liệu hư cấu mới nhất (13 tin đang đăng, một tin chờ duyệt, bốn ứng viên và hai báo cáo cho tin chờ duyệt).
2. Đăng nhập `admin@internhub.vn` / `demo123`, mở **Kiểm duyệt** và xem yêu cầu xác minh công ty cùng minh chứng.
3. Xác minh công ty demo, sau đó đăng nhập `ntd@internhub.vn` / `demo123`.
4. Trong **Tài khoản**, hoàn thiện hồ sơ doanh nghiệp; trong **Đăng tin tuyển dụng mới**, lưu nháp hoặc gửi tin đủ điều kiện để duyệt.
5. Gửi duyệt yêu cầu công ty đã xác minh; xác nhận hoặc hủy trong hộp thoại. Chỉ tin Nháp được xóa, tin Đã đăng chỉ có thể đóng.
6. Đăng nhập Admin để xem điểm, mức và bằng chứng rủi ro tự động, sau đó quyết định duyệt/từ chối. Quyết định kiểm duyệt vẫn do Admin thực hiện.

Đánh giá rủi ro dùng bốn dấu hiệu UC30: từ khóa rủi ro (+50), liên hệ ngoài nền tảng (+25), lương vượt ngưỡng (+20) và tài khoản NTD dưới 7 ngày (+15); tổng điểm tối đa 100. Mức rủi ro: Thấp (0–24), Trung bình (25–49), Cao (50–100). Ngưỡng lương tháng: Thực tập trên 10 triệu, Fresher trên 25 triệu, Part-time trên 15 triệu đồng.

## Luồng demo ứng viên và xử lý hồ sơ

1. Đặt lại dữ liệu demo, đăng nhập `ungvien@internhub.vn` / `demo123`.
2. Trong hồ sơ, kiểm tra họ tên, SĐT, trường, chuyên ngành, thời điểm tốt nghiệp, GPA, kỹ năng và CV PDF.
3. Mở "Việc phù hợp" để xem điểm tham khảo, kỹ năng khớp/còn thiếu; mở một tin và bấm "Phân tích mức phù hợp" để đối chiếu điểm.
4. Trên trang tin, nhập thư giới thiệu (tối đa 2.000 ký tự) rồi ứng tuyển; theo dõi lịch sử, trạng thái, lý do từ chối và lịch phỏng vấn trong "Đơn ứng tuyển".
5. Đăng nhập `ntd@internhub.vn` / `demo123`, mở "Hồ sơ ứng tuyển", xem đơn thuộc tin của mình.
6. Chuyển hồ sơ theo thứ tự Xem xét → Phỏng vấn (nhập thời gian và hình thức/địa điểm) → Đề nghị; hoặc từ chối với lý do hợp lệ.

## Luồng demo Phase 4

1. Mở trang đăng nhập để thử Đăng ký, kích hoạt tài khoản hoặc Quên mật khẩu.
2. Đăng nhập bằng một ứng viên demo, mở tin và gửi Báo cáo vi phạm. Báo cáo lần hai cùng tin sẽ hiển thị thời điểm của báo cáo trước.
3. Đăng nhập `admin@internhub.vn` / `demo123`, mở **Báo cáo** để xem các báo cáo gom theo tin; tin có ít nhất ba báo cáo chưa xử lý được ưu tiên lên đầu.
4. Chọn **Không vi phạm** để đóng báo cáo mà tin vẫn công khai; hoặc chọn **Gỡ tin**, nhập lý do 10–500 ký tự rồi xác nhận. NTD, người báo cáo và ứng viên còn hồ sơ đang xử lý nhận thông báo.
5. Trong **Tài khoản**, khóa NTD để gỡ mọi tin Đã đăng của tài khoản đó; NTD bị khóa không thể đăng nhập. Mở khóa không tự đăng lại các tin đã gỡ.
6. Mở chuông hoặc trang **Thông báo** để xem và đánh dấu đã đọc. Có thể mở các tab Danh mục/Giám sát, hoặc tải file sao lưu JSON để thử khôi phục dữ liệu.

## Kiến trúc dữ liệu

- `src/mockStore.ts`: dịch vụ giả lập và localStorage.
- `src/data.ts`: dữ liệu mẫu.
- `src/types.ts`: mô hình dữ liệu frontend.
- `ASSUMPTIONS.md`: các giả định và quy tắc chưa rõ.
- `UC_COVERAGE.md`: ánh xạ use case UC01–UC30.

## Kiểm thử giao diện

```powershell
npm run build
npm run test:e2e
```

Playwright tự khởi động Vite theo cấu hình `playwright.config.ts`.
