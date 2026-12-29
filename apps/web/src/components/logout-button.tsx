"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

export function LogoutButton({ notify, className = "button-secondary" }: { notify: (message: string) => void; className?: string }) {
  const [signingOut, setSigningOut] = useState(false);
  const apiBase = "";
  async function logout() {
    setSigningOut(true);
    try {
      const response = await fetch(`${apiBase}/api/v1/auth/logout`, { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error("Sesi belum dapat diakhiri.");
      window.location.assign("/login");
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : "Keluar gagal. Coba kembali.");
      setSigningOut(false);
    }
  }

  return <button type="button" className={className} onClick={() => void logout()} disabled={signingOut}><LogOut size={16}/>{signingOut ? "Keluar..." : "Keluar akun"}</button>;
}