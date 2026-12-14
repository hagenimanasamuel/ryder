import { Fragment, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookingScreen,
  DriverPortalScreen,
  DriverScreen,
  PayScreen,
  Phone,
  RouteLine,
  SearchScreen,
} from "../components/Phone";
import { DesktopScreen, Laptop } from "../components/Laptop";
import { LinkButton } from "../components/ui/Button.tsx";

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({
  title,
  className = "",
}: {
  title: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto max-w-3xl text-center ${className}`}>
      <h2 className="section-display text-[2rem] leading-[1.08] sm:text-[2.6rem] lg:text-[3.1rem]">
        {title}
      </h2>
    </div>
  );
}

const features = [
  "Admin-verified drivers",
  "Mobile Money or cash",
  "Campus gate pickup",
  "0% student booking fee",
  "Book a seat in 5 minutes",
  "Clear English listings",
  "Flexible departure times",
  "Group booking",
];

const audiences = [
  "International Students",
  "Weekend Travellers",
  "Group Trips",
  "Exam-Break Journeys",
  "Verified Drivers",
];

export function HomePage() {
  return (
    <div className="text-ink" dir="ltr" lang="en">
      <Hero />
      <FeatureChips />
      <Audience />
      <Tagline />
      <Fares />
      <HowItWorks />
      <Stories />
      <CtaBand />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2.5 rounded-full border border-black/[0.07] bg-white py-1.5 pl-1.5 pr-1.5 shadow-pill"
        >
          <span className="flex -space-x-2">
            {[
              ["A", "from-[#FFD873] to-[#FF9F43]"],
              ["K", "from-[#7FB2FF] to-[#2F6BFF]"],
              ["S", "from-[#7BE3B4] to-[#18A86B]"],
            ].map(([l, g]) => (
              <span
                key={l}
                className={`grid h-7 w-7 place-items-center rounded-full bg-linear-to-br ${g} text-[11px] font-bold text-white ring-2 ring-white`}
              >
                {l}
              </span>
            ))}
          </span>
          <span className="whitespace-nowrap text-[12px] font-medium text-ink/80 sm:text-[13px]">
            <span className="hidden sm:inline">Built for </span>students in Musanze
          </span>
          <Link
            to="/register"
            className="inline-flex h-8 items-center whitespace-nowrap rounded-full bg-[#0e0f12] px-3.5 text-[12px] font-semibold leading-none text-white transition hover:bg-[#2a2c33] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0f12]"
          >
            Get access →
          </Link>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="section-display mx-auto mt-7 max-w-[15ch] text-[3rem] leading-[1.02] sm:text-[3.9rem] lg:text-[4.9rem]"
        >
          Never wait at the <span className="text-ink/35">bus park again.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12 }}
          className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-ink-muted sm:text-[17px]"
        >
          Verified private-car seats from Musanze to Kigali and Gisenyi, with
          clear English booking, Mobile Money or cash, and no student booking fee.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="mx-auto mt-8 flex flex-col items-center justify-center gap-4"
        >
          <div className="flex w-full max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
            <LinkButton to="/search" size="lg">
              Find a ride
            </LinkButton>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <a
                href="https://apps.apple.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Download on the App Store"
                className="rounded-lg ring-1 ring-ink/10 transition hover:ring-ink/35"
              >
                <img
                  src="/assets/store/appstore.svg"
                  alt="Download on the App Store"
                  className="h-11 w-auto"
                  width={180}
                  height={60}
                />
              </a>
              <a
                href="https://play.google.com/store/apps"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Get it on Google Play"
                className="rounded-lg ring-1 ring-ink/10 transition hover:ring-ink/35"
              >
                <img
                  src="/assets/store/googleplay.svg"
                  alt="Get it on Google Play"
                  className="h-11 w-auto"
                  width={203}
                  height={60}
                />
              </a>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Desktop web + phones */}
      <div className="relative mx-auto mt-12 h-[300px] max-w-6xl sm:mt-16 sm:h-[430px] lg:h-[570px]">
        <div
          aria-hidden
          className="absolute left-1/2 top-[4%] aspect-square w-[160%] max-w-[1150px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#CFE3FF_0%,#E3EEFF_45%,rgba(234,243,255,0.5)_70%,rgba(255,255,255,0)_100%)] sm:w-[110%]"
        />
        <div aria-hidden className="absolute left-1/2 top-[14%] h-[70%] w-[70%] -translate-x-1/2 rounded-full border border-sky-200/70" />
        <div aria-hidden className="absolute left-1/2 top-[2%] h-[92%] w-[92%] -translate-x-1/2 rounded-full border border-sky-200/40" />

        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2">
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Laptop className="[--s:0.37] sm:[--s:0.55] lg:[--s:0.78] xl:[--s:0.86]">
              <DesktopScreen />
            </Laptop>
          </motion.div>
        </div>

        <div className="absolute bottom-[2%] left-0 z-20 hidden md:block">
          <motion.div
            initial={{ opacity: 0, y: 60, rotate: -3 }}
            animate={{ opacity: 1, y: 0, rotate: -9 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Phone className="[--s:0.5] lg:[--s:0.62] xl:[--s:0.68]">
              <SearchScreen />
            </Phone>
          </motion.div>
        </div>
        <div className="absolute bottom-[2%] right-0 z-20 hidden md:block">
          <motion.div
            initial={{ opacity: 0, y: 60, rotate: 3 }}
            animate={{ opacity: 1, y: 0, rotate: 9 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Phone className="[--s:0.5] lg:[--s:0.62] xl:[--s:0.68]">
              <DriverScreen />
            </Phone>
          </motion.div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28 bg-linear-to-b from-transparent via-white/70 to-white" />
      </div>
    </section>
  );
}

function FeatureChips() {
  const row = [...features, ...features];
  return (
    <section id="features" className="scroll-mt-28 px-0 pb-10 pt-4 sm:pb-16">
      <div className="fade-x relative mx-auto mt-1 max-w-6xl overflow-hidden">
        <div className="flex w-max animate-marquee gap-3 py-2 hover:[animation-play-state:paused]">
          {row.map((f, i) => (
            <span key={i} className="chip" aria-hidden={i >= features.length}>
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              {f}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Audience() {
  const screens = [
    { el: <PayScreen />, key: "pay" },
    { el: <SearchScreen />, key: "search" },
    { el: <BookingScreen />, key: "book" },
    { el: <DriverScreen />, key: "driver" },
    { el: <DriverPortalScreen />, key: "portal" },
  ];
  return (
    <section className="py-16 sm:py-24">
      <Reveal className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <h2 className="section-display text-[1.75rem] leading-[1.15] sm:text-[2.4rem] lg:text-[2.9rem]">
          Book intercity seats from Musanze in minutes,{" "}
          <span className="text-ink/35">
            with verified drivers, clear English listings and zero middleman
            commissions.
          </span>
        </h2>
        <p className="mt-10 text-sm font-medium text-ink-muted">Who rides with Ryder</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          {audiences.map((a) => (
            <span key={a} className="chip">
              <span className="text-sky-500">#</span> {a}
            </span>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.1} className="sky-panel relative mt-12 w-full overflow-hidden">
        <div className="no-scrollbar flex snap-x snap-mandatory items-end gap-4 overflow-x-auto px-6 pb-0 pt-12 sm:justify-center sm:gap-6 sm:overflow-visible sm:px-8 sm:pt-16">
          {screens.map((s, i) => {
            const center = i === 2;
            const edge = i === 0 || i === 4;
            return (
              <div
                key={s.key}
                className={`snap-center ${edge ? "sm:hidden lg:block" : ""} ${
                  center ? "mb-[-90px]" : "mb-[-150px]"
                }`}
              >
                <Phone className={center ? "[--s:0.8] lg:[--s:0.86]" : "[--s:0.66] lg:[--s:0.7]"}>
                  {s.el}
                </Phone>
              </div>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-b from-transparent to-[#eef5ff]" />
      </Reveal>
    </section>
  );
}

function Tagline() {
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-24">
      <Reveal className="mx-auto max-w-4xl text-center">
        <h2 className="section-display text-[2.1rem] leading-[1.06] sm:text-[3rem] lg:text-[3.6rem]">
          Make campus travel fairer,
          <br className="hidden sm:block" /> <span className="text-ink/35">not just faster.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-ink-muted">
          We connect international students in Musanze directly with verified
          private drivers on the Kigali and Gisenyi routes. No haggling, no
          middleman markups, and no 60-minute walk to the bus park.
        </p>
      </Reveal>

      <div className="mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "English from the first tap",
            desc: "Clear listings, upfront RWF fares and pickup details before you book. No haggling at the bus park.",
          },
          {
            title: "Safety you can see",
            desc: "Our team checks every driver's National ID or passport, licence and plate before a seat goes live.",
          },
          {
            title: "Pay the way you trust",
            desc: "Choose Mobile Money or cash on pickup. First trips stay flexible while you build trust in the driver.",
          },
        ].map((c, i) => (
          <Reveal key={c.title} delay={i * 0.08}>
            <div className="h-full rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-soft transition hover:-translate-y-1">
              <h3 className="text-xl font-semibold tracking-[-0.03em]">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{c.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Fares() {
  const [pay, setPay] = useState<"momo" | "cash">("momo");
  const payLine =
    pay === "momo"
      ? "Pay with Mobile Money (MTN MoMo & Airtel Money)"
      : "Pay the driver in cash at pickup";

  const plans = [
    {
      name: "Student Rider",
      big: "0%",
      unit: "booking fee",
      blurb: "Pay only the seat fare your driver sets.",
      items: [
        "Book in English in about 5 minutes",
        payLine,
        "Driver ID, licence and plate shown before you book",
        "Cancel while your booking is pending",
      ],
      cta: { label: "Find a ride", to: "/search" },
    },
    {
      name: "Verified Driver",
      big: "95%",
      unit: "of every fare",
      blurb: "A 5% commission keeps the platform running.",
      items: [
        "Fill empty seats before leaving Musanze",
        "Set your own route, time and seat price",
        "Fast admin checks of ID, licence and plate",
        "Accept or decline every booking request",
      ],
      cta: { label: "Become a driver", to: "/register" },
      popular: true,
    },
    {
      name: "Group Booking",
      big: "0%",
      unit: "booking fee",
      blurb: "Travelling with friends? Reserve seats together.",
      items: [
        "Reserve several seats in one booking",
        "Filter rides by seats available",
        payLine,
        "One pickup plan for the whole group",
      ],
      cta: { label: "Browse rides", to: "/search?minSeats=2" },
    },
  ];

  return (
    <section id="fares" className="scroll-mt-28 px-4 py-16 sm:px-6 sm:py-24">
      <Reveal>
        <SectionHeading
          title={
            <>
              One app, every trip.
              <br className="hidden sm:block" /> <span className="text-ink/35">Clear, fair fares.</span>
            </>
          }
        />
        <div className="mt-8 flex justify-center">
          <div className="relative inline-flex rounded-full border border-black/[0.07] bg-sky-50 p-1">
            {(["momo", "cash"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPay(k)}
                className={`relative z-10 inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full px-5 text-sm font-semibold leading-none transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                  pay === k ? "text-white" : "text-ink/60 hover:text-ink"
                }`}
              >
                {pay === k && (
                  <motion.span
                    layoutId="pay-toggle"
                    className="absolute inset-0 -z-10 rounded-full bg-ink"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                {k === "momo" ? "Mobile Money" : "Cash on Pickup"}
              </button>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="mx-auto mt-12 grid max-w-6xl items-stretch gap-5 md:grid-cols-3">
        {plans.map((p, i) => (
          <Reveal key={p.name} delay={i * 0.08}>
            <div
              className={`relative flex h-full flex-col rounded-[30px] border p-7 transition ${
                p.popular
                  ? "border-sky-200 bg-linear-to-b from-sky-100 via-sky-50 to-white shadow-[0_30px_60px_-30px_rgba(47,123,255,0.45)] md:-translate-y-3"
                  : "border-black/[0.07] bg-white shadow-soft"
              }`}
            >
              {p.popular && (
                <span className="absolute right-5 top-5 rounded-full bg-sky-500 px-3 py-1 text-[11px] font-semibold text-white">
                  Popular
                </span>
              )}
              <h3 className="mt-4 text-lg font-semibold">{p.name}</h3>
              <p className="mt-1 text-sm text-ink-muted">{p.blurb}</p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="text-[3rem] font-medium leading-none tracking-[-0.05em]">{p.big}</span>
                <span className="text-sm text-ink-muted">{p.unit}</span>
              </div>
              <ul className="mt-6 flex-1 space-y-3 border-t border-black/[0.06] pt-6">
                {p.items.map((it) => (
                  <li key={it} className="flex items-start gap-2.5 text-sm text-ink/80">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                    {it}
                  </li>
                ))}
              </ul>
              <LinkButton
                to={p.cta.to}
                variant={p.popular ? "primary" : "secondary"}
                className="mt-8 w-full"
              >
                {p.cta.label}
              </LinkButton>
            </div>
          </Reveal>
        ))}
      </div>
      <p className="mx-auto mt-8 max-w-xl text-center text-xs text-ink-muted">
        Seat prices are set by each driver and shown in RWF before you book. No hidden booking fee.
      </p>
    </section>
  );
}

function StepArrow() {
  return (
    <div aria-hidden className="flex shrink-0 items-center justify-center py-1 md:py-0">
      <svg
        viewBox="0 0 80 32"
        fill="none"
        className="hidden h-8 w-10 text-sky-500 md:block lg:w-[4.5rem]"
      >
        <path
          d="M4 16h52"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="2 8"
        />
        <path
          d="M50 7l10 9-10 9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        viewBox="0 0 32 80"
        fill="none"
        className="h-14 w-8 text-sky-500 md:hidden"
      >
        <path
          d="M16 4v52"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="2 8"
        />
        <path
          d="M7 48l9 10 9-10"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function HowItWorks() {
  const steps: { title: string; desc: string; visual: ReactNode }[] = [
    {
      title: "Find your ride",
      desc: "Compare live Musanze to Kigali and Gisenyi departures by time, price and seats left.",
      visual: (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full bg-ink px-2.5 py-1 text-white">Musanze</span>
            <span className="rounded-full border border-black/[0.08] bg-white px-2.5 py-1 text-ink/70">Kigali</span>
            <span className="rounded-full border border-black/[0.08] bg-white px-2.5 py-1 text-ink/70">1+ seat</span>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.4)]">
            <RouteLine from="Musanze" to="Kigali" />
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="text-ink/55">Today · 08:30 · 3 seats left</span>
              <span className="font-semibold text-sky-600">RWF 5,000</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Book and pay",
      desc: "Reserve in English, then pay with Mobile Money or choose cash on pickup.",
      visual: (
        <div className="rounded-2xl bg-white p-3 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.4)]">
          <div className="flex items-center justify-between text-[11px] text-ink/55">
            <span>2 seats</span>
            <span className="font-semibold text-ink">RWF 7,000</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full bg-ink py-1.5 text-center text-white">Mobile Money</span>
            <span className="rounded-full border border-black/[0.08] py-1.5 text-center text-ink/60">Cash on Pickup</span>
          </div>
        </div>
      ),
    },
    {
      title: "Meet at the gate",
      desc: "Get your driver's name, plate and pickup point before you leave. No searching the bus park.",
      visual: (
        <div className="rounded-2xl bg-white p-3 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.4)]">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink/45">Pickup point</div>
          <div className="mt-1 text-[14px] font-semibold">Campus Main Gate</div>
          <div className="mt-1 text-[11px] text-ink/55">Jean-Paul M. · RAF 412 C · <span className="text-sky-600">Verified</span></div>
        </div>
      ),
    },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-28 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 className="section-display text-[2rem] leading-[1.08] sm:text-[2.6rem] lg:text-[3.1rem]">
            From campus gate to city <span className="text-ink/35">in minutes</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-muted">
            Find a seat, pay your way and meet your driver at the gate.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <LinkButton to="/search">Find a ride</LinkButton>
          <LinkButton to="/register" variant="secondary">
            Become a driver
          </LinkButton>
        </Reveal>

        <div className="mt-12 flex flex-col gap-2 md:grid md:grid-cols-[1fr_2.5rem_1fr_2.5rem_1fr] md:items-stretch md:gap-0 lg:grid-cols-[1fr_4.5rem_1fr_4.5rem_1fr]">
          {steps.map((s, i) => (
            <Fragment key={s.title}>
              <Reveal delay={i * 0.08} className="h-full">
                <div className="flex h-full flex-col rounded-[30px] border border-black/[0.06] bg-linear-to-b from-[#F4F8FF] to-white p-7 shadow-soft">
                  <h3 className="text-xl font-semibold tracking-[-0.03em]">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{s.desc}</p>
                  <div className="mt-6">{s.visual}</div>
                </div>
              </Reveal>
              {i < steps.length - 1 ? <StepArrow /> : null}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stories() {
  const stories: { tag: string; meta: string; title: string; href: string; bg: string; visual: ReactNode }[] = [
    {
      tag: "Campus pilot",
      meta: "Musanze · Kigali · Gisenyi",
      title: "Students can now book verified intercity seats online in about five minutes",
      href: "/search",
      bg: "bg-[linear-gradient(140deg,#D9E9FF_0%,#EEF5FF_100%)]",
      visual: (
        <div className="rounded-2xl bg-white p-4 shadow-[0_16px_40px_-22px_rgba(15,23,42,0.5)]">
          <div className="flex items-center justify-between text-[11px] text-ink/55">
            <span>Today · 08:30</span>
            <span className="rounded-full bg-sky-100 px-2 py-0.5 font-semibold text-sky-600">3 seats left</span>
          </div>
          <div className="mt-3 text-[18px] font-semibold tracking-[-0.03em]">
            <RouteLine from="Musanze" to="Kigali" />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2.5 text-[11px]">
            <span className="text-ink/60">Pickup · Campus Main Gate</span>
            <span className="font-semibold">RWF 5,000</span>
          </div>
        </div>
      ),
    },
    {
      tag: "Verification",
      meta: "Admin approval queue",
      title: "Every driver's licence, National ID and car plate is checked before they can publish a seat",
      href: "/register",
      bg: "bg-[linear-gradient(140deg,#EEF1F6_0%,#F7F9FC_100%)]",
      visual: (
        <div className="rounded-2xl bg-white p-4 shadow-[0_16px_40px_-22px_rgba(15,23,42,0.5)]">
          {[
            ["National ID / Passport", "Checked"],
            ["Driver's licence", "Checked"],
            ["Vehicle plate", "Checked"],
          ].map(([a, b], i) => (
            <div key={a} className={`flex items-center justify-between py-2 text-[12px] ${i ? "border-t border-black/[0.06]" : ""}`}>
              <span className="font-medium">{a}</span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-600">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                {b}
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Payment",
      meta: "Mobile Money or cash",
      title: "Pay with Mobile Money or cash on pickup, with a 0% student booking fee",
      href: "/search",
      bg: "bg-[linear-gradient(140deg,#FFE9A8_0%,#FFF6DA_100%)]",
      visual: (
        <div className="rounded-2xl bg-ink p-4 text-white shadow-[0_16px_40px_-22px_rgba(15,23,42,0.6)]">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-sky-300">Seat fare paid</div>
          <div className="mt-1.5 text-[24px] font-semibold tracking-[-0.04em]">RWF 5,000</div>
          <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-2 text-[11px] text-white/60">
            <span>Student booking fee</span>
            <span className="font-semibold text-white">0%</span>
          </div>
        </div>
      ),
    },
  ];
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  function onScroll() {
    const el = scroller.current;
    if (!el) return;
    const w = el.scrollWidth - el.clientWidth;
    if (w <= 0) return setActive(0);
    setActive(Math.round((el.scrollLeft / w) * (stories.length - 1)));
  }
  function go(i: number) {
    const el = scroller.current;
    if (!el) return;
    const card = el.children[i] as HTMLElement | undefined;
    if (card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: "smooth" });
    setActive(i);
  }

  return (
    <section id="right-now" className="scroll-mt-28 px-4 py-16 sm:px-6 sm:py-24">
      <Reveal>
        <SectionHeading
          title={
            <>
              The future of campus travel
              <br className="hidden sm:block" />{" "}
              <span className="text-ink/35">starts with a story</span>
            </>
          }
        />
      </Reveal>
      <div
        ref={scroller}
        onScroll={onScroll}
        className="no-scrollbar mx-auto mt-12 flex max-w-6xl snap-x snap-mandatory gap-5 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible"
      >
        {stories.map((s) => (
          <Link
            key={s.tag}
            to={s.href}
            className="group w-[82%] shrink-0 snap-center sm:w-[60%] md:w-auto"
          >
            <div className={`flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[26px] p-6 ring-1 ring-black/[0.05] sm:p-8 ${s.bg}`}>
              <div className="w-full max-w-[300px] transition duration-500 group-hover:-translate-y-1">{s.visual}</div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-sky-100 px-2.5 py-1 font-semibold text-sky-600">{s.tag}</span>
              <span className="text-ink-muted">{s.meta}</span>
            </div>
            <h3 className="mt-3 text-[17px] font-semibold leading-snug tracking-[-0.02em]">
              {s.title}
            </h3>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/50 transition group-hover:text-ink">
              Read more →
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-8 flex justify-center gap-2 md:hidden">
        {stories.map((s, i) => (
          <button
            key={s.tag}
            type="button"
            aria-label={`Show story ${i + 1}`}
            onClick={() => go(i)}
            className="grid h-6 w-8 place-items-center"
          >
            <span className={`h-2 rounded-full transition-all ${active === i ? "w-6 bg-ink" : "w-2 bg-ink/20"}`} />
          </button>
        ))}
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="px-4 pb-20 pt-6 sm:px-6 sm:pb-28">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#CFE3FF_0%,#E3EEFF_45%,#F8FBFF_100%)] sm:rounded-[40px]">
        <div aria-hidden className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-white/60 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-white/50 blur-3xl" />
        <div className="relative px-6 pt-12 text-center sm:px-12 sm:pt-16">
          <span className="inline-flex h-8 items-center gap-2 rounded-full bg-white/80 px-3.5 text-xs font-medium leading-none text-ink/70">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" /> Musanze · Kigali · Gisenyi
          </span>
          <h2 className="section-display mx-auto mt-5 max-w-2xl text-[2.1rem] leading-[1.06] sm:text-[3rem]">
            From Musanze to <span className="text-ink/35">Kigali or Gisenyi.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink/65">
            Book a verified seat in minutes, pay with Mobile Money or cash, and
            meet your driver at the gate on the day you travel.
          </p>
          <div className="mx-auto mt-8 flex max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
            <LinkButton to="/search" size="lg">
              Find a seat
            </LinkButton>
            <LinkButton to="/register" variant="secondary" size="lg">
              Become a driver
            </LinkButton>
          </div>
        </div>
        <div className="h-10 sm:h-14" aria-hidden="true" />
      </Reveal>
    </section>
  );
}
