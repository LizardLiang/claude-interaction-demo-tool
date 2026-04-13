<template>
  <div ref="scrollContainer" class="h-full overflow-auto space-y-3 p-1">
    <div v-for="(m, i) in messages" :key="i" :class="bubbleAlignClass(m.role)">
      <div :class="['max-w-[80%] rounded-lg p-2 shadow-sm', bubbleToneClass(m.role)]" :style="highlightStyle(m.evIndex)">
        <div class="text-xs opacity-70 mb-1">{{ roleLabel(m.role) }}</div>
        <div class="whitespace-pre-wrap text-sm">{{ previewText(m.text) }}</div>
        <div v-if="isLongMessage(m.text)" class="mt-2 flex justify-end">
          <button
            class="inline-flex h-7 w-7 items-center justify-center rounded-md border border-current/20 text-base leading-none opacity-80 transition hover:opacity-100"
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

  <div
    v-if="expandedMessage"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    @click.self="expandedMessage = null"
  >
    <div class="w-full max-w-2xl rounded-xl bg-card p-4 shadow-xl">
      <div class="mb-3 flex items-start justify-between gap-4">
        <div>
          <div class="text-sm font-medium">{{ roleLabel(expandedMessage.role) }}</div>
          <div class="text-xs text-muted-foreground">完整訊息</div>
        </div>
        <button class="btn btn-secondary" type="button" @click="expandedMessage = null">關閉</button>
      </div>
      <div class="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-4 text-sm">
        {{ expandedMessage.text }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { store } from '../state'

const events = computed(() => store.visibleEvents.value)
const expandedMessage = ref<{ role: 'user'|'agent'|'system'; text: string; evIndex: number } | null>(null)
const scrollContainer = ref<HTMLElement | null>(null)
const MAX_PREVIEW_LENGTH = 100

// Keep tool use/result visible as system messages so the replay reads as user -> agent -> tool -> agent.
const messages = computed(() => {
  const msgs: { role: 'user'|'agent'|'system'; text: string; evIndex: number }[] = []
  events.value.forEach((e, idx) => {
    if (e.role === 'tool') {
      const last = msgs[msgs.length - 1]
      const prefix = e.kind === 'tool_use'
        ? `[代理呼叫工具:${e.toolName ?? 'tool'}]`
        : `[工具回傳:${e.toolName ?? 'tool'}]`
      const text = `${prefix} ${e.text}`
      if (last && last.role === 'system') last.text += '\n' + text
      else msgs.push({ role: 'system', text, evIndex: idx })
    } else {
      msgs.push({ role: e.role, text: e.text, evIndex: idx })
    }
  })
  return msgs
})

watch(
  () => messages.value.map(message => `${message.evIndex}:${message.text.length}`).join('|'),
  async (signature, previousSignature) => {
    if (!previousSignature || signature === previousSignature) return
    await nextTick()
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight
    }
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
  return role === 'user' ? 'bg-primary text-white' : 'bg-card'
}

function isLongMessage(text: string) {
  return text.length > MAX_PREVIEW_LENGTH
}

function previewText(text: string) {
  return isLongMessage(text) ? `${text.slice(0, MAX_PREVIEW_LENGTH)}...` : text
}

function openMessage(message: { role: 'user'|'agent'|'system'; text: string; evIndex: number }) {
  expandedMessage.value = message
}

function highlightStyle(evIndex: number) {
  const evId = store.state.focusEventId
  if (!evId) return {}
  const focusedIndex = events.value.findIndex(e => e.id === evId)
  return evIndex === focusedIndex ? { outline: '2px solid hsl(0 84.2% 60.2%)' } : {}
}
</script>
