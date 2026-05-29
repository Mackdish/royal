import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, btnGhost, fmtMoney } from "@/components/admin/ui";
import { downloadCSV } from "@/lib/exports";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({ meta: [{ title: "Reports — J&B Royal" }] }),
  component: ReportsPage,
});

type ReportData = {
  revenue: number;
  invoices: number;
  bookings: number;
  topServices: { name: string; count: number; revenue: number }[];
  lowStock: { name: string; quantity: number; unit: string }[];
};

function ReportsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<ReportData | null>(null);

  async function load() {
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const [{ data: inv, error: e1 }, { data: bks }, { data: items }, { data: products }] = await Promise.all([
      supabase.from("invoices").select("total,status,issued_at").gte("issued_at", since),
      supabase.from("bookings").select("id,scheduled_at").gte("scheduled_at", since),
      supabase.from("invoice_items").select("description,line_total,invoices!inner(issued_at)").gte("invoices.issued_at", since),
      supabase.from("products").select("name,quantity,reorder_level,unit").eq("is_active", true),
    ]);
    if (e1) toast.error(e1.message);
    const paid = (inv ?? []).filter((i) => i.status === "paid");
    const revenue = paid.reduce((a, i) => a + Number(i.total), 0);
    const svcMap = new Map<string, { count: number; revenue: number }>();
    (items ?? []).forEach((it: { description: string; line_total: number }) => {
      const cur = svcMap.get(it.description) ?? { count: 0, revenue: 0 };
      cur.count += 1; cur.revenue += Number(it.line_total);
      svcMap.set(it.description, cur);
    });
    const topServices = Array.from(svcMap.entries()).map(([name, v]) => ({ name, ...v })).sort((a,b)=>b.revenue-a.revenue).slice(0, 8);
    const lowStock = (products ?? []).filter((p) => Number(p.quantity) <= Number(p.reorder_level)).map((p) => ({ name: p.name, quantity: Number(p.quantity), unit: p.unit }));
    setData({ revenue, invoices: paid.length, bookings: (bks ?? []).length, topServices, lowStock });
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [days]);

  function exportCSV() {
    if (!data) return;
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCSV(`report-${days}d-${stamp}.csv`, [
      ["J&B Royal Grooming & SPA — Business Report"],
      ["Range", `Last ${days} days`],
      ["Generated", new Date().toISOString()],
      [],
      ["Summary"],
      ["Revenue (paid)", data.revenue.toFixed(2)],
      ["Invoices paid", data.invoices],
      ["Bookings", data.bookings],
      [],
      ["Top services"],
      ["Service", "Count", "Revenue"],
      ...data.topServices.map((s) => [s.name, s.count, s.revenue.toFixed(2)]),
      [],
      ["Low stock"],
      ["Product", "Quantity", "Unit"],
      ...data.lowStock.map((p) => [p.name, p.quantity, p.unit]),
    ]);
  }

  function exportPDF() {
    if (!data) return;
    const doc = new jsPDF();
    const money = (n: number) => `KSh ${Number(n).toLocaleString()}`;
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 210, 38, "F");
    doc.setTextColor(201, 168, 76);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("J&B Royal Grooming & SPA", 14, 18);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(220, 220, 220);
    doc.text("Business Report", 14, 26);
    doc.setFontSize(9);
    doc.text(`Range: last ${days} days  •  Generated ${new Date().toLocaleString()}`, 196, 25, { align: "right" });

    doc.setTextColor(50, 50, 50);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Summary", 14, 50);
    autoTable(doc, {
      startY: 54,
      head: [["Metric", "Value"]],
      body: [
        ["Revenue (paid)", money(data.revenue)],
        ["Invoices paid", String(data.invoices)],
        ["Bookings", String(data.bookings)],
      ],
      theme: "striped",
      headStyles: { fillColor: [26, 26, 46], textColor: [201, 168, 76] },
      styles: { fontSize: 10 },
    });

    let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    doc.setFont("helvetica", "bold");
    doc.text("Top services", 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [["Service", "Count", "Revenue"]],
      body: data.topServices.length ? data.topServices.map((s) => [s.name, String(s.count), money(s.revenue)]) : [["No data", "", ""]],
      theme: "striped",
      headStyles: { fillColor: [26, 26, 46], textColor: [201, 168, 76] },
      styles: { fontSize: 10 },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    doc.setFont("helvetica", "bold");
    doc.text("Low stock alerts", 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [["Product", "Quantity", "Unit"]],
      body: data.lowStock.length ? data.lowStock.map((p) => [p.name, String(p.quantity), p.unit]) : [["All products above reorder level", "", ""]],
      theme: "striped",
      headStyles: { fillColor: [26, 26, 46], textColor: [201, 168, 76] },
      styles: { fontSize: 10 },
      columnStyles: { 1: { halign: "right" } },
    });

    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text("J&B Royal Grooming & SPA — Confidential", 14, 285);
    doc.save(`report-${days}d-${new Date().toISOString().slice(0,10)}.pdf`);
  }

  return (
    <div>
      <PageHeader subtitle="Module 11" title="Reports" action={
        <div className="flex gap-2">
          <button onClick={exportCSV} disabled={!data} className={btnGhost}><Download className="h-3 w-3"/>CSV</button>
          <button onClick={exportPDF} disabled={!data} className={btnGhost}><FileText className="h-3 w-3"/>PDF</button>
        </div>
      } />
      <div className="mb-4 flex gap-2">
        {[7,30,90,365].map((d) => (
          <button key={d} onClick={()=>setDays(d)} className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-widest ${days===d?"bg-gold text-charcoal":"border border-border text-muted-foreground hover:border-gold"}`}>{d}d</button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card label="Revenue (paid)" value={fmtMoney(data?.revenue ?? 0)} />
        <Card label="Invoices paid" value={String(data?.invoices ?? 0)} />
        <Card label="Bookings" value={String(data?.bookings ?? 0)} />
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-serif text-xl text-foreground mb-4">Top services</h3>
          {data && data.topServices.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
          <div className="space-y-2">
            {data?.topServices.map((s) => (
              <div key={s.name} className="flex justify-between text-sm">
                <span className="text-foreground">{s.name} <span className="text-muted-foreground">×{s.count}</span></span>
                <span className="text-gold">{fmtMoney(s.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-serif text-xl text-foreground mb-4">Low stock alerts</h3>
          {data && data.lowStock.length === 0 && <p className="text-sm text-muted-foreground">All products above reorder level.</p>}
          <div className="space-y-2">
            {data?.lowStock.map((p) => (
              <div key={p.name} className="flex justify-between text-sm">
                <span className="text-foreground">{p.name}</span>
                <span className="text-destructive">{p.quantity} {p.unit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-luxury">
      <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-3 font-serif text-3xl text-gold">{value}</div>
    </div>
  );
}
