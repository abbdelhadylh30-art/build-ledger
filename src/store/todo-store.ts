'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Checkbox state for the To-Do tab. Keys are "<date>|<check-id>" so each
// day's list starts clean and past days keep their history.
interface TodoState {
  done: Record<string, boolean>
  setDone: (key: string, v: boolean) => void
  clearDay: (dateKey: string) => void
}

export const useTodoStore = create<TodoState>()(
  persist(
    (set) => ({
      done: {},

      setDone: (key, v) =>
        set((state) => ({ done: { ...state.done, [key]: v } })),

      clearDay: (dateKey) =>
        set((state) => {
          const next: Record<string, boolean> = {}
          for (const [k, v] of Object.entries(state.done)) {
            if (!k.startsWith(`${dateKey}|`)) next[k] = v
          }
          return { done: next }
        }),
    }),
    { name: 'build-ledger-todo-v1' },
  ),
)
