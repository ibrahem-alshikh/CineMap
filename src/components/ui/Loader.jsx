export default function Loader({ size = 32, className = '' }) {
  return (
    <div role="status" className={`inline-block ${className}`}>
      <svg width={size} height={size} viewBox="0 0 24 24" className="animate-spin text-primary dark:text-primary-dark" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
        <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  );
}
