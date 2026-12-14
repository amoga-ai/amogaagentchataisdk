// components/UserBar.tsx: Avatar button at the right of the header. Opens a menu with the user's details and log out. Same login and logout logic as before.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type User = { name: string; email: string; role: string[] };

export default function UserBar() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  // Close the menu when the user clicks anywhere outside it.
  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (!user) return null;

  const initial = user.name.trim().charAt(0).toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring/40"
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <span className="mt-2 inline-block rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">
              {user.role.join(", ")}
            </span>
          </div>
          <button
            role="menuitem"
            onClick={logout}
            className="w-full px-4 py-2.5 text-left text-sm text-foreground transition hover:bg-muted"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}