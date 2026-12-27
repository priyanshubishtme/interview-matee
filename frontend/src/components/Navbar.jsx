import { currentAccount } from '../lib/account';
import React, { useEffect, useState } from 'react';
import { LayoutGrid, X, UserRound, Menu } from 'lucide-react';
import Logo from './Logo';
import { TimerLink } from './PracticeTimer';

const STATUS_META = {
  ready: { color: '#5FD6A8', label: 'Ready' },
  listening: { color: '#5FD6A8', label: 'Your Turn · Listening' },
  thinking: { color: '#F5B942', label: 'Thinking' },
  speaking: { color: '#CBA6E8', label: 'Interviewer Speaking' },
};

export default function Navbar({
  route,
  onNavigate,
  status = 'ready',
  interviewMeta = null, // { questionLabel, elapsedLabel, onEnd }
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event) => {
      if (
        event.key === 'Escape' ||
        (event.type === 'pointerdown' && !event.target.closest('header'))
      )
        setMenuOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [menuOpen]);
  const meta = STATUS_META[status] || STATUS_META.ready;
  // Strict minimal distraction-free bar INSIDE the Interview Room (no Landing/Setup/Report links!)
  if (interviewMeta) {
    return (
      <header className="pointer-events-none absolute left-0 right-0 top-4 z-50 flex justify-center px-3">
        <div className="glass-pill pointer-events-auto flex items-center gap-3.5 rounded-[10px] px-3 py-1.5 text-[12px] text-white">
          <Logo size={20} showText />
          <span className="h-3.5 w-px bg-white/15" />
          <span className="font-medium tabular-nums text-[#E1F534]">
            {interviewMeta.questionLabel}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span
              className={`h-2 w-2 rounded-full ${status === 'listening' || status === 'speaking' ? 'status-dot-pulse' : ''}`}
              style={{ backgroundColor: meta.color }}
            />
            <span className="text-white/95">{meta.label}</span>
          </div>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="tabular-nums text-[#A8A4B3]">{interviewMeta.elapsedLabel}</span>
        </div>
      </header>
    );
  }

  return (
    <header className="pointer-events-none absolute left-0 right-0 top-4 z-50 flex justify-center px-3">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto flex w-full max-w-6xl justify-between items-center gap-1 rounded-2xl border border-white/10 bg-[#121117] shadow-lg px-3 py-2 text-[14px] text-white sm:gap-4"
      >
        {/* Logo + quick nav */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            if (route === 'landing') window.scrollTo({ top: 0, behavior: 'smooth' });
            else onNavigate('landing');
          }}
          aria-label="Rehearse Lift Home"
          className="flex items-center gap-2 rounded-[6px] px-1 py-0.5 transition hover:bg-white/10"
        >
          <Logo size={20} showText />
        </button>

        {/* Clean nav links: Showcase · Questions · Report · History · Research */}
        <div className="hidden items-center gap-1 md:flex ml-auto">
          <span className="mr-2 h-3.5 w-px bg-white/15" />
          {[
            ['preview', 'How it works', () => document.getElementById('preview')?.scrollIntoView()],
            ['dashboard', 'Dashboard', () => onNavigate('dashboard')],
            ['profile', currentAccount() ? 'Profile' : 'Sign in', () => onNavigate('profile')],
          ].map(([key, label, fn]) => {
            const active = route === key;
            return (
              <button
                key={key}
                type="button"
                onClick={fn}
                className={`rounded-[7px] px-2 py-1.5 text-[13px] transition ${
                  active
                    ? 'bg-white/10 font-medium text-[#e1f534]'
                    : 'text-[#C8C5D4] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label="Navigation menu"
          className="flex h-10 w-10 order-last items-center justify-center rounded-[6px] text-white/90 hover:bg-white/10 md:hidden"
        >
          {menuOpen ? <X size={15} /> : <LayoutGrid size={15} />}
        </button>

        {route !== 'setup' && route !== 'check' && (
          <div className="ml-auto md:ml-0 flex items-center gap-1">
            <button
              className="md:hidden text-xs px-2 py-2 text-white/85"
              onClick={() => onNavigate('dashboard')}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigate('setup');
              }}
              className="max-[370px]:hidden whitespace-nowrap rounded-[8px] bg-[#E1F534] min-h-10 px-3 py-1.5 font-medium text-[#111114] transition hover:brightness-95 active:scale-[0.97]"
            >
              <span className="sm:hidden">Start</span>
              <span className="hidden sm:inline">Start Interview</span>
            </button>
          </div>
        )}
      </nav>

      {menuOpen && (
        <div className="glass-pill pointer-events-auto absolute right-3 top-16 max-h-[75dvh] overflow-y-auto flex w-56 flex-col gap-1 rounded-[12px] p-2 text-[13px] md:hidden">
          {[
            ['landing', 'Home'],
            ['preview', 'How it works'],
            ['questions', 'Question prep'],
            ['profile', currentAccount() ? 'Profile' : 'Sign in'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                if (key === 'preview') document.getElementById('preview')?.scrollIntoView();
                else onNavigate(key);
              }}
              className={`rounded-[8px] min-h-11 px-3 py-2 text-left transition hover:bg-white/10 ${
                route === key ? 'bg-white/10 text-[#E1F534]' : 'text-white/90'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}

const destinations = [
  ['dashboard', 'Dashboard'],
  ['questions', 'Question prep'],
  ['tests', 'Tests'],
  ['assessments', 'Assessments'],
  ['report', 'Report'],
  ['history', 'History'],
  ['research', 'Research'],
];
export function WorkspaceNav({ route, section, onNavigate, timer }) {
  const [open, setOpen] = useState(false);
  const header = React.useRef(null);
  const toggle = React.useRef(null);
  const inTest =
    (route === 'tests' && section === 'room') ||
    (route === 'assessments' && section?.startsWith('take-'));
  useEffect(() => {
    if (!open) return;
    function close(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
      if (e.type === 'pointerdown' && !header.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  const go = (view, page) => {
    setOpen(false);
    onNavigate(view, page);
  };
  return (
    <header ref={header} className="studio-nav print:hidden">
      <nav aria-label="Workspace navigation" className="studio-links">
        <button
          aria-label="Rehearse Lift Home"
          onClick={() => go('landing')}
          className="brand-home"
        >
          <Logo size={23} showText />
        </button>
        <div className="studio-routes">
          {destinations.map(([id, label], i) => (
            <button
              key={id}
              aria-label={id === 'dashboard' && route !== 'dashboard' ? '← Dashboard' : label}
              className={i > 2 ? 'extra-route' : ''}
              aria-current={route === id ? 'page' : undefined}
              onClick={() => go(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="studio-actions">
          {route !== 'dashboard' && !inTest && timer.started && (
            <TimerLink timer={timer} onClick={() => go('dashboard')} />
          )}
          <button
            className="user-link"
            onClick={() => go('profile')}
            aria-label={currentAccount() ? 'Profile' : 'Sign in'}
          >
            <UserRound size={16} />
            <span>{currentAccount() ? 'Profile' : 'Sign in'}</span>
          </button>
          <button
            ref={toggle}
            aria-label="More destinations"
            aria-expanded={open}
            className="more-routes"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
        {open && (
          <div
            className="studio-menu"
            onKeyDown={(e) => {
              if (e.key === 'Tab' && !e.shiftKey && e.target === e.currentTarget.lastElementChild)
                setOpen(false);
            }}
          >
            {destinations.slice(3).map(([id, label]) => (
              <button key={id} onClick={() => go(id)}>
                {label}
              </button>
            ))}
            <button className="mobile-home" onClick={() => go('landing')}>
              Home
            </button>
            <button className="mobile-account" onClick={() => go('profile')}>
              {currentAccount() ? 'Profile' : 'Sign in'}
            </button>
            <button onClick={() => go('setup')}>Start interview</button>
            <button onClick={() => go('resume')}>Resume &amp; ATS</button>
            <button onClick={() => go('resume', 'roadmap')}>Roadmap</button>
            <button onClick={() => go('research', 'api-keys')}>API keys</button>
          </div>
        )}
      </nav>
    </header>
  );
}
