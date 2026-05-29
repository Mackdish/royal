import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/portal/book")({
  head: () => ({ meta: [{ title: "Book — J&B Royal" }] }),
  component: BookPage,
});

type Service = { id: string; name: string; description: string|null; base_price: number; duration_minutes: number; service_categories: { name: string } | null };
type Staff = { id: string; full_name: string };

function BookPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [picked, setPicked] = useState<Record<string, string>>({}); // service_id -> staff_id ("" = any)
  const [when, setWhen] = useState(() => new Date(Date.now()+24*3600000).toISOString().slice(0,16));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/login" }); return; }
    Promise.all([
      supabase.from("services").select("id,name,description,base_price,duration_minutes,service_categories(name)").eq("is_active",true).eq("show_on_portal",true).order("name"),
      supabase.from("staff").select("id,full_name").eq("is_active",true).order("full_name"),
      supabase.from("clients").select("id").eq("user_id", user.id).maybeSingle(),
    ]).then(([s, st, c]) => {
      setServices((s.data ?? []) as unknown as Service[]);
      setStaff((st.data ?? []) as Staff[]);
      setClientId(c.data?.id ?? null);
    });
  }, [user, loading, navigate]);

  function toggle(id: string) {
    setPicked((p) => {
      const n = { ...p };
      if (id in n) delete n[id]; else n[id] = "";
      return n;
    });
  }

  const selected = useMemo(() => services.filter((s) => s.id in picked), [services, picked]);
  const total = selected.reduce((a, s) => a + Number(s.base_price), 0);
  const duration = selected.reduce((a, s) => a + s.duration_minutes, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId) return toast.error("Client profile not found");
    if (selected.length === 0) return toast.error("Pick at least one service");
    setSaving(true);
    const { data: bk, error } = await supabase.from("bookings").insert({
      client_id: clientId, scheduled_at: new Date(when).toISOString(),
      notes: notes || null, source: "portal", status: "pending",
    }).select("id").single();
    if (error || !bk) { setSaving(false); return toast.error(error?.message ?? "Failed"); }
    for (const s of selected) {
      const { data: bs } = await supabase.from("booking_services").insert({
        booking_id: bk.id, service_id: s.id, price: s.base_price, duration_minutes: s.duration_minutes,
      }).select("id").single();
      const staffId = picked[s.id];
      if (bs && staffId) {
        await supabase.from("booking_staff").insert({ booking_service_id: bs.id, staff_id: staffId });
      }
    }
    setSaving(false);
    toast.success("Booking requested — we'll confirm shortly.");
    navigate({ to: "/portal/account" });
  }

  if (loading) return <p className="text-muted-foreground">Loading…</p>;

  const byCat = new Map<string, Service[]>();
  services.forEach((s) => {
    const k = s.service_categories?.name ?? "Other";
    byCat.set(k, [...(byCat.get(k) ?? []), s]);
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Reserve</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">Book your appointment</h1>
        <p className="mt-2 text-sm text-muted-foreground">Pick services, choose a specialist if you'd like, then your time.</p>

        <div className="mt-8 space-y-8">
          {Array.from(byCat.entries()).map(([cat, list]) => (
            <div key={cat}>
              <h2 className="font-serif text-xl text-gold mb-3">{cat}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((s) => {
                  const on = s.id in picked;
                  return (
                    <button key={s.id} type="button" onClick={()=>toggle(s.id)}
                      className={`text-left rounded-2xl border p-4 transition ${on?"border-gold bg-gold/10":"border-border bg-card hover:border-gold/50"}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-serif text-lg text-foreground">{s.name}</div>
                          <div className="text-xs text-muted-foreground">{s.duration_minutes} min</div>
                        </div>
                        <div className="text-gold font-semibold">KSh {Number(s.base_price).toLocaleString()}</div>
                      </div>
                      {s.description && <p className="mt-2 text-xs text-muted-foreground">{s.description}</p>}
                      {on && (
                        <select onClick={(e)=>e.stopPropagation()} value={picked[s.id]}
                          onChange={(e)=>setPicked({...picked,[s.id]:e.target.value})}
                          className="mt-3 w-full rounded-md border border-border bg-input px-3 py-2 text-xs text-foreground">
                          <option value="">Any available specialist</option>
                          {staff.map((st)=><option key={st.id} value={st.id}>{st.full_name}</option>)}
                        </select>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {services.length === 0 && <p className="text-sm text-muted-foreground">No services available yet.</p>}
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 h-fit rounded-2xl border border-border bg-card p-6 shadow-luxury">
        <h3 className="font-serif text-xl text-foreground">Your booking</h3>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="space-y-2 min-h-[60px]">
            {selected.length === 0 ? <p className="text-sm text-muted-foreground">No services selected.</p> :
              selected.map((s) => (
                <div key={s.id} className="flex justify-between text-sm">
                  <span className="text-foreground">{s.name}</span>
                  <span className="text-gold">KSh {Number(s.base_price).toLocaleString()}</span>
                </div>
              ))}
          </div>
          <div className="border-t border-border pt-3 text-sm">
            <div className="flex justify-between text-muted-foreground"><span>Duration</span><span>{duration} min</span></div>
            <div className="flex justify-between font-serif text-lg mt-1"><span>Total</span><span className="text-gold">KSh {total.toLocaleString()}</span></div>
          </div>
          <label className="block">
            <span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">Date & time</span>
            <input type="datetime-local" required value={when} onChange={(e)=>setWhen(e.target.value)}
              className="w-full rounded-md border border-border bg-input px-4 py-2.5 text-foreground outline-none focus:border-gold"/>
          </label>
          <label className="block">
            <span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">Notes</span>
            <textarea value={notes} onChange={(e)=>setNotes(e.target.value)} rows={2}
              className="w-full rounded-md border border-border bg-input px-4 py-2.5 text-foreground outline-none focus:border-gold"/>
          </label>
          <button type="submit" disabled={saving || selected.length===0}
            className="w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
            {saving?"Submitting…":"Request booking"}
          </button>
          <Link to="/portal/services" className="block text-center text-xs text-muted-foreground hover:text-gold">Browse menu</Link>
        </form>
      </aside>
    </div>
  );
}
