import { useMemo, useState } from 'react'
import { Bell, BriefcaseBusiness, ChevronRight, LogOut, MapPin, Search, ShieldCheck } from 'lucide-react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { loadStore, login, resetDemo, saveStore } from './mockStore'
import { calculateJobMatch } from './recommendation'
import { assessJobRisk } from './riskAssessment'
import type { Account, Application, Job, VerificationEvidence } from './types'

async function readVerificationEvidence(file: File): Promise<VerificationEvidence> {
  if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name}: tệp không được vượt quá 5 MB.`)
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const pdf = String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-'
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    .every((value, index) => bytes[index] === value)
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const mimeType = pdf ? 'application/pdf' : png ? 'image/png' : jpeg ? 'image/jpeg' : undefined
  const extension = file.name.split('.').pop()?.toLowerCase()
  const matchingExtension = mimeType === 'application/pdf' ? extension === 'pdf'
    : mimeType === 'image/png' ? extension === 'png' : mimeType === 'image/jpeg' && ['jpg', 'jpeg'].includes(extension || '')
  if (!mimeType || !matchingExtension) {
    throw new Error(`${file.name}: chỉ chấp nhận PDF, JPG hoặc PNG đúng định dạng thực tế.`)
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error(`Không đọc được tệp ${file.name}.`))
    reader.onerror = () => reject(new Error(`Không đọc được tệp ${file.name}.`))
    reader.readAsDataURL(file)
  })
  return { name: file.name, mimeType, size: file.size, dataUrl }
}

function formatSalary(value: number) {
  return `${(value / 1000000).toLocaleString('vi-VN')} triệu`
}

function missingCandidateProfileFields(account: Account) {
  const profile = account.profile
  const missing: string[] = []
  if (account.name.trim().length < 2) missing.push('Họ và tên')
  if (!profile?.education.trim()) missing.push('Trường')
  if (!profile?.major?.trim()) missing.push('Chuyên ngành')
  if (!profile?.graduationDate?.trim()) missing.push('Thời điểm tốt nghiệp')
  if (!profile?.skills.length) missing.push('Kỹ năng')
  if (!profile?.cvName) missing.push('CV')
  return missing
}

function isJobAcceptingApplications(job: Job) {
  return job.status === 'DA_DANG' && new Date(`${job.deadline}T23:59:59+07:00`).getTime() >= Date.now()
}

function Header({ account, unread, onLogout }: { account: Account | null; unread: number; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <header className="topbar">
      <Link className="brand" to="/">
        <span className="brand-mark">IH</span>
        <span>InternHub</span>
      </Link>
      <nav className="nav-links" aria-label="Điều hướng chính">
        {account?.role !== 'NTD' && account?.role !== 'ADMIN' && <Link to="/jobs">Tìm việc</Link>}
        {account?.role === 'UNG_VIEN' && (
          <>
            <Link to="/account/applications">Đơn ứng tuyển</Link>
            <Link to="/account/recommendations">Việc phù hợp</Link>
          </>
        )}
        {account?.role === 'NTD' && (
          <>
            <Link to="/employer/new">Đăng tin tuyển dụng mới</Link>
            <Link to="/employer/jobs">Tin tuyển dụng của tôi</Link>
            <Link to="/employer/applicants">Hồ sơ ứng tuyển</Link>
          </>
        )}
        {account?.role === 'ADMIN' && (
          <>
            <Link to="/admin/moderation">Kiểm duyệt</Link>
            <Link to="/admin/accounts">Tài khoản</Link>
            <Link to="/admin/reports">Báo cáo</Link>
            <Link to="/admin/categories">Danh mục</Link>
            <Link to="/admin/monitoring">Giám sát &amp; dữ liệu</Link>
          </>
        )}
      </nav>
      <div className="header-actions">
        {account ? (
          <>
            <button className="icon-button" title="Thông báo" onClick={() => navigate('/notifications')}>
              <Bell size={20} />
              {unread > 0 && <span className="badge">{unread}</span>}
            </button>
            <button className="account-button" onClick={() => setOpen(!open)}>
              <span className="avatar">{account.name.charAt(0)}</span>
              <span>{account.name}</span>
            </button>
            <button className="logout-button" onClick={onLogout} aria-label="Đăng xuất">
              <LogOut size={16} />
              <span>Đăng xuất</span>
            </button>
            {open && (
              <div className="account-menu">
                <button onClick={() => navigate('/account')}>Tài khoản</button>
                <button onClick={() => navigate('/notifications')}>Thông báo</button>
              </div>
            )}
          </>
        ) : (
          <>
            <Link className="button ghost" to="/login">Đăng nhập</Link>
            <Link className="button primary" to="/login">Đăng ký</Link>
          </>
        )}
      </div>
    </header>
  )
}

function JobCard({ job }: { job: Job }) {
  const store = loadStore()
  const company = store.companies.find((item) => item.id === job.companyId)
  return (
    <article className="job-card">
      <div className="company-logo">{company?.logo}</div>
      <div className="job-card-content">
        <div className="job-card-top">
          <div>
            {job.featured && <span className="featured">Nổi bật</span>}
            <Link className="job-title" to={`/jobs/${job.id}`}>{job.title}</Link>
            <p className="company-name">{company?.name} {company?.verified && <span className="verified">✓</span>}</p>
          </div>
          <button className="bookmark" aria-label="Lưu tin">♡</button>
        </div>
        <div className="job-meta">
          <span><MapPin size={15} />{job.location}</span>
          <span><BriefcaseBusiness size={15} />{job.type}</span>
          <strong>{formatSalary(job.salaryMin)} – {formatSalary(job.salaryMax)}</strong>
        </div>
        <div className="skill-row">
          {job.skills.map((skill) => <span className="skill" key={skill}>{skill}</span>)}
        </div>
      </div>
    </article>
  )
}

function Home() {
  const store = loadStore()
  const [keyword, setKeyword] = useState('')
  const [location, setLocation] = useState('')
  const navigate = useNavigate()
  const featured = store.jobs.filter((job) => job.status === 'DA_DANG')
  const filtered = featured.filter((job) =>
    `${job.title} ${job.skills.join(' ')}`.toLowerCase().includes(keyword.toLowerCase()) &&
    (!location || job.location === location),
  )

  function search() {
    navigate(`/jobs?q=${encodeURIComponent(keyword)}&location=${encodeURIComponent(location)}`)
  }

  return (
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Cơ hội nghề nghiệp dành cho người mới</span>
          <h1>Tìm công việc phù hợp với <span>khởi đầu của bạn</span></h1>
          <p>Khám phá việc thực tập, Fresher và Part-time từ các doanh nghiệp uy tín.</p>
          <div className="search-box">
            <label>
              <Search size={20} />
              <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Tên công việc, kỹ năng..." />
            </label>
            <label>
              <MapPin size={20} />
              <select value={location} onChange={(event) => setLocation(event.target.value)}>
                <option value="">Tất cả địa điểm</option>
                <option>Hà Nội</option>
                <option>TP. Hồ Chí Minh</option>
              </select>
            </label>
            <button className="button primary search-button" onClick={search}>Tìm kiếm</button>
          </div>
        </div>
        <div className="hero-stats">
          <div><strong>{store.jobs.length * 124}</strong><span>Việc làm</span></div>
          <div><strong>{store.companies.length * 18}</strong><span>Doanh nghiệp</span></div>
          <div><strong>{store.accounts.filter((item) => item.role === 'UNG_VIEN').length * 310}</strong><span>Ứng viên</span></div>
        </div>
      </section>
      <section className="content-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Việc làm mới nhất</span>
            <h2>Cơ hội đang tuyển dụng</h2>
          </div>
          <Link to="/jobs">Xem tất cả <ChevronRight size={17} /></Link>
        </div>
        <div className="job-grid">
          {filtered.map((job) => <JobCard job={job} key={job.id} />)}
        </div>
      </section>
    </main>
  )
}

function EmployerWelcome({ account }: { account: Account | null }) {
  if (!account || account.role !== 'NTD') return <Home />
  const store = loadStore()
  const company = store.companies.find((item) => item.ownerAccountId === account.id)
  const jobs = store.jobs.filter((job) => job.ownerAccountId === account.id)
  const jobIds = new Set(jobs.map((job) => job.id))
  const applications = store.applications.filter((application) => jobIds.has(application.jobId))

  return (
    <main className="employer-welcome">
      <section className="employer-hero">
        <div>
          <span className="eyebrow">InternHub dành cho nhà tuyển dụng</span>
          <h1>Chào mừng, {account.name}</h1>
          <p>Thu hút nhân tài trẻ, quản lý tin tuyển dụng và theo dõi ứng viên của {company?.name || 'doanh nghiệp bạn'}.</p>
          <Link className="button primary" to="/employer/jobs">Quản lý tuyển dụng</Link>
        </div>
        <div className="employer-welcome-mark"><BriefcaseBusiness size={54} /></div>
      </section>
      <section className="employer-overview">
        <div><strong>{jobs.length}</strong><span>Tin tuyển dụng</span></div>
        <div><strong>{jobs.filter((job) => job.status === 'CHO_DUYET').length}</strong><span>Đang chờ duyệt</span></div>
        <div><strong>{applications.length}</strong><span>Hồ sơ ứng tuyển</span></div>
      </section>
      <section className="employer-welcome-grid">
        <article className="employer-welcome-card">
          <span className="eyebrow">Hồ sơ doanh nghiệp</span>
          <h2>{company?.name || 'Hoàn thiện hồ sơ công ty'}</h2>
          <p>{company?.industry || 'Ngành nghề chưa cập nhật'} · {company?.location || 'Địa điểm chưa cập nhật'}</p>
          <p>{company?.description || 'Thêm thông tin doanh nghiệp để giúp ứng viên hiểu hơn về công ty.'}</p>
          <Link to="/account">Chỉnh sửa tài khoản và công ty →</Link>
        </article>
        <article className="employer-welcome-card">
          <span className="eyebrow">Bắt đầu nhanh</span>
          <h2>Tìm ứng viên phù hợp</h2>
          <p>Tạo tin rõ ràng, thêm kỹ năng cần thiết và theo dõi hồ sơ ngay trên bảng điều khiển.</p>
          <Link to="/employer/new">Tạo tin tuyển dụng →</Link>
        </article>
      </section>
    </main>
  )
}

function AdminWelcome({ account }: { account: Account | null }) {
  if (!account || account.role !== 'ADMIN') return <Home />
  const store = loadStore()
  const pendingJobs = store.jobs.filter((job) => job.status === 'CHO_DUYET').length
  const pendingReports = store.reports.filter((report) => report.status === 'CHUA_XU_LY').length
  const lockedAccounts = store.accounts.filter((item) => item.status === 'KHOA').length
  return (
    <main className="employer-welcome admin-welcome">
      <section className="employer-hero">
        <div>
          <span className="eyebrow">InternHub · Quản trị hệ thống</span>
          <h1>Chào mừng, {account.name}</h1>
          <p>Điều phối kiểm duyệt, quản lý tài khoản và theo dõi hoạt động nền tảng từ một nơi.</p>
          <Link className="button primary" to="/admin/moderation">Mở bảng quản trị</Link>
        </div>
        <div className="employer-welcome-mark admin-welcome-mark"><ShieldCheck size={56} /></div>
      </section>
      <section className="employer-overview">
        <div><strong>{pendingJobs}</strong><span>Tin chờ kiểm duyệt</span></div>
        <div><strong>{pendingReports}</strong><span>Báo cáo chưa xử lý</span></div>
        <div><strong>{lockedAccounts}</strong><span>Tài khoản đang khóa</span></div>
      </section>
      <section className="admin-welcome-grid">
        <Link to="/admin/moderation"><strong>Kiểm duyệt tin</strong><span>Xếp hàng duyệt và đánh giá rủi ro tin tuyển dụng.</span></Link>
        <Link to="/admin/accounts"><strong>Quản lý tài khoản</strong><span>Xem trạng thái và khóa hoặc mở khóa tài khoản.</span></Link>
        <Link to="/admin/reports"><strong>Xử lý báo cáo</strong><span>Tiếp nhận và cập nhật kết quả báo cáo vi phạm.</span></Link>
        <Link to="/admin/categories"><strong>Quản lý danh mục</strong><span>Thêm, tắt hoặc kích hoạt danh mục hệ thống.</span></Link>
        <Link to="/admin/monitoring"><strong>Giám sát &amp; dữ liệu</strong><span>Theo dõi nhật ký, sao lưu và khôi phục dữ liệu.</span></Link>
      </section>
    </main>
  )
}

function JobsPage() {
  const store = loadStore()
  const params = new URLSearchParams(window.location.search)
  const [keyword, setKeyword] = useState(params.get('q') || '')
  const [location, setLocation] = useState(params.get('location') || '')
  const [type, setType] = useState('')
  const jobs = store.jobs.filter((job) => {
    const matchesKeyword = `${job.title} ${job.skills.join(' ')}`.toLowerCase().includes(keyword.toLowerCase())
    return job.status === 'DA_DANG' && matchesKeyword &&
      (!location || job.location === location) && (!type || job.type === type)
  })
  return (
    <main className="page-container">
      <div className="page-title">
        <span className="eyebrow">Kết quả tìm kiếm</span>
        <h1>Tìm việc làm</h1>
        <p>{jobs.length} công việc phù hợp</p>
      </div>
      <div className="jobs-layout">
        <aside className="filters">
          <h3>Bộ lọc</h3>
          <label>Từ khóa<input value={keyword} onChange={(e) => setKeyword(e.target.value)} /></label>
          <label>Địa điểm<select value={location} onChange={(e) => setLocation(e.target.value)}><option value="">Tất cả</option><option>Hà Nội</option><option>TP. Hồ Chí Minh</option></select></label>
          <label>Loại công việc<select value={type} onChange={(e) => setType(e.target.value)}><option value="">Tất cả</option><option>Thực tập</option><option>Fresher</option><option>Part-time</option></select></label>
        </aside>
        <div className="job-list">{jobs.map((job) => <JobCard job={job} key={job.id} />)}</div>
      </div>
    </main>
  )
}

function JobDetail({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  const { id } = useParams()
  const store = loadStore()
  const navigate = useNavigate()
  const location = useLocation()
  const job = store.jobs.find((item) => item.id === id)
  if (!job) return <Navigate to="/jobs" />
  const jobId = job.id
  const company = store.companies.find((item) => item.id === job.companyId)
  const alreadyApplied = store.applications.some((item) => item.jobId === job.id && item.candidateId === account?.id)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Tin giả mạo')
  const [reportDescription, setReportDescription] = useState('')
  const [reportMessage, setReportMessage] = useState('')
  const [applicationMessage, setApplicationMessage] = useState('')
  const [coverLetter, setCoverLetter] = useState('')
  const [analysisOpen, setAnalysisOpen] = useState(false)

  function submitReport() {
    if (!account) return navigate('/login')
    if (!reportDescription.trim()) {
      setReportMessage('Vui lòng mô tả vi phạm.')
      return
    }
    const current = loadStore()
    const previousReport = current.reports.find((item) =>
      item.reporterId === account.id && item.targetType === 'TIN' && item.targetId === jobId,
    )
    if (previousReport) {
      const submittedAt = new Date(previousReport.createdAt).toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      })
      setReportMessage(`Bạn đã báo cáo tin này lúc ${submittedAt}.`)
      setReportOpen(true)
      return
    }
    const createdAt = new Date().toISOString()
    current.reports.push({
      id: `r${Date.now()}`, reporterId: account.id, targetType: 'TIN', targetId: jobId,
      reason: reportReason, description: reportDescription.trim(), status: 'CHUA_XU_LY',
      createdAt,
    })
    const openReports = current.reports.filter((item) =>
      item.targetType === 'TIN' && item.targetId === jobId && item.status === 'CHUA_XU_LY',
    )
    openReports.forEach((item) => { item.priority = openReports.length >= 3 })
    if (!saveStore(current)) {
      setReportMessage('Không thể lưu báo cáo vào bộ nhớ trình duyệt.')
      return
    }
    setReportOpen(false)
    setReportDescription('')
    setReportMessage('Đã gửi báo cáo vi phạm.')
    onMutate()
  }

  function apply() {
    if (!account) return navigate('/login', { state: { returnTo: location.pathname } })
    if (account.role !== 'UNG_VIEN') return
    const current = loadStore()
    const currentJob = current.jobs.find((item) => item.id === jobId)
    const candidate = current.accounts.find((item) => item.id === account.id)
    if (!currentJob || !isJobAcceptingApplications(currentJob)) {
      setApplicationMessage('Tin không còn nhận hồ sơ.')
      return
    }
    if (!candidate) {
      setApplicationMessage('Không tìm thấy hồ sơ ứng viên.')
      return
    }
    if (current.applications.some((item) => item.jobId === jobId && item.candidateId === candidate.id)) {
      setApplicationMessage('Bạn đã nộp hồ sơ cho tin này.')
      onMutate()
      return
    }
    const missing = missingCandidateProfileFields(candidate)
    if (missing.length) {
      setApplicationMessage(`Hồ sơ còn thiếu: ${missing.join(', ')}.`)
      return
    }
    if (coverLetter.length > 2000) {
      setApplicationMessage('Thư giới thiệu không được vượt quá 2.000 ký tự.')
      return
    }
    const now = new Date().toISOString()
    const application: Application = {
      id: `a${Date.now()}`,
      jobId: currentJob.id,
      candidateId: candidate.id,
      status: 'DA_NOP',
      appliedAt: now,
      coverLetter: coverLetter.trim(),
      candidateSnapshot: {
        name: candidate.name,
        headline: candidate.profile?.headline || '',
        education: candidate.profile?.education || '',
        major: candidate.profile?.major,
        graduationDate: candidate.profile?.graduationDate,
        skills: [...(candidate.profile?.skills || [])],
        cvName: candidate.profile?.cvName,
      },
      statusHistory: [{ status: 'DA_NOP', changedAt: now, changedBy: candidate.id }],
    }
    current.applications.push(application)
    currentJob.applicants += 1
    if (currentJob.ownerAccountId) {
      current.notifications.push({
        id: `n${Date.now()}`,
        userId: currentJob.ownerAccountId,
        title: 'Ứng viên mới nộp hồ sơ',
        message: `${candidate.name} đã ứng tuyển vị trí ${currentJob.title}.`,
        read: false,
        createdAt: now,
        link: '/employer/applicants',
      })
    }
    if (!saveStore(current)) {
      setApplicationMessage('Không thể lưu hồ sơ ứng tuyển vào bộ nhớ trình duyệt.')
      return
    }
    setApplicationMessage('Đã nộp hồ sơ thành công.')
    onMutate()
  }

  const match = account?.profile ? calculateJobMatch(job, account.profile) : undefined
  const jobOpen = isJobAcceptingApplications(job)

  return (
    <main className="page-container detail-page">
      <section className="detail-card">
        <div className="detail-heading">
          <div className="company-logo large">{company?.logo}</div>
          <div>
            <h1>{job.title}</h1>
            <p className="company-name">{company?.name} {company?.verified && <span className="verified">✓ Đã xác minh</span>}</p>
          </div>
        </div>
        <div className="detail-meta">
          <span><MapPin size={18} />{job.location}</span>
          <span><BriefcaseBusiness size={18} />{job.type}</span>
          <strong>{formatSalary(job.salaryMin)} – {formatSalary(job.salaryMax)}</strong>
        </div>
        <div className="detail-section"><h2>Mô tả công việc</h2><p>{job.description}</p></div>
        <div className="detail-section"><h2>Yêu cầu ứng viên</h2><ul>{job.requirements.map((item) => <li key={item}>{item}</li>)}</ul></div>
        <div className="detail-section"><h2>Quyền lợi</h2><ul>{job.benefits.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </section>
      <aside className="apply-card">
        <h3>Thông tin tuyển dụng</h3>
        <p><strong>Hạn nộp:</strong> {job.deadline}</p>
        <p><strong>Ứng tuyển:</strong> {job.applicants} người</p>
        {account?.role !== 'NTD' && account?.role !== 'ADMIN' && (
          <>
            {account?.role === 'UNG_VIEN' && (
              <>
                <label className="cover-letter-field">Thư giới thiệu (không bắt buộc, tối đa 2.000 ký tự)
                  <textarea value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} maxLength={5000} rows={4} />
                </label>
                <button className="button ghost full" onClick={() => {
                  if (!account.profile?.skills.length) {
                    setApplicationMessage('Hãy cập nhật kỹ năng trong hồ sơ trước khi phân tích.')
                    return
                  }
                  setAnalysisOpen(true)
                }}>Phân tích mức phù hợp</button>
              </>
            )}
            <button className="button primary apply-button" onClick={apply} disabled={alreadyApplied || !jobOpen}>
              {alreadyApplied ? 'Đã nộp hồ sơ' : jobOpen ? 'Ứng tuyển ngay' : 'Tin không còn nhận hồ sơ'}
            </button>
            {alreadyApplied && <Link to="/account/applications">Theo dõi hồ sơ</Link>}
            {applicationMessage && (
              <div className="alert info" role="status">
                {applicationMessage}
                {applicationMessage.startsWith('Hồ sơ còn thiếu') && <> <Link to="/account">Cập nhật hồ sơ</Link></>}
              </div>
            )}
            {analysisOpen && match && (
              <section className="match-analysis" aria-label="Phân tích mức phù hợp">
                <button className="analysis-close" onClick={() => setAnalysisOpen(false)} aria-label="Đóng phân tích">×</button>
                <h4>Phân tích mức phù hợp</h4>
                <p><strong>Điểm tham khảo: {match.score}/100</strong></p>
                <p>Đã đáp ứng: {match.matchedSkills.join(', ') || 'Chưa có kỹ năng khớp'}</p>
                <p>Còn thiếu (Bắt buộc): {match.missingRequiredSkills.join(', ') || 'Không có'}</p>
                <p>Tỷ lệ kỹ năng bắt buộc: {job.skills.length ? Math.round(match.matchedSkills.length / job.skills.length * 100) : 0}%</p>
                <p>Thông tin tham khảo: {job.type} · {job.location}</p>
                <small>Điểm chỉ mang tính tham khảo, không bảo đảm kết quả tuyển dụng.</small>
                <p><Link to="/account">Cập nhật kỹ năng</Link></p>
              </section>
            )}
          </>
        )}
        <button className="button ghost full">Lưu công việc</button>
        <button className="button ghost full report-button" onClick={() => account ? setReportOpen(!reportOpen) : navigate('/login')}>Báo cáo vi phạm</button>
        {reportOpen && (
          <div className="report-form">
            {reportMessage && <p>{reportMessage}</p>}
            <label>Lý do<select value={reportReason} onChange={(e) => setReportReason(e.target.value)}><option>Tin giả mạo</option><option>Nội dung không phù hợp</option><option>Lương hoặc điều kiện gian dối</option><option>Spam</option></select></label>
            <label>Mô tả<textarea value={reportDescription} onChange={(e) => setReportDescription(e.target.value)} rows={3} /></label>
            <button className="button primary full" onClick={submitReport}>Gửi báo cáo</button>
          </div>
        )}
      </aside>
    </main>
  )
}

function LoginPage({ onLogin }: { onLogin: (account: Account) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [name, setName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [role, setRole] = useState<Account['role']>('UNG_VIEN')
  const navigate = useNavigate()
  const location = useLocation()
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const store = loadStore()
    if (mode === 'forgot') {
      const account = store.accounts.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
      setMessage(account ? 'Đã gửi liên kết đặt lại mật khẩu đến email của bạn.' : 'Không tìm thấy tài khoản với email này.')
      return
    }
    if (mode === 'register') {
      if (store.accounts.some((item) => item.email.toLowerCase() === email.trim().toLowerCase())) {
        setMessage('Email này đã được sử dụng.')
        return
      }
      if (role === 'NTD' && companyName.trim().length < 2) {
        setMessage('Tên công ty phải có ít nhất 2 ký tự.')
        return
      }
      const createdAt = new Date().toISOString()
      const account: Account = {
        id: `acc${Date.now()}`, name: name.trim() || email.split('@')[0], email: email.trim().toLowerCase(),
        password, role, status: 'CHO_KICH_HOAT', failedAttempts: 0, createdAt,
        profile: role === 'UNG_VIEN' ? { headline: 'Ứng viên mới', location: '', bio: '', skills: [], education: '', experience: '' } : undefined,
      }
      store.accounts.push(account)
      if (role === 'NTD') {
        store.companies.push({
          id: `co${Date.now()}`,
          ownerAccountId: account.id,
          name: companyName.trim(),
          logo: companyName.trim().slice(0, 2).toUpperCase(),
          industry: '',
          size: '',
          location: '',
          verified: false,
          verificationStatus: 'CHUA_XAC_MINH',
          description: '',
        })
      }
      store.notifications.push({
        id: `n${Date.now()}`, userId: account.id, title: 'Tài khoản đang chờ kích hoạt',
        message: 'Tài khoản demo đã được tạo. Nhấn “Kích hoạt tài khoản” để hoàn tất.', read: false,
        createdAt: new Date().toISOString(), link: '/login',
      })
      saveStore(store)
      setMessage('Đăng ký thành công. Tài khoản đang chờ kích hoạt.')
      setMode('login')
      return
    }
    const result = login(store, email, password)
    if (!result.ok) {
      saveStore(store)
      setMessage(result.message)
      return
    }
    store.currentUserId = result.account.id
    saveStore(store)
    onLogin(result.account)
    const returnTo = location.state?.returnTo
    const destination = result.account.role === 'UNG_VIEN' && typeof returnTo === 'string' && returnTo.startsWith('/jobs/')
      ? returnTo
      : result.account.role === 'NTD' ? '/employer' : result.account.role === 'ADMIN' ? '/admin' : '/account'
    navigate(destination)
  }

  function activateAccount() {
    const store = loadStore()
    const account = store.accounts.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
    if (!account) {
      setMessage('Không tìm thấy tài khoản để kích hoạt.')
      return
    }
    account.status = 'HOAT_DONG'
    account.failedAttempts = 0
    account.lockedUntil = undefined
    saveStore(store)
    setMessage('Tài khoản đã được kích hoạt. Bạn có thể đăng nhập.')
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/"><span className="brand-mark">IH</span><span>InternHub</span></Link>
        <h1>{mode === 'register' ? 'Tạo tài khoản' : mode === 'forgot' ? 'Quên mật khẩu' : 'Chào mừng trở lại'}</h1>
        <p>{mode === 'register' ? 'Tạo tài khoản ứng viên hoặc nhà tuyển dụng.' : mode === 'forgot' ? 'Nhận liên kết đặt lại mật khẩu.' : 'Đăng nhập để quản lý hồ sơ và cơ hội nghề nghiệp.'}</p>
        {message && <div className="alert error">{message}</div>}
        <form onSubmit={submit}>
          {mode === 'register' && <label>Họ và tên<input value={name} onChange={(e) => setName(e.target.value)} required /></label>}
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          {mode !== 'forgot' && <label>Mật khẩu<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>}
          {mode === 'register' && (
            <>
              <label>Vai trò<select value={role} onChange={(e) => setRole(e.target.value as Account['role'])}><option value="UNG_VIEN">Ứng viên</option><option value="NTD">Nhà tuyển dụng</option></select></label>
              {role === 'NTD' && (
                <>
                  <label>Tên công ty<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} minLength={2} maxLength={200} required /></label>
                  <p className="span-2">Công ty mới sẽ ở trạng thái Chưa xác minh.</p>
                </>
              )}
            </>
          )}
          <button className="button primary full" type="submit">{mode === 'register' ? 'Đăng ký' : mode === 'forgot' ? 'Gửi yêu cầu' : 'Đăng nhập'}</button>
        </form>
        <div className="auth-links">
          {mode !== 'login' && <button onClick={() => setMode('login')}>Đăng nhập</button>}
          {mode !== 'register' && <button onClick={() => setMode('register')}>Đăng ký tài khoản</button>}
          {mode !== 'forgot' && <button onClick={() => setMode('forgot')}>Quên mật khẩu</button>}
          {mode === 'login' && email && <button onClick={activateAccount}>Kích hoạt tài khoản</button>}
        </div>
        <div className="demo-accounts">
          <strong>Tài khoản demo</strong>
          <button onClick={() => { setEmail('ungvien@internhub.vn'); setPassword('demo123') }}>Ứng viên</button>
          <button onClick={() => { setEmail('ntd@internhub.vn'); setPassword('demo123') }}>Nhà tuyển dụng</button>
          <button onClick={() => { setEmail('admin@internhub.vn'); setPassword('demo123') }}>Quản trị viên</button>
        </div>
      </section>
    </main>
  )
}

function AccountPage({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  if (!account) return <Navigate to="/login" />
  if (account.role !== 'UNG_VIEN') return <Navigate to="/" />
  const activeAccount = account
  const store = loadStore()
  const applications = store.applications.filter((item) => item.candidateId === activeAccount.id)
  const profile = activeAccount.profile
  const locationPath = useLocation().pathname
  const activeTab = locationPath.endsWith('/applications')
    ? 'applications'
    : locationPath.endsWith('/recommendations')
      ? 'recommendations'
      : 'profile'
  const [candidateName, setCandidateName] = useState(activeAccount.name)
  const [headline, setHeadline] = useState(profile?.headline || '')
  const [location, setLocation] = useState(profile?.location || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [skills, setSkills] = useState(profile?.skills.join(', ') || '')
  const [education, setEducation] = useState(profile?.education || '')
  const [experience, setExperience] = useState(profile?.experience || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [major, setMajor] = useState(profile?.major || '')
  const [graduationDate, setGraduationDate] = useState(profile?.graduationDate || '')
  const [gpa, setGpa] = useState(profile?.gpa?.toString() || '')
  const [cvName, setCvName] = useState(profile?.cvName || '')
  const [profileMessage, setProfileMessage] = useState('')
  const [cvError, setCvError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [recommendationPage, setRecommendationPage] = useState(0)
  const statusLabels: Record<string, string> = {
    DA_NOP: 'Đã nộp', DANG_XEM_XET: 'Đang xem xét', PHONG_VAN: 'Phỏng vấn',
    TU_CHOI: 'Bị từ chối', DE_NGHI: 'Đề nghị nhận việc', DA_RUT: 'Đã rút',
  }

  function saveProfile() {
    const errors: Record<string, string> = {}
    const normalizedPhone = phone.replace(/[\s()-]/g, '')
    if (candidateName.trim().length < 2 || candidateName.trim().length > 100) {
      errors.name = 'Họ và tên phải có từ 2 đến 100 ký tự.'
    }
    if (normalizedPhone && !/^(?:\+?84|0)(?:3|5|7|8|9)\d{8}$/.test(normalizedPhone)) {
      errors.phone = 'Số điện thoại Việt Nam không hợp lệ.'
    }
    if (education.trim().length < 2 || education.trim().length > 200) {
      errors.education = 'Trường phải có từ 2 đến 200 ký tự.'
    }
    if (major.trim().length < 2) errors.major = 'Chuyên ngành là bắt buộc.'
    if (!graduationDate) errors.graduationDate = 'Thời điểm tốt nghiệp là bắt buộc.'
    const numericGpa = gpa.trim() ? Number(gpa) : undefined
    if (numericGpa !== undefined && (!Number.isFinite(numericGpa) || numericGpa < 0 || numericGpa > 4)) {
      errors.gpa = 'GPA phải nằm trong khoảng 0.00 đến 4.00.'
    }
    setFieldErrors(errors)
    if (errors.name || errors.phone || errors.gpa) {
      setProfileMessage('Vui lòng kiểm tra các trường được đánh dấu.')
      return
    }
    const current = loadStore()
    const currentAccount = current.accounts.find((item) => item.id === activeAccount.id)
    if (!currentAccount) return
    currentAccount.name = candidateName.trim()
    currentAccount.profile = {
      headline: headline.trim(),
      location: location.trim(),
      bio: bio.trim(),
      skills: skills.split(',').map((item) => item.trim()).filter(Boolean),
      education: education.trim(),
      experience: experience.trim(),
      phone: normalizedPhone,
      major: major.trim(),
      graduationDate,
      gpa: numericGpa,
      cvName: cvName || undefined,
    }
    if (!saveStore(current)) {
      setProfileMessage('Không thể lưu hồ sơ vào bộ nhớ trình duyệt.')
      return
    }
    setRecommendationPage(0)
    onMutate()
    setProfileMessage(Object.keys(errors).length
      ? 'Đã lưu hồ sơ nháp; hãy bổ sung các trường được đánh dấu trước khi ứng tuyển.'
      : 'Đã lưu hồ sơ ứng viên.')
  }

  async function uploadCv(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setCvError('CV không được vượt quá 5 MB.')
      return
    }
    try {
      const header = new Uint8Array(await file.slice(0, 5).arrayBuffer())
      const isPdf = String.fromCharCode(...header) === '%PDF-' && file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) {
        setCvError('CV phải là tệp PDF hợp lệ.')
        return
      }
    } catch {
      setCvError(`Không đọc được tệp ${file.name}.`)
      return
    }
    setCvName(file.name)
    setCvError('')
    setProfileMessage(`Đã chọn CV ${file.name}. Nhấn Lưu hồ sơ để lưu thay đổi.`)
  }

  function withdrawApplication(applicationId: string) {
    const current = loadStore()
    const application = current.applications.find((item) => item.id === applicationId)
    if (!application || application.candidateId !== activeAccount.id) return
    if (!['DA_NOP', 'DANG_XEM_XET'].includes(application.status)) {
      setProfileMessage('Không thể rút đơn ở trạng thái hiện tại.')
      return
    }
    application.status = 'DA_RUT'
    const changedAt = new Date().toISOString()
    application.statusHistory = [...(application.statusHistory || []), {
      status: 'DA_RUT', changedAt, changedBy: activeAccount.id,
    }]
    const job = current.jobs.find((item) => item.id === application.jobId)
    if (job) job.applicants = Math.max(0, job.applicants - 1)
    const ntdId = job?.ownerAccountId
    if (ntdId) {
      current.notifications.push({
        id: `n${Date.now()}`, userId: ntdId, title: 'Ứng viên đã rút hồ sơ',
        message: `${activeAccount.name} đã rút đơn ứng tuyển vị trí ${job?.title}.`,
        read: false, createdAt: new Date().toISOString(), link: '/employer/applicants',
      })
    }
    if (!saveStore(current)) {
      setProfileMessage('Không thể lưu trạng thái rút hồ sơ.')
      return
    }
    onMutate()
    setProfileMessage('Đã rút đơn ứng tuyển.')
  }

  const candidateProfile = activeAccount.profile
  const candidateSkills = candidateProfile?.skills || []
  const appliedJobIds = new Set(applications.map((item) => item.jobId))
  const recommendations = candidateProfile && candidateSkills.length
    ? store.jobs.filter((job) => isJobAcceptingApplications(job) && !appliedJobIds.has(job.id))
      .map((job) => ({ job, match: calculateJobMatch(job, candidateProfile) }))
      .sort((a, b) => b.match.score - a.match.score ||
        Date.parse(b.job.postedAt) - Date.parse(a.job.postedAt))
      .slice(0, 20)
    : []
  const visibleRecommendations = recommendations.slice(recommendationPage * 3, recommendationPage * 3 + 3)

  return (
    <main className="page-container candidate-page">
      <section className="candidate-content">
        {profileMessage && <div className="alert info">{profileMessage}</div>}
        {activeTab === 'profile' && (
          <>
            <div className="page-title"><span className="eyebrow">Ứng viên</span><h1>Hồ sơ cá nhân</h1></div>
            <div className="profile-form form-grid">
              <label>Họ và tên<input value={candidateName} onChange={(e) => setCandidateName(e.target.value)} aria-invalid={Boolean(fieldErrors.name)} />{fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}</label>
              <label>SĐT<input value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={Boolean(fieldErrors.phone)} />{fieldErrors.phone && <small className="field-error">{fieldErrors.phone}</small>}</label>
              <label className="span-2">Chức danh hồ sơ<input value={headline} onChange={(e) => setHeadline(e.target.value)} /></label>
              <label>Địa điểm mong muốn<input value={location} onChange={(e) => setLocation(e.target.value)} /></label>
              <label>Học vấn<input value={education} onChange={(e) => setEducation(e.target.value)} aria-invalid={Boolean(fieldErrors.education)} />{fieldErrors.education && <small className="field-error">{fieldErrors.education}</small>}</label>
              <label>Chuyên ngành<input value={major} onChange={(e) => setMajor(e.target.value)} aria-invalid={Boolean(fieldErrors.major)} />{fieldErrors.major && <small className="field-error">{fieldErrors.major}</small>}</label>
              <label>Thời điểm tốt nghiệp<input type="month" value={graduationDate} onChange={(e) => setGraduationDate(e.target.value)} aria-invalid={Boolean(fieldErrors.graduationDate)} />{fieldErrors.graduationDate && <small className="field-error">{fieldErrors.graduationDate}</small>}</label>
              <label>GPA<input type="number" min="0" max="4" step="0.01" value={gpa} onChange={(e) => setGpa(e.target.value)} aria-invalid={Boolean(fieldErrors.gpa)} />{fieldErrors.gpa && <small className="field-error">{fieldErrors.gpa}</small>}</label>
              <label className="span-2">Kỹ năng (phân cách bằng dấu phẩy)<input value={skills} onChange={(e) => setSkills(e.target.value)} /></label>
              <label className="span-2">Kinh nghiệm<input value={experience} onChange={(e) => setExperience(e.target.value)} /></label>
              <label className="span-2">Giới thiệu<textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} /></label>
              <label className="span-2">CV (PDF, tối đa 5 MB)<input type="file" accept=".pdf,application/pdf" onChange={uploadCv} />{cvName && <small>CV hiện tại: {cvName}</small>}{cvError && <small className="field-error" role="alert">{cvError}</small>}</label>
            </div>
            <div className="form-actions"><button className="button primary" onClick={saveProfile}>Lưu hồ sơ</button></div>
          </>
        )}
        {activeTab === 'applications' && (
          <>
            <div className="page-title"><span className="eyebrow">Theo dõi</span><h1>Đơn ứng tuyển</h1></div>
            <div className="stat-grid">
              <div><strong>{applications.length}</strong><span>Đơn đã nộp</span></div>
              <div><strong>{applications.filter((item) => item.status === 'PHONG_VAN').length}</strong><span>Đang phỏng vấn</span></div>
              <div><strong>{applications.filter((item) => item.status === 'DE_NGHI').length}</strong><span>Đề nghị nhận việc</span></div>
            </div>
            <div className="application-list">
              {applications.map((item) => {
                const job = store.jobs.find((jobItem) => jobItem.id === item.jobId)
                const history = item.statusHistory || [{
                  status: item.status, changedAt: item.appliedAt, changedBy: item.candidateId,
                }]
                return (
                  <article className="application-row" key={item.id}>
                    <div>
                      <strong>{job?.title}</strong>
                      <span>{job?.location}{item.interviewAt ? ` · Phỏng vấn: ${item.interviewAt}` : ''}</span>
                      {item.interviewLocation && <small>Hình thức/địa điểm: {item.interviewLocation}</small>}
                      {item.rejectionReason && <small>Lý do từ chối: {item.rejectionReason}</small>}
                      <details className="application-history">
                        <summary>Lịch sử trạng thái</summary>
                        <ol>{history.map((change, index) => (
                          <li key={`${change.changedAt}-${index}`}>
                            {statusLabels[change.status]} · {new Date(change.changedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                            {change.note ? ` · ${change.note}` : ''}
                          </li>
                        ))}</ol>
                      </details>
                    </div>
                    <span className={`status status-${item.status.toLowerCase()}`}>{statusLabels[item.status]}</span>
                    {['DA_NOP', 'DANG_XEM_XET'].includes(item.status)
                      ? <button className="withdraw-button" onClick={() => withdrawApplication(item.id)}>Rút hồ sơ</button>
                      : <Link to={`/jobs/${job?.id}`}>Xem tin</Link>}
                  </article>
                )
              })}
              {applications.length === 0 && <p className="empty-state">Chưa có đơn ứng tuyển.</p>}
            </div>
          </>
        )}
        {activeTab === 'recommendations' && (
          <>
            <div className="page-title"><span className="eyebrow">Gợi ý cho bạn</span><h1>Việc làm phù hợp kỹ năng</h1></div>
            {!candidateSkills.length && <p className="empty-state">Hãy <Link to="/account">cập nhật hồ sơ</Link> để nhận gợi ý phù hợp.</p>}
            <div className="recommendation-list">
              {visibleRecommendations.map(({ job, match }) => {
                return (
                  <article className="recommendation-card" key={job.id}>
                    <div><strong>{job.title}</strong><span>{job.location} · {job.type}</span></div>
                    <strong>Điểm phù hợp: {match.score}/100</strong>
                    <div className="match-bar"><span style={{ width: `${match.score}%` }} /></div>
                    <p>Kỹ năng khớp: {match.matchedSkills.join(', ') || 'Chưa có'}</p>
                    <small>Kỹ năng còn thiếu: {match.missingRequiredSkills.join(', ') || 'Không có'}</small>
                    <small>Điểm chỉ mang tính tham khảo.</small>
                    <Link className="button ghost" to={`/jobs/${job.id}`}>Xem chi tiết</Link>
                  </article>
                )
              })}
              {candidateSkills.length > 0 && recommendations.length === 0 && <p className="empty-state">Chưa có việc làm phù hợp. Hãy mở rộng kỹ năng mong muốn hoặc tìm việc thủ công.</p>}
            </div>
            {recommendations.length > 3 && (
              <div className="recommendation-pagination">
                <button className="button ghost" disabled={recommendationPage === 0} onClick={() => setRecommendationPage((page) => page - 1)}>Trước</button>
                <span>{recommendationPage * 3 + 1}–{Math.min(recommendationPage * 3 + 3, recommendations.length)} / {recommendations.length}</span>
                <button className="button ghost" disabled={(recommendationPage + 1) * 3 >= recommendations.length} onClick={() => setRecommendationPage((page) => page + 1)}>Tiếp</button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  )
}

function EmployerProfilePage({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  if (!account) return <Navigate to="/login" />
  if (account.role !== 'NTD') return <Navigate to="/" />
  const activeAccount = account
  const store = loadStore()
  const company = store.companies.find((item) => item.ownerAccountId === activeAccount.id)
  const [name, setName] = useState(activeAccount.name)
  const [email, setEmail] = useState(activeAccount.email)
  const [companyName, setCompanyName] = useState(company?.name || '')
  const [taxId, setTaxId] = useState(company?.taxId || '')
  const [companyEmail, setCompanyEmail] = useState(company?.companyEmail || '')
  const [website, setWebsite] = useState(company?.website || '')
  const [address, setAddress] = useState(company?.address || '')
  const [industry, setIndustry] = useState(company?.industry || '')
  const [size, setSize] = useState(company?.size || '')
  const [location, setLocation] = useState(company?.location || '')
  const [description, setDescription] = useState(company?.description || '')
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([])
  const [message, setMessage] = useState('')
  const verified = company?.verificationStatus === 'DA_XAC_MINH'

  function saveEmployerProfile() {
    const current = loadStore()
    const currentAccount = current.accounts.find((item) => item.id === activeAccount.id)
    const currentCompany = current.companies.find((item) => item.ownerAccountId === activeAccount.id)
    if (!currentAccount || !currentCompany) {
      setMessage('Không tìm thấy tài khoản hoặc hồ sơ công ty.')
      return
    }
    const duplicateEmail = current.accounts.some((item) =>
      item.id !== activeAccount.id && item.email.toLowerCase() === email.trim().toLowerCase(),
    )
    if (duplicateEmail) {
      setMessage('Email này đã được tài khoản khác sử dụng.')
      return
    }
    if (!name.trim() || !email.trim() || companyName.trim().length < 2) {
      setMessage('Vui lòng nhập họ tên, email và tên công ty từ 2 ký tự.')
      return
    }

    currentAccount.name = name.trim()
    currentAccount.email = email.trim().toLowerCase()
    if (currentCompany.verificationStatus !== 'DA_XAC_MINH') {
      currentCompany.name = companyName.trim()
      currentCompany.taxId = taxId.trim()
    }
    currentCompany.companyEmail = companyEmail.trim()
    currentCompany.website = website.trim()
    currentCompany.address = address.trim()
    currentCompany.industry = industry.trim()
    currentCompany.size = size.trim()
    currentCompany.location = location.trim()
    currentCompany.description = description.trim()
    if (!saveStore(current)) {
      setMessage('Không thể lưu dữ liệu hồ sơ vào bộ nhớ trình duyệt.')
      return
    }
    onMutate()
    setMessage('Đã lưu thông tin tài khoản và doanh nghiệp.')
  }

  async function submitVerification() {
    const current = loadStore()
    const currentCompany = current.companies.find((item) => item.ownerAccountId === activeAccount.id)
    if (!currentCompany) {
      setMessage('Không tìm thấy hồ sơ công ty.')
      return
    }
    if (['DA_XAC_MINH', 'CHO_XAC_MINH'].includes(currentCompany.verificationStatus)) {
      setMessage('Công ty đã xác minh hoặc đang chờ xác minh.')
      return
    }
    if (companyName.trim().length < 2 || companyName.trim().length > 200) {
      setMessage('Tên công ty phải có từ 2 đến 200 ký tự.')
      return
    }
    if (!/^(?:\d{10}|\d{13})$/.test(taxId.trim())) {
      setMessage('Mã số thuế phải gồm 10 hoặc 13 chữ số.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyEmail.trim())) {
      setMessage('Email công ty không đúng định dạng.')
      return
    }
    if (website.trim()) {
      try {
        new URL(website.trim())
      } catch {
        setMessage('Website phải là URL hợp lệ.')
        return
      }
    }
    if (!address.trim() || address.trim().length > 300) {
      setMessage('Địa chỉ công ty là bắt buộc và tối đa 300 ký tự.')
      return
    }
    if (description.trim().length < 30 || description.trim().length > 2000) {
      setMessage('Mô tả công ty phải có từ 30 đến 2.000 ký tự.')
      return
    }
    const evidenceCount = (currentCompany.verificationEvidence?.length || 0) + evidenceFiles.length
    if (evidenceCount < 1 || evidenceCount > 3) {
      setMessage('Cần đính kèm từ 1 đến 3 tệp minh chứng.')
      return
    }

    let uploadedEvidence: VerificationEvidence[]
    try {
      uploadedEvidence = await Promise.all(evidenceFiles.map(readVerificationEvidence))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể đọc tệp minh chứng.')
      return
    }

    currentCompany.name = companyName.trim()
    currentCompany.taxId = taxId.trim()
    currentCompany.companyEmail = companyEmail.trim()
    currentCompany.website = website.trim()
    currentCompany.address = address.trim()
    currentCompany.industry = industry.trim()
    currentCompany.size = size.trim()
    currentCompany.location = location.trim()
    currentCompany.description = description.trim()
    currentCompany.verificationEvidence = [...(currentCompany.verificationEvidence || []), ...uploadedEvidence]
    currentCompany.verificationStatus = 'CHO_XAC_MINH'
    currentCompany.verificationSubmittedAt = new Date().toISOString()
    currentCompany.verified = false
    current.notifications.push({
      id: `n${Date.now()}`, userId: 'admin1', title: 'Yêu cầu xác minh công ty mới',
      message: `${currentCompany.name} đã gửi hồ sơ xác minh.`, read: false,
      createdAt: new Date().toISOString(), link: '/admin/moderation',
    })
    current.audit.push({
      id: `au${Date.now()}`, action: 'GUI_XAC_MINH_CONG_TY', actorId: activeAccount.id,
      detail: `Gửi yêu cầu xác minh ${currentCompany.name}`, createdAt: new Date().toISOString(),
    })
    if (!saveStore(current)) {
      setMessage('Không thể lưu hồ sơ xác minh vào bộ nhớ trình duyệt. Hãy dùng tệp minh chứng nhỏ hơn.')
      return
    }
    onMutate()
    setEvidenceFiles([])
    setMessage('Đã gửi hồ sơ xác minh. Trạng thái công ty: Chờ xác minh.')
  }

  return (
    <main className="page-container candidate-page">
      <section className="candidate-content">
        <div className="page-title">
          <span className="eyebrow">Nhà tuyển dụng</span>
          <h1>Tài khoản & hồ sơ doanh nghiệp</h1>
          <p>Chỉnh sửa thông tin liên hệ và hồ sơ hiển thị với ứng viên.</p>
        </div>
        {message && <div className="alert info">{message}</div>}
        <div className="profile-form form-grid employer-profile-form">
          <label>Họ và tên<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Email đăng nhập<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="span-2">Tên doanh nghiệp<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} readOnly={verified} /></label>
          <label>Mã số thuế<input value={taxId} onChange={(e) => setTaxId(e.target.value)} readOnly={verified} /></label>
          <label>Email công ty<input type="email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} /></label>
          <label>Website<input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          <label className="span-2">Địa chỉ công ty<input value={address} onChange={(e) => setAddress(e.target.value)} /></label>
          <label>Ngành nghề<input value={industry} onChange={(e) => setIndustry(e.target.value)} /></label>
          <label>Quy mô<input value={size} onChange={(e) => setSize(e.target.value)} /></label>
          <label className="span-2">Địa điểm<input value={location} onChange={(e) => setLocation(e.target.value)} /></label>
          <label className="span-2">Giới thiệu doanh nghiệp<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} /></label>
          {company?.verificationStatus !== 'DA_XAC_MINH' && (
            <>
              <label className="span-2">Minh chứng (PDF/JPG/PNG, tối đa 5 MB mỗi tệp)
                <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple onChange={(event) => setEvidenceFiles(Array.from(event.target.files || []))} />
              </label>
              {evidenceFiles.length > 0 && <p className="span-2">{evidenceFiles.map((file) => file.name).join(', ')}</p>}
            </>
          )}
        </div>
        <p>Trạng thái công ty: <strong>{company?.verificationStatus === 'DA_XAC_MINH' ? 'Đã xác minh' : company?.verificationStatus === 'CHO_XAC_MINH' ? 'Chờ xác minh' : company?.verificationStatus === 'BI_TU_CHOI' ? 'Bị từ chối' : 'Chưa xác minh'}</strong></p>
        <div className="form-actions">
          <button className="button primary" onClick={saveEmployerProfile}>Lưu thay đổi</button>
          {company?.verificationStatus !== 'DA_XAC_MINH' && company?.verificationStatus !== 'CHO_XAC_MINH' && (
            <button className="button ghost" onClick={submitVerification}>Gửi xác minh công ty</button>
          )}
        </div>
      </section>
    </main>
  )
}

function AdminProfilePage({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  if (!account) return <Navigate to="/login" />
  if (account.role !== 'ADMIN') return <Navigate to="/" />
  const activeAccount = account
  const [name, setName] = useState(activeAccount.name)
  const [email, setEmail] = useState(activeAccount.email)
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')

  function saveAdminProfile() {
    const current = loadStore()
    const currentAccount = current.accounts.find((item) => item.id === activeAccount.id)
    if (!currentAccount) {
      setMessage('Không tìm thấy tài khoản quản trị.')
      return
    }
    if (!name.trim() || !email.trim()) {
      setMessage('Vui lòng nhập họ tên và email.')
      return
    }
    if (current.accounts.some((item) =>
      item.id !== activeAccount.id && item.email.toLowerCase() === email.trim().toLowerCase(),
    )) {
      setMessage('Email này đã được tài khoản khác sử dụng.')
      return
    }
    currentAccount.name = name.trim()
    currentAccount.email = email.trim().toLowerCase()
    if (newPassword.trim()) currentAccount.password = newPassword
    current.audit.push({
      id: `au${Date.now()}`, action: 'CAP_NHAT_TAI_KHOAN_ADMIN',
      actorId: activeAccount.id, detail: 'Cập nhật thông tin tài khoản quản trị.',
      createdAt: new Date().toISOString(),
    })
    saveStore(current)
    onMutate()
    setNewPassword('')
    setMessage('Đã lưu thông tin tài khoản quản trị.')
  }

  return (
    <main className="page-container candidate-page">
      <section className="candidate-content">
        <div className="page-title">
          <span className="eyebrow">Tài khoản quản trị</span>
          <h1>Thông tin tài khoản</h1>
          <p>Chỉnh sửa thông tin đăng nhập và tên hiển thị.</p>
        </div>
        {message && <div className="alert info">{message}</div>}
        <div className="profile-form form-grid admin-profile-form">
          <label>Họ và tên<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Email đăng nhập<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="span-2">Mật khẩu mới <span className="muted-hint">(để trống nếu không muốn đổi)</span>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
          </label>
        </div>
        <div className="form-actions"><button className="button primary" onClick={saveAdminProfile}>Lưu thay đổi</button></div>
      </section>
    </main>
  )
}

function NotificationsPage({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  if (!account) return <Navigate to="/login" />
  const activeAccount = account
  const [message, setMessage] = useState('')
  const [notifications, setNotifications] = useState(() =>
    loadStore().notifications.filter((item) => item.userId === activeAccount.id),
  )
  function markRead(notificationId?: string) {
    const current = loadStore()
    current.notifications.forEach((item) => {
      if (item.userId === activeAccount.id && (!notificationId || item.id === notificationId)) item.read = true
    })
    if (!saveStore(current)) {
      setMessage('Không thể lưu trạng thái đã đọc vào bộ nhớ trình duyệt.')
      return
    }
    setNotifications(current.notifications.filter((item) => item.userId === activeAccount.id))
    onMutate()
  }
  return (
    <main className="page-container simple-page">
      <div className="page-title"><span className="eyebrow">Cập nhật</span><h1>Thông báo</h1></div>
      {message && <div className="alert info">{message}</div>}
      {notifications.some((item) => !item.read) && <button className="button ghost" onClick={() => markRead()}>Đánh dấu tất cả đã đọc</button>}
      <div className="notification-list">
        {notifications.map((item) => (
          <Link to={item.link || '/account'} className={`notification-item ${item.read ? '' : 'unread'}`} key={item.id}>
            <Bell size={20} /><div><strong>{item.title}</strong><p>{item.message}</p></div>
          </Link>
        ))}
        {notifications.length === 0 && <p>Chưa có thông báo mới.</p>}
      </div>
    </main>
  )
}

const jobStatusLabels: Record<Job['status'], string> = {
  NHA: 'Nháp',
  CHO_DUYET: 'Chờ duyệt',
  DA_DANG: 'Đã đăng',
  BI_TU_CHOI: 'Bị từ chối',
  DA_DONG: 'Đã đóng',
  HET_HAN: 'Hết hạn',
  DA_GO: 'Đã gỡ',
}

function EmployerPage({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  if (!account) return <Navigate to="/login" />
  if (account.role !== 'NTD') return <Navigate to="/" />
  const activeAccount = account
  const navigate = useNavigate()
  const employerPath = useLocation().pathname
  const employerTab = employerPath.endsWith('/jobs') ? 'jobs'
    : employerPath.endsWith('/applicants') ? 'applicants' : 'new'

  const store = loadStore()
  const company = store.companies.find((item) => item.ownerAccountId === activeAccount.id)
  const jobs = store.jobs.filter((item) =>
    item.ownerAccountId === activeAccount.id || (item.companyId === company?.id && item.ownerAccountId === activeAccount.id),
  )
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState(company?.location || 'Hà Nội')
  const [type, setType] = useState<Job['type']>('Thực tập')
  const [salaryMin, setSalaryMin] = useState(4000000)
  const [salaryMax, setSalaryMax] = useState(7000000)
  const [deadline, setDeadline] = useState('2027-03-25')
  const [skills, setSkills] = useState('')
  const [description, setDescription] = useState('')
  const [message, setMessage] = useState('')
  const [showCompanyLink, setShowCompanyLink] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [interviewApplicationId, setInterviewApplicationId] = useState<string | null>(null)
  const [interviewAt, setInterviewAt] = useState('')
  const [interviewMode, setInterviewMode] = useState<'TRUC_TIEP' | 'TRUC_TUYEN'>('TRUC_TIEP')
  const [interviewLocation, setInterviewLocation] = useState('')
  const [interviewNotes, setInterviewNotes] = useState('')
  const [interviewError, setInterviewError] = useState('')
  const [rejectionDrafts, setRejectionDrafts] = useState<Record<string, { reason: string; note: string }>>({})
  const [rejectionErrors, setRejectionErrors] = useState<Record<string, string>>({})

  function clearForm() {
    setEditingId(null)
    setTitle('')
    setLocation(company?.location || 'Hà Nội')
    setType('Thực tập')
    setSalaryMin(4000000)
    setSalaryMax(7000000)
    setDeadline('2027-03-25')
    setSkills('')
    setDescription('')
  }

  function editJob(job: Job) {
    setEditingId(job.id)
    setTitle(job.title)
    setLocation(job.location)
    setType(job.type)
    setSalaryMin(job.salaryMin)
    setSalaryMax(job.salaryMax)
    setDeadline(job.deadline)
    setSkills(job.skills.join(', '))
    setDescription(job.description)
    navigate('/employer/new')
  }

  function saveJob(submit: boolean, confirmed = false) {
    setShowCompanyLink(false)
    if (!company) {
      setMessage('Tài khoản chưa có hồ sơ công ty.')
      return
    }
    const skillList = skills.split(',').map((item) => item.trim()).filter(Boolean)
    const validationErrors: string[] = []
    if (submit && (title.trim().length < 10 || title.trim().length > 150)) {
      validationErrors.push('Tiêu đề phải có từ 10 đến 150 ký tự.')
    }
    if (submit && (description.trim().length < 50 || description.trim().length > 5000)) {
      validationErrors.push('Mô tả công việc phải có từ 50 đến 5.000 ký tự.')
    }
    if (submit && (salaryMin < 0 || salaryMax < 0 || salaryMin > salaryMax)) {
      validationErrors.push('Mức lương tối thiểu không được lớn hơn mức tối đa.')
    }
    if (submit) {
      const today = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
      const daysUntilDeadline = (Date.parse(`${deadline}T00:00:00+07:00`) - Date.parse(`${today}T00:00:00+07:00`)) / (24 * 60 * 60 * 1000)
      if (!Number.isInteger(daysUntilDeadline) || daysUntilDeadline < 1 || daysUntilDeadline > 90) {
        validationErrors.push('Hạn nộp phải từ ngày mai đến tối đa 90 ngày sau ngày gửi duyệt.')
      }
      if (skillList.length < 1 || skillList.length > 15) {
        validationErrors.push('Cần chọn từ 1 đến 15 kỹ năng yêu cầu.')
      }
    } else if (!title.trim() || !description.trim()) {
      setMessage('Vui lòng nhập tiêu đề và mô tả công việc.')
      return
    } else if (salaryMin > salaryMax) {
      setMessage('Mức lương tối thiểu không được lớn hơn mức tối đa.')
      return
    }
    if (validationErrors.length > 0) {
      setMessage(validationErrors.join('\n'))
      return
    }

    const current = loadStore()
    const currentCompany = current.companies.find((item) => item.ownerAccountId === activeAccount.id)
    if (submit && currentCompany?.verificationStatus !== 'DA_XAC_MINH') {
      setConfirmSubmit(false)
      setShowCompanyLink(true)
      setMessage(`Không thể gửi duyệt: công ty đang ở trạng thái ${currentCompany?.verificationStatus === 'CHO_XAC_MINH' ? 'Chờ xác minh' : 'Chưa xác minh'}.`)
      return
    }
    if (submit && !confirmed) {
      setConfirmSubmit(true)
      return
    }
    const now = new Date().toISOString()
    let savedJob: Job | undefined
    if (editingId) {
      const job = current.jobs.find((item) => item.id === editingId)
      if (!job || job.ownerAccountId !== activeAccount.id) {
        setMessage('Bạn không có quyền sửa tin tuyển dụng này.')
        return
      }
      Object.assign(job, {
        title: title.trim(),
        location,
        type,
        salaryMin,
        salaryMax,
        deadline,
        skills: skillList,
        description: description.trim(),
        status: submit ? 'CHO_DUYET' : 'NHA',
        submittedAt: submit ? now : undefined,
        rejectionReason: submit ? undefined : job.rejectionReason,
      })
      savedJob = job
    } else {
      savedJob = {
        id: `j${Date.now()}`,
        companyId: company.id,
        ownerAccountId: activeAccount.id,
        title: title.trim(),
        location,
        type,
        salaryMin,
        salaryMax,
        deadline,
        skills: skillList,
        description: description.trim(),
        requirements: ['Đang cập nhật'],
        benefits: ['Đang cập nhật'],
        status: submit ? 'CHO_DUYET' : 'NHA',
        postedAt: now,
        submittedAt: submit ? now : undefined,
        applicants: 0,
      }
      current.jobs.push(savedJob)
    }

    if (submit && savedJob) {
      const currentAccount = current.accounts.find((item) => item.id === activeAccount.id)
      if (!currentAccount) {
        setMessage('Không tìm thấy tài khoản nhà tuyển dụng.')
        return
      }
      const assessment = assessJobRisk(savedJob, currentAccount, current.riskKeywords)
      Object.assign(savedJob, {
        riskScore: assessment.score,
        riskLevel: assessment.riskLevel,
        riskEvidence: assessment.evidence,
        riskReasons: assessment.riskReasons,
        riskAssessedAt: now,
      })
      current.notifications.push({
        id: `n${Date.now()}`,
        userId: activeAccount.id,
        title: 'Tin đã gửi duyệt',
        message: `Tin “${savedJob.title}” đang ở trạng thái Chờ duyệt.`,
        read: false,
        createdAt: now,
        link: '/employer/jobs',
      })
      current.audit.push({
        id: `au${Date.now()}`, action: 'GUI_DUYET_TIN', actorId: activeAccount.id,
        detail: `Gửi duyệt tin ${savedJob.title}; đánh giá rủi ro ${assessment.score}/100 (${assessment.riskLevel})`,
        createdAt: now,
      })
    }
    if (!saveStore(current)) {
      setMessage('Không thể lưu tin vào bộ nhớ trình duyệt.')
      return
    }
    onMutate()
    setConfirmSubmit(false)
    clearForm()
    setMessage(submit ? 'Đã gửi tin để quản trị viên kiểm duyệt.' : 'Đã lưu tin dạng nháp.')
  }

  function mutateJob(jobId: string, status: Job['status']) {
    const current = loadStore()
    const job = current.jobs.find((item) => item.id === jobId)
    if (!job || job.ownerAccountId !== activeAccount.id || status !== 'DA_DONG' || job.status !== 'DA_DANG') {
      setMessage('Bạn không có quyền thay đổi tin này.')
      return
    }
    job.status = status
    if (!saveStore(current)) {
      setMessage('Không thể lưu thay đổi vào bộ nhớ trình duyệt.')
      return
    }
    onMutate()
  }

  function deleteDraftJob(jobId: string) {
    const current = loadStore()
    const job = current.jobs.find((item) => item.id === jobId)
    if (!job || job.ownerAccountId !== activeAccount.id || job.status !== 'NHA') {
      setMessage('Chỉ có thể xóa tin Nháp của công ty bạn.')
      return
    }
    current.jobs = current.jobs.filter((item) => item.id !== jobId)
    if (!saveStore(current)) {
      setMessage('Không thể xóa nháp khỏi bộ nhớ trình duyệt.')
      return
    }
    onMutate()
    setMessage('Đã xóa bản nháp.')
  }

  function updateApplication(
    applicationId: string,
    status: 'DANG_XEM_XET' | 'PHONG_VAN' | 'TU_CHOI' | 'DE_NGHI',
    details: { interviewAt?: string; interviewMode?: 'TRUC_TIEP' | 'TRUC_TUYEN'; interviewLocation?: string; interviewNotes?: string; rejectionReason?: string } = {},
  ): boolean {
    const current = loadStore()
    const application = current.applications.find((item) => item.id === applicationId)
    const job = application ? current.jobs.find((item) => item.id === application.jobId) : undefined
    if (!application || !job || job.ownerAccountId !== activeAccount.id) {
      setMessage('Bạn không có quyền cập nhật đơn này.')
      return false
    }
    const allowedTransitions: Record<Application['status'], Application['status'][]> = {
      DA_NOP: ['DANG_XEM_XET', 'TU_CHOI', 'DA_RUT'],
      DANG_XEM_XET: ['PHONG_VAN', 'TU_CHOI', 'DA_RUT'],
      PHONG_VAN: ['DE_NGHI', 'TU_CHOI', 'DA_RUT'],
      DE_NGHI: ['DA_RUT'],
      TU_CHOI: [],
      DA_RUT: [],
    }
    if (!allowedTransitions[application.status].includes(status)) {
      setMessage('Trạng thái hồ sơ đã thay đổi. Vui lòng tải lại danh sách.')
      return false
    }
    application.status = status
    if (status === 'PHONG_VAN') {
      application.interviewAt = details.interviewAt
      application.interviewMode = details.interviewMode
      application.interviewLocation = details.interviewLocation
      application.interviewNotes = details.interviewNotes
    }
    if (status === 'TU_CHOI') application.rejectionReason = details.rejectionReason
    const changedAt = new Date().toISOString()
    application.statusHistory = [...(application.statusHistory || [{
      status: 'DA_NOP', changedAt: application.appliedAt, changedBy: application.candidateId,
    }]), {
      status, changedAt, changedBy: activeAccount.id,
      note: details.rejectionReason || details.interviewNotes,
    }]
    const statusLabels: Record<string, string> = {
      DANG_XEM_XET: 'Đang xem xét',
      PHONG_VAN: 'Phỏng vấn',
      TU_CHOI: 'Bị từ chối',
      DE_NGHI: 'Đề nghị nhận việc',
    }
    current.notifications.push({
      id: `n${Date.now()}`,
      userId: application.candidateId,
      title: 'Cập nhật trạng thái đơn',
      message: `Đơn “${job.title}” đã chuyển sang ${statusLabels[status]}${status === 'PHONG_VAN' ? ` - ${application.interviewAt} - ${application.interviewLocation}` : ''}${status === 'TU_CHOI' ? `. Lý do: ${application.rejectionReason}` : ''}.`,
      read: false,
      createdAt: changedAt,
      link: '/account',
    })
    if (!saveStore(current)) {
      setMessage('Không thể lưu trạng thái hồ sơ ứng tuyển.')
      return false
    }
    onMutate()
    return true
  }

  function submitInterview() {
    const selectedTime = new Date(interviewAt)
    if (!interviewAt || Number.isNaN(selectedTime.getTime()) || selectedTime.getTime() <= Date.now()) {
      setInterviewError('Thời gian phỏng vấn phải ở tương lai.')
      return
    }
    const destination = interviewLocation.trim()
    if (!destination) {
      setInterviewError(interviewMode === 'TRUC_TIEP' ? 'Vui lòng nhập địa điểm phỏng vấn.' : 'Vui lòng nhập liên kết phỏng vấn.')
      return
    }
    if (interviewMode === 'TRUC_TUYEN') {
      try {
        const url = new URL(destination)
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('invalid protocol')
      } catch {
        setInterviewError('Liên kết phỏng vấn không hợp lệ.')
        return
      }
    }
    if (!interviewApplicationId) return
    const updated = updateApplication(interviewApplicationId, 'PHONG_VAN', {
      interviewAt: selectedTime.toISOString(),
      interviewMode,
      interviewLocation: destination,
      interviewNotes: interviewNotes.trim(),
    })
    if (!updated) {
      setInterviewError('Trạng thái hồ sơ đã thay đổi. Tải lại danh sách rồi thử lại.')
      return
    }
    setInterviewApplicationId(null)
    setInterviewAt('')
    setInterviewLocation('')
    setInterviewNotes('')
    setInterviewError('')
    setMessage('Đã gửi lịch phỏng vấn.')
  }

  function submitRejection(applicationId: string) {
    const draft = rejectionDrafts[applicationId] || { reason: 'Chưa phù hợp kỹ năng', note: '' }
    if (!draft.reason) {
      setRejectionErrors((errors) => ({ ...errors, [applicationId]: 'Vui lòng chọn lý do từ chối.' }))
      return
    }
    const note = draft.note.trim()
    if (draft.reason === 'Khác' && (note.length < 10 || note.length > 500)) {
      setRejectionErrors((errors) => ({ ...errors, [applicationId]: 'Lý do Khác phải có từ 10 đến 500 ký tự.' }))
      return
    }
    const updated = updateApplication(applicationId, 'TU_CHOI', {
      rejectionReason: draft.reason === 'Khác' ? `Khác: ${note}` : draft.reason,
    })
    if (!updated) {
      setRejectionErrors((errors) => ({ ...errors, [applicationId]: 'Trạng thái hồ sơ đã thay đổi. Tải lại danh sách rồi thử lại.' }))
      return
    }
    setRejectionErrors((errors) => {
      const nextErrors = { ...errors }
      delete nextErrors[applicationId]
      return nextErrors
    })
  }

  return (
    <main className="page-container employer-page">
      <div className="page-title">
        <span className="eyebrow">Nhà tuyển dụng</span>
        <h1>{employerTab === 'new' ? 'Đăng tin tuyển dụng mới' : employerTab === 'jobs' ? 'Tin tuyển dụng của tôi' : 'Hồ sơ ứng tuyển'}</h1>
        <p>{company?.name} · {company?.verificationStatus === 'DA_XAC_MINH' ? 'Đã xác minh' : 'Chưa xác minh hoặc đang chờ xác minh'}</p>
      </div>
      {message && (
        <div className="alert info">
          {message}{showCompanyLink && <> <Link to="/account">Hoàn thiện hồ sơ công ty</Link></>}
        </div>
      )}
      {employerTab === 'new' && (
        <section className="employer-form">
          <h2>{editingId ? 'Chỉnh sửa tin tuyển dụng' : 'Đăng tin tuyển dụng mới'}</h2>
          <div className="form-grid">
            <label className="span-2">Tên vị trí<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Thực tập sinh Backend" /></label>
            <label>Địa điểm<select value={location} onChange={(e) => setLocation(e.target.value)}><option>Hà Nội</option><option>TP. Hồ Chí Minh</option><option>Đà Nẵng</option></select></label>
            <label>Loại công việc<select value={type} onChange={(e) => setType(e.target.value as Job['type'])}><option>Thực tập</option><option>Fresher</option><option>Part-time</option></select></label>
            <label>Lương tối thiểu (VND)<input type="number" value={salaryMin} onChange={(e) => setSalaryMin(Number(e.target.value))} /></label>
            <label>Lương tối đa (VND)<input type="number" value={salaryMax} onChange={(e) => setSalaryMax(Number(e.target.value))} /></label>
            <label className="span-2">Hạn nộp<input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
            <label className="span-2">Kỹ năng (phân cách bằng dấu phẩy)<input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, TypeScript, Git" /></label>
            <label className="span-2">Mô tả công việc<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} /></label>
          </div>
          <div className="form-actions">
            <button className="button ghost" onClick={() => saveJob(false)}>{editingId ? 'Lưu thay đổi nháp' : 'Lưu nháp'}</button>
            <button className="button primary" onClick={() => saveJob(true)}>Gửi kiểm duyệt</button>
            {editingId && <button className="button ghost" onClick={clearForm}>Hủy</button>}
          </div>
        </section>
      )}
      {confirmSubmit && (
        <div className="modal-backdrop">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="submit-job-title">
            <h2 id="submit-job-title">Xác nhận gửi duyệt</h2>
            <p>Tin sẽ chuyển sang Chờ duyệt và không thể sửa cho đến khi Admin xử lý.</p>
            <div className="form-actions">
              <button className="button ghost" onClick={() => setConfirmSubmit(false)}>Hủy</button>
              <button className="button primary" onClick={() => saveJob(true, true)}>Đồng ý gửi duyệt</button>
            </div>
          </section>
        </div>
      )}
      {employerTab === 'jobs' && (
        <section className="employer-list employer-list-page">
          <h2>Tin tuyển dụng của tôi ({jobs.length})</h2>
          {jobs.map((job) => (
            <article className="management-row" key={job.id}>
              <div>
                <strong>{job.title}</strong>
                <span>{job.location} · {formatSalary(job.salaryMin)} – {formatSalary(job.salaryMax)}</span>
                {job.rejectionReason && <small>Lý do: {job.rejectionReason}</small>}
              </div>
              <span className={`job-status status-${job.status.toLowerCase()}`}>{jobStatusLabels[job.status]}</span>
              <div className="row-actions">
                {job.status === 'DA_DANG' && <button onClick={() => mutateJob(job.id, 'DA_DONG')}>Đóng tin</button>}
                {job.status === 'NHA' && <button className="danger-text" onClick={() => deleteDraftJob(job.id)}>Xóa nháp</button>}
                {(job.status === 'NHA' || job.status === 'BI_TU_CHOI') && (
                  <>
                    <button onClick={() => editJob(job)}>Sửa</button>
                  </>
                )}
              </div>
            </article>
          ))}
          {jobs.length === 0 && <p className="empty-state">Chưa có tin tuyển dụng.</p>}
        </section>
      )}
      {employerTab === 'applicants' && (
      <section className="applicant-section">
        <h2>Hồ sơ ứng tuyển</h2>
        {store.applications
          .filter((application) => {
            const job = store.jobs.find((item) => item.id === application.jobId)
            return job?.ownerAccountId === activeAccount.id
          })
          .map((application) => {
            const job = store.jobs.find((item) => item.id === application.jobId)
            const candidate = store.accounts.find((item) => item.id === application.candidateId)
            const statusLabels: Record<string, string> = {
              DA_NOP: 'Đã nộp', DANG_XEM_XET: 'Đang xem xét', PHONG_VAN: 'Phỏng vấn',
              TU_CHOI: 'Bị từ chối', DE_NGHI: 'Đề nghị nhận việc', DA_RUT: 'Đã rút',
            }
            const rejectionDraft = rejectionDrafts[application.id] || { reason: 'Chưa phù hợp kỹ năng', note: '' }
            const rejectionControls = (
              <div className="applicant-rejection">
                <label>Lý do<select
                  aria-label={`Lý do từ chối ${job?.title || ''}`}
                  value={rejectionDraft.reason}
                  onChange={(event) => setRejectionDrafts((drafts) => ({
                    ...drafts,
                    [application.id]: { ...rejectionDraft, reason: event.target.value },
                  }))}
                >
                  <option value="">Chọn lý do</option>
                  <option>Chưa phù hợp kỹ năng</option><option>Đã đủ chỉ tiêu</option>
                  <option>Không đáp ứng yêu cầu</option><option>Khác</option>
                </select></label>
                {rejectionDraft.reason === 'Khác' && <label>Ghi chú<textarea
                  aria-label={`Ghi chú từ chối ${job?.title || ''}`}
                  value={rejectionDraft.note}
                  onChange={(event) => setRejectionDrafts((drafts) => ({
                    ...drafts,
                    [application.id]: { ...rejectionDraft, note: event.target.value },
                  }))}
                  maxLength={500}
                  rows={2}
                /></label>}
                {rejectionErrors[application.id] && <small className="field-error" role="alert">{rejectionErrors[application.id]}</small>}
                <button className="danger-text" onClick={() => submitRejection(application.id)}>Từ chối</button>
              </div>
            )
            return (
              <article className="applicant-row" key={application.id}>
                <div className="applicant-name">
                  <span className="avatar">{candidate?.name.charAt(0)}</span>
                  <div><strong>{candidate?.name}</strong><span>{candidate?.profile?.headline}</span></div>
                </div>
                <div className="applicant-job">
                  <strong>{job?.title}</strong><span>{statusLabels[application.status]}</span>
                  {application.candidateSnapshot && (
                    <small>
                      {application.candidateSnapshot.education}
                      {application.candidateSnapshot.major ? ` · ${application.candidateSnapshot.major}` : ''}
                      {application.candidateSnapshot.cvName ? ` · CV: ${application.candidateSnapshot.cvName}` : ''}
                    </small>
                  )}
                  {application.coverLetter && <small>Thư giới thiệu: {application.coverLetter}</small>}
                  {application.rejectionReason && <small>Lý do từ chối: {application.rejectionReason}</small>}
                  {application.interviewAt && <small>Lịch phỏng vấn: {new Date(application.interviewAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {application.interviewLocation}</small>}
                </div>
                <div className="applicant-actions">
                  {application.status === 'DA_NOP' && (
                    <>
                      <button onClick={() => updateApplication(application.id, 'DANG_XEM_XET')}>Xem xét</button>
                      {rejectionControls}
                    </>
                  )}
                  {application.status === 'DANG_XEM_XET' && (
                    <>
                      <button onClick={() => {
                        setInterviewApplicationId(application.id)
                        setInterviewError('')
                        setMessage('')
                      }}>Phỏng vấn</button>
                      {rejectionControls}
                    </>
                  )}
                  {application.status === 'PHONG_VAN' && (
                    <>
                      <button onClick={() => updateApplication(application.id, 'DE_NGHI')}>Đề nghị</button>
                      {rejectionControls}
                    </>
                  )}
                </div>
              </article>
            )
          })}
        {store.applications.filter((application) => {
          const job = store.jobs.find((item) => item.id === application.jobId)
          return job?.ownerAccountId === activeAccount.id
        }).length === 0 && <p className="empty-state">Chưa có hồ sơ ứng tuyển.</p>}
      </section>
      )}
      {interviewApplicationId && (
        <div className="modal-backdrop">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="interview-dialog-title">
            <h2 id="interview-dialog-title">Lên lịch phỏng vấn</h2>
            {interviewError && <p className="alert error" role="alert">{interviewError}</p>}
            <label>Thời gian<input type="datetime-local" value={interviewAt} onChange={(event) => setInterviewAt(event.target.value)} /></label>
            <label>Hình thức<select value={interviewMode} onChange={(event) => setInterviewMode(event.target.value as 'TRUC_TIEP' | 'TRUC_TUYEN')}>
              <option value="TRUC_TIEP">Trực tiếp</option><option value="TRUC_TUYEN">Trực tuyến</option>
            </select></label>
            <label>{interviewMode === 'TRUC_TIEP' ? 'Địa điểm' : 'Liên kết phỏng vấn'}
              <input value={interviewLocation} onChange={(event) => setInterviewLocation(event.target.value)} />
            </label>
            <label>Ghi chú<textarea value={interviewNotes} onChange={(event) => setInterviewNotes(event.target.value)} maxLength={1000} rows={3} /></label>
            <div className="form-actions">
              <button className="button ghost" onClick={() => setInterviewApplicationId(null)}>Hủy</button>
              <button className="button primary" onClick={submitInterview}>Gửi lịch phỏng vấn</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

function AdminPage({ account, onMutate }: { account: Account | null; onMutate: () => void }) {
  if (!account) return <Navigate to="/login" />
  if (account.role !== 'ADMIN') return <Navigate to="/" />
  const activeAccount = account

  const store = loadStore()
  const adminPath = useLocation().pathname
  const adminTab = adminPath.endsWith('/accounts') ? 'accounts'
    : adminPath.endsWith('/reports') ? 'reports'
      : adminPath.endsWith('/categories') ? 'categories'
        : adminPath.endsWith('/monitoring') ? 'monitoring'
          : 'moderation'
  const [categoryName, setCategoryName] = useState('')
  const [adminMessage, setAdminMessage] = useState('')
  const [verificationDecisionId, setVerificationDecisionId] = useState<string | null>(null)
  const [verificationRejectionReason, setVerificationRejectionReason] = useState('')
  const [reportRemovalJobId, setReportRemovalJobId] = useState<string | null>(null)
  const [reportRemovalReason, setReportRemovalReason] = useState('')
  const reportGroups = Array.from(
    store.reports
      .reduce((groups, report) => {
        const key = `${report.targetType}:${report.targetId}`
        const group = groups.get(key) || []
        groups.set(key, [...group, report])
        return groups
      }, new Map<string, typeof store.reports>())
      .values(),
  ).sort((first, second) => {
    const firstOpenCount = first.filter((report) => report.status === 'CHUA_XU_LY').length
    const secondOpenCount = second.filter((report) => report.status === 'CHUA_XU_LY').length
    const firstPriority = firstOpenCount >= 3
    const secondPriority = secondOpenCount >= 3
    if (firstPriority !== secondPriority) return firstPriority ? -1 : 1
    if (firstOpenCount !== secondOpenCount) return secondOpenCount - firstOpenCount
    const firstCreatedAt = Math.min(...first.map((report) => Date.parse(report.createdAt)))
    const secondCreatedAt = Math.min(...second.map((report) => Date.parse(report.createdAt)))
    return firstCreatedAt - secondCreatedAt
  })
  const pendingJobs = store.jobs
    .filter((job) => job.status === 'CHO_DUYET')
    .sort((a, b) => {
      const rank = (job: Job) => job.riskLevel === 'Cao' ? 3 : job.riskLevel === 'Thấp' ? 1 : 2
      const rankDiff = rank(b) - rank(a)
      if (rankDiff !== 0) return rankDiff
      return new Date(a.submittedAt || a.postedAt).getTime() - new Date(b.submittedAt || b.postedAt).getTime()
    })
  const pendingCompanies = store.companies
    .filter((company) => company.verificationStatus === 'CHO_XAC_MINH')
    .sort((a, b) => Date.parse(a.verificationSubmittedAt || '') - Date.parse(b.verificationSubmittedAt || ''))

  function assessRisk(jobId: string) {
    const current = loadStore()
    const job = current.jobs.find((item) => item.id === jobId)
    if (!job) return
    const owner = current.accounts.find((item) => item.id === job.ownerAccountId)
    if (!owner) {
      setAdminMessage('Không tìm thấy tài khoản nhà tuyển dụng của tin.')
      return
    }
    const assessment = assessJobRisk(job, owner, current.riskKeywords)
    job.riskScore = assessment.score
    job.riskLevel = assessment.riskLevel
    job.riskEvidence = assessment.evidence
    job.riskReasons = assessment.riskReasons
    job.riskAssessedAt = new Date().toISOString()
    if (!saveStore(current)) {
      setAdminMessage('Không thể lưu kết quả đánh giá rủi ro.')
      return
    }
    onMutate()
  }

  function moderateJob(jobId: string, approved: boolean) {
    const current = loadStore()
    const job = current.jobs.find((item) => item.id === jobId)
    if (!job || job.status !== 'CHO_DUYET') {
      setAdminMessage('Tin đã được xử lý hoặc không còn trong hàng đợi.')
      return
    }
    job.status = approved ? 'DA_DANG' : 'BI_TU_CHOI'
    if (!approved) job.rejectionReason = 'Không đạt yêu cầu kiểm duyệt nội dung.'
    const ntdId = job.ownerAccountId
    if (ntdId) {
      current.notifications.push({
        id: `n${Date.now()}`,
        userId: ntdId,
        title: approved ? 'Tin tuyển dụng đã được duyệt' : 'Tin tuyển dụng bị từ chối',
        message: approved
          ? `Tin “${job.title}” đã được đăng công khai.`
          : `Tin “${job.title}” bị từ chối. Lý do: Không đạt yêu cầu kiểm duyệt nội dung.`,
        read: false,
        createdAt: new Date().toISOString(),
        link: '/employer/jobs',
      })
    }
    if (!saveStore(current)) {
      setAdminMessage('Không thể lưu quyết định kiểm duyệt.')
      return
    }
    onMutate()
  }

  function verifyCompany(companyId: string, approved: boolean, rejectionReason = '') {
    const current = loadStore()
    const company = current.companies.find((item) => item.id === companyId)
    if (!company || company.verificationStatus !== 'CHO_XAC_MINH') {
      setAdminMessage('Yêu cầu xác minh đã được xử lý.')
      return
    }
    if (!approved && (rejectionReason.trim().length < 10 || rejectionReason.trim().length > 500)) {
      setAdminMessage('Lý do từ chối phải có từ 10 đến 500 ký tự.')
      return
    }
    company.verificationStatus = approved ? 'DA_XAC_MINH' : 'BI_TU_CHOI'
    company.verified = approved
    company.verificationNote = approved ? 'Hồ sơ doanh nghiệp đã được xác minh.' : rejectionReason.trim()
    if (company.ownerAccountId) {
      current.notifications.push({
        id: `n${Date.now()}`,
        userId: company.ownerAccountId,
        title: approved ? 'Công ty đã được xác minh' : 'Xác minh công ty bị từ chối',
        message: approved
          ? `${company.name} đã được xác minh trên InternHub.`
          : `${company.name} bị từ chối xác minh. Lý do: ${rejectionReason.trim()}`,
        read: false,
        createdAt: new Date().toISOString(),
        link: '/account',
      })
    }
    current.audit.push({
      id: `au${Date.now()}`, action: approved ? 'XAC_MINH_CONG_TY' : 'TU_CHOI_XAC_MINH_CONG_TY',
      actorId: activeAccount.id,
      detail: `${approved ? 'Xác minh' : 'Từ chối xác minh'} ${company.name}${approved ? '' : `: ${rejectionReason.trim()}`}`,
      createdAt: new Date().toISOString(),
    })
    if (!saveStore(current)) {
      setAdminMessage('Không thể lưu quyết định xác minh công ty.')
      return
    }
    setVerificationDecisionId(null)
    setVerificationRejectionReason('')
    setAdminMessage(approved ? 'Đã xác minh công ty.' : 'Đã từ chối hồ sơ xác minh.')
    onMutate()
  }

  function toggleAccount(accountId: string) {
    const current = loadStore()
    const target = current.accounts.find((item) => item.id === accountId)
    if (!target || target.role === 'ADMIN') return
    const locking = target.status !== 'KHOA'
    target.status = locking ? 'KHOA' : 'HOAT_DONG'
    target.lockedUntil = undefined
    if (locking && target.role === 'NTD') {
      const companyIds = new Set(current.companies
        .filter((company) => company.ownerAccountId === target.id)
        .map((company) => company.id))
      const now = new Date().toISOString()
      current.jobs.forEach((job) => {
        if (job.status !== 'DA_DANG' || (job.ownerAccountId !== target.id && !companyIds.has(job.companyId))) return
        job.status = 'DA_GO'
        job.removalReason = 'Tài khoản nhà tuyển dụng đã bị khóa.'
        current.applications
          .filter((application) => application.jobId === job.id &&
            !['TU_CHOI', 'DA_RUT', 'DE_NGHI'].includes(application.status))
          .forEach((application) => current.notifications.push({
            id: `n${Date.now()}-${current.notifications.length}`, userId: application.candidateId,
            title: 'Tin tuyển dụng đã được gỡ',
            message: `Tin “${job.title}” đã được gỡ do tài khoản nhà tuyển dụng bị khóa.`,
            read: false, createdAt: now, link: '/account/applications',
          }))
      })
    }
    current.notifications.push({
      id: `n${Date.now()}-${current.notifications.length}`, userId: target.id,
      title: target.status === 'KHOA' ? 'Tài khoản đã bị khóa' : 'Tài khoản đã được mở khóa',
      message: target.status === 'KHOA' ? 'Quản trị viên đã khóa tài khoản của bạn.' : 'Quản trị viên đã mở khóa tài khoản của bạn.',
      read: false, createdAt: new Date().toISOString(), link: '/login',
    })
    current.audit.push({
      id: `au${Date.now()}`, action: target.status === 'KHOA' ? 'KHOA_TAI_KHOAN' : 'MO_KHOA_TAI_KHOAN',
      actorId: activeAccount.id, detail: `${target.status === 'KHOA' ? 'Khóa' : 'Mở khóa'} tài khoản ${target.email}`,
      createdAt: new Date().toISOString(),
    })
    if (!saveStore(current)) {
      setAdminMessage('Không thể lưu thay đổi tài khoản.')
      return
    }
    onMutate()
  }

  function completeReportGroup(
    targetType: 'TIN' | 'CONG_TY',
    targetId: string,
    resolution: string,
    removalReason?: string,
  ) {
    const current = loadStore()
    const reports = current.reports.filter((item) =>
      item.targetType === targetType && item.targetId === targetId && item.status === 'CHUA_XU_LY',
    )
    if (reports.length === 0) {
      setAdminMessage('Báo cáo đã được xử lý.')
      return false
    }
    const job = targetType === 'TIN'
      ? current.jobs.find((item) => item.id === targetId)
      : undefined
    if (removalReason && !job) {
      setAdminMessage('Không tìm thấy tin cần gỡ.')
      return false
    }
    const now = new Date().toISOString()
    if (job && removalReason) {
      job.status = 'DA_GO'
      job.removalReason = removalReason
    }
    reports.forEach((report) => {
      report.status = 'DA_XU_LY'
      report.resolution = resolution
      report.priority = false
      current.notifications.push({
        id: `n${Date.now()}-${current.notifications.length}`, userId: report.reporterId, title: 'Báo cáo đã được xử lý',
        message: job && removalReason
          ? `Tin “${job.title}” đã bị gỡ. Lý do: ${removalReason}`
          : `Báo cáo vi phạm đã được xử lý: ${resolution}`,
        read: false, createdAt: now, link: '/jobs',
      })
    })
    if (job) {
      const ownerId = job.ownerAccountId ||
        current.companies.find((company) => company.id === job.companyId)?.ownerAccountId
      if (ownerId) {
        current.notifications.push({
          id: `n${Date.now()}-${current.notifications.length}`, userId: ownerId, title: 'Báo cáo đã được xử lý',
          message: job && removalReason
            ? `Tin “${job.title}” đã bị gỡ. Lý do: ${removalReason}`
            : `Báo cáo về tin “${job.title}” đã được xử lý.`,
          read: false, createdAt: now, link: '/employer/jobs',
        })
      }
      if (removalReason) {
        current.applications
          .filter((application) => application.jobId === job.id &&
            !['TU_CHOI', 'DA_RUT', 'DE_NGHI'].includes(application.status))
          .forEach((application) => current.notifications.push({
            id: `n${Date.now()}-${current.notifications.length}`, userId: application.candidateId,
            title: 'Tin tuyển dụng đã được gỡ',
            message: `Tin “${job.title}” đã bị gỡ. Lý do: ${removalReason}`,
            read: false, createdAt: now, link: '/account/applications',
          }))
      }
    }
    current.audit.push({
      id: `au${Date.now()}`, action: removalReason ? 'GO_TIN' : 'XU_LY_BAO_CAO',
      actorId: activeAccount.id,
      detail: removalReason
        ? `Gỡ tin ${job?.title}: ${removalReason}`
        : `Xử lý ${reports.length} báo cáo cho ${targetId}: ${resolution}`,
      createdAt: now,
    })
    if (!saveStore(current)) {
      setAdminMessage('Không thể lưu kết quả xử lý báo cáo.')
      return false
    }
    setAdminMessage(removalReason ? 'Đã gỡ tin và xử lý các báo cáo liên quan.' : 'Đã xử lý các báo cáo liên quan.')
    onMutate()
    return true
  }

  function resolveReport(reportId: string, resolution: string) {
    const current = loadStore()
    const report = current.reports.find((item) => item.id === reportId)
    if (!report) {
      setAdminMessage('Báo cáo đã được xử lý.')
      return
    }
    completeReportGroup(report.targetType, report.targetId, resolution)
  }

  function removeReportedJob(jobId: string) {
    const reason = reportRemovalReason.trim()
    if (reason.length < 10 || reason.length > 500) {
      setAdminMessage('Lý do gỡ tin phải có từ 10 đến 500 ký tự.')
      return
    }
    if (completeReportGroup('TIN', jobId, `Đã gỡ tin: ${reason}`, reason)) {
      setReportRemovalJobId(null)
      setReportRemovalReason('')
    }
  }

  function addCategory() {
    if (!categoryName.trim()) return
    const current = loadStore()
    current.categories.push({ id: `cat${Date.now()}`, name: categoryName.trim(), active: true })
    current.audit.push({
      id: `au${Date.now()}`, action: 'THEM_DANH_MUC', actorId: activeAccount.id,
      detail: `Thêm danh mục ${categoryName.trim()}`, createdAt: new Date().toISOString(),
    })
    saveStore(current)
    setCategoryName('')
    onMutate()
  }

  function toggleCategory(categoryId: string) {
    const current = loadStore()
    const category = current.categories.find((item) => item.id === categoryId)
    if (!category) return
    category.active = !category.active
    saveStore(current)
    onMutate()
  }

  function exportBackup() {
    const current = loadStore()
    const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `internhub-backup-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setAdminMessage('Đã tạo bản sao lưu dữ liệu.')
  }

  function restoreBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const restored = JSON.parse(String(reader.result))
        saveStore(restored)
        setAdminMessage('Đã khôi phục dữ liệu từ file sao lưu.')
        onMutate()
      } catch {
        setAdminMessage('File sao lưu không hợp lệ.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <main className="page-container admin-page">
      <div className="page-title">
        <span className="eyebrow">Quản trị hệ thống</span>
        <h1>Bảng điều phối kiểm duyệt</h1>
        <p>Đánh giá rủi ro tự động hỗ trợ quản trị viên; quyết định duyệt vẫn do quản trị viên thực hiện.</p>
      </div>
      {adminMessage && <div className="alert info">{adminMessage}</div>}
      {adminTab === 'moderation' && (
      <div className="admin-layout">
        <section className="admin-section">
          <h2>Tin chờ duyệt ({pendingJobs.length})</h2>
          {pendingJobs.map((job) => {
            const company = store.companies.find((item) => item.id === job.companyId)
            return (
              <article className="moderation-card" key={job.id}>
                <div className="moderation-heading">
                  <div>
                    <strong>{job.title}</strong>
                    <span>{company?.name} · {job.location}</span>
                  </div>
                  <span className={`risk-badge risk-${(job.riskLevel || 'Trung bình').toLowerCase().replace(' ', '-')}`}>
                    Rủi ro: {job.riskLevel || 'Chưa đánh giá'}{job.riskScore !== undefined ? ` · ${job.riskScore}/100` : ''}
                  </span>
                </div>
                <p>{job.description}</p>
                {job.riskEvidence && job.riskEvidence.length > 0 ? (
                  <ul className="risk-evidence-list">
                    {job.riskEvidence.map((evidence, index) => (
                      <li key={`${job.id}-risk-${index}`}>{evidence.field}: {evidence.match} (+{evidence.points})</li>
                    ))}
                  </ul>
                ) : (
                  <div className="risk-reasons">
                    {(job.riskReasons || ['Chưa đánh giá']).map((reason) => <span key={reason}>{reason}</span>)}
                  </div>
                )}
                <div className="moderation-actions">
                  <button className="button ghost" onClick={() => assessRisk(job.id)}>Đánh giá rủi ro</button>
                  <button className="button approve" onClick={() => moderateJob(job.id, true)}>Duyệt & đăng</button>
                  <button className="button reject" onClick={() => moderateJob(job.id, false)}>Từ chối</button>
                </div>
              </article>
            )
          })}
          {pendingJobs.length === 0 && <p className="empty-state">Không có tin chờ duyệt.</p>}
        </section>
        <aside className="admin-section verification-section">
          <h2>Yêu cầu xác minh công ty ({pendingCompanies.length})</h2>
          {pendingCompanies.map((company) => (
            <article className="verification-card" key={company.id}>
              <div className="verification-heading">
                <span className="company-logo">{company.logo}</span>
                <div><strong>{company.name}</strong><small>{company.industry}</small></div>
              </div>
              <span className="verification-status verification-cho-xac-minh">Chờ xác minh</span>
              <p>MST: {company.taxId || 'Chưa cung cấp'} · Email: {company.companyEmail || 'Chưa cung cấp'}</p>
              <p>Địa chỉ: {company.address || 'Chưa cung cấp'}</p>
              {company.verificationSubmittedAt && (
                <p>Gửi lúc: {new Date(company.verificationSubmittedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>
              )}
              {company.verificationEvidence && company.verificationEvidence.length > 0 && (
                <div className="verification-evidence">
                  <strong>Minh chứng</strong>
                  {company.verificationEvidence.map((evidence) => (
                    <a key={evidence.name} href={evidence.dataUrl} download={evidence.name} target="_blank" rel="noreferrer">
                      {evidence.name} ({evidence.size < 1024 ? `${evidence.size} B` : `${(evidence.size / 1024).toFixed(0)} KB`})
                    </a>
                  ))}
                </div>
              )}
              <div className="verification-actions">
                <button onClick={() => verifyCompany(company.id, true)}>Xác minh</button>
                <button onClick={() => {
                  setVerificationDecisionId(company.id)
                  setVerificationRejectionReason('')
                  setAdminMessage('')
                }}>Từ chối</button>
              </div>
            </article>
          ))}
          {pendingCompanies.length === 0 && <p className="empty-state">Không có yêu cầu xác minh đang chờ.</p>}
        </aside>
      </div>
      )}
      {verificationDecisionId && (
        <div className="modal-backdrop">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="verification-rejection-title">
            <h2 id="verification-rejection-title">Từ chối xác minh công ty</h2>
            <label>Lý do từ chối (10–500 ký tự)
              <textarea
                value={verificationRejectionReason}
                onChange={(event) => setVerificationRejectionReason(event.target.value)}
                rows={4}
              />
            </label>
            <div className="form-actions">
              <button className="button ghost" onClick={() => setVerificationDecisionId(null)}>Hủy</button>
              <button className="button reject" onClick={() => verifyCompany(verificationDecisionId, false, verificationRejectionReason)}>Xác nhận từ chối</button>
            </div>
          </section>
        </div>
      )}
      {reportRemovalJobId && (
        <div className="modal-backdrop">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="report-removal-title">
            <h2 id="report-removal-title">Gỡ tin tuyển dụng</h2>
            <p>{store.jobs.find((job) => job.id === reportRemovalJobId)?.title}</p>
            <label>Lý do gỡ tin (10–500 ký tự)
              <textarea
                value={reportRemovalReason}
                onChange={(event) => setReportRemovalReason(event.target.value)}
                rows={4}
              />
            </label>
            <div className="form-actions">
              <button className="button ghost" onClick={() => setReportRemovalJobId(null)}>Hủy</button>
              <button className="button reject" onClick={() => removeReportedJob(reportRemovalJobId)}>Xác nhận gỡ tin</button>
            </div>
          </section>
        </div>
      )}
      {adminTab === 'accounts' && (
        <section className="admin-section">
          <h2>Quản lý tài khoản ({store.accounts.length})</h2>
          {store.accounts.map((target) => (
            <article className="account-admin-row" key={target.id}>
              <div><strong>{target.name}</strong><span>{target.email} · {target.role}</span></div>
              <span className={`verification-status ${target.status === 'KHOA' ? 'verification-bi-tu-choi' : ''}`}>
                {target.status === 'HOAT_DONG' ? 'Hoạt động' : target.status === 'CHO_KICH_HOAT' ? 'Chờ kích hoạt' : 'Đã khóa'}
              </span>
              {target.role !== 'ADMIN' && <button className="button ghost" onClick={() => toggleAccount(target.id)}>{target.status === 'KHOA' ? 'Mở khóa' : 'Khóa tài khoản'}</button>}
            </article>
          ))}
        </section>
      )}
      {adminTab === 'reports' && (
        <section className="admin-section">
          <h2>Xử lý báo cáo vi phạm ({store.reports.filter((report) => report.status === 'CHUA_XU_LY').length})</h2>
          {reportGroups.map((reports) => {
            const report = reports[0]
            const job = report.targetType === 'TIN'
              ? store.jobs.find((item) => item.id === report.targetId)
              : undefined
            const company = report.targetType === 'CONG_TY'
              ? store.companies.find((item) => item.id === report.targetId)
              : undefined
            const ownerId = job?.ownerAccountId || company?.ownerAccountId
            const owner = store.accounts.find((item) => item.id === ownerId)
            const relatedJobs = ownerId
              ? store.jobs.filter((item) => item.ownerAccountId === ownerId ||
                store.companies.some((itemCompany) =>
                  itemCompany.id === item.companyId && itemCompany.ownerAccountId === ownerId,
                ))
              : []
            const removedJobs = relatedJobs.filter((item) => item.status === 'DA_GO').length
            const rejectedJobs = relatedJobs.filter((item) => item.status === 'BI_TU_CHOI').length
            const openReportCount = reports.filter((item) => item.status === 'CHUA_XU_LY').length
            const highPriority = openReportCount >= 3
            const canRemoveJob = Boolean(job && !['DA_DONG', 'HET_HAN', 'DA_GO'].includes(job.status))
            return (
              <article className="report-admin-row" key={`${report.targetType}:${report.targetId}`}>
                <div className="report-summary">
                  <strong>{job?.title || company?.name || report.targetId}</strong>
                  <span>{company?.name || store.companies.find((item) => item.id === job?.companyId)?.name} · {job ? jobStatusLabels[job.status] : 'Công ty'}</span>
                  {owner && <span>Nhà tuyển dụng: {owner.name} · Tin bị từ chối: {rejectedJobs} · Tin bị gỡ: {removedJobs}</span>}
                  {job?.riskLevel && <span>Rủi ro lúc duyệt: {job.riskLevel}{job.riskScore !== undefined ? ` (${job.riskScore}/100)` : ''}</span>}
                  <span>{openReportCount > 0 ? `${openReportCount} báo cáo chưa xử lý` : 'Không còn báo cáo chờ xử lý'}{highPriority ? ' · Ưu tiên cao' : ''}</span>
                </div>
                <ul className="report-details">
                  {reports.map((item) => (
                    <li key={item.id}>
                      <strong>{item.reason}</strong>
                      <p>{item.description}</p>
                      <span>Người báo cáo: mã {item.reporterId} · {new Date(item.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span>
                      <span>{item.status === 'DA_XU_LY' ? 'Đã xử lý' : 'Chưa xử lý'}</span>
                    </li>
                  ))}
                </ul>
                {openReportCount > 0 && (
                  <div className="report-admin-actions">
                    {job && canRemoveJob && (
                      <button className="button reject" onClick={() => {
                        setReportRemovalJobId(job.id)
                        setReportRemovalReason('')
                        setAdminMessage('')
                      }}>Gỡ tin</button>
                    )}
                    <button className="button ghost" onClick={() => resolveReport(report.id, 'Đã xóa hoặc xử lý nội dung vi phạm')}>Xử lý vi phạm</button>
                    <button className="button ghost" onClick={() => resolveReport(report.id, 'Không vi phạm')}>Không vi phạm</button>
                  </div>
                )}
              </article>
            )
          })}
          {reportGroups.length === 0 && <p className="empty-state">Không có báo cáo cần xử lý.</p>}
        </section>
      )}
      {adminTab === 'categories' && (
        <section className="admin-section">
          <h2>Quản lý danh mục</h2>
          <div className="category-add"><input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Tên danh mục mới" /><button className="button primary" onClick={addCategory}>Thêm</button></div>
          {store.categories.map((category) => (
            <article className="category-row" key={category.id}>
              <strong>{category.name}</strong>
              <span>{category.active ? 'Đang hoạt động' : 'Đã tắt'}</span>
              <button className="button ghost" onClick={() => toggleCategory(category.id)}>{category.active ? 'Tắt' : 'Kích hoạt'}</button>
            </article>
          ))}
        </section>
      )}
      {adminTab === 'monitoring' && (
        <section className="admin-section monitoring-grid">
          <div><strong>{store.accounts.length}</strong><span>Tài khoản</span></div>
          <div><strong>{store.jobs.length}</strong><span>Tin tuyển dụng</span></div>
          <div><strong>{store.applications.length}</strong><span>Đơn ứng tuyển</span></div>
          <div><strong>{store.reports.filter((item) => item.status === 'CHUA_XU_LY').length}</strong><span>Báo cáo chờ xử lý</span></div>
          <article className="audit-panel">
            <h2>Nhật ký thao tác gần đây</h2>
            {store.audit.slice(-10).reverse().map((entry) => (
              <p key={entry.id}><strong>{entry.action}</strong> — {entry.detail}</p>
            ))}
            {store.audit.length === 0 && <p className="empty-state">Chưa có nhật ký.</p>}
          </article>
          <article className="backup-panel">
            <h2>Sao lưu & khôi phục</h2>
            <button className="button primary" onClick={exportBackup}>Tải bản sao lưu JSON</button>
            <label className="restore-label">Khôi phục file JSON<input type="file" accept=".json,application/json" onChange={restoreBackup} /></label>
          </article>
        </section>
      )}
    </main>
  )
}

function App() {
  const initialStore = useMemo(() => loadStore(), [])
  const [store, setStore] = useState(initialStore)
  const account = store.accounts.find((item) => item.id === store.currentUserId) || null
  const unread = account ? store.notifications.filter((item) => item.userId === account.id && !item.read).length : 0

  function refresh() {
    setStore(loadStore())
  }

  function onLogin(_nextAccount: Account) {
    setStore(loadStore())
  }

  function onLogout() {
    const current = loadStore()
    current.currentUserId = null
    saveStore(current)
    setStore(current)
  }

  return (
    <BrowserRouter>
      <Header account={account} unread={unread} onLogout={onLogout} />
      <Routes>
        <Route path="/" element={account?.role === 'NTD'
          ? <EmployerWelcome account={account} />
          : account?.role === 'ADMIN' ? <AdminWelcome account={account} /> : <Home />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetail account={account} onMutate={refresh} />} />
        <Route path="/login" element={<LoginPage onLogin={onLogin} />} />
        <Route path="/account" element={account?.role === 'NTD'
          ? <EmployerProfilePage account={account} onMutate={refresh} />
          : account?.role === 'ADMIN'
            ? <AdminProfilePage account={account} onMutate={refresh} />
            : <AccountPage account={account} onMutate={refresh} />} />
        <Route path="/account/:section" element={<AccountPage account={account} onMutate={refresh} />} />
        <Route path="/notifications" element={<NotificationsPage account={account} onMutate={refresh} />} />
        <Route path="/employer" element={<EmployerPage account={account} onMutate={refresh} />} />
        <Route path="/employer/:section" element={<EmployerPage account={account} onMutate={refresh} />} />
        <Route path="/admin" element={<AdminPage account={account} onMutate={refresh} />} />
        <Route path="/admin/:section" element={<AdminPage account={account} onMutate={refresh} />} />
      </Routes>
      <footer className="footer">
        <span>© 2026 InternHub</span>
        <button onClick={resetDemo}>Đặt lại dữ liệu demo</button>
      </footer>
    </BrowserRouter>
  )
}

export default App
