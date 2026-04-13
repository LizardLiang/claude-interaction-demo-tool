<template>
  <div class="h-screen flex flex-col p-4 space-y-4">
    <header class="flex items-center justify-between">
      <div class="text-lg font-semibold">Claude 互動示範工具</div>
      <div class="text-xs text-muted-foreground">以 Tailwind 模擬 shadcn 樣式</div>
    </header>

    <div class="grid grid-cols-4 gap-4 flex-1 overflow-hidden">
      <div class="col-span-1 space-y-3 overflow-hidden">
        <SessionSelector />
        <div class="card">
          <div class="card-header">
            <div class="font-medium">重播</div>
          </div>
          <div class="card-content">
            <ReplayControls />
            <div class="text-xs text-muted-foreground mt-2">索引：{{ index }} / {{ max }}</div>
          </div>
        </div>
      </div>

      <div class="col-span-3 grid grid-cols-2 gap-4 overflow-hidden">
        <div class="card h-full overflow-hidden">
          <div class="card-header">
            <div class="font-medium">順序圖</div>
          </div>
          <div class="card-content">
            <SequentialView />
          </div>
        </div>
        <div class="card h-full overflow-hidden">
          <div class="card-header">
            <div class="font-medium">聊天模擬</div>
          </div>
          <div class="card-content">
            <ChatMockView />
          </div>
        </div>
      </div>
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
const index = computed(() => store.state.index)
const max = computed(() => store.state.session?.events.length ?? 0)
</script>
