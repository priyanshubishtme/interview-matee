import React from 'react';
import Modal from './Modal';

export default function InterviewRules({ minutes, onAccept, onClose }) {
  return (
    <Modal label="Proctoring instructions" onClose={onClose}>
      <p className="qt-caption">Before device check</p>
      <h2 className="qt-h2 mt-2">Proctoring instructions</h2>
      <p className="qt-body mt-2">Review these checks before enabling your devices.</p>
      <ul className="my-5 space-y-3 text-sm leading-relaxed text-white/80">
        {[
          [
            'Camera and mic',
            'Allow access on the next screen. Sit alone with your face visible and well lit.',
          ],
          [
            'During the call',
            'Stay in fullscreen. Leaving it pauses the call; repeated exits can end the session. Tab changes are logged.',
          ],
          [
            'Camera checks',
            'When available, the app checks for missing or extra faces and possible phones.',
          ],
          [
            'Background sound',
            'Sound without visible speech may be flagged for review. The app cannot identify who spoke. Flags do not change your answer score.',
          ],
          [
            'Recording',
            'Choose whether to record on the next screen. Voice or transcription services may process audio or text online.',
          ],
          [
            'Time limit',
            `Your ${minutes}-minute timer runs during pauses. At zero, the current answer is submitted and feedback follows.`,
          ],
        ].map(([title, detail]) => (
          <li
            key={title}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
          >
            <strong className="block text-white">{title}</strong>
            {detail}
          </li>
        ))}
      </ul>
      <button type="button" className="qt-btn-primary w-full" onClick={onAccept}>
        Check camera and mic
      </button>
    </Modal>
  );
}
