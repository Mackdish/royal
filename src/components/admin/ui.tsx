import { X } from "lucide-react";

export const inp = "w-full rounded-md border border-border bg-input px-4 py-2.5 text-foreground outline-none focus:border-gold";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function PageHeader({ subtitle, title, action }: { subtitle: string; title: string; action?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-gold">{subtitle}</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-luxury max-h-[90vh] overflow-auto">
        <div className="mb-6 flex items-start justify-between">
          <h2 className="font-serif text-2xl text-foreground">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Table({ cols, children, empty }: { cols: string[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-luxury">
      <table className="w-full text-sm">
        <thead className="bg-sidebar text-xs uppercase tracking-widest text-muted-foreground">
          <tr>{cols.map((c) => <th key={c} className="px-4 py-3 text-left">{c}</th>)}</tr>
        </thead>
        <tbody>
          {empty ? (
            <tr><td colSpan={cols.length} className="p-10 text-center text-muted-foreground">No records yet.</td></tr>
          ) : children}
        </tbody>
      </table>
    </div>
  );
}

export const btnGold = "inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-charcoal hover:opacity-90 disabled:opacity-60";
export const btnGhost = "inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs text-foreground/80 hover:border-gold hover:text-gold";

export function fmtMoney(n: number | string | null | undefined) {
  return `KSh ${Number(n ?? 0).toLocaleString()}`;
}
export function fmtDate(d: string | Date) {
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
