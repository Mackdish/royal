import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Modal, Table, Field, inp, btnGold, btnGhost, fmtMoney, fmtDate } from "@/components/admin/ui";
import { downloadInvoicePDF } from "@/lib/exports";

export const Route = createFileRoute("/admin/billing")({
  head: () => ({ meta: [{ title: "Billing — J&B Royal" }] }),
  component: BillingPage,
});

type Invoice = {
  id: string; invoice_number: string; subtotal: number; discount: number; total: number; status: string; issued_at: string;
  clients: { full_name: string } | null;
  invoice_items: { id: string; description: string; quantity: number; unit_price: number; line_total: number }[];
  payments: { id: string; amount: number; method: string; paid_at: string }[];
};

function BillingPage() {
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  async function load() {
    const { data, error } = await supabase
      .from("invoices")
      .select("id,invoice_number,subtotal,discount,total,status,issued_at,clients(full_name),invoice_items(id,description,quantity,unit_price,line_total),payments(id,amount,method,paid_at)")
      .order("issued_at", { ascending: false })
      .limit(300);
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as Invoice[]);
  }
  useEffect(() => { load(); }, []);

  const open = rows?.find((r) => r.id === openId) ?? null;

  function pdfFor(inv: Invoice) {
    downloadInvoicePDF({
      invoice_number: inv.invoice_number,
      issued_at: inv.issued_at,
      client_name: inv.clients?.full_name ?? "Walk-in client",
      items: inv.invoice_items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unit_price: Number(i.unit_price), line_total: Number(i.line_total) })),
      subtotal: Number(inv.subtotal), discount: Number(inv.discount), total: Number(inv.total),
      payments: inv.payments.map((p) => ({ paid_at: p.paid_at, method: p.method, amount: Number(p.amount) })),
    });
  }


  return (
    <div>
      <PageHeader subtitle="Module 6" title="Billing & Invoices" />
      <Table cols={["Invoice #","Client","Issued","Total","Paid","Status",""]} empty={rows !== null && rows.length === 0}>
        {(rows ?? []).map((inv) => {
          const paid = inv.payments.reduce((a, p) => a + Number(p.amount), 0);
          return (
            <tr key={inv.id} className="border-t border-border/60">
              <td className="px-4 py-3 text-foreground">{inv.invoice_number}</td>
              <td className="px-4 py-3 text-muted-foreground">{inv.clients?.full_name ?? "—"}</td>
              <td className="px-4 py-3 text-muted-foreground">{fmtDate(inv.issued_at)}</td>
              <td className="px-4 py-3 text-gold">{fmtMoney(inv.total)}</td>
              <td className="px-4 py-3 text-muted-foreground">{fmtMoney(paid)}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs ${inv.status==="paid"?"bg-gold/15 text-gold":inv.status==="partial"?"bg-accent text-foreground":"bg-destructive/20 text-destructive"}`}>{inv.status}</span>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <button onClick={()=>pdfFor(inv)} className={btnGhost} title="Download PDF"><Download className="h-3 w-3"/>PDF</button>
                  <button onClick={()=>setOpenId(inv.id)} className={btnGhost}>View</button>
                </div>
              </td>

            </tr>
          );
        })}
      </Table>
      {open && <InvoiceModal invoice={open} onClose={()=>setOpenId(null)} onChanged={()=>{ load(); }} />}
    </div>
  );
}

function InvoiceModal({ invoice, onClose, onChanged }: { invoice: Invoice; onClose: () => void; onChanged: () => void }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"cash"|"mpesa"|"card">("cash");
  const [ref, setRef] = useState("");
  const [saving, setSaving] = useState(false);

  const paid = invoice.payments.reduce((a, p) => a + Number(p.amount), 0);
  const balance = Number(invoice.total) - paid;

  async function pay(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const amt = Number(amount);
    if (!amt || amt <= 0) { setSaving(false); return toast.error("Enter amount"); }
    const { error } = await supabase.from("payments").insert({
      invoice_id: invoice.id, amount: amt, method, reference: ref || null,
    });
    if (error) { setSaving(false); return toast.error(error.message); }
    const newPaid = paid + amt;
    const status = newPaid >= Number(invoice.total) ? "paid" : "partial";
    await supabase.from("invoices").update({ status: status as never }).eq("id", invoice.id);
    if (status === "paid") {
      await supabase.from("commissions").update({ status: "paid" as never, paid_at: new Date().toISOString() }).eq("invoice_id", invoice.id);
    }
    setSaving(false); toast.success("Payment recorded"); onChanged(); onClose();
  }

  return (
    <Modal title={`Invoice ${invoice.invoice_number}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-start justify-between rounded-md border border-border p-4">
          <div>
            <div className="text-xs text-muted-foreground">Client</div>
            <div className="text-foreground">{invoice.clients?.full_name ?? "—"}</div>
          </div>
          <button onClick={()=>downloadInvoicePDF({
            invoice_number: invoice.invoice_number, issued_at: invoice.issued_at,
            client_name: invoice.clients?.full_name ?? "Walk-in client",
            items: invoice.invoice_items.map((i)=>({description:i.description,quantity:Number(i.quantity),unit_price:Number(i.unit_price),line_total:Number(i.line_total)})),
            subtotal: Number(invoice.subtotal), discount: Number(invoice.discount), total: Number(invoice.total),
            payments: invoice.payments.map((p)=>({paid_at:p.paid_at,method:p.method,amount:Number(p.amount)})),
          })} className={btnGhost}>Download PDF</button>
        </div>

        <div>
          <div className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Items</div>
          <div className="space-y-1">
            {invoice.invoice_items.map((i) => (
              <div key={i.id} className="flex justify-between text-sm">
                <span className="text-foreground">{i.description} <span className="text-muted-foreground">×{i.quantity}</span></span>
                <span className="text-gold">{fmtMoney(i.line_total)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-border pt-3 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{fmtMoney(invoice.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{fmtMoney(invoice.discount)}</span></div>
          <div className="flex justify-between font-serif text-lg"><span>Total</span><span className="text-gold">{fmtMoney(invoice.total)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span>{fmtMoney(paid)}</span></div>
          <div className="flex justify-between font-semibold"><span>Balance</span><span className={balance<=0?"text-gold":"text-destructive"}>{fmtMoney(balance)}</span></div>
        </div>
        {invoice.payments.length > 0 && (
          <div>
            <div className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Payments</div>
            {invoice.payments.map((p) => (
              <div key={p.id} className="flex justify-between text-xs text-muted-foreground">
                <span>{fmtDate(p.paid_at)} · {p.method}</span><span>{fmtMoney(p.amount)}</span>
              </div>
            ))}
          </div>
        )}
        {balance > 0 && (
          <form onSubmit={pay} className="border-t border-border pt-4 space-y-3">
            <div className="text-xs uppercase tracking-widest text-gold">Record payment</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount"><input type="number" value={amount} onChange={(e)=>setAmount(e.target.value)} className={inp} placeholder={String(balance)}/></Field>
              <Field label="Method">
                <select value={method} onChange={(e)=>setMethod(e.target.value as never)} className={inp}>
                  <option value="cash">Cash</option><option value="mpesa">M-Pesa</option><option value="card">Card</option>
                </select>
              </Field>
            </div>
            <Field label="Reference (optional)"><input value={ref} onChange={(e)=>setRef(e.target.value)} className={inp}/></Field>
            <button type="submit" disabled={saving} className={`${btnGold} w-full justify-center py-3`}>{saving?"Saving…":"Record payment"}</button>
          </form>
        )}
      </div>
    </Modal>
  );
}
