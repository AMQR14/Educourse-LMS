import Image from 'next/image'
import Link from 'next/link'
import logo from '@/assets/logo-educourse.webp'

// Logo EduCourse ditampilkan dalam panel permukaan agar outline putih tetap jelas.
export default function Brand() {
  return (
    <Link aria-label="EduCourse, kembali ke beranda" className="inline-flex min-h-14 w-56 items-center rounded-xl bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="/">
      <Image alt="EduCourse" className="h-auto max-h-12 w-full object-contain" priority src={logo} />
    </Link>
  )
}
