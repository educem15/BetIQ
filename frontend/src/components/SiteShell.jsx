import { Link, NavLink, Outlet } from "react-router-dom";
import { Home, LayoutDashboard, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/", label: "Why it wins", icon: Home },
  { to: "/measure", label: "Measure roof", icon: Ruler },
  { to: "/dashboard", label: "Marketplace", icon: LayoutDashboard },
];

export const SiteShell = () => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="content-shell flex items-center justify-between gap-4 py-4">
          <Link to="/" className="flex items-center gap-3" data-testid="site-logo-link">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-sm font-black text-white">
              RP
            </div>
            <div>
              <p className="text-2xl font-black leading-none text-slate-900">RoofPro</p>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Marketplace</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex" data-testid="main-navigation">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                data-testid={`nav-link-${label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  [
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <Button asChild className="rounded-full bg-orange-500 px-5 hover:bg-orange-600" data-testid="header-get-started-button">
            <Link to="/measure">Start measuring</Link>
          </Button>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="content-shell flex flex-col gap-5 py-8 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
          <div data-testid="footer-brand-summary">
            <p className="font-semibold text-slate-900">RoofPro Marketplace</p>
            <p>Manual-correction roof measurement, better lead matching, and a 30%-lower pricing play.</p>
          </div>
          <div className="flex flex-wrap gap-4" data-testid="footer-links-group">
            {navItems.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="hover:text-slate-900"
                data-testid={`footer-link-${label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};