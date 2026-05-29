import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Modal, Table, Field, inp, btnGold, btnGhost, fmtDate, fmtMoney } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/bookings")({
  head: () => ({ meta: [{ title: "Bookings — J&B Royal" }] }),
  component: BookingsPage,
});

type Booking = {
  id: string; scheduled_at: string; status: string; notes: string|null; source: string;
  clients: { id: string; full_name: string } | null;
  booking_services: { id: string; price: number; duration_minutes: number; services: { name: string } | null; booking_staff: { staff: { full_name: string } | null }[] }[];
};

const STATUSES = ["pending","confirmed","in_progress","completed","cancelled"] as const;

function BookingsPage() {
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [show, setShow] = useState(false);

  async function load() {
    const { data, error } = await supabase
      .from("bookings")
      .select("id,scheduled_at,status,notes,source,clients(id,full_name),booking_services(id,price,duration_minutes,services(name),booking_staff(staff(full_name)))")
      .order("scheduled_at", { ascending: false })
      .limit(300);
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as Booking[]);
  }
  useEffect(() => { load(); }, []);

  const filtered = (rows ?? []).filter((b) => filter === "all" ? true : b.status === filter);

  async function setStatus(b: Booking, status: string) {
    const { error } = await supabase.from("bookings").update({ status: status as never }).eq("id", b.id);
    if (error) return toast.error(error.message);
    if (status === "completed") await generateInvoiceAndCommissions(b);
    toast.success(`Marked ${status}`);
    load();
  }

  return (
    <div>
      <PageHeader subtitle="Module 2" title="Bookings" action={
        <button onClick={() => setShow(true)} className={btnGold}><Plus className="h-4 w-4"/>New booking</button>
      } />

      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-widest ${filter===s ? "bg-gold text-charcoal" : "border border-border text-muted-foreground hover:border-gold"}`}>
            {s.replace("_", " ")}
          </button>
        ))}
      </div>

      <Table cols={["When","Client","Services","Total","Status",""]} empty={rows !== null && filtered.length === 0}>
        {filtered.map((b) => {
          const total = b.booking_services.reduce((a, s) => a + Number(s.price), 0);
          return (
            <tr key={b.id} className="border-t border-border/60 align-top">
              <td className="px-4 py-3 text-foreground whitespace-nowrap">{fmtDate(b.scheduled_at)}</td>
              <td className="px-4 py-3 text-muted-foreground">{b.clients?.full_name ?? "—"}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {b.booking_services.map((s) => (
                  <div key={s.id} className="text-xs">
                    {s.services?.name} <span className="text-gold/70">· {s.booking_staff.map((bs) => bs.staff?.full_name).filter(Boolean).join(", ") || "unassigned"}</span>
                  </div>
                ))}
              </td>
              <td className="px-4 py-3 text-gold">{fmtMoney(total)}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs ${b.status==="completed"?"bg-gold/15 text-gold":b.status==="cancelled"?"bg-destructive/20 text-destructive":"bg-accent text-foreground"}`}>{b.status.replace("_"," ")}</span>
              </td>
              <td className="px-4 py-3 text-right">
                <select onChange={(e) => { if(e.target.value) setStatus(b, e.target.value); e.target.value=""; }} className="rounded-md border border-border bg-input px-2 py-1 text-xs">
                  <option value="">Change…</option>
                  {STATUSES.filter((s) => s !== b.status).map((s) => <option key={s} value={s}>{s.replace("_"," ")}</option>)}
                </select>
              </td>
            </tr>
          );
        })}
      </Table>

      {show && <NewBookingModal onClose={() => setShow(false)} onSaved={() => { setShow(false); load(); }} />}
    </div>
  );
}

async function generateInvoiceAndCommissions(b: Booking) {
  // Skip if already has invoice
  const { data: existing } = await supabase.from("invoices").select("id").eq("booking_id", b.id).maybeSingle();
  if (existing) return;
  const subtotal = b.booking_services.reduce((a, s) => a + Number(s.price), 0);
  const invNum = `INV-${Date.now().toString().slice(-8)}`;
  const { data: inv, error } = await supabase.from("invoices").insert({
    booking_id: b.id, client_id: b.clients!.id, invoice_number: invNum,
    subtotal, total: subtotal, status: "unpaid",
  }).select("id").single();
  if (error || !inv) return;
  // Items + commissions + stock deduction
  for (const bs of b.booking_services) {
    await supabase.from("invoice_items").insert({
      invoice_id: inv.id, description: bs.services?.name ?? "Service",
      quantity: 1, unit_price: bs.price, line_total: bs.price, item_type: "service", reference_id: bs.id,
    });

    // Get service_id for product lookup
    const { data: bsRow } = await supabase.from("booking_services").select("service_id").eq("id", bs.id).single();
    if (bsRow) {
      // Deduct stock per service_products mapping
      const { data: sp } = await supabase
        .from("service_products")
        .select("product_id,quantity_per_service,products(id,name,quantity,unit)")
        .eq("service_id", bsRow.service_id);
      for (const link of (sp ?? []) as unknown as { product_id: string; quantity_per_service: number; products: { id: string; name: string; quantity: number; unit: string } | null }[]) {
        const qty = Number(link.quantity_per_service);
        if (!link.products || qty <= 0) continue;
        await supabase.from("stock_movements").insert({
          product_id: link.product_id, movement_type: "out", quantity: qty,
          note: `Auto: booking ${b.id.slice(0, 8)} · ${bs.services?.name ?? "service"}`,
          reference_invoice_id: inv.id,
        });
        const newQty = Math.max(0, Number(link.products.quantity) - qty);
        await supabase.from("products").update({ quantity: newQty }).eq("id", link.product_id);
      }
    }
    // Commissions: get staff ids
    const { data: bsRows } = await supabase.from("booking_staff").select("staff_id").eq("booking_service_id", bs.id);
    const staffCount = (bsRows ?? []).length || 1;
    for (const row of bsRows ?? []) {
      const staffPct = 40;
      const staffAmt = (Number(bs.price) * staffPct / 100) / staffCount;
      const shopAmt = Number(bs.price)/staffCount - staffAmt;
      await supabase.from("commissions").insert({
        booking_service_id: bs.id, staff_id: row.staff_id, invoice_id: inv.id,
        service_amount: Number(bs.price)/staffCount, staff_percent: staffPct,
        staff_amount: staffAmt, shop_amount: shopAmt, status: "pending",
      });
    }
  }
}


function NewBookingModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [clients, setClients] = useState<{id:string;full_name:string}[]>([]);
  const [services, setServices] = useState<{id:string;name:string;base_price:number;duration_minutes:number}[]>([]);
  const [staff, setStaff] = useState<{id:string;full_name:string}[]>([]);
  const [clientId, setClientId] = useState("");
  const [when, setWhen] = useState(() => new Date(Date.now()+3600000).toISOString().slice(0,16));
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<{service_id:string;staff_id:string}[]>([{service_id:"",staff_id:""}]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from("clients").select("id,full_name").order("full_name").limit(500),
      supabase.from("services").select("id,name,base_price,duration_minutes").eq("is_active", true).order("name"),
      supabase.from("staff").select("id,full_name").eq("is_active", true).order("full_name"),
    ]).then(([c,s,st]) => {
      setClients((c.data ?? []) as never);
      setServices((s.data ?? []) as never);
      setStaff((st.data ?? []) as never);
    });
  }, []);

  const total = useMemo(() => items.reduce((a, it) => {
    const sv = services.find((s) => s.id === it.service_id);
    return a + (sv ? Number(sv.base_price) : 0);
  }, 0), [items, services]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId) return toast.error("Select a client");
    if (!items.every((i) => i.service_id)) return toast.error("Pick services");
    setSaving(true);
    const { data: bk, error } = await supabase.from("bookings").insert({
      client_id: clientId, scheduled_at: new Date(when).toISOString(),
      notes: notes || null, source: "admin", status: "confirmed",
    }).select("id").single();
    if (error || !bk) { setSaving(false); return toast.error(error?.message ?? "Failed"); }
    for (const it of items) {
      const sv = services.find((s) => s.id === it.service_id)!;
      const { data: bs } = await supabase.from("booking_services").insert({
        booking_id: bk.id, service_id: it.service_id,
        price: sv.base_price, duration_minutes: sv.duration_minutes,
      }).select("id").single();
      if (bs && it.staff_id) {
        await supabase.from("booking_staff").insert({ booking_service_id: bs.id, staff_id: it.staff_id });
      }
    }
    setSaving(false); toast.success("Booking created"); onSaved();
  }

  return (
    <Modal title="New booking" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Client">
          <select required value={clientId} onChange={(e)=>setClientId(e.target.value)} className={inp}>
            <option value="">Select client…</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </Field>
        <Field label="Date & time"><input type="datetime-local" required value={when} onChange={(e)=>setWhen(e.target.value)} className={inp}/></Field>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Services</span>
            <button type="button" onClick={()=>setItems([...items,{service_id:"",staff_id:""}])} className={btnGhost}>Add</button>
          </div>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <select value={it.service_id} onChange={(e)=>{const n=[...items];n[i].service_id=e.target.value;setItems(n);}} className={inp}>
                  <option value="">Service…</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} — KSh {s.base_price}</option>)}
                </select>
                <select value={it.staff_id} onChange={(e)=>{const n=[...items];n[i].staff_id=e.target.value;setItems(n);}} className={inp}>
                  <option value="">Staff…</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
                <button type="button" onClick={()=>setItems(items.filter((_,j)=>j!==i))} className="text-muted-foreground hover:text-destructive px-2"><X className="h-4 w-4"/></button>
              </div>
            ))}
          </div>
        </div>
        <Field label="Notes"><textarea value={notes} onChange={(e)=>setNotes(e.target.value)} className={inp} rows={2}/></Field>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-serif text-xl text-gold">{fmtMoney(total)}</span>
        </div>
        <button type="submit" disabled={saving} className={`${btnGold} w-full justify-center py-3`}>{saving?"Saving…":"Create booking"}</button>
      </form>
    </Modal>
  );
}
