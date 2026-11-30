<template>
  <div v-if="store.toastVisible" class="toast">
    <span class="toast-icon">ℹ️</span>
    <span class="toast-text">{{ store.toastMessage }}</span>
  </div>
</template>

<script setup>
import { useJobStore } from '../stores/jobStore.js';

const store = useJobStore();
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;

.toast {
  position: fixed;
  bottom: 24px;
  right: 24px;
  background-color: #1e293b;
  color: #ffffff;
  padding: 12px 20px;
  border-radius: $radius-md;
  box-shadow: $shadow-xl;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 200;
  animation: fadeIn 200ms ease-out;
  border: 1px solid rgba(255, 255, 255, 0.1);

  .toast-icon {
    font-size: 1rem;
  }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
