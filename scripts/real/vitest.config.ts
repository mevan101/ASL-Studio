import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['scripts/real/*.test.ts'], silent: false } })
