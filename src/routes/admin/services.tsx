import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/services")({
  head: () => ({ meta: [{ title: "Services — J&B Royal Admin" }] }),
  component: ServicesAdmin,
});

type Service = { id: string; name: string; description: string | null; base_price: number; duration_minutes: number; is_active: boolean; show_on_portal: boolean; category_id: string | null; service_categories: { name: string } | null };
type Category = { id: string; name: string };

function ServicesAdmin() {
  const [services, setServices] = useState<Service[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [show, setShow] = useState(false);
  const [productsFor, setProductsFor] = useState<Service | null>(null);

  async function load() {
    const [{ data: s }, { data: c }] = await Promise.all([
      supabase.from("services").select("id,name,description,base_price,duration_minutes,is_active,show_on_portal,category_id,service_categories(name)").order("name"),
      supabase.from("service_categories").select("id,name").order("name"),
    ]);
    setServices((s ?? []) as unknown as Service[]);
    setCats((c ?? []) as Category[]);
  }
  useEffect(() => { load(); }, []);

  return (
    <div>
      <header className="mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Module 4</p>
          <h1 className="mt-2 font-serif text-4xl text-foreground">Services</h1>
        </div>
        <button onClick={() => setShow(true)} className="inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-charcoal hover:opacity-90">
          <Plus className="h-4 w-4" /> New service
        </button>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-luxury">
        <table className="w-full text-sm">
          <thead className="bg-sidebar text-xs uppercase tracking-widest text-muted-foreground">
            <tr><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Category</th><th className="px-4 py-3 text-left">Price</th><th className="px-4 py-3 text-left">Duration</th><th className="px-4 py-3 text-left">Portal</th><th className="px-4 py-3"></th></tr>
          </thead>
          <tbody>
            {services === null ? <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Loading…</td></tr> :
              services.length === 0 ? <tr><td colSpan={6} className="p-10 text-center text-muted-foreground">No services yet.</td></tr> :
              services.map((s) => (
                <tr key={s.id} className="border-t border-border/60">
                  <td className="px-4 py-3 text-foreground">{s.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.service_categories?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-gold">KSh {Number(s.base_price).toLocaleString()}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.duration_minutes} min</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${s.show_on_portal ? "bg-gold/15 text-gold" : "bg-accent text-muted-foreground"}`}>{s.show_on_portal ? "Visible" : "Hidden"}</span></td>
                  <td className="px-4 py-3 text-right"><button onClick={()=>setProductsFor(s)} className="rounded-md border border-border px-3 py-1 text-xs text-foreground/80 hover:border-gold hover:text-gold">Products used</button></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {show && <NewServiceModal cats={cats} onClose={() => setShow(false)} onSaved={() => { setShow(false); load(); }} />}
      {productsFor && <ServiceProductsModal service={productsFor} onClose={() => setProductsFor(null)} />}
    </div>
  );
}


function NewServiceModal({ cats, onClose, onSaved }: { cats: Category[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: "", description: "", base_price: "0", duration_minutes: "30", category_id: cats[0]?.id ?? "", show_on_portal: true });
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { error } = await supabase.from("services").insert({
      name: form.name, description: form.description || null,
      base_price: Number(form.base_price), duration_minutes: Number(form.duration_minutes),
      category_id: form.category_id || null, show_on_portal: form.show_on_portal,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Service added"); onSaved();
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={save} className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-luxury">
        <div className="mb-6 flex items-start justify-between">
          <h2 className="font-serif text-2xl text-foreground">New service</h2>
          <button type="button" onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        <div className="space-y-4">
          <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inp} /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inp} rows={3} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (KSh)"><input type="number" required value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} className={inp} /></Field>
            <Field label="Duration (min)"><input type="number" required value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} className={inp} /></Field>
          </div>
          <Field label="Category">
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className={inp}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={form.show_on_portal} onChange={(e) => setForm({ ...form, show_on_portal: e.target.checked })} />
            Show on client portal
          </label>
        </div>
        <button type="submit" disabled={saving} className="mt-6 w-full rounded-md bg-gold py-3 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">
          {saving ? "Saving…" : "Save service"}
        </button>
      </form>
    </div>
  );
}
const inp = "w-full rounded-md border border-border bg-input px-4 py-2.5 text-foreground outline-none focus:border-gold";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>{children}</label>;
}

type Product = { id: string; name: string; unit: string; quantity: number };
type ServiceProductRow = { id: string; product_id: string; quantity_per_service: number; products: Product | null };

function ServiceProductsModal({ service, onClose }: { service: Service; onClose: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [links, setLinks] = useState<ServiceProductRow[]>([]);
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("1");
  const [saving, setSaving] = useState(false);

  async function load() {
    const [{ data: p }, { data: l }] = await Promise.all([
      supabase.from("products").select("id,name,unit,quantity").eq("is_active", true).order("name"),
      supabase.from("service_products").select("id,product_id,quantity_per_service,products(id,name,unit,quantity)").eq("service_id", service.id),
    ]);
    setProducts((p ?? []) as Product[]);
    setLinks((l ?? []) as unknown as ServiceProductRow[]);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [service.id]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!productId) return toast.error("Pick a product");
    setSaving(true);
    const { error } = await supabase.from("service_products").insert({
      service_id: service.id, product_id: productId, quantity_per_service: Number(qty) || 1,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    setProductId(""); setQty("1"); toast.success("Product linked"); load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("service_products").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removed"); load();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-luxury max-h-[90vh] overflow-auto">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold">Products consumed</p>
            <h2 className="mt-1 font-serif text-2xl text-foreground">{service.name}</h2>
            <p className="text-xs text-muted-foreground">Stock is deducted automatically when a booking is completed.</p>
          </div>
          <button type="button" onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>

        <div className="mb-6 space-y-2">
          {links.length === 0 && <p className="text-sm text-muted-foreground">No products linked yet.</p>}
          {links.map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
              <div>
                <div className="text-foreground">{l.products?.name ?? "—"}</div>
                <div className="text-xs text-muted-foreground">Uses {l.quantity_per_service} {l.products?.unit ?? ""} per service · Stock: {l.products?.quantity ?? 0}</div>
              </div>
              <button onClick={()=>remove(l.id)} className="text-xs text-destructive hover:underline">Remove</button>
            </div>
          ))}
        </div>

        <form onSubmit={add} className="space-y-3 border-t border-border pt-4">
          <div className="text-xs uppercase tracking-widest text-gold">Link product</div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <select value={productId} onChange={(e)=>setProductId(e.target.value)} className={inp}>
              <option value="">Select product…</option>
              {products.filter((p)=>!links.some((l)=>l.product_id===p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input type="number" step="0.01" min="0" value={qty} onChange={(e)=>setQty(e.target.value)} className={`${inp} w-24`}/>
          </div>
          <button type="submit" disabled={saving} className="w-full rounded-md bg-gold py-2.5 font-semibold text-charcoal hover:opacity-90 disabled:opacity-60">{saving?"Saving…":"Add"}</button>
        </form>
      </div>
    </div>
  );
}

