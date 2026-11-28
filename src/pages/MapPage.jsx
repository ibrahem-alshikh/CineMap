import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import SearchBar from '../components/search/SearchBar';
import GraphView from '../components/graph/GraphView';
import GraphControls from '../components/graph/GraphControls';
import GraphSettings from '../components/graph/GraphSettings';
import LensBar from '../components/graph/LensBar';
import NodePanel from '../components/graph/NodePanel';
import ErrorState from '../components/ui/ErrorState';
import Loader from '../components/ui/Loader';
import { useGraph } from '../context/GraphContext';
import useExpandNode from '../hooks/useExpandNode';
import { getMovieDetails, getTVDetails, getPerson } from '../api/tmdb';
import { reasonLines } from '../utils/reasons';

const SUGGESTIONS = ['Interstellar', 'Breaking Bad', 'Spirited Away', 'Parasite', 'Dark', 'The Dark Knight'];

export default function MapPage() {
  const { t } = useTranslation();
  const g = useGraph();
  const { expand, startFromItem, startFromPerson, startFromQuery, reseed } = useExpandNode();
  const [params, setParams] = useSearchParams();
  const graphRef = useRef(null);
  const handled = useRef(null);
  const firstRun = useRef(true);

  const selected = g.nodes.find((n) => n.id === g.selectedNodeId) || null;
  const selectedReasons = useMemo(() => {
    if (!selected) return [];
    const l = g.links.find((x) => (x.target?.id || x.target) === selected.id);
    return l?.reasons || [];
  }, [selected, g.links]);

  // ?focus=movie-27205 ("View in map") and ?q=interstellar (home page search)
  const focus = params.get('focus');
  const q = params.get('q');
  const personParam = params.get('person');
  useEffect(() => {
    const token = focus ? `f:${focus}` : personParam ? `p:${personParam}` : q ? `q:${q}` : null;
    if (!token || handled.current === token) return;
    handled.current = token;
    if (personParam) {
      (async () => {
        g.setStatus('loading');
        try { const { data } = await getPerson(personParam); await startFromPerson(data); }
        catch { g.setError({ key: 'network_error', retry: () => { handled.current = null; setParams({ person: personParam }); } }); g.setStatus('error'); }
      })();
    } else if (focus) {
      const [type, id] = focus.split('-');
      if (!['movie', 'tv'].includes(type) || !id) return;
      (async () => {
        g.setStatus('loading');
        try {
          const { data } = await (type === 'movie' ? getMovieDetails(id) : getTVDetails(id));
          await startFromItem(data, type);
        } catch {
          g.setError({ key: 'network_error', retry: () => { handled.current = null; setParams({ focus }); } });
          g.setStatus('error');
        }
      })();
    } else startFromQuery(q);
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, q, personParam]);

  // changing the lens or the type filter rebuilds the map from the same origin
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (g.nodes.length) reseed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.settings.lens, g.settings.typeFilter]);

  const describeLink = (l) => reasonLines(l.reasons, t).map((r) => r.text).join('  •  ');
  const labels = {
    movie: t('common.movie'), tv: t('common.tv_show'), person: t('common.person'), origin: t('explore.origin'),
    zones: Object.fromEntries(['tl', 'tr', 'bl', 'br'].map((z) => [z, { title: t(`zone.${z}.title`), sub: t(`zone.${z}.sub`) }])),
  };

  const overlay = (() => {
    if (g.status === 'loading') return <Loader size={56} />;
    if (g.status === 'error') return <ErrorState message={t(`errors.${g.error?.key || 'network_error'}`)} onRetry={g.error?.retry} />;
    if (g.status === 'empty') return <p className="px-6 text-center text-slate-600 dark:text-slate-300">🔎 {t('explore.no_results')}</p>;
    if (g.status === 'idle') {
      return (
        <div className="px-6 text-center">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto mb-5 flex w-fit items-center gap-3">
            {[-6, 0, 6].map((r, i) => (
              <motion.div key={i} animate={{ y: [0, -8, 0] }} transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
                className="h-16 w-28 rounded-xl border-2 border-gold/60 bg-surface shadow-[4px_4px_0_0_rgba(22,26,36,.35)] dark:bg-surface-dark" style={{ rotate: r }} />
            ))}
          </motion.div>
          <p className="font-display text-xl text-ink dark:text-cream">{t('explore.empty_state')}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-500">{t('explore.try_these')}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => <button key={s} onClick={() => startFromQuery(s)} className="chip hover:bg-fern/10 dark:hover:bg-sand/10">{s}</button>)}
          </div>
        </div>
      );
    }
    return null;
  })();

  return (
    <div className="flex h-[calc(100vh-4rem)] min-h-[600px] flex-col">
      <div className="relative z-30 space-y-3 border-b border-slate-200 bg-surface/90 px-3 py-3 backdrop-blur dark:border-slate-700 dark:bg-surface-dark/90">
        <SearchBar onSearch={(s) => startFromQuery(s)} onSelect={(item, type) => (type === 'person' ? startFromPerson(item) : startFromItem(item, type))} typeFilter={g.settings.typeFilter} />
        <LensBar lens={g.settings.lens} onChange={(lens) => g.updateSettings({ lens })} />
        <GraphSettings settings={g.settings} onChange={g.updateSettings} />
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <GraphView
            ref={graphRef}
            nodes={g.nodes}
            links={g.links}
            selectedNodeId={g.selectedNodeId}
            loadingNodeId={g.loadingNodeId}
            layout={g.settings.layout}
            labels={labels}
            describeLink={describeLink}
            onNodeClick={(n) => g.setSelectedNodeId(n ? n.id : null)}
            onNodeDoubleClick={(n) => { g.setSelectedNodeId(n.id); expand(n); }}
          />
          {overlay && <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg/80 backdrop-blur-[2px] dark:bg-bg-dark/80">{overlay}</div>}
        </div>

        {selected && (
          <div className="fixed inset-x-0 bottom-0 z-30 max-h-[68vh] overflow-hidden rounded-t-3xl border-t border-slate-200 shadow-2xl dark:border-slate-700 md:static md:z-auto md:max-h-none md:w-80 md:flex-none md:rounded-none md:border-s md:border-t-0 md:shadow-none lg:w-[22rem]">
            <NodePanel node={selected} reasons={selectedReasons} onClose={() => g.setSelectedNodeId(null)} onExpand={expand} expanding={g.loadingNodeId === selected.id} />
          </div>
        )}
      </div>

      <GraphControls
        onReset={reseed}
        onZoomIn={() => graphRef.current?.zoomIn()}
        onZoomOut={() => graphRef.current?.zoomOut()}
        onFit={() => graphRef.current?.fit()}
        stats={g.stats}
        disabled={g.nodes.length === 0}
      />
    </div>
  );
}
