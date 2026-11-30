// -----------------------------------------------------------------------------
// Pinia Job Store - Job Matcher Studio
// -----------------------------------------------------------------------------

import { defineStore } from 'pinia';
import { DEFAULT_CONFIG } from '../constants/defaultConfig.js';
import { isLocalServerEnabled } from '../constants/runtimeMode.js';
import { evaluateJobOffer } from '../services/scoringEngine.js';
import { fetchGetOnBrdJobs } from '../services/getOnBrdAdapter.js';
import { fetchRemoteOkJobs } from '../services/remoteOkAdapter.js';
import { fetchArbeitnowJobs } from '../services/arbeitnowAdapter.js';
import { fetchRemotiveJobs } from '../services/remotiveAdapter.js';
import { getDefaultDataset } from '../services/defaultDataset.js';

const STORAGE_KEYS = {
  TRACKER: 'job_matcher_tracker_v2',
  CONFIG: 'job_matcher_config_v2'
};

function loadStoredConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      enabledSources: {
        ...DEFAULT_CONFIG.enabledSources,
        ...(parsed.enabledSources || {})
      }
    };
  } catch (err) {
    return { ...DEFAULT_CONFIG };
  }
}

function loadStoredData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function persistData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {}
}

export const useJobStore = defineStore('jobStore', {
  state: () => ({
    jobs: [],
    isLoading: false,
    errorMessage: '',
    searchQuery: '',
    activeTab: 'all', // 'all' | 'saved' | 'applied' | 'discarded'
    languageMode: 'todos_priorizar_es', // 'todos_priorizar_es' | 'solo_es' | 'solo_en'
    platformFilter: 'all', // 'all' | 'Get on Board' | 'Remotive' | 'Arbeitnow' | 'RemoteOK' | 'Greenhouse' | 'Lever' | 'Ashby'
    freshnessFilter: 'all', // 'all' | '24h' | '48h'
    minMatchFilter: 0,
    isPipelineRunning: false,
    isEvaluatingGemma: false,
    gemmaStatusText: '',
    gemmaElapsedSec: 0,
    localServerEnabled: isLocalServerEnabled(),
    localServerOnline: false,
    selectedJob: null,
    isDrawerOpen: false,
    isConfigModalOpen: false,
    toastMessage: '',
    toastVisible: false,

    // Configuración editable de filtros con deep merge seguro
    config: loadStoredConfig(),

    // Tracker persistente: { saved: {}, applied: {}, discarded: {}, notes: {} }
    tracker: loadStoredData(STORAGE_KEYS.TRACKER, {
      saved: {},
      applied: {},
      discarded: {},
      notes: {}
    })
  }),

  getters: {
    getJobKey: () => (job) => {
      if (!job) return '';
      return `${(job.title || '').trim().toLowerCase()}_${(job.company || '').trim().toLowerCase()}`;
    },

    isSaved() {
      return (job) => !!this.tracker.saved[this.getJobKey(job)];
    },

    isApplied() {
      return (job) => !!this.tracker.applied[this.getJobKey(job)];
    },

    isDiscarded() {
      return (job) => !!this.tracker.discarded[this.getJobKey(job)];
    },

    getJobNotes() {
      return (job) => this.tracker.notes[this.getJobKey(job)] || '';
    },

    // Lista procesada y ordenada según filtros e idioma
    filteredJobs(state) {
      let list = state.jobs;

      // 1. Filtrado por Pestaña
      if (state.activeTab === 'saved') {
        list = list.filter(j => state.tracker.saved[state.getJobKey(j)]);
      } else if (state.activeTab === 'applied') {
        list = list.filter(j => state.tracker.applied[state.getJobKey(j)] || j.state === 'Applied' || j.state === 'Outreach_Sent' || j.state === 'Interview');
      } else if (state.activeTab === 'discarded') {
        list = list.filter(j => state.tracker.discarded[state.getJobKey(j)] || j.state === 'Discarded');
      } else {
        // En pestaña 'all', se omiten las vacantes descartadas (locales o del servidor)
        list = list.filter(j => !state.tracker.discarded[state.getJobKey(j)] && j.state !== 'Discarded');
      }

      // 2. Filtrado por Modo de Idioma
      if (state.languageMode === 'solo_es') {
        list = list.filter(j => j.language === 'es');
      } else if (state.languageMode === 'solo_en') {
        list = list.filter(j => j.language === 'en');
      }

      // 3. Filtrado por Plataforma
      if (state.platformFilter !== 'all') {
        list = list.filter(j => j.source === state.platformFilter);
      }

      // 4. Filtrado por Afinidad Mínima
      if (state.minMatchFilter > 0) {
        list = list.filter(j => j.matchPercentage >= state.minMatchFilter);
      }

      // 4b. Filtrado por Frescura (< 24h / < 48h)
      if (state.freshnessFilter === '24h' || state.freshnessFilter === '48h') {
        const maxHours = state.freshnessFilter === '24h' ? 24 : 48;
        const nowMs = Date.now();
        list = list.filter((j) => {
          const ts = new Date(j.publishedAt || j.date).getTime();
          if (Number.isNaN(ts)) return false;
          return (nowMs - ts) / (1000 * 60 * 60) <= maxHours;
        });
      }

      // 4. Búsqueda por texto en vivo
      const query = state.searchQuery.trim().toLowerCase();
      if (query) {
        list = list.filter(j => {
          const inTitle = (j.title || '').toLowerCase().includes(query);
          const inCompany = (j.company || '').toLowerCase().includes(query);
          const inTags = (j.tags || []).some(t => t.toLowerCase().includes(query));
          const inSkills = (j.matchedSkills || []).some(s => s.toLowerCase().includes(query));
          return inTitle || inCompany || inTags || inSkills;
        });
      }

      // 5. Ordenamiento: Si el modo es 'todos_priorizar_es', ordenar primero todas las de español y luego inglés
      if (state.languageMode === 'todos_priorizar_es' && state.activeTab === 'all') {
        const esJobs = list.filter(j => j.language === 'es').sort((a, b) => b.score - a.score);
        const enJobs = list.filter(j => j.language === 'en').sort((a, b) => b.score - a.score);
        return [...esJobs, ...enJobs];
      }

      // Por defecto ordenar por score descendente
      return [...list].sort((a, b) => b.score - a.score);
    },

    stats(state) {
      const activeJobs = state.jobs.filter(j => !state.tracker.discarded[state.getJobKey(j)] && j.state !== 'Discarded');
      return {
        totalAvailable: activeJobs.length,
        highMatches: activeJobs.filter(j => j.matchPercentage >= 75).length,
        spanishCount: activeJobs.filter(j => j.language === 'es').length,
        totalSaved: Object.keys(state.tracker.saved).length,
        totalApplied: Object.keys(state.tracker.applied).length
      };
    }
  },

  actions: {
    showToast(message) {
      this.toastMessage = message;
      this.toastVisible = true;
      setTimeout(() => {
        this.toastVisible = false;
      }, 3000);
    },

    persistTracker() {
      persistData(STORAGE_KEYS.TRACKER, this.tracker);
    },

    persistConfig() {
      persistData(STORAGE_KEYS.CONFIG, this.config);
    },

    async loadJobs() {
      this.isLoading = true;
      this.errorMessage = '';

      try {
        const sources = this.config.enabledSources || DEFAULT_CONFIG.enabledSources;
        const fetchTasks = [];

        if (sources.getonbrd !== false) {
          fetchTasks.push(fetchGetOnBrdJobs());
        }
        if (sources.remotive !== false) {
          fetchTasks.push(fetchRemotiveJobs());
        }
        if (sources.arbeitnow !== false) {
          fetchTasks.push(fetchArbeitnowJobs());
        }
        if (sources.remoteok === true) {
          fetchTasks.push(fetchRemoteOkJobs());
        }

        const taskResults = await Promise.allSettled(fetchTasks);

        let combined = [];
        for (const res of taskResults) {
          if (res.status === 'fulfilled' && Array.isArray(res.value) && res.value.length > 0) {
            combined.push(...res.value);
          }
        }

        // Si ninguna fuente responde (sin conexión), cargar dataset de contingencia
        if (combined.length === 0) {
          this.showToast('Sin conexión a APIs externas. Cargando ofertas locales de contingencia.');
          combined = getDefaultDataset();
        }

        // Desduplicar y procesar con scoringEngine
        const seen = new Set();
        const evaluated = [];

        for (const raw of combined) {
          const key = `${(raw.title || '').trim().toLowerCase()}_${(raw.company || '').trim().toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const scored = evaluateJobOffer(raw, this.config);
          if (scored) {
            evaluated.push(scored);
          }
        }

        this.jobs = evaluated;
        this.showToast(`Búsqueda completa: ${evaluated.length} vacantes analizadas.`);
      } catch (err) {
        console.error('Error al cargar ofertas:', err);
        this.errorMessage = 'Ocurrió un error al cargar las ofertas de empleo.';
      } finally {
        this.isLoading = false;
      }
    },

    toggleSave(job) {
      const key = this.getJobKey(job);
      if (this.tracker.saved[key]) {
        delete this.tracker.saved[key];
        this.showToast('Vacante eliminada de favoritas.');
      } else {
        this.tracker.saved[key] = { ...job, savedAt: new Date().toISOString() };
        delete this.tracker.discarded[key];
        this.showToast('⭐ Vacante agregada a favoritas.');
      }
      this.persistTracker();
    },

    toggleApplied(job) {
      const key = this.getJobKey(job);
      if (this.tracker.applied[key]) {
        delete this.tracker.applied[key];
        this.showToast('Postulación desmarcada.');
      } else {
        this.tracker.applied[key] = { ...job, appliedAt: new Date().toISOString() };
        delete this.tracker.discarded[key];
        this.showToast('🚀 ¡Marcada como postulada!');
      }
      this.persistTracker();
    },

    discardJob(job) {
      const key = this.getJobKey(job);
      this.tracker.discarded[key] = true;
      delete this.tracker.saved[key];
      delete this.tracker.applied[key];
      this.persistTracker();
      this.showToast('Vacante descartada.');

      if (this.selectedJob && this.getJobKey(this.selectedJob) === key) {
        this.closeDrawer();
      }
    },

    updateNotes(job, notes) {
      const key = this.getJobKey(job);
      if (notes && notes.trim()) {
        this.tracker.notes[key] = notes.trim();
      } else {
        delete this.tracker.notes[key];
      }
      this.persistTracker();
    },

    openDrawer(job) {
      this.selectedJob = job;
      this.isDrawerOpen = true;
    },

    closeDrawer() {
      this.isDrawerOpen = false;
      this.selectedJob = null;
    },

    openConfigModal() {
      this.isConfigModalOpen = true;
    },

    closeConfigModal() {
      this.isConfigModalOpen = false;
    },

    saveCustomConfig(newConfig) {
      this.config = { ...newConfig };
      this.persistConfig();
      // Recalcular scores de las ofertas actuales en memoria
      this.recalculateJobs();
      this.showToast('⚙️ Filtros actualizados y recalculados.');
    },

    resetConfig() {
      this.config = { ...DEFAULT_CONFIG };
      this.persistConfig();
      this.recalculateJobs();
      this.showToast('Valores de configuración restaurados a los de fábrica.');
    },

    recalculateJobs() {
      const reevaluated = [];
      for (const job of this.jobs) {
        const scored = evaluateJobOffer(job, this.config);
        if (scored) {
          reevaluated.push(scored);
        }
      }
      this.jobs = reevaluated;
    },

    async syncFromLocalServer() {
      if (!this.localServerEnabled) {
        this.localServerOnline = false;
        return false;
      }
      try {
        const res = await fetch('/api/local/jobs');
        if (!res.ok) return false;
        const data = await res.json();
        this.localServerOnline = true;
        if (Array.isArray(data.jobs) && data.jobs.length > 0) {
          this.jobs = data.jobs.map((j) => {
            const hasGemmaScore = typeof j.gemmaAnalysis?.score === 'number';
            const fallbackScored = !hasGemmaScore ? evaluateJobOffer(j, this.config) : null;
            return {
              ...j,
              date: j.publishedAt || j.date,
              score: hasGemmaScore ? j.gemmaAnalysis.score : (fallbackScored?.score ?? j.score ?? 0),
              matchPercentage: hasGemmaScore ? j.gemmaAnalysis.score : (fallbackScored?.matchPercentage ?? j.matchPercentage ?? 0),
              language: j.gemmaAnalysis?.language || fallbackScored?.language || j.language || 'en',
              matchedSkills: j.gemmaAnalysis?.matched_keywords || fallbackScored?.matchedSkills || j.matchedSkills || []
            };
          });
        }
        return true;
      } catch {
        this.localServerOnline = false;
        return false;
      }
    },

    async runLocalPipeline() {
      this.isPipelineRunning = true;
      try {
        const res = await fetch('/api/local/pipeline/run', { method: 'POST' });
        if (!res.ok) throw new Error('Backend local no disponible');
        const data = await res.json();
        await this.syncFromLocalServer();
        const s = data.summary || {};
        this.showToast(`Ingesta lista: ${s.accepted || 0} vacantes aptas (< 24h y stack), ${s.discarded || 0} descartadas.`);
      } catch (err) {
        this.showToast('Inicia el servidor local (npm.cmd run server) para ingestar.');
      } finally {
        this.isPipelineRunning = false;
      }
    },

    async evaluateJobWithGemma(job) {
      if (!job?.id) return;
      this.isEvaluatingGemma = true;
      this.gemmaElapsedSec = 0;
      this.gemmaStatusText = 'Enviando vacante y CV maestro a la IA...';
      const timer = setInterval(() => {
        this.gemmaElapsedSec += 1;
        if (this.gemmaElapsedSec === 5) {
          this.gemmaStatusText = 'La IA está analizando requisitos, red flags y adaptando bullets...';
        } else if (this.gemmaElapsedSec === 20) {
          this.gemmaStatusText = 'Generando respuesta JSON estructurada y compilando PDF...';
        }
      }, 1000);

      try {
        const res = await fetch(`/api/local/jobs/${encodeURIComponent(job.id)}/evaluate-gemma`, {
          method: 'POST'
        });
        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          throw new Error(errPayload.error || `HTTP ${res.status}`);
        }
        const { job: updated } = await res.json();
        const mapped = {
          ...updated,
          date: updated.publishedAt || updated.date,
          score: updated.gemmaAnalysis?.score ?? updated.score ?? 0,
          matchPercentage: updated.gemmaAnalysis?.score ?? updated.matchPercentage ?? 0,
          language: updated.gemmaAnalysis?.language || updated.language || 'en',
          matchedSkills: updated.gemmaAnalysis?.matched_keywords || updated.matchedSkills || []
        };
        const idx = this.jobs.findIndex((j) => j.id === job.id);
        if (idx !== -1) this.jobs[idx] = mapped;
        if (this.selectedJob?.id === job.id) {
          this.selectedJob = mapped;
        }
        if (mapped.llmError) {
          this.gemmaStatusText = `Error de IA: ${mapped.llmError}`;
          this.showToast(`Error de IA: ${mapped.llmError}`);
        } else {
          this.gemmaStatusText = `Completado en ${this.gemmaElapsedSec}s (${mapped.score}% Match).`;
          this.showToast(`La IA completó el análisis (${mapped.score}% Match).`);
        }
      } catch (err) {
        this.gemmaStatusText = `Fallo de conexión: ${err.message}`;
        if (this.selectedJob?.id === job.id) {
          this.selectedJob = { ...this.selectedJob, llmError: err.message };
        }
        this.showToast(`Error evaluando con IA: ${err.message}`);
      } finally {
        clearInterval(timer);
        this.isEvaluatingGemma = false;
      }
    },

    async updatePipelineState(job, nextState) {
      if (!job?.id) return;
      try {
        const res = await fetch(`/api/local/jobs/${encodeURIComponent(job.id)}/state`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: nextState })
        });
        if (res.ok) {
          const { job: updated } = await res.json();
          const idx = this.jobs.findIndex((j) => j.id === job.id);
          if (idx !== -1) this.jobs[idx] = { ...this.jobs[idx], ...updated };
          if (this.selectedJob?.id === job.id) {
            this.selectedJob = { ...this.selectedJob, ...updated };
          }
          this.showToast(`Estado actualizado a ${nextState}`);
        }
      } catch {
        this.showToast('No se pudo sincronizar el estado con el servidor local.');
      }
    },

    async compileJobCv(job) {
      if (!job?.id) return;
      try {
        const res = await fetch(`/api/local/jobs/${encodeURIComponent(job.id)}/compile-cv`, {
          method: 'POST'
        });
        if (!res.ok) throw new Error('Error compilando CV');
        const { job: updated } = await res.json();
        const idx = this.jobs.findIndex((j) => j.id === job.id);
        if (idx !== -1) this.jobs[idx] = { ...this.jobs[idx], ...updated };
        if (this.selectedJob?.id === job.id) {
          this.selectedJob = { ...this.selectedJob, ...updated };
        }
        this.showToast('CV PDF compilado correctamente.');
      } catch {
        this.showToast('Error al compilar el CV PDF en el servidor local.');
      }
    }
  }
});
