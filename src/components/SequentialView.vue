<template>
  <div class="flex h-full min-h-0 flex-col rounded-[1.25rem] border border-white/10 bg-slate-950/35 p-3 sm:p-4 lifeline-bg">
    <div class="mb-3 grid grid-cols-3 gap-3 text-xs text-slate-300">
      <div class="rounded-2xl border border-white/10 bg-fuchsia-400/10 px-3 py-3 text-center">
        <div class="font-medium text-fuchsia-100">使用者</div>
        <div class="mt-2 h-2 w-2 mx-auto rounded-full bg-fuchsia-300/80"></div>
      </div>
      <div class="rounded-2xl border border-white/10 bg-sky-400/10 px-3 py-3 text-center">
        <div class="font-medium text-sky-100">代理</div>
        <div class="mt-2 h-2 w-2 mx-auto rounded-full bg-sky-300/80"></div>
      </div>
      <div class="rounded-2xl border border-white/10 bg-emerald-400/10 px-3 py-3 text-center">
        <div class="font-medium text-emerald-100">工具</div>
        <div class="mt-2 h-2 w-2 mx-auto rounded-full bg-emerald-300/80"></div>
      </div>
    </div>

    <div ref="scrollContainer" class="relative flex-1 overflow-auto px-1" @scroll="handleScroll">
      <div v-if="rows.length === 0" class="flex h-full min-h-[280px] items-center justify-center rounded-[1.25rem] border border-dashed border-white/10 bg-white/[0.03] px-6 text-center text-sm text-slate-500">
        載入工作階段後，這裡會顯示使用者、代理與工具之間的互動流向。
      </div>

      <div v-for="row in rows" :key="row.key" :data-anchor-id="row.anchorId" class="relative grid min-w-0 grid-cols-3 items-stretch gap-3 py-1 pb-5">
        <img
          v-if="row.target"
          :src="arrowSvg"
          alt=""
          class="pointer-events-none absolute bottom-1 z-10 h-4 -translate-x-1/2 opacity-55 invert"
          :style="{ left: `${arrowCenterX(row.role, row.target)}%`, width: `${arrowWidth(row.role, row.target)}%`, transform: `translateX(-50%) ${arrowFlip(row.role, row.target)}` }"
        />

        <!-- User cell -->
        <div :class="cellClass(row.user, 'user')" @click="row.user && focus(row.user)">
          <template v-if="row.user">
            <button
              v-if="isLongMessage(row.user.text)"
              class="absolute right-3 top-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/20 bg-slate-950/60 text-base leading-none opacity-80 transition hover:opacity-100"
              type="button"
              title="展開完整訊息"
              aria-label="展開完整訊息"
              @click.stop="openEvent(row.user)"
            >
              ⤢
            </button>
            <div class="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-fuchsia-200/75">使用者訊息</div>
            <div class="max-w-full text-sm whitespace-pre-wrap leading-6 text-white [overflow-wrap:anywhere]">{{ previewText(row.user.text) }}</div>
            <div class="mt-3 text-[10px] text-slate-400">{{ time(row.user.timestamp) }}</div>
          </template>
        </div>
        <!-- Agent cell -->
        <div :class="cellClass(row.agent, 'agent')">
          <template v-if="row.agent">
            <button
              v-if="isLongMessage(row.agent.text)"
              class="absolute right-3 top-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/20 bg-slate-950/60 text-base leading-none opacity-80 transition hover:opacity-100"
              type="button"
              title="展開完整訊息"
              aria-label="展開完整訊息"
              @click.stop="openEvent(row.agent)"
            >
              ⤢
            </button>
            <div v-if="row.agent.toolName" class="mb-2 inline-flex max-w-full items-center rounded-full border border-sky-300/20 bg-sky-300/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100 shadow-sm [overflow-wrap:anywhere]">
              {{ row.agent.toolName }}
            </div>
            <div v-if="row.agent.kind === 'tool_use'" class="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-200/70">代理呼叫工具</div>
            <div v-else class="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-200/70">代理回應</div>
            <div class="max-w-full text-sm whitespace-pre-wrap leading-6 text-white [overflow-wrap:anywhere]">{{ previewText(row.agent.text) }}</div>
            <div v-if="row.agent.kind === 'message' && row.target === 'tool'" class="mt-3 text-[10px] font-medium text-slate-400">代理接著呼叫工具</div>
            <div class="mt-3 text-[10px] text-slate-400">{{ time(row.agent.timestamp) }}</div>
          </template>
        </div>
        <!-- Tool cell -->
        <div :class="cellClass(row.tool, 'tool')">
          <template v-if="row.tool">
            <button
              v-if="isLongMessage(row.tool.text)"
              class="absolute right-3 top-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/20 bg-slate-950/60 text-base leading-none opacity-80 transition hover:opacity-100"
              type="button"
              title="展開完整訊息"
              aria-label="展開完整訊息"
              @click.stop="openEvent(row.tool)"
            >
              ⤢
            </button>
            <div class="mb-2 inline-flex max-w-full items-center rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 shadow-sm [overflow-wrap:anywhere]">
              {{ row.tool.toolName ?? '工具' }}
            </div>
            <div class="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-200/75">{{ toolStageLabel(row.tool) }}</div>
            <div class="max-w-full text-xs leading-6 text-slate-200 whitespace-pre-wrap [overflow-wrap:anywhere]">{{ previewText(row.tool.text) }}</div>
            <div class="mt-3 text-[10px] text-slate-400">{{ time(row.tool.timestamp) }}</div>
          </template>
        </div>
      </div>
    </div>
  </div>

  <div
    v-if="expandedEvent"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    @click.self="expandedEvent = null"
  >
    <div class="w-full max-w-2xl rounded-[1.5rem] border border-white/10 bg-slate-900 p-4 shadow-xl">
      <div class="mb-3 flex items-start justify-between gap-4">
        <div>
          <div class="text-sm font-medium text-white">{{ roleLabel(expandedEvent.role) }}</div>
          <div v-if="expandedEvent.toolName" class="text-xs text-slate-400">{{ expandedEvent.toolName }}</div>
          <div v-else class="text-xs text-slate-400">完整訊息</div>
        </div>
        <button class="btn btn-secondary" type="button" @click="expandedEvent = null">關閉</button>
      </div>
      <div class="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words rounded-[1.25rem] border border-white/10 bg-slate-950/70 p-4 text-sm text-slate-100">
        {{ expandedEvent.text }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { store, type EventItem } from '../state'
import arrowSvg from '../assets/arrow-narrow-left-svgrepo-com.svg'

const events = computed(() => store.visibleEvents.value)
const scrollContainer = ref<HTMLElement | null>(null)
const expandedEvent = ref<EventItem | null>(null)
const MAX_PREVIEW_LENGTH = 100
let suppressScrollSync = false

const rows = computed(() => {
  const arr = events.value
  return arr.map((e, idx) => {
    const next = arr[idx + 1]
    const currentDisplayRole = displayRole(e)
    const nextDisplayRole = next ? displayRole(next) : null
    const endOfRun = !next || nextDisplayRole !== currentDisplayRole
    const target = endOfRun ? resolveTarget(arr, idx) : null
    return {
      key: e.id || String(idx),
      anchorId: e.id,
      role: currentDisplayRole,
      target,
      user: e.role === 'user' ? e : null,
      agent: currentDisplayRole === 'agent' ? e : null,
      tool: currentDisplayRole === 'tool' ? e : null,
    }
  })
})

watch(
  () => rows.value.length,
  async (length, previousLength) => {
    if (length <= previousLength) return
    await nextTick()
    const lastEventId = events.value.at(-1)?.id
    if (lastEventId) scrollAnchorIntoView(lastEventId, 0.75)
    publishVisibleAnchor()
  },
)

watch(
  () => store.state.scrollSync.nonce,
  async () => {
    if (store.state.scrollSync.source === 'sequential') return
    await nextTick()
    syncToAnchor(store.state.scrollSync.anchorEventId, store.state.scrollSync.viewportOffset)
  },
)

function cellClass(ev: any, kind?: 'user'|'agent'|'tool') {
  const base = 'relative min-h-20 min-w-0 overflow-hidden rounded-[1.25rem] border p-3 pr-11 backdrop-blur'
  if (!ev) return base + ' border-transparent bg-transparent'
  if (kind === 'agent') return base + ' border-sky-300/12 bg-sky-400/10'
  if (kind === 'tool') return base + ' border-emerald-300/12 bg-emerald-400/10'
  return base + ' cursor-pointer border-fuchsia-300/12 bg-fuchsia-400/10 hover:bg-fuchsia-400/14'
}

function time(ts: number) {
  return new Date(ts).toLocaleTimeString()
}

function focus(ev: any) {
  store.state.focusEventId = ev.id
}

function roleLabel(role: 'user'|'agent'|'tool') {
  if (role === 'user') return '使用者'
  if (role === 'agent') return '代理'
  return '工具'
}

function displayRole(ev: EventItem): 'user'|'agent'|'tool' {
  if (ev.kind === 'tool_use') return 'agent'
  return ev.role
}

function toolStageLabel(ev: EventItem) {
  if (ev.kind === 'tool_use') return '代理呼叫工具'
  if (ev.kind === 'tool_result') return '工具回傳代理'
  return '工具事件'
}

function isLongMessage(text: string) {
  return text.length > MAX_PREVIEW_LENGTH
}

function previewText(text: string) {
  return isLongMessage(text) ? `${text.slice(0, MAX_PREVIEW_LENGTH)}...` : text
}

function openEvent(ev: EventItem) {
  expandedEvent.value = ev
}

function handleScroll() {
  if (suppressScrollSync) return
  publishVisibleAnchor()
}

function publishVisibleAnchor() {
  const anchor = getVisibleAnchor()
  if (!anchor) return
  store.state.scrollSync.source = 'sequential'
  store.state.scrollSync.anchorEventId = anchor.id
  store.state.scrollSync.viewportOffset = anchor.offset
  store.state.scrollSync.nonce += 1
}

function syncToAnchor(eventId: string, viewportOffset: number) {
  if (!eventId || !scrollContainer.value) return
  const el = scrollContainer.value
  const target = el.querySelector<HTMLElement>(`[data-anchor-id="${CSS.escape(eventId)}"]`)
  if (!target) return
  const containerRect = el.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const desiredTop = containerRect.top + containerRect.height * viewportOffset
  const nextScrollTop = el.scrollTop + (targetRect.top - desiredTop)
  suppressScrollSync = true
  el.scrollTop = Math.max(0, nextScrollTop)
  requestAnimationFrame(() => {
    suppressScrollSync = false
  })
}

function scrollAnchorIntoView(eventId: string, viewportOffset: number) {
  syncToAnchor(eventId, viewportOffset)
}

function getVisibleAnchor() {
  if (!scrollContainer.value) return null
  const el = scrollContainer.value
  const candidates = Array.from(el.querySelectorAll<HTMLElement>('[data-anchor-id]'))
  if (!candidates.length) return null

  const containerRect = el.getBoundingClientRect()
  const targetLine = containerRect.top + containerRect.height * 0.3
  let best: { id: string; offset: number; distance: number } | null = null

  for (const candidate of candidates) {
    const rect = candidate.getBoundingClientRect()
    if (rect.bottom <= containerRect.top || rect.top >= containerRect.bottom) continue
    const distance = Math.abs(rect.top - targetLine)
    if (!best || distance < best.distance) {
      best = {
        id: candidate.dataset.anchorId || '',
        offset: containerRect.height > 0 ? (rect.top - containerRect.top) / containerRect.height : 0.3,
        distance,
      }
    }
  }

  return best?.id ? best : null
}

function colX(role: 'user'|'agent'|'tool') {
  const idx = role === 'user' ? 0 : role === 'agent' ? 1 : 2
  return ((2 * idx + 1) / 6) * 100
}

function arrowFlip(from: 'user'|'agent'|'tool', to: 'user'|'agent'|'tool') {
  return colX(from) < colX(to) ? 'scaleX(-1)' : ''
}

function arrowCenterX(from: 'user'|'agent'|'tool', to: 'user'|'agent'|'tool') {
  return (colX(from) + colX(to)) / 2
}

function arrowWidth(from: 'user'|'agent'|'tool', to: 'user'|'agent'|'tool') {
  return Math.abs(colX(to) - colX(from))
}

function resolveTarget(arr: EventItem[], idx: number): 'user'|'agent'|'tool'|null {
  const current = arr[idx]
  const currentDisplayRole = displayRole(current)
  if (current.targetRole) return current.targetRole

  for (let i = idx + 1; i < arr.length; i++) {
    const next = arr[i]
    const nextDisplayRole = displayRole(next)

    if (currentDisplayRole === 'user' && next.kind === 'tool_use' && next.sourceRole === 'agent') {
      return 'agent'
    }

    if (nextDisplayRole !== currentDisplayRole) {
      if (next.kind === 'tool_result') return 'agent'
      return nextDisplayRole
    }
  }
  return null
}
</script>
