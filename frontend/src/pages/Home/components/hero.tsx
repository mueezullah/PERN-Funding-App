import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, HeartHandshake, Rocket, ShieldCheck } from "lucide-react";

export function Hero() {
  return (
    <section
      id="home"
      className="relative isolate min-h-[720px] overflow-hidden px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pb-24 lg:pt-36"
    >
      <div className="absolute inset-0 -z-20 bg-[#111827]" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_78%_18%,rgba(245,197,24,.28),transparent_28%),linear-gradient(135deg,#111827_0%,#172033_58%,#20293a_100%)]" />
      <div className="absolute left-[58%] top-[-220px] -z-10 h-[520px] w-[520px] rounded-full border border-fund-yellow/10" />
      <div className="absolute left-[62%] top-[-155px] -z-10 h-[390px] w-[390px] rounded-full border border-fund-yellow/15" />
      <div className="absolute inset-x-0 bottom-0 h-28 -z-10 bg-gradient-to-t from-black/15 to-transparent" />

      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.08fr_.92fr]">
        <div className="max-w-3xl">
          <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 backdrop-blur">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-fund-yellow text-slate-950">
              <Rocket className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-200">
              Back ideas. Build impact.
            </span>
          </div>

          <h1 className="text-5xl font-black leading-[0.96] tracking-[-0.055em] text-white sm:text-6xl lg:text-[78px]">
            Great ideas deserve
            <span className="mt-2 block text-fund-yellow">a chance to grow.</span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-300 sm:text-xl">
            FundME brings creators and supporters together in one community—making it simple to launch campaigns and back meaningful ideas.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/signup"
              className="group inline-flex items-center justify-center gap-3 rounded-full bg-fund-yellow px-7 py-4 text-base font-black text-slate-950 shadow-[0_16px_40px_rgba(245,197,24,.18)] transition hover:-translate-y-0.5 hover:bg-fund-yellow-hover"
            >
              Launch your campaign
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-fund-yellow transition group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/[0.04] px-7 py-4 text-base font-bold text-white backdrop-blur transition hover:border-fund-yellow/70 hover:bg-white/[0.08]"
            >
              Discover campaigns
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-300">
              <ShieldCheck className="h-5 w-5 text-fund-yellow" />
              Verified creator workflow
            </div>
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-300">
              <HeartHandshake className="h-5 w-5 text-fund-yellow" />
              Community engagement
            </div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[510px] lg:mx-0 lg:ml-auto">
          <div className="absolute -left-5 -top-5 h-28 w-28 rounded-full border border-fund-yellow/25" />
          <div className="absolute -bottom-8 right-8 h-32 w-32 rounded-full bg-fund-yellow/10 blur-2xl" />

          <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#f8f8f4] p-3 shadow-[0_40px_100px_rgba(0,0,0,.35)]">
            <div className="flex items-center justify-between px-5 pb-3 pt-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff6157]" />
                <span className="h-2.5 w-2.5 rounded-full bg-fund-yellow" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Campaign preview</span>
            </div>

            <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
              <div className="relative h-56 overflow-hidden bg-slate-900">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(245,197,24,.55),transparent_22%),linear-gradient(135deg,#1f2937,#111827)]" />
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/80 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
                  <div>
                    <span className="rounded-full bg-fund-yellow px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-950">
                      Featured
                    </span>
                    <p className="mt-3 text-xl font-bold text-white">Your next great campaign</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur">
                    <BadgeCheck className="h-5 w-5 text-fund-yellow" />
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-500">Campaign progress</p>
                  <p className="text-sm font-black text-slate-950">Live updates</p>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[68%] rounded-full bg-fund-yellow" />
                </div>
                <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200">
                  <div>
                    <p className="text-lg font-black text-slate-950">Goal</p>
                    <p className="mt-1 text-xs text-slate-500">Clear target</p>
                  </div>
                  <div className="px-4">
                    <p className="text-lg font-black text-slate-950">Backers</p>
                    <p className="mt-1 text-xs text-slate-500">Join the mission</p>
                  </div>
                  <div className="pl-4">
                    <p className="text-lg font-black text-slate-950">Updates</p>
                    <p className="mt-1 text-xs text-slate-500">Stay informed</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-7 -left-6 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:flex">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fund-yellow-light text-fund-yellow-deep">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-black text-slate-950">Creator-first</p>
              <p className="text-xs text-slate-500">Built for transparent funding</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}