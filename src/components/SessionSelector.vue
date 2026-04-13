<template>
  <div class="card">
    <div class="card-header">
      <div class="font-medium">工作階段</div>
      <div class="text-xs text-muted-foreground">共 {{ filteredSessions.length }} / {{ sessions.length }} 個</div>
    </div>
    <div class="card-content space-y-2">
      <input
        class="border rounded px-2 h-9 w-full"
        placeholder="依標題篩選工作階段"
        v-model="titleFilter"
        :disabled="isBusy"
      />
      <div class="flex gap-2 items-center">
        <input
          class="border rounded px-2 h-9 flex-1"
          placeholder="工作階段目錄（可選）"
          v-model="dir"
          :disabled="isBusy"
        />
        <button class="btn btn-secondary" @click="clearDir" :disabled="isBusy">清除</button>
        <button class="btn btn-secondary" @click="refresh" :disabled="isBusy">重新整理</button>
      </div>
      <div class="text-[10px] text-muted-foreground">目錄：{{ dir || '（自動探索）' }}</div>
      <div v-if="isBusy" class="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
        {{ isLoadingSession ? '載入工作階段中...' : '讀取工作階段清單中...' }}
      </div>
      <div v-if="sessions.length === 0" class="text-sm text-muted-foreground space-y-2">
        <div>未找到工作階段。</div>
        <ul class="list-disc list-inside">
          <li>請確認 API 已啟動：<code>npm run server</code></li>
          <li>嘗試重新整理，或指定你的工作階段目錄</li>
        </ul>
        <div class="flex gap-2">
          <button class="btn btn-secondary" @click="refresh" :disabled="isBusy">重新整理</button>
          <button class="btn btn-primary" @click="useSample" :disabled="isBusy">使用範例</button>
        </div>
      </div>
      <div v-else-if="filteredSessions.length === 0" class="text-sm text-muted-foreground">
        找不到符合標題的工作階段。
      </div>
      <div v-else class="max-h-64 overflow-auto space-y-2">
        <div
          v-for="s in filteredSessions"
          :key="s.id + '|' + (s.sourceDir||'')"
          :class="[
            'p-2 rounded shadow-sm',
            isBusy ? 'cursor-wait opacity-70' : 'cursor-pointer',
            s.id===selectedId ? 'bg-secondary' : 'hover:bg-muted'
          ]"
          @click="select(s)"
        >
          <div class="flex items-center justify-between">
            <div class="font-medium">{{ s.name }}</div>
            <span class="badge">{{ s.eventCount }} 事件</span>
          </div>
          <div class="text-xs text-muted-foreground">{{ new Date(s.createdAt).toLocaleString() }}</div>
          <div class="text-[10px] text-muted-foreground">工作目錄：{{ s.cwd || '（無）' }}</div>
          <div class="text-[10px] text-muted-foreground">來源：{{ s.sourceDir || '（自動）' }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { store, fetchSessions, loadSession, loadEmbeddedSample } from '../state'

const sessions = computed(() => store.state.sessions)
const selectedId = computed(() => store.state.selectedId)
const isLoadingSessions = computed(() => store.state.isLoadingSessions)
const isLoadingSession = computed(() => store.state.isLoadingSession)
const isBusy = computed(() => isLoadingSessions.value || isLoadingSession.value)
const titleFilter = ref('')
const dir = computed({
  get: () => store.state.sessionDir,
  set: (v: string) => (store.state.sessionDir = v)
})
const filteredSessions = computed(() => {
  const keyword = titleFilter.value.trim().toLowerCase()
  if (!keyword) return sessions.value
  return sessions.value.filter(session => session.name.toLowerCase().includes(keyword))
})

async function select(s: any) {
  if (isBusy.value) return
  await loadSession(s.id, s.sourceDir)
}

onMounted(() => {
  fetchSessions().catch(console.error)
})

function refresh() {
  if (isBusy.value) return
  try { localStorage.setItem('sessionDir', store.state.sessionDir || '') } catch {}
  fetchSessions().catch(console.error)
}

function clearDir() {
  if (isBusy.value) return
  store.state.sessionDir = ''
  try { localStorage.removeItem('sessionDir') } catch {}
  fetchSessions().catch(console.error)
}

async function useSample() {
  if (isBusy.value) return
  await loadEmbeddedSample()
}
</script>
