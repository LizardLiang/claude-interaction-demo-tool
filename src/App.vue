<template>
  <div class="relative h-screen overflow-hidden bg-slate-950 text-slate-100">
    <div class="pointer-events-none absolute inset-0">
      <div class="absolute -left-24 top-0 h-80 w-80 rounded-full bg-fuchsia-500/18 blur-3xl"></div>
      <div class="absolute right-0 top-24 h-96 w-96 rounded-full bg-sky-400/16 blur-3xl"></div>
      <div class="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-cyan-400/12 blur-3xl"></div>
      <div class="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:32px_32px] opacity-30"></div>
    </div>

    <div class="relative mx-auto flex h-screen w-full max-w-[1600px] flex-col gap-5 px-4 py-5 lg:px-6 lg:py-6">
      <template v-if="!hasSession">
        <div class="grid min-h-0 flex-1 gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div class="grid min-h-0 gap-5 xl:grid-rows-[auto_auto]">
            <div class="card shrink-0">
              <div class="card-content">
                <div class="space-y-3">
                  <div class="panel-kicker">Replay Studio</div>
                  <div class="space-y-2">
                    <h1 class="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Claude 互動控制台</h1>
                    <p class="text-sm leading-6 text-slate-300 sm:text-base">
                      先從工作階段資料庫挑選一段互動，再切換到重播頁面，用雙視角檢查代理、工具與使用者之間的完整流程。
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div class="card shrink-0">
              <div class="card-header">
                <div>
                  <div class="panel-kicker">Guide</div>
                  <div class="panel-title">使用流程</div>
                </div>
                <span class="badge">Library</span>
              </div>
              <div class="card-content">
                <div class="grid gap-3">
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">1. 篩選</div>
                    <div class="mt-2 text-lg font-semibold text-white">搜尋或指定目錄</div>
                  </div>
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">2. 選擇</div>
                    <div class="mt-2 text-lg font-semibold text-white">挑選工作階段</div>
                  </div>
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">3. 重播</div>
                    <div class="mt-2 text-lg font-semibold text-white">進入 Playback 頁面</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="min-h-0 overflow-hidden">
            <SessionSelector />
          </div>
        </div>
      </template>

      <template v-else>
        <div class="grid min-h-0 flex-1 gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
          <div class="min-h-0 overflow-hidden">
            <div class="card h-full min-h-0">
              <div class="card-header">
                <div>
                  <div class="panel-kicker">Playback</div>
                  <div class="panel-title">{{ sessionName }}</div>
                </div>
                <span class="badge">{{ progressLabel }}</span>
              </div>
              <div class="card-content flex min-h-0 flex-1 flex-col gap-5 overflow-auto">
                <div class="space-y-4">
                  <button class="btn btn-secondary" type="button" @click="goToLibrary">返回 Library</button>
                  <p class="text-sm leading-6 text-slate-300">
                    以雙視角同步重播目前工作階段，左側控制時間軸，右側對照順序圖與聊天模擬。
                  </p>
                </div>

                <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">目前索引</div>
                    <div class="mt-2 text-2xl font-semibold text-white">{{ index }}</div>
                  </div>
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">總事件</div>
                    <div class="mt-2 text-2xl font-semibold text-white">{{ max }}</div>
                  </div>
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">進度</div>
                    <div class="mt-2 text-2xl font-semibold text-white">{{ progressLabel }}</div>
                  </div>
                  <div class="stat-tile">
                    <div class="text-[11px] uppercase tracking-[0.22em] text-slate-400">檢視模式</div>
                    <div class="mt-2 text-lg font-semibold text-white">雙視角</div>
                  </div>
                </div>

                <div class="soft-divider"></div>

                <div>
                  <div class="mb-3">
                    <div class="panel-kicker">Transport</div>
                    <div class="panel-title">重播控制</div>
                  </div>
                </div>

                <ReplayControls />

                <div>
                  <div class="mb-2 flex items-center justify-between text-xs text-slate-400">
                    <span>時間軸進度</span>
                    <span>{{ index }} / {{ max || 0 }}</span>
                  </div>
                  <div class="h-2 overflow-hidden rounded-full bg-white/10">
                    <div class="h-full rounded-full bg-gradient-to-r from-fuchsia-400 via-sky-400 to-cyan-300 transition-all duration-300" :style="{ width: `${progressPercent}%` }"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="grid min-h-0 gap-5 lg:auto-rows-fr lg:grid-cols-2">
            <div class="card h-full min-h-0 lg:min-h-[420px]">
              <div class="card-header">
                <div>
                  <div class="panel-kicker">Map</div>
                  <div class="panel-title">順序圖</div>
                </div>
                <span class="badge">User / Agent / Tool</span>
              </div>
              <div class="card-content min-h-0 flex-1 overflow-hidden">
                <SequentialView />
              </div>
            </div>

            <div class="card h-full min-h-0 lg:min-h-[420px]">
              <div class="card-header">
                <div>
                  <div class="panel-kicker">Conversation</div>
                  <div class="panel-title">聊天模擬</div>
                </div>
                <span class="badge">同步高亮</span>
              </div>
              <div class="card-content min-h-0 flex-1 overflow-hidden">
                <ChatMockView />
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SessionSelector from './components/SessionSelector.vue'
import ReplayControls from './components/ReplayControls.vue'
import SequentialView from './components/SequentialView.vue'
import ChatMockView from './components/ChatMockView.vue'
import { store } from './state'
const hasSession = computed(() => !!store.state.session)
const index = computed(() => store.state.index)
const max = computed(() => store.state.session?.events.length ?? 0)
const sessionName = computed(() => store.state.session?.name ?? 'Playback')
const progressPercent = computed(() => {
  if (!max.value) return 0
  return Math.min(100, Math.round((index.value / max.value) * 100))
})
const progressLabel = computed(() => `${progressPercent.value}%`)

function goToLibrary() {
  store.state.playing = false
  store.state.index = 0
  store.state.focusEventId = ''
  store.state.selectedId = ''
  store.state.session = null
}
</script>
