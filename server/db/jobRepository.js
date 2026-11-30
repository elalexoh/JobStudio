import fs from 'node:fs/promises';
import path from 'node:path';

export const VALID_STATES = new Set([
  'Scraped',
  'Scored_by_Gemma',
  'CV_Adapted',
  'Applied',
  'Outreach_Sent',
  'Interview',
  'Discarded'
]);

/**
 * Repositorio de vacantes con persistencia atómica en JSON local.
 */
export class JobRepository {
  /**
   * @param {string} dbFilePath
   */
  constructor(dbFilePath) {
    this.dbFilePath = dbFilePath;
  }

  async loadAll() {
    try {
      const raw = await fs.readFile(this.dbFilePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.jobs) ? parsed.jobs : [];
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  async saveAll(jobs) {
    await fs.mkdir(path.dirname(this.dbFilePath), { recursive: true });
    const tmpPath = `${this.dbFilePath}.tmp`;
    const payload = JSON.stringify({ updatedAt: new Date().toISOString(), jobs }, null, 2);
    await fs.writeFile(tmpPath, payload, 'utf-8');
    await fs.rename(tmpPath, this.dbFilePath);
  }

  async upsertJobs(incomingJobs) {
    const existing = await this.loadAll();
    const byId = new Map(existing.map((j) => [j.id, j]));

    for (const job of incomingJobs) {
      const prev = byId.get(job.id);
      if (prev) {
        byId.set(job.id, {
          ...prev,
          ...job,
          notes: prev.notes ?? job.notes ?? '',
          history: prev.history || job.history || []
        });
      } else {
        byId.set(job.id, {
          ...job,
          notes: job.notes || '',
          history: job.history || [{ state: job.state || 'Scraped', at: new Date().toISOString() }]
        });
      }
    }

    const merged = [...byId.values()];
    await this.saveAll(merged);
    return merged;
  }

  async updateJobState(jobId, nextState, extra = {}) {
    if (!VALID_STATES.has(nextState)) {
      throw new Error(`Estado inválido: ${nextState}`);
    }

    const jobs = await this.loadAll();
    const index = jobs.findIndex((j) => j.id === jobId);
    if (index === -1) return null;

    const current = jobs[index];
    const history = Array.isArray(current.history) ? [...current.history] : [];
    if (current.state !== nextState) {
      history.push({ state: nextState, at: new Date().toISOString() });
    }

    const updated = {
      ...current,
      ...extra,
      state: nextState,
      history
    };

    jobs[index] = updated;
    await this.saveAll(jobs);
    return updated;
  }
}
