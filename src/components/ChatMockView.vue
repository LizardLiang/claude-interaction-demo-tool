<template>
  <div ref="scrollContainer" class="h-full overflow-auto rounded-[1.25rem] border border-white/10 bg-slate-950/35 p-3 sm:p-4" @scroll="handleScroll">
    <div v-if="messages.length === 0" class="flex min-h-[280px] items-center justify-center rounded-[1.25rem] border border-dashed border-white/10 bg-white/[0.03] px-6 text-center text-sm text-slate-500">
      載入工作階段後，這裡會以聊天形式同步顯示同一段互動。
    </div>

    <div v-else class="space-y-4">
    <div v-for="(m, i) in messages" :key="i" :data-anchor-id="m.eventId" :class="bubbleAlignClass(m.role)">
      <div :class="['max-w-[88%] rounded-[1.4rem] border p-3 shadow-sm sm:max-w-[82%]', bubbleToneClass(m.role)]" :style="highlightStyle(m.evIndex)">
        <div class="mb-2 flex items-center justify-between gap-3">
          <div class="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">{{ roleLabel(m.role) }}</div>
          <div class="h-2 w-2 shrink-0 rounded-full" :class="bubbleDotClass(m.role)"></div>
        </div>
        <div class="whitespace-pre-wrap text-sm leading-6">{{ previewText(m.text) }}</div>
        <div v-if="isLongMessage(m.text)" class="mt-2 flex justify-end">
          <button
            class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-current/20 text-base leading-none opacity-80 transition hover:opacity-100"
            type="button"
            title="展開完整訊息"
            aria-label="展開完整訊息"
            @click="openMessage(m)"
          >
            ⤢
          </button>
        </div>
      </div>
    </div>
    </div>
  </div>

  <div
    v-if="expandedMessage"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    @click.self="expandedMessage = null"
  >
    <div class="w-full max-w-2xl rounded-[1.5rem] border border-white/10 bg-slate-900 p-4 shadow-xl">
      <div class="mb-3 flex items-start justify-between gap-4">
        <div>
          <div class="text-sm font-medium text-white">{{ roleLabel(expandedMessage.role) }}</div>
          <div class="text-xs text-slate-400">完整訊息</div>
        </div>
        <button class="btn btn-secondary" type="button" @click="expandedMessage = null">關閉</button>
      </div>
      <div class="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words rounded-[1.25rem] border border-white/10 bg-slate-950/70 p-4 text-sm text-slate-100">
        {{ expandedMessage.text }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { store } from '../state'

const events = computed(() => store.visibleEvents.value)
const expandedMessage = ref<{ role: 'user'|'agent'|'system'; text: string; evIndex: number; eventId: string } | null>(null)
const scrollContainer = ref<HTMLElement | null>(null)
const MAX_PREVIEW_LENGTH = 100
let suppressScrollSync = false

// Keep tool use/result visible as system messages so the replay reads as user -> agent -> tool -> agent.
const messages = computed(() => {
  const msgs: { role: 'user'|'agent'|'system'; text: string; evIndex: number; eventId: string }[] = []
  events.value.forEach((e, idx) => {
    if (e.role === 'tool') {
      const last = msgs[msgs.length - 1]
      const prefix = e.kind === 'tool_use'
        ? `[代理呼叫工具:${e.toolName ?? 'tool'}]`
        : `[工具回傳:${e.toolName ?? 'tool'}]`
      const text = `${prefix} ${e.text}`
      if (last && last.role === 'system') {
        last.text += '\n' + text
        last.evIndex = idx
        last.eventId = e.id
      } else msgs.push({ role: 'system', text, evIndex: idx, eventId: e.id })
    } else {
      msgs.push({ role: e.role, text: e.text, evIndex: idx, eventId: e.id })
    }
  })
  return msgs
})

watch(
  () => messages.value.map(message => `${message.evIndex}:${message.text.length}`).join('|'),
  async (signature, previousSignature) => {
    if (!previousSignature || signature === previousSignature) return
    await nextTick()
    const lastEventId = messages.value.at(-1)?.eventId
    if (lastEventId) scrollAnchorIntoView(lastEventId, 0.75)
    publishVisibleAnchor()
  },
)

watch(
  () => store.state.scrollSync.nonce,
  async () => {
    if (store.state.scrollSync.source === 'chat') return
    await nextTick()
    syncToAnchor(store.state.scrollSync.anchorEventId, store.state.scrollSync.viewportOffset)
  },
)

function roleLabel(role: 'user'|'agent'|'system') {
  if (role === 'user') return '使用者'
  if (role === 'agent') return '代理'
  return '系統'
}

function bubbleAlignClass(role: 'user'|'agent'|'system') {
  return role === 'user' ? 'flex justify-start' : 'flex justify-end'
}

function bubbleToneClass(role: 'user'|'agent'|'system') {
  if (role === 'user') return 'border-fuchsia-300/25 bg-fuchsia-400/16 text-white'
  if (role === 'agent') return 'border-sky-300/20 bg-sky-400/12 text-slate-100'
  return 'border-emerald-300/20 bg-emerald-400/12 text-slate-100'
}

function bubbleDotClass(role: 'user'|'agent'|'system') {
  if (role === 'user') return 'bg-fuchsia-300'
  if (role === 'agent') return 'bg-sky-300'
  return 'bg-emerald-300'
}

function isLongMessage(text: string) {
  return text.length > MAX_PREVIEW_LENGTH
}

function previewText(text: string) {
  return isLongMessage(text) ? `${text.slice(0, MAX_PREVIEW_LENGTH)}...` : text
}

function openMessage(message: { role: 'user'|'agent'|'system'; text: string; evIndex: number; eventId: string }) {
  expandedMessage.value = message
}

function handleScroll() {
  if (suppressScrollSync) return
  publishVisibleAnchor()
}

function publishVisibleAnchor() {
  const anchor = getVisibleAnchor()
  if (!anchor) return
  store.state.scrollSync.source = 'chat'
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

function highlightStyle(evIndex: number) {
  const evId = store.state.focusEventId
  if (!evId) return {}
  const focusedIndex = events.value.findIndex(e => e.id === evId)
  return evIndex === focusedIndex
    ? {
        outline: '2px solid rgba(125, 211, 252, 0.95)',
        boxShadow: '0 0 0 6px rgba(56, 189, 248, 0.14)',
      }
    : {}
}
</script>
