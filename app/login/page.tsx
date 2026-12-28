"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { sb, phoneEmail } from "@/lib/sb";
import { btn, input, label } from "@/lib/ui";

export default function Login() {
  const router = useRouter();
  const [signup, setSignup] = useState(true);
  const [phone, setPhone] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Enter a valid 10-digit mobile number");
    if (pass.length < 6) return setErr("Password must be at least 6 characters");
    setBusy(true);
    const creds = { email: phoneEmail(phone), password: pass };
    const { error } = signup ? await sb.auth.signUp(creds) : await sb.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) {
      if (/already registered/i.test(error.message)) return setErr("This number is already registered. Please login.");
      if (/invalid login/i.test(error.message)) return setErr("Wrong mobile number or password");
      return setErr(error.message);
    }
    router.replace("/onboard");
  }

  return (
    <div className="min-h-dvh max-w-md mx-auto px-6 pt-12">
      <h1 className="text-4xl font-black">Kam<span className="text-red-600">Jawal</span></h1>
      <p className="text-gray-600 mt-2 text-lg">{signup ? "Create your free account" : "Welcome back"}</p>

      <div className="grid grid-cols-2 bg-gray-100 rounded-full p-1 mt-8">
        {["Register", "Login"].map((t, i) => (
          <button key={t} onClick={() => setSignup(i === 0)} className={`rounded-full py-2 font-bold ${signup === (i === 0) ? "bg-white shadow text-red-600" : "text-gray-500"}`}>{t}</button>
        ))}
      </div>

      <form onSubmit={submit}>
        <label className={label}>Mobile number / मोबाईल नंबर</label>
        <div className="flex gap-2">
          <span className={`${input} w-auto! text-gray-500`}>+91</span>
          <input className={input} inputMode="numeric" maxLength={10} autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="98XXXXXXXX" />
        </div>
        <label className={label}>Password / पासवर्ड</label>
        <input className={input} type="password" autoComplete={signup ? "new-password" : "current-password"} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Min 6 characters" />
        {err && <p className="text-red-600 text-sm mt-3">{err}</p>}
        <button className={`${btn} mt-8`} disabled={busy}>{busy ? "Please wait…" : signup ? "Register →" : "Login →"}</button>
      </form>
    </div>
  );
}
