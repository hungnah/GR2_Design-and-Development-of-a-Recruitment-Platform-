import { execSync } from 'node:child_process'
import { test, expect, openApp, signIn, logout } from './support'

test('CB01 - [P1] Trang chủ chạy và không có lỗi console', async ({ page }) => {
  await openApp(page)
  await expect(page.getByRole('heading', { name: /Tìm công việc phù hợp/ })).toBeVisible()
})

test('CB02 - [P2] npm run build không lỗi TypeScript', async () => {
  execSync('npm.cmd run build', { cwd: process.cwd(), encoding: 'utf8', stdio: 'pipe' })
})

test('CB03 - [P1] Đăng nhập nhanh đủ vai trò và đặt lại dữ liệu demo', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible()
  await page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)').fill('Thay đổi kiểm thử')
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
  await logout(page)

  await signIn(page, 'Nhà tuyển dụng')
  await expect(page.getByRole('link', { name: 'Đăng tin tuyển dụng mới' })).toBeVisible()
  await logout(page)

  await signIn(page, 'Quản trị viên')
  await expect(page.getByRole('link', { name: 'Kiểm duyệt' })).toBeVisible()
  await page.getByRole('button', { name: 'Đặt lại dữ liệu demo' }).click()
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible()

  await signIn(page, 'Ứng viên')
  await expect(page.getByLabel('Kỹ năng (phân cách bằng dấu phẩy)')).toHaveValue('JavaScript, React, HTML, CSS')
})

test('CB04 - [P2] Dữ liệu hồ sơ còn sau khi tải lại', async ({ page }) => {
  await signIn(page, 'Ứng viên')
  await page.getByLabel('Giới thiệu').fill('Nội dung cần còn sau tải lại')
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
  await page.reload()
  await expect(page.getByLabel('Giới thiệu')).toHaveValue('Nội dung cần còn sau tải lại')
})

