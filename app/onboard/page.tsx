"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { sb, emailPhone, isMobile, JOB_TYPES, VILLAGES, WORK_TYPES, type Profile } from "@/lib/sb";
import { Shell, btn, input, label, chip } from "@/lib/ui";

type Form = Partial<Profile>;

/** New users: pick role, fill details. Also used as the /profile edit page. */
export default function Onboard() {
  const router = useRouter();
  const editing = usePathname() === "/profile";
  const [f, setF] = useState<Form | null>(null);
  const [askPhone, setAskPhone] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Profile, v: unknown) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    // Google sends its errors back in the URL; read them before supabase-js tidies it up
    const failed = /[?#&]error=/.test(location.href);
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return router.replace(failed ? "/login?google_failed=1" : "/login");
      const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (data && !editing) return router.replace(data.role === "worker" ? "/jobs" : "/employer");
      if (data?.banned) return router.replace("/blocked");
      if (editing) sb.rpc("is_admin").then(({ data }) => setAdmin(!!data));
      const phone = emailPhone(user.email);
      setAskPhone(!phone);
      setF(data ?? { id: user.id, name: user.user_metadata.full_name, phone: phone ?? "", job_types: [] });
    })();
  }, [router, editing]);

  if (!f) return <p className="p-8 text-center text-gray-500">Loading…</p>;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f?.name?.trim()) return setErr("Please enter your name");
    if (!isMobile(f.phone)) return setErr("Enter a valid 10-digit mobile number");
    if (!f.village) return setErr("Please select your village / area");
    if (f.role === "worker" && !f.job_types?.length) return setErr("Pick at least one job type");
    if (f.role === "employer" && !f.company?.trim()) return setErr("Please enter business name");
    setBusy(true);
    const { error } = await sb.from("profiles").upsert({ ...f, age: f.age || null });
    setBusy(false);
    if (error) return setErr(error.message);
    router.replace(f.role === "worker" ? "/jobs" : "/employer");
  }

  if (!f.role)
    return (
      <div className="min-h-dvh max-w-md mx-auto px-6 pt-14">
        <h1 className="text-3xl font-black">What do you want?</h1>
        <p className="text-gray-600 mt-1">तुम्हाला काय हवे आहे? / Aapko kya chahiye?</p>
        <button onClick={() => set("role", "worker")} className="mt-8 w-full text-left rounded-3xl border-2 border-red-100 bg-red-50 p-6 active:scale-[.98]">
          <div className="text-5xl">🙋</div>
          <div className="text-2xl font-black mt-3">I want a job</div>
          <div className="text-gray-600">मला काम पाहिजे · Mujhe kaam chahiye</div>
        </button>
        <button onClick={() => set("role", "employer")} className="mt-4 w-full text-left rounded-3xl border-2 border-gray-100 p-6 active:scale-[.98]">
          <div className="text-5xl">🏭</div>
          <div className="text-2xl font-black mt-3">I want to hire</div>
          <div className="text-gray-600">मला कामगार पाहिजे · Mujhe worker chahiye</div>
        </button>
      </div>
    );

  const worker = f.role === "worker";
  return (
    <Shell title={editing ? "My profile" : worker ? "Your details" : "Business details"} nav={editing ? f.role : undefined}>
      <form onSubmit={save}>
        <label className={label}>Full name / नाव</label>
        <input className={input} value={f.name ?? ""} onChange={(e) => set("name", e.target.value)} />

        {!worker && (
          <>
            <label className={label}>Business / company name</label>
            <input className={input} value={f.company ?? ""} onChange={(e) => set("company", e.target.value)} placeholder="e.g. Patil Auto Parts" />
            <label className={label}>Business type</label>
            <select className={input} value={f.business_type ?? ""} onChange={(e) => set("business_type", e.target.value)}>
              <option value="">Select</option>
              {["Factory / MSME", "Warehouse / Logistics", "Labour contractor", "Shop", "Hotel / Restaurant", "Housing society", "Farm", "Household", "Other"].map((b) => <option key={b}>{b}</option>)}
            </select>
          </>
        )}

        <label className={label}>Mobile</label>
        {askPhone ? (
          <div className="flex gap-2">
            <span className={`${input} w-auto! text-gray-500`}>+91</span>
            <input className={input} inputMode="numeric" maxLength={10} autoComplete="tel-national" value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} placeholder="98XXXXXXXX" />
          </div>
        ) : (
          <input className={`${input} bg-gray-50`} value={`+91 ${f.phone}`} disabled />
        )}

        <label className={label}>Village / area · गाव</label>
        <select className={input} value={f.village ?? ""} onChange={(e) => set("village", e.target.value)}>
          <option value="">Select</option>
          {VILLAGES.map((v) => <option key={v}>{v}</option>)}
        </select>

        {worker && (
          <>
            <label className={label}>Which work do you want? (pick any)</label>
            <div className="grid grid-cols-2 gap-2">
              {JOB_TYPES.map(([k, icon, name]) => {
                const on = f.job_types?.includes(k) ?? false;
                return (
                  <button type="button" key={k} className={`${chip(on)} text-left`} onClick={() => set("job_types", on ? f.job_types!.filter((x) => x !== k) : [...(f.job_types ?? []), k])}>
                    {icon} {name}
                  </button>
                );
              })}
            </div>
            <label className={label}>Work type</label>
            <div className="flex gap-2">
              {WORK_TYPES.map((w) => <button type="button" key={w} className={chip(f.work_type === w)} onClick={() => set("work_type", w)}>{w}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Age</label>
                <input className={input} inputMode="numeric" value={f.age ?? ""} onChange={(e) => set("age", Number(e.target.value.replace(/\D/g, "")) || null)} />
              </div>
              <div>
                <label className={label}>Gender</label>
                <select className={input} value={f.gender ?? ""} onChange={(e) => set("gender", e.target.value)}>
                  <option value="">Select</option><option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
            </div>
            <label className={label}>Education</label>
            <select className={input} value={f.education ?? ""} onChange={(e) => set("education", e.target.value)}>
              <option value="">Select</option>
              {["No schooling", "Below 10th", "10th pass", "12th pass", "ITI / Diploma", "Graduate"].map((x) => <option key={x}>{x}</option>)}
            </select>
            <label className={label}>Experience</label>
            <select className={input} value={f.experience ?? ""} onChange={(e) => set("experience", e.target.value)}>
              <option value="">Select</option>
              {["Fresher (no experience)", "Less than 1 year", "1–3 years", "3+ years"].map((x) => <option key={x}>{x}</option>)}
            </select>
            <label className={label}>About you (optional)</label>
            <textarea className={input} rows={3} value={f.about ?? ""} onChange={(e) => set("about", e.target.value)} placeholder="e.g. Worked 1 year in packing at a warehouse, have bike" />
          </>
        )}

        {err && <p className="text-red-600 text-sm mt-3">{err}</p>}
        <button className={`${btn} mt-8`} disabled={busy}>{busy ? "Saving…" : editing ? "Save" : "Continue →"}</button>
      </form>

      {admin && <a href="/admin" className="block text-center mt-4 rounded-full border-2 border-red-600 text-red-600 font-bold py-3">🛠 Open admin panel</a>}
      {editing && (
        <button className="w-full mt-4 py-3 text-gray-500 font-semibold" onClick={async () => { await sb.auth.signOut(); router.replace("/"); }}>
          Logout
        </button>
      )}
    </Shell>
  );
}
