import { COMPASS_RX, COMPASS_RY } from './compass';

const CARD_W = 158, CARD_H = 52;
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

// Deterministic "Genre Compass" layout (no physics, so no jitter and no overlaps):
// every card goes to the spot of its genres; if that spot is taken, the nearest free spot is used (spiral search).
// Nodes are placed in insertion order, so cards that are already on the map keep their place when new ones arrive.
export function packCompass(nodes) {
  const placed = [];
  nodes.forEach((n) => {
    const k = n.isRoot ? 1.25 : 1;
    const w = CARD_W * k + 22, h = CARD_H * k + 18;
    let tx = 0, ty = 0;
    if (!n.isRoot) {
      const j = hash(n.id);
      tx = (n.tx || 0) * COMPASS_RX + ((j % 41) - 20);
      ty = (n.ty || 0) * COMPASS_RY + (((j >> 6) % 25) - 12);
    }
    const free = (x, y) => !placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.y - y) < (p.h + h) / 2);
    let pos = free(tx, ty) ? { x: tx, y: ty } : null;
    const phase = (hash(n.id) % 360) * (Math.PI / 180);
    for (let r = 26; !pos && r < 4000; r += 26) {
      const steps = Math.max(8, Math.round((2 * Math.PI * r) / 48));
      for (let s = 0; s < steps; s++) {
        const a = phase + (s / steps) * 2 * Math.PI;
        const x = tx + Math.cos(a) * r * 1.6; // cards are wide: search wider than tall
        const y = ty + Math.sin(a) * r;
        if (free(x, y)) { pos = { x, y }; break; }
      }
    }
    pos = pos || { x: tx, y: ty };
    n._cx = pos.x;
    n._cy = pos.y;
    placed.push({ x: pos.x, y: pos.y, w, h });
  });
}
