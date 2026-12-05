'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useId, type ReactNode } from 'react';
import gsap from 'gsap';
export function notify(text: string) {
  window.dispatchEvent(new CustomEvent('onleash-notice', { detail: text }));
}
export function Info({ label, children }: { label: string; children: ReactNode }) {
  const id = useId(),
    [open, set] = useState(false);
  return (
    <span className="hint" onMouseEnter={() => set(true)} onMouseLeave={() => set(false)}>
      <button
        type="button"
        className="info"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onKeyDown={(e) => {
          if (e.key === 'Escape') set(false);
        }}
        onClick={() => set(true)}
        onFocus={() => set(true)}
        onBlur={() => set(false)}
      >
        <span>i</span>
      </button>
      {open && (
        <span role="tooltip" id={id}>
          {children}
        </span>
      )}
    </span>
  );
}
export function ErrorBubble({ text }: { text: string }) {
  const [open, set] = useState(true);
  return open ? (
    <div role="alert" className="bubble">
      {text}
      <button aria-label="Dismiss notification" onClick={() => set(false)}>
        ×
      </button>
    </div>
  ) : null;
}
export function Chrome({ children }: { children: ReactNode }) {
  const path = usePathname(),
    [msg, set] = useState(''),
    [seq, bump] = useState(0);
  useEffect(() => {
    function hear(e: Event) {
      set((e as CustomEvent<string>).detail);
      bump((i) => i + 1);
    }
    window.addEventListener('onleash-notice', hear);
    return () => window.removeEventListener('onleash-notice', hear);
  }, []);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const art = document.querySelector('.scout-art'),
        band = document.querySelector('.band'),
        main = document.getElementById('main');
      // Each page settles in after navigation instead of appearing at once.
      if (main) gsap.from(main, { autoAlpha: 0, y: 10, duration: 0.45, ease: 'power3.out' });
      if (art)
        gsap.from(art, { scale: 0.965, rotation: -1.3, duration: 0.65, ease: 'back.out(1.3)' });
      if (band) gsap.from(band, { y: 7, duration: 0.25, ease: 'power3.out' });
    });
    return () => mm.revert();
  }, [path]);
  return (
    <div className={`shell${path === '/' ? ' landing-shell' : ''}`}>
      <div className="brand-strip">
        <span>Agent identity. Connected on your terms.</span>
        {/* Copies keep the scrolling loop seamless on wide screens; screen readers hear it once. */}
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <span aria-hidden="true" key={n}>
            Agent identity. Connected on your terms.
          </span>
        ))}
      </div>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="top">
        <Link href="/" className="brand" aria-label="onleash home">
          <svg viewBox="0 0 76 56" aria-hidden>
            <path d="M1 48C-1 35 26 1 44 1c17 0 29 27 31 43 3 22-21 5-34-9 3-10 5-20 5-25l-3 1C37 41 6 67 1 48Z" />
          </svg>
          onleash
        </Link>
        <nav className="pills" aria-label="Main navigation">
          {[
            ['/', 'Home'],
            ['/platform', 'Agent platform'],
            ['/dashboard', 'Qualification'],
            ['/setup', 'Agent setup'],
            ['/guide', 'Guide'],
          ].map(([href, title]) => (
            <Link
              key={href}
              href={href!}
              aria-current={
                (href === '/' ? path === '/' : path.startsWith(href!)) ? 'page' : undefined
              }
            >
              {title}
            </Link>
          ))}
        </nav>
      </header>
      <div id="main" tabIndex={-1}>
        {children}
      </div>
      <footer className="foot">
        <Link href="/" className="brand">
          onleash
        </Link>
        <span>Agent identity & access</span>
        <Link href="/guide">Help & guidance ↗</Link>
      </footer>
      {msg && <ErrorBubble key={seq} text={msg} />}
    </div>
  );
}
