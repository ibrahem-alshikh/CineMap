export default function SectionTitle({ kicker, title, right }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {kicker && <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-gold">✺ {kicker}</p>}
        <h2 className="font-display text-3xl font-bold text-ink dark:text-cream md:text-4xl">{title}</h2>
      </div>
      {right}
    </div>
  );
}
