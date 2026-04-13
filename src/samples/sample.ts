import type { SessionData } from '../state'

export const embeddedSample: SessionData = {
  id: 'embedded-sample',
  name: 'Embedded Sample Session',
  createdAt: 1712995200000,
  eventCount: 8,
  events: [
    { id: '1', role: 'user',  text: 'Create a new Vue component for the header.', timestamp: 1712995200000 },
    { id: '2', role: 'agent', text: "Sure, I'll scaffold Header.vue with a title prop.", timestamp: 1712995205000 },
    { id: '3', role: 'tool',  toolName: 'fs.write', text: 'Wrote src/components/Header.vue', timestamp: 1712995206000 },
    { id: '4', role: 'tool',  toolName: 'fs.write', text: 'Updated src/App.vue to include Header', timestamp: 1712995207000 },
    { id: '5', role: 'agent', text: 'Component added. Do you want a nav?', timestamp: 1712995210000 },
    { id: '6', role: 'user',  text: 'Yes, add a simple nav with two links.', timestamp: 1712995215000 },
    { id: '7', role: 'agent', text: 'Adding Nav with Home/Docs.', timestamp: 1712995218000 },
    { id: '8', role: 'tool',  toolName: 'fs.write', text: 'Updated Header.vue with nav', timestamp: 1712995220000 }
  ]
}

