// Turns structured reasons ([{kind, values}]) into readable lines in the active language.
export function reasonLines(reasons = [], t) {
  return reasons.map((r) => {
    switch (r.kind) {
      case 'story': return { kind: 'story', text: t('reason.story', { v: r.values.join(', ') }) };
      case 'rec': return { kind: 'rec', text: t('reason.rec') };
      case 'genre': return { kind: 'genre', text: t('reason.genre', { v: r.values.map((g) => t(`genre.${g}`)).join(' · ') }) };
      case 'role': return { kind: 'role', text: t('reason.role', { v: r.values.join(', ') }) };
      case 'cast': return { kind: 'cast', text: t('reason.cast', { v: r.values.join(', ') }) };
      case 'crew': return { kind: 'crew', text: r.values.map((p) => t(`reason.${p.role}`, { v: p.name })).join(' · ') };
      default: return null;
    }
  }).filter(Boolean);
}
