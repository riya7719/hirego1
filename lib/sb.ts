"use client";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// ponytail: phone+password mapped to a synthetic email; switch to Supabase phone OTP once an SMS provider is set up
export const phoneEmail = (phone: string) => `${phone}@kaamjawal.app`;
/** Mobile number from a phone+password login; null for Google logins, which must type it in. */
export const emailPhone = (email?: string) => email?.match(/^(\d{10})@kaamjawal\.app$/)?.[1] ?? null;
export const isMobile = (phone?: string) => /^[6-9]\d{9}$/.test(phone ?? "");

export const JOB_TYPES = [
  ["helper", "🧰", "Helper"],
  ["loader", "📦", "Loader / Unloader"],
  ["packer", "🎁", "Packer / Picker"],
  ["operator", "⚙️", "Machine Operator"],
  ["housekeeping", "🧹", "Housekeeping"],
  ["security", "🛡️", "Security Guard"],
  ["delivery", "🛵", "Delivery Rider"],
  ["driver", "🚚", "Driver"],
  ["kitchen", "🍳", "Cook / Kitchen"],
  ["shop", "🛒", "Shop / Sales"],
  ["office", "💻", "Data Entry / Office"],
  ["farm", "🌾", "Farm / Dairy"],
  ["construction", "🏗️", "Construction"],
  ["event", "🎪", "Event Staff"],
] as const;
export const jobIcon = (k?: string | null) => JOB_TYPES.find((j) => j[0] === k)?.[1] ?? "💼";
export const jobLabel = (k?: string | null) => JOB_TYPES.find((j) => j[0] === k)?.[2] ?? "Other";

export const VILLAGES = ["Chakan", "Rajgurunagar", "Ambethan", "Mahalunge", "Kuruli", "Nighoje", "Bhamboli", "Shindegaon", "Alandi", "Talegaon", "Other"];
export const WORK_TYPES = ["Full-time", "Part-time", "Daily"];
export const BENEFITS = ["PF/ESIC", "Food", "Transport", "Room", "Uniform", "Overtime"];

export type Profile = {
  id: string; role: "worker" | "employer"; name: string; phone: string; village: string | null;
  age: number | null; gender: string | null; education: string | null; experience: string | null;
  job_types: string[]; work_type: string | null; about: string | null;
  company: string | null; business_type: string | null;
  verified: boolean; banned: boolean; created_at: string;
};

/** Loads the logged-in profile; sends to /login or /onboard when missing. */
export function useMe(role?: Profile["role"]) {
  const router = useRouter();
  const [me, setMe] = useState<Profile | null>(null);
  useEffect(() => {
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return router.replace("/login");
      const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (!data) return router.replace("/onboard");
      if (data.banned) return router.replace("/blocked");
      if (role && data.role !== role) return router.replace(data.role === "worker" ? "/jobs" : "/employer");
      setMe(data);
    })();
  }, [router, role]);
  return me;
}

export const waLink = (phone: string, text: string) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;

export type LatLng = { lat: number; lng: number };

// ponytail: approximate village centres, used only when there's no GPS/pin; distance shown with "~"
export const VILLAGE_COORDS: Record<string, LatLng> = {
  Chakan: { lat: 18.7606, lng: 73.8636 },
  Rajgurunagar: { lat: 18.8546, lng: 73.8844 },
  Ambethan: { lat: 18.7868, lng: 73.8352 },
  Mahalunge: { lat: 18.7468, lng: 73.8169 },
  Kuruli: { lat: 18.7936, lng: 73.8565 },
  Nighoje: { lat: 18.7352, lng: 73.7927 },
  Bhamboli: { lat: 18.7795, lng: 73.7967 },
  Shindegaon: { lat: 18.8073, lng: 73.8209 },
  Alandi: { lat: 18.6772, lng: 73.8967 },
  Talegaon: { lat: 18.7354, lng: 73.6755 },
};

/** Straight-line distance in km (haversine). */
export function distanceKm(a: LatLng, b: LatLng) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const fmtKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);
