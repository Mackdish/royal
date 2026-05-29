import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/portal/account")({
  head: () => ({ meta: [{ title: "My account — J&B Royal" }] }),
  component: AccountPage,
});

type Booking = { id: string; scheduled_at: string; status: string; booking_services: { price: number; services: { name: string } | null }[] };
type Invoice = { id: string; invoice_number: string; total: number; status: string; issued_at: string };

function AccountPage() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: c } = await supabase.from("clients").select("id").eq("user_id", user.id).maybeSingle();
      if (!c) return;
      const [{ data: bks }, { data: invs }] = await Promise.all([
        supabase.from("bookings").select("id,scheduled_at,status,booking_services(price,services(name))").eq("client_id", c.id).order("scheduled_at", { ascending: false }).limit(20),
        supabase.from("invoices").select("id,invoice_number,total,status,issued_at").eq("client_id", c.id).order("issued_at", { ascending: false }).limit(20),
      ]);
      setBookings((bks ?? []) as unknown as Booking[]);
      setInvoices((invs ?? []) as Invoice[]);
    })();
  }, [user]);

  async function cancel(id: string) {
    const { error } = await supabase.from("bookings").update({ status: "cancelled" as never }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Cancelled");
    setBookings((bs) => (bs ?? []).map((b) => b.id === id ? { ...b, status: "cancelled" } : b));
  }

  if (loading) return <p className="text-muted-foreground">Loading…</p>;
  if (!user) return (
    <div className="rounded-2xl border border-border bg-card p-10 text-center">
      <p className="text-muted-foreground">Please sign in to view your account.</p>
      <Link to="/login" className="mt-4 inline-block rounded-md bg-gold px-5 py-3 text-sm font-semibold text-charcoal">Sign in</Link>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-luxury">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Welcome back</p>
        <h1 className="mt-2 font-serif text-3xl text-foreground">{user.email}</h1>
        <Link to="/portal/book" className="mt-4 inline-block rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-charcoal hover:opacity-90">Book appointment</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-luxury">
          <h2 className="font-serif text-2xl text-foreground mb-4">Your bookings</h2>
          {bookings === null ? <p className="text-sm text-muted-foreground">Loading…</p> :
            bookings.length === 0 ? <p className="text-sm text-muted-foreground">No bookings yet.</p> :
            <div className="space-y-3">
              {bookings.map((b) => {
                const total = b.booking_services.reduce((a, s) => a + Number(s.price), 0);
                return (
                  <div key={b.id} className="rounded-md border border-border/60 p-4">
                    <div className="flex justify-between">
                      <div>
                        <div className="text-foreground">{new Date(b.scheduled_at).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}</div>
                        <div className="text-xs text-muted-foreground mt-1">{b.booking_services.map((s)=>s.services?.name).filter(Boolean).join(" · ")}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-gold">KSh {total.toLocaleString()}</div>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${b.status==="completed"?"bg-gold/15 text-gold":b.status==="cancelled"?"bg-destructive/20 text-destructive":"bg-accent text-foreground"}`}>{b.status.replace("_"," ")}</span>
                      </div>
                    </div>
                    {(b.status === "pending" || b.status === "confirmed") && (
                      <button onClick={()=>cancel(b.id)} className="mt-3 text-xs text-destructive hover:underline">Cancel</button>
                    )}
                  </div>
                );
              })}
            </div>
          }
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-luxury">
          <h2 className="font-serif text-2xl text-foreground mb-4">Invoices</h2>
          {invoices === null ? <p className="text-sm text-muted-foreground">Loading…</p> :
            invoices.length === 0 ? <p className="text-sm text-muted-foreground">No invoices yet.</p> :
            <div className="space-y-2">
              {invoices.map((i) => (
                <div key={i.id} className="flex justify-between rounded-md border border-border/60 p-3 text-sm">
                  <div>
                    <div className="text-foreground">{i.invoice_number}</div>
                    <div className="text-xs text-muted-foreground">{new Date(i.issued_at).toLocaleDateString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-gold">KSh {Number(i.total).toLocaleString()}</div>
                    <span className={`text-xs ${i.status==="paid"?"text-gold":i.status==="partial"?"text-foreground":"text-destructive"}`}>{i.status}</span>
                  </div>
                </div>
              ))}
            </div>
          }
        </section>
      </div>
    </div>
  );
}
