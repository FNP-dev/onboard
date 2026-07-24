import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "motion/react";
import { Building2, Compass, Eye, Heart, History, Network, Package, Sparkles, Pencil, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n, type Lang } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/company")({
  ssr: false,
  component: CompanyPage,
});

type CompanyInfo = Record<string, string> & { id: number };

const SECTIONS = [
  { key: "mission", icon: Compass },
  { key: "vision", icon: Eye },
  { key: "values", label: "ourValues", icon: Heart },
  { key: "history", icon: History },
  { key: "structure", label: "orgStructure", icon: Network },
  { key: "products", label: "productsServices", icon: Package },
  { key: "culture", icon: Sparkles },
] as const;

function CompanyPage() {
  const { t, lang } = useI18n();
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["company-info"],
    queryFn: async () => {
      const { data, error } = await supabase.from("company_info").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      return (data ?? { id: 1 }) as CompanyInfo;
    },
  });

  const update = useMutation({
    mutationFn: async (vals: Record<string, string>) => {
      const { error } = await supabase.from("company_info").update(vals as never).eq("id", 1);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["company-info"] }); setEditing(null); },
  });

  return (
    <div className="space-y-8">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-3">
          <Building2 className="size-7 text-primary" /> {t("companyTitle")}
        </h1>
      </motion.header>

      <div className="grid gap-5 md:grid-cols-2">
        {SECTIONS.map((s, i) => {
          const labelKey = "label" in s ? s.label : s.key;
          const fieldEn = `${s.key}_en`;
          const fieldPl = `${s.key}_pl`;
          const value = (lang === "pl" ? data?.[fieldPl] : data?.[fieldEn]) ?? "";
          const isEditing = editing === s.key;
          return (
            <motion.section
              key={s.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-2xl border border-border bg-card p-5 space-y-3"
              style={{ boxShadow: "var(--shadow-soft)" }}
            >
              <header className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                  <s.icon className="size-5" />
                </div>
                <h2 className="font-semibold tracking-tight">{t(labelKey)}</h2>
                {isAdmin && !isEditing && (
                  <button onClick={() => setEditing(s.key)} className="ml-auto size-8 rounded-lg hover:bg-muted grid place-items-center text-muted-foreground">
                    <Pencil className="size-4" />
                  </button>
                )}
              </header>
              {isEditing ? (
                <Editor
                  initialEn={data?.[fieldEn] ?? ""}
                  initialPl={data?.[fieldPl] ?? ""}
                  onCancel={() => setEditing(null)}
                  onSave={(en, pl) => update.mutate({ [fieldEn]: en, [fieldPl]: pl })}
                />
              ) : value ? (
                <p className="text-sm whitespace-pre-wrap leading-relaxed text-foreground/90">{value}</p>
              ) : (
                <p className="text-sm text-muted-foreground italic">{t("empty")}</p>
              )}
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}

function Editor({ initialEn, initialPl, onSave, onCancel }: { initialEn: string; initialPl: string; onSave: (en: string, pl: string) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [en, setEn] = useState(initialEn);
  const [pl, setPl] = useState(initialPl);
  const [tab, setTab] = useState<Lang>("pl");
  return (
    <div className="space-y-2">
      <div className="inline-flex rounded-lg bg-muted p-1 text-xs">
        {(["pl", "en"] as const).map((l) => (
          <button key={l} onClick={() => setTab(l)} className={`px-3 h-7 rounded-md font-medium ${tab === l ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{l.toUpperCase()}</button>
        ))}
      </div>
      <textarea
        value={tab === "pl" ? pl : en}
        onChange={(e) => (tab === "pl" ? setPl(e.target.value) : setEn(e.target.value))}
        className="w-full min-h-[140px] p-3 rounded-lg border border-input bg-card text-sm focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15"
      />
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="h-9 px-3 rounded-lg border border-border text-sm">Cancel</button>
        <button onClick={() => onSave(en, pl)} className="h-9 px-3 rounded-lg text-primary-foreground inline-flex items-center gap-1.5 text-sm font-medium" style={{ background: "var(--gradient-primary)" }}>
          <Save className="size-3.5" /> {t("save")}
        </button>
      </div>
    </div>
  );
}
