import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";

export const Route = createFileRoute("/_authenticated/progress")({
  ssr: false,
  component: ProgressPage,
});

function ProgressPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();

  const { data } = useQuery({
    queryKey: ["progress", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("status,best_score,course:courses(title_en,title_pl,sort_order)")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data ?? [];
    },
  });

  const enrolls = (data ?? []) as Array<{ status: string; best_score: number | null; course: { title_en: string; title_pl: string; sort_order: number } }>;

  const scoreData = enrolls
    .slice()
    .sort((a, b) => a.course.sort_order - b.course.sort_order)
    .map((e) => ({
      name: (lang === "pl" ? e.course.title_pl : e.course.title_en).split(" ").slice(0, 2).join(" "),
      score: e.best_score ?? 0,
    }));

  const statusCounts: Record<string, number> = { passed: 0, in_progress: 0, not_started: 0, failed: 0 };
  for (const e of enrolls) statusCounts[e.status] = (statusCounts[e.status] ?? 0) + 1;
  const statusLabels: Record<string, string> = {
    passed: t("passed"), in_progress: t("inProgress"), not_started: t("notStarted"), failed: t("failed"),
  };
  const statusColors: Record<string, string> = {
    passed: "var(--success)", in_progress: "var(--warning)", not_started: "var(--muted-foreground)", failed: "var(--destructive)",
  };
  const pieData = Object.entries(statusCounts)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: statusLabels[k], value: v, color: statusColors[k] }));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t("progress")}</h1>
        <p className="text-muted-foreground mt-1">{t("progressOverTime")}</p>
      </header>

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-soft)" }}>
          <h2 className="font-semibold mb-4">{t("scoreByCourse")}</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={scoreData}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)" }} />
                <Bar dataKey="score" fill="var(--primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-soft)" }}>
          <h2 className="font-semibold mb-4">{t("statusBreakdown")}</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={50} outerRadius={90} paddingAngle={3}>
                  {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Legend />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
