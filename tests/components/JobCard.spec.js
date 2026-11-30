import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import JobCard from '../../src/components/JobCard.vue';

describe('Componente: JobCard.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  const mockJob = {
    id: 'test_1',
    title: 'Desarrollador Full Stack Python y Vue.js',
    company: 'Empresa Innovadora',
    location: 'Caracas, Venezuela',
    salary: '$2,000 - $3,500 USD',
    source: 'Get on Board',
    language: 'es',
    matchPercentage: 88,
    matchedSkills: ['python', 'vue', '📍 Caracas / VE'],
    tags: ['python', 'vue']
  };

  it('debe renderizar el título, empresa y badge de idioma español', () => {
    const wrapper = mount(JobCard, {
      props: { job: mockJob }
    });

    expect(wrapper.text()).toContain('Desarrollador Full Stack Python y Vue.js');
    expect(wrapper.text()).toContain('Empresa Innovadora');
    expect(wrapper.text()).toContain('Español');
    expect(wrapper.text()).toContain('88% Match');
  });

  it('debe renderizar las habilidades coincidentes y el bonus geográfico', () => {
    const wrapper = mount(JobCard, {
      props: { job: mockJob }
    });

    expect(wrapper.text()).toContain('python');
    expect(wrapper.text()).toContain('vue');
    expect(wrapper.text()).toContain('📍 Caracas / VE');
  });
});
