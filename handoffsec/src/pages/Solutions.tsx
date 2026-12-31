import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  ExternalLink,
  AlertCircle,
  Clock,
  ArrowRight,
  ChevronLeft,
  Eye,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { SolutionArticle } from '../types';

const CATEGORIES = [
  'All',
  'Account recovery',
  'Social media restrictions',
  'Online financial fraud',
  'Fraud calls & vishing',
  'Sexual harassment & cyberstalking',
  'Phishing and malicious links',
  'Malware & device compromise',
  'Identity theft',
  'Unauthorized account access',
];

export function Solutions() {
  const navigate = useNavigate();
  const [articles, setArticles] = useState<SolutionArticle[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<SolutionArticle | null>(null);
  const [loading, setLoading] = useState(true);

  const loadArticles = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (category !== 'All') q.set('category', category);
      const data = await apiRequest<{ articles: SolutionArticle[] }>(`/api/solutions?${q.toString()}`);
      setArticles(data.articles || []);
    } catch {
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadArticles, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category]);

  const openArticle = async (slug: string) => {
    try {
      const data = await apiRequest<{ article: SolutionArticle }>(`/api/solutions/${slug}`);
      setSelected(data.article);
    } catch {
      const fallback = articles.find((a) => a.slug === slug);
      if (fallback) setSelected(fallback);
    }
  };

  if (selected) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#155EEF]"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Knowledge Base
        </button>

        <article className="hs-card p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-[#155EEF] border border-blue-100">
                {selected.category}
              </span>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {selected.platform}
              </span>
              {selected.estimatedTime && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="w-3.5 h-3.5" /> {selected.estimatedTime}
                </span>
              )}
              {selected.views !== undefined && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Eye className="w-3.5 h-3.5" /> {selected.views} views
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#172B4D]">{selected.title}</h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2">{selected.summary}</p>
          </div>

          {selected.whyItHappens && selected.whyItHappens.length > 0 && (
            <section>
              <h2 className="text-base font-semibold text-[#172B4D] mb-2.5">Why this might happen</h2>
              <ul className="space-y-1.5 text-sm text-slate-600">
                {selected.whyItHappens.map((reason, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#155EEF] font-bold mt-0.5">•</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-base font-semibold text-[#172B4D] mb-3">Step-by-step recovery instructions</h2>
            <div className="space-y-3">
              {selected.steps.map((st, idx) => (
                <div key={idx} className="flex items-start gap-3.5 p-4 rounded-xl bg-[#F4F8FF]/70 border border-blue-100">
                  <div className="w-7 h-7 rounded-full bg-[#155EEF] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#172B4D]">{st.title}</div>
                    <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{st.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {selected.officialLinks?.length > 0 && (
            <section>
              <h2 className="text-base font-semibold text-[#172B4D] mb-2.5">Official platform support links</h2>
              <div className="flex flex-wrap gap-2.5">
                {selected.officialLinks.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-xs font-medium text-[#155EEF] transition-colors"
                  >
                    {lnk.label}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </section>
          )}

          <section className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#172B4D]">When to file a formal complaint</h3>
                <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">{selected.whenToFile}</p>
              </div>
            </div>
          </section>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-sm text-slate-600">
              Tried these steps and still stuck? We can help you submit a structured complaint.
            </div>
            <button
              onClick={() =>
                navigate(
                  `/report?platform=${encodeURIComponent(
                    selected.platform === 'All Platforms' ? 'Others' : selected.platform
                  )}&issue=${encodeURIComponent(`I tried the self-help guide "${selected.title}" but my problem is not resolved.`)}`
                )
              }
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium shrink-0 transition-colors"
            >
              Problem Not Resolved? File a Complaint
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">Self-Help Knowledge Base</h1>
          <p className="text-sm text-slate-500 mt-1">
            Official, plain-language recovery guides to fix common issues quickly before escalating.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Instagram, scam, WhatsApp…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              category === cat
                ? 'bg-[#155EEF] text-white border-[#155EEF]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-[#155EEF]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="hs-card p-8 text-center text-sm text-slate-500">Loading guides…</div>
      ) : articles.length === 0 ? (
        <div className="hs-card p-10 text-center">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-[#172B4D]">No guides matched your search</p>
          <p className="text-xs text-slate-500 mt-1">Try another keyword or talk directly with our AI assistant.</p>
          <button
            onClick={() => navigate('/report')}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#155EEF] text-white text-xs font-medium"
          >
            Ask AI Assistant <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {articles.map((art) => (
            <button
              key={art.slug}
              onClick={() => openArticle(art.slug)}
              className="hs-card hs-card-hover p-5 text-left flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-[#155EEF] border border-blue-100">
                    {art.platform}
                  </span>
                  {art.estimatedTime && (
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {art.estimatedTime}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-[#172B4D] leading-snug">{art.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{art.summary}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 truncate pr-2">{art.category}</span>
                <span className="font-semibold text-[#155EEF] inline-flex items-center gap-1 shrink-0">
                  Read guide <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
