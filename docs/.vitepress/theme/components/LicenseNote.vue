<script setup lang="ts">
import { useSidebar } from 'vitepress/theme'

// VitePress hides the site footer (which states the licenses) on pages with a sidebar
const { hasSidebar } = useSidebar()
</script>

<template>
  <p v-if="hasSidebar" class="license-note">
    Documentation:
    <a href="https://github.com/jluocsa/enterprise-azure-ai-hub/blob/main/LICENSE-DOCS" target="_blank" rel="noopener">CC BY 4.0</a>
    &middot; Code and engineering kits:
    <a href="https://github.com/jluocsa/enterprise-azure-ai-hub/blob/main/LICENSE" target="_blank" rel="noopener">MIT</a>
  </p>
</template>

<style scoped>
.license-note {
  margin-top: 24px;
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}

.license-note a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>
