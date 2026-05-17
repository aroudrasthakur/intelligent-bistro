---
name: dev-environment
description: Local dev environment quirks — pnpm not in PATH, must use full executable path
metadata:
  type: reference
---

pnpm is installed globally via npm but NOT in the system PATH by default.

**Why:** Windows PATH doesn't include `%APPDATA%\npm` in the current shell environment.

**How to apply:** Always use the full path to pnpm:
```
C:\Users\aroud\AppData\Roaming\npm\pnpm.cmd
```

Node.js 22.20.0 is at `C:\Program Files\nodejs\node.exe`.
npm is at `C:\Program Files\nodejs\npm.ps1` (use node.exe + npm-cli.js path directly in scripts).
