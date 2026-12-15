import type { CSSProperties, ReactNode } from "react";

/**
 * Phone mockup. The screen is designed at 300×650 and scaled with --s,
 * so sizes stay crisp and proportional at every breakpoint.
 * Pass a scale via className, e.g. "[--s:0.8] md:[--s:1]".
 */
export function Phone({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: "calc(316px * var(--s, 1))", height: "calc(666px * var(--s, 1))", ...style }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left rounded-[52px] bg-[#0D0E12] p-[8px] shadow-phone ring-1 ring-black/30"
        style={{ width: 316, height: 666, transform: "scale(var(--s, 1))" }}
      >
        {/* side buttons */}
        <span className="absolute -left-[3px] top-[120px] h-8 w-[3px] rounded-l bg-[#1b1c22]" />
        <span className="absolute -left-[3px] top-[170px] h-14 w-[3px] rounded-l bg-[#1b1c22]" />
        <span className="absolute -right-[3px] top-[150px] h-20 w-[3px] rounded-r bg-[#1b1c22]" />
        <div className="relative h-[650px] w-[300px] overflow-hidden rounded-[44px] bg-white">
          <div className="absolute left-1/2 top-[10px] z-30 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
          {children}
        </div>
      </div>
    </div>
  );
}

function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={`relative z-20 flex h-[46px] items-center justify-between px-7 pt-1 text-[13px] font-semibold ${
        dark ? "text-white" : "text-ink"
      }`}
    >
      <span>9:41</span>
      <span className="flex items-center gap-1">
        <span className="flex items-end gap-[2px]">
          {[4, 6, 8, 10].map((h) => (
            <span key={h} className={`w-[3px] rounded-sm ${dark ? "bg-white" : "bg-ink"}`} style={{ height: h }} />
          ))}
        </span>
        <span className={`ml-1 h-[11px] w-[22px] rounded-[3px] border ${dark ? "border-white/70" : "border-ink/60"} p-[1.5px]`}>
          <span className={`block h-full w-[70%] rounded-[1px] ${dark ? "bg-white" : "bg-ink"}`} />
        </span>
      </span>
    </div>
  );
}

/** Text-only tab bar */
function TabBar({ active = 0, dark = false }: { active?: number; dark?: boolean }) {
  const tabs = ["Home", "Find", "Trips", "Me"];
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-5">
      <div
        className={`flex items-center justify-around rounded-full px-2 py-2 ${
          dark ? "bg-white/[0.08] ring-1 ring-white/10" : "bg-ink shadow-lg"
        }`}
      >
        {tabs.map((t, i) => (
          <span
            key={t}
            className={`rounded-full px-3.5 py-2 text-[11px] font-semibold ${
              i === active ? "bg-white text-ink" : "text-white/55"
            }`}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Route line: origin ● ┈┈┈ ● destination */
export function RouteLine({ from, to, dark = false, size = "text-[11px]" }: { from: string; to: string; dark?: boolean; size?: string }) {
  return (
    <div className={`flex items-center gap-2 ${size} font-semibold ${dark ? "text-white/80" : "text-ink/80"}`}>
      <span className="whitespace-nowrap">{from}</span>
      <span className={`h-2 w-2 shrink-0 rounded-full border-2 ${dark ? "border-sky-300" : "border-sky-500"}`} />
      <span className={`flex-1 border-t border-dashed ${dark ? "border-white/30" : "border-ink/25"}`} />
      <span className={`h-2 w-2 shrink-0 rounded-full ${dark ? "bg-sky-300" : "bg-sky-500"}`} />
      <span className="whitespace-nowrap">{to}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screens                                                             */
/* ------------------------------------------------------------------ */

export function HomeScreen() {
  return (
    <div className="relative h-full bg-white">
      <div className="absolute inset-x-0 top-0 h-[300px] bg-[linear-gradient(180deg,#FFD873_0%,#FFE9A8_38%,#FFF6DA_70%,#FFFFFF_100%)]" />
      <div className="absolute -right-10 top-10 h-40 w-40 rounded-full bg-white/40 blur-2xl" />
      <StatusBar />
      <div className="relative px-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[13px] font-bold shadow">A</span>
            <div className="leading-tight">
              <div className="text-[11px] text-ink/60">Good morning</div>
              <div className="text-[13px] font-semibold">Amina</div>
            </div>
          </div>
          <span className="rounded-full bg-white/80 px-3 py-1.5 text-[11px] font-semibold shadow-sm">Musanze</span>
        </div>
        <h4 className="mt-5 text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
          Ready to ride
          <br />
          to Kigali!
        </h4>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 items-center rounded-full bg-white px-4 py-3 text-[13px] text-ink/45 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.25)]">
            Where are you going?
          </div>
          <span className="rounded-full bg-ink px-4 py-3 text-[12px] font-semibold text-white">Go</span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            { label: "Campus", sub: "Main Gate" },
            { label: "Intercity", sub: "City to city" },
            { label: "MoMo", sub: "0% fee" },
          ].map((t) => (
            <div key={t.label} className="rounded-[18px] border border-black/[0.06] bg-white px-3 py-2.5 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.4)]">
              <div className="h-[3px] w-5 rounded-full bg-ink" />
              <div className="mt-2 text-[11.5px] font-semibold leading-tight">{t.label}</div>
              <div className="text-[9.5px] text-ink/50">{t.sub}</div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-[14px] font-semibold">Upcoming trip</span>
          <span className="text-[11px] text-ink/50">See all</span>
        </div>
        <div className="mt-2.5 rounded-[22px] border border-black/[0.06] bg-white p-3.5 shadow-[0_10px_24px_-16px_rgba(15,23,42,0.45)]">
          <div className="flex items-center justify-between text-[11px] text-ink/55">
            <span>Today · 08:30</span>
            <span className="rounded-full bg-sky-100 px-2 py-0.5 font-semibold text-sky-600">Confirmed</span>
          </div>
          <div className="mt-2.5">
            <RouteLine from="Musanze" to="Kigali" />
          </div>
          <div className="mt-2 text-[11px] text-ink/55">Pickup · Campus Main Gate</div>
        </div>
      </div>
      <TabBar active={0} />
    </div>
  );
}

const sampleTrips = [
  { time: "08:30", from: "Musanze", to: "Kigali", driver: "Jean-Paul M.", car: "Toyota Wish", seats: 3, price: "5,000" },
  { time: "11:00", from: "Musanze", to: "Gisenyi", driver: "Claudine U.", car: "Toyota RAV4", seats: 2, price: "3,500" },
  { time: "14:30", from: "Musanze", to: "Kigali", driver: "Eric N.", car: "Suzuki Swift", seats: 1, price: "5,000" },
];

export function SearchScreen() {
  return (
    <div className="relative h-full bg-[#F5F8FD]">
      <StatusBar />
      <div className="px-5">
        <div className="text-[12px] text-ink/50">Live campus departures</div>
        <h4 className="text-[22px] font-semibold tracking-[-0.03em]">Available rides</h4>
        <div className="mt-3 flex gap-2">
          {["All", "Kigali", "Gisenyi"].map((c, i) => (
            <span
              key={c}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold ${
                i === 1 ? "bg-ink text-white" : "border border-black/[0.06] bg-white text-ink/70"
              }`}
            >
              {c}
            </span>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {sampleTrips.map((t) => (
            <div key={t.time} className="rounded-[20px] bg-white p-3.5 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.4)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-ink/50">Today · {t.time}</span>
                <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-600">RWF {t.price}</span>
              </div>
              <div className="mt-2">
                <RouteLine from={t.from} to={t.to} />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-black/[0.05] pt-2.5 text-[10.5px]">
                <span className="font-semibold">
                  {t.driver} <span className="font-medium text-sky-600">· Verified</span>
                </span>
                <span className="font-semibold text-ink/55">{t.seats} seats left · {t.car}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <TabBar active={1} />
    </div>
  );
}

export function PayScreen() {
  return (
    <div className="relative h-full bg-white">
      <div className="absolute inset-x-0 top-0 h-[260px] bg-[linear-gradient(180deg,#D9E9FF_0%,#EEF5FF_60%,#FFFFFF_100%)]" />
      <StatusBar />
      <div className="relative px-5">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-ink/45">Mobile Money</div>
        <h4 className="mt-1 text-[22px] font-semibold tracking-[-0.03em]">Pay for your seat</h4>
        <div className="mt-4 rounded-[24px] bg-white p-4 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.4)]">
          <div className="text-[11px] text-ink/50">Amount</div>
          <div className="text-[30px] font-semibold tracking-[-0.03em]">RWF 5,000</div>
          <div className="mt-1 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            0% Student Fee
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {[
            { label: "MTN MoMo", sub: "25078••••42", active: true },
            { label: "Airtel Money", sub: "Mobile money", active: false },
            { label: "Cash on pickup", sub: "Pay the driver", active: false },
          ].map((m) => (
            <div
              key={m.label}
              className={`flex items-center justify-between rounded-[18px] border bg-white p-3.5 ${
                m.active ? "border-ink" : "border-black/[0.06]"
              }`}
            >
              <div className="leading-tight">
                <div className="text-[13px] font-semibold">{m.label}</div>
                <div className="text-[10px] text-ink/50">{m.sub}</div>
              </div>
              <span className={`h-4 w-4 rounded-full border-2 ${m.active ? "border-ink bg-ink shadow-[inset_0_0_0_2px_#fff]" : "border-black/20"}`} />
            </div>
          ))}
        </div>
        <div className="mt-5 flex h-12 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white">
          Send payment prompt
        </div>
      </div>
    </div>
  );
}

export function DriverScreen() {
  return (
    <div className="relative h-full bg-[#F5F8FD]">
      <StatusBar />
      <div className="px-5">
        <div className="text-[12px] text-ink/50">Driver trust</div>
        <h4 className="text-[22px] font-semibold tracking-[-0.03em]">Your driver</h4>
        <div className="mt-4 overflow-hidden rounded-[24px] bg-white shadow-[0_12px_30px_-16px_rgba(15,23,42,0.4)]">
          <div className="h-16 bg-[linear-gradient(120deg,#BFDAFF,#EAF3FF)]" />
          <div className="-mt-8 px-4 pb-4">
            <span className="grid h-16 w-16 place-items-center rounded-full border-4 border-white bg-linear-to-br from-[#FFD873] to-[#FF9F43] text-[20px] font-bold text-white">
              J
            </span>
            <div className="mt-2 text-[16px] font-semibold">
              Jean-Paul M. <span className="text-[12px] font-medium text-sky-600">· Verified</span>
            </div>
            <div className="text-[11px] text-ink/55">Rated 4.9 · Toyota Wish</div>
            <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold">
              {["ID Checked", "Licence ✓", "RAF 412 C"].map((x) => (
                <span key={x} className="rounded-xl bg-sky-50 py-2 text-ink/75">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3 rounded-[20px] bg-white p-3.5 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.4)]">
          <div className="text-[13px] font-semibold">Admin-verified</div>
          <div className="text-[10px] text-ink/50">National ID · Licence · Plate</div>
        </div>
        <div className="mt-3 rounded-[20px] bg-white p-3.5 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.4)]">
          <div className="text-[13px] font-semibold">Pickup: Campus Main Gate</div>
          <div className="mt-2">
            <RouteLine from="Musanze" to="Kigali" />
          </div>
          <div className="mt-1.5 text-[10px] text-ink/50">Today · 08:30</div>
        </div>
      </div>
      <TabBar active={2} />
    </div>
  );
}

export function BookingScreen() {
  return (
    <div className="relative h-full bg-white">
      <div className="absolute inset-x-0 top-0 h-[220px] bg-[linear-gradient(180deg,#FFE9A8_0%,#FFF6DA_60%,#FFFFFF_100%)]" />
      <StatusBar />
      <div className="relative px-5">
        <div className="text-[12px] text-ink/50">Confirm your seat</div>
        <h4 className="mt-1">
          <RouteLine from="Musanze" to="Gisenyi" size="text-[19px] tracking-[-0.03em]" />
        </h4>
        <div className="mt-2 text-[11px] text-ink/55">Pickup at Campus Main Gate · 0% booking fee</div>
        <div className="mt-5 rounded-[22px] bg-white p-4 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.4)]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-ink/45">Seats</div>
          <div className="mt-2 flex gap-2">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`grid h-10 flex-1 place-items-center rounded-2xl text-[13px] font-semibold ${
                  n === 2 ? "bg-ink text-white" : "bg-sky-50 text-ink/70"
                }`}
              >
                {n}
              </span>
            ))}
          </div>
          <div className="mt-4 text-[10px] font-bold uppercase tracking-wider text-ink/45">Payment</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-semibold">
            <span className="rounded-2xl border border-ink bg-sky-50 py-2.5 text-center">Mobile Money</span>
            <span className="rounded-2xl border border-black/10 py-2.5 text-center text-ink/60">Cash on Pickup</span>
          </div>
          <div className="mt-4 rounded-2xl bg-[#F5F8FD] px-3 py-2.5 text-[11px] text-ink/45">
            At Campus Main Gate with a black backpack
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-[20px] bg-[#F5F8FD] px-4 py-3">
          <span className="text-[12px] text-ink/60">Total</span>
          <span className="text-[16px] font-semibold">RWF 7,000</span>
        </div>
        <div className="mt-4 flex h-12 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white">
          Confirm
        </div>
      </div>
    </div>
  );
}

export function DriverPortalScreen() {
  return (
    <div className="relative h-full bg-[#0E0F12] text-white">
      <div className="absolute -left-10 -top-10 h-56 w-56 rounded-full bg-[#2F7BFF]/40 blur-3xl" />
      <StatusBar dark />
      <div className="relative px-5">
        <div className="text-[12px] text-white/50">Driver portal</div>
        <h4 className="text-[22px] font-semibold tracking-[-0.03em] text-white">Fill empty seats</h4>
        <div className="mt-4 rounded-[24px] bg-white/[0.06] p-4 ring-1 ring-white/10">
          <div className="text-[11px] text-white/50">You keep</div>
          <div className="text-[34px] font-semibold tracking-[-0.03em]">95%</div>
          <div className="text-[11px] text-white/50">of every completed fare · 5% commission</div>
        </div>
        <div className="mt-3 space-y-2">
          {[
            { a: "Musanze", b: "Kigali", s: "3 of 4 seats booked" },
            { a: "Kigali", b: "Musanze", s: "1 of 4 seats booked" },
          ].map((t) => (
            <div key={t.a + t.b} className="rounded-[18px] bg-white/[0.06] p-3 ring-1 ring-white/10">
              <RouteLine from={t.a} to={t.b} dark />
              <div className="mt-1.5 text-[10px] text-white/50">{t.s}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex h-12 items-center justify-center rounded-full bg-white text-[13px] font-semibold text-ink">
          Post a trip
        </div>
      </div>
    </div>
  );
}

export function PassScreen() {
  return (
    <div className="relative h-full bg-[linear-gradient(180deg,#D9E9FF_0%,#FFFFFF_70%)]">
      <StatusBar />
      <div className="px-5">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-[-0.03em]">Ryder</span>
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          <span className="ml-1 text-[11px] text-ink/50">Pass</span>
        </div>
        <div className="mt-5 overflow-hidden rounded-[26px] bg-ink p-5 text-white shadow-xl">
          <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">Seat confirmed</div>
          <div className="mt-3">
            <RouteLine from="Musanze" to="Kigali" dark />
          </div>
          <div className="mt-2 text-[11px] text-white/60">Pickup · Campus Main Gate</div>
          <div className="my-4 border-t border-dashed border-white/20" />
          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <div className="text-white/45">Departure</div>
              <div className="font-semibold">Today · 08:30</div>
            </div>
            <div>
              <div className="text-white/45">Seats</div>
              <div className="font-semibold">1 seat</div>
            </div>
            <div>
              <div className="text-white/45">Driver</div>
              <div className="font-semibold">Jean-Paul M.</div>
            </div>
            <div>
              <div className="text-white/45">Fare</div>
              <div className="font-semibold">RWF 5,000</div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-[20px] bg-white p-3.5 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.4)]">
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">Verified driver</div>
            <div className="text-[10px] text-ink/50">RAF 412 C · Toyota Wish</div>
          </div>
          <span className="font-mono text-[10px] text-ink/40">01</span>
        </div>
      </div>
      <TabBar active={2} />
    </div>
  );
}
