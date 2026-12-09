import { useState } from 'react'

/* A person's photo, round: public/avatars/<id>.webp, 96 x 96 (2x of the
   largest size it is shown at). Decorative: whoever it is, is named next
   to it. If there is no photo (photo={false}, so nothing is requested) or
   the file is missing, a neutral circle with their initials. */

type AvatarProps = { id: string; name: string; size: number; photo?: boolean; className?: string }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

export function Avatar({ id, name, size, photo = true, className = '' }: AvatarProps) {
  const [missing, setMissing] = useState(false)
  const box = `block shrink-0 rounded-full ${className}`
  if (missing || !photo)
    return (
      <span
        aria-hidden="true"
        className={`${box} grid place-items-center bg-raised-strong font-medium leading-none text-ink-2`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      >
        {initials(name)}
      </span>
    )
  return (
    <img
      src={`/avatars/${id}.webp`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setMissing(true)}
      // A pre-rendered page can fail to load it before React is listening.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setMissing(true)
      }}
      className={`${box} object-cover`}
      style={{ width: size, height: size, borderRadius: 9999 }}
    />
  )
}
