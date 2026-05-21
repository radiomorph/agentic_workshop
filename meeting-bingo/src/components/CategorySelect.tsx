import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../types';

interface Props {
  onSelect: (id: CategoryId) => void;
}

export function CategorySelect({ onSelect }: Props) {
  return (
    <div className="min-h-screen px-4 py-10 bg-slate-50">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Pick your buzzwords</h1>
          <p className="text-slate-600">Choose the category that matches your meeting.</p>
        </header>

        <div className="grid sm:grid-cols-3 gap-4">
          {CATEGORIES.map(cat => {
            const samples = cat.words.slice(0, 4).join(' · ');
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelect(cat.id)}
                className="text-left bg-white rounded-2xl shadow hover:shadow-lg border border-slate-200 hover:border-emerald-300 p-5 transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
              >
                <div className="text-3xl mb-2" aria-hidden="true">{cat.icon}</div>
                <h2 className="font-semibold text-slate-900">{cat.name}</h2>
                <p className="text-sm text-slate-600 mt-1">{cat.description}</p>
                <p className="text-xs text-slate-500 mt-3 italic">{samples}…</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
