import React, { useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  FileText,
  Code2,
  Library,
  Route,
  ChartNoAxesCombined,
  History,
  BookOpen,
  ClipboardList,
  Mic,
  Building2,
  KeyRound,
  AudioLines,
} from 'lucide-react';
import { loadProfile } from '../lib/profile';
import { loadReports, loadSetupDraft } from '../lib/storage';
import { accountKey } from '../lib/account';
import { plan } from '../lib/practicePlan';
import PixelDesk from '../components/PixelDesk';
import { PracticeTimer, clockLabel, useRemaining } from '../components/PracticeTimer';
import './Dashboard.css';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(accountKey(key)));
  } catch {
    return null;
  }
}
function day(date) {
  const d = new Date(date);
  return Number.isFinite(d.getTime())
    ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : '';
}
function Progress({ profile, reports, onReport }) {
  const [range, setRange] = useState(7);
  const scores = profile.sessions.filter((s) => Number.isFinite(s.overall));
  const points = scores.slice(-range);
  const latest = points.at(-1);
  const change = points.length > 1 ? latest.overall - points.at(-2).overall : null;
  const [id, select] = useState(null);
  const inspect = points.find((p) => p.session_id === id) || latest;
  const report = reports.find((r) => r.session_id === inspect?.session_id);
  const dims = [
    ['Technical depth', inspect?.technical],
    ['Relevance', inspect?.relevance],
  ].filter(([, n]) => Number.isFinite(n));
  return (
    <section className="desk-card progress-card">
      <div className="desk-heading">
        <h2>
          <ChartNoAxesCombined size={19} />
          Interview progress
        </h2>
        {scores.length > 7 ? (
          <div className="range-buttons">
            {[7, 30].map((n) => (
              <button
                key={n}
                aria-pressed={range === n}
                onClick={() => {
                  setRange(n);
                  select(null);
                }}
              >
                Last {n}
              </button>
            ))}
          </div>
        ) : (
          <span>Local history</span>
        )}
      </div>
      <div className="stat-line">
        {[
          ['Sessions', profile.sessions.length],
          ['Latest score', latest?.overall],
          ['Personal best', scores.length ? Math.max(...scores.map((s) => s.overall)) : null],
          ['Last change', change > 0 ? '+' + change : change],
        ].map(([name, value]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{value ?? '—'}</strong>
          </div>
        ))}
      </div>
      {latest ? (
        <div>
          <div className="score-bars" aria-label="Interview scores out of 100">
            <div className="scale">
              <span>100</span>
              <span>50</span>
              <span>0</span>
            </div>
            {points.map((p, i) => (
              <button
                key={p.session_id}
                aria-label={
                  'Session ' +
                  (scores.length - points.length + i + 1) +
                  ', ' +
                  p.role +
                  ', ' +
                  day(p.date) +
                  ', ' +
                  p.overall +
                  ' out of 100'
                }
                title={day(p.date) + ' · ' + p.overall + '/100'}
                onClick={() => select(p.session_id)}
                aria-pressed={inspect.session_id === p.session_id}
              >
                <span style={{ height: p.overall + '%' }} />
              </button>
            ))}
          </div>
          <div className="chart-dates">
            <span>{day(points[0].date)}</span>
            <span>{points.length > 1 ? day(latest.date) : 'First score'}</span>
          </div>
          <div className="flex items-center gap-3 justify-between text-sm mt-4">
            <strong>
              {inspect.role} · {day(inspect.date)} · {inspect.overall}/100
            </strong>
            {report && (
              <button className="text-[#e1f534] shrink-0" onClick={() => onReport(report)}>
                View report →
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-white/65 mt-2">
            {dims.map(([k, v]) => (
              <span key={k}>
                {k} {v}/100
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="first-score">
          <AudioLines size={24} />
          <div>
            <strong>
              {profile.sessions.length ? 'No scored sessions yet' : 'Record your first baseline'}
            </strong>
            <p>Complete a mock to see how your answer depth and relevance change over time.</p>
          </div>
        </div>
      )}
    </section>
  );
}
const resources = [
  [FileText, 'Resume & ATS', 'Check job fit', 'resume'],
  [BookOpen, 'Question prep', 'Build a question sheet', 'questions', 'resume'],
  [Building2, 'Companies', 'Explore company prompts', 'questions', 'companies'],
  [ClipboardList, 'Quick quiz', 'Practise aptitude', 'questions', 'aptitude'],
  [Code2, 'Timed tests', 'Aptitude, DSA and coding', 'tests'],
  [Library, 'Assessments', 'Build and share tests', 'assessments'],
  [History, 'History', 'Revisit recordings and reports', 'history'],
  [KeyRound, 'Research & settings', 'Articles and API keys', 'research'],
];
export default function Dashboard({ timer, onNavigate, onReport }) {
  const [, refresh] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  const profile = loadProfile();
  const reports = loadReports();
  const config = loadSetupDraft()?.config;
  const state = read('practice-plan-v1');
  const selected = plan.filter(([name]) => !state?.chosen || state.chosen.includes(name));
  const pending = selected.filter(([name]) => !state?.done?.includes(name));
  const [topic, task, target, page] = pending[0] || [];
  const test = read('private-test');
  const attempt = test && read('assessment-attempt-' + test.id);
  return (
    <main className="qt-page workspace">
      <div className="mx-auto">
        <header className="desk-heading desk-title">
          <h1>Your preparation dashboard</h1>
          <button className="desk-link" onClick={() => onNavigate('history', 'progress')}>
            <History size={16} />
            Progress &amp; storage
          </button>
        </header>
        {attempt?.deadline && !attempt.report && (
          <RunningTest test={test} deadline={attempt.deadline} onNavigate={onNavigate} />
        )}
        <div className="desk-grid">
          <section className="desk-card mock-card">
            <PixelDesk />
            <div className="mock-info">
              <div className="desk-tag">
                <Mic size={15} />
                Mock interview
              </div>
              <h2>{config?.role?.trim() || profile.target_role || 'Full-Stack Engineer'}</h2>
              <p>
                {config?.length_minutes || 10} minutes ·{' '}
                {{ junior: 'Junior', mid: 'Mid-level', senior: 'Senior' }[config?.difficulty] ||
                  'Mid-level'}{' '}
                · {config?.company || 'General'}{' '}
              </p>
              <button className="qt-btn-primary" onClick={() => onNavigate('setup')}>
                Start interview <ArrowUpRight size={17} />
              </button>
            </div>
          </section>
          <PracticeTimer timer={timer} />
          <Progress reports={reports} profile={profile} onReport={onReport} />
          <section className="desk-card desk-plan">
            <div className="desk-heading">
              <h2>
                <Route size={18} />
                Your roadmap
              </h2>
              <button onClick={() => onNavigate('resume', 'roadmap')} className="desk-link">
                Edit plan
              </button>
            </div>
            <div className="plan-blocks">
              {selected.map(([name]) => (
                <span
                  key={name}
                  title={name}
                  className={state?.done?.includes(name) ? 'complete' : ''}
                />
              ))}
            </div>
            <p>
              {selected.length - pending.length} of {selected.length} topics complete
            </p>
            <h3>
              {topic ? 'Next up · ' + topic : selected.length ? 'Plan complete' : 'Choose a topic'}
            </h3>
            <p>{task || 'Choose the skills you want to practise next.'}</p>
            {pending.length > 1 && (
              <p className="upcoming">
                Then ·{' '}
                {pending
                  .slice(1, 3)
                  .map(([name]) => name)
                  .join(' → ')}
              </p>
            )}
            <button
              className="desk-link"
              onClick={() => (topic ? onNavigate(target, page) : onNavigate('resume', 'roadmap'))}
            >
              {topic ? 'Practise now' : 'Plan practice'} <ArrowRight size={15} />
            </button>
          </section>
        </div>
        <h2 className="desk-tools-title">Practice tools</h2>
        <div className="desk-tools">
          {resources.map(([Icon, title, desc, view, page]) => (
            <button key={title} onClick={() => onNavigate(view, page)}>
              <Icon size={20} />
              <span>
                <strong>{title}</strong>
                <small>{desc}</small>
              </span>
              <ArrowUpRight size={14} />
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

function RunningTest({ test, deadline, onNavigate }) {
  const remaining = useRemaining({ until: deadline });
  return (
    <div className="running-test">
      <strong>{test.name}</strong>
      <span>{remaining ? clockLabel(remaining) + ' left' : 'Time expired'}</span>
      <button onClick={() => onNavigate('tests', 'room')}>
        {remaining ? 'Resume test' : 'Open test'} →
      </button>
    </div>
  );
}
