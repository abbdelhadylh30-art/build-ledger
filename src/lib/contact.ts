// Per-lead review links ("open their work") and ranked contact channels
// ("best way to reach them"). Both are derived from the seed fields —
// nothing new to maintain in the data: when a lead carries a phone,
// a Facebook page or an IG handle, the right links build themselves.

import type { Lead } from './leads'

export interface WorkLink {
  kind: 'page' | 'instagram' | 'maps' | 'google' | 'source'
  label: string
  href: string
  hint?: string
  dead?: boolean
}

// Which link kinds the user has marked dead for this lead, if any.
export type DeadFn = (kind: string) => boolean

// IG handle: stored for GUL, embedded in the name for some EGY leads
// ("Vibes Photography (@ydvibes)"), or the IG profile IS the channel URL.
export function igHandle(l: Lead): string | null {
  if (l.handle) return l.handle
  if (l.channelType === 'instagram' && l.channelUrl.includes('instagram.com')) {
    return l.channelUrl.replace(/\/$/, '').split('instagram.com/')[1] || null
  }
  const m = /\(@([^)\s]+)\)?/.exec(l.name)
  return m ? m[1] : null
}

// Directory/listing hosts captured as research sources, not owned web work.
const SOURCE_HOSTS = ['buy.com.eg', 'cairogyms.com', 'crossfit.com', 'yellowpages.com.eg']

// FB page links captured from search are often deep permalinks (/videos/…,
// /posts/…) that rot fast — the page root survives when the permalink dies.
// Returns the stable page URL plus the m.me DM link when the slug is clean.
export function fbPageLinks(url: string): { page: string; mMe: string | null } {
  const m = /^https?:\/\/(www\.)?facebook\.com\/([^\/\?]+)/.exec(url)
  const seg = m?.[2]
  if (seg && seg !== 'profile.php' && !['groups', 'events', 'marketplace', 'watch'].includes(seg)) {
    return { page: `https://www.facebook.com/${seg}`, mMe: `https://m.me/${seg}` }
  }
  return { page: url, mMe: null }
}

// Where this business's actual work can be seen. Links marked dead sink to
// the end (strikethrough in the UI) so the eye icon always opens something live.
export function workLinks(l: Lead, isDead?: DeadFn): WorkLink[] {
  const q = encodeURIComponent(`${l.name} ${l.city}`)
  const dead = (kind: WorkLink['kind']) => !!isDead?.(kind)
  const out: WorkLink[] = []

  if (l.channelType === 'page') {
    const fb = fbPageLinks(l.channelUrl)
    out.push({
      kind: 'page',
      label: 'Facebook page',
      href: fb.page,
      hint: 'Their work is the page: photos, posts, how they talk to customers.',
      dead: dead('page'),
    })
  }

  const handle = igHandle(l)
  if (handle) {
    out.push({
      kind: 'instagram',
      label: `Instagram @${handle}`,
      href: l.channelType === 'instagram' ? l.channelUrl : `https://instagram.com/${handle}`,
      hint: 'Portfolio lives in the grid — open it, mention one recent post in your opener.',
      dead: dead('instagram'),
    })
  }

  // Verify-first leads (gym sprint B/C batch): no contact captured yet —
  // Maps IS the task, plus the listing they were researched from.
  if (l.channelType === 'verify') {
    out.push({
      kind: 'maps',
      label: 'Find on Maps',
      href: `https://www.google.com/maps/search/${q}`,
      hint: 'No contact captured yet — pull their real page/number here, log it in Notes, then reach out.',
      dead: dead('maps'),
    })
    if (l.channelUrl) {
      let host = ''
      try {
        host = new URL(l.channelUrl).hostname.replace(/^www\./, '')
      } catch {
        /* keep empty */
      }
      out.push({
        kind: 'source',
        label: SOURCE_HOSTS.includes(host) ? 'Source listing' : 'Their website',
        href: l.channelUrl,
        hint: 'Where this lead was researched — verify website status before pitching.',
        dead: dead('source'),
      })
    }
  }

  if (l.track === 'CAD') {
    out.push({
      kind: 'maps',
      label: 'Maps listing',
      href: `https://www.google.com/maps/search/${q}`,
      hint: `Their storefront: reviews, photos, response time${l.rating != null ? ` — ${l.rating}★ from ${l.reviews} reviews` : ''}.`,
      dead: dead('maps'),
    })
  } else if (l.channelType !== 'verify') {
    out.push({ kind: 'maps', label: 'Maps', href: `https://www.google.com/maps/search/${q}`, dead: dead('maps') })
  }

  out.push({ kind: 'google', label: 'Google', href: `https://www.google.com/search?q=${q}`, dead: dead('google') })

  return out.sort((a, b) => Number(!!a.dead) - Number(!!b.dead))
}

export type ChannelKind = 'whatsapp' | 'messenger' | 'instagram' | 'call' | 'sms' | 'maps'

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
// market norms second. Primary = the one to start with. Channels whose
// link the user marked dead are dropped entirely (a dead FB page kills
// Messenger, a dead IG profile kills the IG DM).
export function contactPlan(l: Lead, isDead?: DeadFn): ContactChannel[] {
  const out: ContactChannel[] = []
  const push = (c: ContactChannel) => {
    if (c.href && !out.some((x) => x.kind === c.kind)) out.push(c)
  }

  const wa = waDigits(l.phone, l.channelUrl)
  const handle = igHandle(l)
  const q = encodeURIComponent(`${l.name} ${l.city}`)

  if (l.channelType === 'whatsapp' && wa) {
    push({
      kind: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/${wa}`,
      actionHref: `https://wa.me/${wa}?text=${encodeURIComponent(l.pitch)}`,
      why:
        l.track === 'GUL'
          ? 'Gulf business runs on WhatsApp — fastest replies, and the opener lands pre-typed.'
          : 'Gym owners live on WhatsApp — fastest replies, and the opener lands pre-typed.',
      primary: true,
    })
  }

  // IG-only studios (no phone captured): the short DM script is the opener.
  if (l.channelType === 'instagram' && handle) {
    push({
      kind: 'instagram',
      label: 'Instagram DM',
      href: `https://ig.me/m/${handle}`,
      why: 'DM-only studio — keep it short: one specific detail + one question (script #3).',
      primary: true,
    })
  }

  // Verify-first batch: finding their real contact IS today's action.
  if (l.channelType === 'verify') {
    push({
      kind: 'maps',
      label: 'Find on Maps',
      href: `https://www.google.com/maps/search/${q}`,
      why: 'No number captured yet — pull their real page/number from Maps, log it in Notes, then reach out.',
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
    const fb = fbPageLinks(l.channelUrl)
    push({
      kind: 'messenger',
      label: 'Messenger DM',
      href: fb.mMe ?? fb.page,
      why: fb.mMe
        ? 'No phone on file — DM the page, then check Message Requests; that’s where replies hide.'
        : 'DM from the page itself (no clean DM slug captured) — check Message Requests for the reply.',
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

  const plan = out.filter((c) => {
    if (c.kind === 'messenger') return !isDead?.('page')
    if (c.kind === 'instagram') return !isDead?.('instagram')
    if (c.kind === 'whatsapp') return !isDead?.('whatsapp')
    return true // call/sms come from the phone number — a number can't 404
  })
  return plan
    .map((c, i) => ({ ...c, primary: i === 0 }))
    .sort((a, b) => Number(b.primary) - Number(a.primary))
    .slice(0, 3)
}
