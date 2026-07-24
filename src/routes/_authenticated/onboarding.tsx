import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, Circle, ListChecks, CalendarClock, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/onboarding")({
  ssr: false,
  component: OnboardingPage,
});

interface Tpl { id: string; day_bucket: number; title_en: string; title_pl: string; description_en: string | null; description_pl: string | null; sort_order: number; }

function OnboardingPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: templates } = useQuery({
    queryKey: ["onboarding-templates"],
    queryFn: async () => {
      const { data, error } = await supabase.from("onboarding_templates").select("*").order("day_bucket").order("sort_order");
      if (error) throw error;
      return (data ?? []) as Tpl[];
    },
  });

  const { data: completions } = useQuery({
    queryKey: ["onboarding-completions", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("onboarding_completions").select("template_id");
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.template_id));
    },
  });

  const { data: enrollments } = useQuery({
    queryKey: ["enrollments-mini", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments").select("deadline,status,course_id,courses(title_en,title_pl)").order("deadline");
      if (error) throw error;
      return data ?? [];
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      if (done) {
        const { error } = await supabase.from("onboarding_completions").insert({ user_id: user!.id, template_id: id });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("onboarding_completions").delete().eq("template_id", id);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding-completions"] }),
  });

  const total = templates?.length ?? 0;
  const done = templates?.filter((tp) => completions?.has(tp.id)).length ?? 0;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const buckets = [1, 7, 30] as const;
  const bucketLabels: Record<number, string> = { 1: t("day1"), 7: t("week1"), 30: t("month1") };

  const upcoming = (enrollments ?? [])
    .filter((e) => e.status !== "passed")
    .slice(0, 4);

  return (
    <div className="space-y-8">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <div className="flex items-center gap-2 text-primary text-sm font-medium"><Sparkles className="size-4" /> {t("onboardingPlan")}</div>
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-3">
          <ListChecks className="size-7 text-primary" /> {t("onboardingPlan")}
        </h1>
        <p className="text-muted-foreground">{t("onboardingIntro")}</p>
      </motion.header>

      <section className="rounded-2xl p-6 border border-border bg-card" style={{ boxShadow: "var(--shadow-soft)" }}>
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-medium text-muted-foreground">{t("overallProgress")}</div>
          <div className="text-sm font-semibold tabular-nums">{t("completionPct", { n: pct })}</div>
        </div>
        <div className="h-3 rounded-full bg-muted overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: "easeOut" }} className="h-full rounded-full" style={{ background: "var(--gradient-primary)" }} />
        </div>
        <div className="text-xs text-muted-foreground mt-2">{t("tasksDone", { done, total })}</div>
      </section>

      {upcoming.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5" style={{ boxShadow: "var(--shadow-soft)" }}>
          <div className="flex items-center gap-2 mb-3 text-sm font-semibold"><CalendarClock className="size-4 text-primary" /> {t("upcomingReminders")}</div>
          <ul className="divide-y divide-border">
            {upcoming.map((e, i) => {
              const c = (e as unknown as { courses: { title_en: string; title_pl: string } | null }).courses;
              const daysLeft = Math.ceil((new Date(e.deadline).getTime() - Date.now()) / 86400000);
              return (
                <li key={i} className="py-2 flex items-center gap-3 text-sm">
                  <span className="flex-1 truncate">{c ? (lang === "pl" ? c.title_pl : c.title_en) : "—"}</span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${daysLeft < 0 ? "bg-destructive/10 text-destructive" : daysLeft <= 3 ? "bg-warning/10 text-warning" : "bg-muted text-muted-foreground"}`}>
                    {daysLeft < 0 ? t("pastDue", { n: Math.abs(daysLeft) }) : daysLeft === 0 ? t("today") : t("daysLeft", { n: daysLeft })}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {buckets.map((b) => {
          const items = (templates ?? []).filter((tp) => tp.day_bucket === b);
          const doneN = items.filter((tp) => completions?.has(tp.id)).length;
          return (
            <motion.section
              key={b}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: b === 1 ? 0.05 : b === 7 ? 0.12 : 0.2 }}
              className="rounded-2xl border border-border bg-card p-5 space-y-4"
              style={{ boxShadow: "var(--shadow-soft)" }}
            >
              <header className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{b} {t("days")}</div>
                  <div className="font-semibold">{bucketLabels[b]}</div>
                </div>
                <div className="text-xs font-medium text-muted-foreground tabular-nums">{doneN}/{items.length}</div>
              </header>
              <ul className="space-y-2">
                <AnimatePresence>
                  {items.map((tp) => {
                    const isDone = completions?.has(tp.id) ?? false;
                    return (
                      <motion.li
                        key={tp.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={`group rounded-xl border p-3 flex items-start gap-3 transition ${isDone ? "bg-success/5 border-success/25" : "bg-background border-border hover:border-primary/40"}`}
                      >
                        <button
                          onClick={() => toggle.mutate({ id: tp.id, done: !isDone })}
                          className="mt-0.5 shrink-0"
                          aria-label={isDone ? t("undo") : t("markDone")}
                        >
                          {isDone ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5 text-muted-foreground group-hover:text-primary" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-medium ${isDone ? "line-through text-muted-foreground" : ""}`}>
                            {lang === "pl" ? tp.title_pl : tp.title_en}
                          </div>
                          {(lang === "pl" ? tp.description_pl : tp.description_en) && (
                            <div className="text-xs text-muted-foreground mt-0.5">{lang === "pl" ? tp.description_pl : tp.description_en}</div>
                          )}
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
