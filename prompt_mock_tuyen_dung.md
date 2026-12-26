<vai_tro>
Bạn là kỹ sư frontend kiêm nhà thiết kế UX/UI giàu kinh nghiệm. Nhiệm vụ của bạn là dựng BẢN MOCK cho đồ án tốt nghiệp dưới đây.
</vai_tro>

<boi_canh>
Đề tài: "Xây dựng nền tảng tuyển dụng dành cho thực tập sinh và sinh viên mới ra trường, tích hợp kiểm duyệt tin tuyển dụng và gợi ý việc làm". Đồ án do một sinh viên thực hiện.

Bốn vấn đề cần giải quyết: (1) sinh viên khó xác định vị trí phù hợp vì gần như chưa có kinh nghiệm; (2) không biết mình thiếu kỹ năng gì; (3) không biết hồ sơ ứng tuyển đang ở đâu, vì sao bị từ chối; (4) dễ gặp tin lừa đảo.

Mục đích của bản mock: bấm qua lại được mọi chức năng để xem và góp ý luồng nghiệp vụ, giao diện trước khi làm hệ thống thật.
</boi_canh>

<nguyen_tac>
1. Tài liệu đồ án (file .docx, nếu được đính kèm) và prompt này là nguồn yêu cầu duy nhất. Không tự ý thêm, bớt hay đổi nghiệp vụ, tên trạng thái, ràng buộc dữ liệu.
2. Mục <quyet_dinh_da_chot> được ưu tiên hơn tài liệu gốc.
3. Gặp chỗ chưa rõ hoặc mâu thuẫn làm thay đổi luồng nghiệp vụ: hỏi tôi trước khi làm phần đó.
4. Với chi tiết nhỏ mà tài liệu không nêu (bố cục, nhãn nút, công thức giả lập...): chọn phương án đơn giản nhất, gắn nhãn "Giả định" trên màn hình liên quan và ghi vào file ASSUMPTIONS.md.
5. Không làm tính năng ngoài phạm vi (xem <pham_vi>).
</nguyen_tac>

<quyet_dinh_da_chot>
- Mock là web bấm qua lại được, dùng dữ liệu giả, KHÔNG có backend, không có cơ sở dữ liệu, không gọi API ngoài.
- Công nghệ: React (Vite) + TypeScript. Chưa dùng NestJS, PostgreSQL, Docker.
- Làm đủ use case UC01–UC30. Use case chưa có đặc tả chi tiết thì làm tối giản, dựa trên quy tắc và bảng dữ liệu đã có, gắn nhãn "Giả định".
- Chưa có tên nền tảng, màu sắc hay giao diện mẫu: bạn đề xuất và chờ tôi duyệt.
- Use case "Báo cáo tin tuyển dụng vi phạm" là UC15 (bảng ở mục 2.3.7 ghi nhầm "UC12").
- UC24, khi tin được báo cáo đã đóng hoặc hết hạn: chỉ cho "Đóng báo cáo" hoặc "Khóa tài khoản". Khóa tài khoản thì tin đó GIỮ NGUYÊN trạng thái, các báo cáo chuyển "Đã xử lý"; các tin khác đang "Đã đăng" của nhà tuyển dụng vẫn chuyển "Đã gỡ" theo BR20.
- Email xuất hiện trong nội dung tin được tính là "kênh liên hệ ngoài nền tảng".
- Ngưỡng hỗ trợ/lương bất thường dùng tạm cho mock (không phải số liệu khảo sát): Thực tập trên 10 triệu, Fresher trên 25 triệu, Bán thời gian trên 15 triệu VND/tháng. Admin sửa được.
- Tin có mức rủi ro "Chưa đánh giá" được xếp ngang mức "Trung bình" trong hàng đợi duyệt.
</quyet_dinh_da_chot>

<pham_vi>
Trong phạm vi: web tiếng Việt hiển thị tốt trên máy tính và điện thoại; tài khoản, hồ sơ ứng viên, công ty, tin tuyển dụng, hồ sơ ứng tuyển; tìm kiếm, lọc, gợi ý, phân tích khoảng cách kỹ năng; xác minh công ty, duyệt tin, báo cáo vi phạm, thông báo, thống kê, nhật ký. Ba loại hình: Thực tập, Fresher, Bán thời gian.

Ngoài phạm vi: app di động native; thanh toán; nhắn tin/gọi video; nhà tuyển dụng chủ động tìm ứng viên; sửa tin đã đăng; đặt lịch phỏng vấn tự động; người dùng tự xóa tài khoản; đa ngôn ngữ; đăng nhập mạng xã hội; lộ trình học kỹ năng.
</pham_vi>

<vai_tro_nguoi_dung>
- Khách: xem, tìm việc, đăng ký, đăng nhập, khôi phục mật khẩu.
- Người đã đăng nhập (cả 3 vai trò): đăng xuất, đổi mật khẩu, xem thông báo.
- Ứng viên: thực tập sinh, sinh viên mới ra trường.
- Nhà tuyển dụng (NTD): đại diện đúng một công ty.
- Quản trị viên (Admin): tài khoản tạo sẵn, không đăng ký công khai.
</vai_tro_nguoi_dung>

<danh_sach_use_case>
UC01 Đăng ký · UC02 Đăng nhập · UC03 Đăng xuất · UC04 Khôi phục mật khẩu · UC05 Đổi mật khẩu · UC06 Tìm và lọc việc · UC07 Xem chi tiết tin · UC08 Quản lý hồ sơ (08.1 thông tin cá nhân, học vấn; 08.2 kỹ năng; 08.3 dự án, chứng chỉ; 08.4 mong muốn việc làm; 08.5 CV) · UC09 Gợi ý việc làm · UC10 Phân tích khoảng cách kỹ năng (mở rộng từ UC07) · UC11 Lưu/bỏ lưu tin · UC12 Ứng tuyển · UC13 Theo dõi trạng thái ứng tuyển · UC14 Rút hồ sơ · UC15 Báo cáo tin vi phạm · UC16 Xem thông báo · UC17 Thông tin công ty và gửi xác minh · UC18 Quản lý tin (18.1 tạo nháp; 18.2 sửa; 18.3 gửi duyệt; 18.4 đóng; 18.5 xóa nháp) · UC19 Danh sách hồ sơ ứng tuyển · UC20 Cập nhật trạng thái hồ sơ (20.1 xem xét; 20.2 mời phỏng vấn; 20.3 đề nghị nhận việc; 20.4 từ chối) · UC21 Thống kê tuyển dụng · UC22 Xác minh công ty · UC23 Duyệt tin · UC24 Xử lý báo cáo · UC25 Quản lý tài khoản (có thể mở từ UC24 để khóa NTD) · UC26 Danh mục và tham số · UC27 Thống kê hệ thống · UC28 Nhật ký hoạt động · UC29 Gửi thông báo (hệ thống) · UC30 Đánh giá rủi ro tin (hệ thống, gọi từ UC18.3).

UC20, UC22, UC23, UC24 luôn gọi UC29.
</danh_sach_use_case>

<vong_doi_trang_thai>
Chỉ hiển thị các hành động hợp lệ với trạng thái hiện tại.

Tin tuyển dụng:
- Nháp → Chờ duyệt (NTD gửi) | bị xóa (NTD)
- Chờ duyệt → Đã đăng | Bị từ chối, kèm lý do (Admin)
- Bị từ chối → Chờ duyệt (NTD sửa và gửi lại)
- Đã đăng → Đã đóng (NTD) | Hết hạn (hệ thống, khi quá hạn nộp) | Đã gỡ (Admin qua UC24, hoặc khóa NTD)
- Đã đóng, Hết hạn, Đã gỡ là trạng thái kết thúc.

Hồ sơ ứng tuyển:
- Đã nộp → Đang xem xét → Phỏng vấn → Đề nghị nhận việc (NTD, không nhảy bậc)
- Đã nộp / Đang xem xét / Phỏng vấn → Bị từ chối (NTD)
- Đã nộp / Đang xem xét / Phỏng vấn / Đề nghị nhận việc → Đã rút (ứng viên; rút ở bước đề nghị nghĩa là từ chối đề nghị)
- Bị từ chối, Đã rút là trạng thái kết thúc. Sau đề nghị, hệ thống giữ trạng thái "Đề nghị nhận việc".

Xác minh công ty: Chưa xác minh → Chờ xác minh → Đã xác minh | Bị từ chối; Bị từ chối → Chờ xác minh khi sửa và gửi lại.

Báo cáo vi phạm: Chưa xử lý → Đã xử lý (kết quả: Đã gỡ tin | Không vi phạm).

Tài khoản: Chờ kích hoạt → Hoạt động; Admin khóa và mở khóa.
</vong_doi_trang_thai>

<quy_tac_nghiep_vu>
BR01 Một email một tài khoản; một tài khoản đúng một vai trò (Ứng viên hoặc NTD); Admin tạo sẵn; một tài khoản NTD gắn đúng một công ty.
BR02 Mật khẩu tối thiểu 8 ký tự, có ít nhất 1 chữ cái và 1 chữ số.
BR03 Được ứng tuyển khi hồ sơ có: họ tên, trường, chuyên ngành, thời điểm tốt nghiệp, ít nhất 1 kỹ năng, ít nhất 1 CV.
BR04 CV là PDF, tối đa 5 MB; tối đa 3 CV, một CV mặc định.
BR05 Chỉ tin Đã đăng còn hạn mới hiển thị công khai và nhận hồ sơ. Người đã ứng tuyển vẫn xem được (chỉ đọc) tin đó từ hồ sơ của mình.
BR06 Mỗi ứng viên nộp một hồ sơ cho một tin, kể cả khi đã rút hoặc bị từ chối.
BR07 Hồ sơ ứng tuyển lưu bản chụp CV và nội dung hồ sơ lúc nộp; sửa hồ sơ hay xóa CV sau đó không ảnh hưởng.
BR08 NTD chỉ xem hồ sơ của người đã ứng tuyển vào tin của mình; không tìm kiếm ứng viên.
BR09 Hồ sơ chuyển trạng thái tuần tự theo vòng đời; không nhảy bậc.
BR10 Từ chối hồ sơ bắt buộc có lý do: Chưa phù hợp kỹ năng / Đã đủ chỉ tiêu / Không đáp ứng yêu cầu / Khác (chọn Khác thì ghi chú 10–500 ký tự). Mời phỏng vấn bắt buộc có thời gian và hình thức.
BR11 Chỉ công ty Đã xác minh mới gửi duyệt tin. Sau xác minh, tên công ty và mã số thuế bị khóa, muốn đổi phải liên hệ Admin.
BR12 Chỉ sửa tin Nháp hoặc Bị từ chối; chỉ xóa tin Nháp; tin Đã đăng không sửa, chỉ đóng.
BR13 Mọi tin phải được Admin duyệt thủ công. Đánh giá rủi ro chỉ xếp ưu tiên, không tự duyệt hay từ chối.
BR14 Hạn nộp từ ngày kế tiếp ngày gửi duyệt đến tối đa 90 ngày sau ngày gửi.
BR15 Lý do bắt buộc 10–500 ký tự khi: từ chối tin, từ chối xác minh, gỡ tin.
BR16 Ghi nhật ký (người thực hiện, hành động, đối tượng, dữ liệu trước và sau, thời điểm) cho: gửi, duyệt, từ chối, gỡ tin; xác minh công ty; đổi trạng thái hồ sơ; khóa/mở khóa tài khoản; thay đổi danh mục.
BR17 Thông báo trong ứng dụng luôn được tạo; email gửi bất đồng bộ, thử lại tối đa 3 lần; lỗi email không làm hỏng thao tác chính.
BR18 Gợi ý chỉ lấy tin Đã đăng còn hạn, bỏ tin đã ứng tuyển, lọc theo loại hình mong muốn nếu có; điểm 0–100; tối đa 20 tin có điểm không thấp hơn ngưỡng (mặc định 20).
BR19 Danh sách tin phân trang 10 tin/trang.
BR20 Khóa tài khoản NTD thì mọi tin Đã đăng của NTD đó chuyển Đã gỡ.
BR21 Mỗi ứng viên báo cáo một lần cho mỗi tin; tin có từ 3 báo cáo chưa xử lý được đánh dấu ưu tiên cao (không tự gỡ).
BR22 Danh tính người báo cáo chỉ Admin thấy, NTD không thấy.
</quy_tac_nghiep_vu>

<dac_ta_chi_tiet>

## UC01 Đăng ký
Trường: Vai trò (Ứng viên/NTD); Họ tên 2–100; Email đúng định dạng, ≤255, chưa tồn tại; Mật khẩu (BR02); Xác nhận mật khẩu trùng khớp; Tên công ty 2–200 (bắt buộc nếu là NTD); Đồng ý điều khoản và chính sách dữ liệu cá nhân. Tất cả bắt buộc.
Tạo tài khoản Chờ kích hoạt (Ứng viên: hồ sơ rỗng; NTD: công ty Chưa xác minh) → gửi liên kết xác thực hiệu lực 24 giờ → mở liên kết → Hoạt động → chuyển trang Đăng nhập.
Ngoại lệ: lỗi từng trường, giữ dữ liệu; "Email đã được sử dụng"; gửi email lỗi thì giữ tài khoản và có nút "Gửi lại email xác thực"; liên kết hết hạn/không hợp lệ thì gửi lại, liên kết cũ bị vô hiệu. Tài khoản chưa xác thực không đăng nhập được.

## UC06 Tìm và lọc việc (Khách, Ứng viên)
Mặc định: tin Đã đăng còn hạn, mới nhất trước, 10 tin/trang.
Bộ lọc: loại hình, địa điểm, hình thức làm việc, lĩnh vực, kỹ năng, yêu cầu kinh nghiệm, mức hỗ trợ/lương. AND giữa các nhóm, OR trong cùng nhóm.
Sắp xếp: Mới nhất; Hạn nộp gần nhất; Liên quan nhất (chỉ khi có từ khóa).
Từ khóa: bỏ khoảng trắng thừa, không phân biệt hoa/thường và dấu tiếng Việt; dài hơn 100 ký tự thì báo lỗi.
Kết quả: tổng số, tiêu đề, công ty, loại hình, địa điểm, mức hỗ trợ/lương, hạn nộp.
Rỗng: "Không tìm thấy việc làm phù hợp" và gợi ý bỏ bớt bộ lọc.

## UC08 Hồ sơ ứng viên
Năm phần, có chỉ báo đạt/chưa đạt BR03 và danh sách mục thiếu; có Lưu và Hủy; lỗi hiển thị từng trường, giữ dữ liệu.
- Cá nhân, học vấn: Họ tên* 2–100; SĐT Việt Nam hợp lệ; Trường* 2–200; Chuyên ngành* (chọn từ danh mục lĩnh vực); Tháng/năm tốt nghiệp* (dự kiến hoặc thực tế); GPA 0.00–4.00.
- Kỹ năng: chỉ chọn từ danh mục, mức Cơ bản/Khá/Tốt, tối đa 30, không trùng.
- Dự án (≤20): tên* ≤150; mô tả ≤1000; liên kết là URL hợp lệ. Chứng chỉ (≤20): tên, tổ chức cấp, năm cấp.
- Mong muốn: chọn nhiều loại hình, lĩnh vực, địa điểm, hình thức làm việc.
- CV: theo BR04; đủ 3 CV thì yêu cầu xóa bớt; đặt mặc định; xóa.
Lưu xong thì đánh dấu danh sách gợi ý cần tính lại.

## UC09 "Việc làm dành cho bạn"
Hồ sơ chưa có kỹ năng: thông báo và dẫn tới UC08.
Mỗi tin hiển thị điểm 0–100, kỹ năng khớp, kỹ năng thiếu, lời nhắc "điểm chỉ mang tính tham khảo". Sắp giảm dần, theo BR18.
Tính lỗi hoặc quá 5 giây: hiện danh sách đã lưu gần nhất kèm thời điểm; nếu chưa có thì hiện tin mới nhất theo loại hình mong muốn (không điểm) và nêu lý do.
Không tin nào đạt ngưỡng: thông báo, gợi ý mở rộng mong muốn hoặc tìm thủ công.
Công thức điểm: dựa trên độ tương đồng nội dung hồ sơ–tin và tỷ lệ kỹ năng yêu cầu được đáp ứng. Tài liệu chưa cho trọng số: viết một hàm giả lập đơn giản, cố định kết quả với cùng đầu vào, ghi công thức vào ASSUMPTIONS.md.

## UC10 Phân tích mức phù hợp
Nút "Phân tích mức phù hợp" ở trang chi tiết tin. Dùng CÙNG hàm điểm với UC09.
Hiển thị: Đã đáp ứng; Còn thiếu (Bắt buộc trước, Ưu tiên sau); tỷ lệ đáp ứng từng nhóm; điểm; thông tin tham khảo (lĩnh vực, loại hình, địa điểm); liên kết "Cập nhật kỹ năng" và "Ứng tuyển"; lời nhắc điểm tham khảo.
Ngoại lệ: chưa có kỹ năng → dẫn UC08; tin hết nhận hồ sơ → "Tin không còn nhận hồ sơ"; lỗi tính toán → cho thử lại.

## UC12 Ứng tuyển
Điều kiện: ứng viên đã đăng nhập, đạt BR03, tin Đã đăng còn hạn, chưa ứng tuyển.
Form: chọn CV (sẵn CV mặc định), thư giới thiệu không bắt buộc ≤2000, tóm tắt hồ sơ sẽ gửi, nút "Gửi hồ sơ". Kiểm tra lại điều kiện khi gửi.
Gửi xong: trạng thái Đã nộp, lưu bản chụp, ghi lịch sử, thông báo NTD, hiện liên kết "Theo dõi hồ sơ".
Ngoại lệ: chưa đăng nhập → đăng nhập rồi quay lại tin; NTD/Admin không thấy nút; thiếu hồ sơ → liệt kê mục thiếu và liên kết UC08; đã ứng tuyển → hiện trạng thái và liên kết UC13; tin vừa đóng → "Tin không còn nhận hồ sơ"; nhấn đúp chỉ tạo một hồ sơ.

## UC15 Báo cáo tin
Lý do*: Thu phí/đặt cọc từ ứng viên; Nghi ngờ lừa đảo; Thông tin sai lệch; Nội dung không phù hợp; Khác. Mô tả ≤1000 (bắt buộc 10–1000 nếu chọn Khác).
Ngoại lệ: chưa đăng nhập → đăng nhập rồi quay lại; "Tin không còn hiển thị"; "Bạn đã báo cáo tin này" kèm thời điểm.

## Dữ liệu tin tuyển dụng (UC18)
Lưu nháp được phép thiếu trường; ràng buộc chỉ áp dụng khi gửi duyệt.
- Tiêu đề* 10–150
- Loại hình*: Thực tập/Fresher/Bán thời gian
- Lĩnh vực phù hợp*: 1–3 từ danh mục
- Mô tả công việc* 50–5000
- Yêu cầu ứng viên* 30–3000
- Kỹ năng yêu cầu*: 1–15 từ danh mục, mỗi kỹ năng Bắt buộc hoặc Ưu tiên
- Yêu cầu kinh nghiệm*: Không yêu cầu / Dưới 1 năm
- Hình thức làm việc*: Tại văn phòng / Từ xa / Kết hợp
- Địa điểm: tỉnh/thành từ danh mục (bắt buộc trừ khi Từ xa)
- Mức hỗ trợ/lương*: Không có / Thỏa thuận / khoảng min–max VND/tháng (0 ≤ min ≤ max)
- Số lượng tuyển* 1–100
- Hạn nộp* theo BR14
- Quyền lợi ≤2000

## UC18.3 Gửi duyệt
Kiểm tra công ty đã xác minh (nếu chưa: chặn, hiện trạng thái và liên kết UC17) → kiểm tra trường → hộp xác nhận nêu rõ không sửa được khi đang chờ duyệt (Hủy thì không đổi gì) → UC30 → Chờ duyệt, lưu thời điểm và kết quả rủi ro, ghi nhật ký, thông báo NTD. UC30 lỗi vẫn chuyển Chờ duyệt với "Chưa đánh giá".

## UC30 Đánh giá rủi ro (viết logic thật ở frontend)
Chuẩn hóa tiêu đề, mô tả, yêu cầu, quyền lợi (chữ thường, bỏ dấu). Cộng trọng số dấu hiệu khớp, tối đa 100:
1. Có từ khóa trong danh mục rủi ro (ví dụ: thu phí, đặt cọc, phí hồ sơ, cam kết thu nhập): 50
2. Có số điện thoại, email, liên kết, tài khoản mạng xã hội hoặc nhóm chat: 25
3. Lương tối đa vượt ngưỡng theo loại hình: 20
4. Tài khoản NTD đăng ký dưới 7 ngày: 15
Mức: dưới 25 = Thấp; 25–49 = Trung bình; từ 50 = Cao. Lưu cả bằng chứng (từ khóa, trường chứa, đoạn khớp). Danh mục từ khóa rỗng thì bỏ qua dấu hiệu 1.
Kết quả CHỈ Admin thấy, không hiển thị cho ứng viên hay NTD.

## UC20 Xử lý hồ sơ
Điều kiện: hồ sơ thuộc tin của mình, chưa kết thúc, tin không ở trạng thái Đã gỡ. Màn hình gồm bản chụp hồ sơ, CV, thư giới thiệu, lịch sử trạng thái, các hành động hợp lệ.
- Bắt đầu xem xét: chỉ cần xác nhận.
- Mời phỏng vấn: thời gian* (không ở quá khứ); hình thức* Trực tiếp (địa điểm bắt buộc) hoặc Trực tuyến (liên kết bắt buộc); ghi chú.
- Đề nghị nhận việc: nội dung không bắt buộc, ≤1000.
- Từ chối: lý do theo BR10.
Nếu trạng thái đã đổi từ lúc mở: "Trạng thái hồ sơ đã thay đổi", tải lại, không cập nhật.
Mỗi lần đổi: ghi lịch sử (người, thời điểm, ghi chú), nhật ký, thông báo ứng viên.

## UC17 và UC22 Xác minh công ty
Trường: Tên công ty* 2–200; Mã số thuế* 10 hoặc 13 chữ số; Email công ty*; Website (URL); Địa chỉ* ≤300; Mô tả* 30–2000; Minh chứng* 1–3 tệp PDF/JPG/PNG, mỗi tệp ≤5 MB.
Admin: danh sách Chờ xác minh, gửi sớm nhất lên trước; xem thông tin, xem trực tiếp minh chứng, họ tên/email/ngày đăng ký của NTD, gợi ý đối chiếu tên miền email với website (chỉ tham khảo).
"Xác minh" hoặc "Từ chối" (lý do theo BR15); thông báo NTD.
Ngoại lệ: "Không có yêu cầu chờ xác minh"; tệp không mở được (vẫn từ chối được); "Yêu cầu đã được xử lý".

## UC23 Duyệt tin
Hàng đợi: rủi ro giảm dần, rồi thời điểm gửi tăng dần; lọc theo mức rủi ro.
Chi tiết: toàn bộ tin, công ty và minh chứng, mức rủi ro và dấu hiệu, lịch sử NTD (số tin đã đăng, bị từ chối, bị gỡ).
Duyệt → Đã đăng, xuất hiện trong tìm kiếm và gợi ý. Từ chối → lý do theo BR15.
Quá hạn nộp: chặn Duyệt, gợi ý lý do "Quá hạn nộp hồ sơ". Rỗng: "Không có tin chờ duyệt". Trùng xử lý: "Tin đã được xử lý".

## UC24 Xử lý báo cáo
Gom theo tin; ưu tiên cao trước, rồi số báo cáo giảm dần, rồi báo cáo sớm nhất.
Chi tiết: nội dung và trạng thái tin, công ty và NTD, số tin từng bị từ chối/gỡ, mức rủi ro lúc gửi duyệt, danh sách báo cáo (lý do, mô tả, thời điểm, người báo cáo).
Hành động:
- Gỡ tin (lý do theo BR15): tin → Đã gỡ; báo cáo → Đã xử lý (Đã gỡ tin); thông báo NTD (kèm lý do), người báo cáo, ứng viên có hồ sơ chưa kết thúc trên tin.
- Đóng báo cáo, không gỡ tin: ghi chú ≤500 không bắt buộc; kết quả Không vi phạm; bỏ dấu ưu tiên; thông báo người báo cáo.
- Gỡ tin và khóa tài khoản: gỡ như trên rồi khóa NTD (BR20).
- Tin đã đóng/hết hạn: theo <quyet_dinh_da_chot>.
Ngoại lệ: "Không có báo cáo cần xử lý"; "Báo cáo đã được xử lý".

## UC26 Danh mục và tham số
Nhóm: Kỹ năng; Lĩnh vực/chuyên ngành; Từ khóa rủi ro; Tham số hệ thống.
Thêm, sửa, vô hiệu hóa (không xóa cứng; dữ liệu cũ giữ nguyên); không cho trùng; ghi nhật ký giá trị trước/sau.
Tham số (mặc định, khoảng hợp lệ): ngưỡng điểm gợi ý 20 (0–100); số báo cáo để ưu tiên cao 3 (2–20); trọng số rủi ro 50/25/20/15 (0–100); ngưỡng Trung bình/Cao 25/50 (0–100); số ngày coi là tài khoản mới 7 (1–30); ngưỡng lương bất thường theo <quyet_dinh_da_chot>.
Đổi tham số gợi ý thì tính lại gợi ý; đổi tham số rủi ro không tính lại tin đã đánh giá.
</dac_ta_chi_tiet>

<use_case_chua_co_dac_ta>
Làm tối giản, chỉ dựa trên các gợi ý sau, gắn nhãn "Giả định":
- UC02: email + mật khẩu; khóa đăng nhập 15 phút sau 5 lần sai liên tiếp; chưa xác thực thì không vào được.
- UC03: đăng xuất. UC04: nhập email, liên kết giả lập, đặt mật khẩu mới theo BR02. UC05: đổi mật khẩu theo BR02.
- UC07: hiển thị các trường của tin và tên công ty; nút theo vai trò (Phân tích mức phù hợp, Ứng tuyển, Lưu, Báo cáo tin này).
- UC11: lưu/bỏ lưu và danh sách tin đã lưu.
- UC13: danh sách hồ sơ đã nộp, trạng thái, lịch sử, lý do từ chối, thông tin phỏng vấn.
- UC14: rút hồ sơ có xác nhận, theo vòng đời và BR06.
- UC16: chuông thông báo và trang danh sách thông báo.
- UC18.1, 18.2, 18.4, 18.5: theo BR12; trang "Tin của tôi" hiển thị trạng thái và lý do từ chối.
- UC19: danh sách hồ sơ theo tin của mình (BR08).
- UC21, UC27: tài liệu CHƯA nêu chỉ số. Chỉ đếm theo trạng thái từ dữ liệu sẵn có (tin, hồ sơ; với Admin thêm tài khoản, công ty, báo cáo). Liệt kê các chỉ số đã chọn để tôi duyệt.
- UC25: danh sách tài khoản, khóa/mở khóa, ghi nhật ký; khóa NTD áp dụng BR20. Mở khóa không khôi phục tin đã gỡ vì Đã gỡ là trạng thái kết thúc.
- UC28: danh sách nhật ký theo các trường của BR16, chỉ đọc.
</use_case_chua_co_dac_ta>

<yeu_cau_giao_dien>
- Toàn bộ tiếng Việt, dùng đúng tên trạng thái ở trên.
- Responsive từ 360 px; chạy trên Chrome, Edge, Firefox, Safari bản gần đây.
- Thông báo lỗi nêu rõ trường nào và cách sửa.
- Hiển thị thời gian theo GMT+7.
- Gợi ý luôn kèm lý do (kỹ năng khớp/thiếu); đánh giá rủi ro luôn kèm dấu hiệu; quyết định cuối do con người.
- Có trạng thái rỗng, đang tải, lỗi; hộp xác nhận cho hành động không hoàn tác.
- Chặn truy cập trang theo vai trò và quyền sở hữu.
- Phong cách: hiện đại, rõ ràng, hợp với sinh viên. Trước khi code, đề xuất 2–3 phương án tên nền tảng và bảng màu để tôi chọn.
</yeu_cau_giao_dien>

<yeu_cau_ky_thuat>
- React + Vite + TypeScript; có định tuyến. Thư viện UI do bạn chọn, nêu rõ lý do ngắn gọn.
- Tách lớp dữ liệu giả thành các hàm "service" riêng, để sau này thay bằng REST API mà ít phải sửa giao diện.
- Dữ liệu lưu trong localStorage để giữ sau khi tải lại trang (nếu môi trường của bạn không hỗ trợ thì giữ trong bộ nhớ và báo tôi).
- Không gửi email thật, không tải tệp lên máy chủ. Vẫn kiểm tra loại tệp thực tế (không chỉ đuôi tệp) và dung lượng.
- Tin quá hạn tự chuyển Hết hạn khi ứng dụng tải dữ liệu.
</yeu_cau_ky_thuat>

<ho_tro_demo>
Đây là công cụ phục vụ trình diễn, không thuộc nghiệp vụ; đặt trong một bảng "Demo" tách biệt:
- Đăng nhập nhanh bằng tài khoản mẫu của từng vai trò; nút đặt lại dữ liệu.
- Hộp thư giả lập (liên kết xác thực, khôi phục mật khẩu, email thông báo).
- Công tắc giả lập lỗi: gửi email, tính gợi ý, phân tích kỹ năng, đánh giá rủi ro.
- Cách tạo tình huống xung đột (UC20, 22, 23, 24), ví dụ mở hai tab.

Dữ liệu mẫu (công ty và người đều hư cấu): đủ mọi trạng thái của tin, hồ sơ, công ty; hơn 20 tin đang đăng để thử phân trang và gợi ý; tin ở cả ba mức rủi ro và "Chưa đánh giá"; một tin có từ 3 báo cáo; một ứng viên đủ BR03 và một chưa đủ.
</ho_tro_demo>

<cach_lam_viec>
Chia 4 giai đoạn. Xong mỗi giai đoạn thì dừng, tóm tắt đã làm gì, liệt kê giả định và câu hỏi, rồi chờ tôi xác nhận.
0. Trước khi code: xác nhận đã hiểu (ngắn gọn), đề xuất tên và màu, sơ đồ màn hình, câu hỏi nếu có.
1. Khung dự án, dữ liệu mẫu, tài khoản (UC01–05), thông báo (UC16, 29), tìm và xem tin (UC06, 07).
2. Ứng viên: UC08–15.
3. Nhà tuyển dụng: UC17–21 và UC30.
4. Quản trị viên: UC22–28; chạy lại 3 quy trình đầu-cuối.

Ba quy trình phải demo được trọn vẹn:
A. NTD đăng ký → xác thực → gửi xác minh → Admin xác minh → NTD tạo nháp, gửi duyệt → Admin duyệt → tin hiển thị công khai.
B. Ứng viên hoàn thiện hồ sơ → tìm việc/xem gợi ý → phân tích kỹ năng → ứng tuyển → NTD xử lý → ứng viên theo dõi hoặc rút.
C. Ứng viên báo cáo → Admin bỏ qua, gỡ tin, hoặc gỡ và khóa → các bên nhận thông báo.
</cach_lam_viec>

<san_pham_ban_giao>
- Mã nguồn chạy được bằng `npm install` và `npm run dev`, không lỗi TypeScript khi build.
- README.md: cách chạy, tài khoản mẫu, cách demo 3 quy trình.
- ASSUMPTIONS.md: mọi giả định và câu hỏi còn mở.
- Bảng đối chiếu UC01–UC30 → màn hình → trạng thái (đã làm / giả định / chưa làm). Chỉ ghi "đã làm" khi bạn đã kiểm tra thực tế.

Các điểm tài liệu chưa quy định, hãy đưa vào câu hỏi còn mở (đừng âm thầm quyết định): nhãn kết quả báo cáo khi chỉ khóa tài khoản; số phận tin "Chờ duyệt" của NTD bị khóa.
</san_pham_ban_giao>

Hãy bắt đầu từ giai đoạn 0.
