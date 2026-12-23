# Architecture
- Use TanStack Start server functions for app operations and server-only provider adapters; secrets must never enter client modules.
- Cloud Auth identifies app users; RLS isolates personal rows and separate user_roles controls administrative operations.
- Keep OpenRouter behind a provider interface so OpenClaw can replace transport without changing chat persistence.
- Manifest-only PWA: do not cache private conversations or add an offline service worker without an explicit requirement.