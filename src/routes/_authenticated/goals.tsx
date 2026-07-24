import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Target, Plus, CheckCircle2, Circle, Trash2, Flag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/goals")({
  ssr: false,
  component: GoalsPage,
});

interface Goal { id: string; period: number; title: string; description: string | null; completed: boolean; }

function GoalsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState<{ period: number; title: string; description: string } | null>(null);

  const { data: goals } = useQuery({
    queryKey: ["goals", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("goals").select("id,period,title,description,completed").order("period").order("created_at");
      if (error) throw error;
      return (data ?? []) as Goal[];
    },
  });

  const create = useMutation({
    mutationFn: async (v: { period: number; title: string; description: string }) => {
      const { error } = await supabase.from("goals").insert({ user_id: user!.id, period: v.period, title: v.title, description: v.description || null });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["goals"] }); setForm(null); },
  });
  const toggle = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      const { error } = await supabase.from("goals").update({ completed }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("goals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });

  const periods = [30, 60, 90] as const;

  return (
    <div className="space-y-8">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-3">
          <Target className="size-7 text-primary" /> {t("goalsTitle")}
        </h1>
        <p className="text-muted-foreground">{t("goalsIntro")}</p>
      </motion.header>

      <div className="grid gap-5 lg:grid-cols-3">
        {periods.map((p, idx) => {
          const items = (goals ?? []).filter((g) => g.period === p);
          const doneN = items.filter((g) => g.completed).length;
          const pct = items.length ? Math.round((doneN / items.length) * 100) : 0;
          return (
            <motion.section
              key={p}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="rounded-2xl border border-border bg-card p-5 space-y-4"
              style={{ boxShadow: "var(--shadow-soft)" }}
            >
              <header className="flex items-center gap-3">
                <div className="size-11 rounded-2xl grid place-items-center text-primary-foreground font-bold text-sm" style={{ background: "var(--gradient-primary)" }}>
                  {p}
                </div>
                <div>
                  <div className="font-semibold tracking-tight">{p} {t("days")}</div>
                  <div className="text-xs text-muted-foreground tabular-nums">{doneN}/{items.length} · {pct}%</div>
                </div>
                <button onClick={() => setForm({ period: p, title: "", description: "" })} className="ml-auto size-9 rounded-lg border border-border hover:bg-muted grid place-items-center" aria-label={t("addGoal")}>
                  <Plus className="size-4" />
                </button>
              </header>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} className="h-full" style={{ background: "var(--gradient-primary)" }} />
              </div>
              <ul className="space-y-2">
                <AnimatePresence>
                  {items.length === 0 && (
                    <li className="text-xs text-muted-foreground italic py-4 text-center">{t("noGoals")}</li>
                  )}
                  {items.map((g) => (
                    <motion.li key={g.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 12 }} className={`group rounded-xl border p-3 flex items-start gap-3 ${g.completed ? "bg-success/5 border-success/25" : "bg-background border-border"}`}>
                      <button onClick={() => toggle.mutate({ id: g.id, completed: !g.completed })} className="mt-0.5">
                        {g.completed ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5 text-muted-foreground" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${g.completed ? "line-through text-muted-foreground" : ""}`}>{g.title}</div>
                        {g.description && <div className="text-xs text-muted-foreground mt-0.5">{g.description}</div>}
                      </div>
                      <button onClick={() => remove.mutate(g.id)} className="opacity-0 group-hover:opacity-100 transition text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-4" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.section>
          );
        })}
      </div>

      {form && (
        <div className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-center p-4" onClick={() => setForm(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); if (form.title.trim()) create.mutate(form); }}
            className="bg-card rounded-2xl border border-border p-6 w-full max-w-md space-y-4"
            style={{ boxShadow: "var(--shadow-elevated)" }}
          >
            <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2"><Flag className="size-5 text-primary" /> {t("addGoal")} · {form.period} {t("days")}</h2>
            <label className="block">
              <div className="text-sm font-medium mb-1.5">{t("goalTitle")}</div>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="w-full h-10 px-3 rounded-lg border border-input bg-card focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15" />
            </label>
            <label className="block">
              <div className="text-sm font-medium mb-1.5">{t("goalDesc")}</div>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full min-h-[80px] p-3 rounded-lg border border-input bg-card text-sm focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15" />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="h-10 px-4 rounded-xl border border-border">Cancel</button>
              <button type="submit" className="h-10 px-5 rounded-xl text-primary-foreground font-medium" style={{ background: "var(--gradient-primary)" }}>{t("save")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
