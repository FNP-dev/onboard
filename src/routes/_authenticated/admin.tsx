import type { Lang } from "@/lib/i18n";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { createEmployee, deleteEmployee, listEmployees } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, UserPlus, ShieldCheck, Copy, Check, Eye, EyeOff, BookOpen, Plus, Pencil, FileText } from "lucide-react";
import { CourseFormModal, ContentEditorModal } from "@/components/CourseEditor";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  component: AdminPage,
});

function AdminPage() {
  const { isAdmin, loading } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"employees" | "courses">("employees");

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard" });
  }, [loading, isAdmin, navigate]);

  if (loading || !isAdmin) return null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-2">
          <ShieldCheck className="size-7 text-primary" /> {t("admin")}
        </h1>
      </header>

      <div className="inline-flex rounded-xl bg-muted p-1 text-sm">
        <button onClick={() => setTab("employees")} className={`px-4 h-9 rounded-lg font-medium transition ${tab === "employees" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{t("tabEmployees")}</button>
        <button onClick={() => setTab("courses")} className={`px-4 h-9 rounded-lg font-medium transition ${tab === "courses" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{t("tabCourses")}</button>
      </div>

      {tab === "employees" ? <EmployeesPanel /> : <CoursesPanel />}
    </div>
  );
}

function EmployeesPanel() {
  const { t } = useI18n();
  const fetchList = useServerFn(listEmployees);
  const createFn = useServerFn(createEmployee);
  const deleteFn = useServerFn(deleteEmployee);
  const qc = useQueryClient();

  const { data: employees, isLoading } = useQuery({
    queryKey: ["admin-employees"],
    queryFn: () => fetchList(),
  });

  const [showCreate, setShowCreate] = useState(false);
  const [created, setCreated] = useState<{ email: string; password: string; emailStatus?: "sent" | "failed" | "skipped" } | null>(null);
  const [copied, setCopied] = useState(false);

  const createMut = useMutation({
    mutationFn: (vars: { email: string; password: string; fullName: string; language: Lang; sendEmail: boolean; appUrl: string }) =>
      createFn({ data: vars }),
    onSuccess: (res, vars) => {
      setCreated({ email: vars.email, password: vars.password, emailStatus: (res as { emailStatus?: "sent" | "failed" | "skipped" })?.emailStatus });
      setShowCreate(false);
      qc.invalidateQueries({ queryKey: ["admin-employees"] });
    },
  });
  const deleteMut = useMutation({
    mutationFn: (userId: string) => deleteFn({ data: { userId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-employees"] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">{t("adminUsers")}</p>
        <button onClick={() => { setShowCreate(true); setCreated(null); }} className="h-10 px-4 rounded-xl text-primary-foreground inline-flex items-center gap-2 font-medium" style={{ background: "var(--gradient-primary)" }}>
          <UserPlus className="size-4" /> {t("addEmployee")}
        </button>
      </div>

      {created && (
        <div className="rounded-2xl border border-success/30 bg-success/8 p-5 space-y-2">
          <div className="font-medium text-success">{t("employeeCreated")}</div>
          <div className="flex items-center gap-3 font-mono text-sm bg-card border border-border rounded-lg p-3">
            <div><span className="text-muted-foreground">{t("email")}:</span> {created.email}</div>
            <div><span className="text-muted-foreground">{t("password")}:</span> {created.password}</div>
            <button
              onClick={() => { navigator.clipboard.writeText(`${created.email} / ${created.password}`); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className="ml-auto px-2 py-1 rounded-md hover:bg-muted text-muted-foreground inline-flex items-center gap-1 cursor-pointer hover:scale-105 transition"
            >
              {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            </button>
          </div>
          {created.emailStatus === "sent" && <div className="text-xs text-success">✓ {t("welcomeEmailSent")}</div>}
          {created.emailStatus === "failed" && <div className="text-xs text-destructive">{t("welcomeEmailFailed")}</div>}
        </div>
      )}

      <div className="rounded-2xl bg-card border border-border overflow-hidden" style={{ boxShadow: "var(--shadow-soft)" }}>
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr className="text-left text-muted-foreground">
              <th className="py-3 px-4 font-medium">{t("email")}</th>
              <th className="py-3 px-4 font-medium">{t("fullName")}</th>
              <th className="py-3 px-4 font-medium">{t("role")}</th>
              <th className="py-3 px-4 font-medium">{t("coursesPassed")}</th>
              <th className="py-3 px-4 font-medium">{t("bestScore")}</th>
              <th className="py-3 px-4 font-medium w-10"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">…</td></tr>}
            {(employees ?? []).map((e) => (
              <tr key={e.id} className="border-t border-border">
                <td className="py-3 px-4">{e.email}</td>
                <td className="py-3 px-4 text-muted-foreground">{e.full_name ?? "—"}</td>
                <td className="py-3 px-4">
                  {e.roles.includes("admin") ? (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/12 text-primary">admin</span>
                  ) : (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">employee</span>
                  )}
                </td>
                <td className="py-3 px-4">{e.passed}/{e.total}</td>
                <td className="py-3 px-4">{e.avgScore}%</td>
                <td className="py-3 px-4">
                  {!e.roles.includes("admin") && (
                    <button
                      onClick={() => { if (confirm(t("pleaseConfirm"))) deleteMut.mutate(e.id); }}
                      className="size-8 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive grid place-items-center"
                      aria-label={t("delete")}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onSubmit={(vals) => createMut.mutate(vals)}
          loading={createMut.isPending}
          error={createMut.error instanceof Error ? createMut.error.message : null}
        />
      )}
    </div>
  );
}

interface AdminCourse {
  id: string; slug: string; title_en: string; title_pl: string;
  description_en: string | null; description_pl: string | null;
  published: boolean; questions_per_exam: number; pass_threshold: number;
  default_deadline_days: number; sort_order: number;
  external_url: string | null;
}

function CoursesPanel() {
  const { t, lang } = useI18n();
  const fetchList = useServerFn(listEmployees);
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminCourse | null>(null);
  const [creating, setCreating] = useState(false);
  const [contentFor, setContentFor] = useState<AdminCourse | null>(null);

  const { data: courses } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id,slug,title_en,title_pl,description_en,description_pl,published,questions_per_exam,pass_threshold,default_deadline_days,sort_order,external_url")
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as AdminCourse[];
    },
  });

  const { data: counts } = useQuery({
    queryKey: ["admin-question-counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("questions").select("course_id");
      if (error) throw error;
      const map = new Map<string, number>();
      for (const q of data ?? []) map.set(q.course_id, (map.get(q.course_id) ?? 0) + 1);
      return map;
    },
  });

  const { data: employees } = useQuery({
    queryKey: ["admin-employees"],
    queryFn: () => fetchList(),
  });

  const { data: enrollments } = useQuery({
    queryKey: ["admin-enrollments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("enrollments").select("id,user_id,course_id,status");
      if (error) throw error;
      return data ?? [];
    },
  });

  const togglePub = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase.from("courses").update({ published }).eq("id", id);
      if (error) throw error;
      if (published) await supabase.rpc("enroll_all_users_in_course", { _course_id: id });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      qc.invalidateQueries({ queryKey: ["admin-enrollments"] });
      qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const setPerExam = useMutation({
    mutationFn: async ({ id, n }: { id: string; n: number }) => {
      const { error } = await supabase.from("courses").update({ questions_per_exam: n }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-courses"] }),
  });

  const assign = useMutation({
    mutationFn: async ({ userId, course }: { userId: string; course: AdminCourse }) => {
      const deadline = new Date(); deadline.setDate(deadline.getDate() + 14);
      const { error } = await supabase.from("enrollments").insert({
        user_id: userId, course_id: course.id, deadline: deadline.toISOString().slice(0, 10),
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-enrollments"] }),
  });

  const unassign = useMutation({
    mutationFn: async (enrollmentId: string) => {
      const { error } = await supabase.from("enrollments").delete().eq("id", enrollmentId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-enrollments"] }),
  });

  const deleteCourse = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-courses"] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground">{t("courseManagement")}</p>
        <button onClick={() => setCreating(true)} className="h-10 px-4 rounded-xl text-primary-foreground inline-flex items-center gap-2 font-medium" style={{ background: "var(--gradient-primary)" }}>
          <Plus className="size-4" /> {t("newCourse")}
        </button>
      </div>
      <div className="space-y-3">
        {(courses ?? []).map((c) => {
          const pool = counts?.get(c.id) ?? 0;
          const isOpen = expanded === c.id;
          const courseEnrolls = (enrollments ?? []).filter((e) => e.course_id === c.id);
          const enrolledIds = new Set(courseEnrolls.map((e) => e.user_id));
          return (
            <div key={c.id} className="rounded-2xl bg-card border border-border overflow-hidden" style={{ boxShadow: "var(--shadow-soft)" }}>
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                    <BookOpen className="size-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="font-semibold tracking-tight truncate">{lang === "pl" ? c.title_pl : c.title_en}</div>
                      {c.external_url && (
                        <span className="text-[10px] uppercase tracking-wide font-medium px-2 py-0.5 rounded-full bg-accent text-accent-foreground">{t("externalCourse")}</span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">
                      {c.slug}
                      {!c.external_url && <> · {t("questionsPool")}: {pool}</>}
                      {c.external_url && <> · <a href={c.external_url} target="_blank" rel="noreferrer" className="text-primary hover:underline break-all">{c.external_url}</a></>}
                    </div>
                  </div>
                </div>

                <div className="flex items-end gap-3 flex-wrap">
                  {!c.external_url && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-muted-foreground">{t("questionsPerExam")}</span>
                      <div className="inline-flex items-center rounded-xl border border-input bg-card overflow-hidden" style={{ boxShadow: "var(--shadow-soft)" }}>
                        <button
                          type="button"
                          aria-label="decrease"
                          onClick={() => {
                            const n = Math.max(1, c.questions_per_exam - 1);
                            if (n !== c.questions_per_exam) setPerExam.mutate({ id: c.id, n });
                          }}
                          className="size-10 grid place-items-center text-lg font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition"
                        >−</button>
                        <div className="min-w-[3rem] h-10 grid place-items-center text-sm font-semibold tabular-nums border-x border-input">
                          {c.questions_per_exam}
                        </div>
                        <button
                          type="button"
                          aria-label="increase"
                          onClick={() => {
                            const max = Math.max(pool, 1);
                            const n = Math.min(max, c.questions_per_exam + 1);
                            if (n !== c.questions_per_exam) setPerExam.mutate({ id: c.id, n });
                          }}
                          className="size-10 grid place-items-center text-lg font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition"
                        >+</button>
                      </div>
                    </div>
                  )}

                  <div className="flex-1" />

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => togglePub.mutate({ id: c.id, published: !c.published })}
                      className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition ${c.published ? "bg-success/10 text-success hover:bg-success/15" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
                    >
                      {c.published ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      {c.published ? t("published") : t("unpublished")}
                    </button>
                    {!c.external_url && (
                      <button onClick={() => setContentFor(c)} className="h-9 px-3 rounded-lg border border-border hover:bg-muted text-xs font-medium inline-flex items-center gap-1.5">
                        <FileText className="size-3.5" /> {t("editContent")}
                      </button>
                    )}
                    <button onClick={() => setEditing(c)} className="h-9 px-3 rounded-lg border border-border hover:bg-muted text-xs font-medium inline-flex items-center gap-1.5">
                      <Pencil className="size-3.5" /> {t("editCourse")}
                    </button>
                    <button onClick={() => setExpanded(isOpen ? null : c.id)} className="h-9 px-3 rounded-lg border border-border hover:bg-muted text-xs font-medium">
                      {t("assignments")} ({enrolledIds.size})
                    </button>
                    <button
                      onClick={() => { if (confirm(t("deleteCourseConfirm"))) deleteCourse.mutate(c.id); }}
                      className="size-9 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive grid place-items-center"
                      aria-label={t("delete")}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-border bg-muted/20 p-4">
                  <div className="grid sm:grid-cols-2 gap-2">
                    {(employees ?? []).filter((e) => !e.roles.includes("admin")).map((emp) => {
                      const enrollment = courseEnrolls.find((e) => e.user_id === emp.id);
                      const isEnrolled = !!enrollment;
                      return (
                        <label key={emp.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-card cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isEnrolled}
                            disabled={assign.isPending || unassign.isPending}
                            onChange={(ev) => {
                              if (ev.target.checked) assign.mutate({ userId: emp.id, course: c });
                              else if (enrollment) {
                                if (confirm(t("pleaseConfirm"))) unassign.mutate(enrollment.id);
                              }
                            }}
                            className="accent-primary size-4"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm truncate">{emp.full_name ?? emp.email}</div>
                            <div className="text-xs text-muted-foreground truncate">{emp.email}</div>
                          </div>
                          {isEnrolled && enrollment && (
                            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{enrollment.status}</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {(creating || editing) && (
        <CourseFormModal initial={editing} onClose={() => { setCreating(false); setEditing(null); }} />
      )}
      {contentFor && <ContentEditorModal course={contentFor} onClose={() => setContentFor(null)} />}
    </div>
  );
}

interface RosterEntry { id: string; full_name: string; role_title: string | null; email: string; }

function CreateModal({ onClose, onSubmit, loading, error }: {
  onClose: () => void;
  onSubmit: (v: { email: string; password: string; fullName: string; language: Lang; sendEmail: boolean; appUrl: string }) => void;
  loading: boolean;
  error: string | null;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<RosterEntry | null>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Lang>("pl");
  const [password, setPassword] = useState(() => generatePassword());
  const [sendEmail, setSendEmail] = useState(true);

  const { data: roster } = useQuery({
    queryKey: ["roster"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("roster")
        .select("id,full_name,role_title,email")
        .eq("active", true)
        .order("full_name");
      if (error) throw error;
      return (data ?? []) as RosterEntry[];
    },
  });

  const filtered = (roster ?? []).filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return r.full_name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q);
  }).slice(0, 40);

  return (
    <div className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-center p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!selected) return;
          onSubmit({
            email: selected.email,
            password,
            fullName: selected.full_name,
            language,
            sendEmail,
            appUrl: typeof window !== "undefined" ? window.location.origin : "",
          });
        }}
        className="bg-card rounded-2xl border border-border p-6 w-full max-w-md space-y-4"
        style={{ boxShadow: "var(--shadow-elevated)" }}
      >
        <h2 className="text-xl font-semibold tracking-tight">{t("addEmployee")}</h2>

        <div>
          <div className="text-sm font-medium mb-1.5">{t("selectFromRoster")}</div>
          <div className="relative">
            <input
              type="text"
              value={selected ? `${selected.full_name} · ${selected.email}` : search}
              onChange={(e) => { setSelected(null); setSearch(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder={t("searchRoster")}
              className="w-full h-10 px-3 rounded-lg border border-input bg-card focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15"
            />
            {open && !selected && (
              <div className="absolute z-10 mt-1 w-full max-h-64 overflow-auto rounded-lg border border-border bg-card shadow-lg">
                {filtered.length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">{t("noRosterMatch")}</div>}
                {filtered.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => { setSelected(r); setSearch(""); setOpen(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-muted transition cursor-pointer"
                  >
                    <div className="text-sm font-medium">{r.full_name}</div>
                    <div className="text-xs text-muted-foreground truncate">{r.email}{r.role_title ? ` · ${r.role_title}` : ""}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {selected && (
          <div className="rounded-lg bg-muted/50 border border-border p-3 text-sm space-y-1">
            <div><span className="text-muted-foreground">{t("fullName")}:</span> <b>{selected.full_name}</b></div>
            <div><span className="text-muted-foreground">{t("email")}:</span> <span className="font-mono">{selected.email}</span></div>
            {selected.role_title && <div className="text-xs text-muted-foreground">{selected.role_title}</div>}
          </div>
        )}

        <div>
          <div className="text-sm font-medium mb-1.5">{t("password")}</div>
          <div className="flex gap-2">
            <input value={password} onChange={(e) => setPassword(e.target.value)} className="flex-1 h-10 px-3 rounded-lg border border-input bg-card font-mono text-sm" />
            <button type="button" onClick={() => setPassword(generatePassword())} className="px-3 h-10 rounded-lg bg-secondary text-sm cursor-pointer hover:scale-105 transition">↻</button>
          </div>
        </div>

        <div>
          <div className="text-sm font-medium mb-1.5">{t("language")}</div>
          <select value={language} onChange={(e) => setLanguage(e.target.value as Lang)} className="h-10 w-full px-3 rounded-lg border border-input bg-card">
            <option value="pl">Polski</option>
            <option value="en">English</option>
          </select>
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 cursor-pointer hover:bg-muted/50 transition">
          <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="mt-0.5 accent-primary size-4" />
          <span className="text-sm">{t("sendWelcomeEmail")}</span>
        </label>

        {error && <div className="text-sm text-destructive">{error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border border-border cursor-pointer hover:scale-105 transition">Cancel</button>
          <button
            type="submit"
            disabled={loading || !selected}
            className="px-5 h-10 rounded-xl text-primary-foreground font-medium disabled:opacity-50 cursor-pointer hover:scale-105 transition"
            style={{ background: "var(--gradient-primary)" }}
          >
            {loading ? "…" : t("createAccount")}
          </button>
        </div>
      </form>
    </div>
  );
}

function generatePassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  const arr = new Uint8Array(12);
  (typeof crypto !== "undefined" ? crypto : { getRandomValues: (a: Uint8Array) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); } }).getRandomValues(arr);
  for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
  return out;
}
