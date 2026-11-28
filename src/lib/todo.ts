// Daily campaign plan: maps the real calendar date to each track's
// campaign day, then derives what must be done today.
// Start dates are the agreed staggered launch:
//   EGY sends Saturday (Nov 28) · GUL Sunday (Nov 29) · CAD Monday (Nov 30).

import { LEADS, type Lead, type Track } from './leads'

export const CAMPAIGN_START: Record<Track, string> = {
  EGY: '2026-11-28',
  GUL: '2026-11-29',
  CAD: '2026-11-30',
}

export const TRACK_PLAN: Record<Track, { label: string; window: string; windowHint: string }> = {
  EGY: {
    label: 'Egypt',
    window: '10:00–12:00 Cairo',
    windowHint: 'Vendors work Saturday — events tonight, phone in hand.',
  },
  GUL: {
    label: 'Gulf',
    window: '10:00–12:00 Gulf time',
    windowHint: 'Sun–Thu workweek; Sunday is their Monday — best B2B day.',
  },
  CAD: {
    label: 'Canada',
    window: '08:00–10:00 Toronto',
    windowHint: 'First workday morning; trades answer before they head out. 15:00–17:00 Cairo.',
  },
}

// "Day 1-2" → [1, 2]; "Day 7" → [7, 7]
export function parseDayRange(w: string): [number, number] {
  const m = /^Day\s*(\d+)(?:-(\d+))?$/.exec(w)
  if (!m) return [99, 99]
  return [parseInt(m[1], 10), m[2] ? parseInt(m[2], 10) : parseInt(m[1], 10)]
}

export function dateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Whole-day difference between two yyyy-mm-dd strings (UTC-safe).
function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000)
}

// 1-based campaign day for the track on date d, or null before launch.
export function campaignDay(track: Track, d: Date): number | null {
  const diff = dayDiff(dateKey(d), CAMPAIGN_START[track])
  return diff >= 0 ? diff + 1 : null
}

export function daysUntilStart(track: Track, d: Date): number {
  return -dayDiff(dateKey(d), CAMPAIGN_START[track])
}

export function dueLeads(track: Track, d: Date): Lead[] {
  const day = campaignDay(track, d)
  if (day === null) return []
  return LEADS.filter((l) => {
    if (l.track !== track) return false
    const [lo, hi] = parseDayRange(l.sendDay)
    return day >= lo && day <= hi
  })
}

export interface CheckItem {
  id: string
  label: string
}

// Standing checklists. Send lists run whenever the track is active;
// prep lists run before launch day.
const SEND_CHECKS: Record<Track, CheckItem[]> = {
  EGY: [
    { id: 'egy-review', label: '30-sec review per lead: eye icon opens their work — name one real detail (dead page → mark ✗, fall back to Google)' },
    { id: 'egy-opens', label: 'Send openers one by one — copy from row, paste in WhatsApp/page DM' },
    { id: 'egy-demo', label: 'Demo link goes with every message (demos.abdelhadygabriel.me)' },
    { id: 'egy-marksent', label: 'Mark each lead Sent the moment it goes out' },
    { id: 'egy-replies', label: 'Replies → Replied + note the ask (price = price-reply script in row)' },
    { id: 'egy-log', label: 'Dead numbers / dead page + no other channel → Dead, so the pool stays honest' },
  ],
  GUL: [
    { id: 'gul-flavor', label: 'Soften openers to the country flavor (Saudi / Emarati / Kuwaiti)' },
    { id: 'gul-wa', label: 'Send via the row’s WhatsApp button — one lead, one message' },
    { id: 'gul-marksent', label: 'Mark Sent as you go' },
    { id: 'gul-replies', label: 'Fast DMs here — check replies after 2h and mark Replied' },
  ],
  CAD: [
    { id: 'cad-call', label: 'Phone/WhatsApp openers go out 08:00–10:00 Toronto — not later' },
    { id: 'cad-personalize', label: 'Tweak 2–3 openers by hand (city + comp name already inserted)' },
    { id: 'cad-marksent', label: 'Mark Sent / Dead per outcome' },
    { id: 'cad-notes', label: '“Already have a site” → Dead; “call me Monday” → note + Sent' },
  ],
}

const PREP_CHECKS: Record<Track, CheckItem[]> = {
  EGY: [
    { id: 'egyp-leadlist', label: 'Review today’s lead list in Leads tab (names, cities, priorities)' },
    { id: 'egyp-demo', label: 'Demo hub loads on your phone before the window opens' },
  ],
  GUL: [
    { id: 'gulp-review', label: 'Open each IG portfolio (eye icon on the row) — pick one recent post per lead to mention' },
    { id: 'gulp-wa', label: 'Tap all 20 WhatsApp buttons — numbers must open a chat, nothing dead (dead → mark ✗ + lead Dead)' },
    { id: 'gulp-ads', label: 'Re-run the ads check: 0 leads show active ads yet — confirm before sending' },
    { id: 'gulp-demo', label: 'Gulf demo page loads + prices look right on mobile' },
    { id: 'gulp-flavor', label: 'Skim openers once — country flavor (Saudi / Emarati / Kuwaiti)' },
  ],
  CAD: [
    { id: 'cadp-comp', label: 'Review Day-1 leads: competitor, weak points, attack line per row' },
    { id: 'cadp-review', label: 'Open each Maps listing (eye icon): rating, photos, worst review — feeds the attack line' },
    { id: 'cadp-tel', label: 'Test the tel: buttons — numbers must dial' },
    { id: 'cadp-openers', label: 'Personalize 2–3 openers by hand before Monday morning' },
  ],
}

export function checklistFor(track: Track, d: Date): { active: boolean; day: number | null; items: CheckItem[] } {
  const day = campaignDay(track, d)
  if (day === null) return { active: false, day: null, items: PREP_CHECKS[track] }
  const items = [...SEND_CHECKS[track]]
  if (track === 'EGY' && day >= 2) {
    items.unshift({ id: `egy-fu2-${day}`, label: 'Day-1 sends with no reply → FU2 follow-up text (copy from row)' })
  }
  if (track === 'GUL' && day >= 2) {
    items.unshift({ id: `gul-fu2-${day}`, label: 'Day-1 sends with no reply → FU2 follow-up text (copy from row)' })
  }
  if (track === 'CAD' && day >= 2) {
    items.unshift({ id: `cad-fu2-${day}`, label: 'Day-1 sends with no reply → polite bump from the row' })
  }
  return { active: true, day, items }
}

export interface RunwayDay {
  key: string
  weekday: string
  dateLabel: string
  perTrack: Record<Track, { day: number | null; due: number }>
}

export function runway(d: Date, days = 3): RunwayDay[] {
  const out: RunwayDay[] = []
  const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
  const fmtFull = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
  for (let i = 0; i < days; i++) {
    const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)
    const perTrack = {} as RunwayDay['perTrack']
    for (const t of ['EGY', 'GUL', 'CAD'] as Track[]) {
      perTrack[t] = { day: campaignDay(t, dd), due: dueLeads(t, dd).length }
    }
    out.push({
      key: dateKey(dd),
      weekday: i === 0 ? 'Today' : fmt.format(dd),
      dateLabel: fmtFull.format(dd),
      perTrack,
    })
  }
  return out
}
