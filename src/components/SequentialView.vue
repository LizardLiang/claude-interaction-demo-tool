<template>
  <div class="h-full flex flex-col lifeline-bg">
    <div class="grid grid-cols-3 text-xs text-muted-foreground mb-1 pt-2">
      <div class="flex flex-col items-center gap-1">
        <div class="font-medium">使用者</div>
        <div class="h-1.5 w-1.5 rounded-full bg-muted-foreground/60"></div>
      </div>
      <div class="flex flex-col items-center gap-1">
        <div class="font-medium">代理</div>
        <div class="h-1.5 w-1.5 rounded-full bg-muted-foreground/60"></div>
      </div>
      <div class="flex flex-col items-center gap-1">
        <div class="font-medium">工具</div>
        <div class="h-1.5 w-1.5 rounded-full bg-muted-foreground/60"></div>
      </div>
    </div>
    <div ref="scrollContainer" class="flex-1 overflow-auto space-y-2 px-1 relative">
      <div v-for="row in rows" :key="row.key" class="relative grid min-w-0 grid-cols-3 items-stretch py-1 pb-4">
        <img
          v-if="row.target"
          :src="arrowSvg"
          alt=""
          class="absolute bottom-0 h-4 pointer-events-none z-10 -translate-x-1/2"
          :style="{ left: `${arrowCenterX(row.role, row.target)}%`, width: `${arrowWidth(row.role, row.target)}%`, transform: `translateX(-50%) ${arrowFlip(row.role, row.target)}` }"
        />

        <!-- User cell -->
        <div :class="cellClass(row.user)" @click="row.user && focus(row.user)">
          <template v-if="row.user">
            <button
              v-if="isLongMessage(row.user.text)"
              class="absolute right-2 top-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-current/20 bg-card/80 text-base leading-none opacity-80 transition hover:opacity-100"
              type="button"
              title="展開完整訊息"
              aria-label="展開完整訊息"
              @click.stop="openEvent(row.user)"
            >
              ⤢
            </button>
            <div class="max-w-full text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{{ previewText(row.user.text) }}</div>
            <div class="text-[10px] text-muted-foreground">{{ time(row.user.timestamp) }}</div>
          </template>
        </div>
        <!-- Agent cell -->
        <div :class="cellClass(row.agent, 'agent')">
          <template v-if="row.agent">
            <button
              v-if="isLongMessage(row.agent.text)"
              class="absolute right-2 top-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-current/20 bg-secondary/80 text-base leading-none opacity-80 transition hover:opacity-100"
              type="button"
              title="展開完整訊息"
              aria-label="展開完整訊息"
              @click.stop="openEvent(row.agent)"
            >
              ⤢
            </button>
            <div v-if="row.agent.toolName" class="mb-1 inline-flex max-w-full items-center rounded-full bg-background/80 px-2 py-1 text-xs font-semibold text-foreground shadow-sm [overflow-wrap:anywhere]">
              {{ row.agent.toolName }}
            </div>
            <div v-if="row.agent.kind === 'tool_use'" class="mb-1 text-[10px] font-medium text-muted-foreground">代理呼叫工具</div>
            <div class="max-w-full text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{{ previewText(row.agent.text) }}</div>
            <div v-if="row.agent.kind === 'message' && row.target === 'tool'" class="mt-1 text-[10px] font-medium text-muted-foreground">代理接著呼叫工具</div>
            <div class="text-[10px] text-muted-foreground">{{ time(row.agent.timestamp) }}</div>
          </template>
        </div>
        <!-- Tool cell -->
        <div :class="cellClass(row.tool, 'tool')">
          <template v-if="row.tool">
            <button
              v-if="isLongMessage(row.tool.text)"
              class="absolute right-2 top-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-current/20 bg-muted/90 text-base leading-none opacity-80 transition hover:opacity-100"
              type="button"
              title="展開完整訊息"
              aria-label="展開完整訊息"
              @click.stop="openEvent(row.tool)"
            >
              ⤢
            </button>
            <div class="mb-1 inline-flex max-w-full items-center rounded-full bg-background/80 px-2 py-1 text-xs font-semibold text-foreground shadow-sm [overflow-wrap:anywhere]">
              {{ row.tool.toolName ?? '工具' }}
            </div>
            <div class="mb-1 text-[10px] font-medium text-muted-foreground">{{ toolStageLabel(row.tool) }}</div>
            <div class="max-w-full text-xs leading-5 text-muted-foreground whitespace-pre-wrap [overflow-wrap:anywhere]">{{ previewText(row.tool.text) }}</div>
            <div class="text-[10px] text-muted-foreground">{{ time(row.tool.timestamp) }}</div>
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
    <div class="w-full max-w-2xl rounded-xl bg-card p-4 shadow-xl">
      <div class="mb-3 flex items-start justify-between gap-4">
        <div>
          <div class="text-sm font-medium">{{ roleLabel(expandedEvent.role) }}</div>
          <div v-if="expandedEvent.toolName" class="text-xs text-muted-foreground">{{ expandedEvent.toolName }}</div>
          <div v-else class="text-xs text-muted-foreground">完整訊息</div>
        </div>
        <button class="btn btn-secondary" type="button" @click="expandedEvent = null">關閉</button>
      </div>
      <div class="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-4 text-sm">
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
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight
    }
  },
)

function cellClass(ev: any, kind?: 'agent'|'tool') {
  const base = 'relative min-h-14 min-w-0 overflow-hidden rounded p-2 pr-10'
  if (!ev) return base + ' bg-transparent'
  if (kind === 'agent') return base + ' bg-secondary/40'
  if (kind === 'tool') return base + ' bg-muted'
  return base + ' hover:bg-muted cursor-pointer'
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
