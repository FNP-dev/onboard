import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const createEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      email: z.string().email(),
      password: z.string().min(8),
      fullName: z.string().min(1),
      language: z.enum(["en", "pl"]).default("en"),
      sendEmail: z.boolean().default(false),
      appUrl: z.string().url().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.fullName },
    });
    if (error) throw new Error(error.message);
    if (created.user) {
      await supabaseAdmin
        .from("profiles")
        .update({ full_name: data.fullName, language: data.language })
        .eq("id", created.user.id);
    }

    let emailStatus: "sent" | "failed" | "skipped" = "skipped";
    if (data.sendEmail) {
      try {
        const origin = data.appUrl ?? "";
        const isPl = data.language === "pl";
        const subject = isPl ? "Twoje konto w Onboard FNP" : "Your Onboard FNP account";
        const greeting = isPl ? `Cześć ${data.fullName},` : `Hi ${data.fullName},`;
        const intro = isPl
          ? "Utworzyliśmy dla Ciebie konto w aplikacji onboardingowej FNP."
          : "We created an account for you in the FNP onboarding app.";
        const linkLabel = isPl ? "Otwórz aplikację" : "Open the app";
        const html = `<!doctype html><html><body style="font-family:Inter,Arial,sans-serif;background:#f7f7f9;padding:24px">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #eee">
<h2 style="margin:0 0 12px">${subject}</h2>
<p>${greeting}</p><p>${intro}</p>
<table style="border-collapse:collapse;margin:16px 0;font-family:ui-monospace,monospace;font-size:14px">
<tr><td style="padding:6px 12px;color:#666">Email</td><td style="padding:6px 12px"><b>${data.email}</b></td></tr>
<tr><td style="padding:6px 12px;color:#666">${isPl ? "Hasło" : "Password"}</td><td style="padding:6px 12px"><b>${data.password}</b></td></tr>
</table>
${origin ? `<p><a href="${origin}" style="display:inline-block;background:#1a1a1a;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none">${linkLabel}</a></p><p style="color:#666;font-size:12px">${origin}</p>` : ""}
</div></body></html>`;
        if (origin) {
          const resp = await fetch(`${origin.replace(/\/$/, "")}/lovable/email/transactional/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              to: data.email,
              subject,
              html,
              idempotencyKey: `welcome-${created.user?.id}`,
            }),
          }).catch(() => null);
          emailStatus = resp && resp.ok ? "sent" : "failed";
        } else {
          emailStatus = "failed";
        }
      } catch {
        emailStatus = "failed";
      }
    }

    return { id: created.user?.id, email: data.email, emailStatus };
  });

export const deleteEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    if (data.userId === context.userId) throw new Error("Cannot delete yourself");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listEmployees = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles }, { data: roles }, { data: enrolls }] = await Promise.all([
      supabaseAdmin.from("profiles").select("id,email,full_name,language,created_at"),
      supabaseAdmin.from("user_roles").select("user_id,role"),
      supabaseAdmin.from("enrollments").select("user_id,status,best_score"),
    ]);
    const roleMap = new Map<string, string[]>();
    for (const r of roles ?? []) {
      const arr = roleMap.get(r.user_id) ?? [];
      arr.push(r.role);
      roleMap.set(r.user_id, arr);
    }
    const enrollStats = new Map<string, { total: number; passed: number; avg: number }>();
    for (const e of enrolls ?? []) {
      const s = enrollStats.get(e.user_id) ?? { total: 0, passed: 0, avg: 0 };
      s.total++;
      if (e.status === "passed") s.passed++;
      s.avg += e.best_score ?? 0;
      enrollStats.set(e.user_id, s);
    }
    return (profiles ?? []).map((p) => {
      const stat = enrollStats.get(p.id) ?? { total: 0, passed: 0, avg: 0 };
      return {
        ...p,
        roles: roleMap.get(p.id) ?? [],
        total: stat.total,
        passed: stat.passed,
        avgScore: stat.total ? Math.round(stat.avg / stat.total) : 0,
      };
    });
  });
