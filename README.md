# Claude Interaction Demo Tool

Vue 3 + Vite app (Tailwind with shadcn-like styles) and a minimal Node API that discovers local Claude sessions and replays them across two synchronized views:

- Sequential view with roles: user, agent, tool
- Claude agent chat mock view

The replay controller keeps both views in sync and lets you scrub/play through events. Clicking a user message in the sequential view focuses the corresponding point in the chat view.

## Getting started

1. Run the server (port 3001):

   ```bash
   npm run server
   ```

   The server auto-discovers common Claude session folders and also includes the local `sessions/` folder.

   Supported sources:

   - Simplified exported session JSON files like `sessions/sample-session.json`
   - Claude transcript files from `~/.claude/transcripts/*.jsonl`

   On Windows this includes locations such as `%USERPROFILE%/.claude/transcripts`, `%USERPROFILE%/AppData/Roaming/Claude/Code/sessions`, and the local project `sessions/` folder.

   To force a specific directory, set `SESSION_DIR`:

   ```bash
   SESSION_DIR="C:\\path\\to\\claude-sessions" npm run server
   ```

   You can also pass a `dir` query param from the client: `/api/sessions?dir=...`.

2. Run the client (port 5173):

   ```bash
   npm run dev
   ```

   The Vite dev server proxies `/api` to the Node server.

## Session formats

The app supports two source formats.

### 1. Simplified JSON session

Each session can be a `.json` file with this shape:

```json
{
  "id": "sample-session",
  "name": "Sample",
  "createdAt": 1712995200000,
  "events": [
    { "id": "1", "role": "user",  "text": "...", "timestamp": 1712995200000 },
    { "id": "2", "role": "agent", "text": "...", "timestamp": 1712995205000 },
    { "id": "3", "role": "tool",  "toolName": "fs.write", "text": "...", "timestamp": 1712995206000 }
  ]
}
```

Only `role` and `text` are required per event. Timestamps are optional; they'll be synthesized if missing.

### 2. Claude transcript `.jsonl`

The server can also read Claude transcript files from `~/.claude/transcripts` and normalize them into the same replay shape used by the UI.

Normalization rules are intentionally simple:

- User messages become `role: user`
- Assistant text becomes `role: agent`
- Tool use and tool results become `role: tool`
- Very noisy meta/system records are skipped

This transcript support is optimized for replayability, not perfect one-to-one fidelity with every raw Claude record type.

## Notes on styling

This project uses Tailwind with a small set of shadcn-inspired tokens and utility classes in `src/styles.css` to avoid external codegen or dependencies.
