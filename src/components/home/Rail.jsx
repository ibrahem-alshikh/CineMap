import { useRef } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

// Horizontal scroller with snap + arrow buttons
export default function Rail({ children }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow = 'absolute top-1/3 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-gold bg-ink text-sand shadow-lg transition hover:scale-110 md:flex';
  return (
    <div className="group/rail relative">
      <button onClick={() => scroll(-1)} className={`${arrow} -start-4 rtl:rotate-180`} aria-label="Previous"><FiChevronLeft /></button>
      <div ref={ref} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-4 pt-2">{children}</div>
      <button onClick={() => scroll(1)} className={`${arrow} -end-4 rtl:rotate-180`} aria-label="Next"><FiChevronRight /></button>
    </div>
  );
}
