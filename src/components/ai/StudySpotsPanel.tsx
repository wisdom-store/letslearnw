import { FormEvent, useState } from 'react';
import { ExternalLink, Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import { isSafeWebUrl, MapsPlace, searchStudySpots } from '../../lib/aiApi';
import { SafeMarkdown } from './SafeMarkdown';

const QUICK_QUERIES = [
  'Quiet coffee shops with Wi-Fi and outlets for coding',
  'Public libraries with study rooms nearby',
  'Coworking spaces good for focused software development',
];

export function StudySpotsPanel() {
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [places, setPlaces] = useState<MapsPlace[]>([]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Location is not available in this browser.');
      return;
    }
    setLocating(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocating(false);
      },
      () => {
        setLocError('Location permission denied. You can include a city name in your search instead.');
        setLocating(false);
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  };

  const runSearch = async (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (!clean || loading) return;

    setError(null);
    setLoading(true);
    try {
      const result = await searchStudySpots({
        query: clean,
        ...(coords ?? {}),
      });
      setAnswer(result.text);
      setPlaces(result.places);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not search study spots right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Find coding &amp; study spots
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Search libraries, cafes, coworking spaces, and tech meetup hubs grounded with Google Maps data.
            </p>
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={handleUseLocation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-[#2a3b4a] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-600 transition-colors shrink-0"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <span>{coords ? 'Location active' : 'Use my location'}</span>
          </button>
        </div>

        {coords && (
          <p className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
            Using nearby coordinates: {coords.latitude}, {coords.longitude}
          </p>
        )}
        {locError && (
          <p className="text-xs text-amber-700 dark:text-amber-300">{locError}</p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            maxLength={1000}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., Quiet libraries with Wi-Fi in Austin, or coding cafes near me"
            className="flex-1 rounded-xl border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Search Maps</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {QUICK_QUERIES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setQuery(preset);
                void runSearch(preset);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#22303c] text-xs text-slate-600 dark:text-slate-300 hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
            >
              {preset}
            </button>
          ))}
        </div>

        {error && (
          <div
            key={error}
            className="anim-shake px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}
      </div>

      {(answer || places.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {answer && (
            <div className={`anim-slide-left ${places.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-3`}>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recommendations
              </h3>
              <SafeMarkdown content={answer} />
            </div>
          )}

          {places.length > 0 && (
            <div className="anim-slide-right lg:col-span-5 bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Places on Google Maps
              </h3>
              <ul className="anim-stagger divide-y divide-slate-100 dark:divide-[#1e2a35]">
                {places.filter((p) => isSafeWebUrl(p.url)).map((place) => (
                  <li key={place.url} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <a
                      href={place.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{place.name || 'Open in Google Maps'}</span>
                      <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    </a>
                    {place.reviewSnippets.length > 0 && (
                      <div className="pl-6 space-y-1">
                        {place.reviewSnippets.map((snippet, idx) => (
                          <p
                            key={idx}
                            className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed"
                          >
                            &ldquo;{snippet}&rdquo;
                          </p>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
