"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sb, jobLabel, waLink, type Profile } from "@/lib/sb";
import { JOB_SELECT, type Job } from "@/lib/job";
import { Shell, input, chip } from "@/lib/ui";

type Tab = "pending" | "employers" | "jobs" | "workers";
const TABS: [Tab, string][] = [["pending", "⏳ To verify"], ["employers", "🏭 Employers"], ["jobs", "💼 Jobs"], ["workers", "🙋 Workers"]];
const small = "rounded-full px-3 py-1.5 text-xs font-bold";

export default function Admin() {
  const router = useRouter();
  const [ok, setOk] = useState<boolean | null>(null);
  const [people, setPeople] = useState<Profile[]>([]);
  const [jobs, setJobs] = useState<(Job & { employer_id: string })[]>([]);
  const [apps, setApps] = useState(0);
  const [tab, setTab] = useState<Tab>("pending");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const [p, j, a] = await Promise.all([
      sb.from("profiles").select("*").order("created_at", { ascending: false }),
      sb.from("jobs").select(JOB_SELECT).order("created_at", { ascending: false }),
      sb.from("applications").select("id", { count: "exact", head: true }),
    ]);
    setPeople(p.data ?? []);
    setJobs(j.data ?? []);
    setApps(a.count ?? 0);
  }, []);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return router.replace("/login");
      const { data } = await sb.rpc("is_admin");
      setOk(!!data);
      if (data) load();
    })();
  }, [router, load]);

  async function setFlag(p: Profile, patch: Partial<Profile>, ask?: string) {
    if (ask && !confirm(ask)) return;
    const { error } = await sb.from("profiles").update(patch).eq("id", p.id);
    if (error) alert(error.message);
    load();
  }
  async function jobAction(j: Job, del: boolean) {
    if (del && !confirm(`Delete "${j.title}" permanently? Applications to it are deleted too.`)) return;
    const { error } = del ? await sb.from("jobs").delete().eq("id", j.id) : await sb.from("jobs").update({ active: !j.active }).eq("id", j.id);
    if (error) alert(error.message);
    load();
  }

  if (ok === null) return <p className="p-8 text-center text-gray-500">Loading…</p>;
  if (!ok)
    return (
      <Shell title="Admin">
        <p className="text-center mt-12 text-gray-600">⛔ This page is only for the KaamJawal team.</p>
      </Shell>
    );

  const s = q.trim().toLowerCase();
  const match = (...xs: (string | null | undefined)[]) => !s || xs.some((x) => x?.toLowerCase().includes(s));
  const employers = people.filter((p) => p.role === "employer");
  const workers = people.filter((p) => p.role === "worker");
  const pending = employers.filter((p) => !p.verified && !p.banned);
  const list = (tab === "pending" ? pending : tab === "employers" ? employers : workers).filter((p) => match(p.name, p.phone, p.company, p.village));
  const jobList = jobs.filter((j) => match(j.title, j.village, j.employer?.company, j.employer?.phone));
  const jobsBy = (id: string) => jobs.filter((j) => j.employer_id === id).length;

  return (
    <Shell title="Admin panel">
      <div className="grid grid-cols-4 gap-2 text-center">
        {[["Workers", workers.length], ["Employers", employers.length], ["Jobs", jobs.length], ["Applied", apps]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-red-50 py-2">
            <div className="text-xl font-black text-red-600">{v}</div>
            <div className="text-[11px] font-semibold text-gray-600">{k}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-4 overflow-x-auto -mx-4 px-4 pb-1">
        {TABS.map(([k, t]) => (
          <button key={k} className={`${chip(tab === k)} whitespace-nowrap`} onClick={() => setTab(k)}>
            {t}{k === "pending" && pending.length > 0 && ` (${pending.length})`}
          </button>
        ))}
      </div>
      <input className={`${input} mt-3`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, company, village…" />

      <div className="space-y-3 mt-4">
        {tab !== "jobs" && list.length === 0 && <p className="text-center text-gray-500 mt-8">{tab === "pending" ? "No employers waiting 🎉" : "Nobody here"}</p>}
        {tab !== "jobs" && list.map((p) => (
          <div key={p.id} className={`rounded-2xl border p-4 ${p.banned ? "border-red-300 bg-red-50" : "border-gray-100 shadow-sm"}`}>
            <div className="flex justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold truncate">
                  {p.company ?? p.name} {p.verified && <span className="text-green-600">✓</span>} {p.banned && <span className="text-red-600 text-xs">BANNED</span>}
                </p>
                <p className="text-sm text-gray-600">{p.company && `${p.name} · `}+91 {p.phone}</p>
                <p className="text-xs text-gray-500">
                  {[p.business_type, p.village, p.role === "employer" && `${jobsBy(p.id)} jobs`, `joined ${new Date(p.created_at).toLocaleDateString("en-IN")}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex gap-1 shrink-0 self-start">
                <a href={`tel:+91${p.phone}`} className={`${small} bg-gray-100`}>📞</a>
                <a href={waLink(p.phone, "Namaste, this is the KaamJawal team.")} target="_blank" className={`${small} bg-green-50`}>💬</a>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {p.role === "employer" && !p.banned &&
                (p.verified
                  ? <button className={`${small} bg-gray-100`} onClick={() => setFlag(p, { verified: false }, `Remove verification from ${p.company}? Their jobs will be hidden.`)}>Unverify</button>
                  : <button className={`${small} bg-green-600 text-white`} onClick={() => setFlag(p, { verified: true })}>✓ Verify (field visit done)</button>)}
              {p.banned
                ? <button className={`${small} bg-gray-100`} onClick={() => setFlag(p, { banned: false })}>Unban</button>
                : <button className={`${small} bg-red-600 text-white`} onClick={() => setFlag(p, { banned: true }, `Ban ${p.company ?? p.name}? They can't use the app and their jobs disappear.`)}>🚫 Ban</button>}
            </div>
          </div>
        ))}

        {tab === "jobs" && jobList.map((j) => (
          <div key={j.id} className={`rounded-2xl border border-gray-100 shadow-sm p-4 ${j.active ? "" : "opacity-60"}`}>
            <p className="font-bold">{j.title} {!j.active && <span className="text-xs text-gray-500">(hidden)</span>}</p>
            <p className="text-sm text-gray-600">{j.employer?.company} · +91 {j.employer?.phone}</p>
            <p className="text-xs text-gray-500">{jobLabel(j.category)} · {j.village} · ₹{j.pay.toLocaleString("en-IN")}/{j.pay_period} · {j.openings} openings</p>
            {j.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{j.description}</p>}
            <div className="flex gap-2 mt-3">
              <button className={`${small} bg-gray-100`} onClick={() => jobAction(j, false)}>{j.active ? "Hide" : "Show"}</button>
              <button className={`${small} bg-red-600 text-white`} onClick={() => jobAction(j, true)}>🗑 Delete</button>
            </div>
          </div>
        ))}
        {tab === "jobs" && jobList.length === 0 && <p className="text-center text-gray-500 mt-8">No jobs</p>}
      </div>
    </Shell>
  );
}
