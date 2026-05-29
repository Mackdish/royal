import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "J&B Royal Grooming and SPA — Premium Grooming & Wellness" },
      { name: "description", content: "Book luxury grooming, nails, skin and body treatments at J&B Royal Grooming and SPA." },
      { property: "og:title", content: "J&B Royal Grooming and SPA" },
      { property: "og:description", content: "Premium grooming and spa, by appointment." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen gradient-charcoal">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <div className="font-serif text-2xl tracking-tight text-gold">J&B Royal</div>
        <nav className="flex items-center gap-3 text-sm">
          <Link to="/portal" className="rounded-md px-4 py-2 text-foreground/80 hover:text-gold">Client portal</Link>
          <Link to="/login" className="rounded-md border border-gold/40 px-4 py-2 text-gold hover:bg-gold/10">Staff sign in</Link>
        </nav>
      </header>

      <main className="mx-auto grid max-w-7xl gap-12 px-6 pt-12 pb-24 md:grid-cols-2 md:pt-24">
        <div className="flex flex-col justify-center">
          <p className="mb-4 text-xs uppercase tracking-[0.3em] text-gold">Royal Grooming · Royal Care</p>
          <h1 className="font-serif text-5xl leading-[1.05] text-foreground md:text-6xl">
            A premium grooming &<br />
            <span className="text-gold">spa experience</span>,<br />
            curated for you.
          </h1>
          <p className="mt-6 max-w-md text-base text-muted-foreground">
            Hair, nails, skin and body — booked online, served by hand-picked specialists.
            Walk in, or reserve your moment in seconds.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/portal/services" className="rounded-md bg-gold px-6 py-3 text-sm font-semibold text-charcoal hover:opacity-90">
              Browse services
            </Link>
            <Link to="/portal/register" className="rounded-md border border-gold/40 px-6 py-3 text-sm text-gold hover:bg-gold/10">
              Create account
            </Link>
          </div>
        </div>
        <div className="relative hidden md:block">
          <div className="absolute inset-0 -m-6 rounded-[2rem] gradient-gold opacity-20 blur-3xl" />
          <div className="relative rounded-[2rem] border border-gold/20 bg-card/40 p-10 shadow-luxury backdrop-blur">
            <div className="space-y-6">
              {["Hair", "Nails", "Skin", "Body"].map((cat) => (
                <div key={cat} className="flex items-center justify-between border-b border-border/60 pb-4 last:border-0">
                  <span className="font-serif text-2xl text-foreground">{cat}</span>
                  <span className="text-xs uppercase tracking-widest text-gold">Available</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
