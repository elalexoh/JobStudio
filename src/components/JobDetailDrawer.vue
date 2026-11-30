<template>
  <div 
    v-if="store.isDrawerOpen && store.selectedJob" 
    class="drawer-backdrop" 
    @click.self="store.closeDrawer"
  >
    <aside class="drawer">
      <header class="drawer__header">
        <div>
          <div class="drawer__badges">
            <span 
              class="lang-badge" 
              :class="store.selectedJob.language === 'es' ? 'lang-badge--es' : 'lang-badge--en'"
            >
              {{ store.selectedJob.language === 'es' ? '🇪🇸 Oferta en Español' : '🇬🇧 English Offer' }}
            </span>
            <span class="match-pill high">
              {{ store.selectedJob.matchPercentage }}% Match de Afinidad
            </span>
          </div>

          <h2 class="drawer__title">{{ store.selectedJob.title }}</h2>
          <p class="drawer__subtitle">
            <strong>{{ store.selectedJob.company }}</strong> &bull; 📍 {{ store.selectedJob.location }} &bull; 💰 {{ store.selectedJob.salary }}
          </p>
        </div>

        <button class="btn btn--ghost close-btn" @click="store.closeDrawer" title="Cerrar">✕</button>
      </header>

      <!-- Pestañas de Navegación del Drawer -->
      <div class="drawer__nav">
        <button 
          class="nav-tab" 
          :class="{ active: currentTab === 'details' }"
          @click="currentTab = 'details'"
        >
          📄 Descripción &amp; Notas
        </button>

        <button 
          class="nav-tab" 
          :class="{ active: currentTab === 'assistant' }"
          @click="currentTab = 'assistant'"
        >
          🚀 Asistente de Postulación
        </button>
      </div>

      <div class="drawer__body">
        <!-- Pestaña 1: Detalles y Notas -->
        <div v-show="currentTab === 'details'">
          <div class="matched-section">
            <span class="matched-title">Habilidades Coincidentes:</span>
            <div class="skills-list">
              <span 
                v-for="skill in store.selectedJob.matchedSkills" 
                :key="skill" 
                class="skill-badge"
                :class="{ 'skill-badge--bonus': skill.includes('📍') }"
              >
                ✓ {{ skill }}
              </span>
            </div>
          </div>

          <!-- Panel de Análisis IA v2 (Solo en Modo Local) -->
          <div v-if="store.localServerEnabled && (store.selectedJob.gemmaAnalysis || store.selectedJob.id)" class="gemma-panel" style="margin: 12px 0; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong>🤖 Análisis IA ({{ store.selectedJob.state || 'Scraped' }})</strong>
              <select
                v-if="store.selectedJob.id"
                :value="store.selectedJob.state || 'Scraped'"
                @change="store.updatePipelineState(store.selectedJob, $event.target.value)"
                style="padding: 4px 8px; border-radius: 6px; border: 1px solid #94a3b8;"
              >
                <option value="Scraped">Scraped</option>
                <option value="Scored_by_Gemma">Evaluada por IA</option>
                <option value="CV_Adapted">CV_Adapted</option>
                <option value="Applied">Applied</option>
                <option value="Outreach_Sent">Outreach_Sent</option>
                <option value="Interview">Interview</option>
                <option value="Discarded">Discarded</option>
              </select>
            </div>

            <p v-if="store.selectedJob.gemmaAnalysis?.remote_verdict" style="margin: 4px 0; font-size: 0.85rem;">
              <strong>Veredicto Remoto:</strong> {{ store.selectedJob.gemmaAnalysis.remote_verdict }}
            </p>
            <p v-if="store.selectedJob.gemmaAnalysis?.red_flags?.length" style="margin: 4px 0; font-size: 0.85rem; color: #b91c1c;">
              <strong>⚠️ Red Flags:</strong> {{ store.selectedJob.gemmaAnalysis.red_flags.join(' | ') }}
            </p>
            <p v-if="store.selectedJob.gemmaAnalysis?.missing_keywords?.length" style="margin: 4px 0; font-size: 0.85rem; color: #b45309;">
              <strong>Keywords faltantes:</strong> {{ store.selectedJob.gemmaAnalysis.missing_keywords.join(', ') }}
            </p>

            <!-- Feedback en vivo de IA / Errores -->
            <div v-if="store.isEvaluatingGemma" style="margin: 8px 0; padding: 8px 10px; border-radius: 6px; background: #eff6ff; border: 1px solid #93c5fd; color: #1e40af; font-size: 0.85rem;">
              <strong>⏳ {{ store.gemmaStatusText }}</strong> ({{ store.gemmaElapsedSec }}s)
            </div>
            <div v-else-if="store.selectedJob.llmError" style="margin: 8px 0; padding: 8px 10px; border-radius: 6px; background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; font-size: 0.85rem;">
              <strong>❌ Error de IA:</strong> {{ store.selectedJob.llmError }}
            </div>
            <div v-else-if="store.selectedJob.pdfError" style="margin: 8px 0; padding: 8px 10px; border-radius: 6px; background: #fffbeb; border: 1px solid #fcd34d; color: #92400e; font-size: 0.85rem;">
              <strong>⚠️ Error compilando PDF:</strong> {{ store.selectedJob.pdfError }}
            </div>

            <div v-if="store.selectedJob.gemmaAnalysis?.outreach_pitch_3_lines" style="margin-top: 8px;">
              <strong style="font-size: 0.85rem;">✉️ Outreach Pitch (3 líneas):</strong>
              <pre style="white-space: pre-wrap; font-family: inherit; font-size: 0.82rem; background: #fff; padding: 8px; border-radius: 6px; border: 1px solid #e2e8f0; margin: 4px 0;">{{ store.selectedJob.gemmaAnalysis.outreach_pitch_3_lines }}</pre>
            </div>

            <details v-if="store.selectedJob.gemmaDebug" style="margin-top: 8px; font-size: 0.8rem;">
              <summary style="cursor: pointer; color: #475569; font-weight: 600;">🔍 Ver comunicación completa con IA (Prompt y Respuesta)</summary>
              <div style="margin-top: 6px; background: #0f172a; color: #e2e8f0; padding: 8px; border-radius: 6px; max-height: 260px; overflow: auto;">
                <div><strong>Modelo:</strong> {{ store.selectedJob.gemmaDebug.model }} @ {{ store.selectedJob.gemmaDebug.endpoint }}</div>
                <div style="margin-top: 6px; color: #93c5fd;"><strong>--- PROMPT ENVIADO ---</strong></div>
                <pre style="white-space: pre-wrap; font-size: 0.75rem; margin: 2px 0 8px 0;">{{ store.selectedJob.gemmaDebug.prompt }}</pre>
                <div style="color: #86efac;"><strong>--- RESPUESTA CRUDA DE IA ---</strong></div>
                <pre style="white-space: pre-wrap; font-size: 0.75rem; margin: 2px 0 0 0;">{{ store.selectedJob.gemmaDebug.rawResponse || '(Sin respuesta)' }}</pre>
              </div>
            </details>

            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px;">
              <button
                v-if="store.selectedJob.id"
                type="button"
                class="btn btn--primary btn--sm"
                :disabled="store.isEvaluatingGemma"
                @click="store.evaluateJobWithGemma(store.selectedJob)"
              >
                {{ store.isEvaluatingGemma ? '⏳ Evaluando con IA...' : '🤖 Evaluar y Adaptar con IA' }}
              </button>
              <template v-if="store.selectedJob.cvPdfPaths?.es || store.selectedJob.cvPdfPaths?.en">
                <a
                  v-if="store.selectedJob.cvPdfPaths?.es"
                  :href="store.selectedJob.cvPdfPaths.es"
                  target="_blank"
                  class="btn btn--primary btn--sm"
                >
                  📄 CV Español (PDF)
                </a>
                <a
                  v-if="store.selectedJob.cvPdfPaths?.en"
                  :href="store.selectedJob.cvPdfPaths.en"
                  target="_blank"
                  class="btn btn--primary btn--sm"
                >
                  📄 CV English (PDF)
                </a>
              </template>
              <a
                v-else-if="store.selectedJob.cvPdfPath"
                :href="store.selectedJob.cvPdfPath"
                target="_blank"
                class="btn btn--primary btn--sm"
              >
                📄 Descargar CV PDF Adaptado
              </a>
              <button
                v-else-if="store.selectedJob.id"
                type="button"
                class="btn btn--outline btn--sm"
                @click="store.compileJobCv(store.selectedJob)"
              >
                ⚙️ Compilar CV PDF (ES / EN)
              </button>
              <a
                :href="buildLinkedInSearchUrl(store.selectedJob.company)"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn--outline btn--sm"
              >
                🔍 Buscar Tech Lead / Recruiter
              </a>
            </div>
          </div>

          <h3 class="section-heading">Descripción de la Vacante</h3>
          <div class="job-desc-box" v-html="store.selectedJob.description || 'Sin descripción detallada disponible.'"></div>

          <div class="notes-box">
            <label for="drawer-notes">📝 Bitácora &amp; Notas de Seguimiento (Guardado Local)</label>
            <textarea 
              id="drawer-notes"
              v-model="notesModel" 
              placeholder="Apunta detalles aquí: fecha de postulación, contacto con reclutador o propuesta económica..."
              @input="handleNotesInput"
            ></textarea>
          </div>
        </div>

        <!-- Pestaña 2: Asistente de Postulación -->
        <div v-show="currentTab === 'assistant'">
          <ApplicationAssistant :job="store.selectedJob" />
        </div>
      </div>

      <footer class="drawer__footer">
        <button 
          class="btn"
          :class="store.isApplied(store.selectedJob) ? 'btn--success' : 'btn--outline'"
          @click="store.toggleApplied(store.selectedJob)"
        >
          {{ store.isApplied(store.selectedJob) ? '✓ Postulada (Desmarcar)' : 'Marcar como Postulada' }}
        </button>

        <a 
          :href="store.selectedJob.url" 
          target="_blank" 
          rel="noopener noreferrer" 
          class="btn btn--primary"
        >
          Abrir Oferta &amp; Postular &rarr;
        </a>
      </footer>
    </aside>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useJobStore } from '../stores/jobStore.js';
import ApplicationAssistant from './ApplicationAssistant.vue';

const store = useJobStore();
const currentTab = ref('details'); // 'details' | 'assistant'
const notesModel = ref('');

watch(
  () => store.selectedJob,
  (job) => {
    if (job) {
      notesModel.value = store.getJobNotes(job);
      currentTab.value = 'details';
    }
  },
  { immediate: true }
);

function handleNotesInput() {
  if (store.selectedJob) {
    store.updateNotes(store.selectedJob, notesModel.value);
  }
}

function buildLinkedInSearchUrl(company = '') {
  const query = `site:linkedin.com/in "${company}" ("Tech Lead" OR "Engineering Manager" OR "Recruiter")`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.drawer-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.65);
  backdrop-filter: blur(4px);
  z-index: 100;
  display: flex;
  justify-content: flex-end;
}

.drawer {
  background-color: $color-surface;
  width: 100%;
  max-width: 680px;
  height: 100%;
  box-shadow: $shadow-xl;
  display: flex;
  flex-direction: column;
  animation: slideIn 220ms ease-out;

  &__header {
    padding: $spacing-lg;
    border-bottom: 1px solid $color-border;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: $spacing-md;

    .drawer__badges {
      display: flex;
      gap: 6px;
      margin-bottom: $spacing-xs;
      flex-wrap: wrap;

      .lang-badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: $radius-full;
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
        padding: 2px 8px;
        border-radius: $radius-full;
        background-color: $color-success-light;
        color: $color-success;
      }
    }

    .drawer__title {
      font-size: 1.25rem;
      font-weight: 700;
      color: $color-text-main;
      margin-top: 4px;
      line-height: 1.3;
    }

    .drawer__subtitle {
      color: $color-text-muted;
      font-size: 0.875rem;
      margin-top: 4px;
    }

    .close-btn {
      font-size: 1.25rem;
      padding: 6px 12px;
    }
  }

  &__nav {
    display: flex;
    background-color: $color-surface-alt;
    border-bottom: 1px solid $color-border;
    padding: 0 $spacing-lg;

    .nav-tab {
      padding: 10px 16px;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      font-size: 0.875rem;
      font-weight: 600;
      color: $color-text-muted;
      cursor: pointer;
      transition: all $transition-fast;

      &:hover {
        color: $color-text-main;
      }

      &.active {
        color: $color-primary;
        border-bottom-color: $color-primary;
        background-color: $color-surface;
      }
    }
  }

  &__body {
    padding: $spacing-lg;
    overflow-y: auto;
    flex: 1;

    .matched-section {
      margin-bottom: $spacing-md;

      .matched-title {
        display: block;
        font-size: 0.8125rem;
        font-weight: 600;
        color: $color-text-muted;
        margin-bottom: 6px;
      }

      .skills-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;

        .skill-badge {
          font-size: 0.775rem;
          font-weight: 600;
          padding: 3px 9px;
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
      }
    }

    .section-heading {
      font-size: 0.95rem;
      font-weight: 700;
      margin-top: $spacing-lg;
      margin-bottom: $spacing-sm;
      color: $color-text-main;
    }

    .job-desc-box {
      background-color: $color-surface-alt;
      padding: $spacing-md;
      border-radius: $radius-sm;
      font-size: 0.875rem;
      line-height: 1.6;
      white-space: pre-line;
      max-height: 380px;
      overflow-y: auto;
      border: 1px solid $color-border;
    }

    .notes-box {
      margin-top: $spacing-xl;

      label {
        display: block;
        font-weight: 600;
        font-size: 0.875rem;
        color: $color-text-main;
        margin-bottom: 6px;
      }

      textarea {
        width: 100%;
        padding: 10px;
        border: 1px solid $color-border;
        border-radius: $radius-sm;
        min-height: 90px;
        resize: vertical;
        font-size: 0.875rem;
        outline: none;

        &:focus {
          border-color: $color-primary;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
        }
      }
    }
  }

  &__footer {
    padding: $spacing-md $spacing-lg;
    border-top: 1px solid $color-border;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $spacing-md;
  }
}

@keyframes slideIn {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}
</style>
