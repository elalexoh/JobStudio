import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useJobStore } from '../../src/stores/jobStore.js';

describe('Pinia Store: useJobStore & Filtro por Plataforma', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('debe filtrar ofertas por plataforma seleccionada', () => {
    const store = useJobStore();

    store.jobs = [
      { id: '1', title: 'Python Dev', source: 'Get on Board', score: 80, language: 'es' },
      { id: '2', title: 'Vue Dev', source: 'Remotive', score: 85, language: 'en' },
      { id: '3', title: 'PHP Dev', source: 'RemoteOK', score: 70, language: 'en' }
    ];

    // Por defecto 'all'
    expect(store.filteredJobs.length).toBe(3);

    // Filtrar solo Get on Board
    store.platformFilter = 'Get on Board';
    expect(store.filteredJobs.length).toBe(1);
    expect(store.filteredJobs[0].source).toBe('Get on Board');

    // Filtrar solo Remotive
    store.platformFilter = 'Remotive';
    expect(store.filteredJobs.length).toBe(1);
    expect(store.filteredJobs[0].source).toBe('Remotive');
  });

  it('debe ordenar ofertas en español primero en el modo "todos_priorizar_es"', () => {
    const store = useJobStore();

    store.jobs = [
      { id: '1', title: 'Backend Python Engineer', score: 90, language: 'en' },
      { id: '2', title: 'Desarrollador Full Stack Python', score: 60, language: 'es' }
    ];

    store.languageMode = 'todos_priorizar_es';
    const result = store.filteredJobs;

    expect(result.length).toBe(2);
    expect(result[0].language).toBe('es');
    expect(result[1].language).toBe('en');
  });
});
