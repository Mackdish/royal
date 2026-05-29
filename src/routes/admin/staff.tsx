import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Modal, Table, Field, inp, btnGold, btnGhost } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/staff")({
  head: () => ({ meta: [{ title: "Staff — J&B Royal" }] }),
  component: StaffPage,
});

type Staff = { id: string; full_name: string; phone: string|null; email: string|null; specialisation: string|null; gender: string|null; is_active: boolean; start_date: string|null };

function StaffPage() {
  const [rows, setRows] = useState<Staff[] | null>(null);
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState<Staff | null>(null);

  async function load() {
    const { data, error } = await supabase.from("staff").select("*").order("full_name");
    if (error) toast.error(error.message);
    setRows((data ?? []) as Staff[]);
  }
  useEffect(() => { load(); }, []);

  async function toggle(s: Staff) {
    const { error } = await supabase.from("staff").update({ is_active: !s.is_active }).eq("id", s.id);
    if (error) return toast.error(error.message);
    load();
  }

  return (
    <div>
      <PageHeader subtitle="Module 5" title="Staff" action={
        <button onClick={() => { setEdit(null); setShow(true); }} className={btnGold}><Plus className="h-4 w-4"/>New staff</button>
      } />
      <Table cols={["Name","Phone","Email","Specialisation","Status",""]} empty={rows !== null && rows.length === 0}>
        {(rows ?? []).map((s) => (
          <tr key={s.id} className="border-t border-border/60">
            <td className="px-4 py-3 text-foreground">{s.full_name}</td>
            <td className="px-4 py-3 text-muted-foreground">{s.phone ?? "—"}</td>
            <td className="px-4 py-3 text-muted-foreground">{s.email ?? "—"}</td>
            <td className="px-4 py-3 text-muted-foreground">{s.specialisation ?? "—"}</td>
            <td className="px-4 py-3">
              <span className={`rounded-full px-2 py-0.5 text-xs ${s.is_active ? "bg-gold/15 text-gold" : "bg-accent text-muted-foreground"}`}>
                {s.is_active ? "Active" : "Inactive"}
              </span>
            </td>
            <td className="px-4 py-3 text-right">
              <button onClick={() => { setEdit(s); setShow(true); }} className={btnGhost}>Edit</button>
              <button onClick={() => toggle(s)} className={`${btnGhost} ml-2`}>{s.is_active ? "Deactivate" : "Activate"}</button>
            </td>
          </tr>
        ))}
      </Table>
      {show && <StaffModal staff={edit} onClose={() => setShow(false)} onSaved={() => { setShow(false); load(); }} />}
    </div>
  );
}

function StaffModal({ staff, onClose, onSaved }: { staff: Staff | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    full_name: staff?.full_name ?? "", phone: staff?.phone ?? "", email: staff?.email ?? "",
    specialisation: staff?.specialisation ?? "", gender: staff?.gender ?? "female",
    start_date: staff?.start_date ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const payload = {
      full_name: f.full_name, phone: f.phone || null, email: f.email || null,
      specialisation: f.specialisation || null, gender: f.gender as "male"|"female"|"other",
      start_date: f.start_date || null,
    };
    const { error } = staff
      ? await supabase.from("staff").update(payload).eq("id", staff.id)
      : await supabase.from("staff").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Saved"); onSaved();
  }

  return (
    <Modal title={staff ? "Edit staff" : "New staff"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Full name"><input required value={f.full_name} onChange={(e)=>setF({...f,full_name:e.target.value})} className={inp}/></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone"><input value={f.phone} onChange={(e)=>setF({...f,phone:e.target.value})} className={inp}/></Field>
          <Field label="Gender">
            <select value={f.gender} onChange={(e)=>setF({...f,gender:e.target.value})} className={inp}>
              <option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
            </select>
          </Field>
        </div>
        <Field label="Email"><input type="email" value={f.email} onChange={(e)=>setF({...f,email:e.target.value})} className={inp}/></Field>
        <Field label="Specialisation"><input value={f.specialisation} onChange={(e)=>setF({...f,specialisation:e.target.value})} className={inp} placeholder="e.g. Hair stylist, Nail tech"/></Field>
        <Field label="Start date"><input type="date" value={f.start_date} onChange={(e)=>setF({...f,start_date:e.target.value})} className={inp}/></Field>
        <button type="submit" disabled={saving} className={`${btnGold} w-full justify-center mt-2 py-3`}>{saving?"Saving…":"Save"}</button>
      </form>
    </Modal>
  );
}
