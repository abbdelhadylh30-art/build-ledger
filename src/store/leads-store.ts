'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LeadStatus } from '@/lib/leads'

// User-owned state per lead id. The seed data (src/data/leads.json) never
// changes at runtime — everything the user marks lands here and persists.
export interface LeadOverride {
  status?: LeadStatus
  notes?: string
  sentAt?: string
  repliedAt?: string
  closedAt?: string
}

interface LeadsState {
  overrides: Record<string, LeadOverride>
  // Links the user tried and found dead, keyed "<leadId>|<link-kind>"
  // (page / instagram / maps / google). Drives the contact-plan demotion.
  deadLinks: Record<string, boolean>
  setStatus: (id: string, status: LeadStatus) => void
  setNote: (id: string, notes: string) => void
  toggleDeadLink: (key: string, dead: boolean) => void
  importOverrides: (items: Record<string, LeadOverride>) => { merged: number }
  resetAll: () => void
}

export function statusOf(overrides: Record<string, LeadOverride>, id: string): LeadStatus {
  return overrides[id]?.status ?? 'new'
}

export const useLeadsStore = create<LeadsState>()(
  persist(
    (set) => ({
      overrides: {},
      deadLinks: {},

      toggleDeadLink: (key, dead) =>
        set((state) => ({ deadLinks: { ...state.deadLinks, [key]: dead } })),

      setStatus: (id, status) =>
        set((state) => {
          const cur = state.overrides[id] ?? {}
          const patch: LeadOverride = { ...cur, status }
          const ts = new Date().toISOString()
          if (status === 'sent') patch.sentAt = cur.sentAt ?? ts
          if (status === 'replied') patch.repliedAt = cur.repliedAt ?? ts
          if (status === 'closed') patch.closedAt = cur.closedAt ?? ts
          return { overrides: { ...state.overrides, [id]: patch } }
        }),

      setNote: (id, notes) =>
        set((state) => ({
          overrides: {
            ...state.overrides,
            [id]: { ...(state.overrides[id] ?? {}), notes },
          },
        })),

      importOverrides: (items) => {
        let merged = 0
        set((state) => {
          const next = { ...state.overrides }
          for (const [id, ov] of Object.entries(items)) {
            if (ov && typeof ov === 'object') {
              next[id] = { ...next[id], ...ov }
              merged += 1
            }
          }
          return { overrides: next }
        })
        return { merged }
      },

      resetAll: () => set({ overrides: {} }),
    }),
    { name: 'build-ledger-leads-v1' },
  ),
)
