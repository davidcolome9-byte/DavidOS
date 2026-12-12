import type { IntakeCandidate, IntakeReview, Project } from './types';

export const trials: Record<IntakeCandidate['topic'], string> = {
  Intake: 'Compare capture accuracy and correction time on three sample inputs.',
  Testing: 'Run the same three fixtures twice and compare missed errors and false alarms.',
  Analytics: 'Compare totals and processing time on a synthetic dataset.',
  Media: 'Compare quality, file size and processing time on one sample clip.',
  Learning: 'Try one practice exercise and measure recall the next day.',
  Archive: 'Interrupt a small test transfer, resume it and compare checksums.',
  Research: 'Identify one use case and compare it with the current workflow.',
};
const count = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
function invalid(): never {
  throw new Error('Select the review JSON from IntakeHub Settings.');
}

export function parseReview(raw: string): IntakeReview {
  if (raw.length > 100000) invalid();
  let data: unknown;
  try { data = JSON.parse(raw); } catch { invalid(); }
  if (!data || typeof data !== 'object') invalid();
  const { format, reviewed, unmatched, pendingMedia, total, items } = data as Record<string, unknown>;
  if (format !== 'intakehub.research.v1' || !count(reviewed) || !count(unmatched) ||
      unmatched > reviewed || !count(pendingMedia) || !count(total) ||
      !Array.isArray(items) || items.length !== Math.min(200, total)) invalid();
  const seen = new Set<string>();
  const candidates = items.map((item: unknown): IntakeCandidate => {
    if (!item || typeof item !== 'object') invalid();
    const { repo, topic, evidence, sources } = item as Record<string, unknown>;
    if (typeof repo !== 'string' || !/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_][a-z0-9_.-]{0,99}$/i.test(repo)
        || seen.has(repo.toLowerCase()) || typeof topic !== 'string'
        || !Object.prototype.hasOwnProperty.call(trials, topic)
        || (evidence !== 'mention' && evidence !== 'link')
        || !count(sources) || !sources || sources > reviewed) invalid();
    seen.add(repo.toLowerCase());
    return { repo, topic: topic as IntakeCandidate['topic'], evidence, sources };
  });
  return { reviewed, unmatched, pendingMedia, total, items: candidates };
}

export function suggestProject(item: IntakeCandidate, projects: Project[]) {
  const words = [item.topic, ...item.repo.split(/[./_-]/)].filter(w => w.length >= 4);
  return projects.find(p => {
    const terms = (p.name + ' ' + p.area).toLowerCase().split(/\W+/);
    return p.status === 'active' && words.some(w => terms.includes(w.toLowerCase()));
  });
}

export function reviewNote(item: IntakeCandidate) {
  return [
    'IntakeHub review: https://github.com/' + item.repo,
    item.evidence === 'link' ? 'Link in source. Repository unverified.' : 'Possible name match. Confirm the repository first.',
    'Check license, maintenance, privacy and hardware fit before use.',
    trials[item.topic],
  ].join('\n');
}
