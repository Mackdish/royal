import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/portal/")({
  head: () => ({ meta: [{ title: "Client Portal — J&B Royal" }] }),
  component: PortalHome,
});

function PortalHome() {
  return (
    <div className="grid gap-12 md:grid-cols-2 md:gap-16">
      <div>
        <p className="mb-4 text-xs uppercase tracking-[0.3em] text-gold">Client Portal</p>
        <h1 className="font-serif text-4xl leading-tight text-foreground md:text-5xl">
          Reserve your moment of <span className="text-gold">royal care</span>.
        </h1>
        <p className="mt-6 max-w-md text-muted-foreground">
          Browse our full menu of services, choose your specialist, and pick a time that suits you.
          Your booking history, invoices and loyalty progress all live here.
        </p>
        <div className="mt-8 flex gap-3">
          <Link to="/portal/services" className="rounded-md bg-gold px-5 py-3 text-sm font-semibold text-charcoal hover:opacity-90">
            Browse services
          </Link>
          <Link to="/portal/book" className="rounded-md border border-gold/40 px-5 py-3 text-sm text-gold hover:bg-gold/10">
            Book appointment
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {[
          { t: "Hair", d: "Cuts, styling, dreadlocks" },
          { t: "Nails", d: "Mani, pedi, art" },
          { t: "Skin", d: "Facials & treatments" },
          { t: "Body", d: "Massage & wellness" },
        ].map((c) => (
          <div key={c.t} className="rounded-2xl border border-border bg-card p-6 shadow-luxury">
            <div className="font-serif text-2xl text-gold">{c.t}</div>
            <div className="mt-2 text-sm text-muted-foreground">{c.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
