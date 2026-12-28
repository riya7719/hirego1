"use client";
import { useRouter } from "next/navigation";
import { sb } from "@/lib/sb";

export default function Blocked() {
  const router = useRouter();
  return (
    <div className="min-h-dvh max-w-md mx-auto px-6 pt-24 text-center">
      <div className="text-6xl">🚫</div>
      <h1 className="text-2xl font-black mt-4">Account blocked</h1>
      <p className="text-gray-600 mt-2">Your account was blocked by the KaamJawal team for breaking our rules (for example, asking workers for money).</p>
      <p className="text-gray-600 mt-2">If you think this is a mistake, contact the KaamJawal team.</p>
      <button className="mt-8 text-gray-500 font-semibold" onClick={async () => { await sb.auth.signOut(); router.replace("/"); }}>Logout</button>
    </div>
  );
}
