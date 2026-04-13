<template>
  <div class="card h-full min-h-0">
    <div class="card-header">
      <div>
        <div class="panel-kicker">Library</div>
        <div class="panel-title">工作階段</div>
      </div>
      <div class="badge">{{ filteredSessions.length }} / {{ sessions.length }}</div>
    </div>
    <div class="card-content flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
      <input
        class="field"
        placeholder="依標題篩選工作階段"
        v-model="titleFilter"
        :disabled="isBusy"
      />

      <div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <input
          class="field"
          placeholder="工作階段目錄（可選）"
          v-model="dir"
          :disabled="isBusy"
        />
        <button class="btn btn-secondary" @click="clearDir" :disabled="isBusy">清除</button>
        <button class="btn btn-secondary" @click="refresh" :disabled="isBusy">重新整理</button>
      </div>

      <div class="rounded-[1.1rem] border border-white/10 bg-slate-950/40 px-4 py-3 text-xs text-slate-400">
        <div class="mb-1 uppercase tracking-[0.2em] text-[10px] text-slate-500">來源目錄</div>
        <div class="break-all text-slate-300">{{ dir || '（自動探索）' }}</div>
      </div>

      <div v-if="isBusy" class="rounded-[1.1rem] border border-sky-400/20 bg-sky-400/10 px-4 py-3 text-xs text-sky-100">
        {{ isLoadingSession ? '載入工作階段中...' : '讀取工作階段清單中...' }}
      </div>

      <div v-if="sessions.length === 0" class="rounded-[1.25rem] border border-dashed border-white/10 bg-white/[0.03] p-5 text-sm text-slate-400">
        <div>未找到工作階段。</div>
        <div class="mt-3 space-y-1 text-xs leading-5 text-slate-500">
          <div>請確認 API 已啟動：<code>npm run server</code></div>
          <div>也可以重新整理，或指定你的工作階段目錄。</div>
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
          <button class="btn btn-secondary" @click="refresh" :disabled="isBusy">重新整理</button>
          <button class="btn btn-primary" @click="useSample" :disabled="isBusy">使用範例</button>
        </div>
      </div>

      <div v-else-if="filteredSessions.length === 0" class="rounded-[1.1rem] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-400">
        找不到符合標題的工作階段。
      </div>

      <div v-else class="min-h-0 flex-1 space-y-3 overflow-auto pr-1">
        <div
          v-for="s in filteredSessions"
          :key="s.id + '|' + (s.sourceDir||'')"
          :class="[
            'session-item',
            isBusy ? 'cursor-wait opacity-70' : 'cursor-pointer hover:-translate-y-0.5 hover:border-white/16 hover:bg-white/[0.07]',
            s.id===selectedId ? 'session-item-active' : ''
          ]"
          @click="select(s)"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="truncate text-sm font-semibold text-white">{{ s.name }}</div>
              <div class="mt-1 text-xs text-slate-400">{{ formatDate(s.createdAt) }}</div>
            </div>
            <span class="badge">{{ s.eventCount }} 事件</span>
          </div>

          <div class="mt-4 grid gap-2 text-[11px] text-slate-400">
            <div class="rounded-2xl bg-slate-950/45 px-3 py-2">
              <div class="mb-1 uppercase tracking-[0.18em] text-[10px] text-slate-500">工作目錄</div>
              <div class="break-all text-slate-300">{{ s.cwd || '（無）' }}</div>
            </div>
            <div class="rounded-2xl bg-slate-950/45 px-3 py-2">
              <div class="mb-1 uppercase tracking-[0.18em] text-[10px] text-slate-500">來源</div>
              <div class="break-all text-slate-300">{{ s.sourceDir || '（自動）' }}</div>
            </div>
          </div>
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

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString()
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
