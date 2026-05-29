import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Dashboard — J&B Royal Admin" }] }),
  component: Dashboard,
});

type Stats = { clients: number; bookings: number; services: number; staff: number };

function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("clients").select("*", { count: "exact", head: true }),
      supabase.from("bookings").select("*", { count: "exact", head: true }),
      supabase.from("services").select("*", { count: "exact", head: true }),
      supabase.from("staff").select("*", { count: "exact", head: true }),
    ]).then(([c, b, s, st]) => {
      setStats({
        clients: c.count ?? 0,
        bookings: b.count ?? 0,
        services: s.count ?? 0,
        staff: st.count ?? 0,
      });
    });
  }, []);

  const cards = [
    { label: "Clients", value: stats?.clients ?? "—" },
    { label: "Bookings", value: stats?.bookings ?? "—" },
    { label: "Services", value: stats?.services ?? "—" },
    { label: "Staff", value: stats?.staff ?? "—" },
  ];

  return (
    <div>
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Overview</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Dashboard</h1>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-card p-6 shadow-luxury">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">{c.label}</div>
            <div className="mt-3 font-serif text-4xl text-gold">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-2xl border border-border bg-card p-8 shadow-luxury">
        <h2 className="font-serif text-2xl text-foreground">Welcome to J&B Royal</h2>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          This is your operational console. Use the sidebar to manage clients, bookings, services, staff,
          billing, commissions, leave, earnings, inventory and reports. Modules expand as you add data.
        </p>
      </div>
    </div>
  );
}
