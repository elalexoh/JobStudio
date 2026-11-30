<template>
  <div class="assistant-wrapper">
    <!-- Barra de Ajuste de Empresa Destinataria -->
    <div class="company-target-bar">
      <label for="company-input">🏢 Empresa a la que postulas:</label>
      <input 
        id="company-input"
        type="text" 
        v-model="companyInput" 
        placeholder="Nombre de la empresa (ej. PoderJudicialVirtual.com)..."
        @input="handleCompanyChange"
      >
      <span class="company-tip">Sincroniza los textos en tiempo real</span>
    </div>

    <!-- Kit de Copiado Rápido 1-Click -->
    <section class="assistant-card">
      <div class="card-header">
        <h3>⚡ Kit de Datos de Contacto (1-Click Auto-Fill)</h3>
        <span class="badge-helper">Listo para formularios</span>
      </div>
      <p class="section-desc">Copia tus datos con un solo clic para rellenar formularios de empleo sin errores.</p>

      <div v-if="!profile.hasAnyField" class="empty-profile-notice">
        <span>Aún no has configurado tus datos de contacto en este navegador.</span>
        <button type="button" class="btn btn--outline btn--sm" @click="store.openConfigModal">
          ⚙️ Configurar mi perfil
        </button>
      </div>

      <button 
        type="button" 
        class="btn btn--primary btn-full"
        :disabled="!profile.hasAnyField"
        @click="copyFullKit"
      >
        📋 Copiar Todo el Bloque de Contacto (1-Click)
      </button>

      <!-- Botones individuales -->
      <div class="quick-copy-grid">
        <button type="button" class="btn btn--outline btn--sm" :disabled="!profile.portfolioUrl" @click="copyField(profile.portfolioUrl, 'Portafolio')">
          🌐 Portafolio
        </button>
        <button type="button" class="btn btn--outline btn--sm" :disabled="!profile.githubUrl" @click="copyField(profile.githubUrl, 'GitHub')">
          🐙 GitHub
        </button>
        <button type="button" class="btn btn--outline btn--sm" :disabled="!profile.linkedinUrl" @click="copyField(profile.linkedinUrl, 'LinkedIn')">
          💼 LinkedIn
        </button>
        <button type="button" class="btn btn--outline btn--sm" :disabled="!profile.email" @click="copyField(profile.email, 'Email')">
          ✉️ Email
        </button>
      </div>
    </section>

    <!-- Pregunta Específica de Screening: ¿Por qué te interesa trabajar en [Empresa]? -->
    <section class="assistant-card question-card">
      <div class="card-header">
        <div class="title-with-badge">
          <span class="question-pill">Pregunta de Selección</span>
          <h3>¿Por qué te interesa trabajar en {{ displayCompanyName }}?</h3>
        </div>

        <!-- Selector de Tamaño para evitar límites de maxlength -->
        <div class="size-presets">
          <button 
            type="button" 
            class="size-btn"
            :class="{ active: questionPreset === 'micro' }"
            @click="setQuestionPreset('micro')"
            title="Límite estricto < 200 caracteres"
          >
            Breve (&lt; 200 car.)
          </button>
          <button 
            type="button" 
            class="size-btn"
            :class="{ active: questionPreset === 'short' }"
            @click="setQuestionPreset('short')"
            title="Límite estándar < 300 caracteres"
          >
            Medio (~280 car.)
          </button>
          <button 
            type="button" 
            class="size-btn"
            :class="{ active: questionPreset === 'standard' }"
            @click="setQuestionPreset('standard')"
            title="Extendido < 500 caracteres"
          >
            Largo (~450 car.)
          </button>
        </div>
      </div>
      <p class="section-desc">Si el campo de Get on Board no te deja pegar, usa la opción <strong>Breve (&lt; 200 car.)</strong> para evitar que exceda el límite del formulario.</p>

      <div class="letter-container">
        <textarea 
          ref="questionTextareaRef"
          v-model="editableInterestReason" 
          rows="4"
          placeholder="Generando respuesta de interés..."
        ></textarea>
      </div>

      <div class="card-footer">
        <span class="char-counter-mini"><strong>{{ editableInterestReason.length }}</strong> caracteres</span>
        <div style="display: flex; gap: 6px;">
          <button 
            type="button" 
            class="btn btn--ghost btn--sm"
            @click="selectQuestionText"
            title="Seleccionar todo el texto para copiar con Ctrl+C"
          >
            🔍 Seleccionar
          </button>
          <button 
            type="button" 
            class="btn btn--outline btn--sm"
            @click="copyInterestReason"
          >
            📋 Copiar Respuesta
          </button>
        </div>
      </div>
    </section>

    <!-- Generador de Carta de Presentación Calibrada -->
    <section class="assistant-card">
      <div class="card-header">
        <div>
          <h3>✉️ Carta de Presentación / Pitch Adaptado</h3>
          <p class="section-desc" style="margin: 2px 0 0 0;">Calibrada para los requisitos de longitud de cada plataforma.</p>
        </div>

        <div class="lang-switch">
          <button 
            type="button" 
            class="lang-pill"
            :class="{ active: currentLang === 'es' }"
            @click="switchLang('es')"
          >
            🇪🇸 ES
          </button>
          <button 
            type="button" 
            class="lang-pill"
            :class="{ active: currentLang === 'en' }"
            @click="switchLang('en')"
          >
            🇬🇧 EN
          </button>
        </div>
      </div>

      <!-- Selector de Formato de Longitud -->
      <div class="format-selector-row">
        <label for="format-select">Formato &amp; Límites:</label>
        <select id="format-select" v-model="selectedFormat" @change="handleFormatChange">
          <option value="getonbrd">🎯 Get on Board (Calibrado ~650 caracteres)</option>
          <option value="short">⚡ Pitch Corto / LinkedIn (&lt; 450 caracteres)</option>
          <option value="full">📄 Carta Completa / Email formal</option>
        </select>
      </div>

      <!-- Barra de Estado del Contador de Caracteres -->
      <div class="char-counter-bar">
        <div class="char-info">
          <span class="char-count" :class="charStatusClass">
            <strong>{{ editableLetter.length }}</strong> / {{ activeLimit.max }} caracteres
          </span>
          <span class="char-range">Rango permitido: {{ activeLimit.min }} - {{ activeLimit.max }}</span>
        </div>

        <!-- Badge de Validación -->
        <span class="status-badge" :class="charStatusClass">
          <span v-if="editableLetter.length < activeLimit.min">⚠️ Mínimo {{ activeLimit.min }} caracteres</span>
          <span v-else-if="editableLetter.length > activeLimit.max">⛔ Excede el límite por {{ editableLetter.length - activeLimit.max }}</span>
          <span v-else>✓ Longitud perfecta para {{ activeLimit.name }}</span>
        </span>
      </div>

      <!-- Editor de Carta -->
      <div class="letter-container">
        <textarea 
          ref="letterTextareaRef"
          v-model="editableLetter" 
          rows="12"
          placeholder="Generando carta de presentación..."
        ></textarea>
      </div>

      <div class="card-footer">
        <div style="display: flex; gap: 6px;">
          <button 
            type="button" 
            class="btn btn--ghost btn--sm"
            @click="regenerateLetter"
          >
            🔄 Regenerar
          </button>
          <button 
            type="button" 
            class="btn btn--ghost btn--sm"
            @click="selectLetterText"
            title="Seleccionar todo el texto para copiar con Ctrl+C"
          >
            🔍 Seleccionar
          </button>
        </div>

        <button 
          type="button" 
          class="btn btn--success"
          :disabled="editableLetter.length > activeLimit.max"
          @click="copyLetter"
        >
          📋 Copiar Carta ({{ editableLetter.length }} car.)
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { buildProfileKit } from '../constants/profileKit.js';
import { 
  generateCoverLetter, 
  generateInterestReason, 
  sanitizeCompanyName,
  SERVICE_LIMITS 
} from '../services/coverLetterGenerator.js';
import { copyToClipboard } from '../services/clipboardHelper.js';
import { useJobStore } from '../stores/jobStore.js';

const props = defineProps({
  job: {
    type: Object,
    required: true
  }
});

const store = useJobStore();
const profile = computed(() => buildProfileKit(store.config));

const selectedFormat = ref('getonbrd');
const questionPreset = ref('micro'); // Por defecto 'micro' (< 200 caracteres) para máxima compatibilidad con inputs
const currentLang = ref(props.job.language || 'es');
const companyInput = ref(props.job.company || '');
const editableLetter = ref('');
const editableInterestReason = ref('');

const letterTextareaRef = ref(null);
const questionTextareaRef = ref(null);

const displayCompanyName = computed(() => {
  return sanitizeCompanyName(companyInput.value, currentLang.value === 'es');
});

const activeLimit = computed(() => {
  return SERVICE_LIMITS[selectedFormat.value] || SERVICE_LIMITS.getonbrd;
});

const charStatusClass = computed(() => {
  const len = editableLetter.value.length;
  const { min, max } = activeLimit.value;
  if (len < min) return 'status--warning';
  if (len > max) return 'status--danger';
  return 'status--success';
});

function updateTexts() {
  editableLetter.value = generateCoverLetter(
    { ...props.job, language: currentLang.value },
    selectedFormat.value,
    companyInput.value,
    profile.value
  );
  editableInterestReason.value = generateInterestReason(
    { ...props.job, language: currentLang.value },
    companyInput.value,
    questionPreset.value
  );
}

function setQuestionPreset(preset) {
  questionPreset.value = preset;
  editableInterestReason.value = generateInterestReason(
    { ...props.job, language: currentLang.value },
    companyInput.value,
    preset
  );
  store.showToast(`Respuesta ajustada a ${editableInterestReason.value.length} caracteres.`);
}

watch(
  () => props.job,
  (newJob) => {
    if (newJob) {
      currentLang.value = newJob.language || 'es';
      selectedFormat.value = 'getonbrd';
      companyInput.value = (newJob.company && !newJob.company.toLowerCase().includes('get on board')) 
        ? newJob.company 
        : '';
      updateTexts();
    }
  },
  { immediate: true }
);

function switchLang(lang) {
  currentLang.value = lang;
  updateTexts();
}

function handleCompanyChange() {
  updateTexts();
}

function handleFormatChange() {
  editableLetter.value = generateCoverLetter(
    { ...props.job, language: currentLang.value },
    selectedFormat.value,
    companyInput.value,
    profile.value
  );
}

function selectLetterText() {
  if (letterTextareaRef.value) {
    letterTextareaRef.value.focus();
    letterTextareaRef.value.select();
    store.showToast('Texto seleccionado. Presiona Ctrl + C para copiar.');
  }
}

function selectQuestionText() {
  if (questionTextareaRef.value) {
    questionTextareaRef.value.focus();
    questionTextareaRef.value.select();
    store.showToast('Texto seleccionado. Presiona Ctrl + C para copiar.');
  }
}

function regenerateLetter() {
  updateTexts();
  store.showToast('Textos regenerados.');
}

async function copyFullKit() {
  if (!profile.value.hasAnyField) {
    store.showToast('Completa tu perfil en ⚙️ Filtros & Pesos para copiar tus datos.');
    return;
  }
  const ok = await copyToClipboard(profile.value.formattedBlock);
  if (ok) {
    store.showToast('📋 ¡Bloque de contacto copiado al portapapeles!');
  }
}

async function copyField(value, fieldName) {
  if (!value) {
    store.showToast(`Agrega tu ${fieldName} en ⚙️ Filtros & Pesos primero.`);
    return;
  }
  const ok = await copyToClipboard(value);
  if (ok) {
    store.showToast(`✓ ${fieldName} copiado.`);
  }
}

async function copyLetter() {
  if (editableLetter.value.length > activeLimit.value.max) {
    store.showToast('⚠️ La carta supera el límite máximo permitido para este servicio.');
    return;
  }
  const ok = await copyToClipboard(editableLetter.value);
  if (letterTextareaRef.value) {
    letterTextareaRef.value.focus();
    letterTextareaRef.value.select();
  }
  if (ok) {
    store.showToast(`✉️ ¡Carta copiada al portapapeles! (${editableLetter.value.length} car.)`);
  } else {
    store.showToast('Texto seleccionado. Presiona Ctrl + C para copiar.');
  }
}

async function copyInterestReason() {
  const ok = await copyToClipboard(editableInterestReason.value);
  if (questionTextareaRef.value) {
    questionTextareaRef.value.focus();
    questionTextareaRef.value.select();
  }
  if (ok) {
    store.showToast(`✓ Respuesta copiada al portapapeles (${editableInterestReason.value.length} car.).`);
  } else {
    store.showToast('Texto seleccionado. Presiona Ctrl + C para copiar.');
  }
}
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.assistant-wrapper {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.empty-profile-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-sm;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: $spacing-sm;
  border-radius: $radius-sm;
  background-color: #f8fafc;
  border: 1px dashed $color-border;
  font-size: 0.8125rem;
  color: $color-text-muted;
}

.company-target-bar {
  background-color: #ffffff;
  border: 1px solid $color-border;
  border-radius: $radius-md;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  box-shadow: $shadow-sm;

  label {
    font-size: 0.8125rem;
    font-weight: 700;
    color: $color-text-main;
    white-space: nowrap;
  }

  input {
    flex: 1;
    min-width: 200px;
    padding: 6px 10px;
    border: 1px solid $color-border;
    border-radius: $radius-sm;
    font-size: 0.85rem;
    font-weight: 600;
    outline: none;
    color: $color-primary;

    &:focus {
      border-color: $color-primary;
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15);
    }
  }

  .company-tip {
    font-size: 0.725rem;
    color: $color-text-subtle;
  }
}

.assistant-card {
  background-color: $color-surface-alt;
  border: 1px solid $color-border;
  border-radius: $radius-md;
  padding: $spacing-md;

  &.question-card {
    border-left: 4px solid $color-accent;
    background-color: #f0fdfa;

    .title-with-badge {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .question-pill {
      font-size: 0.675rem;
      font-weight: 700;
      text-transform: uppercase;
      background-color: rgba(6, 182, 212, 0.15);
      color: #0e7490;
      padding: 2px 8px;
      border-radius: $radius-full;
      display: inline-block;
      width: fit-content;
    }

    h3 {
      font-size: 0.95rem;
      font-weight: 700;
      color: #0f172a;
    }

    .size-presets {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;

      .size-btn {
        background-color: #ffffff;
        border: 1px solid $color-border;
        font-size: 0.725rem;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: $radius-sm;
        cursor: pointer;
        color: $color-text-muted;
        transition: all $transition-fast;

        &:hover {
          color: $color-text-main;
        }

        &.active {
          background-color: $color-accent;
          color: #ffffff;
          border-color: $color-accent;
        }
      }
    }

    .char-counter-mini {
      font-size: 0.775rem;
      color: $color-text-muted;
    }
  }

  .card-header {
    @include flex-between;
    gap: $spacing-sm;
    margin-bottom: 4px;

    h3 {
      font-size: 0.95rem;
      font-weight: 700;
      color: $color-text-main;
      margin: 0;
    }

    .badge-helper {
      font-size: 0.725rem;
      font-weight: 600;
      background-color: $color-primary-light;
      color: $color-primary;
      padding: 2px 8px;
      border-radius: $radius-full;
    }

    .lang-switch {
      display: flex;
      gap: 4px;

      .lang-pill {
        border: 1px solid $color-border;
        background-color: $color-surface;
        padding: 3px 8px;
        border-radius: $radius-sm;
        font-size: 0.725rem;
        font-weight: 600;
        cursor: pointer;
        color: $color-text-muted;
        transition: all $transition-fast;

        &.active {
          background-color: $color-primary;
          color: #ffffff;
          border-color: $color-primary;
        }
      }
    }
  }

  .section-desc {
    font-size: 0.8125rem;
    color: $color-text-muted;
    margin-bottom: $spacing-md;
  }

  .btn-full {
    width: 100%;
    margin-bottom: $spacing-sm;
  }

  .quick-copy-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;

    @include breakpoint-sm {
      grid-template-columns: repeat(4, 1fr);
    }
  }

  .format-selector-row {
    display: flex;
    align-items: center;
    gap: $spacing-sm;
    margin-bottom: $spacing-sm;
    background-color: $color-surface;
    padding: 8px 12px;
    border-radius: $radius-sm;
    border: 1px solid $color-border;

    label {
      font-size: 0.8125rem;
      font-weight: 600;
      color: $color-text-main;
      white-space: nowrap;
    }

    select {
      flex: 1;
      padding: 6px 10px;
      font-size: 0.8125rem;
      border: 1px solid $color-border;
      border-radius: $radius-sm;
      background-color: $color-surface-alt;
      outline: none;

      &:focus {
        border-color: $color-primary;
      }
    }
  }

  .char-counter-bar {
    @include flex-between;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: $spacing-xs;
    padding: 0 4px;

    .char-info {
      font-size: 0.8rem;
      color: $color-text-muted;

      .char-range {
        margin-left: 8px;
        color: $color-text-subtle;
        font-size: 0.75rem;
      }
    }

    .status-badge {
      font-size: 0.725rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: $radius-full;

      &.status--success {
        background-color: $color-success-light;
        color: $color-success;
      }

      &.status--warning {
        background-color: $color-warning-light;
        color: $color-warning;
      }

      &.status--danger {
        background-color: $color-danger-light;
        color: $color-danger;
      }
    }
  }

  .letter-container {
    margin-bottom: $spacing-md;

    textarea {
      width: 100%;
      background-color: $color-surface;
      border: 1px solid $color-border;
      border-radius: $radius-sm;
      padding: 12px;
      font-size: 0.85rem;
      line-height: 1.6;
      font-family: inherit;
      resize: vertical;
      outline: none;

      &:focus {
        border-color: $color-primary;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
      }
    }
  }

  .card-footer {
    @include flex-between;
    gap: $spacing-md;
    flex-wrap: wrap;
  }
}
</style>
