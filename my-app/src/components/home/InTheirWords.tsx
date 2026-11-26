import { useEffect, useRef, useState } from 'react'
import { ME, VOICES, type ChatMessage, type Voice } from './inTheirWords.data'

/* Playback pacing, in ms. A reply "types" for a time that grows with its
   length, so long messages don't land as fast as one-liners. */
const START_DELAY = 350
const GROUP_PAUSE = { me: 900, them: 500 }
const NEXT_PAUSE = { me: 450, them: 260 }
const typingTime = (text: string) => Math.min(1500, 650 + text.length * 9)

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Reveals a thread one message at a time, with a typing beat before replies. */
function usePlayback(messages: ChatMessage[], playing: boolean) {
  const [shown, setShown] = useState(0)
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    if (!playing) return
    const timers: number[] = []
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))

    if (prefersReducedMotion()) {
      at(0, () => setShown(messages.length))
    } else {
      let t = START_DELAY
      messages.forEach((message, i) => {
        const startsGroup = i === 0 || messages[i - 1].from !== message.from
        if (i > 0) t += (startsGroup ? GROUP_PAUSE : NEXT_PAUSE)[message.from]
        if (message.from === 'them') {
          at(t, () => setTyping(true))
          t += typingTime(message.text)
        }
        at(t, () => {
          setTyping(false)
          setShown(i + 1)
        })
      })
    }

    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [messages, playing])

  return { shown, typing }
}

function Avatar({ src, me, className = '' }: { src: string; me?: boolean; className?: string }) {
  return (
    <span className={`block size-7 shrink-0 overflow-hidden rounded-full bg-chip ${className}`}>
      <img
        src={src}
        alt=""
        draggable={false}
        // the portrait is a wide studio shot, so zoom in on the face
        className={`size-full object-cover ${me ? 'origin-[46%_34%] scale-[1.9]' : ''}`}
      />
    </span>
  )
}

function TypingBubble() {
  return (
    <span className="animate-chat-bubble chat-tail-in relative isolate flex h-[38px] origin-bottom-left items-center gap-1 rounded-[20px] bg-chat-in px-[15px]">
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="animate-chat-typing-dot size-[7px] rounded-full bg-[#8e8e93]"
          style={{ animationDelay: `${dot * 0.15}s` }}
        />
      ))}
    </span>
  )
}

/* Every bubble is in the layout from the start (hidden until its turn), so the
   card never changes height while a thread plays. */
function Thread({ voice, playing }: { voice: Voice; playing: boolean }) {
  const { messages } = voice
  const { shown, typing } = usePlayback(messages, playing)
  const done = shown === messages.length
  const last = messages[messages.length - 1]

  return (
    <div className="flex flex-col">
      <p className="text-center text-[12px] font-semibold leading-4 text-[#a8a8a8]">{voice.date}</p>

      <ol className="mt-[22px] flex flex-col">
        {messages.map((message, i) => {
          const mine = message.from === 'me'
          const startsGroup = i === 0 || messages[i - 1].from !== message.from
          const endsGroup = i === messages.length - 1 || messages[i + 1].from !== message.from
          const visible = i < shown
          const typingHere = typing && i === shown
          // the tail and avatar ride on the newest bubble of a group
          const newest = visible && (endsGroup || i + 1 >= shown)
          const showAvatar = newest && !(typing && !endsGroup && i + 1 === shown)

          return (
            <li
              key={i}
              className={`relative flex items-end gap-[9px] ${mine ? 'justify-end' : ''} ${
                i === 0 ? '' : startsGroup ? 'mt-[22px]' : 'mt-1'
              }`}
            >
              {!mine && <Avatar src={voice.avatar} className={showAvatar ? '' : 'invisible'} />}
              <p
                className={`relative isolate max-w-[min(406px,calc(100%-54px))] rounded-[20px] px-[15px] py-2 text-[15px] leading-[22px] sm:text-[16px] ${
                  mine
                    ? 'origin-bottom-right bg-chat-out font-medium text-white'
                    : 'origin-bottom-left bg-chat-in text-ink'
                } ${visible ? 'animate-chat-bubble' : 'invisible'} ${
                  newest ? (mine ? 'chat-tail-out' : 'chat-tail-in') : ''
                }`}
              >
                {message.text}
              </p>
              {mine && <Avatar src={ME.avatar} me className={showAvatar ? '' : 'invisible'} />}

              {typingHere && (
                <span className="absolute left-0 top-0 flex items-end gap-[9px]" aria-hidden>
                  <Avatar src={voice.avatar} />
                  <TypingBubble />
                </span>
              )}
            </li>
          )
        })}
      </ol>

      {last.from === 'me' && (
        <p
          className={`mr-[37px] mt-1 text-right text-[11px] font-medium leading-4 text-[#a8a8a8] transition-opacity duration-300 ${
            done ? 'opacity-100 delay-300' : 'opacity-0'
          }`}
        >
          Delivered
        </p>
      )}

      {voice.link && (
        <a
          href={voice.link.href}
          target="_blank"
          rel="noreferrer"
          tabIndex={done ? undefined : -1}
          className={`group ml-[37px] mt-[26px] inline-flex items-center gap-1 self-start rounded-full bg-[#dcf6dc] px-[10px] py-1 text-[11px] font-bold leading-4 text-[#3fae4d] transition-[opacity,translate,background-color] duration-300 hover:bg-[#cdf0cd] ${
            done ? 'opacity-100 delay-500 hover:delay-0' : 'pointer-events-none translate-y-1 opacity-0'
          }`}
        >
          {voice.link.label}
          <svg
            viewBox="0 0 8 8"
            fill="none"
            className="size-[7px] transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px"
          >
            <path d="M1.5 6.5 6.5 1.5M2.5 1.5h4v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </div>
  )
}

export function InTheirWords() {
  const cardRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState(VOICES[0].id)
  const [inView, setInView] = useState(false)

  const active = VOICES.find((voice) => voice.id === activeId)!

  // The first thread waits until the card is actually on screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setInView(true)
        observer.disconnect()
      },
      { threshold: 0.35 },
    )
    observer.observe(cardRef.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <section className="mt-[200px] px-6">
      <div className="mx-auto w-full max-w-[640px]">
        <div className="flex items-center justify-between px-[6px]">
          <h2 className="text-[15px] font-bold leading-6 text-black">In their words</h2>
          <span
            key={active.id}
            className="animate-chat-bubble rounded-full bg-[#fdf0d3] px-[10px] py-[3px] text-[12px] font-bold leading-[18px] text-[#e2a01e]"
          >
            {active.role}
          </span>
        </div>

        <div
          ref={cardRef}
          className="mt-[18px] rounded-[32px] border border-hairline bg-white px-4 pb-5 pt-7 sm:px-6 sm:pb-6 sm:pt-[30px]"
        >
          {/* All threads share one grid cell so the card is as tall as the
              longest one and doesn't jump when switching people. */}
          <div className="grid">
            {VOICES.map((voice) => {
              const isActive = voice.id === activeId
              return (
                <div
                  key={`${voice.id}-${isActive}`}
                  className={`col-start-1 row-start-1 ${isActive ? '' : 'invisible'}`}
                  aria-hidden={!isActive}
                >
                  <Thread voice={voice} playing={isActive && inView} />
                </div>
              )
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-hairline pt-6">
            <span className="mr-1 text-[13px] font-medium leading-5 text-[#a8a8a8]">Ask</span>
            {VOICES.filter((voice) => voice.id !== activeId).map((voice) => (
              <button
                key={voice.id}
                type="button"
                onClick={() => setActiveId(voice.id)}
                className="flex cursor-pointer items-center gap-[7px] rounded-full bg-[#f5f5f5] py-[3px] pl-[3px] pr-3 text-[14px] font-semibold leading-5 text-ink transition-[background-color,scale] duration-200 hover:bg-[#ebebeb] active:scale-[0.96]"
              >
                <Avatar src={voice.avatar} className="size-[26px]" />
                {voice.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
