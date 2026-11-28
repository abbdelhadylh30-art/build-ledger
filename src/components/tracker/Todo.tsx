'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  ListChecks,
  Send,
  Clock,
  ArrowRight,
  Sun,
  Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TRACK_META, type Track } from '@/lib/leads'
import {
  CAMPAIGN_START,
  TRACK_PLAN,
  checklistFor,
  dateKey,
  daysUntilStart,
  dueLeads,
  runway,
} from '@/lib/todo'
import { useTodoStore } from '@/store/todo-store'

export type LeadsTrackHint = 'all' | Track

interface TodoViewProps {
  onOpenLeads: (track: LeadsTrackHint) => void
}

export function TodoView({ onOpenLeads }: TodoViewProps) {
  const [today] = useState(() => new Date())
  const done = useTodoStore((s) => s.done)
  const setDone = useTodoStore((s) => s.setDone)

  const weekdayLong = useMemo(
    () => new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(today),
    [today],
  )
  const dateLong = useMemo(
    () => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(today),
    [today],
  )

  const cards = useMemo(
    () => (['EGY', 'GUL', 'CAD'] as Track[]).map((t) => ({
      track: t,
      plan: TRACK_PLAN[t],
      state: checklistFor(t, today),
    })),
    [today],
  )

  const upcoming = useMemo(() => runway(today, 3), [today])
  const totalDue = useMemo(
    () =>
      (['EGY', 'GUL', 'CAD'] as Track[])
        .filter((t) => checklistFor(t, today).active)
        .reduce((sum, t) => sum + dueLeads(t, today).length, 0),
    [today],
  )

  return (
    <div className="space-y-5">
      {/* Header: date + day */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-white">
            <CalendarDays className="h-5 w-5 text-violet-400" />
            <span className="capitalize">{weekdayLong}</span>
            <span className="text-white/30">·</span>
            <span className="text-white/80">{dateLong}</span>
          </h1>
          <p className="mt-0.5 text-sm text-white/40">
            {totalDue > 0
              ? `${totalDue} lead${totalDue === 1 ? '' : 's'} due today across the plan — here's the sequence.`
              : 'No sends due today — prep lists below keep the machine oiled.'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/50">
          <ListChecks className="mr-1.5 inline h-3.5 w-3.5 text-violet-400" />
          Campaign: EGY Sat 28 · GUL Sun 29 · CAD Mon 30
        </div>
      </div>

      {/* Track cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {cards.map((c, i) => {
          const meta = TRACK_META[c.track]
          const prep = !c.state.active
          const due = prep ? 0 : dueLeads(c.track, today).length
          const badge = prep
            ? { text: 'PREP', cls: 'bg-amber-500/15 text-amber-300' }
            : { text: `SEND · DAY ${c.state.day}`, cls: 'bg-emerald-500/15 text-emerald-300' }
          return (
            <motion.div
              key={c.track}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex flex-col rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.color }} />
                  <span className="font-semibold text-white">{meta.label}</span>
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold tracking-wide ${badge.cls}`}>
                  {badge.text}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                {prep ? (
                  <>
                    <span className="text-2xl font-bold text-white/70">
                      in {daysUntilStart(c.track, today)} day{daysUntilStart(c.track, today) === 1 ? '' : 's'}
                    </span>
                    <span className="text-xs text-white/40">
                      starts {new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
                        .format(new Date(`${CAMPAIGN_START[c.track]}T12:00:00`))}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-bold tabular-nums text-white">{due}</span>
                    <span className="text-sm text-white/40">leads due</span>
                  </>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-white/50">
                <Clock className="h-3 w-3 text-white/30" />
                {c.plan.window}
              </p>
              <p className="mt-1 text-xs text-white/35">{c.plan.windowHint}</p>

              <div className="mt-3 space-y-2 border-t border-white/5 pt-3">
                {c.state.items.map((item) => {
                  const key = `${dateKey(today)}|${item.id}`
                  const isDone = !!done[key]
                  return (
                    <label key={item.id} className="flex cursor-pointer items-start gap-2 text-xs leading-snug text-white/60">
                      <Checkbox
                        checked={isDone}
                        onCheckedChange={(v) => setDone(key, v === true)}
                        className="mt-0.5 border-white/20 data-[state=checked]:border-violet-500 data-[state=checked]:bg-violet-500"
                      />
                      <span className={isDone ? 'text-white/30 line-through' : ''}>{item.label}</span>
                    </label>
                  )
                })}
              </div>

              <div className="mt-auto pt-3">
                {prep ? (
                  <Button variant="outline" size="sm" disabled className="w-full border-white/10 text-white/30">
                    <Sun className="mr-1 h-3.5 w-3.5" />
                    Prep list — nothing to send yet
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenLeads(c.track)}
                    className="w-full border-violet-400/40 text-violet-200 hover:bg-violet-500/10 hover:text-violet-100"
                  >
                    Open {due} due in Leads
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* 3-day runway */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/40">
          <Sun className="h-3.5 w-3.5" />
          Next 3 days
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {upcoming.map((rd) => (
            <div key={rd.key} className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
              <div className="text-sm font-semibold text-white">{rd.weekday}</div>
              <div className="text-[11px] text-white/30">{rd.dateLabel}</div>
              <div className="mt-2 space-y-1 text-xs">
                {(['EGY', 'GUL', 'CAD'] as Track[]).map((t) => {
                  const v = rd.perTrack[t]
                  return (
                    <div key={t} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-white/50">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: TRACK_META[t].color }} />
                        {t}
                        {v.day !== null && <span className="text-white/30">D{v.day}</span>}
                      </span>
                      <span className={v.due > 0 ? 'font-medium text-white/70' : 'text-white/25'}>
                        {v.due > 0 ? `${v.due} due` : '—'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Why staggered */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-white/50">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-white/40">
          <Info className="h-3.5 w-3.5" />
          Why the three tracks don't fire on the same day
        </div>
        <ul className="list-inside list-disc space-y-1.5">
          <li><span className="text-white/70">Egypt first (Sat):</span> vendors work weekends — today's 15 replies teach you which price line lands, before the bigger pools open.</li>
          <li><span className="text-white/70">Gulf on Sunday:</span> Fri–Sat is their weekend; Sunday 10:00 is their Monday-morning prime slot — sending today would hit dead phones.</li>
          <li><span className="text-white/70">Canada on Monday:</span> Saturday is the worst B2B day there; Monday 08:00 Toronto catches trades before they climb ladders.</li>
          <li><span className="text-white/70">Follow-ups ride along:</span> every send day also carries FU2 for yesterday's silent leads — the plan never double-books you.</li>
        </ul>
      </div>
    </div>
  )
}
