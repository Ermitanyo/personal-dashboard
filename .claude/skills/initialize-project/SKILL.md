---
name: initialize-project
description: Assess a new project brief and build only the project-specific instructions, workstreams, documentation, and roadmap that the project actually needs.
---

# Initialize Project

## Objective
Turn the blank universal template into a tailored project environment. Do not assume the project is only software or only research. It may involve any combination of software, hardware, research, data/AI, experiments, integrations, creative technical work, or disciplines not listed here.

## Step 1 — Inspect before writing
1. Read `PROJECT_BRIEF.md`, root `CLAUDE.md`, and `README_FIRST.md`.
2. Inspect the existing folder and repository. Identify pre-existing code, documentation, data, designs, components, prototypes, and Git state where relevant.
3. Do not overwrite user-authored content. If the folder is not actually a blank template, adapt carefully and report what you found.
4. If the brief is almost empty, ask the smallest number of essential questions. Otherwise proceed with a best-effort assessment.

## Step 2 — Classify the project
Determine:
- Primary outcome: investigate, explain, design, build, prototype, deploy, publish, manufacture, or a combination.
- Disciplines required.
- Technical domains and target environment.
- Whether research is a main deliverable, supporting activity, or unnecessary.
- Whether implementation is software, hardware, firmware, data/AI, physical, or combined.
- Whether integration between workstreams is required.
- Risk, safety, privacy, ethical, regulatory, budget, access, and time constraints.

Possible domains include but are not limited to:
- Web, mobile, desktop, backend, APIs, cloud, DevOps, cybersecurity, automation.
- AI/ML, data engineering, analytics, computer vision, embedded AI.
- Electronics, circuits, microcontrollers, firmware, IoT, robotics, sensors, mechanical systems, prototyping.
- Academic/independent research, literature review, empirical study, experiments, technical evaluation.
- Human-computer interaction, UI/UX, accessibility, technical writing, creative technology.

Do not force the project into a category when a better classification exists. A project may activate multiple specializations.

## Step 3 — Create the project profile
Populate `PROJECT_PROFILE.md` and `docs/PROJECT_OVERVIEW.md` with:
- Confirmed facts from the brief or existing materials.
- Proposed interpretation of the project.
- Initial scope and exclusions.
- Deliverables and success criteria.
- Active disciplines/workstreams.
- Assumptions and unresolved decisions.
- Constraints and risks.
- Initial priorities.

Clearly distinguish owner-confirmed information from AI-proposed assumptions and recommendations.

## Step 4 — Build the specialization
Read only the relevant guides under `templates/specializations/`.
Use them as guidance, not rigid checklists. Generate project-specific instructions in `.claude/rules/` or `docs/` as appropriate. Do not simply copy every specialization file into the project.

Examples:
- Software project: define relevant platform (web/mobile/desktop/backend/etc.), architecture, interfaces, data, security, deployment, maintenance, and software testing standards.
- Research project: define questions, objectives, source strategy, methodology, data/analysis approach, limitations, ethics, citation expectations, and research QA.
- Hardware/embedded project: define physical/electrical requirements, system boundaries, components/BOM, schematics or CAD where applicable, firmware/software interfaces, prototyping, test equipment, safety, and validation. Do not invent component specifications.
- Data/AI project: define data provenance, permissions, quality, baselines, evaluation metrics, reproducibility, model/system constraints, and deployment if applicable.
- Integrated project: establish separate workstreams and traceability between research questions, system requirements, design, implementation, experiments, and evidence.

If the project requires a domain not covered by the guides, create a fitting specialization based on actual requirements and credible sources. Do not pretend the supplied guides are exhaustive.

## Step 5 — Create only relevant documentation
Keep the universal project-management files. Tailor or create only relevant technical and research documents.

Examples (select as needed):
- Software: requirements, architecture, data model, API/interface specification, UI/UX, threat/security considerations, deployment, test plan.
- Research: research questions, literature/source register, methodology, data management, analysis plan, findings, limitations.
- Hardware: system requirements, system block diagram, component/BOM register, schematic/CAD references, firmware interfaces, prototype log, test and safety plan.
- Data/AI: dataset register, data dictionary, experiment log, model cards or evaluation reports, reproducibility records.
- Integration: traceability matrix, interface control document, integration test plan.

Create `docs/WORKSTREAM_MAP.md`, `docs/REQUIREMENTS.md`, `docs/PROJECT_DESIGN.md`, and `docs/VALIDATION_PLAN.md` in a form suited to the project. Rename or split them if the project's disciplines require clearer records.

## Step 6 — Establish project controls
Populate:
- `project-management/MASTER_TRACKER.md`
- `project-management/TASK_BOARD.md`
- `project-management/DECISION_LOG.md`
- `project-management/RECOMMENDATIONS.md`
- `project-management/RISKS_AND_ISSUES.md`
- `project-management/QA_AND_EVIDENCE.md`
- `project-management/NEXT_STEPS.md`

Create a realistic initial task breakdown with dependencies and acceptance criteria. Do not pretend the project has made progress that has not happened.

## Step 7 — Update project-specific instructions
Keep root `CLAUDE.md` concise. Add a short project-specific section or pointers to generated rules. Put detailed specialist guidance in focused files under `.claude/rules/` or reference documents. Do not duplicate the entire project profile in `CLAUDE.md`.

Update `PROJECT_PROFILE.md` with exact paths to the active rules and specializations.

## Step 8 — Review and report before major work
Present:
1. Your understanding of the project.
2. Classification and active workstreams.
3. Why these specializations apply.
4. Files and instructions created or modified.
5. Proposed scope and assumptions.
6. Key technical/research/hardware decisions still open.
7. Risks and dependencies.
8. Initial roadmap and highest-priority tasks.
9. What needs the owner's approval.

Do not begin major implementation, data collection, purchasing, fabrication, deployment, destructive operations, or changes to approved scope during initialization. Small, harmless organization of the template is allowed.

## Ongoing rule
The project may evolve. If new information changes its nature, use `/adapt-project` to reassess active workstreams and add or retire specializations without losing decision history or evidence.
