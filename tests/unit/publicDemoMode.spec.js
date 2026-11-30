import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { mount } from '@vue/test-utils';
import { isLocalServerEnabled } from '../../src/constants/runtimeMode.js';
import { DEFAULT_CONFIG } from '../../src/constants/defaultConfig.js';
import { EMPTY_PROFILE_KIT, buildProfileKit } from '../../src/constants/profileKit.js';
import { generateCoverLetter } from '../../src/services/coverLetterGenerator.js';
import { useJobStore } from '../../src/stores/jobStore.js';
import HeaderBar from '../../src/components/HeaderBar.vue';
import JobDetailDrawer from '../../src/components/JobDetailDrawer.vue';

describe('Modo Demo Público y Sanitización de Privacidad', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('RN-01: isLocalServerEnabled devuelve false por defecto y true solo cuando VITE_ENABLE_LOCAL_SERVER="true"', () => {
    expect(isLocalServerEnabled({})).toBe(false);
    expect(isLocalServerEnabled({ VITE_ENABLE_LOCAL_SERVER: 'false' })).toBe(false);
    expect(isLocalServerEnabled({ VITE_ENABLE_LOCAL_SERVER: 'TRUE' })).toBe(true);
    expect(isLocalServerEnabled({ VITE_ENABLE_LOCAL_SERVER: 'true' })).toBe(true);
  });

  it('RN-04: DEFAULT_CONFIG y EMPTY_PROFILE_KIT no contienen PII por defecto', () => {
    expect(DEFAULT_CONFIG.candidateName).toBe('');
    expect(DEFAULT_CONFIG.email).toBe('');
    expect(DEFAULT_CONFIG.portfolioUrl).toBe('');
    expect(EMPTY_PROFILE_KIT.hasAnyField).toBe(false);
    expect(EMPTY_PROFILE_KIT.formattedBlock).toBe('');
  });

  it('RN-04: buildProfileKit construye bloque limpio solo con campos completados', () => {
    const empty = buildProfileKit({});
    expect(empty.hasAnyField).toBe(false);
    expect(empty.formattedBlock).toBe('');

    const filled = buildProfileKit({
      candidateName: 'Alex Rivera',
      email: 'alex@example.com',
      githubUrl: 'https://github.com/alex-demo'
    });
    expect(filled.hasAnyField).toBe(true);
    expect(filled.formattedBlock).toContain('Nombre: Alex Rivera');
    expect(filled.formattedBlock).toContain('Email: alex@example.com');
    expect(filled.formattedBlock).toContain('GitHub: https://github.com/alex-demo');
    expect(filled.formattedBlock).not.toContain('LinkedIn:');
  });

  it('RN-04: generateCoverLetter funciona con perfil vacío sin imprimir undefined ni ubicaciones hardcodeadas', () => {
    const job = {
      title: 'Full Stack Developer',
      company: 'Acme Tech',
      language: 'es',
      matchedSkills: ['python', 'vue']
    };

    const letterEmpty = generateCoverLetter(job, 'getonbrd', null, {});
    expect(letterEmpty).toContain('[Tu Nombre]');
    expect(letterEmpty).not.toContain('undefined');
    expect(letterEmpty).not.toContain('Caracas');

    const letterFilled = generateCoverLetter(job, 'getonbrd', null, {
      candidateName: 'Alex Rivera',
      candidateRole: 'Backend Engineer',
      email: 'alex@example.com',
      location: 'Remote (UTC-5)'
    });
    expect(letterFilled).toContain('Alex Rivera | alex@example.com');
    expect(letterFilled).toContain('Radicado en Remote (UTC-5)');
  });

  it('RN-01: useJobStore().syncFromLocalServer no llama a fetch cuando localServerEnabled es false', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const store = useJobStore();
    store.localServerEnabled = false;

    const synced = await store.syncFromLocalServer();
    expect(synced).toBe(false);
    expect(store.localServerOnline).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('RN-02 y RN-03: HeaderBar muestra badge "Modo Demo Público" y JobDetailDrawer oculta el panel Gemma', () => {
    const store = useJobStore();
    store.localServerEnabled = false;
    store.selectedJob = {
      id: 'job-1',
      title: 'Vue Engineer',
      company: 'Demo Corp',
      location: 'Remote',
      salary: '$3k',
      language: 'en',
      matchPercentage: 85,
      matchedSkills: ['vue'],
      description: '<p>Test</p>'
    };
    store.isDrawerOpen = true;

    const headerWrapper = mount(HeaderBar);
    expect(headerWrapper.text()).toContain('Modo Demo Público');

    const drawerWrapper = mount(JobDetailDrawer);
    expect(drawerWrapper.find('.gemma-panel').exists()).toBe(false);
  });
});
