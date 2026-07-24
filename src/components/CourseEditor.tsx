import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Plus, Trash2, X, Pencil, Check } from "lucide-react";

interface CourseRow {
  id: string;
  slug: string;
  title_en: string;
  title_pl: string;
  description_en: string | null;
  description_pl: string | null;
  published: boolean;
  questions_per_exam: number;
  pass_threshold: number;
  default_deadline_days: number;
  sort_order: number;
  external_url?: string | null;
}

interface Lesson {
  id: string;
  course_id: string;
  title_en: string;
  title_pl: string;
  body_en: string;
  body_pl: string;
  sort_order: number;
}

interface Question {
  id: string;
  course_id: string;
  question_en: string;
  question_pl: string;
  options_en: string[];
  options_pl: string[];
  correct_index: number;
  sort_order: number;
}

export function CourseFormModal({
  initial,
  onClose,
}: {
  initial?: CourseRow | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState({
    slug: initial?.slug ?? "",
    title_en: initial?.title_en ?? "",
    title_pl: initial?.title_pl ?? "",
    description_en: initial?.description_en ?? "",
    description_pl: initial?.description_pl ?? "",
    published: initial?.published ?? false,
    questions_per_exam: initial?.questions_per_exam ?? 5,
    pass_threshold: initial?.pass_threshold ?? 80,
    default_deadline_days: initial?.default_deadline_days ?? 14,
    sort_order: initial?.sort_order ?? 100,
    external_url: initial?.external_url ?? "",
  });
  const [err, setErr] = useState<string | null>(null);
  const isExternal = !!f.external_url?.trim();

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...f, external_url: f.external_url?.trim() ? f.external_url.trim() : null };
      let courseId = initial?.id;
      if (initial) {
        const { error } = await supabase.from("courses").update(payload).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("courses").insert(payload).select("id").single();
        if (error) throw error;
        courseId = data.id;
      }
      if (payload.published && courseId) {
        await supabase.rpc("enroll_all_users_in_course", { _course_id: courseId });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      qc.invalidateQueries({ queryKey: ["admin-enrollments"] });
      qc.invalidateQueries({ queryKey: ["enrollments"] });
      onClose();
    },
    onError: (e: Error) => setErr(e.message),
  });

  return (
    <Modal onClose={onClose} title={initial ? t("editCourse") : t("newCourse")}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-3"
      >
        <Field label={t("slug")}>
          <input
            value={f.slug}
            onChange={(e) => setF({ ...f, slug: e.target.value })}
            required
            pattern="[a-z0-9-]+"
            className={inp}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("titleEn")}>
            <input value={f.title_en} onChange={(e) => setF({ ...f, title_en: e.target.value })} required className={inp} />
          </Field>
          <Field label={t("titlePl")}>
            <input value={f.title_pl} onChange={(e) => setF({ ...f, title_pl: e.target.value })} required className={inp} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("descEn")}>
            <textarea value={f.description_en} onChange={(e) => setF({ ...f, description_en: e.target.value })} rows={2} className={inp} />
          </Field>
          <Field label={t("descPl")}>
            <textarea value={f.description_pl} onChange={(e) => setF({ ...f, description_pl: e.target.value })} rows={2} className={inp} />
          </Field>
        </div>
        <Field label={t("externalUrl")}>
          <input
            type="url"
            placeholder="https://…"
            value={f.external_url}
            onChange={(e) => setF({ ...f, external_url: e.target.value })}
            className={inp}
          />
          <div className="text-xs text-muted-foreground mt-1">{t("externalUrlHint")}</div>
        </Field>
        {!isExternal && (
          <div className="grid grid-cols-3 gap-3">
            <Field label={t("questionsPerExam")}>
              <input type="number" min={1} value={f.questions_per_exam} onChange={(e) => setF({ ...f, questions_per_exam: +e.target.value })} className={inp} />
            </Field>
            <Field label={t("passThreshold") + " %"}>
              <input type="number" min={1} max={100} value={f.pass_threshold} onChange={(e) => setF({ ...f, pass_threshold: +e.target.value })} className={inp} />
            </Field>
            <Field label={t("deadlineDays")}>
              <input type="number" min={1} value={f.default_deadline_days} onChange={(e) => setF({ ...f, default_deadline_days: +e.target.value })} className={inp} />
            </Field>
          </div>
        )}
        {isExternal && (
          <Field label={t("deadlineDays")}>
            <input type="number" min={1} value={f.default_deadline_days} onChange={(e) => setF({ ...f, default_deadline_days: +e.target.value })} className={inp + " w-32"} />
          </Field>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} className="accent-primary size-4" />
          {t("published")}
        </label>
        {err && <div className="text-sm text-destructive">{err}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border border-border">Cancel</button>
          <button type="submit" disabled={save.isPending} className="px-5 h-10 rounded-xl text-primary-foreground font-medium" style={{ background: "var(--gradient-primary)" }}>
            {save.isPending ? "…" : t("save")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ContentEditorModal({ course, onClose }: { course: CourseRow; onClose: () => void }) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<"lessons" | "questions">("lessons");
  return (
    <Modal onClose={onClose} title={`${lang === "pl" ? course.title_pl : course.title_en}`} wide>
      <div className="inline-flex rounded-xl bg-muted p-1 text-sm mb-4">
        <button onClick={() => setTab("lessons")} className={`px-4 h-9 rounded-lg font-medium ${tab === "lessons" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{t("lessons")}</button>
        <button onClick={() => setTab("questions")} className={`px-4 h-9 rounded-lg font-medium ${tab === "questions" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{t("questionsTab")}</button>
      </div>
      {tab === "lessons" ? <LessonsEditor course={course} /> : <QuestionsEditor course={course} />}
    </Modal>
  );
}

function LessonsEditor({ course }: { course: CourseRow }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: lessons } = useQuery({
    queryKey: ["admin-lessons", course.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lessons")
        .select("*")
        .eq("course_id", course.id)
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as Lesson[];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("lessons").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-lessons", course.id] }),
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={() => setCreating(true)} className="h-9 px-3 rounded-lg text-primary-foreground inline-flex items-center gap-1.5 text-sm font-medium" style={{ background: "var(--gradient-primary)" }}>
          <Plus className="size-4" /> {t("addLesson")}
        </button>
      </div>
      <div className="space-y-2">
        {(lessons ?? []).map((l) => (
          <div key={l.id} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
            <div className="text-xs text-muted-foreground w-8 text-center">{l.sort_order}</div>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{lang === "pl" ? l.title_pl : l.title_en}</div>
            </div>
            <button onClick={() => setEditing(l)} className="size-8 rounded-lg hover:bg-muted grid place-items-center"><Pencil className="size-4" /></button>
            <button onClick={() => { if (confirm(t("pleaseConfirm"))) del.mutate(l.id); }} className="size-8 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive grid place-items-center"><Trash2 className="size-4" /></button>
          </div>
        ))}
        {(lessons ?? []).length === 0 && <div className="text-sm text-muted-foreground text-center py-6">{t("noLessons")}</div>}
      </div>
      {(editing || creating) && (
        <LessonForm
          courseId={course.id}
          initial={editing}
          nextOrder={(lessons ?? []).reduce((m, l) => Math.max(m, l.sort_order), 0) + 10}
          onClose={() => { setEditing(null); setCreating(false); }}
        />
      )}
    </div>
  );
}

function LessonForm({ courseId, initial, nextOrder, onClose }: { courseId: string; initial: Lesson | null; nextOrder: number; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState({
    title_en: initial?.title_en ?? "",
    title_pl: initial?.title_pl ?? "",
    body_en: initial?.body_en ?? "",
    body_pl: initial?.body_pl ?? "",
    sort_order: initial?.sort_order ?? nextOrder,
  });
  const save = useMutation({
    mutationFn: async () => {
      if (initial) {
        const { error } = await supabase.from("lessons").update(f).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("lessons").insert({ ...f, course_id: courseId });
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); onClose(); },
  });
  return (
    <Modal onClose={onClose} title={initial ? t("editLesson") : t("addLesson")} wide>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("titleEn")}><input value={f.title_en} onChange={(e) => setF({ ...f, title_en: e.target.value })} required className={inp} /></Field>
          <Field label={t("titlePl")}><input value={f.title_pl} onChange={(e) => setF({ ...f, title_pl: e.target.value })} required className={inp} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("bodyEn")}><textarea value={f.body_en} onChange={(e) => setF({ ...f, body_en: e.target.value })} rows={10} required className={inp + " font-mono text-xs"} /></Field>
          <Field label={t("bodyPl")}><textarea value={f.body_pl} onChange={(e) => setF({ ...f, body_pl: e.target.value })} rows={10} required className={inp + " font-mono text-xs"} /></Field>
        </div>
        <Field label={t("sortOrder")}>
          <input type="number" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: +e.target.value })} className={inp + " w-32"} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border border-border">Cancel</button>
          <button type="submit" disabled={save.isPending} className="px-5 h-10 rounded-xl text-primary-foreground font-medium" style={{ background: "var(--gradient-primary)" }}>{save.isPending ? "…" : t("save")}</button>
        </div>
      </form>
    </Modal>
  );
}

function QuestionsEditor({ course }: { course: CourseRow }) {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Question | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: questions } = useQuery({
    queryKey: ["admin-questions", course.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("questions")
        .select("*")
        .eq("course_id", course.id)
        .order("sort_order");
      if (error) throw error;
      return (data ?? []).map((q) => ({
        ...q,
        options_en: Array.isArray(q.options_en) ? (q.options_en as string[]) : [],
        options_pl: Array.isArray(q.options_pl) ? (q.options_pl as string[]) : [],
      })) as Question[];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("questions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-questions", course.id] }),
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={() => setCreating(true)} className="h-9 px-3 rounded-lg text-primary-foreground inline-flex items-center gap-1.5 text-sm font-medium" style={{ background: "var(--gradient-primary)" }}>
          <Plus className="size-4" /> {t("addQuestion")}
        </button>
      </div>
      <div className="space-y-2">
        {(questions ?? []).map((q, i) => (
          <div key={q.id} className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card">
            <div className="text-xs text-muted-foreground w-8 text-center pt-0.5">{i + 1}</div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm">{lang === "pl" ? q.question_pl : q.question_en}</div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Check className="size-3 text-success" />
                {(lang === "pl" ? q.options_pl : q.options_en)[q.correct_index]}
              </div>
            </div>
            <button onClick={() => setEditing(q)} className="size-8 rounded-lg hover:bg-muted grid place-items-center"><Pencil className="size-4" /></button>
            <button onClick={() => { if (confirm(t("pleaseConfirm"))) del.mutate(q.id); }} className="size-8 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive grid place-items-center"><Trash2 className="size-4" /></button>
          </div>
        ))}
        {(questions ?? []).length === 0 && <div className="text-sm text-muted-foreground text-center py-6">{t("noQuestions")}</div>}
      </div>
      {(editing || creating) && (
        <QuestionForm
          courseId={course.id}
          initial={editing}
          nextOrder={(questions ?? []).reduce((m, q) => Math.max(m, q.sort_order), 0) + 10}
          onClose={() => { setEditing(null); setCreating(false); }}
        />
      )}
    </div>
  );
}

function QuestionForm({ courseId, initial, nextOrder, onClose }: { courseId: string; initial: Question | null; nextOrder: number; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState({
    question_en: initial?.question_en ?? "",
    question_pl: initial?.question_pl ?? "",
    options_en: initial?.options_en ?? ["", "", "", ""],
    options_pl: initial?.options_pl ?? ["", "", "", ""],
    correct_index: initial?.correct_index ?? 0,
    sort_order: initial?.sort_order ?? nextOrder,
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        question_en: f.question_en,
        question_pl: f.question_pl,
        options_en: f.options_en,
        options_pl: f.options_pl,
        correct_index: f.correct_index,
        sort_order: f.sort_order,
      };
      if (initial) {
        const { error } = await supabase.from("questions").update(payload).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("questions").insert({ ...payload, course_id: courseId });
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-questions", courseId] }); onClose(); },
  });

  const addOption = () => setF({ ...f, options_en: [...f.options_en, ""], options_pl: [...f.options_pl, ""] });
  const removeOption = (i: number) => {
    if (f.options_en.length <= 2) return;
    setF({
      ...f,
      options_en: f.options_en.filter((_, idx) => idx !== i),
      options_pl: f.options_pl.filter((_, idx) => idx !== i),
      correct_index: f.correct_index >= f.options_en.length - 1 ? 0 : f.correct_index,
    });
  };
  const setOpt = (lang: "en" | "pl", i: number, val: string) => {
    const key = lang === "en" ? "options_en" : "options_pl";
    const arr = [...f[key]];
    arr[i] = val;
    setF({ ...f, [key]: arr });
  };

  return (
    <Modal onClose={onClose} title={initial ? t("editQuestion") : t("addQuestion")} wide>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("questionEn")}><textarea value={f.question_en} onChange={(e) => setF({ ...f, question_en: e.target.value })} rows={2} required className={inp} /></Field>
          <Field label={t("questionPl")}><textarea value={f.question_pl} onChange={(e) => setF({ ...f, question_pl: e.target.value })} rows={2} required className={inp} /></Field>
        </div>
        <div className="space-y-2">
          <div className="text-sm font-medium">{t("options")}</div>
          {f.options_en.map((_, i) => (
            <div key={i} className="flex items-start gap-2">
              <input
                type="radio"
                name="correct"
                checked={f.correct_index === i}
                onChange={() => setF({ ...f, correct_index: i })}
                className="accent-primary mt-3"
                title={t("correctAnswer")}
              />
              <input value={f.options_en[i]} onChange={(e) => setOpt("en", i, e.target.value)} placeholder="EN" required className={inp + " flex-1"} />
              <input value={f.options_pl[i]} onChange={(e) => setOpt("pl", i, e.target.value)} placeholder="PL" required className={inp + " flex-1"} />
              <button type="button" onClick={() => removeOption(i)} disabled={f.options_en.length <= 2} className="size-10 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive disabled:opacity-30 grid place-items-center">
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={addOption} className="text-xs text-primary inline-flex items-center gap-1"><Plus className="size-3" /> {t("addOption")}</button>
        </div>
        <Field label={t("sortOrder")}>
          <input type="number" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: +e.target.value })} className={inp + " w-32"} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border border-border">Cancel</button>
          <button type="submit" disabled={save.isPending} className="px-5 h-10 rounded-xl text-primary-foreground font-medium" style={{ background: "var(--gradient-primary)" }}>{save.isPending ? "…" : t("save")}</button>
        </div>
      </form>
    </Modal>
  );
}

const inp = "w-full h-10 px-3 rounded-lg border border-input bg-card focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-sm font-medium mb-1.5">{label}</div>
      {children}
    </label>
  );
}

function Modal({ children, onClose, title, wide }: { children: React.ReactNode; onClose: () => void; title: string; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-card rounded-2xl border border-border p-6 w-full ${wide ? "max-w-3xl" : "max-w-lg"} my-8`}
        style={{ boxShadow: "var(--shadow-elevated)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <button onClick={onClose} className="size-9 rounded-lg hover:bg-muted grid place-items-center"><X className="size-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
