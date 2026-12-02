/* Karachi time and what Usaid is probably doing, for the dock.
   TODO(usaid): the hours are a first guess; adjust to your real day. */

const FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Karachi',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h12',
})

const HOUR = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', hourCycle: 'h23' })

export function karachiTime(now = new Date()) {
  return FORMAT.format(now).replace(' AM', ' am').replace(' PM', ' pm')
}

export function karachiStatus(now = new Date()) {
  const hour = Number(HOUR.format(now)) % 24
  if (hour >= 23 || hour < 8) return 'asleep, reply by morning'
  if (hour === 17) return 'chai break'
  return 'probably designing'
}
