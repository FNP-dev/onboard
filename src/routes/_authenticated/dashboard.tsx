import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { CheckCircle2, Clock, AlertTriangle, Circle, ArrowRight, ExternalLink } from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  ssr: false,
  component: DashboardPage,
});

interface EnrichedEnrollment {
  id: string;
  course_id: string;
  deadline: string;
  status: string;
  best_score: number | null;
  attempts: number;
  course: {
    slug: string;
    icon: string | null;
    title_en: string;
    title_pl: string;
    description_en: string | null;
    description_pl: string | null;
    pass_threshold: number;
    sort_order: number;
    external_url: string | null;
  };
}

function DashboardPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();

  const { data, isLoading } = useQuery({
    queryKey: ["enrollments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollments")
        .select("id, course_id, deadline, status, best_score, attempts, course:courses(slug,icon,title_en,title_pl,description_en,description_pl,pass_threshold,sort_order,external_url)")
        .eq("user_id", user!.id);
      if (error) throw error;
      return (data ?? []).sort(
        (a: EnrichedEnrollment, b: EnrichedEnrollment) => a.course.sort_order - b.course.sort_order,
      ) as EnrichedEnrollment[];
    },
  });

  const enrollments = data ?? [];
  const total = enrollments.length;
  const passed = enrollments.filter((e) => e.status === "passed").length;
  const completion = total ? Math.round((passed / total) * 100) : 0;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t("welcome")}</h1>
        <p className="text-muted-foreground mt-1">{user?.email}</p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={t("completion")} value={`${completion}%`} sub={
          <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${completion}%`, background: "var(--gradient-primary)" }} />
          </div>
        } />
        <StatCard label={t("coursesPassed")} value={`${passed}`} sub={<span className="text-success text-sm">{total ? `${passed}/${total}` : "—"}</span>} />
        <StatCard label={t("coursesLeft")} value={`${total - passed}`} sub={<span className="text-muted-foreground text-sm">{t("courses")}</span>} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">{t("courses")}</h2>
        {isLoading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[0,1,2,3].map((i)=> <div key={i} className="h-40 rounded-2xl bg-card border border-border animate-pulse" />)}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {enrollments.map((e) => <CourseCard key={e.id} enrollment={e} lang={lang} t={t} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-soft)" }}>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-3xl font-semibold tracking-tight mt-1">{value}</div>
      {sub}
    </div>
  );
}

function CourseCard({ enrollment, lang, t }: { enrollment: EnrichedEnrollment; lang: "en" | "pl"; t: (k: string, v?: Record<string, string|number>) => string }) {
  const c = enrollment.course;
  const title = lang === "pl" ? c.title_pl : c.title_en;
  const desc = lang === "pl" ? c.description_pl : c.description_en;
  const days = differenceInCalendarDays(parseISO(enrollment.deadline), new Date());
  const isPassed = enrollment.status === "passed";
  const isOverdue = !isPassed && days < 0;

  const statusBadge = isPassed
    ? { icon: CheckCircle2, label: t("passed"), cls: "bg-success/12 text-success" }
    : isOverdue
    ? { icon: AlertTriangle, label: t("overdue"), cls: "bg-destructive/12 text-destructive" }
    : enrollment.status === "in_progress"
    ? { icon: Clock, label: t("inProgress"), cls: "bg-warning/15 text-warning-foreground" }
    : { icon: Circle, label: t("notStarted"), cls: "bg-muted text-muted-foreground" };

  const deadlineText = isPassed
    ? ""
    : days === 0
    ? t("today")
    : days > 0
    ? t("daysLeft", { n: days })
    : t("pastDue", { n: -days });

  const isExternal = !!c.external_url;
  const cardInner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${statusBadge.cls}`}>
              <statusBadge.icon className="size-3" /> {statusBadge.label}
            </div>
            {isExternal && (
              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide font-medium px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                <ExternalLink className="size-3" /> {t("externalCourse")}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold tracking-tight mt-2 truncate">{title}</h3>
          {desc && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{desc}</p>}
        </div>
        {isExternal ? (
          <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition mt-1 shrink-0" />
        ) : (
          <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary transition mt-1 shrink-0" />
        )}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground gap-3 flex-wrap">
        <span>{t("deadline")}: <span className="font-medium text-foreground">{enrollment.deadline}</span> {deadlineText && <span className={isOverdue ? "text-destructive" : ""}>· {deadlineText}</span>}</span>
        {!isExternal && (
          <span>{t("bestScore")}: <span className="font-medium text-foreground">{enrollment.best_score ?? "—"}{enrollment.best_score != null ? "%" : ""}</span></span>
        )}
      </div>
    </>
  );

  const cls = "group rounded-2xl bg-card border border-border p-5 hover:border-primary/40 hover:-translate-y-0.5 transition block";

  if (isExternal) {
    return (
      <a href={c.external_url!} target="_blank" rel="noreferrer" className={cls} style={{ boxShadow: "var(--shadow-soft)" }}>
        {cardInner}
      </a>
    );
  }
  return (
    <Link to="/course/$slug" params={{ slug: c.slug }} className={cls} style={{ boxShadow: "var(--shadow-soft)" }}>
      {cardInner}
    </Link>
  );
}
