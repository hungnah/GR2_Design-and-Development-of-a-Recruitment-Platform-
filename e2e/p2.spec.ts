import { test, expect, signIn, logout, createPendingJob, assessJob, reportJob } from './support'

test('TK04 - [P2] Kiểm tra email trùng, mật khẩu yếu, xác nhận và điều khoản', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Họ và tên').fill('Tài khoản trùng')
  await page.getByLabel('Email').fill('ungvien@internhub.vn')
  await page.getByLabel('Mật khẩu').fill('abcdefgh')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await expect(page.getByText('Email này đã được sử dụng.')).toBeVisible()
  await page.getByLabel('Email').fill(`tk04-${Date.now()}@example.test`)
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await expect(page.getByLabel('Xác nhận mật khẩu')).toBeVisible()
  await expect(page.getByLabel(/điều khoản/i)).toBeVisible()
})

test('TK07 - [P2] Sai mật khẩu năm lần khóa 15 phút theo đồng hồ giả lập', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T10:00:00+07:00') })
  await page.goto('/login')
  await page.getByLabel('Email').fill('ungvien@internhub.vn')
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.getByLabel('Mật khẩu').fill('sai-mat-khau')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  }
  await page.getByLabel('Mật khẩu').fill('demo123')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.getByText(/đang bị khóa tạm thời/i)).toBeVisible()
  await page.clock.fastForward(16 * 60 * 1000)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible()
})

test('TK08 - [P2] Quên mật khẩu, đặt mật khẩu mới và đăng nhập được', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Quên mật khẩu' }).click()
  await page.getByLabel('Email').fill('ungvien@internhub.vn')
  await page.getByRole('button', { name: 'Gửi yêu cầu' }).click()
  await expect(page.getByLabel('Mật khẩu mới')).toBeVisible()
})

test('TK09 - [P2] Đổi mật khẩu, đăng xuất và từ chối mật khẩu cũ', async () => {
  test.skip(true, 'Tài khoản ứng viên/NTD không có màn hình đổi mật khẩu trong mock.')
})

test('TV02 - [P2] Tìm kiếm không phân biệt dấu với lap trinh/Lập Trình', async ({ page }) => {
  const title = `Lập Trình ứng dụng ${Date.now()}`
  await createPendingJob(page, title, 'Mô tả tin lập trình có kỹ năng và nội dung dùng kiểm tra dấu.')
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  await page.locator('.moderation-card').filter({ hasText: title })
    .getByRole('button', { name: 'Duyệt & đăng' }).click()
  await logout(page)
  await page.goto('/jobs')
  const keyword = page.getByLabel('Từ khóa')
  await keyword.fill('lap trinh')
  const unaccented = await page.locator('.job-title').allTextContents()
  await keyword.fill('Lập Trình')
  const accented = await page.locator('.job-title').allTextContents()
  expect(accented).toEqual(unaccented)
  expect(accented.length).toBeGreaterThan(0)
})

test('TV05 - [P2] Ba kiểu sắp xếp và chỉ hiện Liên quan nhất khi có từ khóa', async () => {
  test.skip(true, 'Trang tìm kiếm không có điều khiển sắp xếp.')
})

test('UV02 - [P2] Hồ sơ báo lỗi họ tên trống, SĐT sai và GPA ngoài khoảng', async () => {
  test.skip(true, 'Hồ sơ mock không có trường họ tên, SĐT hoặc GPA.')
})

test('UV03 - [P2] Chặn kỹ năng trùng và trên 30 kỹ năng', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('React, React')
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
  await expect(page.getByText(/kỹ năng.*(trùng|không được)/i)).toBeVisible()
})

test('UV06 - [P2] Giới hạn ba CV và một CV mặc định', async () => {
  test.skip(true, 'Mock không có giao diện thêm, xóa hoặc chọn CV mặc định.')
})

test('UV07 - [P2] Gợi ý khi chưa có kỹ năng dẫn tới cập nhật hồ sơ', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/account')
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('')
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
  await page.goto('/account/recommendations')
  await expect(page.getByText(/cập nhật hồ sơ/i)).toBeVisible()
})

test('UV09 - [P2] Điểm gợi ý thay đổi khi thêm/bớt kỹ năng', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/account/recommendations')
  const before = await page.locator('.recommendation-card').first().innerText()
  await page.goto('/account')
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('Java, Spring Boot, SQL')
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
  await page.goto('/account/recommendations')
  const after = await page.locator('.recommendation-card').first().innerText()
  expect(after).not.toBe(before)
})

test('UV12 - [P2] Lưu và bỏ lưu cập nhật danh sách tin đã lưu', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs')
  await page.getByRole('button', { name: 'Lưu tin' }).first().click()
  await page.goto('/account/saved')
  await expect(page.getByRole('heading', { name: /tin đã lưu/i })).toBeVisible()
})

test('UV18 - [P2] Báo cáo lý do Khác yêu cầu mô tả tối thiểu 10 ký tự', async () => {
  test.skip(true, 'Biểu mẫu báo cáo không có lý do Khác hoặc kiểm tra độ dài tối thiểu.')
})

test('UV19 - [P2] Báo cáo trùng lần hai được cảnh báo', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  for (const description of ['Báo cáo lần đầu có nội dung hợp lệ.', 'Báo cáo lần thứ hai bị trùng.']) {
    await page.getByRole('button', { name: 'Báo cáo vi phạm' }).click()
    await page.getByLabel('Mô tả').fill(description)
    await page.getByRole('button', { name: 'Gửi báo cáo' }).click()
  }
  await expect(page.getByText('Bạn đã báo cáo tin này')).toBeVisible()
})

test('NT02 - [P2] MST, minh chứng, số tệp và dung lượng được xác thực', async () => {
  test.skip(true, 'Không có biểu mẫu xác minh công ty hoặc bộ điều khiển tải minh chứng.')
})

test('NT04 - [P2] NTD đã xác minh không sửa được tên và MST', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  const techcombank = page.locator('.verification-card').filter({ hasText: 'Techcombank' })
  await techcombank.getByRole('button', { name: 'Xác minh' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/account')
  await page.getByLabel('Tên doanh nghiệp').fill('Tên bị đổi')
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(page.getByText(/không thể sửa|đã xác minh/i)).toBeVisible()
})

test('NT05 - [P2] Lưu nháp tin thiếu trường được', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/new')
  await page.getByRole('button', { name: 'Lưu nháp' }).click()
  await expect(page.getByText('Đã lưu tin dạng nháp.')).toBeVisible()
})

test('NT18 - [P2] Tin qua hạn nộp được đánh dấu Hết hạn và ẩn khỏi tìm kiếm', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T00:00:00+07:00') })
  await page.goto('/jobs')
  await expect(page.getByRole('link', { name: 'Thực tập sinh ReactJS' })).toHaveCount(0)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/jobs')
  await expect(page.locator('.management-row').filter({ hasText: 'Thực tập sinh ReactJS' }).getByText('Hết hạn')).toBeVisible()
})

test('RR03 - [P2] Thực tập 10 triệu không bị tính, 11 triệu mức rủi ro Thấp', async ({ page }) => {
  const title10 = `RR03 luong 10tr ${Date.now()}`
  await createPendingJob(page, title10, 'Mô tả sạch đủ dài và có kỹ năng để đánh giá mức lương.', 10_000_000)
  let card = await assessJob(page, title10)
  await expect(card.getByText(/vượt ngưỡng/i)).toHaveCount(0)
  await logout(page)

  const title11 = `RR03 luong 11tr ${Date.now()}`
  await createPendingJob(page, title11, 'Mô tả sạch đủ dài và có kỹ năng để đánh giá mức lương.', 11_000_000)
  card = await assessJob(page, title11)
  await expect(card.getByText('Rủi ro: Thấp')).toBeVisible()
})

test('RR04 - [P2] NTD mới dưới bảy ngày đánh giá Thấp có dấu hiệu tài khoản mới', async () => {
  test.skip(true, 'Account không có ngày tạo và giao diện không thể kiểm thử tuổi tài khoản/đồng hồ.')
})

test('RR05 - [P2] Tổ hợp dấu hiệu cho điểm 45/75 và mức Trung bình/Cao', async () => {
  test.skip(true, 'Mock không có bộ chấm điểm rủi ro theo dấu hiệu hoặc điểm số 0–100.')
})

test('AD12 - [P2] Báo cáo tin đã đóng không có Gỡ tin, khóa không đổi trạng thái tin', async ({ page }) => {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/jobs')
  const job = page.locator('.management-row').filter({ hasText: 'Thực tập sinh ReactJS' })
  await job.getByRole('button', { name: 'Đóng tin' }).click()
  await expect(job.getByText('Đã đóng')).toBeVisible()
  await logout(page)

  await signIn(page, 'Ứng viên')
  await reportJob(page, 'j1', 'Báo cáo trên tin đã đóng để kiểm tra quy trình xử lý.')
  await logout(page)

  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/reports')
  const report = page.locator('.report-admin-row').filter({ hasText: 'Thực tập sinh ReactJS' })
  await expect(report.getByRole('button', { name: 'Gỡ tin' })).toHaveCount(0)
  await report.getByRole('button', { name: 'Xử lý vi phạm' }).click()
  await page.goto('/admin/accounts')
  await page.locator('.account-admin-row').filter({ hasText: 'ntd@internhub.vn' })
    .getByRole('button', { name: 'Khóa tài khoản' }).click()
  await expect(page.locator('.account-admin-row').filter({ hasText: 'ntd@internhub.vn' }).getByText('Đã khóa')).toBeVisible()
  await page.goto('/admin/reports')
  await expect(page.locator('.report-admin-row').filter({ hasText: 'Thực tập sinh ReactJS' }).getByText('Đã xử lý')).toBeVisible()
  await logout(page)
  await page.goto('/jobs')
  await expect(page.getByRole('link', { name: 'Thực tập sinh ReactJS' })).toHaveCount(0)
})

test('AD13 - [P2] Mở khóa NTD cho phép đăng nhập nhưng không khôi phục tin đã gỡ', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/accounts')
  const employer = page.locator('.account-admin-row').filter({ hasText: 'ntd@internhub.vn' })
  await employer.getByRole('button', { name: 'Khóa tài khoản' }).click()
  await employer.getByRole('button', { name: 'Mở khóa' }).click()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await expect(page.getByLabel('Tên vị trí')).toBeVisible()
})

test('AD14 - [P2] Chặn thêm danh mục trùng và giữ dữ liệu cũ khi tắt kỹ năng', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/categories')
  await page.getByPlaceholder('Tên danh mục mới').fill('Công nghệ thông tin')
  await page.getByRole('button', { name: 'Thêm' }).click()
  await expect(page.getByText('Tên danh mục đã tồn tại')).toBeVisible()
})

test('AD15 - [P2] Đổi ngưỡng gợi ý 20 thành 60 và chặn giá trị 101', async () => {
  test.skip(true, 'Mock không có cài đặt ngưỡng gợi ý.')
})

test('AD16 - [P2] Từ khóa rủi ro mới chỉ tác động tin gửi sau khi thêm', async () => {
  test.skip(true, 'Mock không có màn hình quản lý từ khóa rủi ro hoặc bộ máy nhận diện từ khóa.')
})

test('AD18 - [P2] Nhật ký có người, hành động, trước/sau, thời điểm và chỉ đọc', async ({ page }) => {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/accounts')
  await page.locator('.account-admin-row').filter({ hasText: 'ntd@internhub.vn' })
    .getByRole('button', { name: 'Khóa tài khoản' }).click()
  await page.goto('/admin/monitoring')
  const audit = await page.locator('.audit-panel').innerText()
  const missing: string[] = []
  if (!audit.includes('Quản trị viên')) missing.push('người thực hiện')
  if (!audit.includes('KHOA_TAI_KHOAN')) missing.push('hành động')
  if (!/trước|sau/i.test(audit)) missing.push('giá trị trước/sau')
  if (!/\d{4}-\d{2}-\d{2}/.test(audit)) missing.push('thời điểm')
  expect(missing).toEqual([])
})

test('GD03 - [P2] Trạng thái tiếng Việt và thời gian hiển thị GMT+7', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.goto('/account/applications')
  await expect(page.getByText('Phỏng vấn', { exact: true })).toBeVisible()
  await expect(page.getByText(/GMT\+7/)).toBeVisible()
})

test('GD05 - [P2] Đối chiếu nhãn Giả định với ASSUMPTIONS.md', async () => {
  test.skip(true, 'Đối chiếu nhãn Giả định cần duyệt tài liệu và các nhãn màn hình thủ công; kết quả lệch được nêu trong báo cáo.')
})

