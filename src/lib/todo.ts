// Daily campaign plan: maps the real calendar date to each track's
// campaign day, then derives what must be done today.
// Start dates follow the sprint plan:
//   EGY gym sprint Day 1 = Sun Nov 29 · GUL Sunday (Nov 29) · CAD Monday (Nov 30).

import { LEADS, type Lead, type Track } from './leads'

export const CAMPAIGN_START: Record<Track, string> = {
  EGY: '2026-11-29',
  GUL: '2026-11-29',
  CAD: '2026-11-30',
}

export const TRACK_PLAN: Record<Track, { label: string; window: string; windowHint: string }> = {
  EGY: {
    label: 'Egypt · Gym sprint',
    window: '10:00–12:00 Cairo',
    windowHint: 'Owners check WhatsApp between classes — January Rescue is the hook. 12 S/A openers Day 3, 8 B openers Day 7.',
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
// prep lists run before launch day. EGY runs on the 10-day sprint missions.
const SEND_CHECKS: Record<Track, CheckItem[]> = {
  EGY: [
    { id: 'egy-sweep', label: 'Hunt new gyms: Maps / Ad Library / IG-bio sweeps — log into the sprint file' },
    { id: 'egy-inbox', label: 'Reply to every open thread — 5-minute rule' },
    { id: 'egy-log', label: 'Dead numbers / closed gyms → Dead; RED signals → note + move on' },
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
    { id: 'egyp-review', label: 'Review the 24 gym leads in Leads tab — S/A first: tap every contact link before Day 3' },
    { id: 'egyp-rules', label: 'Re-read the 5 MUSTs + RED signals — franchises (Gold’s, UFC Gym…) skip on sight' },
    { id: 'egyp-verify', label: '9 verify-first leads: pull real numbers/pages from Maps into row Notes' },
    { id: 'egyp-demo', label: 'Fitness House proof (abdelhadygabriel.me) + demos hub load on your phone' },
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

// The 10-day gym sprint, day by day (Sprint Plan sheet). EGY shows the
// current day's mission; leads due that day appear in the due list below.
const EGY_DAY_MISSIONS: Record<number, CheckItem[]> = {
  1: [
    { id: 'egy1-wa', label: 'WhatsApp status + 30 personal messages announcing the January Rescue offer for gyms' },
    { id: 'egy1-post', label: 'Post FB/LinkedIn with the Fitness House proof link (abdelhadygabriel.me)' },
    { id: 'egy1-contacts', label: 'Message 5 gym-owner-adjacent contacts' },
    { id: 'egy1-prep', label: 'Prep the audit template + screen-recording setup' },
    { id: 'egy1-target', label: 'Target: 5 replies · 2 calls booked' },
  ],
  2: [
    { id: 'egy2-maps', label: 'Maps sweep: gym / fitness / كروس فيت / يوغا / ملاكمة — Maadi, Nasr City, Heliopolis, New Cairo' },
    { id: 'egy2-filter', label: 'Qualified = no Website button on Maps / FB-only / IG bio without a link' },
    { id: 'egy2-log', label: 'Log ~100 gyms, ~40 qualified into the sprint file' },
  ],
  3: [
    { id: 'egy3-wave', label: 'Send the 12 S+A openers below — personalize ONE line each (the sprint rule)' },
    { id: 'egy3-ig', label: 'DM 10 IG studios without site links — script #3, keep it short' },
    { id: 'egy3-ads', label: 'Before sending: confirm ad budget in the row’s Ad Library link' },
    { id: 'egy3-groups', label: 'Join 10 FB fitness/business groups' },
    { id: 'egy3-target', label: 'Target: 50 sent · 8+ replies' },
  ],
  4: [
    { id: 'egy4-audits', label: 'Record 5 free 3-min video audits for repliers (3 gaps + fix preview)' },
    { id: 'egy4-bump', label: 'Bump #1 (fu2 in row) to Day-3 non-responders' },
    { id: 'egy4-calls', label: 'Push bookings for tomorrow’s calls' },
  ],
  5: [
    { id: 'egy5-mostaql', label: '5 Mostaql proposals (gym site / booking keywords)' },
    { id: 'egy5-khamsat', label: '3 Khamsat gigs live: gym landing 72h / WP speed fix / GBP setup' },
    { id: 'egy5-profile', label: 'Tune portfolio headline to gyms' },
  ],
  6: [
    { id: 'egy6-inbox', label: 'Inbox zero — reply to everything' },
    { id: 'egy6-fu', label: '20 follow-ups; schedule Sat–Mon calls' },
    { id: 'egy6-rest', label: 'Rest 50% of the day — no burnout' },
  ],
  7: [
    { id: 'egy7-wave', label: 'Send the 8 B openers below + hunt-list top-ups' },
    { id: 'egy7-partners', label: 'DM 10 partners (photographers, supplement shops, nutrition coaches, print shops): 10% referral' },
    { id: 'egy7-value', label: 'Post value content in 3 FB groups (script #11)' },
  ],
  8: [
    { id: 'egy8-bump', label: 'Bump #2 (fu5 in row): January-schedules angle to all non-responders' },
    { id: 'egy8-audits', label: 'Send 3 more audits' },
    { id: 'egy8-proposals', label: 'Written proposals with 48h validity to warm leads' },
  ],
  9: [
    { id: 'egy9-calls', label: 'Run all booked calls' },
    { id: 'egy9-ladder', label: 'Pitch ladder: EGP 4,900 / 17,450 / 32,450' },
    { id: 'egy9-deposit', label: 'Collect 50% deposits — Vodafone Cash / InstaPay' },
    { id: 'egy9-deadline', label: '‘First 3 gyms’ pricing deadline tonight' },
  ],
  10: [
    { id: 'egy10-metrics', label: 'Fill pipeline metrics vs funnel targets' },
    { id: 'egy10-referral', label: 'Ask every client for 1 referral' },
    { id: 'egy10-retainer', label: 'Offer EGP 600–1,200/mo retainer to all closed clients' },
    { id: 'egy10-plan', label: 'Plan week 3–4: new districts + Alexandria (C leads unlock Day 12)' },
  ],
}

export function checklistFor(track: Track, d: Date): { active: boolean; day: number | null; items: CheckItem[] } {
  const day = campaignDay(track, d)
  if (day === null) return { active: false, day: null, items: PREP_CHECKS[track] }
  if (track === 'EGY') {
    const items = [...(EGY_DAY_MISSIONS[day] ?? SEND_CHECKS.EGY)]
    if (day === 4) {
      items.unshift({ id: 'egy-fu2-4', label: 'Day-3 openers with no reply → bump #1 (fu2 text in row)' })
    }
    if (day === 8) {
      items.unshift({ id: 'egy-fu5-8', label: 'All non-responders → bump #2 (fu5 text in row): January-schedules angle' })
    }
    return { active: true, day, items }
  }
  const items = [...SEND_CHECKS[track]]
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
