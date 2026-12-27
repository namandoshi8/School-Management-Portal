/** The cap temple mark. The cap takes the text colour, so it works on any ground. */
function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path
        fill="#6ea3ff"
        d="M13 31h6v19h-6zM23.7 31h6v19h-6zM34.3 31h6v19h-6zM45 31h6v19h-6z"
      />
      <path fill="#2563eb" d="M10 52h44v4H10zM6 57.5h52V62H6z" />
      <path fill="currentColor" d="M32 4l29 12.5L32 29 3 16.5z" />
      <path
        fill="none"
        stroke="#ffd25f"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M32 16.5l24.5 4V32"
      />
      <circle cx="56.5" cy="34" r="3.4" fill="#ffd25f" />
    </svg>
  );
}

export default Logo;
