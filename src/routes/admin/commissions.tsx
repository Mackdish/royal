import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Table, btnGhost, fmtMoney, fmtDate } from "@/components/admin/ui";
import { downloadCSV } from "@/lib/exports";


export const Route = createFileRoute("/admin/commissions")({
  head: () => ({ meta: [{ title: "Commissions — J&B Royal" }] }),
  component: CommissionsPage,
});

type Row = {
  id: string; staff_amount: number; shop_amount: number; service_amount: number; staff_percent: number;
  status: string; earned_at: string; paid_at: string | null;
  staff: { full_name: string } | null;
  invoices: { invoice_number: string; status: string } | null;
};

function CommissionsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState<"all"|"pending"|"paid">("all");

  async function load() {
    const { data, error } = await supabase
      .from("commissions")
      .select("id,staff_amount,shop_amount,service_amount,staff_percent,status,earned_at,paid_at,staff(full_name),invoices(invoice_number,status)")
      .order("earned_at", { ascending: false })
      .limit(500);
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as Row[]);
  }
  useEffect(() => { load(); }, []);

  async function markPaid(id: string) {
    const { error } = await supabase.from("commissions").update({ status: "paid" as never, paid_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Marked paid"); load();
  }

  const filtered = (rows ?? []).filter((r) => filter === "all" ? true : r.status === filter);
  const totalPending = (rows ?? []).filter((r) => r.status === "pending").reduce((a, r) => a + Number(r.staff_amount), 0);
  const totalPaid = (rows ?? []).filter((r) => r.status === "paid").reduce((a, r) => a + Number(r.staff_amount), 0);
  function exportCSV() {
    downloadCSV(`commissions-${new Date().toISOString().slice(0,10)}.csv`, [
      ["Earned at", "Staff", "Invoice", "Invoice status", "Service amount", "Staff %", "Staff payout", "Shop share", "Status", "Paid at"],
      ...filtered.map((r) => [
        new Date(r.earned_at).toISOString(),
        r.staff?.full_name ?? "—",
        r.invoices?.invoice_number ?? "—",
        r.invoices?.status ?? "",
        Number(r.service_amount).toFixed(2),
        `${r.staff_percent}%`,
        Number(r.staff_amount).toFixed(2),
        Number(r.shop_amount).toFixed(2),
        r.status,
        r.paid_at ? new Date(r.paid_at).toISOString() : "",
      ]),
    ]);
  }

  return (
    <div>
      <PageHeader subtitle="Module 7" title="Commissions" action={
        <button onClick={exportCSV} className={btnGhost}><Download className="h-3 w-3"/>Export CSV</button>
      } />
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6"><div className="text-xs uppercase tracking-widest text-muted-foreground">Pending payout</div><div className="mt-2 font-serif text-3xl text-gold">{fmtMoney(totalPending)}</div></div>
        <div className="rounded-2xl border border-border bg-card p-6"><div className="text-xs uppercase tracking-widest text-muted-foreground">Paid to date</div><div className="mt-2 font-serif text-3xl text-foreground">{fmtMoney(totalPaid)}</div></div>
      </div>


      <div className="mb-4 flex gap-2">
        {(["all","pending","paid"] as const).map((s) => (
          <button key={s} onClick={()=>setFilter(s)} className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-widest ${filter===s?"bg-gold text-charcoal":"border border-border text-muted-foreground hover:border-gold"}`}>{s}</button>
        ))}
      </div>

      <Table cols={["Earned","Staff","Invoice","Service amt","Staff %","Staff payout","Status",""]} empty={rows !== null && filtered.length === 0}>
        {filtered.map((r) => (
          <tr key={r.id} className="border-t border-border/60">
            <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.earned_at)}</td>
            <td className="px-4 py-3 text-foreground">{r.staff?.full_name ?? "—"}</td>
            <td className="px-4 py-3 text-muted-foreground">{r.invoices?.invoice_number ?? "—"}</td>
            <td className="px-4 py-3 text-muted-foreground">{fmtMoney(r.service_amount)}</td>
            <td className="px-4 py-3 text-muted-foreground">{r.staff_percent}%</td>
            <td className="px-4 py-3 text-gold">{fmtMoney(r.staff_amount)}</td>
            <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${r.status==="paid"?"bg-gold/15 text-gold":"bg-accent text-foreground"}`}>{r.status}</span></td>
            <td className="px-4 py-3 text-right">{r.status==="pending" && <button onClick={()=>markPaid(r.id)} className={btnGhost}>Mark paid</button>}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
