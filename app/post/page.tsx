"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { sb, useMe, JOB_TYPES, VILLAGES, WORK_TYPES, BENEFITS, VILLAGE_COORDS, type LatLng } from "@/lib/sb";
import { MapPicker } from "@/lib/map";
import { Shell, btn, input, label, chip } from "@/lib/ui";

export default function PostJob() {
  const me = useMe("employer");
  const router = useRouter();
  const [j, setJ] = useState({
    category: "", title: "", openings: 1, pay: "", pay_period: "month", shift: "Day (9am–6pm)",
    work_type: "Full-time", village: "", address: "", benefits: [] as string[], women_safe: false, description: "",
  });
  const [pin, setPin] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof j, v: unknown) => setJ((p) => ({ ...p, [k]: v }));

  async function post(e: React.FormEvent) {
    e.preventDefault();
    const pay = Number(j.pay);
    if (!j.category) return setErr("Pick a job type");
    if (!j.title.trim()) return setErr("Enter job title");
    if (!pay) return setErr("Enter pay");
    if (j.pay_period === "month" ? pay > 100000 : pay > 5000) return setErr("Pay looks too high — please check");
    if (!j.village) return setErr("Select location");
    if (!pin) return setErr("Set the job location on the map");
    setBusy(true);
    const { error } = await sb.from("jobs").insert({ ...j, pay, lat: pin.lat, lng: pin.lng, employer_id: me!.id });
    setBusy(false);
    if (error) return setErr(error.message);
    router.push("/employer");
  }

  function useGps() {
    if (!navigator.geolocation) return setErr("Location not supported on this phone");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); setPin({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { setLocating(false); setErr("Could not get location. Allow location permission, or move the pin on the map."); },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  if (!me) return null;
  return (
    <Shell title="Post a job" nav="employer">
      <form onSubmit={post}>
        <h2 className="text-2xl font-black">Post a job in 60 seconds</h2>
        <label className={label}>Job type</label>
        <div className="grid grid-cols-2 gap-2">
          {JOB_TYPES.map(([k, icon, name]) => (
            <button type="button" key={k} className={`${chip(j.category === k)} text-left`}
              onClick={() => setJ((p) => ({ ...p, category: k, title: p.title || name }))}>{icon} {name}</button>
          ))}
        </div>
        <label className={label}>Job title</label>
        <input className={input} value={j.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Packing helper" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>People needed</label>
            <input className={input} type="number" min={1} value={j.openings} onChange={(e) => set("openings", Number(e.target.value))} />
          </div>
          <div>
            <label className={label}>Pay (₹)</label>
            <div className="flex">
              <input className={`${input} rounded-r-none`} inputMode="numeric" value={j.pay} onChange={(e) => set("pay", e.target.value.replace(/\D/g, ""))} placeholder="14000" />
              <select className="border border-l-0 border-gray-200 rounded-r-xl px-2 text-sm" value={j.pay_period} onChange={(e) => set("pay_period", e.target.value)}>
                <option value="month">/month</option><option value="day">/day</option>
              </select>
            </div>
          </div>
        </div>
        <label className={label}>Work type</label>
        <div className="flex gap-2">{WORK_TYPES.map((w) => <button type="button" key={w} className={chip(j.work_type === w)} onClick={() => set("work_type", w)}>{w}</button>)}</div>
        <label className={label}>Shift</label>
        <select className={input} value={j.shift} onChange={(e) => set("shift", e.target.value)}>
          {["Day (9am–6pm)", "Morning (6am–2pm)", "Evening (2pm–10pm)", "Night (10pm–6am)", "Rotational", "Flexible / part-time"].map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className={label}>Location</label>
        <select className={input} value={j.village} onChange={(e) => { set("village", e.target.value); setPin(VILLAGE_COORDS[e.target.value] ?? pin ?? VILLAGE_COORDS.Chakan); }}>
          <option value="">Select</option>{VILLAGES.map((v) => <option key={v}>{v}</option>)}
        </select>
        <input className={`${input} mt-2`} value={j.address} onChange={(e) => set("address", e.target.value)} placeholder="Address / landmark (e.g. MIDC Phase 2, near gate 3)" />
        <button type="button" onClick={useGps} disabled={locating} className="mt-2 w-full rounded-xl border-2 border-red-600 text-red-600 font-bold py-2.5 disabled:opacity-50">
          {locating ? "Finding location…" : "📍 Use my current location (I am at the workplace)"}
        </button>
        {pin && (
          <div className="mt-2">
            <MapPicker value={pin} onChange={setPin} />
            <p className="text-xs text-gray-500 mt-1">Drag the 📍 pin or tap the map on the exact gate / workplace. Workers see distance from here.</p>
          </div>
        )}
        <label className={label}>Benefits</label>
        <div className="flex flex-wrap gap-2">
          {BENEFITS.map((b) => {
            const on = j.benefits.includes(b);
            return <button type="button" key={b} className={chip(on)} onClick={() => set("benefits", on ? j.benefits.filter((x) => x !== b) : [...j.benefits, b])}>{b}</button>;
          })}
        </div>
        <label className="flex items-center gap-3 mt-4 font-semibold">
          <input type="checkbox" className="w-5 h-5 accent-red-600" checked={j.women_safe} onChange={(e) => set("women_safe", e.target.checked)} />
          👩 Women-safe (day shift, safe workplace)
        </label>
        <label className={label}>Details (optional)</label>
        <textarea className={input} rows={3} value={j.description} onChange={(e) => set("description", e.target.value)} placeholder="Work details, documents needed, joining date…" />
        <p className="text-xs text-gray-500 mt-3">⚠️ Never ask workers for money. Jobs asking for fees are removed and the account banned.</p>
        {err && <p className="text-red-600 text-sm mt-3">{err}</p>}
        <button className={`${btn} mt-6`} disabled={busy}>{busy ? "Posting…" : "Post job →"}</button>
      </form>
    </Shell>
  );
}
