import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/portal/services")({
  head: () => ({ meta: [{ title: "Services — J&B Royal" }] }),
  component: ServicesPage,
});

type Service = {
  id: string;
  name: string;
  description: string | null;
  base_price: number;
  duration_minutes: number;
  category_id: string | null;
  service_categories: { name: string } | null;
};

function ServicesPage() {
  const { user, loading } = useAuth();
  const [services, setServices] = useState<Service[] | null>(null);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<string>("all");

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setServices([]);
      return;
    }
    supabase.from("services")
      .select("id,name,description,base_price,duration_minutes,category_id,service_categories(name)")
      .eq("is_active", true).eq("show_on_portal", true)
      .order("name")
      .then(({ data, error }) => {
        if (error) console.error(error);
        setServices((data ?? []) as unknown as Service[]);
      });
  }, [user, loading]);

  if (!loading && !user) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-luxury">
        <h2 className="font-serif text-2xl text-foreground">Sign in to browse the full menu</h2>
        <p className="mt-2 text-sm text-muted-foreground">Create a free client account to view services and book online.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/portal/register" className="rounded-md bg-gold px-5 py-3 text-sm font-semibold text-charcoal">Create account</Link>
          <Link to="/login" className="rounded-md border border-gold/40 px-5 py-3 text-sm text-gold">Sign in</Link>
        </div>
      </div>
    );
  }

  const categories = Array.from(new Set((services ?? []).map((s) => s.service_categories?.name).filter(Boolean))) as string[];
  const filtered = (services ?? []).filter((s) => {
    const matchCat = cat === "all" || s.service_categories?.name === cat;
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div>
      <div className="mb-8 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Our menu</p>
          <h1 className="mt-2 font-serif text-4xl text-foreground">Services</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…"
            className="rounded-md border border-border bg-input px-4 py-2 outline-none focus:border-gold" />
          <select value={cat} onChange={(e) => setCat(e.target.value)}
            className="rounded-md border border-border bg-input px-4 py-2 outline-none focus:border-gold">
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {services === null ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          No services available yet. Ask the admin to add some.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <div key={s.id} className="group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-luxury transition hover:border-gold/40">
              <div className="text-xs uppercase tracking-widest text-gold">{s.service_categories?.name ?? "Service"}</div>
              <h3 className="mt-2 font-serif text-2xl text-foreground">{s.name}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{s.description ?? ""}</p>
              <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4">
                <span className="text-xs text-muted-foreground">{s.duration_minutes} min</span>
                <span className="font-serif text-xl text-gold">KSh {Number(s.base_price).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
