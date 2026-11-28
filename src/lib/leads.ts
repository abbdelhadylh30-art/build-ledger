// Lead records for all three outreach tracks, bundled at build time.
// Source data lives in src/data/leads.json (EGY 24 gyms · GUL 20 · CAD 150).
// Per-lead user state (status/notes/timestamps) lives in the leads store,
// keyed by id — the JSON itself is immutable seed data.

import leadsJson from '@/data/leads.json'

export type Track = 'EGY' | 'GUL' | 'CAD'
export type LeadStatus = 'new' | 'sent' | 'replied' | 'closed' | 'dead'

export interface LeadAd {
  meta: string
  goog: string
}

export interface Lead {
  id: string
  track: Track
  name: string
  niche: string
  family: string
  loc: string
  city: string
  area: string
  channelType: 'whatsapp' | 'page' | 'tel' | 'instagram' | 'verify'
  channelUrl: string
  phone?: string
  source?: string
  handle?: string
  priority: 'S' | 'A' | 'B' | 'C'
  sendDay: string
  rating?: number
  reviews?: number
  price: string
  demo: string
  pitch: string
  fu2?: string
  fu5?: string
  weak?: string
  attack?: string
  signals?: string
  presence?: string
  ads?: LeadAd
  score?: number
  adSignal?: boolean
  competitor?: string
  cats?: string
  solo?: string
  wstatus?: string
}

export const LEADS = leadsJson as unknown as Lead[]

export const TRACK_META: Record<Track, { label: string; color: string }> = {
  EGY: { label: 'Egypt', color: '#8b5cf6' },
  GUL: { label: 'Gulf', color: '#06b6d4' },
  CAD: { label: 'Canada', color: '#f59e0b' },
}

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'sent', label: 'Sent' },
  { value: 'replied', label: 'Replied' },
  { value: 'closed', label: 'Closed' },
  { value: 'dead', label: 'Dead' },
]

export const STATUS_STYLES: Record<LeadStatus, string> = {
  new: 'bg-white/10 text-white/70',
  sent: 'bg-sky-500/15 text-sky-300',
  replied: 'bg-amber-500/15 text-amber-300',
  closed: 'bg-emerald-500/15 text-emerald-300',
  dead: 'bg-red-500/15 text-red-300',
}

// Send-day order used everywhere: "Day 12" → 12, unknown → 99 (sorts last).
export function dayNum(sendDay: string): number {
  const m = /(\d+)/.exec(sendDay)
  return m ? parseInt(m[1], 10) : 99
}

// Pitch / follow-up copy is Arabic for EGY + GUL, English for CAD.
export function isArabicLead(l: Lead): boolean {
  return l.track !== 'CAD'
}

// Clipboard with a textarea fallback (Tauri/older webviews, non-secure origins).
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through to the legacy path
    }
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

// Small text snippet for the reply-log / palette previews.
export function leadSubtitle(l: Lead): string {
  const bits = [l.niche, l.loc]
  if (l.handle) bits.push(`@${l.handle}`)
  return bits.filter(Boolean).join(' · ')
}
