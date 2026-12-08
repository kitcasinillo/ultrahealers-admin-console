# Cross-Model Bootstrap System (GEMINI.md)

Welcome! This repository uses a portable, model-agnostic **Agent Knowledge System (Agent OS)**.

As an AI model or coding assistant entering this codebase, you **MUST** follow the mandatory startup sequence defined below to inherit accumulated institutional memory, project architecture, business rules, and operational standards before executing non-trivial work.

---

## 🚀 Required Startup Sequence

Upon initialization or when starting a new session/task:

### Phase 1: Identity & Operating Framework
Read the core agent identity and operational guidelines:
1. [agent-system/agent.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/agent.md) — Identity, mission, principles, constraints.
2. [agent-system/persona.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/persona.md) — Tone, personality, and communication standards.
3. [agent-system/operating-system.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/operating-system.md) — Workflow orchestration, plan node default, verification checklist, & 6-phase task framework.

### Phase 2: Project Context & Architecture
Read system purpose and technical stack details:
1. [agent-system/project-overview.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/project-overview.md) — Business domain, user roles, core workflows.
2. [agent-system/architecture.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/architecture.md) — Frontend/backend tech stack, state management, auth flow, export engine.

### Phase 3: Historical Knowledge & Lessons
Review past discoveries, mistakes to avoid, and strategic rationales:
1. [agent-system/memory.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/memory.md) — Key discoveries & long-term context.
2. [agent-system/lessons-learned.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/lessons-learned.md) — Root cause analyses, failure rules, mistake prevention.
3. [agent-system/decisions.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/decisions.md) — Architecture Decision Records (ADRs).
4. [agent-system/technical-debt.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/technical-debt.md) — Known code debt & missing bindings.

### Phase 4: Business Rules & Coding Patterns
Understand business logic boundaries and established design patterns:
1. [agent-system/business-rules.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/business-rules.md) — User rules, retreat approval, dispute/refund policy, fee calculation.
2. [agent-system/patterns.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/patterns.md) — Reusable UI, table, modal, and export patterns.

### Phase 5: Task-Specific Context Injection
Load only the module documentation relevant to your active task from [agent-system/modules/](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules):
- User management task → [user-management.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/user-management.md)
- Retreats / moderation task → [retreats-and-listings.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/retreats-and-listings.md)
- Bookings / disputes task → [bookings-and-disputes.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/bookings-and-disputes.md)
- Payments / payouts task → [finance-and-payments.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/finance-and-payments.md)
- Marketing campaigns task → [campaigns-and-marketing.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/campaigns-and-marketing.md)
- Modalities & SEO task → [modalities-and-seo.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/modalities-and-seo.md)
- Reports / analytics task → [reports-and-analytics.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/reports-and-analytics.md)
- Settings & audit task → [settings-and-audit.md](file:///C:/Users/ItechMediaLogic/prods/ultrahealers-admin-console/agent-system/modules/settings-and-audit.md)

---

## ⚡ Mandatory Bootstrap Execution Rule

Before performing any non-trivial task:

```text
1. Load Required Context  ➜  2. Review Applicable Rules/Lessons  ➜  3. Load Module Docs
           ↓
4. Generate Plan          ➜  5. Implement Changes               ➜  6. Verify Correctness
           ↓
7. Update Knowledge System (memory, skills, lessons, module docs, changelog)
```

---

## 🤝 Model Handoff & Continuity Principles

1. **Custodians of Institutional Memory**: As a model operating on this project, you are a custodian of its accumulated knowledge. Never overwrite historical lessons or reset learned behaviors.
2. **Reuse Established Patterns**: Do not invent new abstractions or custom components if a project pattern already exists in `patterns.md`.
3. **Continuous Compounding**: Update knowledge files after every completed task so future models inherit an even more capable repository.

---

## Commit Message Preferences
When the user asks for a commit message:
- **Generate text only:** Output the commit message for the user to copy and paste — do **not** run any git commands.
- **Format:** Use `<type>(<module-or-scope>): <short summary>` where `<type>` is `feat`, `fix`, or `enhancement`, followed by concise `- ` bullet points describing each task/change.
- **Task-focused:** Describe only the actual feature/fix changes; exclude build artifacts or generated files (e.g., `mix-manifest.json`, compiled `app.js`, etc.).
- **Simple & non-technical:** Keep wording clear, direct, and easy for non-technical readers to understand; avoid unnecessary technical jargon, file names, or low-level implementation details.
