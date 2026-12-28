"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Shell({ title, children, nav }: { title: string; children: React.ReactNode; nav?: "worker" | "employer" }) {
  return (
    <div className="min-h-dvh pb-24 max-w-md mx-auto bg-white">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-red-50 px-4 py-3 flex items-center gap-2">
        <span className="text-xl">📍</span>
        <h1 className="font-extrabold text-lg">
          Kam<span className="text-red-600">Jawal</span>
        </h1>
        <span className="ml-auto text-sm text-gray-500 truncate">{title}</span>
      </header>
      <main className="p-4">{children}</main>
      {nav && <BottomNav kind={nav} />}
    </div>
  );
}

function BottomNav({ kind }: { kind: "worker" | "employer" }) {
  const path = usePathname();
  const items =
    kind === "worker"
      ? [["/jobs", "🏠", "Jobs"], ["/my", "📋", "My Jobs"], ["/profile", "👤", "Profile"]]
      : [["/employer", "📊", "Dashboard"], ["/post", "➕", "Post Job"], ["/profile", "👤", "Profile"]];
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
      <div className="max-w-md mx-auto grid grid-cols-3">
        {items.map(([href, icon, label]) => (
          <Link key={href} href={href} className={`py-2 flex flex-col items-center text-xs font-semibold ${path === href ? "text-red-600" : "text-gray-500"}`}>
            <span className="text-xl">{icon}</span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export const btn = "w-full rounded-full bg-red-600 text-white font-bold py-3.5 text-lg shadow-lg shadow-red-200 active:scale-[.98] disabled:opacity-50";
export const input = "w-full rounded-xl border border-gray-200 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-red-500";
export const label = "block text-sm font-semibold text-gray-700 mb-1 mt-4";
export const chip = (on: boolean) =>
  `px-3 py-2 rounded-xl border text-sm font-semibold ${on ? "bg-red-600 text-white border-red-600" : "bg-white text-gray-700 border-gray-200"}`;

export const ZeroFee = () => (
  <p className="text-xs text-center text-green-700 bg-green-50 rounded-lg py-2 mt-4">✅ Workers never pay any fee. Koi paisa nahi. Report anyone who asks.</p>
);
