import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * MacBook-style desktop mockup. The screen is designed at 900×560 and scaled
 * with --s so the same composition stays sharp from phone to desktop.
 * Pass a scale via className, e.g. "[--s:0.62] lg:[--s:0.86]".
 */
export function Laptop({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: 'calc(980px * var(--s, 1))', height: 'calc(616px * var(--s, 1))' }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: 980, height: 616, transform: 'scale(var(--s, 1))' }}
      >
        {/* Lid */}
        <div className="mx-auto w-[900px] rounded-t-[24px] bg-[#0c0d11] p-[11px] shadow-[0_50px_90px_-40px_rgba(9,18,38,0.65)] ring-1 ring-black/40">
          <div className="relative h-[536px] overflow-hidden rounded-[14px] bg-white">
            <div className="absolute left-1/2 top-[5px] z-30 h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-[#2a2c33]" />
            {children}
          </div>
        </div>

        {/* Base */}
        <div className="relative mx-auto -mt-px h-[20px] w-[980px] rounded-b-[14px] bg-[linear-gradient(180deg,#e6e9ee_0%,#ccd1d9_55%,#a9afb9_100%)] shadow-[0_18px_30px_-18px_rgba(9,18,38,0.55)]">
          <span className="absolute left-1/2 top-0 h-[7px] w-[150px] -translate-x-1/2 rounded-b-[9px] bg-[#b3b9c3]" />
          <span className="absolute inset-x-6 bottom-[3px] h-px bg-white/50" aria-hidden="true" />
        </div>
        <div className="mx-auto h-[8px] w-[720px] rounded-b-[12px] bg-[#8b929d]/30 blur-[2px]" />
      </div>
    </div>
  );
}

/** Real screens of the running app, captured from the live product. */
const APP_SHOTS = [
  {
    src: '/assets/app/search.jpg',
    url: 'ryder.rw/search',
    caption: 'Find a seat in seconds',
    cursor: [
      { x: 300, y: 180 },
      { x: 640, y: 300 },
      { x: 700, y: 460 },
    ],
  },
  {
    src: '/assets/app/ride.jpg',
    url: 'ryder.rw/rides/musanze',
    caption: 'See the car and driver before you book',
    cursor: [
      { x: 640, y: 200 },
      { x: 420, y: 380 },
      { x: 660, y: 470 },
    ],
  },
  {
    src: '/assets/app/driver.jpg',
    url: 'ryder.rw/driver',
    caption: 'Driver trips, requests and money in one place',
    cursor: [
      { x: 240, y: 190 },
      { x: 560, y: 320 },
      { x: 330, y: 470 },
    ],
  },
  {
    src: '/assets/app/publish.jpg',
    url: 'ryder.rw/driver/publish',
    caption: 'Publish a trip with any place you type',
    cursor: [
      { x: 300, y: 220 },
      { x: 500, y: 260 },
      { x: 480, y: 340 },
    ],
  },
];

const SHOT_MS = 4200;

/** Desktop web app on the laptop screen: a looping screen recording. */
export function DesktopScreen() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const shot = APP_SHOTS[index];

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(
      () => setIndex((i) => (i + 1) % APP_SHOTS.length),
      SHOT_MS,
    );
    return () => window.clearTimeout(id);
  }, [index, playing]);

  const go = (i: number) => {
    setIndex(i);
    setPlaying(true);
  };

  return (
    <div className="relative flex h-full flex-col bg-[#f5f8fd]">
      {/* Browser chrome */}
      <div className="flex items-center gap-3 border-b border-black/[0.06] bg-white px-4 py-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="mx-auto flex h-6 w-[52%] items-center justify-center gap-1.5 rounded-full bg-[#f1f3f7] text-[9px] font-medium text-ink/45">
          <span className="h-2 w-2 rounded-full bg-emerald-500/70" />
          {shot.url}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause the app preview' : 'Play the app preview'}
            className="grid h-[18px] w-[18px] place-items-center rounded-full bg-[#0e0f12] text-white transition hover:bg-[#26303f]"
          >
            {playing ? (
              <svg width="6" height="7" viewBox="0 0 6 7" aria-hidden="true">
                <rect width="2" height="7" rx="0.6" fill="currentColor" />
                <rect x="4" width="2" height="7" rx="0.6" fill="currentColor" />
              </svg>
            ) : (
              <svg width="7" height="8" viewBox="0 0 7 8" aria-hidden="true">
                <path d="M0 0l7 4-7 4z" fill="currentColor" />
              </svg>
            )}
          </button>
          {APP_SHOTS.map((s, i) => (
            <button
              key={s.src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show ${s.caption}`}
              aria-current={i === index}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === index ? 'w-4 bg-[#0e0f12]' : 'w-1.5 bg-ink/20 hover:bg-ink/40'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Screen recording */}
      <div className="relative flex-1 overflow-hidden bg-[#0b0d12]">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={shot.src}
            initial={{ opacity: 0, scale: 1.015 }}
            animate={{ opacity: 1, scale: 1.055 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.65, ease: 'easeInOut' },
              scale: { duration: SHOT_MS / 1000 + 0.7, ease: 'linear' },
            }}
            className="absolute inset-0"
          >
            <img
              src={shot.src}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              className="h-full w-full origin-top object-cover object-top"
            />
          </motion.div>
        </AnimatePresence>

        {/* Pointer movement */}
        <motion.div
          key={`cursor-${index}`}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20"
          initial={{ x: shot.cursor[0].x, y: shot.cursor[0].y, opacity: 0 }}
          animate={{
            opacity: 1,
            x: shot.cursor.map((p) => p.x),
            y: shot.cursor.map((p) => p.y),
            scale: [1, 1, 0.88, 1, 1, 0.9, 1],
          }}
          transition={{
            duration: 3.4,
            ease: 'easeInOut',
            x: { times: [0, 0.45, 1] },
            y: { times: [0, 0.45, 1] },
            opacity: { duration: 0.4 },
            scale: { times: [0, 0.35, 0.45, 0.55, 0.8, 0.88, 1] },
          }}
        >
          <span className="absolute -left-[7px] -top-[7px] h-4 w-4 rounded-full border border-white/60 bg-white/30" />
          <svg width="14" height="18" viewBox="0 0 14 18" className="relative drop-shadow-md">
            <path
              d="M1 1l11 8.2-4.9.6 2.9 5.6-2.4 1.1-2.8-5.7L1 14V1z"
              fill="#0e0f12"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>

        {/* Screen glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(115deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0)_35%,rgba(255,255,255,0)_70%,rgba(255,255,255,0.07)_100%)]"
        />
      </div>

    </div>
  );
}
