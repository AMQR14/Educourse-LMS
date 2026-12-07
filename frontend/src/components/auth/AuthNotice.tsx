// Autentikasi belum dihubungkan; notice ini memastikan UI tidak dianggap sebagai login nyata.
export default function AuthNotice() {
  return (
    <p className="mt-5 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900">
      Autentikasi belum terhubung. Form ini belum mengirim atau menyimpan data.
    </p>
  )
}
