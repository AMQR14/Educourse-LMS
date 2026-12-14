# Backend API reference

Base path: `/api`. Send JSON with `Accept: application/json`. Authenticated requests use:

```http
Authorization: Bearer <token>
```

There is intentionally **no public registration endpoint**. An admin creates accounts through `POST /api/users`.

## Shared response behavior

- Successful JSON responses use the endpoint-specific shapes below.
- Invalid input: `422`
  ```json
  {
    "message": "The given data was invalid.",
    "errors": {
      "field": ["Validation message."]
    }
  }
  ```
- Missing/invalid token: `401`; authenticated user with the wrong role or access: `403`.
- Missing records return `404`.
- File download routes return file bytes, not JSON.
- User JSON omits `password` and `remember_token`.

## Authentication

### `POST /api/login` — public

Request:

```json
{"email":"teacher@example.test","password":"password123"}
```

`200`:

```json
{
  "message": "Login berhasil.",
  "user": {
    "id": 2,
    "nama": "Teacher",
    "email": "teacher@example.test",
    "nis": null,
    "nik": null,
    "role": "guru"
  },
  "token": "<plain-text-token>"
}
```

Invalid credentials return `422` with an `errors.email` message. Login is rate limited.
Successful logins are recorded for the admin login history; failed attempts are not recorded.

### `GET /api/me` — authenticated

Returns the user object directly (not wrapped in `data`):

```json
{"id":2,"nama":"Teacher","email":"teacher@example.test","nis":null,"nik":null,"role":"guru"}
```

### `POST /api/logout` — authenticated

`200`: `{"message":"Logout berhasil."}`. The current token is revoked.

## Users — admin

### `GET /api/users?role=siswa&search=ana&per_page=15`

`200`:

```json
{
  "message": "Berhasil mengambil data user.",
  "data": [{"id":3,"nama":"Ana","email":"ana@example.test","nis":"N123","nik":null,"role":"siswa"}],
  "meta": {"current_page":1,"last_page":1,"per_page":15,"total":1}
}
```

### `POST /api/users`

Request fields: `nama`, `email`, `password` (minimum 8 chars), `role` (`admin|guru|siswa`); optional `nis`, `nik`.

`201`: `{"message":"User berhasil dibuat.","data":<user>}`

### `GET /api/users/{userId}`

`200`: `{"data":<user>}`

### `PUT /api/users/{userId}`

Any of `nama`, `email`, `password`, `role`, `nis`, `nik` may be updated.

`200`: `{"message":"User berhasil diperbarui.","data":<user>}`

### `DELETE /api/users/{userId}`

`200`: `{"message":"User berhasil dihapus."}`. Self-delete returns `422`; a teacher who still owns a class cannot be deleted (`409`).

## Admin dashboard and login history — admin

### `GET /api/admin/analytics`

Returns user totals by role, content totals, class enrollment counts, task grading and exam attempt statuses, and successful login counts for the last seven days. It also includes the ten most recently active users and eight recent successful logins.

An active user is defined as having an unexpired API token used within the last five minutes.

### `GET /api/admin/login-logs?search=ana&role=siswa&per_page=20&page=1`

Returns paginated successful login records, searchable by the captured name or email and filterable by role. Records begin when login tracking is enabled; earlier login history is not available.

`200`: `{"data":[{"id":1,"user_id":3,"nama":"Ana","email":"ana@example.test","role":"siswa","logged_in_at":"2026-12-14T03:00:00.000000Z"}],"meta":{"current_page":1,"last_page":1,"per_page":20,"total":1}}`

## Classes

### `GET /api/kelas` — admin, teacher, student

`200`: `{"message":"Berhasil mengambil data kelas.","data":[<class>, ...]}`

Teachers receive their classes, students receive joined classes, and admins receive all classes.

### `GET /api/kelas/{kelasId}` — admin, class teacher, class member

`200`: `{"data":<class including guru>}`

### `POST /api/kelas` — admin

Request: `nama` (required), `guru_id` (required; must identify an unassigned teacher), `deskripsi` (optional).

`201`: `{"message":"Kelas berhasil dibuat.","data":<class>}`. The response includes the generated `kode`, used by students to join. A teacher can only be assigned to one class.

### `PUT /api/kelas/{kelasId}` — admin or assigned teacher

Admin and Teachers can change the `nama` and `deskripsi`

`200`: `{"message":"Kelas berhasil diperbarui.","data":<class>}`

### `PUT /api/kelas/{kelasId}/guru` — admin

Request: `{"guru_id":4}`. The selected user must have the `guru` role and must not already be assigned to another class.

`200`: `{"message":"Guru berhasil ditetapkan ke kelas.","data":<class including guru>}`

### `DELETE /api/kelas/{kelasId}` — admin

Soft archives the class and clears its teacher assignment. `200`: `{"message":"Kelas berhasil diarsipkan."}`

### `POST /api/kelas/join` — student

Request: `{"kode_kelas":"ABC123"}`

`200`: `{"message":"Berhasil bergabung ke kelas.","data":<class>}`. Unknown code is `404`; already joined is `422`.

### `DELETE /api/kelas/{kelasId}/leave` — student

`200`: `{"message":"Berhasil keluar dari kelas."}`

### `GET /api/kelas/{kelasId}/anggota` — admin or owning teacher

`200`: `{"data":[{"id":3,"nama":"Ana","email":"ana@example.test","nis":"N123"}, ...]}`

### `DELETE /api/kelas/{kelasId}/anggota/{userId}` — admin or owning teacher

`200`: `{"message":"Siswa berhasil dikeluarkan dari kelas."}`. Student not found in class is `404`.

## Assignments

Class assignment endpoints accept class teacher requests and class-member student requests as indicated.

### `GET /api/kelas/{kelasId}/tugas` — class teacher/member

`200`: `{"message":"Berhasil mengambil daftar tugas.","data":[<assignment>, ...]}`

### `POST /api/kelas/{kelasId}/tugas` — owning teacher

Request fields: `judul` (required), `deskripsi` (optional), `deadline` (required date), `nilai_maks` (optional, 1–1000, default 100), `file` (optional multipart file; max 10 MB).

`201`: `{"message":"Tugas berhasil dibuat.","data":<assignment>}`

Assignment objects use database field names: `id`, `user_id`, `kelas_id`, `judul`, `text`, `file`, `tenggat`, `nilai_maks`, timestamps.

### `PUT /api/kelas/{kelasId}/tugas/{tugasId}` — owning teacher

Optional fields: `judul`, `deskripsi`, `deadline`, `nilai_maks`, `file` (replacement upload).

`200`: `{"message":"Tugas berhasil diperbarui.","data":<assignment>}`

### `DELETE /api/kelas/{kelasId}/tugas/{tugasId}` — owning teacher

`200`: `{"message":"Tugas berhasil dihapus."}`

### `GET /api/tugas/{tugasId}` — class teacher/member

`200`: `{"message":"Berhasil mengambil detail tugas.","data":<assignment>}`. A teacher sees all submissions; a student sees only their own submission under `pengumpulan`.

### `GET /api/tugas/{tugasId}/download` — class teacher/member

Downloads the assignment attachment as a file.

### `POST /api/tugas/{tugasId}/submit` — class member student

Send `jawaban` (optional text) and/or `file` (optional multipart file, max 10 MB; PDF, Office docs, text, ZIP, or image). At least one is required.

`200`:

```json
{
  "message": "Tugas berhasil dikumpulkan.",
  "data": {
    "id": 10,
    "tugas_id": 4,
    "user_id": 3,
    "jawaban": "My answer",
    "file": "pengumpulan/4/3/random.pdf",
    "terlambat": false,
    "submitted_at": "2026-12-07T04:00:00.000000Z",
    "nilai": null,
    "catatan": null,
    "dinilai_at": null
  }
}
```

Late submissions use the message `Tugas dikumpulkan (terlambat).`. Resubmission is permitted before grading; omitted answer/file fields are preserved. Submissions after grading are rejected (`422`).

### `GET /api/tugas/{tugasId}/submission` — class member student

`200`: `{"message":"Berhasil mengambil pengumpulan tugas.","data":<submission-or-null>}`

### `GET /api/tugas/{tugasId}/submissions` — owning teacher

`200`: `{"message":"Berhasil mengambil daftar pengumpulan tugas.","data":[<submission including siswa>, ...]}`

### `PUT /api/tugas/{tugasId}/submissions/{pengumpulanId}/grade` — owning teacher

Request: `{"nilai":85,"catatan":"Good work"}`. Score must be between zero and the assignment's `nilai_maks`.

`200`: `{"message":"Pengumpulan tugas berhasil dinilai.","data":<submission including siswa>}`

### `GET /api/pengumpulan/{pengumpulanId}/download` — owning student or class teacher

Downloads the student's submitted attachment.

## Exams

### `GET /api/kelas/{kelasId}/ujian` — class teacher/member

`200`: `{"message":"Berhasil mengambil daftar ujian.","data":[<exam>, ...]}`. Students only receive published exams.

### `POST /api/kelas/{kelasId}/ujian` — owning teacher

Fields: `judul` (required), `text`, `waktu_mulai`, `waktu_selesai`, `durasi_menit` (1–600), `acak_soal`, `tampilkan_hasil`, `is_published`.

`201`: `{"message":"Ujian berhasil dibuat.","data":<exam>}`

### `GET /api/ujian/{ujianId}` — class teacher/member

`200`: `{"data":<exam with soal and opsi>}`. Student responses omit `soal[].kunci_essay` and `soal[].opsi[].is_correct`; teacher responses include them. Unpublished exams are hidden from students (`404`).

### `PUT /api/ujian/{ujianId}` — owning teacher

Updates exam fields listed above. Exams with attempts cannot be modified (`409`).

`200`: `{"message":"Ujian berhasil diperbarui.","data":<exam>}`

### `DELETE /api/ujian/{ujianId}` — owning teacher

`200`: `{"message":"Ujian berhasil dihapus."}`. Exams with attempts cannot be deleted (`409`).

### `POST /api/ujian/{ujianId}/soal` — owning teacher

Essay request:

```json
{"soal":"Explain the concept","jenis":"essay","bobot":5,"urutan":1}
```

Multiple-choice request:

```json
{
  "soal":"Select the correct answer",
  "jenis":"pilihan_ganda",
  "bobot":2,
  "opsi":[
    {"label":"A","teks":"Choice A","is_correct":true},
    {"label":"B","teks":"Choice B","is_correct":false}
  ]
}
```

A multiple-choice question needs 2–5 options and exactly one correct option.

`201`: `{"message":"Soal berhasil dibuat.","data":<question including opsi>}`

### `PUT /api/ujian/{ujianId}/soal/{soalId}` — owning teacher

Optional fields: `soal`, `bobot`, `kunci_essay`, `urutan`, replacement `opsi` array.

`200`: `{"message":"Soal berhasil diperbarui.","data":<question including opsi>}`

### `DELETE /api/ujian/{ujianId}/soal/{soalId}` — owning teacher

`200`: `{"message":"Soal berhasil dihapus."}`. Questions cannot change once attempts exist (`409`).

### `POST /api/ujian/{ujianId}/start` — joined student

`201` first start, `200` resume:

```json
{
  "message":"Ujian dimulai.",
  "data":{
    "hasil_id":12,
    "mulai_at":"2026-12-07T04:00:00.000000Z",
    "batas_waktu":"2026-12-07T05:00:00.000000Z"
  }
}
```

Closed, unpublished, or empty exams return `409`.

### `PUT /api/ujian/{ujianId}/jawaban/{soalId}` — joined student with active attempt

Multiple-choice body: `{"opsi_soal_id":21}`. Essay body: `{"jawaban_essay":"My response"}`.

`200`: `{"message":"Jawaban tersimpan.","data":<answer>}`. Invalid option/question, expired attempt, or inactive attempt is rejected.

### `POST /api/ujian/{ujianId}/finish` — joined student with active attempt

`200`: `{"message":"Ujian berhasil dikumpulkan.","data":<exam result>}` for objective-only exams. Exams with essays return a message that grading is pending and result `status` is `menunggu_penilaian`. Objective questions are auto-scored.

### `GET /api/ujian/{ujianId}/hasil-saya` — joined student

`200`: `{"data":<own result or null>}`. If results are hidden, a completed result returns `403`.

### `GET /api/ujian/{ujianId}/hasil` — owning teacher

`200`: `{"data":[<result including siswa and jawaban/soal>, ...]}`

### `PUT /api/ujian/{ujianId}/hasil/{hasilId}/soal/{soalId}/grade` — owning teacher

Request: `{"skor":4,"catatan":"Clear explanation"}`. Score cannot exceed that essay's `bobot`.

`200`: `{"message":"Essay berhasil dinilai.","data":<updated exam result>}`. Result becomes `selesai` when all essays are graded.

## Class materials / uploads

### `GET /api/kelas/{kelasId}/uploads` — class teacher/member

`200`: `{"data":[<upload including pengunggah>, ...]}`

### `POST /api/kelas/{kelasId}/uploads` — owning teacher

Multipart fields: `judul` (required), `text` (optional), `file` (required, max 20 MB).

`201`: `{"message":"Materi berhasil diunggah.","data":<upload>}`. Upload object includes `id`, `user_id`, `kelas_id`, `judul`, `text`, `file`, `mime_type`, `ukuran`, and timestamps.

### `GET /api/uploads/{uploadId}/download` — class teacher/member

Downloads the material file.

### `DELETE /api/uploads/{uploadId}` — owning teacher

`200`: `{"message":"Materi berhasil dihapus."}`

## Admin utility

### `GET /api/admin/ping` — admin

`200`: `{"message":"Halo Admin"}`

## Frontend/API test checklist

Use seeded accounts or have an admin create accounts first; public registration is not available. Test each role with its own bearer token.

1. **Authentication:** valid login; wrong password (`422`); `GET /me`; logout; reuse revoked token (`401`); too many login attempts.
2. **Admin users:** list with/without filters; create each role; duplicate email/NIS (`422`); detail/update; reject self-delete and deleting a teacher who still owns a class.
3. **Classes:** admin creates a class and assigns an unassigned teacher; reject a second class assignment for the same teacher; admin reassigns a teacher and archives a class; assigned teacher can rename but cannot create, archive, reassign, edit description, or leave; student join with valid, invalid, and duplicate code and leave; admin/assigned teacher list or remove members; deny another teacher/nonmember.
4. **Assignments:** create/list/detail/update/delete; create/download an attachment; submit text, file, and both; late submission; resubmit while preserving omitted fields; reject resubmission after grading; grade at min/max and reject over-max score; student/teacher submission visibility and download permissions.
5. **Exams/questions:** teacher create/update/publish; create valid MCQ and essay; reject MCQ with zero/multiple correct choices; update/delete questions before attempts; reject edits after attempts.
6. **Exam attempt:** hide unpublished exams; enforce scheduled opening/closing and duration; start/resume; reject nonmember; answer MCQ and essay; reject an option belonging to another question; finish and verify MCQ score; verify essays wait for grading; grade essay within/outside its weight; verify result visibility and teacher result listing.
7. **Materials:** upload/list/download/delete; reject non-owner teacher and nonmember access.
8. **Shared failures:** missing token (`401`), wrong role (`403`), invalid fields (`422`), unknown IDs (`404`), and conflict states (`409`).
