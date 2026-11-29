import { useCallback } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useGraph } from '../context/GraphContext';
import { getDetailsFull, getPersonCredits, searchMulti } from '../api/tmdb';
import { gatherCandidates } from '../api/gather';
import { toNode } from '../utils/graph';
import { personWorks, toPersonNode } from '../utils/person';
import { extractProfile, scorePool, pickTop } from '../utils/similarity';

const errorKey = (e) => (e?.friendly === 'rate_limit' ? 'rate_limit' : e?.friendly === 'invalid_key' ? 'invalid_key' : 'network_error');

export default function useExpandNode() {
  const g = useGraph();
  const { t } = useTranslation();
  const { settings, nodesRef, cacheRef, addNodes, setLoadingNodeId } = g;

  const expand = useCallback(async (node) => {
    if (!node) return;
    if (nodesRef.current.length >= settings.maxNodes) {
      toast(t('explore.max_nodes_reached'), { icon: '⚠️' });
      return;
    }
    setLoadingNodeId(node.id);
    try {
      // an actor/director as the origin: every credit becomes a card (placed by genre on the Genre Compass)
      if (node.type === 'person') {
        const cKey = `pcredits:${node.tmdbId}`;
        let credits = cacheRef.current.get(cKey);
        if (!credits) { credits = (await getPersonCredits(node.tmdbId)).data; cacheRef.current.set(cKey, credits); }
        const existing = new Set(nodesRef.current.map((n) => n.id));
        const { works } = personWorks(credits, node, { filter: settings.typeFilter, existing });
        const room = settings.maxNodes - nodesRef.current.length;
        const picks = works.slice(0, room);
        if (!picks.length) toast(t('explore.nothing_new'));
        else {
          addNodes(node.id, picks);
          if (works.length > picks.length) toast(t('explore.person_more', { n: picks.length, total: works.length }), { icon: 'ℹ️' });
        }
        return;
      }
      // 1) profile of the origin (genres, keywords, cast, crew): one call, cached
      const pKey = `profile:${node.id}`;
      let profile = cacheRef.current.get(pKey);
      if (!profile) {
        const { data } = await getDetailsFull(node.type, node.tmdbId);
        profile = extractProfile(node.type, data);
        cacheRef.current.set(pKey, profile);
      }
      // 2) evidence + scores for the active lens: cached per node + lens
      const sKey = `scored:${node.id}:${settings.lens}`;
      let scored = cacheRef.current.get(sKey);
      if (!scored) {
        const pool = await gatherCandidates(profile, settings.lens);
        scored = scorePool(pool, profile, settings.lens);
        cacheRef.current.set(sKey, scored);
      }
      // 3) pick the best new ones
      const room = settings.maxNodes - nodesRef.current.length;
      const count = Math.min(settings.similarCount, room);
      const existing = new Set(nodesRef.current.map((n) => n.id));
      const picks = pickTop(scored, { count, filter: settings.typeFilter, nodeType: node.type, existing, rootTitle: profile.title });
      if (!picks.length) toast(t('explore.nothing_new'));
      else addNodes(node.id, picks);
      if (count < settings.similarCount && picks.length) toast(t('explore.max_nodes_reached'), { icon: '⚠️' });
    } catch (e) {
      toast.error(t(`errors.${errorKey(e)}`));
    } finally {
      setLoadingNodeId(null);
    }
  }, [settings, nodesRef, cacheRef, addNodes, setLoadingNodeId, t]);

  const startFromItem = useCallback(async (item, mediaType) => {
    g.setRoot(toNode(item, mediaType, { isRoot: true }));
    await expand(g.nodesRef.current[0]);
  }, [g, expand]);

  const startFromPerson = useCallback(async (p) => {
    g.updateSettings({ layout: 'compass' });
    g.setRoot(toPersonNode(p));
    await expand(g.nodesRef.current[0]);
  }, [g, expand]);

  const startFromQuery = useCallback(async (query) => {
    if (!query.trim()) return;
    g.setStatus('loading');
    g.setError(null);
    try {
      const { data } = await searchMulti(query.trim());
      const filter = settings.typeFilter;
      const found = data.results.filter(
        (r) => (r.media_type === 'movie' || r.media_type === 'tv' || (r.media_type === 'person' && r.profile_path)) && (filter === 'all' || r.media_type === filter)
      );
      if (!found.length) { g.setStatus('empty'); return; }
      if (found[0].media_type === 'person') await startFromPerson(found[0]);
      else await startFromItem(found[0], found[0].media_type);
    } catch (e) {
      g.setError({ key: errorKey(e), retry: () => startFromQuery(query) });
      g.setStatus('error');
    }
  }, [g, settings.typeFilter, startFromItem, startFromPerson]);

  // re-run the current origin (used when the lens / filter changes, and by "Reset")
  const reseed = useCallback(async () => {
    const root = nodesRef.current[0];
    if (!root) return;
    g.setRoot({ ...root, x: undefined, y: undefined, vx: undefined, vy: undefined, fx: undefined, fy: undefined, expanded: false });
    await expand(nodesRef.current[0]);
  }, [g, nodesRef, expand]);

  return { expand, startFromItem, startFromPerson, startFromQuery, reseed };
}
