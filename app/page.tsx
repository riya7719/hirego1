/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Poppins } from "next/font/google";
import { InstallButton } from "@/lib/install";

const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700", "800"] });

const ic = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const FEATURES = [
  ["No Training Needed", <svg key="b" viewBox="0 0 24 24" className="w-7 h-7"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" /></svg>],
  ["Local Opportunities", <svg key="u" viewBox="0 0 24 24" className="w-8 h-8" fill="currentColor"><circle cx="12" cy="7" r="3.2" /><circle cx="5" cy="9" r="2.4" /><circle cx="19" cy="9" r="2.4" /><path d="M6 20a6 6 0 0 1 12 0zM0.5 19a4.5 4.5 0 0 1 6.5-4 7.5 7.5 0 0 0-2 4zM23.5 19a4.5 4.5 0 0 0-6.5-4 7.5 7.5 0 0 1 2 4z" /></svg>],
  ["Easy to Learn Jobs", <svg key="g" viewBox="0 0 24 24" className="w-8 h-8" {...ic}><circle cx="12" cy="12" r="10" /><path d="m5 5 14 14" /><path d="M12 7 5.5 10 12 13l6.5-3z" /><path d="M8.5 11.5v3c2 1.5 5 1.5 7 0v-3" /></svg>],
] as const;

export default function Home() {
  return (
    <div className={`${poppins.className} relative min-h-dvh max-w-md mx-auto flex flex-col bg-gradient-to-b from-white via-[#fffafa] to-white text-center overflow-hidden`}>
      <img src="/logo-pin.webp" alt="KaamJawal" className="mx-auto mt-6 w-24 mix-blend-multiply" />

      <h1 className="mt-2 text-[50px] leading-none font-bold tracking-tight">
        <span className="text-[#17171c]">Kam</span>
        <span className="bg-gradient-to-b from-[#e8202a] to-[#c8101c] bg-clip-text text-transparent">Jawal</span>
      </h1>

      <p className="relative mt-5 mx-auto text-[23px] leading-[1.3] font-medium text-[#3f3f46]">
        Apne aas-paas ke
        <br />
        simple jobs, turant paye
        <svg viewBox="0 0 120 10" className="absolute -bottom-3 right-2 w-32 text-red-300" fill="none">
          <path d="M2 8 C 40 2, 80 1, 118 4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </p>

      <img src="/hero.webp" alt="Local workers" className="mt-6 w-full mix-blend-multiply" />

      <div className="relative z-10 -mt-8 mx-3 bg-white rounded-3xl shadow-[0_-8px_30px_rgba(220,38,38,0.06)] grid grid-cols-3 py-5">
        {FEATURES.map(([t, icon], i) => (
          <div key={t} className={`flex flex-col items-center gap-2 px-2 ${i ? "border-l border-gray-200" : ""}`}>
            <span className="w-[52px] h-[34px] rounded-xl bg-[#fdecec] grid place-items-center text-[#dc2626]">{icon}</span>
            <span className="text-[13px] font-semibold leading-tight text-[#1f1f23]">{t}</span>
          </div>
        ))}
      </div>

      <div className="relative z-10 px-8 mt-6 mb-24">
        <Link href="/onboard" className="flex items-center justify-center gap-3 w-full rounded-full bg-gradient-to-b from-[#e3262e] to-[#c81920] text-white font-semibold py-4 text-[22px] shadow-lg shadow-red-200 active:scale-[.98]">
          Get Started
          <svg viewBox="0 0 24 24" className="w-6 h-6" {...ic} strokeWidth={2.5}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <Link href="/login?mode=signin" className="rounded-full border-2 border-[#dc2626] bg-white text-[#dc2626] font-semibold py-3 text-lg active:scale-[.98]">Sign In</Link>
          <Link href="/login" className="rounded-full border-2 border-[#dc2626] bg-white text-[#dc2626] font-semibold py-3 text-lg active:scale-[.98]">Sign Up</Link>
        </div>
        <InstallButton />
      </div>

      <svg viewBox="0 0 375 90" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-24">
        <path d="M0 30 C 90 75, 200 85, 375 20 L375 90 L0 90Z" fill="#fde2e2" />
        <path d="M0 55 C 110 95, 240 80, 375 35 L375 90 L0 90Z" fill="#dc2626" />
      </svg>
    </div>
  );
}
