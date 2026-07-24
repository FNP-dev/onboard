import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n, LANGS, type Lang } from "@/lib/i18n";
import { GraduationCap } from "lucide-react";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthPage,
});

function AuthPage() {
  const { t, lang, setLang } = useI18n();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("dev_fnp@proton.me");
  const [password, setPassword] = useState("P&zB4'5`JBS}zLC");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/dashboard", replace: true });
  }, [session, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/dashboard`, data: { full_name: fullName } },
        });
        if (error) throw error;
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("invalidCreds"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 text-primary-foreground relative overflow-hidden" style={{ background: "var(--gradient-primary)" }}>
        <div className="flex items-center gap-2 font-semibold">
          <span className="size-9 rounded-xl bg-white/15 grid place-items-center"><GraduationCap className="size-5" /></span>
          {t("appName")}
        </div>
        <div className="space-y-3 max-w-md">
          <h1 className="text-4xl font-semibold tracking-tight">{t("tagline")}</h1>
          <p className="text-white/80">Learn the tools, pass the tests, and hit the ground running on day one.</p>
        </div>
        <div className="text-sm text-white/60">© Onboard</div>
        <div className="absolute -bottom-32 -right-32 size-96 rounded-full bg-white/10 blur-3xl" />
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex justify-end">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="text-sm bg-secondary rounded-lg px-2.5 py-1.5 border border-border"
            >
              {LANGS.map((l) => <option key={l.code} value={l.code}>{l.flag} {l.label}</option>)}
            </select>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{mode === "signin" ? t("signIn") : t("signUp")}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t("appName")} · {t("tagline")}</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <Field label={t("fullName")} value={fullName} onChange={setFullName} type="text" required />
            )}
            <Field label={t("email")} value={email} onChange={setEmail} type="email" required />
            <Field label={t("password")} value={password} onChange={setPassword} type="password" required minLength={6} />
            {error && <div className="text-sm text-destructive">{error}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-medium text-primary-foreground disabled:opacity-60 transition shadow-sm"
              style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-soft)" }}
            >
              {loading ? "…" : mode === "signin" ? t("signIn") : t("signUp")}
            </button>
          </form>
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="text-sm text-muted-foreground hover:text-foreground w-full text-center"
          >
            {mode === "signin" ? `${t("signUp")} →` : `← ${t("signIn")}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", required, minLength,
}: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; minLength?: number }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        type={type}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full h-11 px-3.5 rounded-xl bg-card border border-input focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15 transition text-foreground"
      />
    </label>
  );
}
