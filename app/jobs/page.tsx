"use client";
import { useEffect, useState } from "react";
import { sb, useMe, WORK_TYPES, VILLAGE_COORDS, distanceKm, fmtKm, type LatLng } from "@/lib/sb";
import { JobInfo, JOB_SELECT, type Job } from "@/lib/job";
import { Shell, chip, ZeroFee } from "@/lib/ui";

// Worker's GPS stays on the phone (never saved to the database) so employers can't see where workers live.
const LOC_KEY = "kj_loc";
const RADII = [0, 5, 10, 25];

export default function Jobs() {
  const me = useMe("worker");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [gps, setGps] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const [radius, setRadius] = useState(0);
  const [type, setType] = useState("All");
  const [mine, setMine] = useState(false);
  const [women, setWomen] = useState(false);

  useEffect(() => {
    if (!me) return;
    try { setGps(JSON.parse(localStorage.getItem(LOC_KEY) ?? "null")); } catch {}
    sb.from("jobs").select(JOB_SELECT).eq("active", true).order("created_at", { ascending: false }).then(({ data }) => setJobs(data ?? []));
    sb.from("applications").select("job_id").eq("worker_id", me.id).then(({ data }) => setApplied(new Set(data?.map((a) => a.job_id))));
  }, [me]);

  function locate() {
    if (!navigator.geolocation) return setLocErr("Location not supported on this phone");
    setLocating(true);
    setLocErr("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const l = { lat: p.coords.latitude, lng: p.coords.longitude };
        localStorage.setItem(LOC_KEY, JSON.stringify(l));
        setGps(l);
        setLocating(false);
      },
      () => { setLocating(false); setLocErr("Please allow location permission and try again."); },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  async function apply(id: string) {
    const { error } = await sb.from("applications").insert({ job_id: id, worker_id: me!.id });
    if (!error || error.code === "23505") setApplied((s) => new Set(s).add(id));
    else alert(error.message);
  }

  if (!me || !jobs) return <Shell title="" nav="worker"><p className="text-center text-gray-500">Loading…</p></Shell>;

  const here = gps ?? (me.village ? VILLAGE_COORDS[me.village] : undefined) ?? null;
  const rows = jobs
    .map((j) => {
      const at = j.lat != null && j.lng != null ? { lat: j.lat, lng: j.lng } : VILLAGE_COORDS[j.village];
      const km = here && at ? distanceKm(here, at) : null;
      const exact = !!gps && j.lat != null;
      return { j, km, away: km == null ? null : `${exact ? "" : "~"}${fmtKm(km)}` };
    })
    .filter(({ j, km }) =>
      (!radius || km == null || km <= radius) && (type === "All" || j.work_type === type) && (!women || j.women_safe) && (!mine || me.job_types.includes(j.category)))
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));

  return (
    <Shell title={`Namaste, ${me.name.split(" ")[0]} 👋`} nav="worker">
      <h2 className="text-2xl font-black">Jobs near you</h2>
      <p className="text-gray-500 text-sm">तुमच्या जवळचे काम · nearest first</p>

      {gps ? (
        <p className="mt-3 text-sm text-green-700 bg-green-50 rounded-xl px-3 py-2 flex justify-between items-center">
          <span>📍 Using your current location</span>
          <button onClick={locate} className="font-bold underline" disabled={locating}>{locating ? "…" : "Update"}</button>
        </p>
      ) : (
        <button onClick={locate} disabled={locating} className="mt-3 w-full rounded-xl bg-red-50 border-2 border-red-200 text-red-700 font-bold py-3 disabled:opacity-60">
          {locating ? "Finding your location…" : "📍 Use my location · माझे ठिकाण वापरा"}
          {!locating && <span className="block text-xs font-medium text-red-500">For exact km to each job{me.village ? ` (now from ${me.village})` : ""}</span>}
        </button>
      )}
      {locErr && <p className="text-sm text-red-600 mt-2">{locErr}</p>}

      <div className="flex gap-2 mt-4 overflow-x-auto pb-1 -mx-4 px-4">
        <select className={chip(radius > 0)} value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
          {RADII.map((r) => <option key={r} value={r}>{r ? `Within ${r} km` : "Any distance"}</option>)}
        </select>
        <select className={chip(type !== "All")} value={type} onChange={(e) => setType(e.target.value)}>
          <option>All</option>{WORK_TYPES.map((v) => <option key={v}>{v}</option>)}
        </select>
        <button className={`${chip(mine)} whitespace-nowrap`} onClick={() => setMine(!mine)}>⭐ My skills</button>
        <button className={`${chip(women)} whitespace-nowrap`} onClick={() => setWomen(!women)}>👩 Women-safe</button>
      </div>

      {rows.length === 0 && <p className="text-center text-gray-500 mt-12">No jobs found yet. Try &quot;Any distance&quot;.<br />Navin kaam lavkarach yeil!</p>}

      <div className="space-y-3 mt-4">
        {rows.map(({ j, away }) => (
          <div key={j.id} className="rounded-2xl border border-gray-100 shadow-sm p-4">
            <JobInfo j={j} away={away} />
            {applied.has(j.id) ? (
              <p className="mt-3 text-center font-bold text-green-700 bg-green-50 rounded-full py-2.5">✓ Applied — see My Jobs</p>
            ) : (
              <button onClick={() => apply(j.id)} className="mt-3 w-full rounded-full bg-red-600 text-white font-bold py-2.5">Apply now · अर्ज करा</button>
            )}
          </div>
        ))}
      </div>
      <ZeroFee />
    </Shell>
  );
}
