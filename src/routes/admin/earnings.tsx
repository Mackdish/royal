import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Table, btnGhost, fmtMoney } from "@/components/admin/ui";
import { downloadCSV } from "@/lib/exports";

export const Route = createFileRoute("/admin/earnings")({
  head: () => ({ meta: [{ title: "Earnings — J&B Royal" }] }),
  component: EarningsPage,
});

type Row = { staff_id: string; staff_amount: number; shop_amount: number; status: string; staff: { full_name: string } | null };

function EarningsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [days, setDays] = useState(30);

  async function load() {
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const { data, error } = await supabase
      .from("commissions")
      .select("staff_id,staff_amount,shop_amount,status,staff(full_name)")
      .gte("earned_at", since);
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as Row[]);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [days]);

  const byStaff = new Map<string, { name: string; staff: number; shop: number; pending: number }>();
  (rows ?? []).forEach((r) => {
    const key = r.staff_id;
    const cur = byStaff.get(key) ?? { name: r.staff?.full_name ?? "—", staff: 0, shop: 0, pending: 0 };
    cur.staff += Number(r.staff_amount);
    cur.shop += Number(r.shop_amount);
    if (r.status === "pending") cur.pending += Number(r.staff_amount);
    byStaff.set(key, cur);
  });
  const list = Array.from(byStaff.values()).sort((a,b) => b.staff - a.staff);

  const totalStaff = list.reduce((a, x) => a + x.staff, 0);
  const totalShop = list.reduce((a, x) => a + x.shop, 0);

  function exportCSV() {
    downloadCSV(`earnings-${days}d-${new Date().toISOString().slice(0,10)}.csv`, [
      ["Staff", "Earned (staff)", "Pending payout", "Shop share"],
      ...list.map((x) => [x.name, x.staff.toFixed(2), x.pending.toFixed(2), x.shop.toFixed(2)]),
      ["TOTAL", totalStaff.toFixed(2), "", totalShop.toFixed(2)],
    ]);
  }

  return (
    <div>
      <PageHeader subtitle="Module 9" title="Earnings" action={
        <button onClick={exportCSV} className={btnGhost}><Download className="h-3 w-3"/>Export CSV</button>
      } />
      <div className="mb-4 flex gap-2">
        {[7,30,90,365].map((d) => (
          <button key={d} onClick={()=>setDays(d)} className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-widest ${days===d?"bg-gold text-charcoal":"border border-border text-muted-foreground hover:border-gold"}`}>{d}d</button>
        ))}
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6"><div className="text-xs uppercase tracking-widest text-muted-foreground">Staff earnings</div><div className="mt-2 font-serif text-3xl text-gold">{fmtMoney(totalStaff)}</div></div>
        <div className="rounded-2xl border border-border bg-card p-6"><div className="text-xs uppercase tracking-widest text-muted-foreground">Shop revenue (commissions)</div><div className="mt-2 font-serif text-3xl text-foreground">{fmtMoney(totalShop)}</div></div>
      </div>
      <Table cols={["Staff","Earned","Pending","Shop share"]} empty={list.length===0}>
        {list.map((x) => (
          <tr key={x.name} className="border-t border-border/60">
            <td className="px-4 py-3 text-foreground">{x.name}</td>
            <td className="px-4 py-3 text-gold">{fmtMoney(x.staff)}</td>
            <td className="px-4 py-3 text-muted-foreground">{fmtMoney(x.pending)}</td>
            <td className="px-4 py-3 text-muted-foreground">{fmtMoney(x.shop)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
