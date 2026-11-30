<template>
  <div class="app-layout">
    <HeaderBar />

    <main class="container main-content">
      <StatsDashboard />

      <SearchFilters />

      <!-- Estado de Carga -->
      <div v-if="store.isLoading" class="state-box">
        <div class="spinner spinner--primary"></div>
        <h3>Consultando bolsas de empleo en vivo...</h3>
        <p>Extrayendo y evaluando vacantes desde Get on Board (LATAM/ES), Remotive, RemoteOK y Arbeitnow.</p>
      </div>

      <!-- Estado Vacío -->
      <div v-else-if="store.filteredJobs.length === 0" class="state-box">
        <div class="empty-icon">🔎</div>
        <h3>No se encontraron vacantes con los filtros actuales</h3>
        <p>Prueba cambiando el modo de idioma, el término de búsqueda o disminuyendo el umbral de afinidad.</p>
      </div>

      <!-- Listado de Empleos -->
      <section v-else class="jobs-grid">
        <JobCard 
          v-for="job in store.filteredJobs" 
          :key="job.id" 
          :job="job" 
        />
      </section>
    </main>

    <!-- Modales y Drawers -->
    <JobDetailDrawer />
    <ConfigModal />
    <ToastNotify />
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useJobStore } from './stores/jobStore.js';
import HeaderBar from './components/HeaderBar.vue';
import StatsDashboard from './components/StatsDashboard.vue';
import SearchFilters from './components/SearchFilters.vue';
import JobCard from './components/JobCard.vue';
import JobDetailDrawer from './components/JobDetailDrawer.vue';
import ConfigModal from './components/ConfigModal.vue';
import ToastNotify from './components/ToastNotify.vue';

const store = useJobStore();

onMounted(async () => {
  if (store.localServerEnabled) {
    const synced = await store.syncFromLocalServer();
    if (synced && store.jobs.length > 0) return;
  }
  await store.loadJobs();
});
</script>

<style lang="scss" scoped>
@use './assets/styles/variables' as *;
@use './assets/styles/mixins' as *;

.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding-top: $spacing-md;
  padding-bottom: $spacing-2xl;
}

.jobs-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: $spacing-md;
  margin-bottom: $spacing-2xl;

  @include breakpoint-lg {
    grid-template-columns: repeat(2, 1fr);
  }
}

.state-box {
  @include card-surface;
  border-style: dashed;
  padding: 48px 24px;
  text-align: center;
  color: $color-text-muted;
  margin-bottom: $spacing-2xl;

  .empty-icon {
    font-size: 2.5rem;
    margin-bottom: $spacing-sm;
  }

  h3 {
    color: $color-text-main;
    font-size: 1.15rem;
    margin-bottom: 6px;
  }
}
</style>
