# Claude Interaction Demo Tool

English | [繁體中文](#繁體中文)

Replay Claude sessions in a local web UI.

This project combines:

- a Vue 3 + Vite frontend
- a minimal Node.js HTTP API
- automatic discovery of local Claude session and transcript files

The UI is designed for replay and inspection, with two synchronized views:

- Sequential view for `user`, `agent`, and `tool` events
- Chat mock view that presents the same session as a conversation

## Features

- Auto-discover session data from common Claude folders and the local `sessions/` directory
- Support both exported `.json` sessions and Claude transcript `.jsonl` files
- Replay events with shared playback controls and timeline progress
- Compare the same interaction in sequential and chat-style layouts
- Override the session directory through `SESSION_DIR` or `/api/sessions?dir=...`

## Tech Stack

- Vue 3
- Vite
- Tailwind CSS
- Plain Node.js HTTP server

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start the API server

```bash
npm run server
```

Default port: `3001`

The server checks common Claude session locations and also the repo-local `sessions/` folder.

To force a specific directory:

```bash
SESSION_DIR="C:\\path\\to\\sessions" npm run server
```

### 3. Start the frontend

```bash
npm run dev
```

Default Vite URL: `http://localhost:5173`

In development, the frontend proxies `/api` requests to `http://localhost:3001`.

### 4. Build for verification

```bash
npm run build
```

## Supported Session Sources

The server accepts two input formats.

### Simplified JSON session

Example:

```json
{
  "id": "sample-session",
  "name": "Sample",
  "createdAt": 1712995200000,
  "events": [
    { "id": "1", "role": "user", "text": "...", "timestamp": 1712995200000 },
    { "id": "2", "role": "agent", "text": "...", "timestamp": 1712995205000 },
    { "id": "3", "role": "tool", "toolName": "fs.write", "text": "...", "timestamp": 1712995206000 }
  ]
}
```

### Claude transcript `.jsonl`

Raw Claude transcript files are normalized into replay-friendly events.

Normalization is intentionally replay-oriented rather than a perfect raw transcript renderer.

## Project Structure

- `src/`: Vue frontend
- `src/state.ts`: shared app state and fetch/replay logic
- `src/components/`: session browser, playback controls, and replay views
- `server/index.js`: session discovery, transcript parsing, and API normalization
- `src/samples/sample.ts`: embedded fallback sample

## Notes

- UI copy in the app currently uses Traditional Chinese
- There is no repo-defined `test` or `lint` script
- `npm run build` is the main verification command

---

## 繁體中文

這是一個用來重播 Claude 工作階段的本機網頁工具。

專案組成如下：

- Vue 3 + Vite 前端
- 極簡 Node.js HTTP API
- 自動探索本機 Claude 工作階段與 transcript 檔案

介面提供兩個同步檢視，方便對照互動流程：

- 順序圖檢視：顯示 `user`、`agent`、`tool` 事件
- 聊天模擬檢視：以對話形式呈現同一段工作階段

## 功能

- 自動從常見 Claude 資料夾與專案內 `sessions/` 目錄讀取資料
- 支援匯出的 `.json` 工作階段與 Claude transcript `.jsonl` 檔
- 提供共用播放控制與時間軸進度
- 可同時比對順序圖與聊天檢視
- 可透過 `SESSION_DIR` 或 `/api/sessions?dir=...` 指定工作階段來源目錄

## 技術堆疊

- Vue 3
- Vite
- Tailwind CSS
- 純 Node.js HTTP server

## 開始使用

### 1. 安裝相依套件

```bash
npm install
```

### 2. 啟動 API server

```bash
npm run server
```

預設埠號：`3001`

Server 會自動檢查常見的 Claude 工作階段目錄，並包含專案內的 `sessions/` 資料夾。

若要強制指定目錄：

```bash
SESSION_DIR="C:\\path\\to\\sessions" npm run server
```

### 3. 啟動前端

```bash
npm run dev
```

預設 Vite 網址：`http://localhost:5173`

開發模式下，前端會將 `/api` 請求 proxy 到 `http://localhost:3001`。

### 4. 建置驗證

```bash
npm run build
```

## 支援的工作階段來源

Server 支援兩種輸入格式。

### 簡化 JSON 工作階段

範例：

```json
{
  "id": "sample-session",
  "name": "Sample",
  "createdAt": 1712995200000,
  "events": [
    { "id": "1", "role": "user", "text": "...", "timestamp": 1712995200000 },
    { "id": "2", "role": "agent", "text": "...", "timestamp": 1712995205000 },
    { "id": "3", "role": "tool", "toolName": "fs.write", "text": "...", "timestamp": 1712995206000 }
  ]
}
```

### Claude transcript `.jsonl`

原始 Claude transcript 檔會先被正規化成適合重播的事件格式。

這套正規化是以「重播體驗」為優先，而不是完整逐筆還原所有原始紀錄。

## 專案結構

- `src/`: Vue 前端
- `src/state.ts`: 共用狀態與資料載入、重播邏輯
- `src/components/`: 工作階段列表、播放控制與重播檢視
- `server/index.js`: 工作階段探索、transcript 解析與 API 正規化
- `src/samples/sample.ts`: 內建備援範例資料

## 補充

- 目前產品介面文案以繁體中文為主
- 專案沒有內建 `test` 或 `lint` script
- `npm run build` 是主要驗證方式
