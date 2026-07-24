import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LANGS, useI18n, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, BarChart3, Shield, LogOut, GraduationCap, ListChecks, Building2, Target, MessageSquareHeart } from "lucide-react";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const navItems = [
    { to: "/dashboard", label: t("dashboard"), icon: LayoutDashboard },
    { to: "/onboarding", label: t("onboarding"), icon: ListChecks },
    { to: "/goals", label: t("goals"), icon: Target },
    { to: "/company", label: t("company"), icon: Building2 },
    { to: "/feedback", label: t("feedback"), icon: MessageSquareHeart },
    { to: "/progress", label: t("progress"), icon: BarChart3 },
    ...(isAdmin ? [{ to: "/admin", label: t("admin"), icon: Shield }] : []),
  ];

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/80 border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2 font-semibold">
            <span className="size-8 rounded-xl flex items-center justify-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
              <GraduationCap className="size-4" />
            </span>
            <span className="tracking-tight">{t("appName")}</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((n) => {
              const active = pathname.startsWith(n.to);
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                    active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  <n.icon className="size-4" />
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="text-sm bg-secondary text-secondary-foreground rounded-lg px-2.5 py-1.5 border border-border focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Language"
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>{l.flag} {l.label}</option>
              ))}
            </select>
            <div className="hidden sm:block text-sm text-muted-foreground max-w-[160px] truncate" title={user?.email ?? ""}>
              {user?.email}
            </div>
            <button onClick={signOut} className="size-9 grid place-items-center rounded-lg hover:bg-muted text-muted-foreground" aria-label={t("signOut")}>
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
        <nav className="md:hidden border-t border-border flex justify-around">
          {navItems.map((n) => {
            const active = pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={`flex-1 py-2 text-xs flex flex-col items-center gap-0.5 ${active ? "text-primary" : "text-muted-foreground"}`}>
                <n.icon className="size-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
