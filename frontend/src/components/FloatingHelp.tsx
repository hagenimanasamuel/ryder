import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { SUPPORT_WHATSAPP_URL } from '../config/support.ts';

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
      <path d="M12.04 2C6.5 2 2 6.48 2 12.01c0 1.76.46 3.48 1.34 5L2 22l5.12-1.34a10.05 10.05 0 0 0 4.92 1.25h.01c5.53 0 10.03-4.48 10.03-10 0-2.67-1.04-5.18-2.94-7.07A10 10 0 0 0 12.04 2Zm0 18.22h-.01a8.33 8.33 0 0 1-4.24-1.16l-.3-.18-3.04.8.81-2.96-.2-.3a8.27 8.27 0 0 1-1.27-4.41c0-4.6 3.75-8.33 8.36-8.33a8.3 8.3 0 0 1 8.35 8.33c0 4.6-3.75 8.21-8.46 8.21Z" />
    </svg>
  );
}

/**
 * Persistent help affordances: a WhatsApp shortcut plus a scroll-to-top
 * button that appears once the reader is a screen or more down the page.
 */
export function FloatingHelp() {
  const [showScrollToTop, setShowScrollToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowScrollToTop(window.scrollY > window.innerHeight);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed bottom-5 right-4 z-[900] flex flex-col items-center gap-3 sm:bottom-6 sm:right-6">
      {showScrollToTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0e0f12] text-white shadow-[0_14px_30px_-12px_rgba(15,23,42,0.55)] ring-1 ring-white/15 transition-transform duration-300 hover:-translate-y-1"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}
      <a
        href={SUPPORT_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_18px_36px_-14px_rgba(37,211,102,0.75)] transition-transform duration-300 hover:scale-105"
        aria-label="Chat with Ryder support on WhatsApp"
        title="Chat with Ryder on WhatsApp"
      >
        <WhatsAppIcon />
      </a>
    </div>
  );
}
