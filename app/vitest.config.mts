import { defineConfig } from 'vitest/config'

// Lista explicita: por defecto Vitest tambien recoge los *.spec.ts de Playwright (tests/).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/reglas/**/*.test.ts', 'src/textos/**/*.test.ts'],
  },
})
