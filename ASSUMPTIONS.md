# ASSUMPTIONS - InternHub

## Phase 1 assumptions

- Màu thương hiệu: navy `#102A43` kết hợp cam `#F97316`.
- Dữ liệu demo lưu trong `localStorage` với key `internhub_mock_v1`.
- Dữ liệu có thể được đặt lại bằng nút "Đặt lại dữ liệu demo" ở footer.
- Sai mật khẩu hoặc email sai 5 lần liên tiếp sẽ khóa đăng nhập 15 phút.
- Khi Admin khóa tài khoản NTD, mọi tin Đã đăng của tài khoản chuyển sang Đã gỡ; tin Nháp, Chờ duyệt, Đã đóng và Hết hạn giữ nguyên trạng thái. Mở khóa không tự đăng lại tin đã gỡ.
- NTD chỉ được gửi tin để duyệt khi hồ sơ công ty đã được xác minh. Tin gửi duyệt cần xác nhận; tin Nháp được sửa/xóa, tin Đã đăng chỉ được đóng.
- Hệ thống tự chấm điểm rủi ro theo bốn dấu hiệu UC30: từ khóa (+50), liên hệ ngoài nền tảng (+25), lương vượt ngưỡng (+20), tài khoản mới dưới 7 ngày (+15); tổng tối đa 100. Điểm 0–24 là Thấp, 25–49 là Trung bình, từ 50 là Cao.
- Từ khóa được so khớp không phân biệt hoa/thường và dấu tiếng Việt trong tiêu đề, mô tả, yêu cầu và quyền lợi.
- Điểm rủi ro chỉ hỗ trợ ưu tiên kiểm duyệt; Admin vẫn quyết định duyệt hoặc từ chối.
- Ngưỡng lương bất thường: Thực tập trên 10 triệu, Fresher trên 25 triệu và Part-time trên 15 triệu VND/tháng.
- Dữ liệu công ty/người mẫu là hư cấu. Bộ demo có 13 tin đang đăng, một tin chờ duyệt, bốn ứng viên, một công ty NTD đang chờ xác minh cùng minh chứng và hai báo cáo mẫu cho tin chờ duyệt.
- Phase 3 lưu hồ sơ ứng viên gồm kỹ năng, học vấn, kinh nghiệm và hồ sơ chuyên môn trong localStorage.
- Đề xuất việc làm so khớp kỹ năng hồ sơ với kỹ năng tin tuyển dụng và liệt kê khoảng cách kỹ năng.
- Ứng viên chỉ được rút đơn khi trạng thái Đã nộp hoặc Đang xem xét.
- Phase 4 mô phỏng đăng ký, kích hoạt, quên mật khẩu, báo cáo, khóa tài khoản, danh mục, nhật ký và sao lưu khôi phục hoàn toàn phía frontend.
- Báo cáo trùng của cùng ứng viên trên cùng tin bị chặn và hiển thị thời điểm báo cáo đầu tiên. Hàng đợi Admin gom theo tin, ưu tiên tin có ít nhất ba báo cáo chưa xử lý, rồi theo số báo cáo và thời điểm sớm nhất.
- Gỡ tin cần lý do 10–500 ký tự; thao tác này gỡ tin và xử lý mọi báo cáo chưa xử lý trên tin, đồng thời thông báo NTD, người báo cáo và ứng viên có hồ sơ chưa kết thúc. Tin Đã đóng, Hết hạn hoặc Đã gỡ chỉ cho xử lý báo cáo, không có hành động gỡ.
- Báo cáo chỉ có thể ở trạng thái Chưa xử lý hoặc Đã xử lý; kết quả xử lý và người báo cáo được giữ trong lịch sử. Thông tin người báo cáo hiển thị dưới dạng mã tài khoản trong màn Admin, không gửi cho NTD.
- Sao lưu xuất file JSON và khôi phục đọc file JSON từ máy người dùng.
- Thời gian hiển thị giả định GMT+7.
- Các use case ngoài Phase 1 được thể hiện bằng route placeholder hoặc chưa kích hoạt trong dữ liệu.

## Phase 2 assumptions

- Hồ sơ có thể lưu dạng nháp khi còn thiếu trường bắt buộc; chỉ hồ sơ đủ họ tên, trường, chuyên ngành, thời điểm tốt nghiệp, ít nhất một kỹ năng và CV mới được ứng tuyển. Họ tên, SĐT sai định dạng và GPA ngoài 0–4 không được lưu.
- CV nhận tệp có phần mở rộng `.pdf`, chữ ký `%PDF-` và kích thước không quá 5 MB. Mock lưu tên CV, không giữ nội dung tệp trong localStorage.
- Điểm phù hợp giả lập bằng `20 + round(80 × số kỹ năng khớp / tổng kỹ năng của tin)`, nằm trong 20–100; mọi kỹ năng trong tin được xem là bắt buộc do dữ liệu mock chưa phân biệt kỹ năng ưu tiên. Gợi ý loại tin đã ứng tuyển, tin đóng/hết hạn, sắp điểm giảm dần và hiển thị tối đa 20 tin, ba tin mỗi trang.
- Phỏng vấn yêu cầu thời gian tương lai; trực tiếp cần địa điểm, trực tuyến cần URL HTTP(S). Từ chối có lý do mặc định "Chưa phù hợp kỹ năng"; NTD có thể chọn lý do khác, và ghi chú "Khác" cần 10–500 ký tự.
- Lịch sử đơn lưu trạng thái, người thực hiện, thời điểm và ghi chú; lịch phỏng vấn, thư giới thiệu và thông tin hồ sơ cơ bản được lưu cùng đơn. Bản chụp CV hiện lưu tên tệp, không lưu bytes của CV.
