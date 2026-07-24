import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, ChevronUp, Check, Send, AlertTriangle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { SurveyDef, SurveyQuestion } from "@/lib/surveys";

type Answers = Record<string, unknown>;

export function StructuredSurvey({
  survey,
  initial,
  defaultOpen = false,
}: {
  survey: SurveyDef;
  initial: Answers | null;
  defaultOpen?: boolean;
}) {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(defaultOpen);
  const [answers, setAnswers] = useState<Answers>(initial ?? {});
  const [saved, setSaved] = useState(!!initial);
  const [errors, setErrors] = useState<Set<string>>(new Set());

  const visibleQuestions = useMemo(
    () => survey.questions.filter((q) => !q.showIf || q.showIf(answers)),
    [survey.questions, answers],
  );

  const missingIds = useMemo(
    () =>
      visibleQuestions
        .filter(
          (q) =>
            q.type !== "text" &&
            (answers[q.id] === undefined ||
              (Array.isArray(answers[q.id]) && (answers[q.id] as unknown[]).length === 0)),
        )
        .map((q) => q.id),
    [visibleQuestions, answers],
  );

  const save = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error(lang === "pl" ? "Brak zalogowanego użytkownika" : "Not signed in");
      if (missingIds.length > 0) {
        setErrors(new Set(missingIds));
        throw new Error(
          lang === "pl"
            ? `Uzupełnij wymagane pola (${missingIds.length})`
            : `Fill required fields (${missingIds.length})`,
        );
      }
      const { error } = await supabase
        .from("structured_surveys")
        .upsert(
          { user_id: user.id, survey_key: survey.key, answers: answers as never },
          { onConflict: "user_id,survey_key" },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      setSaved(true);
      setErrors(new Set());
      toast.success(lang === "pl" ? "Ankieta zapisana" : "Survey saved");
      qc.invalidateQueries({ queryKey: ["structured_surveys"] });
      setTimeout(() => setSaved(false), 2500);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Group by section
  const grouped = useMemo(() => {
    const out: { section: string | null; items: SurveyQuestion[] }[] = [];
    let cur: string | null = null;
    for (const q of visibleQuestions) {
      const sec = q.section?.[lang] ?? null;
      if (sec !== cur || out.length === 0) {
        out.push({ section: sec, items: [q] });
        cur = sec;
      } else out[out.length - 1].items.push(q);
    }
    return out;
  }, [visibleQuestions, lang]);

  return (
    <section
      className="rounded-2xl border border-border bg-card overflow-hidden transition-all hover:border-primary/30"
      style={{ boxShadow: "var(--shadow-soft)" }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 p-5 text-left cursor-pointer hover:bg-muted/40 transition"
      >
        <div className="flex items-center gap-3">
          <div
            className="size-10 rounded-xl grid place-items-center text-primary-foreground font-semibold"
            style={{ background: "var(--gradient-primary)" }}
          >
            {survey.key === "week1_full" ? "1" : "2"}
          </div>
          <div>
            <h2 className="font-semibold tracking-tight">{survey.title[lang]}</h2>
            <p className="text-xs text-muted-foreground">{survey.intro[lang]}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {initial && (
            <span className="text-[10px] uppercase tracking-wider font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
              <Check className="size-3" /> {t("responseSaved").split(" ")[0]}
            </span>
          )}
          {open ? <ChevronUp className="size-5 text-muted-foreground" /> : <ChevronDown className="size-5 text-muted-foreground" />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="border-t border-border p-5 space-y-6">
              {grouped.map((g, gi) => (
                <div key={gi} className="space-y-4">
                  {g.section && (
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-primary/80">{g.section}</h3>
                  )}
                  {g.items.map((q, i) => (
                    <motion.div
                      key={q.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className={`space-y-2 rounded-lg ${errors.has(q.id) ? "ring-2 ring-destructive/60 p-3 -m-3 bg-destructive/5" : ""}`}
                    >
                      <QuestionField q={q} value={answers[q.id]} onChange={(v) => { setAnswers((a) => ({ ...a, [q.id]: v })); if (errors.has(q.id)) setErrors((s) => { const n = new Set(s); n.delete(q.id); return n; }); }} lang={lang} />
                      {errors.has(q.id) && (
                        <p className="text-xs text-destructive font-medium">{lang === "pl" ? "To pytanie jest wymagane" : "This question is required"}</p>
                      )}
                    </motion.div>
                  ))}
                </div>
              ))}

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-xs text-muted-foreground">
                  {visibleQuestions.filter((q) => answers[q.id] !== undefined && !(Array.isArray(answers[q.id]) && (answers[q.id] as unknown[]).length === 0)).length} / {visibleQuestions.length}
                  {missingIds.length > 0 && (
                    <span className="ml-2 text-destructive">· {lang === "pl" ? `brakuje ${missingIds.length}` : `${missingIds.length} missing`}</span>
                  )}
                </span>
                <button
                  onClick={() => save.mutate()}
                  disabled={save.isPending}
                  className="h-10 px-5 rounded-xl text-primary-foreground font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer hover:scale-[1.02] transition"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  {saved ? <Check className="size-4" /> : <Send className="size-4" />}
                  {saved ? t("responseSaved") : t("sendResponse")}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function QuestionField({
  q,
  value,
  onChange,
  lang,
}: {
  q: SurveyQuestion;
  value: unknown;
  onChange: (v: unknown) => void;
  lang: "pl" | "en";
}) {
  const alert = q.alertIf && value !== undefined && q.alertIf(value);
  const label = (
    <label className="block text-sm font-medium flex items-start gap-2">
      <span className="flex-1">{q.label[lang]}</span>
      {alert && <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />}
    </label>
  );

  if (q.type === "single") {
    return (
      <>
        {label}
        <div role="radiogroup" className="grid gap-1.5">
          {q.options?.map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(opt.value)}
                className={`text-left px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition flex items-center gap-2.5 ${
                  active ? "border-primary bg-primary/5 text-foreground" : "border-input bg-background hover:border-primary/40"
                }`}
              >
                <span
                  className={`shrink-0 inline-grid place-items-center size-4 rounded-full border-2 transition ${
                    active ? "border-primary" : "border-input"
                  }`}
                >
                  {active && <span className="size-2 rounded-full bg-primary" />}
                </span>
                <span>{opt.label[lang]}</span>
              </button>
            );
          })}
        </div>
      </>
    );
  }

  if (q.type === "multi") {
    const arr = Array.isArray(value) ? (value as string[]) : [];
    return (
      <>
        {label}
        <div className="grid gap-1.5">
          {q.options?.map((opt) => {
            const active = arr.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="checkbox"
                aria-checked={active}
                onClick={() => {
                  if (active) onChange(arr.filter((v) => v !== opt.value));
                  else if (!q.maxSelect || arr.length < q.maxSelect) onChange([...arr, opt.value]);
                }}
                className={`text-left px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition flex items-center gap-2.5 ${
                  active ? "border-primary bg-primary/5" : "border-input bg-background hover:border-primary/40"
                }`}
              >
                <span
                  className={`shrink-0 inline-grid place-items-center size-4 rounded-[4px] border-2 transition ${
                    active ? "border-primary bg-primary text-primary-foreground" : "border-input"
                  }`}
                >
                  {active && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span>{opt.label[lang]}</span>
              </button>
            );
          })}
        </div>
        {q.maxSelect && <p className="text-[11px] text-muted-foreground">max {q.maxSelect}</p>}
      </>
    );
  }

  if (q.type === "scale") {
    const min = q.scaleMin ?? 1;
    const max = q.scaleMax ?? 5;
    const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    return (
      <>
        {label}
        <div className="flex items-center gap-2">
          {nums.map((n) => {
            const active = value === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                className={`flex-1 h-11 rounded-lg border text-sm font-semibold cursor-pointer transition hover:scale-[1.03] ${
                  active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background hover:border-primary/40"
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>{q.scaleMinLabel?.[lang]}</span>
          <span>{q.scaleMaxLabel?.[lang]}</span>
        </div>
      </>
    );
  }

  // text
  return (
    <>
      {label}
      <textarea
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[70px] p-2.5 rounded-lg border border-input bg-background text-sm focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15"
      />
    </>
  );
}
