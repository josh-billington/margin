import { defineConfig } from '@playwright/test'
import base from './playwright.config'

/** The computed-style capture in scripts/, kept out of the e2e suite. */
export default defineConfig({ ...base, testDir: './scripts', testMatch: 'style-snapshot.ts' })
