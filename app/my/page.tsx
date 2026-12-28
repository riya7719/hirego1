"use client";
import { useEffect, useState } from "react";
import { sb, useMe, waLink } from "@/lib/sb";
import { JobInfo, JOB_SELECT, type Job } from "@/lib/job";
import { Shell } from "@/lib/ui";

type App = { id: string; status: string; created_at: string; job: Job };

const STATUS: Record<string, [string, string]> = {
  applied: ["⏳ Applied — waiting for employer", "bg-yellow-50 text-yellow-800"],
  shortlisted: ["🎉 Shortlisted! Contact employer now", "bg-green-50 text-green-700"],
  rejected: ["Not selected this time", "bg-gray-100 text-gray-500"],
};

export default function MyJobs() {
  const me = useMe("worker");
  const [apps, setApps] = useState<App[] | null>(null);

  useEffect(() => {
    if (!me) return;
    sb.from("applications").select(`id,status,created_at,job:jobs(${JOB_SELECT})`).eq("worker_id", me.id).order("created_at", { ascending: false })
      .then(({ data }) => setApps((data as unknown as App[]) ?? []));
  }, [me]);

  return (
    <Shell title="My Jobs" nav="worker">
      <h2 className="text-2xl font-black">My applications</h2>
      {apps?.length === 0 && <p className="text-center text-gray-500 mt-12">You haven&apos;t applied yet.<br />Go to Jobs and tap Apply.</p>}
      <div className="space-y-3 mt-4">
        {apps?.filter((a) => a.job).map((a) => {
          const [text, cls] = STATUS[a.status];
          const e = a.job.employer;
          return (
            <div key={a.id} className="rounded-2xl border border-gray-100 shadow-sm p-4">
              <JobInfo j={a.job} />
              <p className={`mt-3 text-center font-bold rounded-full py-2 text-sm ${cls}`}>{text}</p>
              {a.status === "shortlisted" && e && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <a href={`tel:+91${e.phone}`} className="text-center rounded-full bg-red-600 text-white font-bold py-2.5">📞 Call</a>
                  <a href={waLink(e.phone, `Namaste, I am ${me!.name} from KaamJawal. I was shortlisted for "${a.job.title}".`)} target="_blank" className="text-center rounded-full bg-green-600 text-white font-bold py-2.5">💬 WhatsApp</a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
