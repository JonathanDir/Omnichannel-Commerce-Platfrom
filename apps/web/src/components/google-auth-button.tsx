"use client";
import { useEffect, useState } from "react";

export function GoogleAuthButton({ workspaceSlug, action }: { workspaceSlug?: string; action: "Masuk" | "Daftar" }) {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/providers", { cache: "no-store" }).then((response) => response.json()).then((data: { google?: boolean }) => { if (active) setAvailable(Boolean(data.google)); }).catch(() => { if (active) setAvailable(false); });
    return () => { active = false; };
  }, []);
  const href = `/api/v1/auth/google/start${workspaceSlug?.trim() ? `?workspaceSlug=${encodeURIComponent(workspaceSlug.trim())}` : ""}`;
  const needsWorkspace = action === "Masuk" && !workspaceSlug?.trim();
  const googleMark = <svg className="google-mark" aria-hidden="true" viewBox="0 0 48 48"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-3.9 6l6.3 4.9c3.7-3.4 5.8-8.4 5.8-14.6Z"/><path fill="#34A853" d="M24 44c5.3 0 9.8-1.8 13.1-4.9l-6.3-4.9c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2l-6.5 5C9.6 39.5 16.3 44 24 44Z"/><path fill="#FBBC05" d="M12.8 28c-.4-1.2-.7-2.6-.7-4s.2-2.8.7-4l-6.5-5C4.8 18 4 21 4 24s.8 6 2.3 9l6.5-5Z"/><path fill="#EA4335" d="M24 9.5c2.9 0 5.5 1 7.5 2.9l5.6-5.6C33.8 3.6 29.3 2 24 2 16.3 2 9.6 6.5 6.3 15l6.5 5c1.6-4.7 6-8.2 11.2-8.2Z"/></svg>;
  return available && !needsWorkspace ? <a className="google-auth-button" href={href}>{googleMark} {action} dengan Google</a> : <button className="google-auth-button is-unavailable" type="button" disabled title={needsWorkspace ? "Masukkan kode workspace terlebih dahulu." : "Google Sign-In belum dikonfigurasi di server."}>{needsWorkspace ? "Masukkan kode workspace terlebih dahulu" : available === null ? "Memeriksa Google Sign-In..." : available ? `${action} dengan Google` : "Google Sign-In belum dikonfigurasi"}</button>;
}
