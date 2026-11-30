<template>
  <section class="controls-card">
    <div class="search-row">
      <div class="input-wrapper">
        <span class="search-icon">🔍</span>
        <input 
          type="text" 
          v-model="store.searchQuery" 
          placeholder="Buscar por cargo, empresa o tecnología (ej. Python, Vue, Laravel, Django)..."
        >
      </div>

      <!-- Selector de Plataforma / Bolsa de Empleo -->
      <div class="filter-group">
        <label class="control-label" for="platform-select">Bolsa:</label>
        <select 
          id="platform-select" 
          class="select-control" 
          v-model="store.platformFilter"
        >
          <option value="all">Todas las Bolsas</option>
          <option value="Get on Board">Get on Board (LATAM)</option>
          <option value="Jobicy">Jobicy (LATAM)</option>
          <option value="Himalayas">Himalayas (Global)</option>
          <option value="Remotive">Remotive (Global)</option>
          <option value="Arbeitnow">Arbeitnow (Europa)</option>
          <option value="RemoteOK">RemoteOK</option>
          <template v-if="store.localServerEnabled">
            <option value="Greenhouse">Greenhouse (ATS)</option>
            <option value="Lever">Lever (ATS)</option>
            <option value="Ashby">Ashby (ATS)</option>
            <option value="We Work Remotely">We Work Remotely</option>
            <option value="Working Nomads">Working Nomads</option>
          </template>
        </select>
      </div>

      <!-- Selector de Frescura (< 24h / < 48h) -->
      <div class="filter-group">
        <label class="control-label" for="freshness-select">Frescura:</label>
        <select
          id="freshness-select"
          class="select-control"
          v-model="store.freshnessFilter"
        >
          <option value="all">Cualquier fecha</option>
          <option value="24h">Últimas 24h</option>
          <option value="48h">Últimas 48h</option>
        </select>
      </div>

      <!-- Selector de Modo de Idioma de Búsqueda -->
      <div class="filter-group">
        <label class="control-label" for="lang-mode-select">Idioma:</label>
        <select 
          id="lang-mode-select" 
          class="select-control" 
          v-model="store.languageMode"
        >
          <option value="todos_priorizar_es">🇪🇸 Priorizar Español</option>
          <option value="solo_es">🇪🇸 Solo Español</option>
          <option value="solo_en">🇬🇧 Solo Inglés</option>
        </select>
      </div>

      <!-- Selector de Afinidad Mínima -->
      <div class="filter-group">
        <label class="control-label" for="match-select">Afinidad:</label>
        <select 
          id="match-select" 
          class="select-control" 
          v-model.number="store.minMatchFilter"
        >
          <option :value="0">Cualquier afinidad</option>
          <option :value="50">&ge; 50% Afinidad</option>
          <option :value="70">&ge; 70% Afinidad (Top)</option>
          <option :value="85">&ge; 85% Match Exacto</option>
        </select>
      </div>
    </div>

    <!-- Pestañas de Estado & Exportación -->
    <div class="tabs-row">
      <nav class="tabs-nav">
        <button 
          class="tab-btn" 
          :class="{ active: store.activeTab === 'all' }"
          @click="store.activeTab = 'all'"
        >
          Todas las Ofertas
          <span class="badge-counter">{{ store.stats.totalAvailable }}</span>
        </button>

        <button 
          class="tab-btn" 
          :class="{ active: store.activeTab === 'saved' }"
          @click="store.activeTab = 'saved'"
        >
          ⭐ Guardadas
          <span class="badge-counter">{{ store.stats.totalSaved }}</span>
        </button>

        <button 
          class="tab-btn" 
          :class="{ active: store.activeTab === 'applied' }"
          @click="store.activeTab = 'applied'"
        >
          🚀 Postuladas
          <span class="badge-counter">{{ store.stats.totalApplied }}</span>
        </button>

        <button 
          class="tab-btn" 
          :class="{ active: store.activeTab === 'discarded' }"
          @click="store.activeTab = 'discarded'"
        >
          🗑️ Descartadas
        </button>
      </nav>

      <div style="display: flex; gap: 8px; align-items: center;">
        <button
          v-if="store.localServerEnabled"
          class="btn btn--primary btn--sm"
          :disabled="store.isPipelineRunning"
          @click="store.runLocalPipeline()"
          title="Ingestar ATS + Bolsas con filtro rápido < 24h y stack"
        >
          {{ store.isPipelineRunning ? '⏳ Ingestando...' : '🔄 Ingestar Ofertas (< 24h)' }}
        </button>

        <button 
          class="btn btn--outline btn--sm export-btn" 
          @click="exportFilteredJobs"
        :disabled="store.filteredJobs.length === 0"
        title="Descargar ofertas activas en formato JSON"
      >
        📥 Exportar JSON
      </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { useJobStore } from '../stores/jobStore.js';

const store = useJobStore();

function exportFilteredJobs() {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(store.filteredJobs, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `job_matcher_export_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  store.showToast('Archivo JSON exportado exitosamente.');
}
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.controls-card {
  @include card-surface;
  padding: $spacing-lg;
  margin-bottom: $spacing-xl;

  .search-row {
    display: flex;
    flex-direction: column;
    gap: $spacing-md;
    margin-bottom: $spacing-lg;

    @include breakpoint-lg {
      flex-direction: row;
      align-items: center;
    }

    .input-wrapper {
      flex: 1;
      position: relative;

      input {
        width: 100%;
        padding: 10px 14px 10px 38px;
        border: 1px solid $color-border;
        border-radius: $radius-sm;
        outline: none;
        font-size: 0.875rem;
        transition: border-color $transition-fast;

        &:focus {
          border-color: $color-primary;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
        }
      }

      .search-icon {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        color: $color-text-subtle;
        pointer-events: none;
      }
    }

    .filter-group {
      display: flex;
      align-items: center;
      gap: $spacing-xs;

      .control-label {
        font-size: 0.8125rem;
        font-weight: 600;
        color: $color-text-muted;
      }

      .select-control {
        padding: 9px 12px;
        border: 1px solid $color-border;
        border-radius: $radius-sm;
        background-color: $color-surface;
        font-size: 0.875rem;
        outline: none;
        min-width: 170px;

        &:focus {
          border-color: $color-primary;
        }
      }
    }
  }

  .tabs-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: $spacing-md;
    border-bottom: 1px solid $color-border;
    padding-bottom: 2px;

    .tabs-nav {
      display: flex;
      gap: $spacing-xs;
      overflow-x: auto;

      .tab-btn {
        padding: 8px 16px;
        background: none;
        border: none;
        border-bottom: 2px solid transparent;
        font-size: 0.875rem;
        font-weight: 600;
        color: $color-text-muted;
        cursor: pointer;
        white-space: nowrap;
        transition: all $transition-fast;

        &:hover {
          color: $color-text-main;
        }

        &.active {
          color: $color-primary;
          border-bottom-color: $color-primary;
        }

        .badge-counter {
          margin-left: 6px;
          padding: 2px 7px;
          border-radius: $radius-full;
          font-size: 0.75rem;
          background-color: $color-surface-alt;
          color: $color-text-main;
        }
      }
    }

    .export-btn {
      font-size: 0.8125rem;
    }
  }
}
</style>
