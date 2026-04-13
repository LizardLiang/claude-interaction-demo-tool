import { reactive, computed } from 'vue'

export type Role = 'user' | 'agent' | 'tool'
export type EventKind = 'message' | 'tool_use' | 'tool_result'
export interface EventItem {
  id: string
  role: Role
  text: string
  timestamp: number
  toolName?: string
  kind?: EventKind
  sourceRole?: Role
  targetRole?: Role
}
export interface SessionMeta {
  id: string
  name: string
  createdAt: number
  eventCount: number
  cwd?: string
  sourceDir?: string
}
export interface SessionData extends SessionMeta {
  events: EventItem[]
}

const state = reactive({
  sessions: [] as SessionMeta[],
  selectedId: '' as string,
  session: null as SessionData | null,
  index: 0,
  playing: false,
  speedMs: 800,
  focusEventId: '' as string,
  sessionDir: '' as string,
  isLoadingSessions: false,
  isLoadingSession: false,
  scrollSync: {
    source: '' as '' | 'sequential' | 'chat',
    anchorEventId: '',
    viewportOffset: 0.3,
    nonce: 0,
  },
})

export const store = {
  state,
  get canStepNext() {
    return computed(() => !!state.session && state.index < (state.session?.events.length ?? 0))
  },
  get visibleEvents() {
    return computed(() => state.session?.events.slice(0, state.index) ?? [])
  },
}

export async function fetchSessions(dir?: string) {
  const d = (dir ?? state.sessionDir) || ''
  const url = d ? `/api/sessions?dir=${encodeURIComponent(d)}` : '/api/sessions'
  state.isLoadingSessions = true
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('Failed to load sessions')
    const data = await res.json()
    state.sessions = data
  } finally {
    state.isLoadingSessions = false
  }
}

export async function loadSession(id: string, dir?: string) {
  const d = (dir ?? state.sessionDir) || ''
  const url = d ? `/api/sessions/${encodeURIComponent(id)}?dir=${encodeURIComponent(d)}` : `/api/sessions/${encodeURIComponent(id)}`
  state.isLoadingSession = true
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('Failed to load session')
    const session = await res.json()
    state.session = session
    state.selectedId = id
    state.index = 0
    state.playing = false
    state.scrollSync.source = ''
    state.scrollSync.anchorEventId = ''
    state.scrollSync.viewportOffset = 0.3
    state.scrollSync.nonce += 1
  } finally {
    state.isLoadingSession = false
  }
}

export function loadEmbeddedSample() {
  // Lazy import to keep bundle size minimal if unused
  state.isLoadingSession = true
  return import('./samples/sample').then(mod => {
    const s = mod.embeddedSample
    state.sessions = [{ id: s.id, name: s.name, createdAt: s.createdAt, eventCount: s.events.length }]
    state.session = s
    state.selectedId = s.id
    state.index = 0
    state.playing = false
    state.scrollSync.source = ''
    state.scrollSync.anchorEventId = ''
    state.scrollSync.viewportOffset = 0.3
    state.scrollSync.nonce += 1
  }).finally(() => {
    state.isLoadingSession = false
  })
}
