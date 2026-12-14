"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import path from "node:path";

export default function Footer({ className = "" }: { className?: string }) {
  let pathname = usePathname();

  return (
    <footer
      className={`relative isolate flex min-h-24 flex-col justify-center gap-3 overflow-hidden ${pathname === "/" ? "rounded-2xl" : ""}  bg-blue-900 px-6 py-5 text-sm text-white sm:flex-row sm:items-center sm:justify-between sm:px-8 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-20 -z-10 size-56 rounded-full border-[28px] border-white/5"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 right-1/4 -z-10 size-52 rounded-full bg-white/5"
      />
      <Link
        aria-label="EduCourse, kembali ke beranda"
        className="inline-flex w-fit items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        href="/"
      >
        <Image
          alt="EduCourse"
          className="h-10 w-36 object-contain"
          height={180}
          src="/logo-educourse.png"
          width={600}
        />
      </Link>
      <p className="text-white/80">
        Platform pembelajaran untuk guru dan siswa.
      </p>
    </footer>
  );
}
