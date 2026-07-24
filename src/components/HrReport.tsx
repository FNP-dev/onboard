import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import {
  BarChart3,
  AlertTriangle,
  Users,
  TrendingDown,
  Sparkles,
  MessageSquare,
  ChevronDown,
  Download,
  Filter,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { SURVEYS, type SurveyDef, type SurveyQuestion } from "@/lib/surveys";

interface Row {
  user_id: string;
  survey_key: string;
  answers: Record<string, unknown>;
  updated_at: string;
}

const PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#f43f5e"];

export function HrReport() {
  const { lang } = useI18n();
  const [activeKey, setActiveKey] = useState<string>(SURVEYS[0]!.key);
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["hr-report"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("structured_surveys")
        .select("user_id,survey_key,answers,updated_at");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const activeSurvey = SURVEYS.find((s) => s.key === activeKey)!;
  const surveyRows = useMemo(() => (data ?? []).filter((r) => r.survey_key === activeKey), [data, activeKey]);

  const summary = useMemo(() => {
    if (!data) return { totalRows: 0, respondents: 0, alerts: 0 };
    const rows = data.filter((r) => r.survey_key === activeKey);
    let alerts = 0;
    for (const r of rows) {
      for (const q of activeSurvey.questions) {
        const v = r.answers[q.id];
        if (!q.alertIf) continue;
        if (Array.isArray(v)) {
          if (v.some((x) => q.alertIf!(x))) alerts++;
        } else if (v !== undefined && q.alertIf(v)) alerts++;
      }
    }
    return { totalRows: rows.length, respondents: new Set(rows.map((r) => r.user_id)).size, alerts };
  }, [data, activeKey, activeSurvey]);

  const grouped = useMemo(() => {
    const out: { section: string | null; items: SurveyQuestion[] }[] = [];
    let cur: string | null = null;
    for (const q of activeSurvey.questions) {
      const sec = q.section?.[lang] ?? null;
      if (sec !== cur || out.length === 0) {
        out.push({ section: sec, items: [q] });
        cur = sec;
      } else out[out.length - 1].items.push(q);
    }
    return out;
  }, [activeSurvey, lang]);

  const exportCsv = () => {
    const header = ["survey", "user_id", "updated_at", ...activeSurvey.questions.map((q) => q.id)];
    const lines = [header.join(",")];
    for (const r of surveyRows) {
      const cells = [
        activeSurvey.key,
        r.user_id,
        r.updated_at,
        ...activeSurvey.questions.map((q) => {
          const v = r.answers[q.id];
          const s = v === undefined || v === null ? "" : Array.isArray(v) ? v.join("|") : String(v);
          return `"${s.replace(/"/g, '""')}"`;
        }),
      ];
      lines.push(cells.join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hr-report-${activeSurvey.key}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className="rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-card to-accent/10 p-5 space-y-5 relative"
      style={{ boxShadow: "var(--shadow-elevated)" }}
    >
      <div className="absolute top-3 right-3 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
        {lang === "pl" ? "Tylko admin / HR" : "Admin / HR only"}
      </div>

      <header className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-primary/15 text-primary grid place-items-center">
          <BarChart3 className="size-5" />
        </div>
        <div>
          <h2 className="font-semibold tracking-tight flex items-center gap-2">
            {lang === "pl" ? "Raport HR" : "HR report"}
            <Sparkles className="size-4 text-primary" />
          </h2>
          <p className="text-xs text-muted-foreground">
            {lang === "pl"
              ? "Podsumowania, rozkłady odpowiedzi, otwarte komentarze i alerty."
              : "Summaries, distributions, open comments and alerts."}
          </p>
        </div>
      </header>

      {isLoading && <p className="text-sm text-muted-foreground">{lang === "pl" ? "Ładowanie…" : "Loading…"}</p>}

      {!isLoading && (
        <>
          {/* Survey tabs */}
          <div className="flex flex-wrap gap-2">
            {SURVEYS.map((s) => {
              const count = (data ?? []).filter((r) => r.survey_key === s.key).length;
              const active = s.key === activeKey;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveKey(s.key)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border hover:border-primary/40"
                  }`}
                >
                  {s.title[lang]} <span className="opacity-70">· {count}</span>
                </button>
              );
            })}
          </div>

          {/* KPIs */}
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={Users} label={lang === "pl" ? "Odpowiedzi" : "Responses"} value={summary.totalRows} />
            <Stat icon={MessageSquare} label={lang === "pl" ? "Respondentów" : "Respondents"} value={summary.respondents} />
            <Stat
              icon={AlertTriangle}
              label={lang === "pl" ? "Alerty" : "Alerts"}
              value={summary.alerts}
              tone={summary.alerts > 0 ? "warn" : "ok"}
            />
          </div>

          {/* Toolbar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyAlerts}
                onChange={(e) => setOnlyAlerts(e.target.checked)}
                className="size-4 rounded accent-destructive"
              />
              <Filter className="size-3.5" /> {lang === "pl" ? "Tylko pytania z alertami" : "Only alerted questions"}
            </label>
            <button
              type="button"
              onClick={exportCsv}
              disabled={surveyRows.length === 0}
              className="inline-flex items-center gap-1.5 text-xs h-8 px-3 rounded-lg border border-border hover:border-primary/40 disabled:opacity-40"
            >
              <Download className="size-3.5" /> {lang === "pl" ? "Eksport CSV" : "Export CSV"}
            </button>
          </div>

          {surveyRows.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground text-center">
              {lang === "pl" ? "Brak odpowiedzi dla tej ankiety." : "No responses for this survey yet."}
            </div>
          )}

          {surveyRows.length > 0 && (
            <div className="space-y-6">
              {grouped.map((g, gi) => {
                const items = g.items.filter((q) => {
                  if (!onlyAlerts) return true;
                  return surveyRows.some((r) => {
                    const v = r.answers[q.id];
                    if (!q.alertIf) return false;
                    if (Array.isArray(v)) return v.some((x) => q.alertIf!(x));
                    return v !== undefined && q.alertIf(v);
                  });
                });
                if (items.length === 0) return null;
                return (
                  <div key={gi} className="space-y-3">
                    {g.section && (
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-primary/80">{g.section}</h3>
                    )}
                    <div className="grid gap-3 md:grid-cols-2">
                      {items.map((q) => (
                        <QuestionCard key={q.id} q={q} rows={surveyRows} lang={lang} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone?: "warn" | "ok";
}) {
  const color = tone === "warn" && value > 0 ? "text-destructive" : tone === "ok" ? "text-success" : "text-foreground";
  return (
    <div className="rounded-lg border border-border bg-card p-3 flex items-center gap-3">
      <Icon className={`size-5 ${color}`} />
      <div>
        <div className={`text-2xl font-semibold tabular-nums ${color}`}>{value}</div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function QuestionCard({ q, rows, lang }: { q: SurveyQuestion; rows: Row[]; lang: "pl" | "en" }) {
  const values = rows.map((r) => r.answers[q.id]).filter((v) => v !== undefined && v !== null && v !== "");
  const answered = values.length;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold leading-snug flex-1">{q.label[lang]}</div>
        <span className="text-[10px] tabular-nums text-muted-foreground shrink-0">
          n={answered}/{rows.length}
        </span>
      </div>

      {answered === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          {lang === "pl" ? "Brak odpowiedzi" : "No answers"}
        </p>
      ) : q.type === "scale" ? (
        <ScaleView q={q} values={values as number[]} lang={lang} />
      ) : q.type === "single" ? (
        <ChoiceView q={q} values={values as string[]} multi={false} lang={lang} />
      ) : q.type === "multi" ? (
        <ChoiceView q={q} values={(values as string[][]).flat()} multi={true} lang={lang} respondents={answered} />
      ) : (
        <TextView values={values as string[]} lang={lang} />
      )}
    </div>
  );
}

function ScaleView({ q, values, lang }: { q: SurveyQuestion; values: number[]; lang: "pl" | "en" }) {
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(values.reduce((a, b) => a + (b - avg) ** 2, 0) / values.length);
  const min = q.scaleMin ?? 1;
  const max = q.scaleMax ?? 5;
  const alert = q.alertIf && values.some((v) => q.alertIf!(v));
  const lowAvg = avg < 3;
  const buckets = Array.from({ length: max - min + 1 }, (_, i) => ({
    n: min + i,
    count: values.filter((v) => v === min + i).length,
    alert: !!(q.alertIf && q.alertIf(min + i)),
  }));
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className={`text-2xl font-semibold tabular-nums ${lowAvg ? "text-destructive" : ""}`}>
          {avg.toFixed(2)}
        </span>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          σ {std.toFixed(2)} · {lang === "pl" ? "zakres" : "range"} {min}–{max}
        </span>
      </div>
      <div className="flex items-end gap-1 h-16">
        {buckets.map((b) => (
          <div key={b.n} className="flex-1 flex flex-col items-center justify-end gap-1">
            <span className="text-[10px] tabular-nums text-muted-foreground">{b.count || ""}</span>
            <div
              className={`w-full rounded-t ${b.alert ? "bg-destructive/70" : "bg-primary/60"}`}
              style={{ height: `${(b.count / maxCount) * 100}%`, minHeight: b.count ? "3px" : "0" }}
            />
            <span className="text-[10px] tabular-nums text-muted-foreground">{b.n}</span>
          </div>
        ))}
      </div>
      {alert && (
        <div className="text-[11px] text-destructive font-medium inline-flex items-center gap-1">
          <AlertTriangle className="size-3" /> {lang === "pl" ? "Niska ocena — do przeglądu" : "Low score — review"}
        </div>
      )}
    </div>
  );
}

function ChoiceView({
  q,
  values,
  multi,
  lang,
  respondents,
}: {
  q: SurveyQuestion;
  values: string[];
  multi: boolean;
  lang: "pl" | "en";
  respondents?: number;
}) {
  const denom = multi ? respondents ?? values.length : values.length;
  const dist =
    q.options?.map((opt, i) => {
      const count = values.filter((v) => v === opt.value).length;
      return {
        value: opt.value,
        label: opt.label[lang],
        count,
        pct: denom ? Math.round((count / denom) * 100) : 0,
        alert: !!(q.alertIf && q.alertIf(opt.value)),
        color: PALETTE[i % PALETTE.length],
      };
    }) ?? [];
  return (
    <ul className="space-y-1.5">
      {dist.map((d) => (
        <li key={d.value} className="space-y-1">
          <div className="flex items-center justify-between text-[11px] gap-2">
            <span className={`flex items-center gap-1.5 truncate ${d.alert ? "text-destructive font-medium" : ""}`}>
              <span className="size-2 rounded-full shrink-0" style={{ background: d.alert ? "hsl(var(--destructive))" : d.color }} />
              {d.label}
              {d.alert && <AlertTriangle className="size-3 shrink-0" />}
            </span>
            <span className="tabular-nums text-muted-foreground shrink-0">
              {d.count} · {d.pct}%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${d.pct}%` }}
              transition={{ duration: 0.5 }}
              className="h-full rounded-full"
              style={{ background: d.alert ? "hsl(var(--destructive))" : d.color }}
            />
          </div>
        </li>
      ))}
      {multi && (
        <li className="text-[10px] text-muted-foreground pt-1">
          {lang === "pl" ? "Wielokrotny wybór — suma > 100%" : "Multi-select — sum > 100%"}
        </li>
      )}
    </ul>
  );
}

function TextView({ values, lang }: { values: string[]; lang: "pl" | "en" }) {
  const [open, setOpen] = useState(false);
  const preview = values.slice(0, 3);
  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {(open ? values : preview).map((v, i) => (
          <li key={i} className="text-xs rounded-md bg-muted/50 p-2 border-l-2 border-primary/40 whitespace-pre-wrap">
            {v}
          </li>
        ))}
      </ul>
      {values.length > 3 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-[11px] text-primary font-medium inline-flex items-center gap-1 hover:underline"
        >
          <ChevronDown className={`size-3 transition ${open ? "rotate-180" : ""}`} />
          {open
            ? lang === "pl" ? "Zwiń" : "Collapse"
            : lang === "pl" ? `Pokaż wszystkie (${values.length})` : `Show all (${values.length})`}
        </button>
      )}
    </div>
  );
}

// (AnimatePresence import retained for potential future transitions)
void AnimatePresence;
