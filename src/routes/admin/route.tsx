import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  LayoutDashboard, Users, CalendarDays, Scissors, UserCog, Receipt, Wallet,
  Plane, TrendingUp, Boxes, BarChart3, LogOut,
} from "lucide-react";
import { useAuth, primaryRole } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/clients", label: "Clients", icon: Users },
  { to: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { to: "/admin/services", label: "Services", icon: Scissors },
  { to: "/admin/staff", label: "Staff", icon: UserCog },
  { to: "/admin/billing", label: "Billing", icon: Receipt },
  { to: "/admin/commissions", label: "Commissions", icon: Wallet },
  { to: "/admin/leave", label: "Leave", icon: Plane },
  { to: "/admin/earnings", label: "Earnings", icon: TrendingUp },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
];

function AdminLayout() {
  const { user, roles, loading } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    const role = primaryRole(roles);
    if (role !== "admin" && role !== "staff") {
      navigate({ to: "/portal/account" });
    }
  }, [user, roles, loading, navigate]);

  if (loading || !user) {
    return <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <div className="border-b border-sidebar-border p-6">
          <div className="font-serif text-xl text-gold">J&B Royal</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Admin console</div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = n.exact ? path === n.to : path.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                  active ? "bg-sidebar-accent text-gold" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-gold"
                }`}>
                <Icon className="h-4 w-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="px-3 pb-2 text-xs text-muted-foreground truncate">{user.email}</div>
          <button onClick={() => supabase.auth.signOut().then(() => navigate({ to: "/login" }))}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-gold">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-6 md:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
