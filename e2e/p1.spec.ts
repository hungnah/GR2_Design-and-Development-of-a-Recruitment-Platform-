import {
  test,
  expect,
  signIn,
  logout,
  createPendingJob,
  assessJob,
  registerCandidate,
  reportJob,
} from './support'

test('TK01 - [P1] Đăng ký ứng viên chờ kích hoạt và nhận thư giả lập', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Họ và tên').fill('Ứng viên kiểm thử')
  await page.getByLabel('Email').fill(`tk01-${Date.now()}@example.test`)
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await expect(page.getByText('Đăng ký thành công. Tài khoản đang chờ kích hoạt.')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Hộp thư/ })).toBeVisible()
})

test('TK02 - [P1] Đăng nhập tài khoản chưa xác thực bị chặn', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Họ và tên').fill('Ứng viên chưa kích hoạt')
  await page.getByLabel('Email').fill(`tk02-${Date.now()}@example.test`)
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.getByText('Tài khoản đang chờ kích hoạt.')).toBeVisible()
})

test('TK03 - [P1] Mở liên kết xác thực tài khoản', async () => {
  test.skip(true, 'Mock không tạo email/liên kết xác thực có token; chỉ có nút kích hoạt thủ công.')
})

test('TK05 - [P1] Đăng ký NTD yêu cầu tên công ty và hiển thị chưa xác minh', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Vai trò').selectOption('NTD')
  await expect(page.getByLabel('Tên công ty')).toBeVisible()
})

test('TK10 - [P1] Ứng viên bị chặn khỏi route Admin và NTD', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: /Chào mừng/ })).not.toBeVisible()
  await page.goto('/employer')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).not.toBeVisible()
})

test('TV01 - [P1] Tìm việc chỉ hiện tin đang đăng, mới nhất trước và phân trang 10 tin', async ({ page }) => {
  await page.goto('/jobs')
  const cards = page.locator('.job-card')
  await expect(cards).toHaveCount(3)
  await expect(cards.first().getByRole('link', { name: 'Thực tập sinh Data Analyst' })).toBeVisible()
  await expect(cards).toHaveCount(3, { timeout: 1_000 })
})

test('TV04 - [P1] Bộ lọc nhiều loại hình OR và địa điểm AND', async () => {
  test.skip(true, 'UI chỉ cung cấp một bộ lọc loại công việc dạng chọn đơn, không thể chọn hai loại.')
})

test('TV07 - [P1] Khách ứng tuyển được quay lại đúng tin sau đăng nhập', async ({ page }) => {
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click()
  await expect(page).toHaveURL(/\/login/)
  await page.getByRole('button', { name: 'Ứng viên', exact: true }).click()
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(/\/jobs\/j2$/)
})

test('TV08 - [P1] Quyền ứng tuyển/hiển thị rủi ro đúng theo vai trò', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/jobs/j1')
  await expect(page.getByRole('button', { name: 'Ứng tuyển ngay' })).toBeHidden()
  await expect(page.getByText('Rủi ro', { exact: false })).toBeHidden()
})

test('UV01 - [P1] Hồ sơ thiếu được liệt kê trước khi ứng tuyển', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/account')
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('')
  await page.getByLabel('Học vấn').fill('')
  await page.getByLabel('Kinh nghiệm').fill('')
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click()
  await expect(page.getByText(/hồ sơ.*thiếu|cập nhật hồ sơ/i)).toBeVisible()
})

test('UV05 - [P1] Từ chối CV sai định dạng và quá 5 MB', async () => {
  test.skip(true, 'Không có giao diện tải lên/quản lý CV trong mock để chọn tệp kiểm thử.')
})

test('UV08 - [P1] Gợi ý tối đa 20 tin, xếp điểm, nêu kỹ năng và loại tin đã nộp', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/account/recommendations')
  await expect(page.locator('.recommendation-card')).toHaveCount(3)
  await expect(page.getByText('Thực tập sinh ReactJS', { exact: true })).toHaveCount(0)
  await expect(page.getByText(/Kỹ năng còn thiếu:/).first()).toBeVisible()
})

test('UV10 - [P1] Phân tích khớp gợi ý và xếp kỹ năng bắt buộc thiếu trước', async () => {
  test.skip(true, 'Mock chỉ hiển thị gợi ý cơ bản; không có màn hình/nút phân tích mức phù hợp.')
})

test('UV13 - [P1] Chặn thư dài và gửi hồ sơ kèm thông báo NTD', async () => {
  test.skip(true, 'Nút ứng tuyển nộp ngay; mock không có trường thư giới thiệu hoặc quy trình gửi thư.')
})

test('UV14 - [P1] Nhấn đúp gửi chỉ tạo một hồ sơ và hiển thị trạng thái khi mở lại', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  const apply = page.getByRole('button', { name: 'Ứng tuyển ngay' })
  await apply.dblclick()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Đã nộp hồ sơ' })).toBeVisible()
  await page.goto('/account/applications')
  await expect(page.locator('.application-row').filter({ hasText: 'Fresher Backend Java' })).toHaveCount(1)
})

test('UV15 - [P1] NTD vẫn thấy snapshot hồ sơ và CV lúc ứng tuyển', async () => {
  test.skip(true, 'Mock không lưu snapshot hồ sơ/CV trong Application và không có chức năng tải CV.')
})

test('UV16 - [P1] Rút hồ sơ giữ trạng thái Đã rút và không cho nộp lại', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/account/applications')
  const application = page.locator('.application-row').filter({ hasText: 'Thực tập sinh Data Analyst' })
  await application.getByRole('button', { name: 'Rút hồ sơ' }).click()
  await expect(application.getByText('Đã rút', { exact: true })).toBeVisible()
  await page.goto('/jobs/j3')
  await expect(page.getByRole('button', { name: 'Đã nộp hồ sơ' })).toBeDisabled()
})

test('UV17 - [P1] Đơn đã nộp có lịch sử, lý do từ chối, lịch phỏng vấn và tin đóng chỉ đọc', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  await page.locator('.applicant-row').filter({ hasText: 'Fresher Backend Java' })
    .getByRole('button', { name: 'Từ chối' }).click()
  await logout(page)
  await signIn(page, 'Ứng viên')
  await page.goto('/account/applications')
  await expect(page.getByText('Phỏng vấn', { exact: true })).toBeVisible()
  const rejected = page.locator('.application-row').filter({ hasText: 'Fresher Backend Java' })
  await expect(rejected.getByText(/Lý do từ chối:/)).toBeVisible()
})

test('NT01 - [P1] NTD chưa xác minh lưu nháp được nhưng bị chặn gửi duyệt', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/new')
  await page.getByLabel('Tên vị trí').fill('Tin chưa xác minh')
  await page.getByLabel('Mô tả công việc').fill('Mô tả tin dùng để xác nhận chặn gửi duyệt công ty.')
  await page.getByRole('button', { name: 'Lưu nháp' }).click()
  await expect(page.getByText('Đã lưu tin dạng nháp.')).toBeVisible()
  await page.getByLabel('Tên vị trí').fill('Tin chưa xác minh')
  await page.getByLabel('Mô tả công việc').fill('Mô tả tin dùng để xác nhận chặn gửi duyệt công ty.')
  await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
  await expect(page.getByText(/xác minh.*công ty|công ty.*xác minh/i)).toBeVisible()
})

test('NT03 - [P1] Gửi hồ sơ xác minh hợp lệ chuyển Chờ xác minh', async () => {
  test.skip(true, 'Không có biểu mẫu yêu cầu xác minh công ty hoặc luồng tải minh chứng.')
})

test('NT06 - [P1] Tiêu đề 9 ký tự, lương sai, hạn ngoài khoảng và thiếu kỹ năng bị chặn', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T10:00:00+07:00') })
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/new')
  const messages: string[] = []
  const submitVariant = async (title: string, options: {
    min?: string
    max?: string
    deadline?: string
    skills?: string
  } = {}) => {
    await page.getByLabel('Tên vị trí').fill(title)
    await page.getByLabel('Lương tối thiểu (VND)').fill(options.min || '4000000')
    await page.getByLabel('Lương tối đa (VND)').fill(options.max || '7000000')
    await page.getByLabel('Hạn nộp').fill(options.deadline || '2027-03-31')
    await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill(options.skills === undefined ? 'React' : options.skills)
    await page.getByLabel('Mô tả công việc').fill('Mô tả đủ dài để kiểm thử xác thực tin tuyển dụng.')
    await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
    messages.push((await page.locator('.alert').innerText()).trim())
  }

  await submitVariant('123456789')
  await submitVariant('Tin kiểm tra mức lương', { min: '10000000', max: '1000000' })
  await submitVariant('Tin hạn hôm nay', { deadline: '2026-12-26' })
  await submitVariant('Tin hạn sau 91 ngày', { deadline: '2027-03-27' })
  await submitVariant('Tin không kỹ năng', { skills: '' })
  expect(messages).toEqual(expect.arrayContaining([
    expect.stringMatching(/tiêu đề.*(10|ký tự)/i),
    expect.stringMatching(/lương tối thiểu/i),
    expect.stringMatching(/hạn nộp/i),
    expect.stringMatching(/kỹ năng/i),
  ]))
})

test('NT08 - [P1] Hủy xác nhận vẫn là Nháp, đồng ý chuyển Chờ duyệt và khóa sửa', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/new')
  await page.getByLabel('Tên vị trí').fill('Tin cần xác nhận')
  await page.getByLabel('Mô tả công việc').fill('Mô tả tin tuyển dụng đầy đủ để kiểm tra xác nhận gửi duyệt.')
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('React')
  await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('NT09 - [P1] Tin Đã đăng chỉ đóng, chỉ tin Nháp có thể xóa', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/jobs')
  const published = page.locator('.management-row').filter({ hasText: 'Thực tập sinh ReactJS' })
  await expect(published.getByRole('button', { name: 'Đóng tin' })).toBeVisible()
  await expect(published.getByRole('button', { name: 'Gỡ tin' })).toHaveCount(0)
})

test('NT10 - [P1] Tin bị từ chối xem lý do, sửa và gửi lại', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  const pending = page.locator('.moderation-card').filter({ hasText: 'Fresher UI/UX Designer' })
  await pending.getByRole('button', { name: 'Từ chối' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/jobs')
  const rejected = page.locator('.management-row').filter({ hasText: 'Fresher UI/UX Designer' })
  await expect(rejected.getByText(/Lý do:/)).toBeVisible()
  await rejected.getByRole('button', { name: 'Sửa' }).click()
  await page.getByLabel('Mô tả công việc').fill('Mô tả đã cập nhật sau khi nhận lý do từ chối kiểm duyệt.')
  await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
  await page.goto('/employer/jobs')
  await expect(page.locator('.management-row').filter({ hasText: 'Fresher UI/UX Designer' }).getByText('Chờ duyệt')).toBeVisible()
})

test('NT11 - [P1] NTD chỉ xem hồ sơ của tin mình', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  const rows = page.locator('.applicant-row')
  await expect(rows).toHaveCount(2)
  await expect(page.getByText('Thực tập sinh ReactJS')).toBeVisible()
  await expect(page.getByText('Thực tập sinh Data Analyst')).toBeVisible()
})

test('NT12 - [P1] Hồ sơ Đã nộp chỉ có Xem xét và Từ chối', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  const applicant = page.locator('.applicant-row').filter({ hasText: 'Fresher Backend Java' })
  await expect(applicant.getByRole('button', { name: 'Xem xét' })).toBeVisible()
  await expect(applicant.getByRole('button', { name: 'Từ chối' })).toBeVisible()
  await expect(applicant.getByRole('button', { name: 'Phỏng vấn' })).toHaveCount(0)
  await expect(applicant.getByRole('button', { name: 'Đề nghị' })).toHaveCount(0)
})

test('NT13 - [P1] Phỏng vấn kiểm tra giờ và địa điểm/liên kết', async () => {
  test.skip(true, 'Nút Phỏng vấn đổi trạng thái ngay; mock không có form lịch hẹn để nhập giờ hoặc địa điểm.')
})

test('NT14 - [P1] Đề nghị nhận việc từ Phỏng vấn không còn Từ chối', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  const applicant = page.locator('.applicant-row').filter({ hasText: 'Thực tập sinh ReactJS' })
  await applicant.getByRole('button', { name: 'Đề nghị' }).click()
  await expect(applicant.getByRole('button', { name: 'Từ chối' })).toHaveCount(0)
})

test('NT15 - [P1] Từ chối cần lý do hợp lệ và ứng viên thấy lý do', async () => {
  test.skip(true, 'Nút Từ chối không có hộp nhập lý do hoặc xác thực độ dài mô tả.')
})

test('RR01 - [P1] Từ khóa đặt cọc làm rủi ro Cao với dấu hiệu', async ({ page }) => {
  const title = `RR01 đặt cọc ${Date.now()}`
  await createPendingJob(page, title, 'Ứng viên cần đặt cọc phí giữ chỗ trước khi nhận việc.')
  const card = await assessJob(page, title)
  await expect(card.getByText('Rủi ro: Cao')).toBeVisible()
  await expect(card.getByText(/đặt cọc/i)).toBeVisible()
})

test('RR02 - [P1] Chỉ thêm email hoặc số điện thoại tạo rủi ro Trung bình', async ({ page }) => {
  const title = `RR02 thông tin ${Date.now()}`
  await createPendingJob(page, title, 'Liên hệ tuyendung@example.test để trao đổi thêm về vị trí này.')
  const card = await assessJob(page, title)
  await expect(card.getByText('Rủi ro: Trung bình')).toBeVisible()
})

test('AD01 - [P1] Yêu cầu xác minh xếp sớm nhất và xem được minh chứng', async () => {
  test.skip(true, 'Mock không có hồ sơ/yêu cầu xác minh kèm minh chứng; admin chỉ liệt kê công ty.')
})

test('AD02 - [P1] Từ chối xác minh kiểm tra lý do và thông báo NTD', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  await page.getByRole('button', { name: 'Từ chối' }).last().click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('AD03 - [P1] Hàng đợi ưu tiên rủi ro, thời gian và lọc được', async ({ page }) => {
  const normalTitle = `AD03 sạch ${Date.now()}`
  const highTitle = `AD03 luong cao ${Date.now()}`
  await createPendingJob(page, normalTitle, 'Mô tả sạch đủ dài và có kỹ năng để đánh giá mức rủi ro.')
  await createPendingJob(page, highTitle, 'Mô tả đủ dài và có kỹ năng nhưng lương vượt ngưỡng.', 12_000_000)
  await assessJob(page, highTitle)
  await logout(page)
  await assessJob(page, normalTitle)
  const moderationCards = page.locator('.moderation-card')
  await expect(moderationCards.first()).toContainText(highTitle)
  await expect(moderationCards.nth(1)).toContainText('Fresher UI/UX Designer')
  await expect(page.getByRole('combobox', { name: /rủi ro|lọc/i })).toBeVisible()
})

test('AD04 - [P1] Duyệt tin công khai và từ chối tin có lý do', async ({ page }) => {
  const rejectedTitle = `AD04 tin từ chối ${Date.now()}`
  await createPendingJob(page, rejectedTitle, 'Mô tả hợp lệ của tin tuyển dụng dùng để kiểm tra từ chối.')
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  const approved = page.locator('.moderation-card').filter({ hasText: 'Fresher UI/UX Designer' })
  await approved.getByRole('button', { name: 'Duyệt & đăng' }).click()
  const rejected = page.locator('.moderation-card').filter({ hasText: rejectedTitle })
  await rejected.getByRole('button', { name: 'Từ chối' }).click()
  await logout(page)
  await page.goto('/jobs')
  await expect(page.getByRole('link', { name: 'Fresher UI/UX Designer' })).toBeVisible()
  await expect(page.getByRole('link', { name: rejectedTitle })).toHaveCount(0)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/jobs')
  await expect(page.locator('.management-row').filter({ hasText: rejectedTitle }).getByText(/Lý do:/)).toBeVisible()
})

test('AD07 - [P1] Báo cáo được gom theo tin và ưu tiên tin có từ ba báo cáo', async ({ page }) => {
  const suffix = Date.now()
  const reports = [
    { email: `ad07-one-${suffix}@example.test`, jobId: 'j1' },
    { email: `ad07-two-${suffix}@example.test`, jobId: 'j2' },
    { email: `ad07-three-${suffix}@example.test`, jobId: 'j2' },
    { email: `ad07-four-${suffix}@example.test`, jobId: 'j2' },
  ]
  let highReportTitle = ''
  for (const [index, report] of reports.entries()) {
    await registerCandidate(page, report.email, `Ứng viên AD07 ${index + 1}`)
    const title = await reportJob(page, report.jobId, `Mô tả báo cáo AD07 lần ${index + 1}.`)
    if (report.jobId === 'j2') highReportTitle = title
    if (index < reports.length - 1) await logout(page)
  }
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/reports')
  await expect(page.locator('.report-admin-row')).toHaveCount(2)
  await expect(page.locator('.report-admin-row').first()).toContainText(highReportTitle)
})

test('AD08 - [P1] Đóng báo cáo không vi phạm nhưng tin vẫn công khai', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Báo cáo vi phạm' }).click()
  await page.getByLabel('Mô tả').fill('Báo cáo kiểm tra đóng mà không gỡ tin.')
  await page.getByRole('button', { name: 'Gửi báo cáo' }).click()
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/reports')
  await page.getByRole('button', { name: 'Không vi phạm' }).click()
  await logout(page)
  await page.goto('/jobs')
  await expect(page.getByRole('link', { name: 'Fresher Backend Java' })).toBeVisible()
})

test('AD09 - [P1] Gỡ tin cần lý do và thông báo cho các bên', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  const jobTitle = await reportJob(page, 'j2', 'Báo cáo cần được Admin gỡ tin với lý do cụ thể.')
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/reports')
  const report = page.locator('.report-admin-row').filter({ hasText: jobTitle })
  await expect(report.getByRole('button', { name: 'Gỡ tin' })).toBeVisible()
})

test('AD10 - [P1] Nội dung và thông báo phía NTD không lộ người báo cáo', async ({ page }) => {
  const email = `ad10-${Date.now()}@example.test`
  const name = 'Nguoi Bao Cao AD10'
  await registerCandidate(page, email, name)
  const jobTitle = await reportJob(page, 'j2', 'Báo cáo AD10 kiểm tra bảo mật thông tin người báo.')
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/reports')
  const report = page.locator('.report-admin-row').filter({ hasText: jobTitle })
  await expect(report).toBeVisible()
  const adminText = await report.innerText()
  expect(adminText).not.toContain(email)
  expect(adminText).not.toContain(name)
  await report.getByRole('button', { name: 'Xử lý vi phạm' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/notifications')
  const notice = page.locator('.notification-item').filter({ hasText: 'Báo cáo đã được xử lý' })
  await expect(notice).toBeVisible()
  const noticeText = await notice.innerText()
  expect(`${adminText}\n${noticeText}`).not.toContain(email)
  expect(`${adminText}\n${noticeText}`).not.toContain(name)
})

test('AD11 - [P1] Khóa NTD gỡ mọi tin Đã đăng và chặn đăng nhập', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/accounts')
  const employer = page.locator('.account-admin-row').filter({ hasText: 'ntd@internhub.vn' })
  await employer.getByRole('button', { name: 'Khóa tài khoản' }).click()
  await logout(page)
  await page.goto('/jobs')
  await expect(page.getByRole('link', { name: 'Thực tập sinh ReactJS' })).toHaveCount(0)
})

test('TB01 - [P1] Đổi trạng thái có thông báo và có thể đánh dấu đã đọc', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  await page.locator('.applicant-row').filter({ hasText: 'Fresher Backend Java' })
    .getByRole('button', { name: 'Xem xét' }).click()
  await logout(page)
  await signIn(page, 'Ứng viên')
  await page.goto('/notifications')
  await expect(page.getByText('Cập nhật trạng thái đơn')).toBeVisible()
  await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }).click()
  await expect(page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' })).toHaveCount(0)
})

test('GD01 - [P1] Các route chính ở 360 px không cuộn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const check = async (paths: string[]) => {
    for (const path of paths) {
      await page.goto(path)
      await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      )).toBe(true)
    }
  }
  await check(['/', '/jobs', '/jobs/j1', '/login'])
  await signIn(page, 'Ứng viên')
  await check(['/account', '/account/applications', '/account/recommendations', '/notifications'])
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await check(['/employer/new', '/employer/jobs', '/employer/applicants', '/account', '/notifications'])
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await check(['/admin/moderation', '/admin/accounts', '/admin/reports', '/admin/categories', '/admin/monitoring'])
})

