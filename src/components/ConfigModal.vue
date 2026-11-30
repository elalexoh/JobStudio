<template>
  <div 
    v-if="store.isConfigModalOpen" 
    class="modal-backdrop" 
    @click.self="store.closeConfigModal"
  >
    <div class="modal-card">
      <header class="modal-header">
        <div>
          <h2>⚙️ Panel de Configuración de Filtros &amp; Scoring</h2>
          <p>Personaliza las reglas de evaluación, stack técnico y restricciones geográficas.</p>
        </div>
        <button class="btn btn--ghost close-btn" @click="store.closeConfigModal">✕</button>
      </header>

      <div class="modal-body">
        <!-- Sección 0: Perfil y Datos de Contacto (Guardado en localStorage) -->
        <section class="config-section">
          <h3>👤 Tu Perfil y Datos de Contacto (Opcional)</h3>
          <p class="help-text">Se guardan únicamente en tu navegador (localStorage) para rellenar el Asistente de Postulación y el Kit 1-Click.</p>

          <div class="profile-grid">
            <label class="profile-field">
              <span>Nombre completo</span>
              <input type="text" v-model="formConfig.candidateName" placeholder="Ej. Alex Rivera">
            </label>
            <label class="profile-field">
              <span>Rol / Título</span>
              <input type="text" v-model="formConfig.candidateRole" placeholder="Ej. Full Stack Developer">
            </label>
            <label class="profile-field">
              <span>Email de contacto</span>
              <input type="email" v-model="formConfig.email" placeholder="Ej. tu@correo.com">
            </label>
            <label class="profile-field">
              <span>Ubicación / Disponibilidad</span>
              <input type="text" v-model="formConfig.location" placeholder="Ej. Remoto (UTC-4)">
            </label>
            <label class="profile-field">
              <span>Portafolio URL</span>
              <input type="url" v-model="formConfig.portfolioUrl" placeholder="https://tu-portafolio.com">
            </label>
            <label class="profile-field">
              <span>GitHub URL</span>
              <input type="url" v-model="formConfig.githubUrl" placeholder="https://github.com/tu-usuario">
            </label>
            <label class="profile-field profile-field--full">
              <span>LinkedIn URL</span>
              <input type="url" v-model="formConfig.linkedinUrl" placeholder="https://linkedin.com/in/tu-perfil">
            </label>
          </div>
        </section>

        <!-- Sección 1: Fuentes & Bolsas de Empleo Habilitadas -->
        <section class="config-section">
          <h3>📡 Bolsas de Empleo Conectadas</h3>
          <p class="help-text">Activa solo las plataformas que prefieras consultar. Puedes desactivar RemoteOK si deseas evitar intermediarios de pago.</p>

          <div class="toggle-row">
            <div>
              <strong>Get on Board (100% Gratis - LATAM / Español)</strong>
              <p class="help-text">Startups y empresas de tecnología en Latinoamérica y trabajo remoto.</p>
            </div>
            <label class="switch">
              <input type="checkbox" v-model="formConfig.enabledSources.getonbrd">
              <span class="slider"></span>
            </label>
          </div>

          <div class="toggle-row">
            <div>
              <strong>Remotive (100% Gratis - Global / ATS Directo)</strong>
              <p class="help-text">Ofertas remotas en USD directo a los portales de las empresas (sin paywalls).</p>
            </div>
            <label class="switch">
              <input type="checkbox" v-model="formConfig.enabledSources.remotive">
              <span class="slider"></span>
            </label>
          </div>

          <div class="toggle-row">
            <div>
              <strong>Arbeitnow (100% Gratis - Europa / Remoto)</strong>
              <p class="help-text">Bolsa de empleo internacional con salarios reportados.</p>
            </div>
            <label class="switch">
              <input type="checkbox" v-model="formConfig.enabledSources.arbeitnow">
              <span class="slider"></span>
            </label>
          </div>

          <div class="toggle-row">
            <div>
              <strong>RemoteOK (Opcional - Puede contener intermediarios de pago)</strong>
              <p class="help-text">Mantén apagado si no deseas ver ofertas de plataformas con suscripción paga.</p>
            </div>
            <label class="switch">
              <input type="checkbox" v-model="formConfig.enabledSources.remoteok">
              <span class="slider"></span>
            </label>
          </div>
        </section>

        <!-- Sección 2: Reglas Geográficas & Modalidad -->
        <section class="config-section">
          <h3>📍 Modalidad &amp; Reglas Geográficas</h3>
          
          <div class="toggle-row">
            <div>
              <strong>Permitir vacantes presenciales en Venezuela (Caracas / otras ciudades)</strong>
              <p class="help-text">Si está activo, se admiten empleos presenciales en Venezuela. En el exterior siempre se exige modalidad remota.</p>
            </div>
            <label class="switch">
              <input type="checkbox" v-model="formConfig.allowPresencialVenezuela">
              <span class="slider"></span>
            </label>
          </div>

          <div class="toggle-row">
            <div>
              <strong>Filtrar vacantes con restricción exclusiva a otros países (Chile, Colombia, etc.)</strong>
              <p class="help-text">Oculta automáticamente ofertas donde Get on Board exige residencia legal exclusiva en otro país y bloquea el acceso a candidatos en Venezuela.</p>
            </div>
            <label class="switch">
              <input type="checkbox" v-model="formConfig.strictCountryFilter">
              <span class="slider"></span>
            </label>
          </div>

          <div class="input-row">
            <div class="field">
              <label>Bonus Geográfico por Venezuela / Caracas (puntos):</label>
              <input type="number" v-model.number="formConfig.geoBonusCaracasVe" min="0" max="50">
            </div>

            <div class="field">
              <label>Umbral Mínimo de Puntos (Score base):</label>
              <input type="number" v-model.number="formConfig.minScoreThreshold" min="5" max="40">
            </div>
          </div>
        </section>

        <!-- Sección 2: Exclusiones Estrictas -->
        <section class="config-section">
          <h3>🚫 Palabras Clave de Exclusión Estricta</h3>
          <p class="help-text">Cualquier vacante extranjera que incluya estos términos será descartada automáticamente.</p>
          
          <div class="tags-editor">
            <span 
              v-for="(word, index) in formConfig.excludeKeywords" 
              :key="word" 
              class="exclude-pill"
            >
              {{ word }}
              <button type="button" @click="removeExcludeWord(index)">✕</button>
            </span>
          </div>

          <div class="add-row">
            <input 
              type="text" 
              v-model="newExcludeKeyword" 
              placeholder="Nueva exclusión (ej. visa required)..."
              @keyup.enter="addExcludeWord"
            >
            <button type="button" class="btn btn--outline btn--sm" @click="addExcludeWord">Añadir</button>
          </div>
        </section>

        <!-- Sección 3: Habilidades Primarias (+30 título, +15 desc) -->
        <section class="config-section">
          <h3>🔥 Habilidades Primarias (Mayor Ponderación)</h3>
          <div class="skills-table">
            <div 
              v-for="(skill, index) in formConfig.primarySkills" 
              :key="skill.name" 
              class="skill-row"
            >
              <span class="skill-name">{{ skill.name }}</span>
              <div class="weights">
                <label>Título: <input type="number" v-model.number="skill.weightTitle" min="5" max="50"></label>
                <label>Desc: <input type="number" v-model.number="skill.weightDesc" min="5" max="30"></label>
              </div>
              <button type="button" class="btn btn--ghost btn--sm remove-btn" @click="removePrimarySkill(index)">✕</button>
            </div>
          </div>

          <div class="add-row">
            <input 
              type="text" 
              v-model="newPrimarySkillName" 
              placeholder="Nueva habilidad primara (ej. fastapi)..."
              @keyup.enter="addPrimarySkill"
            >
            <button type="button" class="btn btn--outline btn--sm" @click="addPrimarySkill">Añadir</button>
          </div>
        </section>

        <!-- Sección 4: Habilidades Secundarias -->
        <section class="config-section">
          <h3>⚡ Habilidades Secundarias</h3>
          <div class="skills-table">
            <div 
              v-for="(skill, index) in formConfig.secondarySkills" 
              :key="skill.name" 
              class="skill-row"
            >
              <span class="skill-name">{{ skill.name }}</span>
              <div class="weights">
                <label>Título: <input type="number" v-model.number="skill.weightTitle" min="1" max="25"></label>
                <label>Desc: <input type="number" v-model.number="skill.weightDesc" min="1" max="15"></label>
              </div>
              <button type="button" class="btn btn--ghost btn--sm remove-btn" @click="removeSecondarySkill(index)">✕</button>
            </div>
          </div>

          <div class="add-row">
            <input 
              type="text" 
              v-model="newSecondarySkillName" 
              placeholder="Nueva habilidad secundaria (ej. tailwind, graphql)..."
              @keyup.enter="addSecondarySkill"
            >
            <button type="button" class="btn btn--outline btn--sm" @click="addSecondarySkill">Añadir</button>
          </div>
        </section>
      </div>

      <footer class="modal-footer">
        <button type="button" class="btn btn--ghost" @click="handleReset">
          Restablecer Valores de Fábrica
        </button>

        <div class="actions">
          <button type="button" class="btn btn--outline" @click="store.closeConfigModal">
            Cancelar
          </button>
          <button type="button" class="btn btn--primary" @click="handleSave">
            Guardar y Recalcular
          </button>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useJobStore } from '../stores/jobStore.js';

const store = useJobStore();
const formConfig = ref(JSON.parse(JSON.stringify(store.config)));

const newExcludeKeyword = ref('');
const newPrimarySkillName = ref('');
const newSecondarySkillName = ref('');

watch(
  () => store.isConfigModalOpen,
  (isOpen) => {
    if (isOpen) {
      formConfig.value = JSON.parse(JSON.stringify(store.config));
    }
  }
);

function addExcludeWord() {
  const word = newExcludeKeyword.value.trim().toLowerCase();
  if (word && !formConfig.value.excludeKeywords.includes(word)) {
    formConfig.value.excludeKeywords.push(word);
    newExcludeKeyword.value = '';
  }
}

function removeExcludeWord(index) {
  formConfig.value.excludeKeywords.splice(index, 1);
}

function addPrimarySkill() {
  const name = newPrimarySkillName.value.trim().toLowerCase();
  if (name && !formConfig.value.primarySkills.some(s => s.name === name)) {
    formConfig.value.primarySkills.push({ name, weightTitle: 30, weightDesc: 15 });
    newPrimarySkillName.value = '';
  }
}

function removePrimarySkill(index) {
  formConfig.value.primarySkills.splice(index, 1);
}

function addSecondarySkill() {
  const name = newSecondarySkillName.value.trim().toLowerCase();
  if (name && !formConfig.value.secondarySkills.some(s => s.name === name)) {
    formConfig.value.secondarySkills.push({ name, weightTitle: 10, weightDesc: 5 });
    newSecondarySkillName.value = '';
  }
}

function removeSecondarySkill(index) {
  formConfig.value.secondarySkills.splice(index, 1);
}

function handleSave() {
  const sourcesChanged = JSON.stringify(store.config.enabledSources) !== JSON.stringify(formConfig.value.enabledSources);
  store.saveCustomConfig(formConfig.value);
  store.closeConfigModal();
  if (sourcesChanged) {
    store.loadJobs();
  }
}

function handleReset() {
  store.resetConfig();
  formConfig.value = JSON.parse(JSON.stringify(store.config));
}
</script>

<style lang="scss" scoped>
@use '../assets/styles/variables' as *;
@use '../assets/styles/mixins' as *;

.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.65);
  backdrop-filter: blur(4px);
  z-index: 150;
  @include flex-center;
  padding: $spacing-md;
}

.modal-card {
  background-color: $color-surface;
  width: 100%;
  max-width: 720px;
  max-height: 90vh;
  border-radius: $radius-lg;
  box-shadow: $shadow-xl;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  padding: $spacing-lg;
  border-bottom: 1px solid $color-border;
  @include flex-between;
  gap: $spacing-md;

  h2 {
    font-size: 1.25rem;
    font-weight: 700;
    color: $color-text-main;
    margin: 0;
  }

  p {
    font-size: 0.8125rem;
    color: $color-text-muted;
    margin: 2px 0 0 0;
  }

  .close-btn {
    font-size: 1.25rem;
    padding: 6px 12px;
  }
}

.modal-body {
  padding: $spacing-lg;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: $spacing-xl;

  .config-section {
    h3 {
      font-size: 0.95rem;
      font-weight: 700;
      color: $color-text-main;
      margin-bottom: $spacing-xs;
    }

    .help-text {
      font-size: 0.8125rem;
      color: $color-text-muted;
      margin-bottom: $spacing-sm;
    }

    .profile-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
    }

    .profile-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.8rem;
      color: $color-text-muted;

      &--full {
        grid-column: 1 / -1;
      }

      input {
        padding: 7px 10px;
        font-size: 0.85rem;
        border: 1px solid $color-border;
        border-radius: $radius-sm;
        outline: none;

        &:focus {
          border-color: $color-primary;
        }
      }
    }

    .toggle-row {
      @include flex-between;
      gap: $spacing-md;
      background-color: $color-surface-alt;
      padding: $spacing-md;
      border-radius: $radius-sm;
      margin-bottom: $spacing-md;
    }

    .input-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: $spacing-md;

      .field {
        display: flex;
        flex-direction: column;
        gap: 4px;

        label {
          font-size: 0.8125rem;
          font-weight: 600;
          color: $color-text-main;
        }

        input {
          padding: 8px 10px;
          border: 1px solid $color-border;
          border-radius: $radius-sm;
          outline: none;
        }
      }
    }

    .tags-editor {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: $spacing-sm;

      .exclude-pill {
        background-color: $color-danger-light;
        color: $color-danger;
        border: 1px solid rgba(239, 68, 68, 0.2);
        padding: 3px 8px;
        border-radius: $radius-sm;
        font-size: 0.775rem;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 6px;

        button {
          background: none;
          border: none;
          color: inherit;
          cursor: pointer;
          font-weight: bold;
        }
      }
    }

    .skills-table {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 180px;
      overflow-y: auto;
      border: 1px solid $color-border;
      border-radius: $radius-sm;
      padding: 6px;
      margin-bottom: $spacing-sm;

      .skill-row {
        @include flex-between;
        padding: 4px 8px;
        background-color: $color-surface-alt;
        border-radius: $radius-sm;
        font-size: 0.8125rem;

        .skill-name {
          font-weight: 600;
          text-transform: capitalize;
        }

        .weights {
          display: flex;
          gap: 8px;

          input {
            width: 50px;
            padding: 2px 4px;
            font-size: 0.8rem;
            border: 1px solid $color-border;
            border-radius: $radius-sm;
          }
        }

        .remove-btn {
          color: $color-danger;
          padding: 2px 6px;
        }
      }
    }

    .add-row {
      display: flex;
      gap: 8px;

      input {
        flex: 1;
        padding: 8px 10px;
        border: 1px solid $color-border;
        border-radius: $radius-sm;
        font-size: 0.8125rem;
        outline: none;
      }
    }
  }
}

.modal-footer {
  padding: $spacing-md $spacing-lg;
  border-top: 1px solid $color-border;
  @include flex-between;

  .actions {
    display: flex;
    gap: 8px;
  }
}

// Switch Toggle
.switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  flex-shrink: 0;

  input {
    opacity: 0;
    width: 0;
    height: 0;
  }

  .slider {
    position: absolute;
    cursor: pointer;
    inset: 0;
    background-color: $color-border;
    transition: $transition-fast;
    border-radius: 24px;

    &::before {
      position: absolute;
      content: "";
      height: 18px;
      width: 18px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      transition: $transition-fast;
      border-radius: 50%;
    }
  }

  input:checked + .slider {
    background-color: $color-success;
  }

  input:checked + .slider::before {
    transform: translateX(20px);
  }
}
</style>
