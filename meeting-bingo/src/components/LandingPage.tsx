interface Props {
  onStart: () => void;
}

export function LandingPage({ onStart }: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-slate-50">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-xl p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="text-5xl">🎯</div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">Meeting Bingo</h1>
          <p className="text-slate-600">
            Turn your next meeting into a game. Squares auto-fill when buzzwords are spoken.
          </p>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
        >
          New Game
        </button>

        <div className="space-y-2 text-sm text-slate-600">
          <h2 className="font-semibold text-slate-900">How it works</h2>
          <ol className="list-decimal list-inside space-y-1">
            <li>Pick a buzzword category</li>
            <li>Get a 5×5 card; tap squares manually or enable the mic</li>
            <li>First row, column, or diagonal wins</li>
          </ol>
        </div>

        <p className="text-xs text-slate-500 text-center">
          Heads up: in most browsers, speech is transcribed by a cloud service, so
          your microphone audio leaves this device. Don't use auto-fill in
          confidential meetings.
        </p>
      </div>
    </div>
  );
}
