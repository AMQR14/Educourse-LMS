'use client'

import { useEffect, useState } from 'react'
import { UserRound } from 'lucide-react'
import { apiDownload } from '@/lib/api'

type ProfileAvatarProps = {
  userId?: number | null
  name?: string | null
  profilePicture?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

const avatarUrlCache = new Map<string, string>()

const sizeClasses: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  xs: 'size-5 text-[10px]',
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-24 text-2xl',
}

export default function ProfileAvatar({
  userId,
  name,
  profilePicture,
  size = 'sm',
}: ProfileAvatarProps) {
  const endpoint = profilePicture
    ? userId
      ? `/users/${userId}/profile-picture?v=${encodeURIComponent(profilePicture)}`
      : `/profile/picture?v=${encodeURIComponent(profilePicture)}`
    : null

  const [imageUrl, setImageUrl] = useState<string | null>(() =>
    endpoint ? avatarUrlCache.get(endpoint) ?? null : null,
  )

  useEffect(() => {
    if (!endpoint) {
      setImageUrl(null)
      return
    }

    const cached = avatarUrlCache.get(endpoint)
    if (cached) {
      setImageUrl(cached)
      return
    }

    let active = true
    void apiDownload(endpoint, 'profile-picture')
      .then((result) => {
        if (!active) return
        const objectUrl = URL.createObjectURL(result.blob)
        avatarUrlCache.set(endpoint, objectUrl)
        setImageUrl(objectUrl)
      })
      .catch(() => {
        if (active) setImageUrl(null)
      })

    return () => {
      active = false
    }
  }, [endpoint])

  const initials = (name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  const sizeClass = sizeClasses[size]

  if (imageUrl) {
    return (
      <img
        alt={name ? `Foto profil ${name}` : 'Foto profil'}
        className={`${sizeClass} shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover`}
        src={imageUrl}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full border border-teal-200 bg-teal-50 font-bold text-teal-800`}
    >
      {initials || <UserRound className={size === 'lg' ? 'size-10' : size === 'xs' ? 'size-3' : 'size-4'} />}
    </span>
  )
}
