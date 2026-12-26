import type { Account, Job, RiskEvidence } from './types'

const points = {
  keyword: 50,
  externalContact: 25,
  salary: 20,
  newAccount: 15,
} as const

const salaryThresholds: Record<Job['type'], number> = {
  'Thực tập': 10_000_000,
  Fresher: 25_000_000,
  'Part-time': 15_000_000,
}

const externalContactPattern =
  /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?84|0)(?:[\s().-]*\d){8,10}|(?:https?:\/\/|www\.)\S+|\b(zalo|facebook|messenger|telegram|whatsapp|viber|tiktok)\b/i

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
}

function jobFields(job: Job) {
  return [
    { field: 'Tiêu đề', value: job.title },
    { field: 'Mô tả', value: job.description },
    ...job.requirements.map((value, index) => ({ field: `Yêu cầu ${index + 1}`, value })),
    ...job.benefits.map((value, index) => ({ field: `Quyền lợi ${index + 1}`, value })),
  ]
}

export function assessJobRisk(job: Job, account: Account, riskKeywords: string[]) {
  const fields = jobFields(job).filter(({ value }) => value.trim())
  const evidence: RiskEvidence[] = []
  const keyword = riskKeywords.find((item) =>
    fields.some(({ value }) => normalize(value).includes(normalize(item))),
  )
  if (keyword) {
    const match = fields.find(({ value }) => normalize(value).includes(normalize(keyword)))
    evidence.push({
      signal: 'keyword',
      points: points.keyword,
      field: match!.field,
      match: keyword,
    })
  }

  const contact = fields.find(({ value }) => externalContactPattern.test(value))
  if (contact) {
    const match = contact.value.match(externalContactPattern)?.[0] || contact.value
    evidence.push({
      signal: 'external-contact',
      points: points.externalContact,
      field: contact.field,
      match,
    })
  }

  const threshold = salaryThresholds[job.type]
  if (job.salaryMax > threshold) {
    evidence.push({
      signal: 'salary',
      points: points.salary,
      field: 'Mức lương tối đa',
      match: `${job.salaryMax.toLocaleString('vi-VN')} VND vượt ngưỡng ${job.type.toLowerCase()} ${threshold.toLocaleString('vi-VN')} VND`,
    })
  }

  if (account.createdAt) {
    const createdAt = Date.parse(account.createdAt)
    const age = Date.now() - createdAt
    if (Number.isFinite(createdAt) && age >= 0 && age < 7 * 24 * 60 * 60 * 1000) {
      evidence.push({
        signal: 'new-account',
        points: points.newAccount,
        field: 'Tài khoản nhà tuyển dụng',
        match: 'Đăng ký dưới 7 ngày',
      })
    }
  }

  const score = Math.min(100, evidence.reduce((total, item) => total + item.points, 0))
  const riskLevel: NonNullable<Job['riskLevel']> = score >= 50 ? 'Cao' : score >= 25 ? 'Trung bình' : 'Thấp'
  const riskReasons = evidence.length
    ? evidence.map((item) => `${item.field}: ${item.match} (+${item.points} điểm)`)
    : ['Không phát hiện dấu hiệu bất thường']

  return { score, riskLevel, evidence, riskReasons }
}
