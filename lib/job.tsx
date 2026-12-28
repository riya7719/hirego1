import { jobIcon, jobLabel } from "@/lib/sb";

export type Job = {
  id: string; title: string; category: string; openings: number; pay: number; pay_period: string;
  shift: string | null; work_type: string | null; village: string; address: string | null;
  benefits: string[]; women_safe: boolean; description: string | null; created_at: string; active: boolean;
  lat: number | null; lng: number | null;
  employer?: { company: string | null; name: string; phone: string; business_type: string | null };
};

export const JOB_SELECT = "*, employer:profiles!jobs_employer_id_fkey(company,name,phone,business_type)";

/** `away` is a ready label like "3.2 km" or "~6.0 km". */
export function JobInfo({ j, away }: { j: Job; away?: string | null }) {
  return (
    <>
      <div className="flex gap-3">
        <span className="w-12 h-12 shrink-0 rounded-xl bg-red-50 grid place-items-center text-2xl">{jobIcon(j.category)}</span>
        <div className="min-w-0">
          <h3 className="font-bold text-lg leading-tight">{j.title}</h3>
          <p className="text-sm text-gray-500 truncate">{j.employer?.company} <span className="text-green-600 font-semibold">✓ Verified</span> · {jobLabel(j.category)}</p>
        </div>
      </div>
      <p className="mt-3 text-2xl font-black text-red-600">
        ₹{j.pay.toLocaleString("en-IN")}<span className="text-sm font-semibold text-gray-500"> / {j.pay_period}</span>
      </p>
      <div className="flex flex-wrap gap-1.5 mt-2 text-xs font-semibold">
        {away ? (
          <span className="bg-red-600 text-white rounded-full px-2 py-1">📍 {away} away · {j.village}</span>
        ) : (
          <span className="bg-gray-100 rounded-full px-2 py-1">📍 {j.village}</span>
        )}
        {j.work_type && <span className="bg-gray-100 rounded-full px-2 py-1">{j.work_type}</span>}
        {j.shift && <span className="bg-gray-100 rounded-full px-2 py-1">🕘 {j.shift}</span>}
        <span className="bg-gray-100 rounded-full px-2 py-1">👥 {j.openings} openings</span>
        {j.women_safe && <span className="bg-pink-50 text-pink-700 rounded-full px-2 py-1">👩 Women-safe</span>}
        {j.benefits.map((b) => <span key={b} className="bg-green-50 text-green-700 rounded-full px-2 py-1">✓ {b}</span>)}
      </div>
      {j.description && <p className="text-sm text-gray-600 mt-2 whitespace-pre-line">{j.description}</p>}
      {(j.address || j.lat != null) && (
        <p className="text-sm text-gray-600 mt-2">
          {j.address}
          {j.lat != null && (
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${j.lat},${j.lng}`} target="_blank" className="ml-2 font-semibold text-blue-600 whitespace-nowrap">🧭 Directions</a>
          )}
        </p>
      )}
    </>
  );
}

