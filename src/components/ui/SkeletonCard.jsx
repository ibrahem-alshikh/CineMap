export default function SkeletonCard() {
  return (
    <div aria-hidden="true" className="rounded-md border border-slate-300 bg-white p-1.5 dark:border-slate-600 dark:bg-forest">
      <div className="aspect-[2/3] animate-shimmer rounded-[3px] bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 bg-[length:200%_100%] dark:from-slate-700 dark:via-slate-600 dark:to-slate-700" />
      <div className="mt-2 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
    </div>
  );
}
