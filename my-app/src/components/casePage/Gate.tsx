import { useState, type FormEvent, type ReactNode } from 'react'

/* An optional password gate for a case study (gate in its data, off by
   default). While locked, the page shows its title and facts, then a short
   note on what is withheld and a password field, in place of the body.

   How it works: there is no server, so the check runs in the browser. The
   data holds only a SHA-256 hash of "<slug>:<password>"; the typed password
   is hashed the same way and compared. A match unlocks the page for the
   rest of the browser session (sessionStorage).

   Its limits, plainly: this keeps the content off the screen, not out of
   reach. The body still ships in the site's JavaScript, where anyone who
   reads the bundle can find it, and a short password can be guessed
   offline against the hash. Use it for "please ask first", never for
   anything under NDA. To protect content properly, it has to be encrypted
   with the password at build time, or served by a backend. */

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const key = (slug: string) => `usaid:gate:${slug}`

type Props = { slug: string; gate: { enabled: boolean; message: string; hash: string } | undefined; children: ReactNode }

/* Not protection for confidential work: the content still ships in the
   bundle. Only a "please ask first" gate. */
export function Gate({ slug, gate, children }: Props) {
  const [open, setOpen] = useState(() => !gate?.enabled || (typeof window !== 'undefined' && sessionStorage.getItem(key(slug)) === gate.hash))
  const [wrong, setWrong] = useState(false)
  if (open || !gate) return children

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const password = new FormData(e.currentTarget).get('password')
    if (typeof password !== 'string' || !password) return
    if ((await sha256(`${slug}:${password}`)) === gate.hash) {
      sessionStorage.setItem(key(slug), gate.hash)
      setOpen(true)
    } else setWrong(true)
  }

  return (
    <section aria-labelledby="gate-title" className="max-w-[760px]">
      <h2 id="gate-title" className="font-serif text-[clamp(26px,2.6vw,32px)] leading-[1.15] text-ink">
        This case study is password protected
      </h2>
      <p className="mt-4 text-[17px] leading-7 text-ink-2">{gate.message}</p>
      <form onSubmit={submit} className="mt-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-2 text-[14px] font-medium text-ink">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? 'gate-error' : undefined}
            className="min-h-11 w-64 rounded-[12px] border border-hairline-strong bg-surface px-3 text-[16px] font-normal text-ink"
          />
        </label>
        <button type="submit" className="cs-button min-h-11 rounded-[12px] border border-ink bg-surface px-5 text-[14px] font-medium text-ink">
          Unlock
        </button>
      </form>
      <p id="gate-error" aria-live="polite" className="mt-3 min-h-5 text-[14px] text-ink-2">
        {wrong ? 'That password did not match.' : ''}
      </p>
    </section>
  )
}
