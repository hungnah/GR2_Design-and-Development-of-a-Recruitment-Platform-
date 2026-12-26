import { seedAccounts, seedApplications, seedCompanies, seedJobs, seedNotifications, seedReports, seedRiskKeywords } from './data'
import type { Account, Application, AuditEntry, Category, Company, Job, Notification, ViolationReport } from './types'

const KEY = 'internhub_mock_v1'

export interface Store {
  accounts: Account[]
  companies: Company[]
  jobs: Job[]
  applications: Application[]
  notifications: Notification[]
  currentUserId: string | null
  reports: ViolationReport[]
  riskKeywords: string[]
  categories: Category[]
  audit: AuditEntry[]
}

const seed: Store = {
  accounts: seedAccounts,
  companies: seedCompanies,
  jobs: seedJobs,
  applications: seedApplications,
  notifications: seedNotifications,
  currentUserId: null,
  reports: seedReports,
  riskKeywords: seedRiskKeywords,
  categories: [
    { id: 'cat1', name: 'Công nghệ thông tin', active: true },
    { id: 'cat2', name: 'Ngân hàng - Tài chính', active: true },
    { id: 'cat3', name: 'Thiết kế', active: true },
  ],
  audit: [],
}

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const store = JSON.parse(raw) as Store
      store.reports = store.reports || structuredClone(seedReports)
      store.riskKeywords = store.riskKeywords || structuredClone(seedRiskKeywords)
      store.categories = store.categories || [
        { id: 'cat1', name: 'Công nghệ thông tin', active: true },
        { id: 'cat2', name: 'Ngân hàng - Tài chính', active: true },
        { id: 'cat3', name: 'Thiết kế', active: true },
      ]
      store.audit = store.audit || []
      store.accounts = store.accounts.map((account) => account.profile ? account : {
        ...account,
        profile: account.role === 'UNG_VIEN' ? {
          headline: 'Ứng viên đang tìm cơ hội',
          location: 'Hà Nội',
          bio: '',
          skills: [],
          education: '',
          experience: '',
        } : undefined,
      })
      store.companies = store.companies.map((company) => ({
        ...company,
        verificationStatus: company.verificationStatus || (company.verified ? 'DA_XAC_MINH' : 'CHUA_XAC_MINH'),
      }))
      store.jobs = store.jobs.map((job) => ({
        ...job,
        ownerAccountId: job.ownerAccountId || (job.companyId === 'c4' ? 'ntd1' : undefined),
        riskLevel: job.riskLevel,
        riskEvidence: job.riskEvidence || [],
        riskReasons: job.riskReasons || [],
      }))
      return store
    }
  } catch {
    // localStorage may be unavailable in restricted browsing contexts.
  }
  localStorage.setItem(KEY, JSON.stringify(seed))
  return structuredClone(seed)
}

export function saveStore(store: Store): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
    return true
  } catch {
    return false
  }
}

export function login(store: Store, email: string, password: string):
  { ok: true; account: Account } | { ok: false; message: string } {
  const account = store.accounts.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
  if (!account) return { ok: false, message: 'Email hoặc mật khẩu không chính xác.' }
  if (account.status === 'CHO_KICH_HOAT') return { ok: false, message: 'Tài khoản đang chờ kích hoạt.' }
  if (account.lockedUntil && account.lockedUntil > Date.now()) {
    return { ok: false, message: 'Tài khoản đang bị khóa tạm thời. Vui lòng thử lại sau 15 phút.' }
  }
  if (account.status === 'KHOA') return { ok: false, message: 'Tài khoản đã bị quản trị viên khóa.' }
  if (account.password !== password) {
    account.failedAttempts += 1
    if (account.failedAttempts >= 5) {
      account.lockedUntil = Date.now() + 15 * 60 * 1000
      account.failedAttempts = 0
    }
    return { ok: false, message: 'Email hoặc mật khẩu không chính xác.' }
  }
  account.failedAttempts = 0
  account.lockedUntil = undefined
  return { ok: true, account }
}

export function resetDemo() {
  localStorage.removeItem(KEY)
  window.location.reload()
}

