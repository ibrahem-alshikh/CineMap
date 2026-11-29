export default function EmptyState({ icon = '🎬', title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="text-5xl" aria-hidden="true">{icon}</div>
      {title && <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>}
      {message && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
