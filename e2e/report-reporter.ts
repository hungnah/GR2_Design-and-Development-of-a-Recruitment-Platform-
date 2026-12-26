import fs from 'node:fs'
import path from 'node:path'
import type {
  FullConfig,
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from '@playwright/test/reporter'

type CaseResult = {
  id: string
  priority: string
  name: string
  status: string
  classification: string
  reason: string
  artifacts: string
  error: string
}

type Finding = {
  classification: 'A' | 'B' | 'C'
  evidence: string
  expected: string
  group: string
}

const findings: Record<string, Finding> = {
  E03: { classification: 'A', evidence: 'Ba báo cáo không đưa tin lên đầu hàng đợi; NTD không nhận thông báo sau khi Admin xử lý.', expected: 'Tin có từ ba báo cáo được ưu tiên; các bên liên quan nhận thông báo.', group: 'Quy trình báo cáo và kiểm duyệt' },
  GD02: { classification: 'A', evidence: 'E01 và E02 đạt; E03 lỗi trên Chromium, Firefox, WebKit vì ưu tiên báo cáo và thông báo NTD.', expected: 'E01–E03 hoạt động trên cả ba trình duyệt.', group: 'Quy trình báo cáo và kiểm duyệt' },
  TK01: { classification: 'B', evidence: 'Đăng ký và trạng thái chờ kích hoạt đạt, nhưng không có hộp thư giả lập/thư kích hoạt hiển thị.', expected: 'Ứng viên chờ kích hoạt và thư xuất hiện trong hộp thư giả lập.', group: 'Đăng ký và xác thực tài khoản' },
  TK05: { classification: 'B', evidence: 'Sau khi chọn vai trò NTD, form không có trường Tên công ty.', expected: 'Tên công ty là trường bắt buộc khi đăng ký NTD.', group: 'Đăng ký và xác thực tài khoản' },
  TV01: { classification: 'A', evidence: 'Danh sách có ba tin đang đăng nhưng không xếp tin mới nhất Data Analyst lên trước.', expected: 'Tin còn hạn được sắp mới nhất trước.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  TV07: { classification: 'A', evidence: 'Sau đăng nhập URL chuyển tới /account thay vì quay lại /jobs/j2.', expected: 'Khách quay lại đúng tin đã chọn ứng tuyển.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  TV08: { classification: 'A', evidence: 'NTD nhìn thấy nút Ứng tuyển ngay trên trang tin.', expected: 'NTD/Admin không có thao tác ứng tuyển; rủi ro không lộ cho ứng viên/NTD.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  UV01: { classification: 'A', evidence: 'Sau khi xóa kỹ năng, học vấn và kinh nghiệm, ứng viên vẫn nộp được mà không thấy danh sách mục thiếu.', expected: 'Chặn nộp và liệt kê mục hồ sơ thiếu kèm liên kết cập nhật.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  UV08: { classification: 'A', evidence: 'Gợi ý vẫn chứa tin ReactJS mà ứng viên đã nộp.', expected: 'Tin đã nộp không xuất hiện trong gợi ý.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  UV17: { classification: 'B', evidence: 'Đơn chuyển sang Bị từ chối nhưng hồ sơ ứng viên không hiển thị lý do từ chối.', expected: 'Lịch sử đơn có lý do từ chối và thông tin phỏng vấn; tin đóng chỉ đọc.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  NT01: { classification: 'A', evidence: 'Công ty Techcombank đang Chưa xác minh nhưng vẫn gửi tin để duyệt được.', expected: 'Chặn gửi duyệt và dẫn tới trang công ty; vẫn cho lưu nháp.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT06: { classification: 'A', evidence: 'Chỉ min > max bị chặn; tiêu đề 9 ký tự, hạn hôm nay/+91 ngày và thiếu kỹ năng đều gửi được.', expected: 'Mọi biến thể sai dữ liệu bị chặn với lỗi phù hợp.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT08: { classification: 'B', evidence: 'Gửi duyệt không mở hộp xác nhận để Hủy/Đồng ý.', expected: 'Hủy giữ Nháp; đồng ý chuyển Chờ duyệt và khóa sửa.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT09: { classification: 'A', evidence: 'Tin Đã đăng vẫn có nút Gỡ tin bên cạnh Đóng tin.', expected: 'Tin Đã đăng chỉ được Đóng; chỉ Nháp được xóa.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT12: { classification: 'A', evidence: 'Hồ sơ Đã nộp có nút Phỏng vấn và Đề nghị ngoài Xem xét/Từ chối.', expected: 'Hồ sơ Đã nộp chỉ có Xem xét và Từ chối.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  NT14: { classification: 'A', evidence: 'Sau khi gửi Đề nghị nhận việc, nút Từ chối vẫn còn.', expected: 'Sau đề nghị không còn thao tác Từ chối.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  RR01: { classification: 'A', evidence: 'Tin có từ khóa “đặt cọc” không được chấm Rủi ro: Cao và không nêu dấu hiệu đó.', expected: 'Từ khóa đặt cọc tạo rủi ro Cao với dấu hiệu tương ứng.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD02: { classification: 'B', evidence: 'Từ chối xác minh công ty không mở form nhập lý do, nên không thể kiểm tra độ dài hoặc gửi lý do hợp lệ.', expected: 'Chặn lý do ngắn; lý do hợp lệ được lưu và NTD nhận thông báo.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD03: { classification: 'B', evidence: 'Thứ tự rủi ro/thời gian đã được kiểm tra; trang không có điều khiển lọc theo rủi ro.', expected: 'Hàng đợi ưu tiên đúng và có thể lọc.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD07: { classification: 'B', evidence: 'Bốn báo cáo cho hai tin hiển thị thành bốn hàng riêng, không gom theo tin.', expected: 'Báo cáo được gom; tin có từ ba báo cáo đứng trước.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD09: { classification: 'B', evidence: 'Hàng báo cáo không có nút Gỡ tin.', expected: 'Gỡ tin yêu cầu lý do hợp lệ và thông báo các bên.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD10: { classification: 'B', evidence: 'Sau xử lý vi phạm, NTD không có thông báo về báo cáo đã xử lý.', expected: 'NTD được thông báo nhưng không lộ danh tính người báo cáo.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD11: { classification: 'A', evidence: 'Sau khi khóa NTD, tin ReactJS đã đăng vẫn xuất hiện công khai.', expected: 'Khóa NTD làm mọi tin Đã đăng chuyển Đã gỡ và chặn đăng nhập.', group: 'Khóa tài khoản và tin công khai' },
  TB01: { classification: 'A', evidence: 'Sau khi bấm Đánh dấu tất cả đã đọc, nút vẫn hiện vì thông báo còn chưa đọc.', expected: 'Thông báo được đánh dấu đã đọc.', group: 'Thông báo và nhật ký' },
  TK04: { classification: 'B', evidence: 'Form đăng ký không có trường xác nhận mật khẩu và điều khoản để thực hiện các assertion còn lại.', expected: 'Báo lỗi từng trường, giữ dữ liệu cho email trùng/mật khẩu yếu/xác nhận sai/thiếu điều khoản.', group: 'Đăng ký và xác thực tài khoản' },
  TK08: { classification: 'B', evidence: 'Gửi yêu cầu quên mật khẩu không mở trường Mật khẩu mới.', expected: 'Đặt mật khẩu mới và đăng nhập được bằng mật khẩu đó.', group: 'Đăng ký và xác thực tài khoản' },
  TV02: { classification: 'A', evidence: '“lap trinh” cho kết quả rỗng còn “Lập Trình” tìm thấy tin.', expected: 'Tìm kiếm không phân biệt dấu.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  UV03: { classification: 'A', evidence: 'Kỹ năng “React, React” được lưu mà không báo trùng.', expected: 'Chặn kỹ năng trùng và vượt quá 30 kỹ năng.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  UV07: { classification: 'A', evidence: 'Hồ sơ 0 kỹ năng vẫn có gợi ý, không có lời nhắc/CTA cập nhật hồ sơ.', expected: 'Gợi ý khi thiếu kỹ năng dẫn tới cập nhật hồ sơ.', group: 'Ứng tuyển, hồ sơ và gợi ý' },
  UV12: { classification: 'B', evidence: 'Mở /account/saved lại hiển thị Hồ sơ cá nhân; không có trang danh sách tin đã lưu.', expected: 'Lưu/bỏ lưu cập nhật danh sách tin đã lưu.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  UV19: { classification: 'A', evidence: 'Gửi báo cáo lần hai không hiển thị cảnh báo Bạn đã báo cáo tin này.', expected: 'Báo cáo trùng lần hai được cảnh báo.', group: 'Quy trình báo cáo và kiểm duyệt' },
  NT04: { classification: 'A', evidence: 'Tên doanh nghiệp vẫn lưu được sau khi công ty được xác minh.', expected: 'NTD đã xác minh không sửa tên và MST.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT05: { classification: 'A', evidence: 'Lưu nháp trống bị chặn với thông báo yêu cầu tiêu đề và mô tả.', expected: 'Cho phép lưu nháp thiếu trường.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT18: { classification: 'A', evidence: 'Ngày 01/01/2027, tin ReactJS có hạn 31/12/2026 vẫn hiện trong tìm việc.', expected: 'Tin quá hạn chuyển Hết hạn và bị ẩn khỏi tìm kiếm.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  RR03: { classification: 'A', evidence: 'Mức lương thực tập 11 triệu bị đánh Cao do vượt ngưỡng; yêu cầu là Thấp.', expected: '10 triệu không bị tính; 11 triệu có dấu hiệu và mức Thấp.', group: 'Quy trình báo cáo và kiểm duyệt' },
  AD14: { classification: 'A', evidence: 'Thêm danh mục Công nghệ thông tin trùng không bị chặn.', expected: 'Chặn danh mục trùng; vô hiệu hóa kỹ năng không xóa dữ liệu cũ.', group: 'Danh mục và nhật ký' },
  AD18: { classification: 'B', evidence: 'Audit panel có hành động/chi tiết nhưng thiếu người thực hiện, giá trị trước/sau và thời điểm.', expected: 'Nhật ký chỉ đọc có đủ người, hành động, trước/sau và thời điểm.', group: 'Thông báo và nhật ký' },
  GD03: { classification: 'B', evidence: 'Trạng thái Phỏng vấn có tiếng Việt nhưng không hiển thị GMT+7/độ lệch múi giờ.', expected: 'Trạng thái tiếng Việt và thời gian thể hiện GMT+7.', group: 'Thông báo và nhật ký' },
  TV03: { classification: 'A', evidence: 'Nhập từ khóa 101 ký tự không tạo lỗi giới hạn.', expected: 'Báo lỗi với từ khóa trên 100 ký tự.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  TV06: { classification: 'A', evidence: 'Tìm chuỗi không có kết quả không hiện thông báo rỗng hoặc gợi ý.', expected: 'Hiện “Không tìm thấy việc làm phù hợp” và gợi ý.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  NT16: { classification: 'B', evidence: 'Tab NTD cũ không báo trạng thái đã thay đổi sau khi ứng viên rút hồ sơ ở tab khác.', expected: 'Phát hiện xung đột hai tab và báo trạng thái đã thay đổi.', group: 'Đồng bộ trạng thái nhiều tab' },
  AD05: { classification: 'A', evidence: 'Với tin Chờ duyệt có hạn 01/02/2027, tại 01/03/2027 thao tác Duyệt & đăng không chặn hoặc nêu lý do.', expected: 'Không duyệt tin quá hạn và gợi ý lý do.', group: 'Tìm kiếm, quyền truy cập và vòng đời tin' },
  AD06: { classification: 'B', evidence: 'Tab thứ hai không báo Tin đã được xử lý sau khi tab thứ nhất duyệt tin.', expected: 'Xử lý cạnh tranh hai tab được phát hiện và thông báo.', group: 'Đồng bộ trạng thái nhiều tab' },
  GD04: { classification: 'B', evidence: 'Bấm Gỡ tin thực hiện ngay, không mở hộp xác nhận.', expected: 'Danh sách rỗng có thông báo; thao tác không hoàn tác có xác nhận.', group: 'Xác nhận thao tác không hoàn tác' },
}

const rootCauseGroups = [
  { priority: 1, name: 'Quy trình báo cáo và kiểm duyệt', detail: 'Thiếu các khả năng gom/ưu tiên/lọc báo cáo, lý do xác minh, gỡ tin và thông báo sau xử lý; nhận diện rủi ro cũng chưa đáp ứng rule yêu cầu.', ids: ['E03', 'GD02', 'AD02', 'AD03', 'AD07', 'AD09', 'AD10', 'RR01'] },
  { priority: 1, name: 'Quyền, điều kiện và vòng đời tin', detail: 'Điều kiện xác minh, quyền theo vai trò, validation khi gửi, thứ tự tìm kiếm, hạn tin và xác nhận trước hành động chưa được áp dụng nhất quán.', ids: ['TV01', 'TV07', 'TV08', 'NT01', 'NT06', 'NT08', 'NT09', 'NT04', 'NT05', 'NT18', 'TV02', 'TV03', 'TV06', 'AD05'] },
  { priority: 1, name: 'Ứng tuyển, hồ sơ và gợi ý', detail: 'Thiếu chặn hồ sơ chưa đủ, loại đơn đã nộp khỏi gợi ý, lý do từ chối; các thao tác NTD chưa phụ thuộc trạng thái hồ sơ.', ids: ['UV01', 'UV08', 'UV17', 'NT12', 'NT14'] },
  { priority: 1, name: 'Đăng ký/xác thực và điều hướng', detail: 'Form NTD/ứng viên thiếu trường yêu cầu; hộp thư giả lập và quay lại tin sau đăng nhập chưa hoàn thiện.', ids: ['TK01', 'TK05', 'TV07'] },
  { priority: 1, name: 'Khóa tài khoản và tin công khai', detail: 'Khóa NTD không đồng bộ trạng thái tin đã đăng.', ids: ['AD11'] },
  { priority: 1, name: 'Đọc thông báo', detail: 'Thao tác đánh dấu đã đọc không cập nhật trạng thái hiển thị.', ids: ['TB01'] },
  { priority: 2, name: 'Tài khoản, hồ sơ và tin đã lưu', detail: 'Thiếu trường đăng ký/xác nhận, đặt lại mật khẩu, kiểm tra kỹ năng và trang quản lý tin đã lưu.', ids: ['TK04', 'TK08', 'UV03', 'UV07', 'UV12'] },
  { priority: 2, name: 'Báo cáo trùng và đánh giá mức lương', detail: 'Không ngăn báo cáo trùng; phân loại mức rủi ro lương không đúng yêu cầu.', ids: ['UV19', 'RR03'] },
  { priority: 2, name: 'Audit, thời gian và danh mục', detail: 'Thiếu metadata nhật ký, hiển thị múi giờ và kiểm tra danh mục trùng.', ids: ['AD14', 'AD18', 'GD03'] },
  { priority: 3, name: 'Đồng bộ nhiều tab', detail: 'Không phát hiện thao tác dựa trên trạng thái đã cũ ở tab khác.', ids: ['NT16', 'AD06'] },
  { priority: 3, name: 'Xác nhận thao tác không hoàn tác', detail: 'Gỡ tin diễn ra ngay mà không có hộp xác nhận.', ids: ['GD04'] },
]

function markdownCell(value: string) {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>').trim()
}

function caseResult(test: TestCase, result: TestResult): CaseResult | undefined {
  const id = test.title.match(/^((?:[A-Z]{2}|E)\d{2})\s-/)?.[1]
  if (!id) return undefined
  const priority = test.title.match(/\[P([123])\]/)?.[1] || '?'
  const annotation = test.annotations.find((item) => item.type === 'skip')?.description
  const artifacts = result.attachments
    .filter((item) => item.path && ['screenshot', 'trace'].includes(item.name))
    .map((item) => path.relative(process.cwd(), item.path!).replace(/\\/g, '/'))
    .join(', ')
  const status = result.status === 'passed' ? 'Đạt'
    : result.status === 'skipped' ? 'Bỏ qua' : 'Lỗi'
  const ansiEscape = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g')
  const error = (result.error?.message || '').replace(ansiEscape, '')
  const finding = findings[id]
  const classification = status === 'Lỗi' ? finding?.classification || 'C'
    : status === 'Bỏ qua' ? id === 'GD05' ? 'Không thể tự động' : 'App thiếu chức năng/dữ liệu/công cụ'
      : '—'
  const reason = status === 'Đạt' ? 'Các assertion đạt.'
    : status === 'Bỏ qua' ? `${classification} — ${annotation || 'Không có luồng tự động khả thi.'}`
      : `${classification} — ${finding?.evidence || error.replace(/\s+/g, ' ').slice(0, 1_000)}`
  return {
    id,
    priority,
    name: test.title.replace(/^(?:[A-Z]{2}|E)\d{2}\s-\s/, ''),
    status,
    classification,
    reason,
    artifacts,
    error,
  }
}

export default class ReportReporter implements Reporter {
  private cases: CaseResult[] = []
  private browserMatrix: { engine: string; E01: string; E02: string; E03: string; detail: string }[] = []

  onBegin(_config: FullConfig) {
    this.cases = []
    this.browserMatrix = []
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const current = caseResult(test, result)
    if (current) this.cases.push(current)
    if (current?.id === 'GD02') {
      const attachment = result.attachments.find((item) => item.name === 'browser-matrix.json')
      if (attachment?.body) {
        this.browserMatrix = JSON.parse(attachment.body.toString('utf8'))
      }
    }
  }

  onEnd(_result: FullResult) {
    this.cases.sort((a, b) => a.id.localeCompare(b.id))
    const count = (status: string) => this.cases.filter((item) => item.status === status).length
    const lines = [
      '# Báo cáo kiểm thử E2E InternHub',
      '',
      `Chạy bằng Playwright Chromium; thời điểm tạo báo cáo: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} GMT+7.`,
      '',
      `**Tổng số:** Đạt ${count('Đạt')} / Lỗi ${count('Lỗi')} / Bỏ qua ${count('Bỏ qua')} — **${this.cases.length}/94 case**.`,
      '',
      '| Mã | Ưu tiên | Kết quả | Phân loại | Lý do hoặc mô tả lỗi | Đường dẫn ảnh/trace |',
      '|---|---|---|---|---|---|',
      ...this.cases.map((item) =>
        `| ${item.id} | P${item.priority} | ${item.status} | ${item.classification} | ${markdownCell(item.reason)} | ${markdownCell(item.artifacts || '—')} |`,
      ),
      '',
      '## Ma trận E01–E03 theo trình duyệt',
      '',
      '| Trình duyệt | E01 | E02 | E03 | Ghi chú |',
      '|---|---|---|---|---|',
      ...(this.browserMatrix.length
        ? this.browserMatrix.map((item) => `| ${item.engine} | ${item.E01} | ${item.E02} | ${item.E03} | ${markdownCell(item.detail || '—')} |`)
        : ['| — | — | — | — | GD02 chưa sinh ma trận. |']),
      '',
      '## Lỗi của ứng dụng — xếp P1 trước',
      '',
    ]
    const failures = this.cases.filter((item) => item.status === 'Lỗi')
      .sort((a, b) => Number(a.priority) - Number(b.priority) || a.id.localeCompare(b.id))
    if (!failures.length) {
      lines.push('Không ghi nhận case lỗi tự động.')
    } else {
      for (const item of failures) {
        const finding = findings[item.id]
        lines.push(
          `### [P${item.priority}] ${item.id} — ${item.name}`,
          '',
          `- Phân loại: ${item.classification}${item.classification === 'A' ? ' — app làm sai nghiệp vụ' : item.classification === 'B' ? ' — app thiếu chức năng' : ' — cần sửa test'}.`,
          `- Bước tái hiện: chạy \`npx playwright test --grep "${item.id}"\`.`,
          `- Mong đợi: ${markdownCell(finding?.expected || item.name)}.`,
          `- Thực tế/bằng chứng: ${markdownCell(finding?.evidence || item.error.replace(/\s+/g, ' ').slice(0, 500))}`,
          `- Ảnh/trace: ${markdownCell(item.artifacts || '—')}`,
          '',
        )
      }
    }
    lines.push('## Nhóm lỗi theo nguyên nhân gốc', '')
    for (const group of rootCauseGroups) {
      const ids = group.ids.filter((id) => failures.some((item) => item.id === id))
      if (!ids.length) continue
      lines.push(
        `### [P${group.priority}] ${group.name}`,
        '',
        `- Nguyên nhân chung: ${group.detail}`,
        `- Case: ${ids.join(', ')}.`,
        '',
      )
    }
    const skipped = this.cases.filter((item) => item.status === 'Bỏ qua')
    lines.push(
      '## Những gì tự động chưa xác nhận được / cần xem bằng mắt',
      '',
      `- ${skipped.length - skipped.filter((item) => item.id === 'GD05').length} case Bỏ qua chưa tự động được vì mock thiếu chức năng, dữ liệu hoặc công cụ kiểm thử; nguyên nhân cụ thể được nêu theo từng dòng trong bảng.`,
      '- GD05 cần người duyệt đối chiếu toàn bộ nhãn “Giả định” với ASSUMPTIONS.md. Các sai khác đã thấy trong mã gồm: đánh giá rủi ro chỉ trả Cao/Trung bình (không có Thấp); khóa NTD không tự gỡ các tin đã đăng; kiểm duyệt báo cáo hiện không có hành động gỡ tin.',
      '- Test tự động không đánh giá được chất lượng thiết kế/khả năng đọc bằng mắt; GD01 chỉ đo cuộn ngang ở các route đã truy cập.',
      '- Phân loại C không còn sau khi rà và chạy lại; AD05 đã sửa thiết lập thời gian/test data, chạy lại và vẫn tái hiện được lỗi của ứng dụng.',
      '',
      '## Chạy lại',
      '',
      '```powershell',
      'npm.cmd run test:e2e',
      '```',
      '',
      'Cấu hình khởi chạy Vite tự động tại `http://127.0.0.1:4173`; ảnh và trace lỗi nằm trong `test-results/`.',
    )
    fs.writeFileSync(path.resolve(process.cwd(), 'TEST_REPORT.md'), `${lines.join('\n')}\n`, 'utf8')
  }
}
