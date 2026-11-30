<template>
  <header class="app-header">
    <div class="container app-header__content">
      <div class="app-header__brand">
        <div class="brand-icon">💼</div>
        <div class="brand-text">
          <div class="brand-title-row">
            <h1>Job Matcher Studio</h1>
            <span v-if="!store.localServerEnabled" class="demo-badge">Modo Demo Público</span>
          </div>
          <p v-if="store.config.candidateName">
            Búsqueda activa y scoring inteligente &bull; {{ store.config.candidateName }}<span v-if="store.config.candidateRole"> ({{ store.config.candidateRole }})</span>
          </p>
          <p v-else>Búsqueda activa, scoring inteligente y asistente de postulación</p>
        </div>
      </div>

      <div class="app-header__actions">
        <button 
          class="btn btn--outline btn-header"
          @click="store.openConfigModal"
          title="Personalizar habilidades, pesos y filtros"
        >
          ⚙️ Filtros &amp; Pesos
        </button>

        <button 
          class="btn btn--primary" 
          @click="store.loadJobs"
          :disabled="store.isLoading"
        >
          <span v-if="store.isLoading" class="spinner"></span>
          <span v-else>🔄</span>
          {{ store.isLoading ? 'Buscando...' : 'Actualizar Vacantes' }}
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { useJobStore } from '../stores/jobStore.js';

const store = useJobStore();
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.app-header {
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: $color-text-inverse;
  padding: $spacing-xl 0 ($spacing-2xl - 4px) 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: $shadow-md;

  &__content {
    @include flex-between;
    flex-wrap: wrap;
    gap: $spacing-md;
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: $spacing-md;

    .brand-icon {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, $color-primary, $color-accent);
      border-radius: $radius-md;
      @include flex-center;
      font-size: 1.6rem;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
    }

    .brand-text {
      .brand-title-row {
        display: flex;
        align-items: center;
        gap: $spacing-sm;
        flex-wrap: wrap;
      }

      .demo-badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        background: rgba(56, 189, 248, 0.18);
        color: #7dd3fc;
        border: 1px solid rgba(125, 211, 252, 0.35);
      }

      h1 {
        font-size: 1.5rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        margin: 0;
      }
      p {
        color: $color-text-subtle;
        font-size: 0.875rem;
        margin: 2px 0 0 0;
      }
    }
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: $spacing-sm;

    .btn-header {
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.25);

      &:hover {
        background-color: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.4);
      }
    }
  }
}
</style>
