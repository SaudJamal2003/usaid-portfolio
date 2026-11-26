import avatarOne from '../../assets/figma/client-1.png'
import avatarTwo from '../../assets/figma/client-2.png'
import avatarThree from '../../assets/figma/client-3.png'
import avatarFour from '../../assets/figma/client-4.png'
import portrait from '../../assets/figma/hero-portrait.png'

/* SAMPLE DATA — every name, role, date and message below is placeholder copy.
   Swap the entries in VOICES (and ME) for the real ones; the section renders
   whatever is here, in this order, with the first voice open by default. */

export type ChatMessage = {
  from: 'me' | 'them'
  text: string
}

export type Voice = {
  id: string
  name: string
  /** shown in the pill next to the section title */
  role: string
  avatar: string
  /** date stamp at the top of the thread */
  date: string
  messages: ChatMessage[]
  link?: { label: string; href: string }
}

export const ME = {
  name: 'Usaid',
  avatar: portrait,
}

export const VOICES: Voice[] = [
  {
    id: 'ayaan',
    name: 'Ayaan',
    role: 'Mentor',
    avatar: avatarOne,
    date: 'Mon, 9 Mar',
    messages: [
      { from: 'me', text: 'Hey big bro' },
      { from: 'me', text: 'What’s it really like working with me?' },
      { from: 'them', text: 'Working with you has been one of the most rewarding experiences I’ve had as a developer.' },
      { from: 'them', text: 'What stood out immediately was your relentless eye for detail and your refusal to settle for “good enough.”' },
      { from: 'them', text: 'You don’t just build things, you craft them 🔥' },
      { from: 'them', text: 'Any team that gets to work with you is getting someone who will raise the bar on everything you touch.' },
      { from: 'me', text: 'Forwarding this to Mom 🥹' },
    ],
    link: { label: 'Full recommendation on LinkedIn', href: 'https://www.linkedin.com/' },
  },
  {
    id: 'hamza',
    name: 'Hamza',
    role: 'Teammate',
    avatar: avatarTwo,
    date: 'Thu, 22 Jan',
    messages: [
      { from: 'me', text: 'Quick one' },
      { from: 'me', text: 'How would you describe me to a new teammate?' },
      { from: 'them', text: 'The designer who actually reads the ticket, then asks the question nobody else thought of.' },
      { from: 'them', text: 'Your files are so tidy that handoff basically became a non-event for us.' },
      { from: 'them', text: 'Also you reply faster than our CI 😅' },
      { from: 'them', text: 'I’d ship with you again tomorrow, no hesitation.' },
      { from: 'me', text: 'Screenshotting this for my review 📸' },
    ],
    link: { label: 'Full recommendation on LinkedIn', href: 'https://www.linkedin.com/' },
  },
  {
    id: 'sara',
    name: 'Sara',
    role: 'Client',
    avatar: avatarThree,
    date: 'Fri, 14 Nov',
    messages: [
      { from: 'me', text: 'Be honest' },
      { from: 'me', text: 'Was the redesign worth it?' },
      { from: 'them', text: 'Honestly? It changed how our customers talk about the product.' },
      { from: 'them', text: 'You pushed back on half of my ideas, and you were right about most of them.' },
      { from: 'them', text: 'Sign-ups are up and support tickets are down 📈' },
      { from: 'them', text: 'You treated our product like it was your own, and it shows in every screen.' },
      { from: 'me', text: 'Framing this one 🖼️' },
    ],
    link: { label: 'Full recommendation on LinkedIn', href: 'https://www.linkedin.com/' },
  },
  {
    id: 'bilal',
    name: 'Bilal',
    role: 'Developer',
    avatar: avatarFour,
    date: 'Tue, 2 Sep',
    messages: [
      { from: 'me', text: 'Yo' },
      { from: 'me', text: 'What’s it like building my designs?' },
      { from: 'them', text: 'Easiest specs I’ve ever worked from. Every state is there, even the ones I forget exist.' },
      { from: 'them', text: 'You think in components, so nothing gets lost between Figma and the browser.' },
      { from: 'them', text: 'And you notice when I’m 2px off 👀' },
      { from: 'them', text: 'It makes the work better, and it makes me better at mine.' },
      { from: 'me', text: 'Only 2px? I’m slipping 😌' },
    ],
    link: { label: 'Full recommendation on LinkedIn', href: 'https://www.linkedin.com/' },
  },
]
