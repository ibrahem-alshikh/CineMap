import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { getImageUrl } from '../../api/tmdb';
import { useTheme } from '../../context/ThemeContext';
import { KIND_COLORS, NODE_COLORS } from '../../utils/lenses';
import { COMPASS_RX, COMPASS_RY, COMPASS_ZONES } from '../../utils/compass';
import { packCompass } from '../../utils/compassLayout';

const CARD_W = 158, CARD_H = 52, POSTER_W = 36, R = 12;
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idOf = (v) => (v && typeof v === 'object' ? v.id : v);
const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fit(ctx, s, maxW) {
  if (ctx.measureText(s).width <= maxW) return s;
  let t = s;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
function wrapLines(ctx, text, maxW, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const test = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxW || !cur) cur = test;
    else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) { cur = words.slice(i).join(' '); break; }
    }
  }
  lines.push(cur);
  return lines.map((l) => fit(ctx, l, maxW));
}

// custom d3 forces ────────────────────────────────────────────────────────────
function makeRectCollide() {
  let ns = [];
  const f = () => {
    for (let i = 0; i < ns.length; i++) {
      for (let j = i + 1; j < ns.length; j++) {
        const a = ns[i], b = ns[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const ox = ((a._w || CARD_W) + (b._w || CARD_W)) / 2 + 14 - Math.abs(dx);
        const oy = ((a._h || CARD_H) + (b._h || CARD_H)) / 2 + 12 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox * 0.06; a.vx -= s; b.vx += s; }
          else { const s = (dy < 0 ? -1 : 1) * oy * 0.06; a.vy -= s; b.vy += s; }
        }
      }
    }
  };
  f.initialize = (n) => { ns = n; };
  return f;
}
/**
 * Canvas graph. Every title is a soft rounded card (poster + title + meta).
 * Click = select, double click = expand.
 */
const GraphView = forwardRef(function GraphView(
  { nodes, links, selectedNodeId, loadingNodeId, layout, onNodeClick, onNodeDoubleClick, labels, describeLink },
  ref
) {
  const { theme } = useTheme();
  const { i18n } = useTranslation();
  const arabic = i18n.language?.startsWith('ar');
  const [highlightId, setHighlightId] = useState(null);
  const dark = theme === 'dark';
  const wrapRef = useRef(null);
  const fgRef = useRef(null);
  const imgCache = useRef(new Map());
  const lastClick = useRef({ id: null, time: 0 });
  const fitOnStop = useRef(true);
  const hoverId = useRef(null);
  const [size, setSize] = useState({ w: 600, h: 500 });

  useImperativeHandle(ref, () => ({
    zoomIn: () => fgRef.current?.zoom(fgRef.current.zoom() * 1.4, 250),
    zoomOut: () => fgRef.current?.zoom(fgRef.current.zoom() / 1.4, 250),
    fit: () => fgRef.current?.zoomToFit(500, 90),
  }));

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tween = useRef(0);
  const [awake, setAwake] = useState(true);
  const sleepTimer = useRef(null);
  // Redraw continuously only while something moves (saves CPU: the page stays responsive)
  const wake = useCallback((ms = 2000) => {
    setAwake(true);
    clearTimeout(sleepTimer.current);
    sleepTimer.current = setTimeout(() => setAwake(false), ms);
  }, []);
  useEffect(() => () => { clearTimeout(sleepTimer.current); cancelAnimationFrame(tween.current); }, []);
  useEffect(() => { wake(2600); }, [selectedNodeId, loadingNodeId, nodes.length, layout, theme, wake]);

  // forces for the free layout
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    fg.d3Force('charge')?.strength(-420).distanceMax(750);
    fg.d3Force('link')?.distance(240).strength(0.3);
    fg.d3Force('rectCollide', makeRectCollide());
  }, []);

  // Free layout: physics. Genre Compass: every card is pinned to its computed spot, animated there.
  const rootId = nodes[0]?.id;
  // Best Match: compare the original affinity scores of displayed root neighbours.
  const root = nodes[0];
  const bestLink = root && root.type !== 'person' ? links.reduce((best, link) => {
    if (idOf(link.source) !== rootId || idOf(link.target) === rootId ||
        !Number.isFinite(link.score) || link.score <= 0) return best;
    return !best || link.score > best.score ? link : best;
  }, null) : null;
  const bestNode = bestLink ? nodes.find(n => n.id === idOf(bestLink.target)) : null;
  const bestId = bestNode?.id;
  const bestLabel = bestNode?.label;
  const bestScore = bestLink?.score;

  useEffect(() => {
    if (!bestId) { setHighlightId(null); return; }
    setHighlightId(bestId);
    const notice = toast.success(
      `${arabic ? 'أفضل اقتراح' : 'Best match'}: ${bestLabel}`,
      { duration: 5000, id: 'cinemap-best-match' }
    );
    const timer = setTimeout(() => {
      setHighlightId(null);
      wake(300);
    }, 5000);
    return () => { clearTimeout(timer); toast.dismiss(notice); };
  }, [root, bestId, bestLabel, bestScore, arabic, wake]);

  useEffect(() => {
    const fg = fgRef.current;
    cancelAnimationFrame(tween.current);
    if (!fg || !nodes.length) return;
    fitOnStop.current = true;
    if (layout === 'compass') {
      packCompass(nodes);
      const from = nodes.map((n) => [n.x ?? 0, n.y ?? 0]);
      const t0 = performance.now();
      const D = 750;
      const step = (now) => {
        const p = Math.min(1, (now - t0) / D);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        nodes.forEach((n, i) => {
          n.fx = from[i][0] + (n._cx - from[i][0]) * e;
          n.fy = from[i][1] + (n._cy - from[i][1]) * e;
        });
        if (p < 1) tween.current = requestAnimationFrame(step);
      };
      tween.current = requestAnimationFrame(step);
    } else {
      nodes.forEach((n) => { n.fx = undefined; n.fy = undefined; });
    }
    fg.d3ReheatSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, nodes.length, rootId]);

  const graphData = useMemo(() => ({ nodes, links }), [nodes, links]);

  const getImg = (path) => {
    let e = imgCache.current.get(path);
    if (!e) {
      const img = new Image();
      e = { img, loaded: false };
      img.onload = () => { e.loaded = true; };
      img.src = getImageUrl(path, 'w200');
      imgCache.current.set(path, e);
    }
    return e.loaded ? e.img : null;
  };

  const C = dark
    ? { card: '#1F2636', text: '#F3EFE6', muted: '#A9B3C4', shadow: 'rgba(0,0,0,.5)' }
    : { card: '#FFFFFF', text: '#161A24', muted: '#4F566A', shadow: 'rgba(22,26,36,.22)' };

  const paintNode = (node, ctx, scale) => {
    const now = Date.now();
    const p = node._born ? Math.min(1, (now - node._born) / 550) : 1;
    const appear = Math.max(0.01, node._born ? easeOutBack(p) : 1);
    const hov = hoverId.current === node.id;
    const selected = node.id === selectedNodeId;
    const recommended = node.id === highlightId;
    node._s = (node._s ?? 1) + ((hov ? 1.07 : 1) - (node._s ?? 1)) * 0.2;
    const dim = selectedNodeId && !node.isRoot && !selected && !recommended;
    node._a = (node._a ?? 1) + ((dim ? 0.5 : 1) - (node._a ?? 1)) * 0.14;
    const base = node.isRoot ? 1.25 : 1;
    node._w = CARD_W * base;
    node._h = CARD_H * base;

    const typeColor = NODE_COLORS[node.type];
    const x = -CARD_W / 2, y = -CARD_H / 2;
    ctx.save();
    ctx.globalAlpha = node._a * Math.min(1, p * 2.5);
    ctx.translate(node.x, node.y);
    ctx.scale(node._s * appear * base, node._s * appear * base);

    // hard "paper" shadow (cheap, and matches the site's printed look)
    ctx.fillStyle = C.shadow;
    rr(ctx, x + 3, y + 4, CARD_W, CARD_H, R);
    ctx.fill();
    if (selected || node.isRoot) { ctx.shadowColor = node.isRoot ? '#FFD27A' : typeColor; ctx.shadowBlur = selected ? 26 : 16; }
    if (recommended) {
      ctx.shadowColor = '#FFD54A';
      ctx.shadowBlur = 24 + 12 * Math.sin(now / 180);
    }
    ctx.fillStyle = C.card;
    rr(ctx, x, y, CARD_W, CARD_H, R);
    ctx.fill();
    ctx.shadowBlur = 0;

    // poster
    ctx.save();
    rr(ctx, x, y, CARD_W, CARD_H, R);
    ctx.clip();
    const img = node.poster ? getImg(node.poster) : null;
    if (img) {
      const tr = POSTER_W / CARD_H, ir = img.width / img.height;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; } else { sh = img.width / tr; sy = (img.height - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, x, y, POSTER_W, CARD_H);
    } else { ctx.fillStyle = hexA(typeColor, 0.4); ctx.fillRect(x, y, POSTER_W, CARD_H); }
    ctx.restore();

    // border
    rr(ctx, x, y, CARD_W, CARD_H, R);
    ctx.lineWidth = selected ? 2.8 : node.isRoot ? 2.4 : 1.6;
    ctx.strokeStyle = selected ? (dark ? '#FFFFFF' : '#161A24') : node.isRoot ? NODE_COLORS.root : typeColor;
    ctx.stroke();

    // text
    const tx = x + POSTER_W + 9, maxW = CARD_W - POSTER_W - 16;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 11.5px "DM Sans", Tajawal, sans-serif';
    if (node._linesFor !== node.label) { node._lines = wrapLines(ctx, node.label, maxW, 2); node._linesFor = node.label; }
    const lh = 13.5;
    const blockH = node._lines.length * lh + 13;
    let ty = -blockH / 2;
    ctx.fillStyle = C.text;
    node._lines.forEach((l) => { ctx.fillText(l, tx, ty); ty += lh; });
    ctx.font = '500 9px "DM Sans", Tajawal, sans-serif';
    ctx.fillStyle = C.muted;
    const meta = node.type === 'person' ? (node.dept || labels.person) : `${node.year} · ★ ${node.rating ? node.rating.toFixed(1) : '—'} · ${node.type === 'movie' ? labels.movie : labels.tv}`;
    ctx.fillText(fit(ctx, meta, maxW), tx, ty + 2);

    // badge: match % (or ORIGIN for the root)
    const badge = node.isRoot ? labels.origin : node.match ? `${node.match}%` : null;
    if (badge) {
      ctx.font = '700 8.5px "DM Sans", Tajawal, sans-serif';
      const bw = ctx.measureText(badge).width + 12;
      ctx.fillStyle = node.isRoot ? NODE_COLORS.root : '#161A24';
      rr(ctx, x + CARD_W - bw + 6, y - 8, bw, 16, 8);
      ctx.fill();
      ctx.fillStyle = node.isRoot ? '#161A24' : '#FFD27A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, x + CARD_W - bw / 2 + 6, y + 0.5);
    }

    // Temporary golden outline and label for the best recommendation.
    if (recommended) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#FFD54A';
      ctx.shadowColor = '#FFD54A';
      ctx.shadowBlur = 14 + 8 * Math.sin(now / 180);
      ctx.lineWidth = 2.5;
      rr(ctx, x - 4, y - 4, CARD_W + 8, CARD_H + 8, R + 3);
      ctx.stroke();
      ctx.shadowBlur = 0;
      const tag = arabic ? 'أفضل اقتراح' : 'BEST MATCH';
      ctx.font = '700 10px "DM Sans", Tajawal, sans-serif';
      const tw = ctx.measureText(tag).width + 16;
      ctx.fillStyle = '#FFD54A';
      rr(ctx, -tw / 2, y + CARD_H + 8, tw, 18, 8);
      ctx.fill();
      ctx.fillStyle = '#161A24';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, 0, y + CARD_H + 17);
      ctx.restore();
    }

    // marching-ants border while this card is expanding
    if (node.id === loadingNodeId) {
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -now / 35;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FFD27A';
      rr(ctx, x - 5, y - 5, CARD_W + 10, CARD_H + 10, R + 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  };

  const isHot = (l) => selectedNodeId && (idOf(l.source) === selectedNodeId || idOf(l.target) === selectedNodeId);

  const ZONE_TINT = { tl: '91,155,239', tr: '240,160,75', bl: '79,179,169', br: '226,114,91' };
  const renderPre = (ctx, scale) => {
    if (layout !== 'compass') return;
    ctx.save();
    const ex = COMPASS_RX * 1.3, ey = COMPASS_RY * 1.4, gap = 8;
    COMPASS_ZONES.forEach((z) => {
      const tint = ZONE_TINT[z.id];
      const x = z.x < 0 ? -ex : gap, y = z.y < 0 ? -ey : gap;
      rr(ctx, x, y, ex - gap, ey - gap, 34);
      ctx.fillStyle = `rgba(${tint},${dark ? 0.08 : 0.1})`;
      ctx.fill();
      ctx.lineWidth = 1.4 / Math.min(1, scale + 0.3);
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = `rgba(${tint},${dark ? 0.35 : 0.45})`;
      ctx.stroke();
      ctx.setLineDash([]);
      const zl = labels.zones[z.id];
      ctx.textAlign = z.x < 0 ? 'left' : 'right';
      ctx.textBaseline = 'top';
      const tx = z.x < 0 ? -ex + 22 : ex - 22;
      const ty = z.y < 0 ? -ey + 18 : ey - 62;
      ctx.fillStyle = `rgba(${tint},${dark ? 0.75 : 0.9})`;
      ctx.font = '800 26px "DM Sans", Cairo, sans-serif';
      ctx.fillText(zl.title, tx, ty);
      ctx.font = '500 13px "DM Sans", Tajawal, sans-serif';
      ctx.fillStyle = dark ? 'rgba(243,239,230,.55)' : 'rgba(22,26,36,.55)';
      ctx.fillText(zl.sub, tx, ty + 32);
    });
    ctx.restore();
  };

  const handleClick = (node) => {
    const now = Date.now();
    const last = lastClick.current;
    if (last.id === node.id && now - last.time < 350) {
      lastClick.current = { id: null, time: 0 };
      onNodeDoubleClick?.(node);
    } else {
      lastClick.current = { id: node.id, time: now };
      onNodeClick?.(node);
    }
  };

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <ForceGraph2D
        ref={fgRef}
        width={size.w}
        height={size.h}
        graphData={graphData}
        backgroundColor="rgba(0,0,0,0)"
        nodeCanvasObject={paintNode}
        nodePointerAreaPaint={(node, color, ctx) => {
          ctx.fillStyle = color;
          rr(ctx, node.x - (node._w || CARD_W) / 2, node.y - (node._h || CARD_H) / 2, node._w || CARD_W, node._h || CARD_H, R);
          ctx.fill();
        }}
        onRenderFramePre={renderPre}
        nodeLabel={(n) => `<div class="cm-tip"><b>${esc(n.label)}</b><span>${esc(n.year)} · ★ ${n.rating ? n.rating.toFixed(1) : '—'}${n.match ? ` · ${n.match}%` : ''}</span></div>`}
        linkLabel={(l) => { const d = describeLink?.(l); return d ? `<div class="cm-tip"><span>${esc(d)}</span></div>` : ''; }}
        linkColor={(l) => hexA(KIND_COLORS[l.kind] || '#9AA7B8', isHot(l) ? 1 : selectedNodeId ? 0.28 : 0.7)}
        linkWidth={(l) => (1.2 + Math.min(3, (l.score || 0) * 1.1)) * (isHot(l) ? 1.5 : 1)}
        linkCurvature={0.1}
        linkDirectionalParticles={(l) => (isHot(l) ? 3 : 0)}
        linkDirectionalParticleWidth={3.2}
        linkDirectionalParticleSpeed={0.008}
        linkDirectionalParticleColor={(l) => KIND_COLORS[l.kind] || '#FFD27A'}
        onNodeHover={(n) => { hoverId.current = n ? n.id : null; wake(1400); if (wrapRef.current) wrapRef.current.style.cursor = n ? 'pointer' : 'grab'; }}
        onNodeClick={handleClick}
        onBackgroundClick={() => onNodeClick?.(null)}
        autoPauseRedraw={!(awake || loadingNodeId || highlightId)}
        enableNodeDrag={layout !== 'compass'}
        cooldownTicks={160}
        d3VelocityDecay={0.32}
        onEngineStop={() => {
          if (fitOnStop.current && fgRef.current) { fgRef.current.zoomToFit(600, 90); fitOnStop.current = false; }
        }}
      />
    </div>
  );
});

export default GraphView;
