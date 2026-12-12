import { useState } from 'react';
import { parseReview, suggestProject, trials } from '../lib/intakeReview';
import type { IntakeCandidate, IntakeReview, Project } from '../lib/types';

interface Props {
  projects: Project[];
  draft: (item: IntakeCandidate, project?: Project) => void;
}

export default function IntakeReviewPanel({ projects, draft }: Props) {
  const [report, setReport] = useState<IntakeReview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState('');
  async function read(file: File) {
    setBusy(true);
    setError('');
    setReport(null);
    setTopic('');
    try {
      if (file.size > 100000) throw new Error('Too large');
      setReport(parseReview(await file.text()));
    } catch {
      setError('Choose the review JSON from IntakeHub Settings (up to 100 KB).');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="card">
      <summary><strong>Review IntakeHub suggestions</strong></summary>
      <p className="muted small">Open a local review file. Nothing is saved until you confirm a project edit.</p>
      <input type="file" aria-label="Select review file" accept=".json" disabled={busy}
        style={{ maxWidth: '100%' }}
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void read(file);
        }} />
      {error && <p role="alert">{error}</p>}
      {report && <>
        <p role="status">Reviewed {report.reviewed} · Candidates {report.total} · Unmatched {report.unmatched} · Media pending {report.pendingMedia}</p>
        {report.total > 200 && <p>Showing the first 200 candidates.</p>}
        {report.total === 0 ? <p>Approve a capture tagged “intelligence” with a full GitHub link in IntakeHub, then export again.</p> : <>
          <p className="small muted">Direct links first, then frequency. Name matches can be wrong.</p>
          <select aria-label="Filter by topic" value={topic} onChange={e => setTopic(e.target.value)}>
            <option value="">All topics</option>
            {[...new Set(report.items.map(i => i.topic))].map(t => <option key={t}>{t}</option>)}
          </select>
          {report.items.filter(i => !topic || i.topic === topic).map(item => {
            const suggested = suggestProject(item, projects);
            const saved = projects.find(p => p.notes.split('\n').some(line =>
              line.toLowerCase() === 'intakehub review: https://github.com/' + item.repo.toLowerCase()));
            return <div className="item" key={item.repo} style={{ overflowWrap: 'anywhere' }}>
              <strong>{item.repo}</strong>
              <p className="small muted">{item.topic} · {item.evidence === 'link' ? 'Direct link' : 'Possible match'} · {item.sources} {item.sources === 1 ? 'capture' : 'captures'}</p>
              <p>{trials[item.topic]}</p>
              {saved ? <p>Already in {saved.name}</p> :
                <form onSubmit={e => {
                  e.preventDefault();
                  const id = new FormData(e.currentTarget).get('project');
                  draft(item, projects.find(p => p.id === id));
                }}>
                  <select aria-label={'Destination for ' + item.repo} name="project" defaultValue={suggested?.id ?? ''}>
                    <option value="">New project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <button type="submit">Review draft</button>
                </form>}
            </div>;
          })}
        </>}
        <button onClick={() => setReport(null)}>Clear review</button>
      </>}
    </details>
  );
}
