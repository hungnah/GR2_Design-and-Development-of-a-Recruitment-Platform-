import { expect, test as base, type Page } from '@playwright/test'

export const test = base.extend({
  page: async ({ page, context }, runFixture, testInfo) => {
    const errors: string[] = []
    const watchPage = (target: Page) => {
      target.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console.error: ${message.text()}`)
      })
      target.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
    }
    watchPage(page)
    context.on('page', watchPage)
    await runFixture(page)
    if (errors.length) {
      await testInfo.attach('console-errors.txt', {
        body: errors.join('\n'),
        contentType: 'text/plain',
      })
    }
    expect(errors, 'Lỗi console/pageerror trong trình duyệt').toEqual([])
  },
})

export { expect }

export async function openApp(page: Page, path = '/') {
  await page.goto(path)
}

export async function signIn(page: Page, role: 'Ứng viên' | 'Nhà tuyển dụng' | 'Quản trị viên') {
  await page.goto('/login')
  await page.getByRole('button', { name: role, exact: true }).click()
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
}

export async function logout(page: Page) {
  await page.getByRole('button', { name: 'Đăng xuất' }).click()
}

export async function createPendingJob(page: Page, title: string, description: string, salaryMax = 7_000_000) {
  await signIn(page, 'Nhà tuyển dụng')
  await page.goto('/employer/new')
  await page.getByLabel('Tên vị trí').fill(title)
  await page.getByLabel('Lương tối đa (VND)').fill(String(salaryMax))
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('React, TypeScript')
  await page.getByLabel('Mô tả công việc').fill(description)
  await page.getByRole('button', { name: 'Gửi kiểm duyệt' }).click()
  await expect(page.getByText('Đã gửi tin để quản trị viên kiểm duyệt.')).toBeVisible()
  await logout(page)
}

export async function registerCandidate(page: Page, email: string, name: string) {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Đăng ký tài khoản' }).click()
  await page.getByLabel('Họ và tên').fill(name)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu').fill('abc12345')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByRole('button', { name: 'Kích hoạt tài khoản' }).click()
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
}

export async function reportJob(page: Page, jobId: string, description: string) {
  await page.goto(`/jobs/${jobId}`)
  const title = await page.getByRole('heading', { level: 1 }).innerText()
  await page.getByRole('button', { name: 'Báo cáo vi phạm' }).click()
  await page.getByLabel('Mô tả').fill(description)
  await page.getByRole('button', { name: 'Gửi báo cáo' }).click()
  return title
}

export async function assessJob(page: Page, title: string) {
  await signIn(page, 'Quản trị viên')
  await page.goto('/admin/moderation')
  const card = page.locator('.moderation-card').filter({ hasText: title })
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Đánh giá rủi ro' }).click()
  return card
}

export function skipCase(title: string, reason: string) {
  test(title, async () => {
    test.skip(true, reason)
  })
}

