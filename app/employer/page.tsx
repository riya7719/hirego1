"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { sb, useMe, waLink, jobLabel, type Profile } from "@/lib/sb";
import type { Job } from "@/lib/job";
import { Shell, btn } from "@/lib/ui";

type Applicant = { id: string; status: string; worker: Profile };
type MyJob = Job & { applications: Applicant[] };

export default function Employer() {
  const me = useMe("employer");
  const [jobs, setJobs] = useState<MyJob[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!me) return;
    sb.from("jobs").select("*, applications(id,status,worker:profiles!applications_worker_id_fkey(*))").eq("employer_id", me.id).order("created_at", { ascending: false })
      .then(({ data }) => setJobs((data as unknown as MyJob[]) ?? []));
  }, [me]);
  useEffect(load, [load]);

  async function setStatus(id: string, status: string) {
    await sb.from("applications").update({ status }).eq("id", id);
    load();
  }
  async function toggle(j: MyJob) {
    await sb.from("jobs").update({ active: !j.active }).eq("id", j.id);
    load();
  }

  if (!me || !jobs) return <Shell title="" nav="employer"><p className="text-center text-gray-500">Loading…</p></Shell>;
  const total = jobs.reduce((n, j) => n + j.applications.length, 0);

  return (
    <Shell title={me.company ?? ""} nav="employer">
      {!me.verified && (
        <div className="rounded-2xl bg-yellow-50 border border-yellow-200 p-4 mb-4 text-sm text-yellow-900">
          <b>⏳ Waiting for verification</b>
          <p className="mt-1">Our team will call and visit your workplace. Your jobs become visible to workers after that. You can post jobs now.</p>
        </div>
      )}
      {me.verified && <p className="text-sm font-semibold text-green-700 mb-3">✓ Verified by KaamJawal</p>}
      <div className="grid grid-cols-3 gap-2">
        {[["Jobs", jobs.filter((j) => j.active).length], ["Applicants", total], ["Shortlisted", jobs.reduce((n, j) => n + j.applications.filter((a) => a.status === "shortlisted").length, 0)]].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-red-50 p-3 text-center">
            <div className="text-2xl font-black text-red-600">{v}</div>
            <div className="text-xs font-semibold text-gray-600">{k}</div>
          </div>
        ))}
      </div>

      {jobs.length === 0 && (
        <div className="text-center mt-12">
          <div className="text-6xl">📢</div>
          <p className="text-gray-600 mt-3">Post your first job and get local workers fast.</p>
          <Link href="/post" className={`${btn} block mt-6`}>Post a job →</Link>
        </div>
      )}

      <div className="space-y-3 mt-5">
        {jobs.map((j) => (
          <div key={j.id} className={`rounded-2xl border border-gray-100 shadow-sm ${j.active ? "" : "opacity-60"}`}>
            <button className="w-full text-left p-4" onClick={() => setOpen(open === j.id ? null : j.id)}>
              <div className="flex justify-between gap-2">
                <div>
                  <h3 className="font-bold text-lg">{j.title}</h3>
                  <p className="text-sm text-gray-500">{jobLabel(j.category)} · {j.village} · ₹{j.pay.toLocaleString("en-IN")}/{j.pay_period}</p>
                </div>
                <span className="shrink-0 self-start bg-red-600 text-white rounded-full px-3 py-1 text-sm font-bold">{j.applications.length} 👤</span>
              </div>
            </button>
            {open === j.id && (
              <div className="border-t border-gray-100 p-4 space-y-3">
                {j.applications.length === 0 && <p className="text-sm text-gray-500">No applicants yet.</p>}
                {j.applications.map((a) => {
                  const w = a.worker;
                  return (
                    <div key={a.id} className="rounded-xl bg-gray-50 p-3">
                      <div className="flex justify-between">
                        <p className="font-bold">{w.name}</p>
                        <span className="text-xs font-semibold capitalize text-gray-500">{a.status}</span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {[w.age && `${w.age} yrs`, w.gender, w.village, w.education, w.experience].filter(Boolean).join(" · ")}
                      </p>
                      {w.about && <p className="text-sm text-gray-500 mt-1">{w.about}</p>}
                      {a.status === "applied" && (
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <button onClick={() => setStatus(a.id, "shortlisted")} className="rounded-full bg-green-600 text-white font-bold py-2 text-sm">✓ Shortlist</button>
                          <button onClick={() => setStatus(a.id, "rejected")} className="rounded-full bg-white border border-gray-200 font-bold py-2 text-sm">✕ Reject</button>
                        </div>
                      )}
                      {a.status === "shortlisted" && (
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <a href={`tel:+91${w.phone}`} className="text-center rounded-full bg-red-600 text-white font-bold py-2 text-sm">📞 Call</a>
                          <a href={waLink(w.phone, `Namaste ${w.name}, this is ${me.company} from KaamJawal about the "${j.title}" job.`)} target="_blank" className="text-center rounded-full bg-green-600 text-white font-bold py-2 text-sm">💬 WhatsApp</a>
                        </div>
                      )}
                    </div>
                  );
                })}
                <button onClick={() => toggle(j)} className="w-full text-sm font-semibold text-gray-500 py-2">{j.active ? "Close this job (hide from workers)" : "Reopen job"}</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </Shell>
  );
}
