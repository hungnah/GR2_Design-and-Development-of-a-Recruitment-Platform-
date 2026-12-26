import { test, expect, signIn, logout } from './support'
import { readFile } from 'node:fs/promises'

test('TK06 - [P3] Gửi lại xác thực làm liên kết cũ vô hiệu', async () => {
  test.skip(true, 'Mock không tạo liên kết xác thực/token hoặc chức năng gửi lại liên kết.')
})

test('TV03 - [P3] Từ khóa trên 100 ký tự báo lỗi', async ({ page }) => {
  await page.goto('/jobs')
  await page.getByLabel('Từ khóa').fill('x'.repeat(101))
  await expect(page.getByText(/từ khóa.*100 ký tự/i)).toBeVisible()
})

test('TV06 - [P3] Tìm chuỗi vô nghĩa báo không tìm thấy và có gợi ý', async ({ page }) => {
  await page.goto('/jobs')
  await page.getByLabel('Từ khóa').fill('xyz-khong-co-viec-phu-hop')
  await expect(page.getByText('Không tìm thấy việc làm phù hợp')).toBeVisible()
  await expect(page.getByText(/gợi ý/i)).toBeVisible()
})

test('UV04 - [P3] URL dự án sai báo lỗi và lưu nhiều lựa chọn mong muốn', async () => {
  test.skip(true, 'Mock không có phần dự án hoặc biểu mẫu mong muốn nghề nghiệp.')
})

test('UV11 - [P3] Lỗi gợi ý/phân tích có phương án dự phòng và cho thử lại', async () => {
  test.skip(true, 'Không có công tắc lỗi giả lập, phân tích mức phù hợp hoặc phương án dự phòng.')
})

test('NT07 - [P3] Địa điểm từ xa được phép bỏ trống, tại văn phòng thì bắt buộc', async () => {
  test.skip(true, 'Form địa điểm chỉ có các thành phố, không có lựa chọn Từ xa/Tại văn phòng.')
})

test('NT16 - [P3] Hai tab báo trạng thái hồ sơ đã thay đổi', async ({ page, context }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  const ntdTab = page.locator('.applicant-row').filter({ hasText: 'Thực tập sinh Data Analyst' })
  const candidatePage = await context.newPage()
  await candidatePage.goto('/login')
  await candidatePage.getByRole('button', { name: 'Ứng viên', exact: true }).click()
  await candidatePage.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await candidatePage.goto('/account/applications')
  await candidatePage.locator('.application-row').filter({ hasText: 'Thực tập sinh Data Analyst' })
    .getByRole('button', { name: 'Rút hồ sơ' }).click()
  await ntdTab.getByRole('button', { name: 'Xem xét' }).click()
  await expect(page.getByText('Trạng thái hồ sơ đã thay đổi')).toBeVisible()
})

test('NT17 - [P3] Thống kê nhà tuyển dụng khớp danh sách', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/')
  const dashboard = await page.locator('.employer-overview > div').allInnerTexts()
  const dashboardCounts = dashboard.map((item) => Number(item.match(/^\d+/)?.[0]))
  await page.goto('/employer/jobs')
  const jobs = page.locator('.management-row')
  const totalJobs = await jobs.count()
  const pendingJobs = await jobs.filter({ hasText: 'Chờ duyệt' }).count()
  await page.goto('/employer/applicants')
  const applicants = await page.locator('.applicant-row').count()
  expect(dashboardCounts).toEqual([totalJobs, pendingJobs, applicants])
})

test('RR07 - [P3] Lỗi đánh giá rủi ro vẫn gửi duyệt, trạng thái Chưa đánh giá', async () => {
  test.skip(true, 'Không có công tắc lỗi rủi ro; mock chỉ đánh giá thủ công từ Admin.')
})

test('RR06 - [P3] DAT COC ở Quyền lợi vẫn được phát hiện', async () => {
  test.skip(true, 'Màn tạo tin chỉ có một trường mô tả; không có mục Quyền lợi riêng để kiểm tra dấu tiếng Việt.')
})

test('AD17 - [P3] Thống kê hệ thống khớp danh sách', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/monitoring')
  const visibleCounts = await page.locator('.monitoring-grid > div strong').allTextContents()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao lưu JSON' }).click()
  const download = await downloadPromise
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
  const actualCounts = [
    backup.accounts.length,
    backup.jobs.length,
    backup.applications.length,
    backup.reports.filter((report: { status: string }) => report.status === 'CHUA_XU_LY').length,
  ]
  expect(visibleCounts.map(Number)).toEqual(actualCounts)
})

test('TB02 - [P3] Lỗi email không cản trở cập nhật trạng thái và thông báo trong app', async () => {
  test.skip(true, 'Mock không có công tắc lỗi email hoặc dịch vụ email giả lập.')
})

test('AD05 - [P3] Không duyệt tin đã quá hạn và gợi ý lý do', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-01T00:00:00+07:00') })
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/new')
  const title = `AD05 tin hết hạn ${Date.now()}`
  await page.getByLabel('Tên vị trí').fill(title)
  await page.getByLabel('Hạn nộp').fill('2027-02-01')
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('React, TypeScript')
  await page.getByLabel('Mô tả công việc').fill('Mô tả đủ dài và có kỹ năng cho tin cần kiểm tra quá hạn.')
  await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
  await expect(page.getByText('Đã gửi tin để quản trị viên kiểm duyệt.')).toBeVisible()
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  const expired = page.locator('.moderation-card').filter({ hasText: title })
  await expect(expired).toBeVisible()
  await expired.getByRole('button', { name: 'Duyệt & đăng' }).click()
  await expect(page.getByText(/quá hạn|hạn nộp/i)).toBeVisible()
  await expect(expired).toBeVisible()
})

test('AD06 - [P3] Hai tab cùng xử lý một tin nhận thông báo đã được xử lý', async ({ page, context }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  const secondTab = await context.newPage()
  await secondTab.goto('/admin/moderation')
  const firstCard = page.locator('.moderation-card').filter({ hasText: 'Fresher UI/UX Designer' })
  const secondCard = secondTab.locator('.moderation-card').filter({ hasText: 'Fresher UI/UX Designer' })
  await firstCard.getByRole('button', { name: 'Duyệt & đăng' }).click()
  await secondCard.getByRole('button', { name: 'Duyệt & đăng' }).click()
  await expect(secondTab.getByText('Tin đã được xử lý')).toBeVisible()
})

test('GD04 - [P3] Danh sách rỗng có thông báo và thao tác không hoàn tác cần xác nhận', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Họ và tên').fill('Ứng viên danh sách rỗng')
  await page.getByLabel('Email').fill(`gd04-${Date.now()}@example.test`)
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByRole('button', { name: 'Kích hoạt tài khoản' }).click()
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.goto('/account/applications')
  await expect(page.getByText('Chưa có đơn ứng tuyển.')).toBeVisible()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/jobs')
  await page.locator('.management-row').filter({ hasText: 'Thực tập sinh ReactJS' })
    .getByRole('button', { name: 'Gỡ tin' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

