// End-to-end RLS + flow check. Run: node --env-file=.env.local scripts/flow-test.mjs (creates and deletes 4 test users)
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert";
const { NEXT_PUBLIC_SUPABASE_URL: URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: KEY } = process.env;
const admin = createClient(URL, process.env.SUPABASE_SECRET_KEY);
const ok = (r, msg) => { assert(!r.error, `${msg}: ${r.error?.message}`); return r; };
const mk = async (phone) => {
  const c = createClient(URL, KEY, { auth: { persistSession: false } });
  const r = ok(await c.auth.signUp({ email: `${phone}@kaamjawal.app`, password: "test1234" }), "signup");
  return [c, r.data.user.id];
};
const [E, eid] = await mk("9000000001"), [W, wid] = await mk("9000000002"), [X, xid] = await mk("9000000003"), [A, aid] = await mk("9000000004");
try {
  // a password account can't claim someone's real email (Google login would then share the account)
  const anon = createClient(URL, KEY, { auth: { persistSession: false } });
  const squat = await anon.auth.signUp({ email: "kj.flowtest.squat@gmail.com", password: "test1234" });
  if (squat.data.user) await admin.auth.admin.deleteUser(squat.data.user.id);
  assert(squat.error, "password signup with a real email blocked");
  const moved = await admin.auth.admin.updateUserById(xid, { email: "kj.flowtest.squat@gmail.com", email_confirm: true });
  assert(moved.error, "password account can't switch to a real email");

  ok(await admin.from("admins").insert({ id: aid }), "make admin");
  ok(await E.from("profiles").insert({ id: eid, role: "employer", name: "Mr Patil", phone: "9000000001", village: "Chakan", company: "Patil Auto", verified: true }), "employer profile");
  ok(await W.from("profiles").insert({ id: wid, role: "worker", name: "Ganesh", phone: "9000000002", village: "Chakan", job_types: ["packer"] }), "worker profile");
  ok(await X.from("profiles").insert({ id: xid, role: "worker", name: "Other", phone: "9000000003", village: "Chakan" }), "other profile");
  ok(await A.from("profiles").insert({ id: aid, role: "employer", name: "Team", phone: "9000000004", village: "Chakan", company: "KaamJawal" }), "admin profile");

  // verified can't be self-set (insert or update)
  assert.equal((await E.from("profiles").select("verified").eq("id", eid).single()).data.verified, false, "self-verify on insert blocked");
  await E.from("profiles").update({ verified: true }).eq("id", eid);
  assert.equal((await E.from("profiles").select("verified").eq("id", eid).single()).data.verified, false, "self-verify on update blocked");
  assert.equal((await W.rpc("is_admin")).data, false);
  assert.equal((await A.rpc("is_admin")).data, true);
  assert((await E.from("admins").select()).error, "users can't read admins");
  assert((await E.from("admins").insert({ id: eid })).error, "can't make self admin");

  const j = ok(await E.from("jobs").insert({ employer_id: eid, title: "Packing helper", category: "packer", pay: 14000, village: "Chakan" }).select().single(), "post job");
  assert.equal((await W.from("jobs").select()).data.length, 0, "unverified employer's job hidden");
  assert.equal((await E.from("jobs").select()).data.length, 1, "employer sees own pending job");
  assert((await W.from("jobs").insert({ employer_id: eid, title: "x", pay: 1, village: "x" })).error, "worker must not post as employer");

  // admin verifies -> job visible
  ok(await A.from("profiles").update({ verified: true }).eq("id", eid), "admin verify");
  const list = await W.from("jobs").select("*, employer:profiles!jobs_employer_id_fkey(company,name,phone)");
  assert.equal(list.data.length, 1, "verified job visible"); assert.equal(list.data[0].employer.company, "Patil Auto");

  assert.equal((await E.from("profiles").select().eq("id", wid)).data.length, 0, "employer can't see worker before apply");
  assert((await W.from("applications").insert({ job_id: j.data.id, worker_id: wid, status: "shortlisted" })).error, "worker can't apply as already shortlisted");
  const a = ok(await W.from("applications").insert({ job_id: j.data.id, worker_id: wid }).select().single(), "apply");
  const dash = ok(await E.from("jobs").select("*, applications(id,status,worker:profiles!applications_worker_id_fkey(*))").eq("employer_id", eid), "dashboard");
  assert.equal(dash.data[0].applications[0].worker.name, "Ganesh");
  assert.equal((await X.from("profiles").select().eq("id", wid)).data.length, 0, "other worker can't see worker");
  assert.equal((await X.from("applications").select()).data.length, 0);
  await W.from("applications").update({ status: "shortlisted" }).eq("id", a.data.id);
  assert.equal((await E.from("applications").select("status").eq("id", a.data.id).single()).data.status, "applied", "worker can't self-shortlist");
  ok(await E.from("applications").update({ status: "shortlisted" }).eq("id", a.data.id), "shortlist");
  assert.equal((await W.from("applications").select("status").single()).data.status, "shortlisted");

  // admin sees everyone; bans
  assert.equal((await A.from("profiles").select().in("id", [eid, wid, xid])).data.length, 3, "admin sees all");
  assert.equal((await W.from("profiles").update({ banned: true }).eq("id", xid)).data, null);
  ok(await A.from("profiles").update({ banned: true }).eq("id", xid), "ban worker");
  assert((await X.from("applications").insert({ job_id: j.data.id, worker_id: xid })).error, "banned worker can't apply");
  await X.from("profiles").update({ banned: false }).eq("id", xid);
  assert.equal((await A.from("profiles").select("banned").eq("id", xid).single()).data.banned, true, "can't self-unban");
  ok(await A.from("profiles").update({ banned: true }).eq("id", eid), "ban employer");
  assert.equal((await W.from("jobs").select()).data.length, 0, "banned employer's jobs hidden");
  assert((await E.from("jobs").insert({ employer_id: eid, title: "y", pay: 1, village: "y" })).error, "banned employer can't post");
  ok(await A.from("jobs").delete().eq("id", j.data.id), "admin deletes job");
  assert.equal((await E.from("jobs").select()).data.length, 0, "job deleted");
  console.log("ALL FLOW CHECKS PASSED");
} finally { for (const id of [eid, wid, xid, aid]) await admin.auth.admin.deleteUser(id); }
