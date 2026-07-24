// Structured onboarding surveys — bilingual (PL primary, EN fallback).
// Supports conditional visibility via `showIf(answers) => boolean`.

export type QType = "single" | "multi" | "scale" | "text";

export interface SurveyQuestion {
  id: string;
  type: QType;
  label: { pl: string; en: string };
  help?: { pl: string; en: string };
  options?: { value: string; label: { pl: string; en: string } }[];
  maxSelect?: number;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: { pl: string; en: string };
  scaleMaxLabel?: { pl: string; en: string };
  section?: { pl: string; en: string };
  showIf?: (a: Record<string, unknown>) => boolean;
  // For alerts / report
  alertIf?: (v: unknown) => boolean;
}

export interface SurveyDef {
  key: "week1_full" | "mid_probation";
  title: { pl: string; en: string };
  intro: { pl: string; en: string };
  questions: SurveyQuestion[];
}

const T = (pl: string, en: string) => ({ pl, en });

// ─────────────────────────────────────────────────────────────────────
// STEP 1 — after first week
// ─────────────────────────────────────────────────────────────────────
export const week1Full: SurveyDef = {
  key: "week1_full",
  title: T("Etap 1 — po pierwszym tygodniu", "Stage 1 — after first week"),
  intro: T(
    "Krótka ankieta pomagająca nam ulepszyć Twój onboarding.",
    "A short survey to help us improve your onboarding.",
  ),
  questions: [
    {
      id: "q1_tools_ready",
      type: "single",
      section: T("A. Stanowisko pracy i narzędzia", "A. Workstation & tools"),
      label: T(
        "Czy w Twoim pierwszym tygodniu miałeś/aś wszystko, czego potrzebowałeś/aś do pracy?",
        "In your first week, did you have everything you needed to work?",
      ),
      options: [
        { value: "yes", label: T("Tak, wszystko działało", "Yes, everything worked") },
        { value: "partial", label: T("Raczej tak, ale kilka rzeczy było niegotowych", "Mostly, but a few things weren't ready") },
        { value: "no", label: T("Nie, brakowało kluczowych rzeczy", "No, key things were missing") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q2_tools_missing",
      type: "text",
      label: T(
        "Jeśli czegoś brakowało — napisz co konkretnie (dostęp, sprzęt, uprawnienia…):",
        "If something was missing — tell us what (access, hardware, permissions…):",
      ),
      showIf: (a) => a.q1_tools_ready === "no" || a.q1_tools_ready === "partial",
    },
    {
      id: "q3_training_clarity",
      type: "scale",
      label: T("Jak oceniasz przejrzystość szkoleń onboardingowych?", "How clear were the onboarding trainings?"),
      scaleMin: 1,
      scaleMax: 5,
      scaleMinLabel: T("całkowicie niezrozumiałe", "totally unclear"),
      scaleMaxLabel: T("idealnie zrozumiałe", "perfectly clear"),
      alertIf: (v) => typeof v === "number" && v <= 2,
    },
    {
      id: "q4_training_improve",
      type: "text",
      label: T("Co moglibyśmy zmienić w pierwszych szkoleniach?", "What could we change in the first trainings?"),
      showIf: (a) => typeof a.q3_training_clarity === "number" && (a.q3_training_clarity as number) <= 3,
    },
    {
      id: "q5_duties_clear",
      type: "single",
      section: T("B. Zakres obowiązków", "B. Responsibilities"),
      label: T("Czy rozumiesz swoje główne obowiązki na tym stanowisku?", "Do you understand your main duties?"),
      options: [
        { value: "yes", label: T("Tak, jasno je widzę", "Yes, very clear") },
        { value: "partial", label: T("Ogólnie tak, brakuje szczegółów", "Roughly, but details are missing") },
        { value: "no", label: T("Nie, zakres nadal jest niejasny", "No, still unclear") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q6_first_tasks",
      type: "single",
      label: T("Czy otrzymałeś/aś pierwsze konkretne zadania?", "Did you receive concrete first tasks?"),
      options: [
        { value: "yes", label: T("Tak, jasno określone", "Yes, well-defined") },
        { value: "vague", label: T("Tak, ale były zbyt ogólne", "Yes, but too vague") },
        { value: "no", label: T("Nie, czekałem/łam większość tygodnia", "No, I waited most of the week") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q7_who_to_ask",
      type: "single",
      label: T("Gdy napotkałeś/aś trudność — wiedziałeś/aś, do kogo się zwrócić?", "When stuck, did you know who to ask?"),
      options: [
        { value: "yes", label: T("Tak, miałem/łam wyznaczoną osobę", "Yes, had a designated person") },
        { value: "partial", label: T("Raczej tak, czasem nie byłem/łam pewny/a", "Mostly, sometimes unsure") },
        { value: "no", label: T("Nie, często nie wiedziałem/łam", "No, often didn't know") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q8_welcome",
      type: "single",
      section: T("C. Relacje i wsparcie", "C. Relations & support"),
      label: T("Czy czujesz się mile widziany/a w zespole?", "Do you feel welcome in the team?"),
      options: [
        { value: "yes", label: T("Tak", "Yes") },
        { value: "partial", label: T("Raczej tak", "Mostly") },
        { value: "no", label: T("Nie", "No") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q9_team_time",
      type: "single",
      label: T("Czy ktoś z zespołu poświęcił Ci wystarczająco czasu?", "Did someone from the team spend enough time with you?"),
      options: [
        { value: "yes", label: T("Tak, czułem/łam wsparcie", "Yes, I felt supported") },
        { value: "partial", label: T("Średnio — bywało różnie", "Average — varied") },
        { value: "no", label: T("Nie, byłem/łam pozostawiony/a sam/a", "No, mostly left alone") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q10_comm_rules",
      type: "single",
      section: T("D. Komunikacja i oczekiwania", "D. Communication & expectations"),
      label: T("Czy jasne są dla Ciebie zasady komunikacji w firmie?", "Are the company's communication rules clear?"),
      options: [
        { value: "yes", label: T("Tak", "Yes") },
        { value: "partial", label: T("Raczej tak", "Mostly") },
        { value: "no", label: T("Nie, mam wątpliwości", "No, I have doubts") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q11_expectations",
      type: "single",
      label: T("Czy wiesz, czego się od Ciebie oczekuje w nadchodzących tygodniach?", "Do you know what's expected of you in the coming weeks?"),
      options: [
        { value: "yes", label: T("Tak, mam jasny obraz", "Yes, clear picture") },
        { value: "partial", label: T("Ogólny zarys, brak celów mierzalnych", "Rough outline, no measurable goals") },
        { value: "no", label: T("Nie mam żadnego planu", "No plan at all") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "q12_open",
      type: "text",
      section: T("E. Otwarte", "E. Open"),
      label: T("Co moglibyśmy zrobić lepiej w kolejnym tygodniu?", "What could we do better next week?"),
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────
// STEP 2 — mid-probation
// ─────────────────────────────────────────────────────────────────────
export const midProbation: SurveyDef = {
  key: "mid_probation",
  title: T("Etap 2 — połowa okresu próbnego", "Stage 2 — mid-probation"),
  intro: T(
    "Wypełniana po upływie połowy okresu próbnego.",
    "To be filled in the middle of your probation period.",
  ),
  questions: [
    {
      id: "m1_goals",
      type: "single",
      section: T("A. Realizacja zadań", "A. Delivery"),
      label: T("Czy masz jasno określone cele na okres próbny?", "Do you have clearly defined probation goals?"),
      options: [
        { value: "yes", label: T("Tak, spisane i mierzalne", "Yes, written and measurable") },
        { value: "vague", label: T("Ogólne, ale nie mierzalne", "General, not measurable") },
        { value: "no", label: T("Nie mam żadnych celów", "No goals set") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "m2_progress",
      type: "scale",
      label: T("Jak oceniasz swoje postępy w stosunku do oczekiwań?", "How do you rate your progress vs. expectations?"),
      scaleMin: 1, scaleMax: 5,
      scaleMinLabel: T("daleko w tyle", "far behind"),
      scaleMaxLabel: T("na idealnym torze", "right on track"),
      alertIf: (v) => typeof v === "number" && v <= 2,
    },
    {
      id: "m3_progress_gap",
      type: "text",
      label: T("W czym konkretnie czujesz odstępstwo?", "Where specifically do you feel behind?"),
      showIf: (a) => typeof a.m2_progress === "number" && (a.m2_progress as number) <= 3,
    },
    {
      id: "m4_overload",
      type: "single",
      label: T("Czy zdarzało się przeciążenie obowiązkami?", "Have you felt overloaded?"),
      options: [
        { value: "no", label: T("Nie, stabilne obciążenie", "No, stable workload") },
        { value: "sometimes", label: T("Zdarzało się, ale do ogarnięcia", "Sometimes, manageable") },
        { value: "often", label: T("Tak, często przytłoczony/a", "Yes, often overwhelmed") },
      ],
      alertIf: (v) => v === "often",
    },
    {
      id: "m5_overload_reasons",
      type: "multi",
      label: T("Główna przyczyna przeciążenia (max 2)", "Main reason for overload (max 2)"),
      maxSelect: 2,
      options: [
        { value: "count", label: T("Liczba zadań", "Number of tasks") },
        { value: "complexity", label: T("Złożoność zadań", "Task complexity") },
        { value: "deadlines", label: T("Zbyt krótkie terminy", "Deadlines too short") },
        { value: "delegation", label: T("Brak delegowania", "No delegation") },
        { value: "other", label: T("Inne", "Other") },
      ],
      showIf: (a) => a.m4_overload === "sometimes" || a.m4_overload === "often",
    },
    {
      id: "m6_feedback_freq",
      type: "single",
      section: T("B. Wsparcie i rozwój", "B. Support & growth"),
      label: T("Czy otrzymujesz regularny feedback od przełożonego?", "Do you receive regular feedback from your manager?"),
      options: [
        { value: "weekly", label: T("Tak, co najmniej raz w tygodniu", "Yes, at least weekly") },
        { value: "rare", label: T("Sporadycznie", "Occasionally") },
        { value: "none", label: T("Prawie wcale", "Almost never") },
      ],
      alertIf: (v) => v === "none",
    },
    {
      id: "m7_help_person",
      type: "single",
      label: T("Czy masz kogoś, kto pomaga rozwiązać trudniejsze problemy?", "Do you have someone to help with tough problems?"),
      options: [
        { value: "yes", label: T("Tak, zawsze mam do kogo", "Yes, always someone available") },
        { value: "busy", label: T("Mam, ale często zajęci", "Yes, but often busy") },
        { value: "no", label: T("Brak wyznaczonej osoby", "No designated person") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "m8_growth",
      type: "single",
      label: T("Czy czujesz, że rozwijasz się w tej roli?", "Do you feel you're growing in this role?"),
      options: [
        { value: "yes", label: T("Tak, widzę postępy", "Yes, seeing progress") },
        { value: "more_training", label: T("Raczej tak, chciałbym więcej szkoleń", "Mostly, want more training") },
        { value: "no", label: T("Nie, robię to samo od początku", "No, doing the same since day one") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "m9_motivation",
      type: "scale",
      section: T("C. Motywacja i dopasowanie", "C. Motivation & fit"),
      label: T("Jak oceniasz swoją motywację ostatnio?", "How do you rate your recent motivation?"),
      scaleMin: 1, scaleMax: 5,
      scaleMinLabel: T("bardzo niska", "very low"),
      scaleMaxLabel: T("bardzo wysoka", "very high"),
      alertIf: (v) => typeof v === "number" && v <= 2,
    },
    {
      id: "m10_reality",
      type: "single",
      label: T("Czy Twoje oczekiwania wobec pracy zgadzają się z rzeczywistością?", "Do your expectations match reality?"),
      options: [
        { value: "yes", label: T("Tak, wszystko zgodne", "Yes, all aligned") },
        { value: "minor", label: T("Drobne różnice", "Minor differences") },
        { value: "major", label: T("Znaczne różnice", "Major differences") },
      ],
      alertIf: (v) => v === "major",
    },
    {
      id: "m11_reality_diff",
      type: "text",
      label: T("Co było inne niż oczekiwałeś/aś?", "What was different than expected?"),
      showIf: (a) => a.m10_reality === "minor" || a.m10_reality === "major",
    },
    {
      id: "m12_comm",
      type: "scale",
      section: T("D. Komunikacja", "D. Communication"),
      label: T("Efektywność komunikacji w zespole", "Team communication effectiveness"),
      scaleMin: 1, scaleMax: 5,
      scaleMinLabel: T("bardzo nieefektywna", "very ineffective"),
      scaleMaxLabel: T("bardzo efektywna", "very effective"),
      alertIf: (v) => typeof v === "number" && v <= 2,
    },
    {
      id: "m13_comm_help",
      type: "text",
      label: T("Co by Ci pomogło w komunikacji?", "What would help your communication?"),
      showIf: (a) => typeof a.m12_comm === "number" && (a.m12_comm as number) <= 3,
    },
    {
      id: "m14_cross_team",
      type: "single",
      label: T("Kontakt z osobami spoza zespołu, z którymi współpracujesz?", "Contact with people outside your team you'll work with?"),
      options: [
        { value: "yes", label: T("Tak, poznałem/łam ich", "Yes, met them") },
        { value: "partial", label: T("Częściowo, tylko niektórych", "Partially, only some") },
        { value: "no", label: T("Nie, nie mam pojęcia z kim", "No idea who else I'll work with") },
      ],
      alertIf: (v) => v === "no",
    },
    {
      id: "m15_blockers",
      type: "multi",
      section: T("E. Konstruktywne", "E. Constructive"),
      label: T("Co przeszkadza Ci osiągać lepsze wyniki? (max 3)", "What blocks better results? (max 3)"),
      maxSelect: 3,
      options: [
        { value: "tools", label: T("Brak narzędzi / dostępu", "Missing tools / access") },
        { value: "priorities", label: T("Niejasne priorytety", "Unclear priorities") },
        { value: "time", label: T("Za mało czasu", "Not enough time") },
        { value: "approvals", label: T("Brak decyzyjności / zgód", "Lack of decisions / approvals") },
        { value: "feedback", label: T("Za mało informacji zwrotnej", "Too little feedback") },
        { value: "team_comm", label: T("Problemy z komunikacją w zespole", "Team communication issues") },
        { value: "other", label: T("Inne", "Other") },
      ],
    },
    {
      id: "m16_satisfaction",
      type: "text",
      label: T("Co daje Ci najwięcej satysfakcji w tej pracy?", "What gives you most satisfaction here?"),
    },
    {
      id: "m17_help_success",
      type: "text",
      label: T("Co powinniśmy (HR / przełożony / zespół) zrobić, aby zwiększyć Twoje szanse na sukces?", "What should we (HR / manager / team) do to boost your chances of success?"),
    },
  ],
};

export const SURVEYS: SurveyDef[] = [week1Full, midProbation];
