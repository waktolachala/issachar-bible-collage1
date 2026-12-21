import { useMemo, useState } from 'react';
import { ArrowRight, BookMarked, Search } from 'lucide-react';
import { LIBRARY_RESOURCES, type ViewId } from '../data/ibcData';

interface LibraryViewProps {
  onNavigate: (view: ViewId) => void;
}

const CATEGORIES = [
  'All',
  'Curriculum Design',
  'Scripture & Exegesis',
  'Theology & Doctrine',
  'Ministry & Leadership',
  'Counseling & Care',
] as const;

export function LibraryView({ onNavigate }: LibraryViewProps) {
  const [category, setCategory] = useState<string>('All');
  const [searchText, setSearchText] = useState('');

  const items = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return LIBRARY_RESOURCES.filter((r) => {
      const catMatch = category === 'All' || r.category === category;
      const qMatch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [category, searchText]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
      <div className="pb-8 border-b border-[#e6d5de] max-w-2xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7a1c4b] mb-2">
          Digital Theological Library
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#521031] tracking-tight mb-2">
          Study Guides, Syllabi &amp; Reference Collection
        </h1>
        <p className="text-sm text-[#5f4b54] leading-relaxed">
          Curated handbooks, assessment rubrics, doctrinal statements, and departmental course guides supporting Certificate, Diploma, Bachelor, and Master’s study.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#7a1c4b] text-white border-[#7a1c4b]'
                  : 'bg-white text-[#521031] border-[#e6d5de] hover:border-[#7a1c4b]/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#5f4b54] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search library resources..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#e6d5de] rounded-lg text-sm focus:outline-none focus:border-[#7a1c4b]"
          />
        </div>
      </div>

      <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((res) => (
          <article key={res.id} className="bg-white border border-[#e6d5de] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#7a1c4b] mb-2">
                <BookMarked className="w-3.5 h-3.5 shrink-0" />
                <span>{res.category}</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#2a1f24] mb-1">
                {res.title}
              </h2>
              <p className="text-xs text-[#2e7d32] font-medium mb-3">
                {res.format} · {res.author}
              </p>
              <p className="text-sm text-[#5f4b54] leading-relaxed">{res.description}</p>
            </div>

            {res.linkedView && (
              <div className="mt-5 pt-4 border-t border-[#f1e6ec]">
                <button
                  type="button"
                  onClick={() => onNavigate(res.linkedView!)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7a1c4b] hover:text-[#521031] cursor-pointer"
                >
                  Open Resource
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
