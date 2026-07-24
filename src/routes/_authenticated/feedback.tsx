import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "motion/react";
import { MessageSquareHeart, Star, Lightbulb, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { SURVEYS } from "@/lib/surveys";
import { StructuredSurvey } from "@/components/StructuredSurvey";
import { HrReport } from "@/components/HrReport";

export const Route = createFileRoute("/_authenticated/feedback")({
  ssr: false,
  component: FeedbackPage,
});

const PERIODS = ["day1", "week1", "month1"] as const;
type Period = typeof PERIODS[number];

interface Response { period: Period; rating: number; clarity: number | null; support: number | null; comment: string | null; }
interface Suggestion { id: string; text: string; created_at: string; }

function FeedbackPage() {
  const { t } = useI18n();
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();

  const { data: responses } = useQuery({
    queryKey: ["survey", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("survey_responses").select("period,rating,clarity,support,comment");
      if (error) throw error;
      const map = new Map<Period, Response>();
      for (const r of data ?? []) map.set(r.period as Period, r as Response);
      return map;
    },
  });

  const { data: suggestions } = useQuery({
    queryKey: ["suggestions", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("suggestions").select("id,text,created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Suggestion[];
    },
  });

  const { data: myStructured } = useQuery({
    queryKey: ["structured_surveys", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("structured_surveys")
        .select("survey_key,answers")
        .eq("user_id", user!.id);
      if (error) throw error;
      const map = new Map<string, Record<string, unknown>>();
      for (const r of data ?? []) map.set(r.survey_key, (r.answers as Record<string, unknown>) ?? {});
      return map;
    },
  });

  return (
    <div className="space-y-8">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-3">
          <MessageSquareHeart className="size-7 text-primary" /> {t("feedbackTitle")}
        </h1>
        <p className="text-muted-foreground">{t("feedbackIntro")}</p>
      </motion.header>

      <div className="grid gap-5 lg:grid-cols-3">
        {PERIODS.map((p, i) => (
          <motion.div key={p} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <SurveyCard period={p} existing={responses?.get(p) ?? null} userId={user?.id} onSaved={() => qc.invalidateQueries({ queryKey: ["survey"] })} />
          </motion.div>
        ))}
      </div>

      <div className="space-y-4">
        {SURVEYS.map((s) => (
          <StructuredSurvey key={s.key} survey={s} initial={myStructured?.get(s.key) ?? null} />
        ))}
      </div>

      {isAdmin && <HrReport />}

      <SuggestionsSection suggestions={suggestions ?? []} userId={user?.id} onChange={() => qc.invalidateQueries({ queryKey: ["suggestions"] })} />
    </div>
  );
}


function SurveyCard({ period, existing, userId, onSaved }: { period: Period; existing: Response | null; userId: string | undefined; onSaved: () => void }) {
  const { t } = useI18n();
  const labelKey = period === "day1" ? "surveyDay1" : period === "week1" ? "surveyWeek1" : "surveyMonth1";
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [clarity, setClarity] = useState(existing?.clarity ?? 0);
  const [support, setSupport] = useState(existing?.support ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Not signed in");
      const schema = z.object({
        rating: z.number().min(1, "Wybierz ocenę ogólną").max(5),
        clarity: z.number().min(0).max(5),
        support: z.number().min(0).max(5),
        comment: z.string().max(2000, "Max 2000 znaków"),
      });
      const parsed = schema.safeParse({ rating, clarity, support, comment });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Błąd walidacji");
      const payload = { user_id: userId, period, rating, clarity: clarity || null, support: support || null, comment: comment.trim() || null };
      const { error } = await supabase.from("survey_responses").upsert(payload, { onConflict: "user_id,period" });
      if (error) throw error;
    },
    onSuccess: () => { setSaved(true); onSaved(); toast.success(t("responseSaved")); setTimeout(() => setSaved(false), 2000); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4 h-full" style={{ boxShadow: "var(--shadow-soft)" }}>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold tracking-tight">{t(labelKey)}</h2>
        {existing && <span className="text-[10px] uppercase tracking-wider font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">✓</span>}
      </div>
      <Stars label={t("overallRating")} value={rating} onChange={setRating} />
      <Stars label={t("clarity")} value={clarity} onChange={setClarity} />
      <Stars label={t("supportRating")} value={support} onChange={setSupport} />
      <label className="block">
        <div className="text-xs font-medium text-muted-foreground mb-1.5">{t("yourComment")}</div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} className="w-full min-h-[70px] p-2.5 rounded-lg border border-input bg-background text-sm focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15" />
      </label>
      <button
        onClick={() => save.mutate()}
        disabled={rating < 1 || save.isPending}
        className="w-full h-10 rounded-xl text-primary-foreground font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
        style={{ background: "var(--gradient-primary)" }}
      >
        <Send className="size-4" /> {saved ? t("responseSaved") : t("sendResponse")}
      </button>
    </div>
  );
}

function Stars({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="text-xs font-medium text-muted-foreground mb-1">{label}</div>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => onChange(n)} aria-label={`${n}`} type="button">
            <Star className={`size-6 transition ${n <= value ? "fill-primary text-primary" : "text-muted-foreground/40 hover:text-primary/60"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

function SuggestionsSection({ suggestions, userId, onChange }: { suggestions: Suggestion[]; userId: string | undefined; onChange: () => void }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const add = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Not signed in");
      const schema = z.object({ text: z.string().trim().min(3, "Min. 3 znaki").max(1000, "Max 1000 znaków") });
      const parsed = schema.safeParse({ text });
      if (!parsed.success) throw new Error(parsed.error.issues[0]!.message);
      const { error } = await supabase.from("suggestions").insert({ user_id: userId, text: parsed.data.text });
      if (error) throw error;
    },
    onSuccess: () => { setText(""); onChange(); toast.success(t("sendSuggestion")); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("suggestions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { onChange(); toast.success("Usunięto"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section className="rounded-2xl border border-border bg-card p-5 space-y-4" style={{ boxShadow: "var(--shadow-soft)" }}>
      <header className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-primary/10 text-primary grid place-items-center"><Lightbulb className="size-5" /></div>
        <div>
          <h2 className="font-semibold tracking-tight">{t("suggestions")}</h2>
          <p className="text-xs text-muted-foreground">{t("suggestionsIntro")}</p>
        </div>
      </header>
      <div className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("yourSuggestion")} className="flex-1 h-10 px-3 rounded-lg border border-input bg-background text-sm focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15" />
        <button onClick={() => add.mutate()} disabled={!text.trim()} className="h-10 px-4 rounded-lg text-primary-foreground font-medium inline-flex items-center gap-2 disabled:opacity-50" style={{ background: "var(--gradient-primary)" }}>
          <Send className="size-4" /> {t("sendSuggestion")}
        </button>
      </div>
      {suggestions.length > 0 && (
        <ul className="divide-y divide-border">
          {suggestions.map((s) => (
            <li key={s.id} className="py-2.5 flex items-start gap-3 text-sm group">
              <span className="flex-1 whitespace-pre-wrap">{s.text}</span>
              <button onClick={() => remove.mutate(s.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
