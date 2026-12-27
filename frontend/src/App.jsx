import Modal from './components/Modal';
import Account from './components/Account';
import { currentAccount } from './lib/account';
import React, { useState } from 'react';
import Navbar, { WorkspaceNav } from './components/Navbar';
import { usePracticeTimer } from './components/PracticeTimer';
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const ResumePage = React.lazy(() => import('./pages/ResumePage'));
const TestsPage = React.lazy(() => import('./pages/TestsPage'));
const AssessmentsPage = React.lazy(() => import('./pages/AssessmentsPage'));
const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const SetupPage = React.lazy(() => import('./pages/SetupPage'));
const DeviceCheckPage = React.lazy(() => import('./pages/DeviceCheckPage'));
const InterviewRoomPage = React.lazy(() => import('./pages/InterviewRoomPage'));
const loadReportPage = () => import('./pages/ReportPage');
const ReportPage = React.lazy(loadReportPage);
const HistoryPage = React.lazy(() => import('./pages/HistoryPage'));
const ResearchPage = React.lazy(() => import('./pages/ResearchPage'));
const QuestionsPage = React.lazy(() => import('./pages/QuestionsPage'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'));
import { recordSessionMemory } from './lib/profile';
import { loadSetupDraft, loadReports } from './lib/storage';

function getInitialRoute() {
  if (typeof window === 'undefined') return 'landing';
  const view = new URLSearchParams(window.location.search).get('view');
  if (view === 'profile' && !currentAccount()) return 'landing';
  if (
    [
      'dashboard',
      'resume',
      'tests',
      'assessments',
      'questions',
      'research',
      'history',
      'report',
      'setup',
      'profile',
    ].includes(view)
  )
    return view;
  return 'landing';
}

// Keep report selection in this history entry, out of URLs and server logs.
function reportForEntry() {
  const reports = loadReports();
  const id = history.state?.reportId;
  return id ? reports.find((r) => r.session_id === id) || null : reports[0] || null;
}
export default function App() {
  const [revision, setRevision] = useState(0);
  return (
    <React.Suspense fallback={<p className="p-12 text-white">Loading studio…</p>}>
      <Studio
        key={revision}
        signedIn={revision > 0}
        onAccountChange={() => setRevision((v) => v + 1)}
      />
    </React.Suspense>
  );
}
function Studio({ signedIn, onAccountChange }) {
  const [route, setRoute] = useState(
    signedIn && getInitialRoute() !== 'tests' ? 'profile' : getInitialRoute,
  );
  const timer = usePracticeTimer();
  const [login, setLogin] = useState(false);
  const [section, setSection] = useState(() => new URLSearchParams(location.search).get('page'));
  const [status, setStatus] = useState('ready');
  const [interviewMeta, setInterviewMeta] = useState(null);
  const [recordingMode, setRecordingMode] = useState('screen');
  const [recordingQuality, setRecordingQuality] = useState('standard');
  const [liveMediaStream, setLiveMediaStream] = useState(null);
  const [justFinished, setJustFinished] = useState(false);
  const [savedWithVideo, setSavedWithVideo] = useState(false);

  const [setupData, setSetupData] = useState(
    () =>
      loadSetupDraft() || {
        config: {
          role: 'Full-Stack Engineer',
          job_description: '',
          length_minutes: 10,
          difficulty: 'mid',
          focus: 'balanced',
          persona: 'female',
          voice: 'en-US-AriaNeural',
          resume_only: true,
        },
        resume: {
          filename: null,
          raw_text: '',
          char_count: 0,
          skills: [],
          projects: [],
          experience_lines: [],
        },
      },
  );
  const [activeReport, setActiveReport] = useState(reportForEntry);

  React.useEffect(() => {
    if (signedIn && getInitialRoute() !== 'tests') history.replaceState(null, '', '?view=profile');
  }, [signedIn]);
  React.useEffect(() => {
    const restore = () => {
      // A live room owns its media stream until the candidate exits.
      if (route === 'interview') {
        history.pushState(null, '', '?view=setup');
        window.dispatchEvent(new Event('room-exit-request'));
        return;
      }
      setLogin(false);
      setJustFinished(false);
      setSection(new URLSearchParams(location.search).get('page'));
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (getInitialRoute() === 'report') setActiveReport(reportForEntry());
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [route]);

  React.useEffect(() => {
    if (route === 'report' && activeReport) {
      history.replaceState({ ...history.state, reportId: activeReport.session_id }, '');
    }
  }, [route, section, activeReport]);
  const navigate = (nextRoute, sectionId = null, topic = '') => {
    if (nextRoute !== 'interview' && nextRoute !== 'check' && liveMediaStream) {
      liveMediaStream.getTracks().forEach((t) => t.stop());
      setLiveMediaStream(null);
    }
    if (route === 'interview' && nextRoute !== 'interview' && document.fullscreenElement)
      document.exitFullscreen?.().catch(() => {});
    if (nextRoute === 'signup' || (nextRoute === 'profile' && !currentAccount())) {
      setLogin(nextRoute);
      return;
    }
    if (nextRoute !== 'interview' && nextRoute !== 'check') {
      const url = new URL(location.pathname, location.origin);
      if (nextRoute !== 'landing') url.searchParams.set('view', nextRoute);
      if (sectionId) url.searchParams.set('page', sectionId);
      if (nextRoute === 'tests' && topic) url.searchParams.set('topic', topic);
      if (url.href !== location.href) history.pushState({ studio: true }, '', url);
    }
    setSection(sectionId);
    setRoute(nextRoute);
    if (nextRoute !== 'interview') setInterviewMeta(null);
    if (nextRoute !== 'report') setJustFinished(false);
    if (sectionId !== 'showcase') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {login && (
        <Modal label="Account" onClose={() => setLogin(false)}>
          <Account initialCreate={login === 'signup'} onChange={onAccountChange} />
        </Modal>
      )}
      {!['landing', 'interview', 'check', 'setup'].includes(route) && (
        <WorkspaceNav route={route} section={section} onNavigate={navigate} timer={timer} />
      )}
      {route === 'dashboard' && (
        <Dashboard
          timer={timer}
          onNavigate={navigate}
          onReport={(report) => {
            setActiveReport(report);
            setSavedWithVideo(false);
            navigate('report');
          }}
        />
      )}
      {route === 'resume' && (
        <ResumePage section={section} report={activeReport} onNavigate={navigate} />
      )}
      {route === 'tests' && <TestsPage key={section} section={section} onNavigate={navigate} />}
      {route === 'assessments' && (
        <AssessmentsPage section={section} onPage={(page) => navigate('assessments', page)} />
      )}
      {route === 'landing' && (
        <Navbar route={route} onNavigate={navigate} status={status} interviewMeta={null} />
      )}

      {route === 'landing' && (
        <LandingPage section={section} onNavigate={navigate} onStatusChange={setStatus} />
      )}

      {route === 'setup' && (
        <SetupPage
          section={section}
          initialState={setupData}
          onNavigate={navigate}
          onStatusChange={setStatus}
          onComplete={(data) => {
            setSetupData(data);
            navigate('check');
          }}
        />
      )}

      {route === 'check' && (
        <DeviceCheckPage
          setupData={setupData}
          onStatusChange={setStatus}
          onBack={() => navigate('setup', 'resume')}
          onStartRoom={(mode, stream, quality) => {
            // Cache this build's debrief before a long session can outlive a deployment.
            void loadReportPage().catch(() => {});
            setRecordingMode(mode || 'screen');
            setRecordingQuality(quality || 'standard');
            setLiveMediaStream(stream || null);
            navigate('interview');
          }}
        />
      )}

      {route === 'interview' && (
        <InterviewRoomPage
          setupData={setupData}
          initialStream={liveMediaStream}
          recordingMode={recordingMode}
          recordingQuality={recordingQuality}
          onStatusChange={setStatus}
          onMetaChange={setInterviewMeta}
          onExit={() => navigate('setup')}
          onFinished={(report, hasVideo) => {
            liveMediaStream?.getTracks().forEach((track) => track.stop());
            setLiveMediaStream(null);
            recordSessionMemory(report);
            setActiveReport(report);
            setSavedWithVideo(Boolean(hasVideo));
            setJustFinished(true);
            navigate('report');
          }}
        />
      )}

      {route === 'report' && (
        <ReportPage
          onPlan={() => navigate('resume', 'roadmap')}
          section={section}
          onPage={(name) => navigate('report', name)}
          activeReport={activeReport}
          justFinished={justFinished}
          savedWithVideo={savedWithVideo}
          onDismissPopup={() => setJustFinished(false)}
          onSelectReport={(r) => {
            setJustFinished(false);
            setActiveReport(r);
          }}
          onOpenHistory={() => {
            navigate('history');
            history.replaceState({ ...history.state, replayId: activeReport?.session_id }, '');
          }}
          onPracticeAgain={() => navigate('setup')}
          onStatusChange={setStatus}
        />
      )}

      {route === 'history' && (
        <HistoryPage
          replayId={history.state?.replayId}
          section={section}
          onPage={(name) => navigate('history', name)}
          onOpenReport={(r) => {
            setJustFinished(false);
            setActiveReport(r);
            navigate('report');
          }}
          onStartNew={() => navigate('setup')}
          onStatusChange={setStatus}
        />
      )}

      {route === 'research' && (
        <ResearchPage initialSection={section} onNavigate={navigate} onStatusChange={setStatus} />
      )}

      {route === 'profile' && (
        <ProfilePage
          onAccountChange={onAccountChange}
          onNavigate={navigate}
          onOpenReport={(r) => {
            setJustFinished(false);
            setActiveReport(r);
            navigate('report');
          }}
          onStatusChange={setStatus}
        />
      )}

      {route === 'questions' && (
        <QuestionsPage
          onNavigate={navigate}
          section={section}
          onPage={(name) => navigate('questions', name)}
          onStartMock={() => navigate('setup')}
          onStatusChange={setStatus}
        />
      )}
    </div>
  );
}
