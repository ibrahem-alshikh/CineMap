// Cinema-marquee ticker of trending titles
export default function Marquee({ items, label }) {
  if (!items.length) return null;
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden border-b border-ink bg-ink py-2.5 text-sand dark:border-gold" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-display text-lg italic">
        {row.map((t, i) => <span key={i} className="flex items-center gap-8">{i % items.length === 0 && <b className="not-italic text-gold">{label}</b>}{t}<span className="text-gold">✺</span></span>)}
      </div>
    </div>
  );
}
