import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, XCircle, ExternalLink, Sparkles } from "lucide-react";
import { LessonContent } from "@/components/LessonContent";

export const Route = createFileRoute("/_authenticated/course/$slug")({
  ssr: false,
  component: CoursePage,
});

interface Course {
  id: string; slug: string; pass_threshold: number; questions_per_exam: number;
  title_en: string; title_pl: string; description_en: string|null; description_pl: string|null;
  external_url: string | null;
}
interface Lesson { id: string; sort_order: number; title_en: string; title_pl: string; body_en: string; body_pl: string }
interface Question { id: string; sort_order: number; question_en: string; question_pl: string; options_en: string[]; options_pl: string[]; correct_index: number }

function sampleIds(ids: string[], n: number): string[] {
  const a = ids.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, Math.min(n, a.length));
}

function CoursePage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const [phase, setPhase] = useState<"learn" | "exam" | "result">("learn");
  const [lessonIdx, setLessonIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [scoreResult, setScoreResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [activeIds, setActiveIds] = useState<string[] | null>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["course", slug, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle();
      if (!course) throw new Error("Course not found");
      const [{ data: lessons }, { data: questions }, { data: enr }] = await Promise.all([
        supabase.from("lessons").select("*").eq("course_id", course.id).order("sort_order"),
        supabase.from("questions").select("*").eq("course_id", course.id).order("sort_order"),
        supabase.from("enrollments").select("*").eq("course_id", course.id).eq("user_id", user!.id).maybeSingle(),
      ]);
      return {
        course: course as Course,
        lessons: (lessons ?? []) as Lesson[],
        questions: (questions ?? []) as Question[],
        enrollment: enr,
      };
    },
  });

  const examQuestions = useMemo(() => {
    if (!data) return [];
    const ids = activeIds ?? data.enrollment?.current_question_ids ?? [];
    if (ids.length === 0) return [];
    const map = new Map(data.questions.map((q) => [q.id, q]));
    return ids.map((id) => map.get(id)).filter(Boolean) as Question[];
  }, [data, activeIds]);

  if (isLoading || !data) return <div className="text-muted-foreground">Loading…</div>;
  const { course, lessons, questions, enrollment } = data;
  const title = lang === "pl" ? course.title_pl : course.title_en;

  const submitExam = async () => {
    const total = examQuestions.length;
    const correct = examQuestions.filter((q) => answers[q.id] === q.correct_index).length;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const passed = pct >= course.pass_threshold;
    const best = Math.max(pct, enrollment?.best_score ?? 0);
    await supabase.from("enrollments").update({
      status: passed ? "passed" : "failed",
      best_score: best,
      attempts: (enrollment?.attempts ?? 0) + 1,
      last_attempt_at: new Date().toISOString(),
      current_question_ids: null,
    }).eq("id", enrollment!.id);
    setScoreResult({ score: pct, passed });
    setPhase("result");
    qc.invalidateQueries({ queryKey: ["enrollments"] });
    qc.invalidateQueries({ queryKey: ["course", slug] });
  };

  const beginExam = async () => {
    const n = course.questions_per_exam || 5;
    const picked = sampleIds(questions.map((q) => q.id), n);
    setActiveIds(picked);
    await supabase.from("enrollments").update({
      status: enrollment?.status === "passed" ? "in_progress" : (enrollment?.status === "not_started" ? "in_progress" : enrollment?.status ?? "in_progress"),
      current_question_ids: picked,
    }).eq("id", enrollment!.id);
    setAnswers({});
    setScoreResult(null);
    setPhase("exam");
    qc.invalidateQueries({ queryKey: ["enrollments"] });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("backToDashboard")}
      </Link>
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="space-y-2"
      >
        <div className="inline-flex items-center gap-2 text-xs font-medium text-primary bg-primary/10 rounded-full px-3 py-1">
          <Sparkles className="size-3.5" /> {t("course")}
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{lang === "pl" ? course.description_pl : course.description_en}</p>
      </motion.header>

      {course.external_url ? (
        <div className="rounded-2xl bg-card border border-border p-8 text-center space-y-4" style={{ boxShadow: "var(--shadow-soft)" }}>
          <div className="size-14 rounded-2xl bg-primary/10 text-primary grid place-items-center mx-auto">
            <ExternalLink className="size-6" />
          </div>
          <p className="text-muted-foreground text-sm break-all">{course.external_url}</p>
          <a
            href={course.external_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 h-11 rounded-xl text-primary-foreground font-medium"
            style={{ background: "var(--gradient-primary)" }}
          >
            <ExternalLink className="size-4" /> {t("openExternal")}
          </a>
        </div>
      ) : (<>


      {phase === "learn" && (
        <LearnView
          lessons={lessons}
          lang={lang}
          idx={lessonIdx}
          setIdx={setLessonIdx}
          onFinish={beginExam}
          t={t}
        />
      )}
      {phase === "exam" && (
        <ExamView
          questions={examQuestions}
          lang={lang}
          answers={answers}
          setAnswers={setAnswers}
          onSubmit={submitExam}
          threshold={course.pass_threshold}
          t={t}
        />
      )}
      {phase === "result" && scoreResult && (
        <ResultView
          result={scoreResult}
          threshold={course.pass_threshold}
          questions={examQuestions}
          answers={answers}
          lang={lang}
          onRetake={beginExam}
          onLearn={() => { setPhase("learn"); setLessonIdx(0); }}
          t={t}
        />
      )}
      </>)}
    </div>
  );
}

function LearnView({ lessons, lang, idx, setIdx, onFinish, t }: {
  lessons: Lesson[]; lang: "en"|"pl"; idx: number; setIdx: (n: number) => void; onFinish: () => void;
  t: (k: string, v?: Record<string, string|number>) => string;
}) {
  if (lessons.length === 0) return <div className="rounded-2xl bg-card border border-border p-6 text-muted-foreground">{t("noLessons")}</div>;
  const l = lessons[idx];
  const isLast = idx === lessons.length - 1;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2"><BookOpen className="size-4" /> {t("lesson")} {idx + 1} / {lessons.length}</span>
        <div className="h-1.5 w-32 bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            initial={false}
            animate={{ width: `${((idx + 1) / lessons.length) * 100}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            style={{ background: "var(--gradient-primary)" }}
          />
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.article
          key={l.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="rounded-2xl bg-card border border-border p-6 sm:p-8 space-y-4"
          style={{ boxShadow: "var(--shadow-soft)" }}
        >
          <h2 className="text-2xl font-semibold tracking-tight">{lang === "pl" ? l.title_pl : l.title_en}</h2>
          <LessonContent text={lang === "pl" ? l.body_pl : l.body_en} />
        </motion.article>
      </AnimatePresence>
      <div className="flex items-center justify-between">
        <button onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0} className="px-4 h-10 rounded-xl border border-border hover:bg-muted disabled:opacity-40 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" /> {t("previousLesson")}
        </button>
        {isLast ? (
          <button onClick={onFinish} className="px-5 h-10 rounded-xl text-primary-foreground font-medium" style={{ background: "var(--gradient-primary)" }}>
            {t("markComplete")}
          </button>
        ) : (
          <button onClick={() => setIdx(idx + 1)} className="px-4 h-10 rounded-xl bg-foreground text-background font-medium inline-flex items-center gap-2 text-sm">
            {t("nextLesson")} <ArrowRight className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function ExamView({ questions, lang, answers, setAnswers, onSubmit, threshold, t }: {
  questions: Question[]; lang: "en"|"pl"; answers: Record<string, number>;
  setAnswers: (a: Record<string, number>) => void; onSubmit: () => void; threshold: number;
  t: (k: string, v?: Record<string, string|number>) => string;
}) {
  if (questions.length === 0) return <div className="rounded-2xl bg-card border border-border p-6 text-muted-foreground">{t("noQuestions")}</div>;
  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-accent/50 border border-border p-4 text-sm text-accent-foreground">
        {t("examIntro", { pct: threshold })}
      </div>
      {questions.map((q, i) => {
        const opts = (lang === "pl" ? q.options_pl : q.options_en) as string[];
        return (
          <div key={q.id} className="rounded-2xl bg-card border border-border p-5" style={{ boxShadow: "var(--shadow-soft)" }}>
            <div className="text-xs text-muted-foreground">{t("question")} {i + 1} {t("of")} {questions.length}</div>
            <h3 className="font-medium mt-1">{lang === "pl" ? q.question_pl : q.question_en}</h3>
            <div className="mt-3 space-y-2">
              {opts.map((opt, idx) => {
                const selected = answers[q.id] === idx;
                return (
                  <label key={idx} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                    <input
                      type="radio" name={q.id} className="accent-primary"
                      checked={selected}
                      onChange={() => setAnswers({ ...answers, [q.id]: idx })}
                    />
                    <span className="text-sm">{opt}</span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
      <button
        onClick={onSubmit}
        disabled={!allAnswered}
        className="w-full h-12 rounded-xl text-primary-foreground font-medium disabled:opacity-50"
        style={{ background: "var(--gradient-primary)" }}
      >
        {t("submit")}
      </button>
    </div>
  );
}

function ResultView({ result, threshold, questions, answers, lang, onRetake, onLearn, t }: {
  result: { score: number; passed: boolean }; threshold: number;
  questions: Question[]; answers: Record<string, number>; lang: "en"|"pl";
  onRetake: () => void; onLearn: () => void;
  t: (k: string, v?: Record<string, string|number>) => string;
}) {
  const navigate = useNavigate();
  return (
    <div className="space-y-5">
      <div className={`rounded-2xl p-6 text-center ${result.passed ? "bg-success/10" : "bg-destructive/10"}`}>
        <div className="text-sm text-muted-foreground">{t("yourScore")}</div>
        <div className={`text-5xl font-semibold tracking-tight mt-1 ${result.passed ? "text-success" : "text-destructive"}`}>{result.score}%</div>
        <div className="mt-2 font-medium">{result.passed ? t("passedExam") : t("failedExam", { pct: threshold })}</div>
      </div>

      <div className="space-y-3">
        {questions.map((q, i) => {
          const opts = (lang === "pl" ? q.options_pl : q.options_en) as string[];
          const picked = answers[q.id];
          const correct = picked === q.correct_index;
          return (
            <div key={q.id} className="rounded-xl border border-border p-4 bg-card">
              <div className="flex items-start gap-2">
                {correct ? <CheckCircle2 className="size-5 text-success mt-0.5" /> : <XCircle className="size-5 text-destructive mt-0.5" />}
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground">{t("question")} {i + 1}</div>
                  <div className="font-medium">{lang === "pl" ? q.question_pl : q.question_en}</div>
                  <div className="text-sm mt-1 text-muted-foreground">{t("correctAnswer")}: <span className="text-foreground">{opts[q.correct_index]}</span></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3">
        <button onClick={onLearn} className="flex-1 h-11 rounded-xl border border-border hover:bg-muted font-medium">{t("review")}</button>
        <button onClick={onRetake} className="flex-1 h-11 rounded-xl bg-foreground text-background font-medium">{t("retake")}</button>
        <button onClick={() => navigate({ to: "/dashboard" })} className="flex-1 h-11 rounded-xl text-primary-foreground font-medium" style={{ background: "var(--gradient-primary)" }}>
          {t("backToDashboard")}
        </button>
      </div>
    </div>
  );
}
