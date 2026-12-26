export type Role = 'UNG_VIEN' | 'NTD' | 'ADMIN'
export type JobStatus = 'NHA' | 'CHO_DUYET' | 'DA_DANG' | 'BI_TU_CHOI' | 'DA_DONG' | 'HET_HAN' | 'DA_GO'
export type AccountStatus = 'CHO_KICH_HOAT' | 'HOAT_DONG' | 'KHOA'

export interface Account {
  id: string
  name: string
  email: string
  password: string
  role: Role
  status: AccountStatus
  failedAttempts: number
  createdAt?: string
  lockedUntil?: number
  avatar?: string
  profile?: CandidateProfile
}

export interface CandidateProfile {
  headline: string
  location: string
  bio: string
  skills: string[]
  education: string
  experience: string
  phone?: string
  major?: string
  graduationDate?: string
  gpa?: number
  cvName?: string
}

export interface ApplicationStatusChange {
  status: Application['status']
  changedAt: string
  changedBy: string
  note?: string
}

export interface CandidateSnapshot {
  name: string
  headline: string
  education: string
  major?: string
  graduationDate?: string
  skills: string[]
  cvName?: string
}

export interface Company {
  id: string
  ownerAccountId?: string
  name: string
  logo: string
  industry: string
  size: string
  location: string
  verified: boolean
  verificationStatus: 'CHUA_XAC_MINH' | 'CHO_XAC_MINH' | 'DA_XAC_MINH' | 'BI_TU_CHOI'
  taxId?: string
  companyEmail?: string
  website?: string
  address?: string
  verificationSubmittedAt?: string
  verificationEvidence?: VerificationEvidence[]
  verificationNote?: string
  description: string
}

export interface VerificationEvidence {
  name: string
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png'
  size: number
  dataUrl: string
}

export interface RiskEvidence {
  signal: 'keyword' | 'external-contact' | 'salary' | 'new-account'
  points: number
  field: string
  match: string
}

export interface Job {
  id: string
  companyId: string
  ownerAccountId?: string
  title: string
  location: string
  type: 'Thực tập' | 'Fresher' | 'Part-time'
  salaryMin: number
  salaryMax: number
  skills: string[]
  description: string
  requirements: string[]
  benefits: string[]
  deadline: string
  status: JobStatus
  postedAt: string
  applicants: number
  featured?: boolean
  submittedAt?: string
  rejectionReason?: string
  removalReason?: string
  riskLevel?: 'Thấp' | 'Trung bình' | 'Cao'
  riskScore?: number
  riskAssessedAt?: string
  riskEvidence?: RiskEvidence[]
  riskReasons?: string[]
}

export interface Application {
  id: string
  jobId: string
  candidateId: string
  status: 'DA_NOP' | 'DANG_XEM_XET' | 'PHONG_VAN' | 'TU_CHOI' | 'DE_NGHI' | 'DA_RUT'
  appliedAt: string
  coverLetter?: string
  candidateSnapshot?: CandidateSnapshot
  statusHistory?: ApplicationStatusChange[]
  rejectionReason?: string
  interviewAt?: string
  interviewLocation?: string
  interviewMode?: 'TRUC_TIEP' | 'TRUC_TUYEN'
  interviewNotes?: string
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  read: boolean
  createdAt: string
  link?: string
}

export interface ViolationReport {
  id: string
  reporterId: string
  targetType: 'TIN' | 'CONG_TY'
  targetId: string
  reason: string
  description: string
  status: 'CHUA_XU_LY' | 'DA_XU_LY'
  resolution?: string
  priority?: boolean
  createdAt: string
}

export interface Category {
  id: string
  name: string
  active: boolean
}

export interface AuditEntry {
  id: string
  action: string
  actorId: string
  detail: string
  createdAt: string
}
