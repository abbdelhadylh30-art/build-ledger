'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Project, StorageLocation, ClientStatus } from '@/lib/projects'

interface ProjectsState {
  projects: Project[]
  addProject: (data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateProject: (id: string, data: Partial<Omit<Project, 'id' | 'createdAt'>>) => void
  deleteProject: (id: string) => void
  togglePortfolio: (id: string) => void
  seedIfEmpty: (samples: Project[]) => void
  syncGitHubProjects: (samples: Project[]) => { added: number; updated: number; removedLegacy: number }
  importData: (items: Project[], mode: 'merge' | 'replace') => { added: number; skipped: number }
  clearAll: () => void
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

function now(): string {
  return new Date().toISOString()
}

export const useProjectsStore = create<ProjectsState>()(
  persist(
    (set, get) => ({
      projects: [],

      addProject: (data) => {
        const id = uid()
        const ts = now()
        const project: Project = {
          ...data,
          id,
          createdAt: ts,
          updatedAt: ts,
        }
        set((state) => ({
          projects: [project, ...state.projects],
        }))
        return id
      },

      updateProject: (id, data) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? { ...p, ...data, updatedAt: now() } : p,
          ),
        }))
      },

      deleteProject: (id) => {
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
        }))
      },

      togglePortfolio: (id) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id
              ? { ...p, inPortfolio: !p.inPortfolio, updatedAt: now() }
              : p,
          ),
        }))
      },

      seedIfEmpty: (samples) => {
        set((state) => {
          if (state.projects.length > 0) return state
          return { projects: samples }
        })
      },

      // Upsert the canonical GitHub portfolio into whatever data already
      // exists. Used by the one-time-per-version migration and the manual
      // "Reload my GitHub projects" action. It:
      //   - removes the pre-v1.5 demo projects (ids like `seed-1`..`seed-6`)
      //   - adds every repo project that is missing
      //   - refreshes existing repo projects with the latest canonical data
      //     (preserving the user's portfolio star choice)
      //   - never touches projects the user created themselves
      syncGitHubProjects: (samples) => {
        const legacy = /^seed-\d+$/
        const kept = get().projects.filter((p) => !legacy.test(p.id))
        const removedLegacy = get().projects.length - kept.length
        const byId = new Map(kept.map((p) => [p.id, p]))
        let added = 0
        let updated = 0
        for (const sample of samples) {
          const existing = byId.get(sample.id)
          if (existing) {
            byId.set(sample.id, { ...sample, inPortfolio: existing.inPortfolio })
            updated++
          } else {
            byId.set(sample.id, sample)
            added++
          }
        }
        const sampleIds = new Set(samples.map((s) => s.id))
        const projects = [
          ...samples.map((s) => byId.get(s.id)!),
          ...kept.filter((p) => !sampleIds.has(p.id)),
        ]
        set({ projects })
        return { added, updated, removedLegacy }
      },

      importData: (items, mode) => {
        if (mode === 'replace') {
          set({ projects: items })
          return { added: items.length, skipped: 0 }
        }
        const existingIds = new Set(get().projects.map((p) => p.id))
        const fresh = items.filter((p) => !existingIds.has(p.id))
        const skipped = items.length - fresh.length
        set((state) => ({ projects: [...fresh, ...state.projects] }))
        return { added: fresh.length, skipped }
      },

      clearAll: () => set({ projects: [] }),
    }),
    {
      name: 'project-tracker-v1',
      partialize: (state) => ({ projects: state.projects }),
    },
  ),
)

export function selectStats(projects: Project[]) {
  const total = projects.length
  const inPortfolio = projects.filter((p) => p.inPortfolio).length
  const delivered = projects.filter((p) => p.clientStatus === 'delivered').length
  const forClients = projects.filter(
    (p) => p.clientStatus === 'client' || p.clientStatus === 'delivered',
  ).length

  const byAi: Record<string, number> = {}
  for (const p of projects) {
    for (const ai of p.aiUsed) {
      byAi[ai] = (byAi[ai] || 0) + 1
    }
  }

  const byStorage: Record<StorageLocation, number> = {
    local: 0,
    sandbox: 0,
    cloud: 0,
    github: 0,
  }
  for (const p of projects) {
    byStorage[p.storageLocation]++
  }

  const byStatus: Record<ClientStatus, number> = {
    personal: 0,
    'in-progress': 0,
    client: 0,
    delivered: 0,
  }
  for (const p of projects) {
    byStatus[p.clientStatus]++
  }

  return {
    total,
    inPortfolio,
    delivered,
    forClients,
    byAi,
    byStorage,
    byStatus,
  }
}
