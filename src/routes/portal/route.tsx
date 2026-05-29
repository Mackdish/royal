import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/portal")({
  component: PortalLayout,
});

function PortalLayout() {
  const { user } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen gradient-charcoal">
      <header className="border-b border-border/60 bg-background/40 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/portal" className="font-serif text-xl text-gold">J&B Royal</Link>
          <nav className="hidden gap-1 text-sm md:flex">
            <PortalLink to="/portal" current={path}>Home</PortalLink>
            <PortalLink to="/portal/services" current={path}>Services</PortalLink>
            {user && <PortalLink to="/portal/book" current={path}>Book</PortalLink>}
            {user && <PortalLink to="/portal/account" current={path}>My account</PortalLink>}
          </nav>
          <div className="flex items-center gap-2 text-sm">
            {user ? (
              <button
                onClick={() => supabase.auth.signOut()}
                className="rounded-md border border-border px-3 py-1.5 text-foreground/80 hover:border-gold hover:text-gold"
              >Sign out</button>
            ) : (
              <>
                <Link to="/login" className="rounded-md px-3 py-1.5 text-foreground/80 hover:text-gold">Sign in</Link>
                <Link to="/portal/register" className="rounded-md bg-gold px-3 py-1.5 font-semibold text-charcoal hover:opacity-90">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}

function PortalLink({ to, current, children }: { to: string; current: string; children: React.ReactNode }) {
  const active = current === to;
  return (
    <Link to={to} className={`rounded-md px-3 py-1.5 ${active ? "text-gold" : "text-foreground/80 hover:text-gold"}`}>
      {children}
    </Link>
  );
}
