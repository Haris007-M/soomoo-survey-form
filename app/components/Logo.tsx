// soomoo logo: two linked rings (the "oo" in soomoo) + wordmark.
// Same mark as the soomoo website (app/components/Logo.tsx there).
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`logo ${className}`} aria-label="soomoo">
      <svg viewBox="0 0 40 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.2">
        <circle cx="12" cy="12" r="8.4" />
        <circle cx="28" cy="12" r="8.4" />
      </svg>
      <span className="logo-word">soomoo</span>
    </span>
  );
}
