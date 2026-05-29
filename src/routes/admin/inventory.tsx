import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Modal, Table, Field, inp, btnGold, btnGhost } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/inventory")({
  head: () => ({ meta: [{ title: "Inventory — J&B Royal" }] }),
  component: InventoryPage,
});

type Product = { id: string; name: string; category: string|null; unit: string; quantity: number; reorder_level: number; unit_cost: number; is_active: boolean };

function InventoryPage() {
  const [rows, setRows] = useState<Product[] | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [moveFor, setMoveFor] = useState<Product | null>(null);

  async function load() {
    const { data, error } = await supabase.from("products").select("*").order("name");
    if (error) toast.error(error.message);
    setRows((data ?? []) as Product[]);
  }
  useEffect(() => { load(); }, []);

  return (
    <div>
      <PageHeader subtitle="Module 10" title="Inventory" action={<button onClick={()=>setShowNew(true)} className={btnGold}><Plus className="h-4 w-4"/>New product</button>} />
      <Table cols={["Name","Category","Stock","Reorder","Unit cost","Status",""]} empty={rows!==null && rows.length===0}>
        {(rows ?? []).map((p) => (
          <tr key={p.id} className="border-t border-border/60">
            <td className="px-4 py-3 text-foreground">{p.name}</td>
            <td className="px-4 py-3 text-muted-foreground">{p.category ?? "—"}</td>
            <td className={`px-4 py-3 ${Number(p.quantity) <= Number(p.reorder_level) ? "text-destructive" : "text-gold"}`}>{p.quantity} {p.unit}</td>
            <td className="px-4 py-3 text-muted-foreground">{p.reorder_level}</td>
            <td className="px-4 py-3 text-muted-foreground">KSh {Number(p.unit_cost).toLocaleString()}</td>
            <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${p.is_active?"bg-gold/15 text-gold":"bg-accent text-muted-foreground"}`}>{p.is_active?"Active":"Inactive"}</span></td>
            <td className="px-4 py-3 text-right"><button onClick={()=>setMoveFor(p)} className={btnGhost}>Stock move</button></td>
          </tr>
        ))}
      </Table>
      {showNew && <NewProduct onClose={()=>setShowNew(false)} onSaved={()=>{ setShowNew(false); load(); }} />}
      {moveFor && <MoveModal product={moveFor} onClose={()=>setMoveFor(null)} onSaved={()=>{ setMoveFor(null); load(); }} />}
    </div>
  );
}

function NewProduct({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: "", category: "", unit: "piece", quantity: "0", reorder_level: "0", unit_cost: "0" });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { error } = await supabase.from("products").insert({
      name: f.name, category: f.category || null, unit: f.unit,
      quantity: Number(f.quantity), reorder_level: Number(f.reorder_level), unit_cost: Number(f.unit_cost),
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Product added"); onSaved();
  }
  return (
    <Modal title="New product" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Name"><input required value={f.name} onChange={(e)=>setF({...f,name:e.target.value})} className={inp}/></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category"><input value={f.category} onChange={(e)=>setF({...f,category:e.target.value})} className={inp}/></Field>
          <Field label="Unit"><input value={f.unit} onChange={(e)=>setF({...f,unit:e.target.value})} className={inp}/></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Quantity"><input type="number" value={f.quantity} onChange={(e)=>setF({...f,quantity:e.target.value})} className={inp}/></Field>
          <Field label="Reorder lvl"><input type="number" value={f.reorder_level} onChange={(e)=>setF({...f,reorder_level:e.target.value})} className={inp}/></Field>
          <Field label="Unit cost"><input type="number" value={f.unit_cost} onChange={(e)=>setF({...f,unit_cost:e.target.value})} className={inp}/></Field>
        </div>
        <button type="submit" disabled={saving} className={`${btnGold} w-full justify-center py-3`}>{saving?"Saving…":"Save"}</button>
      </form>
    </Modal>
  );
}

function MoveModal({ product, onClose, onSaved }: { product: Product; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ movement_type: "in" as "in"|"out"|"adjust", quantity: "1", supplier: "", note: "" });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const qty = Number(f.quantity);
    const { error } = await supabase.from("stock_movements").insert({
      product_id: product.id, movement_type: f.movement_type, quantity: qty,
      supplier: f.supplier || null, note: f.note || null,
    });
    if (error) { setSaving(false); return toast.error(error.message); }
    let newQty = Number(product.quantity);
    if (f.movement_type === "in") newQty += qty;
    else if (f.movement_type === "out") newQty -= qty;
    else newQty = qty;
    await supabase.from("products").update({ quantity: newQty }).eq("id", product.id);
    setSaving(false); toast.success("Stock updated"); onSaved();
  }
  return (
    <Modal title={`Stock move — ${product.name}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div className="text-sm text-muted-foreground">Current: <span className="text-gold">{product.quantity} {product.unit}</span></div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type"><select value={f.movement_type} onChange={(e)=>setF({...f,movement_type:e.target.value as never})} className={inp}>
            <option value="in">Stock in</option><option value="out">Stock out</option><option value="adjust">Adjust to</option>
          </select></Field>
          <Field label="Quantity"><input type="number" required value={f.quantity} onChange={(e)=>setF({...f,quantity:e.target.value})} className={inp}/></Field>
        </div>
        {f.movement_type === "in" && <Field label="Supplier"><input value={f.supplier} onChange={(e)=>setF({...f,supplier:e.target.value})} className={inp}/></Field>}
        <Field label="Note"><textarea value={f.note} onChange={(e)=>setF({...f,note:e.target.value})} className={inp} rows={2}/></Field>
        <button type="submit" disabled={saving} className={`${btnGold} w-full justify-center py-3`}>{saving?"Saving…":"Record"}</button>
      </form>
    </Modal>
  );
}
