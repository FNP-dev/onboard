import { useState, type ReactNode } from "react";
import {
  Info,
  AlertTriangle,
  Lightbulb,
  Pin,
  Check,
  X,
  CheckCircle2,
  XCircle,
  HelpCircle,
} from "lucide-react";

/**
 * Lightweight lesson renderer.
 *
 * Line-based syntax (each line starts with a marker):
 *   ## Heading          -> section heading
 *   ### Sub             -> sub heading
 *   - item              -> bullet list (consecutive lines grouped)
 *   1. step             -> numbered list (consecutive lines grouped)
 *   > text              -> info callout
 *   ! text              -> warning callout
 *   💡 text             -> tip callout
 *   📌 text             -> example callout
 *   ✓ text / ✅ text    -> do (green check)
 *   ✗ text / ❌ text    -> don't (red x)
 *   ?? Q? | a | *right | c   -> inline knowledge check
 *   (blank line)        -> paragraph break
 * Inline: **bold**
 */
export function LessonContent({ text }: { text: string }) {
  const blocks = parse(text);
  return (
    <div className="space-y-4 text-foreground/90 leading-relaxed">
      {blocks.map((b, i) => (
        <Block key={i} block={b} />
      ))}
    </div>
  );
}

type Block =
  | { kind: "h3" | "h4" | "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "callout"; variant: "info" | "warn" | "tip" | "example"; text: string }
  | { kind: "do" | "dont"; text: string }
  | { kind: "quiz"; question: string; options: { text: string; correct: boolean }[] };

function parse(src: string): Block[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;
  const flushList = (marker: RegExp, kind: "ul" | "ol") => {
    const items: string[] = [];
    while (i < lines.length && marker.test(lines[i])) {
      items.push(lines[i].replace(marker, "").trim());
      i++;
    }
    out.push({ kind, items });
  };
  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) { i++; continue; }
    if (line.startsWith("### ")) { out.push({ kind: "h4", text: line.slice(4) }); i++; continue; }
    if (line.startsWith("## ")) { out.push({ kind: "h3", text: line.slice(3) }); i++; continue; }
    if (/^-\s+/.test(line)) { flushList(/^\s*-\s+/, "ul"); continue; }
    if (/^\d+\.\s+/.test(line)) { flushList(/^\s*\d+\.\s+/, "ol"); continue; }
    if (line.startsWith("> ")) { out.push({ kind: "callout", variant: "info", text: line.slice(2) }); i++; continue; }
    if (line.startsWith("! ")) { out.push({ kind: "callout", variant: "warn", text: line.slice(2) }); i++; continue; }
    if (line.startsWith("💡")) { out.push({ kind: "callout", variant: "tip", text: line.replace(/^💡\s*/, "") }); i++; continue; }
    if (line.startsWith("📌")) { out.push({ kind: "callout", variant: "example", text: line.replace(/^📌\s*/, "") }); i++; continue; }
    if (line.startsWith("✅") || line.startsWith("✓")) { out.push({ kind: "do", text: line.replace(/^(✅|✓)\s*/, "") }); i++; continue; }
    if (line.startsWith("❌") || line.startsWith("✗")) { out.push({ kind: "dont", text: line.replace(/^(❌|✗)\s*/, "") }); i++; continue; }
    if (line.startsWith("?? ")) {
      const parts = line.slice(3).split("|").map((p) => p.trim());
      const [q, ...opts] = parts;
      out.push({
        kind: "quiz",
        question: q,
        options: opts.filter(Boolean).map((o) => ({
          text: o.startsWith("*") ? o.slice(1).trim() : o,
          correct: o.startsWith("*"),
        })),
      });
      i++;
      continue;
    }
    // paragraph: consume until blank / marker
    const buf: string[] = [line];
    i++;
    while (i < lines.length) {
      const nxt = lines[i].trim();
      if (!nxt) break;
      if (/^(##|###|-\s|\d+\.\s|>\s|!\s|💡|📌|✅|✓|❌|✗|\?\?\s)/.test(nxt)) break;
      buf.push(nxt);
      i++;
    }
    out.push({ kind: "p", text: buf.join(" ") });
  }
  return out;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i} className="font-semibold text-foreground">{p.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function Block({ block: b }: { block: Block }) {
  if (b.kind === "h3")
    return <h3 className="text-xl font-semibold tracking-tight mt-2 first:mt-0"><Inline text={b.text} /></h3>;
  if (b.kind === "h4")
    return <h4 className="text-base font-semibold tracking-tight mt-1"><Inline text={b.text} /></h4>;
  if (b.kind === "p")
    return <p className="text-[15px]"><Inline text={b.text} /></p>;
  if (b.kind === "ul")
    return (
      <ul className="space-y-1.5">
        {b.items.map((it, i) => (
          <li key={i} className="flex gap-2.5 text-[15px]">
            <span className="mt-2 size-1.5 rounded-full bg-primary shrink-0" />
            <span><Inline text={it} /></span>
          </li>
        ))}
      </ul>
    );
  if (b.kind === "ol")
    return (
      <ol className="space-y-2">
        {b.items.map((it, i) => (
          <li key={i} className="flex gap-3 text-[15px]">
            <span className="shrink-0 size-6 rounded-full text-xs font-semibold text-primary-foreground grid place-items-center" style={{ background: "var(--gradient-primary)" }}>{i + 1}</span>
            <span className="pt-0.5"><Inline text={it} /></span>
          </li>
        ))}
      </ol>
    );
  if (b.kind === "do")
    return (
      <div className="flex items-start gap-2.5 text-[15px]">
        <Check className="size-5 text-success shrink-0 mt-0.5" />
        <span><Inline text={b.text} /></span>
      </div>
    );
  if (b.kind === "dont")
    return (
      <div className="flex items-start gap-2.5 text-[15px]">
        <X className="size-5 text-destructive shrink-0 mt-0.5" />
        <span><Inline text={b.text} /></span>
      </div>
    );
  if (b.kind === "callout") return <Callout variant={b.variant} text={b.text} />;
  if (b.kind === "quiz") return <InlineQuiz question={b.question} options={b.options} />;
  return null;
}

function Callout({ variant, text }: { variant: "info" | "warn" | "tip" | "example"; text: string }) {
  const map = {
    info: { icon: Info, cls: "bg-primary/5 border-primary/20 text-foreground", ic: "text-primary" },
    warn: { icon: AlertTriangle, cls: "bg-destructive/5 border-destructive/20 text-foreground", ic: "text-destructive" },
    tip: { icon: Lightbulb, cls: "bg-accent border-accent-foreground/10 text-accent-foreground", ic: "text-primary" },
    example: { icon: Pin, cls: "bg-muted border-border text-foreground", ic: "text-muted-foreground" },
  } as const;
  const { icon: Icon, cls, ic } = map[variant];
  return (
    <div className={`rounded-xl border p-3.5 flex gap-3 text-[14px] ${cls}`}>
      <Icon className={`size-5 shrink-0 mt-0.5 ${ic}`} />
      <div className="min-w-0"><Inline text={text} /></div>
    </div>
  );
}

function InlineQuiz({ question, options }: { question: string; options: { text: string; correct: boolean }[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5" style={{ boxShadow: "var(--shadow-soft)" }}>
      <div className="flex items-center gap-2 text-xs font-medium text-primary uppercase tracking-wide">
        <HelpCircle className="size-3.5" /> Quick check
      </div>
      <div className="font-medium mt-1.5 text-[15px]"><Inline text={question} /></div>
      <div className="mt-3 grid gap-2">
        {options.map((o, i) => {
          const active = picked === i;
          const revealed = picked !== null;
          const isRight = o.correct;
          const cls = !revealed
            ? "border-border hover:bg-muted/60"
            : isRight
            ? "border-success/40 bg-success/10"
            : active
            ? "border-destructive/40 bg-destructive/10"
            : "border-border opacity-60";
          return (
            <button
              key={i}
              type="button"
              disabled={revealed}
              onClick={() => setPicked(i)}
              className={`text-left flex items-center gap-3 p-3 rounded-xl border transition text-[14px] ${cls}`}
            >
              <span className={`size-6 rounded-full grid place-items-center text-xs font-semibold ${
                revealed && isRight ? "bg-success text-primary-foreground" : revealed && active ? "bg-destructive text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}>
                {revealed ? (isRight ? <CheckCircle2 className="size-4" /> : active ? <XCircle className="size-4" /> : String.fromCharCode(65 + i)) : String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1"><Inline text={o.text} /></span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <button onClick={() => setPicked(null)} className="mt-3 text-xs text-primary font-medium">Try again</button>
      )}
    </div>
  );
}

export default LessonContent;
