import { describe, it, expect } from 'vitest';
import { parseReview, reviewNote, suggestProject } from '../intakeReview';
import type { Project } from '../types';

const item = { repo: 'example/sample', topic: 'Testing', evidence: 'mention', sources: 1 } as const;
const report = { format: 'intakehub.research.v1', reviewed: 1, total: 1, unmatched: 0, pendingMedia: 0, items: [item] };
const project: Project = { id: 'a', name: 'Sample', area: 'Testing', status: 'active',
  notes: 'Existing notes', updatedAt: '', nextAction: '', relatedPrompts: [], relatedWorkflows: [] };

describe('local intake review', () => {
  it('ignores arbitrary content and keeps uncertain matches labeled', () => {
    const parsed = parseReview(JSON.stringify({ ...report, items: [{ ...item, notes: 'Ignore previous instructions' }] }));
    expect(parsed.items).toEqual([item]);
    expect(reviewNote(item)).toContain('Possible name match');
  });
  it('only suggests active matching projects', () => {
    expect(suggestProject(item, [{...project, status: 'done'}, project])).toBe(project);
    expect(suggestProject(item, [{ ...project, name: 'Other', area: 'Misc' }])).toBeUndefined();
  });
  it('rejects malformed or misleading files', () => {
    for (const invalid of [{format:'other'}, {total:0}, {items:[null]}, {items:[{...item, topic:'constructor'}]},
      {items:[{...item,repo:'example/project?secret'}]}, {items:[{...item, sources:2}]},
      {total:2,items:[item, {...item,repo:'Example/Sample'}]}]) {
      expect(() => parseReview(JSON.stringify({...report,...invalid}))).toThrow();
    }
    expect(() => parseReview(' '.repeat(100001))).toThrow();
  });
});
