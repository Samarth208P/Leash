type StickerKind = 'rocket' | 'smile' | 'lock' | 'link';
export function Sticker({ kind, className = '' }: { kind: StickerKind; className?: string }) {
  return (
    <svg
      className={`slush-sticker ${className}`}
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'smile' && (
          <>
            <circle cx="72" cy="73" r="53" fill="#d1a812" />
            <circle cx="66" cy="66" r="53" fill="#ffd731" />
            <circle cx="66" cy="66" r="44" strokeWidth="1" />
            <ellipse cx="49" cy="52" rx="10" ry="15" fill="white" />
            <ellipse cx="79" cy="52" rx="10" ry="15" fill="white" />
            <ellipse cx="53" cy="53" rx="4" ry="9" fill="black" />
            <ellipse cx="83" cy="53" rx="4" ry="9" fill="black" />
            <path d="M37 80Q65 112 95 77" strokeWidth="4" />
            <path d="M34 82l6-7M92 75l6 5" />
          </>
        )}
        {kind === 'rocket' && (
          <>
            <path d="M48 87L34 111 54 105 66 126 79 96" fill="#ffd731" />
            <path d="M44 57Q17 68 23 100L48 87M87 65Q113 87 99 113L81 88" fill="#fb4903" />
            <path d="M46 91C35 57 52 24 76 12 95 39 101 68 81 97Z" fill="white" />
            <path d="M59 26L88 37Q84 22 76 12Z" fill="#fb4903" />
            <circle cx="68" cy="56" r="14" fill="#dceeff" />
            <circle cx="68" cy="56" r="9" fill="#4da2ff" />
            <path d="M46 91L81 97 77 109 49 104Z" fill="#e9ccff" />
          </>
        )}
        {kind === 'lock' && (
          <>
            <path d="M43 57V42a27 27 0 0154 0v15" strokeWidth="13" stroke="#000" />
            <path d="M43 57V42a27 27 0 0154 0v15" strokeWidth="9" stroke="#e9ccff" />
            <rect x="24" y="54" width="96" height="70" rx="18" fill="#352693" />
            <rect x="17" y="47" width="96" height="70" rx="18" fill="#5c4ade" />
            <path d="M65 70a8 8 0 00-4 15v11h8V85a8 8 0 00-4-15Z" fill="#e9ccff" />
            <path d="M28 66v31" stroke="#b5a5ff" strokeWidth="3" />
          </>
        )}
        {kind === 'link' && (
          <>
            <circle cx="75" cy="76" r="52" fill="#2d9f6b" />
            <circle cx="67" cy="67" r="52" fill="#55db9c" />
            <circle cx="67" cy="67" r="43" strokeWidth="1" />
            <path
              d="M59 76l-5 5a15 15 0 01-21-21l17-17a15 15 0 0121 0M75 58l5-5a15 15 0 0121 21L84 91a15 15 0 01-21 0M52 77l28-24"
              strokeWidth="7"
            />
            <path d="M111 12l4 11 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="white" />
          </>
        )}
      </g>
    </svg>
  );
}
