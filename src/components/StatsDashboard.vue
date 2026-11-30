<template>
  <section class="stats-grid">
    <div class="stat-card">
      <div class="stat-card__icon">🎯</div>
      <div class="stat-card__info">
        <div class="stat-value">{{ store.stats.totalAvailable }}</div>
        <div class="stat-label">Vacantes Compatibles</div>
      </div>
    </div>

    <div class="stat-card">
      <div class="stat-card__icon spanish">🇪🇸</div>
      <div class="stat-card__info">
        <div class="stat-value">{{ store.stats.spanishCount }}</div>
        <div class="stat-label">En Español / LATAM</div>
      </div>
    </div>

    <div class="stat-card">
      <div class="stat-card__icon success">🔥</div>
      <div class="stat-card__info">
        <div class="stat-value">{{ store.stats.highMatches }}</div>
        <div class="stat-label">Alta Afinidad (&ge; 75%)</div>
      </div>
    </div>

    <div class="stat-card">
      <div class="stat-card__icon accent">⭐</div>
      <div class="stat-card__info">
        <div class="stat-value">{{ store.stats.totalSaved }}</div>
        <div class="stat-label">Favoritas Guardadas</div>
      </div>
    </div>

    <div class="stat-card">
      <div class="stat-card__icon warning">🚀</div>
      <div class="stat-card__info">
        <div class="stat-value">{{ store.stats.totalApplied }}</div>
        <div class="stat-label">Postuladas</div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { useJobStore } from '../stores/jobStore.js';

const store = useJobStore();
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: $spacing-md;
  margin-top: -$spacing-xl;
  margin-bottom: $spacing-lg;

  @include breakpoint-md {
    grid-template-columns: repeat(3, 1fr);
  }

  @include breakpoint-lg {
    grid-template-columns: repeat(5, 1fr);
  }

  .stat-card {
    @include card-surface;
    padding: $spacing-md;
    display: flex;
    align-items: center;
    gap: $spacing-md;

    &__icon {
      width: 44px;
      height: 44px;
      border-radius: $radius-md;
      @include flex-center;
      font-size: 1.25rem;
      background-color: $color-primary-light;
      color: $color-primary;

      &.spanish {
        background-color: $color-lang-es-bg;
        color: $color-lang-es;
      }
      &.success {
        background-color: $color-success-light;
        color: $color-success;
      }
      &.accent {
        background-color: #f0fdfa;
        color: $color-accent;
      }
      &.warning {
        background-color: $color-warning-light;
        color: $color-warning;
      }
    }

    &__info {
      .stat-value {
        font-size: 1.35rem;
        font-weight: 700;
        color: $color-text-main;
        line-height: 1.2;
      }
      .stat-label {
        font-size: 0.775rem;
        color: $color-text-muted;
      }
    }
  }
}
</style>
