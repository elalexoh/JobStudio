<template>
  <article 
    class="job-card"
    :class="{
      'job-card--high-match': job.matchPercentage >= 75,
      'job-card--medium-match': job.matchPercentage >= 50 && job.matchPercentage < 75
    }"
  >
    <div class="job-card__body">
      <div class="job-card__header">
        <div class="badges-left">
          <!-- Badge de Idioma -->
          <span 
            class="lang-badge" 
            :class="job.language === 'es' ? 'lang-badge--es' : 'lang-badge--en'"
          >
            {{ job.language === 'es' ? '🇪🇸 Español' : '🇬🇧 English' }}
          </span>

          <!-- Pill de Porcentaje de Afinidad -->
          <span 
            class="match-pill" 
            :class="{
              high: job.matchPercentage >= 75,
              medium: job.matchPercentage >= 50 && job.matchPercentage < 75,
              base: job.matchPercentage < 50
            }"
          >
            {{ job.matchPercentage }}% Match
          </span>

          <span v-if="job.isVenezuela" class="geo-badge geo-badge--ve">
            🇻🇪 Venezuela
          </span>
          <span v-else-if="job.isRemote" class="geo-badge geo-badge--remote">
            🌍 Remoto
          </span>
        </div>

        <div class="actions-quick">
          <button 
            class="btn btn--ghost btn--sm" 
            :title="store.isSaved(job) ? 'Quitar de guardadas' : 'Guardar en favoritas'"
            @click="store.toggleSave(job)"
          >
            {{ store.isSaved(job) ? '⭐ Guardada' : '☆ Guardar' }}
          </button>
          <button 
            class="btn btn--ghost btn--sm" 
            title="Descartar esta vacante"
            @click="store.discardJob(job)"
          >
            ✕
          </button>
        </div>
      </div>

      <h2 class="job-card__title">
        <a :href="job.url" target="_blank" rel="noopener noreferrer" class="job-title-link">
          {{ job.title }}
        </a>
      </h2>

      <div class="job-card__company-row">
        <span class="company-name">{{ job.company }}</span>
        <span class="meta-bullet">&bull;</span>
        <span>📍 {{ job.location }}</span>
        <span class="meta-bullet">&bull;</span>
        <span>💰 {{ job.salary }}</span>
      </div>

      <!-- Badges de Habilidades Coincidentes -->
      <div class="job-card__skills">
        <span 
          v-for="skill in job.matchedSkills" 
          :key="skill"
          class="skill-badge"
          :class="{ 'skill-badge--bonus': skill.includes('📍') }"
        >
          {{ skill }}
        </span>
        <span 
          v-for="tag in (job.tags || []).slice(0, 3)" 
          :key="tag" 
          class="tag-badge"
        >
          #{{ tag }}
        </span>
      </div>
    </div>

    <div class="job-card__footer">
      <span class="source-tag">Vía {{ job.source }}</span>

      <div class="actions-group">
        <a 
          :href="job.url" 
          target="_blank" 
          rel="noopener noreferrer" 
          class="btn btn--outline btn--sm"
          title="Abrir vacante en portal original"
        >
          🔗 Abrir ↗
        </a>

        <button class="btn btn--outline btn--sm" @click="store.openDrawer(job)">
          Detalles &amp; Notas
        </button>

        <button 
          class="btn btn--sm"
          :class="store.isApplied(job) ? 'btn--success' : 'btn--primary'"
          @click="store.toggleApplied(job)"
        >
          {{ store.isApplied(job) ? '✓ Postulada' : 'Marcar' }}
        </button>
      </div>
    </div>
  </article>
</template>

<script setup>
import { useJobStore } from '../stores/jobStore.js';

const props = defineProps({
  job: {
    type: Object,
    required: true
  }
});

const store = useJobStore();
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.job-card {
  @include card-surface;
  padding: $spacing-lg;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-left: 4px solid $color-primary;

  &--high-match {
    border-left-color: $color-success;
  }

  &--medium-match {
    border-left-color: $color-accent;
  }

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $spacing-md;
    margin-bottom: $spacing-sm;

    .badges-left {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .lang-badge {
      font-size: 0.7rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: $radius-full;
      text-transform: uppercase;
      letter-spacing: 0.03em;

      &--es {
        background-color: $color-lang-es-bg;
        color: $color-lang-es;
        border: 1px solid rgba(234, 88, 12, 0.2);
      }
      &--en {
        background-color: $color-lang-en-bg;
        color: $color-lang-en;
        border: 1px solid rgba(79, 70, 229, 0.2);
      }
    }

    .match-pill {
      font-size: 0.725rem;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: $radius-full;
      text-transform: uppercase;
      letter-spacing: 0.04em;

      &.high {
        background-color: $color-success-light;
        color: $color-success;
      }
      &.medium {
        background-color: #e0f2fe;
        color: #0284c7;
      }
      &.base {
        background-color: $color-surface-alt;
        color: $color-text-muted;
      }
    }

    .geo-badge {
      font-size: 0.7rem;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: $radius-full;

      &--ve {
        background-color: #fef3c7;
        color: #92400e;
        border: 1px solid #fde68a;
      }

      &--remote {
        background-color: #ecfdf5;
        color: #065f46;
        border: 1px solid #a7f3d0;
      }
    }

    .actions-quick {
      display: flex;
      gap: 4px;
    }
  }

  &__title {
    font-size: 1.15rem;
    font-weight: 700;
    color: $color-text-main;
    margin-bottom: $spacing-xs;
    line-height: 1.35;

    .job-title-link {
      color: inherit;
      text-decoration: none;
      transition: color $transition-fast;

      &:hover {
        color: $color-primary;
      }
    }
  }

  &__company-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: $spacing-sm;
    color: $color-text-muted;
    font-size: 0.875rem;
    margin-bottom: $spacing-md;

    .company-name {
      font-weight: 600;
      color: $color-text-main;
    }

    .meta-bullet {
      color: $color-border;
    }
  }

  &__skills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: $spacing-md;

    .skill-badge {
      font-size: 0.75rem;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: $radius-sm;
      background-color: #f0fdf4;
      color: #166534;
      border: 1px solid #bbf7d0;

      &--bonus {
        background-color: #fef3c7;
        color: #92400e;
        border-color: #fde68a;
      }
    }

    .tag-badge {
      font-size: 0.75rem;
      padding: 3px 8px;
      border-radius: $radius-sm;
      background-color: $color-surface-alt;
      color: $color-text-muted;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: $spacing-md;
    border-top: 1px solid $color-border;
    gap: $spacing-sm;

    .source-tag {
      font-size: 0.75rem;
      color: $color-text-subtle;
      font-weight: 500;
    }

    .actions-group {
      display: flex;
      gap: 6px;
    }
  }
}
</style>
