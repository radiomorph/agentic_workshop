interface Props {
  /** User accepted the notice — listening should start. */
  onConfirm: () => void;
  /** User backed out — listening should not start. */
  onCancel: () => void;
}

/**
 * One-time consent modal shown before the first microphone activation.
 *
 * Browser speech recognition (Chrome, Edge) transcribes audio with a cloud
 * service, so microphone audio leaves the device while listening is on. This
 * notice makes that explicit and lets the user back out before any audio is
 * captured. Remediates pen-test finding PEN-01.
 */
export function MicPrivacyNotice({ onConfirm, onCancel }: Props) {
  return (
    <div
      className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-30"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-notice-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full space-y-3">
        <div className="text-3xl text-center" aria-hidden="true">🎙️</div>
        <h2 id="mic-notice-title" className="text-lg font-bold text-slate-900 text-center">
          Before you turn on the mic
        </h2>
        <p className="text-sm text-slate-600">
          In most browsers — including Chrome and Edge — speech is transcribed by
          the browser's{' '}
          <span className="font-medium text-slate-800">cloud speech service</span>.
          Your microphone audio leaves this device while listening is on.
        </p>
        <p className="text-sm text-slate-600">
          Please don't use auto-fill during confidential meetings. You can always
          tap squares manually instead.
        </p>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="bg-slate-100 hover:bg-slate-200 text-slate-900 font-medium py-3 rounded-xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
          >
            Turn on mic
          </button>
        </div>
      </div>
    </div>
  );
}
