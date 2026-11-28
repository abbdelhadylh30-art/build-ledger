// Per-lead review links ("open their work") and ranked contact channels
// ("best way to reach them"). Both are derived from the seed fields —
// nothing new to maintain in the data: when a lead carries a phone,
// a Facebook page or an IG handle, the right links build themselves.

import type { Lead } from './leads'

export interface WorkLink {
  label: string
  href: string
  hint?: string
}

// IG handle: stored for GUL, embedded in the name for some EGY leads
// ("Vibes Photography (@ydvibes)").
export function igHandle(l: Lead): string | null {
  if (l.handle) return l.handle
  const m = /\(@([^)\s]+)\)?/.exec(l.name)
  return m ? m[1] : null
}

// Where this business's actual work can be seen, most representative first.
export function workLinks(l: Lead): WorkLink[] {
  const q = encodeURIComponent(`${l.name} ${l.city}`)
  const out: WorkLink[] = []

  if (l.channelType === 'page') {
    out.push({ label: 'Facebook page', href: l.channelUrl, hint: 'Their work is the page: photos, posts, how they talk to customers.' })
  }

  const handle = igHandle(l)
  if (handle) {
    out.push({
      label: `Instagram @${handle}`,
      href: `https://instagram.com/${handle}`,
      hint: 'Portfolio lives in the grid — open it, mention one recent post in your opener.',
    })
  }

  if (l.track === 'CAD') {
    out.push({
      label: 'Maps listing',
      href: `https://www.google.com/maps/search/${q}`,
      hint: `Their storefront: reviews, photos, response time${l.rating != null ? ` — ${l.rating}★ from ${l.reviews} reviews` : ''}.`,
    })
  } else {
    out.push({ label: 'Maps', href: `https://www.google.com/maps/search/${q}` })
  }

  out.push({ label: 'Google', href: `https://www.google.com/search?q=${q}` })
  return out
}

export type ChannelKind = 'whatsapp' | 'messenger' | 'instagram' | 'call' | 'sms'

export interface ContactChannel {
  kind: ChannelKind
  label: string
  href: string
  // Expanded action variant (e.g. wa.me with the opener pre-typed).
  actionHref?: string
  why: string
  primary: boolean
}

function waDigits(phone?: string, channelUrl?: string): string {
  if (channelUrl?.includes('wa.me')) return channelUrl.replace(/.*wa\.me\//, '').split('?')[0]
  return (phone ?? '').replace(/[^0-9]/g, '')
}

// Ranked channels for THIS lead: what exists on the row first,
// market norms second. Primary = the one to start with.
export function contactPlan(l: Lead): ContactChannel[] {
  const out: ContactChannel[] = []
  const push = (c: ContactChannel) => {
    if (c.href && !out.some((x) => x.kind === c.kind)) out.push(c)
  }

  const wa = waDigits(l.phone, l.channelUrl)
  const handle = igHandle(l)

  if (l.channelType === 'whatsapp' && wa) {
    push({
      kind: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/${wa}`,
      actionHref: `https://wa.me/${wa}?text=${encodeURIComponent(l.pitch)}`,
      why:
        l.track === 'GUL'
          ? 'Gulf business runs on WhatsApp — fastest replies, and the opener lands pre-typed.'
          : 'Egyptian vendors live on WhatsApp — fastest replies, voice notes welcome once they answer.',
      primary: true,
    })
  }

  if (l.channelType === 'tel') {
    if (l.track === 'CAD') {
      push({
        kind: 'call',
        label: 'Call',
        href: l.channelUrl,
        why: 'Trades answer their phone — call 8–10am or 4–6pm their time, before they’re on a job.',
        primary: true,
      })
      push({
        kind: 'sms',
        label: 'SMS',
        href: `sms:${(l.phone ?? '').replace(/[^0-9+]/g, '')}`,
        why: 'Canada runs on SMS more than WhatsApp — text after one unanswered call.',
        primary: false,
      })
    } else {
      push({
        kind: 'call',
        label: 'Call',
        href: l.channelUrl,
        why: 'Direct call works after a first WhatsApp touch — never as the ice-breaker.',
        primary: true,
      })
    }
  }

  if (l.channelType === 'page') {
    const mMe = l.channelUrl.replace(/^https?:\/\/(www\.)?facebook\.com/, 'https://m.me')
    push({
      kind: 'messenger',
      label: 'Messenger DM',
      href: mMe,
      why: 'No phone on file — DM the page, then check Message Requests; that’s where replies hide.',
      primary: true,
    })
  }

  // Secondary: WhatsApp exists but wasn't the primary channel.
  if (wa && l.channelType !== 'whatsapp' && l.track !== 'CAD') {
    push({
      kind: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/${wa}`,
      actionHref: `https://wa.me/${wa}?text=${encodeURIComponent(l.pitch)}`,
      why: 'Phone on file — same opener, straight to their pocket, one tap.',
      primary: false,
    })
  }

  // Secondary: IG DM for anyone running the business from Instagram.
  if (handle && l.track !== 'CAD') {
    push({
      kind: 'instagram',
      label: 'Instagram DM',
      href: `https://ig.me/m/${handle}`,
      why: 'They run the business from IG — a DM after liking 1–2 posts gets seen.',
      primary: false,
    })
  }

  // WhatsApp for Canadian leads stays off: SMS adoption beats WhatsApp there.

  return out
    .sort((a, b) => Number(b.primary) - Number(a.primary))
    .slice(0, 3)
}
