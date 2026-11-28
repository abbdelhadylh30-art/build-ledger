'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Search,
  Target,
  MessageSquare,
  MessageCircle,
  ExternalLink,
  Phone,
  Eye,
  Instagram,
  Smartphone,
  MapPin,
  Copy,
  ChevronDown,
  ChevronUp,
  Send,
  Reply,
  Trophy,
  CircleDashed,
  StickyNote,
  X,
  RotateCcw,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  LEADS,
  LEAD_STATUSES,
  STATUS_STYLES,
  TRACK_META,
  copyText,
  dayNum,
  isArabicLead,
  type Lead,
  type LeadStatus,
  type Track,
} from '@/lib/leads'
import { useLeadsStore, statusOf } from '@/store/leads-store'
import { contactPlan, workLinks, type ContactChannel } from '@/lib/contact'

export type TrackFilter = 'all' | Track
type StatusFilter = 'all' | LeadStatus

const PRIORITY_STYLES: Record<string, string> = {
  S: 'bg-rose-500/15 text-rose-300',
  A: 'bg-violet-500/15 text-violet-300',
  B: 'bg-white/10 text-white/60',
  C: 'bg-white/5 text-white/40',
}

export function LeadsView({
  initialTrack = 'all',
  initialDay,
  onTrackConsumed,
}: {
  initialTrack?: TrackFilter
  initialDay?: string
  onTrackConsumed?: () => void
}) {
  const { toast } = useToast()
  const overrides = useLeadsStore((s) => s.overrides)
  const setStatus = useLeadsStore((s) => s.setStatus)
  const setNote = useLeadsStore((s) => s.setNote)
  const deadLinks = useLeadsStore((s) => s.deadLinks)
  const toggleDeadLink = useLeadsStore((s) => s.toggleDeadLink)

  const [search, setSearch] = useState('')
  const [trackFilter, setTrackFilter] = useState<TrackFilter>(initialTrack)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dayFilter, setDayFilter] = useState(initialDay ?? 'all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Tell the parent the initial filter was consumed, so re-opening the tab
  // later from the tab bar doesn't resurrect a stale track filter.
  useEffect(() => {
    onTrackConsumed?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const days = useMemo(
    () => Array.from(new Set(LEADS.map((l) => l.sendDay))).sort((a, b) => dayNum(a) - dayNum(b)),
    [],
  )

  const stats = useMemo(() => {
    const c: Record<LeadStatus, number> = { new: 0, sent: 0, replied: 0, closed: 0, dead: 0 }
    const byTrack: Record<Track, { total: number; sent: number }> = {
      EGY: { total: 0, sent: 0 },
      GUL: { total: 0, sent: 0 },
      CAD: { total: 0, sent: 0 },
    }
    for (const l of LEADS) {
      c[statusOf(overrides, l.id)]++
      byTrack[l.track].total++
      const st = statusOf(overrides, l.id)
      if (st !== 'new' && st !== 'dead') byTrack[l.track].sent++
    }
    return { counts: c, byTrack }
  }, [overrides])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return LEADS.filter((l) => {
      if (trackFilter !== 'all' && l.track !== trackFilter) return false
      if (statusFilter !== 'all' && statusOf(overrides, l.id) !== statusFilter) return false
      if (dayFilter !== 'all' && l.sendDay !== dayFilter) return false
      if (q) {
        const hay = [l.name, l.niche, l.loc, l.phone, l.handle, l.source, l.competitor]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    }).sort((a, b) => {
      const d = dayNum(a.sendDay) - dayNum(b.sendDay)
      if (d !== 0) return d
      const p = { A: 0, B: 1, C: 2 } as const
      if (p[a.priority] !== p[b.priority]) return p[a.priority] - p[b.priority]
      return a.name.localeCompare(b.name)
    })
  }, [search, trackFilter, statusFilter, dayFilter, overrides])

  async function handleCopy(text: string, label: string, id: string) {
    const ok = await copyText(text)
    toast({
      title: ok ? 'Copied ✓' : 'Copy failed',
      description: ok ? `${label} — ${id} ready to paste.` : 'Clipboard blocked; select the text manually.',
    })
  }

  return (
    <div className="space-y-5">
      {/* Header + funnel stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-white">
            <Target className="h-5 w-5 text-violet-400" />
            Leads Control Center
          </h1>
          <p className="mt-0.5 text-sm text-white/40">
            All three tracks in one place — {LEADS.length} leads. Status marks are saved on this device.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {(Object.entries(stats.byTrack) as [Track, { total: number; sent: number }][])
            .sort((a, b) => b[1].total - a[1].total)
            .map(([t, v]) => (
              <button
                key={t}
                onClick={() => setTrackFilter(trackFilter === t ? 'all' : t)}
                className={`rounded-lg border px-2.5 py-1.5 font-medium transition-colors ${
                  trackFilter === t
                    ? 'border-violet-400/60 bg-violet-500/10 text-violet-200'
                    : 'border-white/10 text-white/50 hover:border-white/25 hover:text-white/70'
                }`}
              >
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: TRACK_META[t].color }} />
                {TRACK_META[t].label} · {v.sent}/{v.total} worked
              </button>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {(
          [
            { s: 'new' as LeadStatus, icon: CircleDashed, label: 'New' },
            { s: 'sent' as LeadStatus, icon: Send, label: 'Sent' },
            { s: 'replied' as LeadStatus, icon: Reply, label: 'Replied' },
            { s: 'closed' as LeadStatus, icon: Trophy, label: 'Closed' },
            { s: 'dead' as LeadStatus, icon: CircleDashed, label: 'Dead' },
          ]
        ).map(({ s, icon: Icon, label }, i) => (
          <motion.div
            key={s}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
          >
            <div className="flex items-center gap-2 text-xs text-white/40">
              <Icon className="h-3.5 w-3.5" />
              {label}
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-white">{stats.counts[s]}</div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, niche, city, phone…"
            className="h-9 border-white/10 bg-white/[0.04] pl-8 text-sm text-white placeholder:text-white/30"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger className="h-9 w-[130px] border-white/10 bg-white/[0.04] text-xs text-white">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-slate-900 text-white">
            <SelectItem value="all">All statuses</SelectItem>
            {LEAD_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={dayFilter} onValueChange={setDayFilter}>
          <SelectTrigger className="h-9 w-[110px] border-white/10 bg-white/[0.04] text-xs text-white">
            <SelectValue placeholder="Send day" />
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-slate-900 text-white">
            <SelectItem value="all">All days</SelectItem>
            {days.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto text-xs text-white/40">
          {filtered.length} shown
        </span>
      </div>

      {/* Lead list */}
      <div className="overflow-hidden rounded-xl border border-white/10">
        <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-white/40">
          <span className="flex-1">Business</span>
          <span className="hidden w-[110px] sm:block">Track · Day</span>
          <span className="hidden w-[90px] md:block">Rating</span>
          <span className="w-[128px]">Status</span>
          <span className="w-[112px]" />
        </div>
        <div className="divide-y divide-white/5">
          {filtered.map((l) => {
            const st = statusOf(overrides, l.id)
            const open = expandedId === l.id
            const rtl = isArabicLead(l)
            const isDead = (kind: string) => !!deadLinks[`${l.id}|${kind}`]
            const work = workLinks(l, isDead)
            const plan = contactPlan(l, isDead)
            const live = work.find((w) => !w.dead) ?? work[0]
            return (
              <div key={l.id}>
                <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 transition-colors hover:bg-white/[0.03]">
                  <button
                    onClick={() => setExpandedId(open ? null : l.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {open ? (
                      <ChevronUp className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/30" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-white">{l.name}</span>
                      <span className="block truncate text-xs text-white/40">
                        {l.niche} · {l.loc}
                        {l.competitor ? ` · vs ${l.competitor}` : ''}
                        {plan.length > 0 && (
                          <span className="text-emerald-300/80"> · Best: {plan[0].label}</span>
                        )}
                      </span>
                    </span>
                  </button>

                  <span className="hidden w-[110px] items-center gap-1.5 sm:flex">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ background: `${TRACK_META[l.track].color}22`, color: TRACK_META[l.track].color }}
                    >
                      {l.track}
                    </span>
                    <span className="text-xs text-white/50">{l.sendDay}</span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLES[l.priority] ?? PRIORITY_STYLES.B}`}>
                      {l.priority}
                    </span>
                  </span>

                  <span className="hidden w-[90px] text-xs text-white/50 md:block">
                    {l.rating != null ? `${l.rating}★${l.reviews != null ? ` · ${l.reviews}` : ''}` : '—'}
                  </span>

                  <span className="w-[128px]">
                    <Select value={st} onValueChange={(v) => setStatus(l.id, v as LeadStatus)}>
                      <SelectTrigger className={`h-7 w-full border-white/10 text-[11px] ${STATUS_STYLES[st]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="border-white/10 bg-slate-900 text-white">
                        {LEAD_STATUSES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </span>

                  <span className="flex w-[112px] items-center justify-end gap-1">
                    <a
                      href={live.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Their work: ${live.label}${live.dead ? ' (marked dead — all links dead)' : ''}`}
                      className="rounded-md border border-white/10 p-1.5 text-white/60 transition-colors hover:border-sky-400/50 hover:text-sky-300"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={l.channelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={
                        l.channelType === 'whatsapp'
                          ? 'Open WhatsApp'
                          : l.channelType === 'tel'
                            ? 'Call'
                            : l.channelType === 'instagram'
                              ? 'Open Instagram profile'
                              : l.channelType === 'verify'
                                ? 'Find them on Maps — contact not captured yet'
                                : 'Open page'
                      }
                      className="rounded-md border border-white/10 p-1.5 text-white/60 transition-colors hover:border-emerald-400/50 hover:text-emerald-300"
                    >
                      {l.channelType === 'whatsapp' ? (
                        <MessageSquare className="h-3.5 w-3.5" />
                      ) : l.channelType === 'tel' ? (
                        <Phone className="h-3.5 w-3.5" />
                      ) : l.channelType === 'instagram' ? (
                        <Instagram className="h-3.5 w-3.5" />
                      ) : l.channelType === 'verify' ? (
                        <MapPin className="h-3.5 w-3.5" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" />
                      )}
                    </a>
                    <button
                      onClick={() => handleCopy(l.pitch, 'Opener', l.id)}
                      title="Copy opener message"
                      className="rounded-md border border-white/10 p-1.5 text-white/60 transition-colors hover:border-violet-400/50 hover:text-violet-300"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>

                {open && (
                  <div className="space-y-3 border-t border-white/5 bg-white/[0.02] px-3 py-3 sm:px-10">
                    {/* Their work — review before sending */}
                    <div>
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/40">
                        Their work — look before you send
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {work.map((w) => (
                          <div
                            key={w.label}
                            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                              w.dead
                                ? 'border-white/10 bg-transparent text-white/30'
                                : 'border-white/10 bg-white/[0.04] text-white/70 hover:border-sky-400/50 hover:text-sky-300'
                            }`}
                          >
                            {w.dead ? (
                              <span className="flex items-center gap-1 line-through decoration-white/30" title="Marked dead — skipped by the eye icon">
                                <X className="h-3 w-3" /> {w.label}
                              </span>
                            ) : (
                              <a
                                href={w.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={w.hint ?? w.label}
                                className="flex items-center gap-1"
                              >
                                <ExternalLink className="h-3 w-3" /> {w.label}
                              </a>
                            )}
                            <button
                              onClick={() => toggleDeadLink(`${l.id}|${w.kind}`, !w.dead)}
                              title={w.dead ? 'Actually exists — restore' : 'Page doesn’t exist — mark it dead'}
                              className="text-white/35 transition-colors hover:text-red-300"
                            >
                              {w.dead ? <RotateCcw className="h-3 w-3" /> : <X className="h-3 w-3" />}
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="mt-1 text-[11px] text-white/35">
                        {work[0].hint ?? 'Find their current page on Maps/Google, then paste the new link in Notes.'}
                        {work.some((w) => w.dead) && ' Dead links sink to the end; the plan drops their channel.'}
                      </p>
                    </div>

                    {/* Best way to contact */}
                    <div>
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/40">
                        Best way to contact
                      </div>
                      <div className="space-y-1.5">
                        {plan.map((c) => (
                          <div key={c.kind} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            {c.primary ? (
                              <a
                                href={c.actionHref ?? c.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 hover:text-emerald-200"
                              >
                                <ChannelIcon kind={c.kind} className="h-3.5 w-3.5" /> {c.label} — start here
                              </a>
                            ) : (
                              <a
                                href={c.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/60 transition-colors hover:border-white/25 hover:text-white/80"
                              >
                                <ChannelIcon kind={c.kind} className="h-3 w-3" /> {c.label}
                              </a>
                            )}
                            <span className="text-[11px] text-white/40">{c.why}</span>
                          </div>
                        ))}
                        {plan.length === 0 && (
                          <div className="rounded-md border border-red-400/30 bg-red-500/10 px-3 py-2 text-[11px] leading-relaxed text-red-200">
                            No live channel left — the page is gone and there’s no number. Search Google once for
                            their current page; if nothing turns up, the business likely closed:
                            <button
                              onClick={() => {
                                setStatus(l.id, 'dead')
                                toast({ title: 'Marked Dead', description: `${l.name} — pool stays honest.` })
                              }}
                              className="ml-2 rounded border border-red-400/40 px-2 py-0.5 font-medium text-red-200 transition-colors hover:bg-red-500/20"
                            >
                              Mark lead Dead
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pitch */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-white/40">
                          Opener · {l.price}
                        </span>
                        <button
                          onClick={() => handleCopy(l.pitch, 'Opener', l.id)}
                          className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/60 hover:border-violet-400/50 hover:text-violet-300"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </div>
                      <p
                        dir={rtl ? 'rtl' : 'ltr'}
                        className={`whitespace-pre-wrap rounded-lg border border-white/10 bg-white/[0.04] p-3 text-sm leading-relaxed text-white/80 ${
                          rtl ? 'text-right' : ''
                        }`}
                      >
                        {l.pitch}
                      </p>
                    </div>

                    {/* Follow-ups */}
                    {(l.fu2 || l.fu5) && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {l.fu2 && (
                          <div>
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-white/40">Follow-up D2</span>
                              <button
                                onClick={() => handleCopy(l.fu2!, 'Follow-up D2', l.id)}
                                className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/60 hover:border-violet-400/50 hover:text-violet-300"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            </div>
                            <p dir={rtl ? 'rtl' : 'ltr'} className="whitespace-pre-wrap rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-xs text-white/60">
                              {l.fu2}
                            </p>
                          </div>
                        )}
                        {l.fu5 && (
                          <div>
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-white/40">Follow-up D5</span>
                              <button
                                onClick={() => handleCopy(l.fu5!, 'Follow-up D5', l.id)}
                                className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/60 hover:border-violet-400/50 hover:text-violet-300"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            </div>
                            <p dir={rtl ? 'rtl' : 'ltr'} className="whitespace-pre-wrap rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-xs text-white/60">
                              {l.fu5}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Intel */}
                    <div className="grid gap-2 text-xs text-white/60 sm:grid-cols-2">
                      {l.demo && (
                        <p>
                          <span className="text-white/40">Demo to send: </span>
                          {l.demo} —{' '}
                          <a href="https://demos.abdelhadygabriel.me" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline-offset-2 hover:underline">
                            open demos ↗
                          </a>
                        </p>
                      )}
                      {l.signals && (
                        <p className="sm:col-span-2">
                          <span className="text-white/40">Green flags: </span>
                          {l.signals}
                        </p>
                      )}
                      {l.presence && (
                        <p>
                          <span className="text-white/40">Presence: </span>
                          {l.presence}
                        </p>
                      )}
                      {l.wstatus && (
                        <p>
                          <span className="text-white/40">Web status: </span>
                          {l.wstatus}
                        </p>
                      )}
                      {l.weak && (
                        <p className="sm:col-span-2">
                          <span className="text-white/40">Weak points: </span>
                          {l.weak}
                        </p>
                      )}
                      {l.attack && (
                        <p className="sm:col-span-2">
                          <span className="text-white/40">Pitch angle: </span>
                          {l.attack}
                        </p>
                      )}
                      {l.ads && (
                        <p className="sm:col-span-2">
                          <span className="text-white/40">Ads check: </span>
                          <a href={l.ads.meta} target="_blank" rel="noopener noreferrer" className="text-sky-300 underline-offset-2 hover:underline">
                            Meta Ad Library ↗
                          </a>
                          {' · '}
                          <a href={l.ads.goog} target="_blank" rel="noopener noreferrer" className="text-sky-300 underline-offset-2 hover:underline">
                            Google Ads Transparency ↗
                          </a>
                          {l.adSignal != null && (
                            <span className={l.adSignal ? 'text-emerald-300' : 'text-white/30'}>
                              {' '}(active ads: {l.adSignal ? 'yes' : 'none found'})
                            </span>
                          )}
                        </p>
                      )}
                    </div>

                    {/* Notes */}
                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/40">
                        <StickyNote className="h-3 w-3" /> Notes
                      </div>
                      <Textarea
                        defaultValue={overrides[l.id]?.notes ?? ''}
                        onBlur={(e) => setNote(l.id, e.target.value)}
                        placeholder="Replied? Price sent? Follow-up due? (saved automatically)"
                        className="min-h-[60px] border-white/10 bg-white/[0.04] text-xs text-white placeholder:text-white/25"
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div className="px-4 py-10 text-center text-sm text-white/40">
              No leads match the filters — widen the search or clear a filter.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ChannelIcon({ kind, className }: { kind: ContactChannel['kind']; className?: string }) {
  if (kind === 'whatsapp') return <MessageSquare className={className} />
  if (kind === 'messenger') return <MessageCircle className={className} />
  if (kind === 'instagram') return <Instagram className={className} />
  if (kind === 'call') return <Phone className={className} />
  if (kind === 'maps') return <MapPin className={className} />
  return <Smartphone className={className} />
}
