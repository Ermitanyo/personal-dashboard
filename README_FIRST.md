# Universal AI Project Template

## What this is

This is one blank project folder that you can copy for every new project. It is designed for projects that may involve technology, but it does not assume in advance what kind of technology or work you will do.

Examples include:
- A website, web application, mobile application, desktop application, API, or backend service.
- Software, programming, automation, AI/ML, data, cybersecurity, cloud, or infrastructure work.
- Hardware, electronics, embedded systems, robotics, IoT, or physical computing.
- Academic research, independent research, literature reviews, experiments, or technical investigations.
- Research combined with software, hardware, or another technical implementation.
- A project that begins as an investigation and later becomes a prototype or product.

## The key idea: general first, specialization after discovery

You do **not** need to choose or fill in a software/research/hardware template before starting.

1. Copy this entire folder.
2. Rename the copy for your project.
3. Write what you currently know in `PROJECT_BRIEF.md`. Plain language is enough. Leave unknown fields blank or write `Not decided`.
4. Open the copied folder as the project workspace in Claude Code.
5. Run `/initialize-project`.
6. Claude should inspect the brief and existing files, classify the project, determine the applicable workstreams, and create the project-specific instructions and documentation that are actually needed.
7. Review the proposed project profile, assumptions, architecture/methodology, and first roadmap before approving major work.

You only need to describe the idea. The initialization workflow is responsible for developing the specialization with you.

## What stays general

- Root `CLAUDE.md`: universal working principles and navigation.
- `.claude/rules/`: general rules about scope, evidence, and project records.
- `project-management/`: shared project controls such as tasks, decisions, risks, QA, and next steps.

## What becomes specialized

After initialization, Claude should generate only the relevant items. Examples:
- Software: requirements, architecture, data model, API/interface design, implementation and software test strategy.
- Research: research questions, literature/source strategy, methodology, data/analysis plan, research QA.
- Hardware/embedded: system requirements, hardware architecture, component/BOM records, firmware/software interfaces, prototype and safety validation.
- Research + implementation: separate research and engineering workstreams plus an integration/traceability process.
- Web/mobile/desktop: platform-specific design, build, testing, deployment, and release requirements based on the actual target.

A project can activate more than one specialization. The list is not exhaustive; Claude must identify other relevant technical disciplines from the brief.

## Useful commands

- `/initialize-project` — first-time assessment and tailored project setup.
- `/project-status` — summarize current status from the actual files and evidence.
- `/resume-project` — understand the latest project state and propose where to continue.
- `/review-project` — audit scope, progress, records, quality, and inconsistencies.
- `/adapt-project` — add or revise workstreams when the project changes direction.

## Important operating rules

- Do not ask me to complete a long questionnaire before helping. Make a best-effort assessment from the brief and ask only essential questions.
- Clearly label assumptions, unknowns, and decisions that need my approval.
- Do not invent a technology stack, research method, hardware design, data, sources, test results, or implementation status.
- Do not create every possible document. Create only what the project needs.
- Do not start large-scale implementation during initialization.
- Keep `CLAUDE.md` concise. Put detailed, occasionally needed procedures in skills and specialized rules.
- Update records when meaningful work is completed. A completed task is not automatically verified.
- The template is a starting point, not a rigid methodology. Adapt it to the actual project.

## Portability

This template is prepared for Claude Code through `CLAUDE.md`, `.claude/rules/`, and `.claude/skills/`. The project brief, documentation, trackers, and prompts are ordinary Markdown and can be used with other AI tools too. For another tool, give it `prompts/INITIALIZE_WITH_ANY_AI.md` and ask it to follow the same folder structure.
