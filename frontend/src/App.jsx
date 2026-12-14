import { useEffect, useMemo, useState } from 'react'
import { api, downloadFile } from './api'
import { ExamBuilderModal, ExamManagementModal, ExamResultsModal, StudentTaskModal, TaskSubmissionsModal } from './components/TeacherModals'
import {
  ExamModal,
  Icon,
  Modal,
} from './components/PageComponents'
import AssignmentsPage from './pages/AssignmentsPage'
import ClassDetailPage from './pages/ClassDetailPage'
import ClassesPage from './pages/ClassesPage'
import ExamsPage from './pages/ExamsPage'
import LoginPage from './pages/LoginPage'
import MaterialsPage from './pages/MaterialsPage'
import OverviewPage from './pages/OverviewPage'
import PeoplePage from './pages/PeoplePage'
import { dateTimeLocal, initials, roleLabel } from './utils/pageUtils'
import './App.css'

const navigation = {
  admin: [
    { id: 'overview', label: 'Ringkasan', icon: 'home' },
    { id: 'classes', label: 'Kelas', icon: 'book' },
    { id: 'people', label: 'Pengguna', icon: 'people' },
  ],
  guru: [
    { id: 'overview', label: 'Ringkasan', icon: 'home' },
    { id: 'classes', label: 'Kelas saya', icon: 'book' },
    { id: 'assignments', label: 'Tugas', icon: 'tasks' },
    { id: 'exams', label: 'Ujian', icon: 'exam' },
    { id: 'materials', label: 'Materi', icon: 'folder' },
  ],
  siswa: [
    { id: 'overview', label: 'Ringkasan', icon: 'home' },
    { id: 'classes', label: 'Kelas saya', icon: 'book' },
    { id: 'assignments', label: 'Tugas', icon: 'tasks' },
    { id: 'exams', label: 'Ujian', icon: 'exam' },
    { id: 'materials', label: 'Materi', icon: 'folder' },
  ],
}

const pageTitles = {
  overview: 'Ringkasan',
  classes: 'Kelas',
  assignments: 'Tugas',
  exams: 'Ujian',
  materials: 'Materi pembelajaran',
  people: 'Pengguna',
  class: 'Detail kelas',
}

async function loadUsers(token, roleFilter = '') {
  const query = new URLSearchParams({ per_page: '100' })
  if (roleFilter) query.set('role', roleFilter)
  const firstPage = await api(`/users?${query}`, { token })
  const pages = await Promise.all(Array.from(
    { length: Math.max(0, (firstPage.meta?.last_page || 1) - 1) },
    (_, index) => {
      const pageQuery = new URLSearchParams(query)
      pageQuery.set('page', String(index + 2))
      return api(`/users?${pageQuery}`, { token })
    },
  ))
  return [...(firstPage.data || []), ...pages.flatMap((page) => page.data || [])]
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('educourse_token') || '')
  const [user, setUser] = useState(null)
  const [loginError, setLoginError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('educourse_token')))
  const [dataError, setDataError] = useState('')
  const [view, setView] = useState('overview')
  const [classes, setClasses] = useState([])
  const [classContent, setClassContent] = useState({})
  const [users, setUsers] = useState([])
  const [teachers, setTeachers] = useState([])
  const [search, setSearch] = useState('')
  const [selectedClassId, setSelectedClassId] = useState(null)
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [classTab, setClassTab] = useState('overview')
  const [activeExam, setActiveExam] = useState(null)

  const role = user?.role
  const selectedClass = classes.find((item) => String(item.id) === String(selectedClassId))
  const classRows = useMemo(() => classes.filter((item) => {
    const text = `${item.nama || ''} ${item.deskripsi || ''} ${item.kode || ''}`.toLowerCase()
    return text.includes(search.toLowerCase())
  }), [classes, search])

  const allTasks = useMemo(() => Object.entries(classContent).flatMap(([classId, content]) => {
    const parentClass = classes.find((item) => String(item.id) === String(classId))
    return (content.tasks || []).map((task) => ({ ...task, kelas: parentClass }))
  }), [classContent, classes])
  const allExams = useMemo(() => Object.entries(classContent).flatMap(([classId, content]) => {
    const parentClass = classes.find((item) => String(item.id) === String(classId))
    return (content.exams || []).map((exam) => ({ ...exam, kelas: parentClass }))
  }), [classContent, classes])
  const allMaterials = useMemo(() => Object.entries(classContent).flatMap(([classId, content]) => {
    const parentClass = classes.find((item) => String(item.id) === String(classId))
    return (content.materials || []).map((material) => ({ ...material, kelas: parentClass }))
  }), [classContent, classes])
  const selectableTeachers = teachers.filter((teacher) => !classes.some((course) => (
    String(course.guru_id) === String(teacher.id) && String(course.id) !== String(modal?.course?.id)
  )))
  const currentTitle = view === 'class' ? selectedClass?.nama || pageTitles.class : pageTitles[view]

  useEffect(() => {
    if (!token) {
      return
    }

    let active = true
    async function loadWorkspace() {
      setLoading(true)
      setDataError('')
      try {
        const account = await api('/me', { token })
        if (!active) return
        setUser(account)
        const [classResponse, peopleResponse, teacherResponse] = await Promise.all([
          api('/kelas', { token }),
          account.role === 'admin' ? loadUsers(token) : Promise.resolve([]),
          account.role === 'admin' ? loadUsers(token, 'guru') : Promise.resolve([]),
        ])
        const nextClasses = await Promise.all((classResponse.data || []).map(async (course) => {
          const detail = await api(`/kelas/${course.id}`, { token })
          return { ...course, ...detail.data }
        }))
        if (!active) return
        setClasses(nextClasses)
        setUsers(peopleResponse)
        setTeachers(teacherResponse)

        if (account.role !== 'admin') {
          const contents = await Promise.all(nextClasses.map(async (course) => {
            const [tasks, exams, materials] = await Promise.all([
              api(`/kelas/${course.id}/tugas`, { token }),
              api(`/kelas/${course.id}/ujian`, { token }),
              api(`/kelas/${course.id}/uploads`, { token }),
            ])
            return [course.id, {
              tasks: tasks.data || [],
              exams: exams.data || [],
              materials: materials.data || [],
            }]
          }))
          if (active) setClassContent(Object.fromEntries(contents))
        } else {
          setClassContent({})
        }
      } catch (error) {
        if (active) {
          setDataError(error.message)
          if (error.status === 401) {
            localStorage.removeItem('educourse_token')
            setToken('')
            setUser(null)
          }
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadWorkspace()
    return () => { active = false }
  }, [token, refreshKey])

  async function handleLogin(event) {
    event.preventDefault()
    setBusy(true)
    setLoginError('')
    const values = new FormData(event.currentTarget)
    try {
      const response = await api('/login', {
        method: 'POST',
        body: { email: values.get('email'), password: values.get('password') },
      })
      localStorage.setItem('educourse_token', response.token)
      setUser(response.user)
      setToken(response.token)
      setView('overview')
    } catch (error) {
      setLoginError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function signOut(callApi = true) {
    let logoutError = ''
    if (callApi && token) {
      try {
        await api('/logout', { method: 'POST', token })
      } catch (error) {
        logoutError = error.message
      }
    }
    localStorage.removeItem('educourse_token')
    setToken('')
    setUser(null)
    setClasses([])
    setClassContent({})
    setUsers([])
    setView('overview')
    setLoading(false)
    if (logoutError) setLoginError(`Sesi di perangkat ini telah ditutup. ${logoutError}`)
  }

  function refresh() {
    setRefreshKey((value) => value + 1)
  }

  async function handleModalSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setNotice('')
    try {
      if (modal.type === 'join') {
        await api('/kelas/join', { method: 'POST', token, body: { kode_kelas: values.get('kode_kelas') } })
        setNotice('Berhasil bergabung ke kelas.')
      } else if (modal.type === 'class') {
        const courseData = { nama: values.get('nama') }
        if (role === 'admin') courseData.deskripsi = values.get('deskripsi')
        if (modal.course) {
          await api(`/kelas/${modal.course.id}`, { method: 'PUT', token, body: courseData })
          if (role === 'admin' && String(modal.course.guru_id) !== String(values.get('guru_id'))) {
            await api(`/kelas/${modal.course.id}/guru`, { method: 'PUT', token, body: { guru_id: Number(values.get('guru_id')) } })
          }
          setNotice('Informasi kelas berhasil diperbarui.')
        } else {
          await api('/kelas', {
            method: 'POST',
            token,
            body: { ...courseData, guru_id: Number(values.get('guru_id')) },
          })
          setNotice('Kelas berhasil dibuat.')
        }
      } else if (modal.type === 'person') {
        const person = {
          nama: values.get('nama'),
          email: values.get('email'),
          role: values.get('role'),
        }
        if (values.get('password')) person.password = values.get('password')
        const identifier = values.get('nis')
        if (identifier && person.role === 'guru') person.nik = identifier
        else if (identifier && person.role === 'siswa') person.nis = identifier
        await api(modal.person ? `/users/${modal.person.id}` : '/users', {
          method: modal.person ? 'PUT' : 'POST',
          token,
          body: person,
        })
        setNotice(modal.person ? 'Pengguna berhasil diperbarui.' : 'Pengguna berhasil ditambahkan.')
      } else if (modal.type === 'assignment') {
        const payload = new FormData()
        payload.append('judul', values.get('judul'))
        payload.append('deskripsi', values.get('deskripsi') || '')
        payload.append('deadline', new Date(values.get('deadline')).toISOString())
        payload.append('nilai_maks', values.get('nilai_maks') || '100')
        if (values.get('file')?.size) payload.append('file', values.get('file'))
        if (modal.task) {
          await api(`/kelas/${modal.task.kelas_id}/tugas/${modal.task.id}`, { method: 'PUT', token, body: payload })
          setNotice('Tugas berhasil diperbarui.')
        } else {
          await api(`/kelas/${values.get('kelas_id')}/tugas`, { method: 'POST', token, body: payload })
          setNotice('Tugas berhasil dibuat.')
        }
      } else if (modal.type === 'material') {
        const payload = new FormData()
        payload.append('judul', values.get('judul'))
        payload.append('text', values.get('text') || '')
        payload.append('file', values.get('file'))
        await api(`/kelas/${values.get('kelas_id')}/uploads`, { method: 'POST', token, body: payload })
        setNotice('Materi berhasil diunggah.')
      } else if (modal.type === 'submit') {
        const payload = new FormData()
        payload.append('jawaban', values.get('jawaban') || '')
        if (values.get('file')?.size) payload.append('file', values.get('file'))
        await api(`/tugas/${modal.task.id}/submit`, { method: 'POST', token, body: payload })
        setNotice('Tugas berhasil dikumpulkan.')
      } else if (modal.type === 'confirm') {
        await api(modal.action.path, { method: modal.action.method || 'DELETE', token, body: modal.action.body })
        setNotice(modal.action.success)
        if (modal.action.view) setView(modal.action.view)
      }
      setModal(null)
      await refresh()
    } catch (error) {
      setModal((current) => ({ ...current, error: error.message }))
    } finally {
      setBusy(false)
    }
  }

  async function download(path, filename) {
    try {
      await downloadFile(path, token, filename)
    } catch (error) {
      setNotice(error.message)
    }
  }

  function openView(nextView) {
    setView(nextView)
    setSelectedClassId(null)
    setMobileNavOpen(false)
    setSearch('')
  }

  function openClass(course) {
    setSelectedClassId(course.id)
    setClassTab('overview')
    setView('class')
    setMobileNavOpen(false)
  }

  function confirmAction(title, description, action) {
    setModal({ type: 'confirm', title, description, action })
  }

  if (!token) {
    return <LoginPage busy={busy} error={loginError} onSubmit={handleLogin} />
  }

  const contentForClass = classContent[selectedClassId] || { tasks: [], exams: [], materials: [] }
  const overdueSoon = allTasks.filter((task) => task.tenggat).sort((a, b) => new Date(a.tenggat) - new Date(b.tenggat)).slice(0, 4)
  const nav = navigation[role] || navigation.siswa
  const visibleTasks = (view === 'class' ? contentForClass.tasks : allTasks).filter((task) => {
    const text = `${task.judul || ''} ${task.kelas?.nama || ''}`.toLowerCase()
    return text.includes(search.toLowerCase())
  })
  const visibleExams = (view === 'class' ? contentForClass.exams : allExams).filter((exam) => `${exam.judul || ''} ${exam.kelas?.nama || ''}`.toLowerCase().includes(search.toLowerCase()))
  const visibleMaterials = (view === 'class' ? contentForClass.materials : allMaterials).filter((material) => `${material.judul || ''} ${material.kelas?.nama || ''}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); openView('overview') }}>
          <span className="brand-mark">E</span><span>EduCourse</span>
        </a>
        <div className="workspace-label">MENU UTAMA</div>
        <nav className="side-nav" aria-label="Navigasi utama">
          {nav.map((item) => (
            <button key={item.id} className={`nav-item ${view === item.id || (view === 'class' && item.id === 'classes') ? 'nav-item-active' : ''}`} onClick={() => openView(item.id)}>
              <Icon name={item.icon} size={19} /><span>{item.label}</span>
              {item.id === 'assignments' && allTasks.length > 0 && <span className="nav-count">{allTasks.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">?</span>
            <div><strong>Butuh bantuan?</strong><span>Hubungi admin sekolah</span></div>
          </div>
          <button className="profile-card" onClick={() => signOut()}>
            <span className="avatar">{initials(user?.nama)}</span>
            <span className="profile-info"><strong>{user?.nama || 'Pengguna'}</strong><span>{roleLabel(role)}</span></span>
            <Icon name="logout" size={17} />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="menu-toggle icon-button" aria-label="Buka menu" onClick={() => setMobileNavOpen(true)}>☰</button>
          <div className="breadcrumb"><span>EduCourse</span><Icon name="chevron" size={15} /><strong>{currentTitle}</strong></div>
          <div className="topbar-right">
            <label className="search-box">
              <Icon name="search" size={18} />
              <input aria-label="Cari" placeholder="Cari kelas atau materi..." value={search} onChange={(event) => setSearch(event.target.value)} />
              <kbd>/</kbd>
            </label>
            <span className="topbar-divider" />
            <button className="icon-button notification-button" aria-label="Notifikasi"><Icon name="bell" size={19} /><span /></button>
            <div className="topbar-user"><span className="avatar avatar-small">{initials(user?.nama)}</span><span>{user?.nama?.split(' ')[0]}</span></div>
          </div>
        </header>

        <div className="page-content">
          {dataError && <div className="alert alert-error page-alert" role="alert">{dataError} <button className="text-button" onClick={refresh}>Coba lagi</button></div>}
          {notice && <div className={`alert ${notice.includes('berhasil') || notice.includes('Berhasil') ? 'alert-success' : 'alert-error'} page-alert`} role="status">{notice}<button className="icon-button alert-close" aria-label="Tutup pesan" onClick={() => setNotice('')}>×</button></div>}

          {loading && <div className="loading-state"><span className="spinner" />Memuat data pembelajaran…</div>}

          {!loading && view === 'overview' && (
            <OverviewPage role={role} user={user} classes={classes} users={users} teachers={teachers} tasks={allTasks} materials={allMaterials} overdueTasks={overdueSoon} openView={openView} openClass={openClass} setModal={setModal} />
          )}

          {!loading && view === 'classes' && (
            <ClassesPage role={role} classes={classRows} search={search} openClass={openClass} setModal={setModal} />
          )}

          {!loading && view === 'class' && selectedClass && (
            <ClassDetailPage course={selectedClass} content={contentForClass} role={role} token={token} refreshKey={refreshKey} tab={classTab} setTab={setClassTab} openView={openView} setModal={setModal} setNotice={setNotice} setActiveExam={setActiveExam} confirmAction={confirmAction} download={download} />
          )}

          {!loading && view === 'assignments' && (
            <AssignmentsPage role={role} classes={classes} tasks={visibleTasks} setModal={setModal} openClass={openClass} />
          )}

          {!loading && view === 'exams' && (
            <ExamsPage role={role} classes={classes} exams={visibleExams} setModal={setModal} setActiveExam={setActiveExam} />
          )}

          {!loading && view === 'materials' && (
            <MaterialsPage role={role} classes={classes} materials={visibleMaterials} download={download} setModal={setModal} confirmAction={confirmAction} />
          )}

          {!loading && view === 'people' && role === 'admin' && (
            <PeoplePage users={users} search={search} setModal={setModal} confirmAction={confirmAction} />
          )}
        </div>
        <footer className="app-footer"><span>© {new Date().getFullYear()} EduCourse</span><span>Portal pembelajaran sekolah</span></footer>
      </main>

      {modal?.type === 'join' && <Modal title="Gabung ke kelas" description="Masukkan kode kelas yang diberikan oleh guru." onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Menggabungkan…' : 'Gabung kelas'} error={modal.error} busy={busy}><label className="field"><span>Kode kelas</span><input name="kode_kelas" placeholder="Contoh: A1B2C3" required autoFocus /></label></Modal>}
      {modal?.type === 'class' && <Modal title={modal.course ? 'Edit kelas' : 'Buat kelas baru'} description="Atur nama, deskripsi, dan guru pengampu kelas." onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Menyimpan…' : modal.course ? 'Simpan perubahan' : 'Buat kelas'} error={modal.error} busy={busy}><label className="field"><span>Nama kelas</span><input name="nama" placeholder="Contoh: Matematika 10A" defaultValue={modal.course?.nama || ''} required /></label>{role === 'admin' && <><label className="field"><span>Guru pengampu</span><select name="guru_id" required defaultValue={modal.course?.guru_id || ''}><option value="" disabled>Pilih guru</option>{selectableTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.nama}</option>)}</select></label><label className="field"><span>Deskripsi <em>Opsional</em></span><textarea name="deskripsi" rows="3" placeholder="Tentang kelas ini..." defaultValue={modal.course?.deskripsi || ''} /></label></>}</Modal>}
      {modal?.type === 'person' && <Modal title={modal.person ? 'Edit pengguna' : 'Tambah pengguna'} description={modal.person ? 'Perbarui informasi akun pengguna.' : 'Buat akun baru untuk guru atau siswa.'} onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Menyimpan…' : modal.person ? 'Simpan perubahan' : 'Simpan pengguna'} error={modal.error} busy={busy}><label className="field"><span>Nama lengkap</span><input name="nama" defaultValue={modal.person?.nama || ''} required /></label><label className="field"><span>Email</span><input name="email" type="email" defaultValue={modal.person?.email || ''} required /></label><label className="field"><span>{modal.person ? 'Kata sandi baru' : 'Kata sandi sementara'} <em>{modal.person ? 'Kosongkan jika tidak diubah' : ''}</em></span><input name="password" type="password" minLength="8" required={!modal.person} /></label><label className="field"><span>Peran</span><select name="role" defaultValue={modal.person?.role || 'siswa'}><option value="siswa">Siswa</option><option value="guru">Guru</option><option value="admin">Admin</option></select></label><label className="field"><span>NIS / NIK <em>Opsional</em></span><input name="nis" defaultValue={modal.person?.nis || modal.person?.nik || ''} /></label></Modal>}
      {modal?.type === 'assignment' && <Modal title={modal.task ? 'Edit tugas' : 'Buat tugas'} description={modal.task ? 'Perbarui instruksi, tenggat, atau lampiran tugas.' : 'Bagikan tugas baru kepada siswa di kelas.'} onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Menyimpan…' : modal.task ? 'Simpan perubahan' : 'Terbitkan tugas'} error={modal.error} busy={busy}><label className="field"><span>Kelas</span><select name="kelas_id" defaultValue={modal.task?.kelas_id || modal.classId || ''} required disabled={Boolean(modal.task)}>{classes.map((course) => <option key={course.id} value={course.id}>{course.nama}</option>)}</select></label><label className="field"><span>Judul tugas</span><input name="judul" defaultValue={modal.task?.judul || ''} required /></label><label className="field"><span>Petunjuk</span><textarea name="deskripsi" rows="3" defaultValue={modal.task?.text || ''} /></label><div className="form-row"><label className="field"><span>Tenggat waktu</span><input name="deadline" type="datetime-local" defaultValue={dateTimeLocal(modal.task?.tenggat)} required /></label><label className="field"><span>Nilai maksimal</span><input name="nilai_maks" type="number" min="1" max="1000" defaultValue={modal.task?.nilai_maks || 100} /></label></div><label className="field"><span>Lampiran <em>Opsional · maks. 10 MB</em></span><input name="file" type="file" /></label></Modal>}
      {modal?.type === 'material' && <Modal title="Unggah materi" description="Tambahkan bahan belajar untuk kelas." onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Mengunggah…' : 'Unggah materi'} error={modal.error} busy={busy}><label className="field"><span>Kelas</span><select name="kelas_id" defaultValue={modal.classId || ''} required>{classes.map((course) => <option key={course.id} value={course.id}>{course.nama}</option>)}</select></label><label className="field"><span>Judul materi</span><input name="judul" required /></label><label className="field"><span>Keterangan <em>Opsional</em></span><textarea name="text" rows="3" /></label><label className="field"><span>Pilih berkas</span><input name="file" type="file" required /></label></Modal>}
      {modal?.type === 'submit' && <Modal title="Kumpulkan tugas" description={modal.task.judul} onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Mengirim…' : 'Kirim tugas'} error={modal.error} busy={busy}><label className="field"><span>Jawaban</span><textarea name="jawaban" rows="5" placeholder="Tulis jawaban atau catatan untuk guru..." /></label><label className="field"><span>Lampiran <em>Opsional · maks. 10 MB</em></span><input name="file" type="file" /></label></Modal>}
      {modal?.type === 'confirm' && <Modal title={modal.title} description={modal.description} onClose={() => setModal(null)} onSubmit={handleModalSubmit} submitLabel={busy ? 'Memproses…' : 'Ya, lanjutkan'} submitClassName="button-danger" error={modal.error} busy={busy}><p className="confirm-copy">Tindakan ini tidak dapat dibatalkan.</p></Modal>}
      {modal?.type === 'student-task' && <StudentTaskModal task={modal.task} token={token} onClose={() => setModal(null)} onDownload={download} onComplete={(message) => { setNotice(message); refresh() }} />}
      {modal?.type === 'task-submissions' && <TaskSubmissionsModal task={modal.task} token={token} onClose={() => setModal(null)} onDownload={download} onEdit={() => setModal({ type: 'assignment', task: modal.task })} onDelete={() => confirmAction('Hapus tugas?', `Tugas ${modal.task.judul} beserta pengumpulannya akan dihapus.`, { path: `/kelas/${modal.task.kelas_id}/tugas/${modal.task.id}`, success: 'Tugas berhasil dihapus.' })} />}
      {modal?.type === 'exam-builder' && <ExamBuilderModal course={modal.course} courses={classes} token={token} onClose={() => setModal(null)} onComplete={(message) => { setModal(null); setNotice(message); refresh() }} />}
      {modal?.type === 'exam-results' && <ExamResultsModal exam={modal.exam} token={token} onClose={() => setModal(null)} onEdit={() => setModal({ type: 'exam-management', exam: modal.exam })} onDelete={() => confirmAction('Hapus ujian?', `Ujian ${modal.exam.judul} akan dihapus. Ujian yang sudah dimulai siswa tidak dapat dihapus.`, { path: `/ujian/${modal.exam.id}`, success: 'Ujian berhasil dihapus.' })} />}
      {modal?.type === 'exam-management' && <ExamManagementModal exam={modal.exam} token={token} onClose={() => setModal(null)} onComplete={(message) => { setModal(null); setNotice(message); refresh() }} onDelete={() => confirmAction('Hapus ujian?', `Ujian ${modal.exam.judul} akan dihapus. Ujian yang sudah dimulai siswa tidak dapat dihapus.`, { path: `/ujian/${modal.exam.id}`, success: 'Ujian berhasil dihapus.' })} />}
      {activeExam && <ExamModal exam={activeExam} token={token} onClose={() => setActiveExam(null)} onComplete={(message) => { setNotice(message); refresh() }} />}
    </div>
  )
}

export default App
