import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BriefcaseBusiness, Code2, Home, LayoutDashboard, LogOut, MessageSquareText, ReceiptText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const publicNavItems = [
  { to: "/", label: "What we do", icon: Home },
  { to: "/pricing", label: "Pricing", icon: ShieldCheck },
];

export const SiteShell = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const workspaceItems = user
    ? [
        { to: "/dashboard", label: "Workspace", icon: LayoutDashboard },
        { to: "/messages", label: "Messages", icon: MessageSquareText },
        ...(user.role === "contractor" ? [{ to: "/developer/api", label: "APIs", icon: Code2 }] : []),
        ...(user.role === "admin" ? [{ to: "/admin", label: "Admin", icon: ShieldCheck }] : []),
        {
          to: user.role === "contractor" ? "/contractor/profile" : user.role === "admin" ? "/admin" : "/homeowner/profile",
          label: "Profile",
          icon: user.role === "contractor" ? BriefcaseBusiness : Home,
        },
      ]
    : [];

  const mobileNavItems = user
    ? [
        { to: "/dashboard", label: "Home", icon: LayoutDashboard },
        { to: "/messages", label: "Messages", icon: MessageSquareText },
        {
          to: user.role === "contractor" ? "/developer/api" : user.role === "admin" ? "/admin" : "/measure",
          label: user.role === "contractor" ? "APIs" : user.role === "admin" ? "Admin" : "Quote",
          icon: user.role === "contractor" ? Code2 : user.role === "admin" ? ShieldCheck : Home,
        },
        {
          to: user.role === "contractor" ? "/pricing?role=contractor" : user.role === "admin" ? "/pricing" : "/homeowner/profile",
          label: user.role === "admin" ? "Pricing" : "Profile",
          icon: user.role === "contractor" ? ReceiptText : Home,
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="content-shell flex flex-wrap items-center justify-between gap-4 py-4">
          <Link to="/" className="flex items-center gap-3" data-testid="site-logo-link">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-sm font-black text-white shadow-lg shadow-slate-900/20">
              RP
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none text-slate-900">RoofPro</p>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Marketplace</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 lg:flex" data-testid="main-navigation">
            {[...publicNavItems, ...workspaceItems].map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                data-testid={`nav-link-${label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  [
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-300",
                    isActive
                      ? "bg-slate-900 text-white shadow-lg shadow-slate-900/10"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center rounded-full border border-slate-200 bg-slate-50 p-1 md:flex" data-testid="header-role-switcher">
              <Link to="/auth?role=homeowner" className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900" data-testid="header-role-homeowner-link">
                Homeowners
              </Link>
              <Link to="/auth?role=contractor" className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900" data-testid="header-role-contractor-link">
                Contractors
              </Link>
            </div>

            {user ? (
              <>
                <div className="hidden rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 md:block" data-testid="header-user-pill">
                  {user.name} · {user.role}
                </div>
                <Button asChild className="rounded-full bg-slate-900 px-5 hover:bg-slate-800" data-testid="header-workspace-button">
                  <Link to={user.role === "contractor" ? "/contractor/profile" : user.role === "admin" ? "/admin" : "/homeowner/profile"}>My workspace</Link>
                </Button>
                <Button variant="outline" className="rounded-full" onClick={signOut} data-testid="header-logout-button">
                  <LogOut className="mr-2 h-4 w-4" /> Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="outline" className="rounded-full" data-testid="header-login-button">
                  <Link to="/auth">Login</Link>
                </Button>
                <Button asChild className="rounded-full bg-orange-600 px-5 hover:bg-orange-700" data-testid="header-get-started-button">
                  <Link to="/auth?role=homeowner">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className={user ? "pb-24 lg:pb-0" : ""}>
        <Outlet />
      </main>

      <footer className={`border-t border-slate-200 bg-white ${user ? "pb-24 lg:pb-0" : ""}`}>
        <div className="content-shell flex flex-col gap-5 py-10 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
          <div className="max-w-lg" data-testid="footer-brand-summary">
            <p className="font-semibold text-slate-900">RoofPro Marketplace</p>
            <p>Transparent roof measurement, trusted homeowner-to-contractor connections, and a cleaner lead marketplace built for conversion and retention.</p>
          </div>
          <div className="flex flex-wrap gap-4" data-testid="footer-links-group">
            {[...publicNavItems, ...workspaceItems].map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="hover:text-slate-900"
                data-testid={`footer-link-${label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {label}
              </Link>
            ))}
            {!user ? <Link to="/auth" className="hover:text-slate-900" data-testid="footer-link-auth">Login</Link> : null}
          </div>
        </div>
      </footer>

      {user ? (
        <nav className="fixed inset-x-3 bottom-3 z-50 rounded-[1.75rem] border border-slate-200 bg-white/95 p-2 shadow-[0_20px_60px_-24px_rgba(15,23,42,0.5)] backdrop-blur-xl lg:hidden" data-testid="mobile-bottom-navigation">
          <div className="grid grid-cols-4 gap-2">
            {mobileNavItems.map(({ to, label, icon: Icon }) => {
              const isActive = location.pathname === to || (to.includes("?") && location.pathname === to.split("?")[0]);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-[11px] font-medium transition-colors ${isActive ? "bg-slate-900 text-white" : "text-slate-500"}`}
                  data-testid={`mobile-nav-link-${label.toLowerCase()}`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </div>
  );
};