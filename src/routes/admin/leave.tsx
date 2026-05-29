import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Modal, Table, Field, inp, btnGold, btnGhost } from "@/components/admin/ui";

export const Route = createFileRoute("/admin/leave")({
  head: () => ({ meta: [{ title: "Leave — J&B Royal" }] }),
  component: LeavePage,
});

type Row = { id: string; leave_date: string; reason: string|null; status: string; created_at: string; staff: { full_name: string } | null };

function LeavePage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [show, setShow] = useState(false);
  const [filter, setFilter] = useState<"all"|"pending"|"approved"|"rejected">("all");

  async function load() {
    const { data, error } = await supabase
      .from("leave_requests")
      .select("id,leave_date,reason,status,created_at,staff(full_name)")
      .order("leave_date", { ascending: false }).limit(300);
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as Row[]);
  }
  useEffect(() => { load(); }, []);

  async function decide(id: string, status: "approved"|"rejected") {
    const { error } = await supabase.from("leave_requests").update({ status: status as never }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(status); load();
  }

  const filtered = (rows ?? []).filter((r) => filter === "all" ? true : r.status === filter);

  return (
    <div>
      <PageHeader subtitle="Module 8" title="Leave requests" action={<button onClick={()=>setShow(true)} className={btnGold}><Plus className="h-4 w-4"/>New request</button>}/>
      <div className="mb-4 flex gap-2">
        {(["all","pending","approved","rejected"] as const).map((s) => (
          <button key={s} onClick={()=>setFilter(s)} className={`rounded-full px-3 py-1.5 text-xs uppercase tracking-widest ${filter===s?"bg-gold text-charcoal":"border border-border text-muted-foreground hover:border-gold"}`}>{s}</button>
        ))}
      </div>
      <Table cols={["Date","Staff","Reason","Status",""]} empty={rows!==null && filtered.length===0}>
        {filtered.map((r) => (
          <tr key={r.id} className="border-t border-border/60">
            <td className="px-4 py-3 text-foreground">{new Date(r.leave_date).toLocaleDateString()}</td>
            <td className="px-4 py-3 text-muted-foreground">{r.staff?.full_name ?? "—"}</td>
            <td className="px-4 py-3 text-muted-foreground">{r.reason ?? "—"}</td>
            <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${r.status==="approved"?"bg-gold/15 text-gold":r.status==="rejected"?"bg-destructive/20 text-destructive":"bg-accent text-foreground"}`}>{r.status}</span></td>
            <td className="px-4 py-3 text-right">{r.status==="pending" && (<>
              <button onClick={()=>decide(r.id,"approved")} className={btnGhost}>Approve</button>
              <button onClick={()=>decide(r.id,"rejected")} className={`${btnGhost} ml-2`}>Reject</button>
            </>)}</td>
          </tr>
        ))}
      </Table>
      {show && <LeaveModal onClose={()=>setShow(false)} onSaved={()=>{ setShow(false); load(); }} />}
    </div>
  );
}

function LeaveModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [staff, setStaff] = useState<{id:string;full_name:string}[]>([]);
  const [f, setF] = useState({ staff_id: "", leave_date: new Date().toISOString().slice(0,10), reason: "" });
  const [saving, setSaving] = useState(false);
  useEffect(() => { supabase.from("staff").select("id,full_name").eq("is_active",true).order("full_name").then(({data})=>setStaff((data??[]) as never)); }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.staff_id) return toast.error("Select staff");
    setSaving(true);
    const { error } = await supabase.from("leave_requests").insert({ staff_id: f.staff_id, leave_date: f.leave_date, reason: f.reason || null });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Request submitted"); onSaved();
  }
  return (
    <Modal title="New leave request" onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Staff"><select required value={f.staff_id} onChange={(e)=>setF({...f,staff_id:e.target.value})} className={inp}>
          <option value="">Select…</option>{staff.map((s)=><option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select></Field>
        <Field label="Date"><input type="date" required value={f.leave_date} onChange={(e)=>setF({...f,leave_date:e.target.value})} className={inp}/></Field>
        <Field label="Reason"><textarea value={f.reason} onChange={(e)=>setF({...f,reason:e.target.value})} className={inp} rows={3}/></Field>
        <button type="submit" disabled={saving} className={`${btnGold} w-full justify-center py-3`}>{saving?"Saving…":"Submit"}</button>
      </form>
    </Modal>
  );
}
