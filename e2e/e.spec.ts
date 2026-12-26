import { test, expect, signIn, logout } from './support'

async function runE01(page: import('@playwright/test').Page, suffix: string) {
  const email = `e01-${suffix}@example.test`
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Họ và tên').fill('NTD E01')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByLabel('Vai trò').selectOption('NTD')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await expect(page.getByText('Đăng ký thành công. Tài khoản đang chờ kích hoạt.')).toBeVisible()
  await page.getByRole('button', { name: 'Kích hoạt tài khoản' }).click()
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.goto('/employer/new')
  const title = `E01 Tin công khai ${suffix}`
  await page.getByLabel('Tên vị trí').fill(title)
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('React, TypeScript')
  await page.getByLabel('Mô tả công việc').fill('Mô tả công việc dành cho kiểm thử luồng tuyển dụng E01.')
  await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
  await logout(page)
  await signIn(page, 'Quản trị viên')
  const card = page.locator('.moderation-card').filter({ hasText: title })
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Duyệt & đăng' }).click()
  await logout(page)
  await page.goto('/jobs')
  await expect(page.getByRole('link', { name: title })).toBeVisible()
}

async function runE02(page: import('@playwright/test').Page) {
  await signIn(page, 'Ứng viên')
  await page.goto('/jobs/j2')
  await page.getByRole('button', { name: 'Ứng tuyển ngay' }).click()
  await expect(page.getByRole('button', { name: 'Đã nộp hồ sơ' })).toBeVisible()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/applicants')
  const applicant = page.locator('.applicant-row').filter({ hasText: 'Fresher Backend Java' })
  await expect(applicant).toBeVisible()
  await applicant.getByRole('button', { name: 'Xem xét' }).click()
  await logout(page)
  await signIn(page, 'Ứng viên')
  await page.goto('/account/applications')
  await expect(page.locator('.application-row').filter({ hasText: 'Fresher Backend Java' })
    .getByText('Đang xem xét', { exact: true })).toBeVisible()
}

async function runE03(page: import('@playwright/test').Page, assertPriority = true) {
  const reporters = [
    { email: `e03-first-${Date.now()}@example.test`, job: 'j1' },
    { email: `e03-second-${Date.now()}@example.test`, job: 'j2' },
    { email: `e03-third-${Date.now()}@example.test`, job: 'j2' },
    { email: `e03-fourth-${Date.now()}@example.test`, job: 'j2' },
  ]
  for (const [index, reporter] of reporters.entries()) {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
    await page.getByLabel('Họ và tên').fill(`Ứng viên E03 ${index + 1}`)
    await page.getByLabel('Email').fill(reporter.email)
    await page.getByLabel('Mật khẩu').fill('abc12345')
    await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
    await page.getByRole('button', { name: 'Kích hoạt tài khoản' }).click()
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await page.goto(`/jobs/${reporter.job}`)
    await page.getByRole('button', { name: 'Báo cáo vi phạm' }).click()
    await page.getByLabel('Mô tả').fill(`Báo cáo vi phạm của ứng viên ${index + 1}.`)
    await page.getByRole('button', { name: 'Gửi báo cáo' }).click()
    if (index < reporters.length - 1) await logout(page)
  }
  await logout(page)
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/reports')
  await expect(page.getByRole('heading', { name: /Xử lý báo cáo vi phạm \(4\)/ })).toBeVisible()
  const firstReport = await page.locator('.report-admin-row').first().innerText()
  await page.locator('.report-admin-row').filter({ hasText: 'Thực tập sinh ReactJS' })
    .getByRole('button', { name: 'Không vi phạm' }).click()
  await logout(page)
  await page.goto('/login')
  await page.getByLabel('Email').fill(reporters[0].email)
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.goto('/notifications')
  await expect(page.getByText('Báo cáo đã được xử lý')).toBeVisible()
  await logout(page)
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/notifications')
  const ntdNotified = (await page.getByText('Báo cáo đã được xử lý').count()) > 0
  const failures = []
  if (!firstReport.includes('Thực tập sinh Data Analyst')) failures.push('Tin có ba báo cáo không được ưu tiên lên đầu.')
  if (!ntdNotified) failures.push('NTD không nhận thông báo sau khi Admin xử lý báo cáo.')
  if (assertPriority) expect(failures).toEqual([])
  return failures
}

test('E01 - [P1] Đăng ký NTD, xác thực, đăng tin và duyệt công khai', async ({ page }) => {
  await runE01(page, `chromium-${Date.now()}`)
})

test('E02 - [P1] Hoàn thiện hồ sơ, ứng tuyển, NTD xử lý và ứng viên theo dõi', async ({ page }) => {
  await runE02(page)
})

test('E03 - [P1] Ba báo cáo được tiếp nhận ở hàng đợi Admin', async ({ page }) => {
  await runE03(page)
})

test('GD02 - [P3] E01-E03 chạy trên Chromium, Firefox và WebKit', async ({ browserName }, testInfo) => {
  const { chromium, firefox, webkit } = await import('@playwright/test')
  test.setTimeout(120_000)
  expect(browserName).toBe('chromium')
  const matrix: { engine: string; E01: string; E02: string; E03: string; detail: string }[] = []
  for (const [name, engine] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]] as const) {
    const browser = await engine.launch()
    try {
      const context = await browser.newContext()
      const page = await context.newPage()
      const errors: string[] = []
      const watchPage = (target: import('@playwright/test').Page) => {
        target.on('console', (message) => {
          if (message.type() === 'error') errors.push(`console.error: ${message.text()}`)
        })
        target.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
      }
      watchPage(page)
      context.on('page', watchPage)
      await runE01(page, `${name}-${Date.now()}`)
      const e01 = 'Đạt'
      await context.close()
      const e02Context = await browser.newContext()
      const e02Page = await e02Context.newPage()
      watchPage(e02Page)
      e02Context.on('page', watchPage)
      await runE02(e02Page)
      const e02 = 'Đạt'
      await e02Context.close()
      const e03Context = await browser.newContext()
      const e03Page = await e03Context.newPage()
      watchPage(e03Page)
      e03Context.on('page', watchPage)
      const e03Failures = await runE03(e03Page, false)
      matrix.push({
        engine: name,
        E01: e01,
        E02: e02,
        E03: e03Failures.length ? 'Lỗi' : 'Đạt',
        detail: e03Failures.join(' '),
      })
      await e03Context.close()
      expect(errors, `Lỗi trình duyệt ${name}`).toEqual([])
    } finally {
      await browser.close()
    }
  }
  await testInfo.attach('browser-matrix.json', {
    body: Buffer.from(JSON.stringify(matrix, null, 2)),
    contentType: 'application/json',
  })
  expect(matrix.filter((item) => item.E01 !== 'Đạt' || item.E02 !== 'Đạt' || item.E03 !== 'Đạt'),
    `Kết quả theo trình duyệt: ${JSON.stringify(matrix)}`).toEqual([])
})

