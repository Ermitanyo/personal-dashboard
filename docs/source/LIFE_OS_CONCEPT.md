# SOURCE DOCUMENT — LIFE OS Project-Specific Instructions (owner-authored)

> Provenance: supplied by the project owner in chat on 2026-12-31, saved verbatim by the AI assistant.
> This is the primary requirements source. Do not edit its content; record interpretations and changes in
> `docs/REQUIREMENTS.md` and `project-management/DECISION_LOG.md`.
> A second owner document, the "LIFE OS — Master Implementation Prompt", restates this concept and adds
> implementation directives; its additional content is summarized in `LIFE_OS_IMPLEMENTATION_DIRECTIVES.md`.

---

# LIFE OS — PROJECT-SPECIFIC INSTRUCTIONS

# 1. PROJECT IDENTITY

Project Name: LIFE OS

Project Type: Personal Productivity and Work Management System

## Purpose

Build a personal application that provides a structured environment for organizing activities, managing projects, maintaining routines, improving skills, scheduling work, and managing focused work sessions.

The application should function as my personal productivity and work command center.

It should help me organize what I need to accomplish, understand what I am currently working on, concentrate on tasks, monitor progress, and maintain continuity.

It should not become an unnecessarily complicated life-administration platform or a complete corporate workforce management replacement.

## Core Philosophy

ONE LIFE. TWO MODES.

Life is the continuous foundation of the system.

Work Mode is an additional layer activated through Clock In and deactivated through Clock Out.

Clocking in does not create a completely separate life or calendar.

Clocking out does not end personal activities, routines, goals, schedules, or events.

The application should maintain one connected personal environment while allowing work-specific information and rules to become active when appropriate.

# 2. CORE SYSTEM MODULES

The application should be organized into the following modules.

## 01. DASHBOARD

The Dashboard is the central workspace.

It should provide an understandable overview of:

- Current date and time.
- Online/offline status.
- Current work status.
- Current session.
- Active task.
- Today's goals.
- Today's routines.
- Today's to-do items.
- Upcoming schedule.
- Focus session controls.
- Progress overview.
- Streaks.
- Music controls.
- Quick notes.

Avoid unnecessary dashboard clutter.

Prioritize current activities, important information, and quick access to frequently used functions.

The dashboard should read information from the underlying modules rather than creating duplicate records.

## 02. TO-DO AND GOAL MANAGEMENT

Build a structured task management system.

The organization should be understandable and recognizable.

The core concepts are:

GOALS → ROUTINES → TO-DO

However, these are distinct concepts and should not be forced into rigid relationships.

### Goals

Goals represent desired outcomes.

Support different goal horizons, such as:

- Daily goals.
- Weekly goals.
- Monthly goals.
- Quarterly goals.
- Yearly goals.
- Long-term goals.

Goals should describe something I want to achieve rather than simply being another checklist item.

Examples:

- Understand database fundamentals.
- Improve programming skills.
- Learn a new technology.
- Complete a research project.
- Finish a software feature.

Support descriptions, progress, milestones, priorities, target dates, and related activities.

### Routines

Routines represent recurring practices.

They should support:

- Daily routines.
- Weekly routines.
- Monthly routines.
- Custom schedules.
- Recurring skill-development practices.
- Scheduled learning activities.
- Repeated exercises.
- Review and reflection routines.

Routines should support meaningful progress rather than simply recording whether something was checked.

Examples:

- Practice programming fundamentals.
- Study a new technical concept.
- Review previously learned material.
- Practice writing.
- Exercise a particular skill.
- Conduct regular research.

Allow routines to be associated with relevant goals.

Generate individual routine occurrences and preserve their history.

### To-Do

To-do items represent actionable activities.

They should support:

- One-time tasks.
- Scheduled tasks.
- Recurring task occurrences.
- Priorities.
- Deadlines.
- Descriptions.
- Categories.
- Projects.
- Goal associations.
- Optional routine associations.
- Dependencies.
- Completion status.

Allow tasks to exist independently.

Do not require every task to have a goal or routine.

### Organization

Evaluate an appropriate category and hierarchy system.

The purpose is to provide clear organization without introducing unnecessary layers.

The structure must remain easy to understand, navigate, and maintain.

## 03. SESSION CENTER

The Session Center manages focused work and recovery.

Two primary session types:

### FOCUS

A dedicated period for concentrated work.

### RESET

A recovery period intended to let the mind rest before beginning another Focus session.

Support:

- Configurable durations.
- Manual session start.
- Pause and resume.
- Session completion.
- Session history.
- Session statistics.
- Associated tasks.
- Associated projects.
- Custom durations.
- Optional automatic cycling.

The durations should be configurable rather than permanently fixed.

### Pomodoro and Learning-Oriented Session Design

Investigate the study and work-session approach associated with Justin Sung.

Do not automatically implement a conventional fixed 25-minute/5-minute Pomodoro system and label it as the Justin Sung approach.

Research the referenced approach, explain its principles, compare its suitability with conventional Pomodoro, and propose an adaptable session configuration.

The resulting design should prioritize effective concentration, appropriate recovery, and sustainable work.

## 04. CORPORATE AND PERSONAL SCHEDULE

The schedule should be unified.

It must support:

### Personal Schedule

- Personal routines.
- Appointments.
- Events.
- Birthdays.
- Anniversaries.
- Celebrations.
- Important activities.
- Holidays.
- Reminders.

### Work Schedule

- Corporate working hours.
- Scheduled work sessions.
- Corporate breaks.
- Lunch periods.
- Work availability.
- Meetings.
- Work-related events.

### Calendar Views

- Daily view.
- Weekly view.
- Monthly view.
- Yearly view.

Support recurring events, custom reminders, event descriptions, and categories.

Holiday calendars should support a configurable country or region and reliable holiday data.

Personal and corporate schedules must remain part of the same continuous calendar.

Do not allow corporate synchronization to silently overwrite personal events.

## 05. CORPORATE INTEGRATIONS

Investigate possible integrations with systems such as:

- Calabrio.
- NICE.

Do not assume that suitable APIs or integration permissions are available.

Before implementing integrations, investigate:

- Official API documentation.
- Supported endpoints.
- Authentication requirements.
- Licensing.
- Employer permissions.
- Data access restrictions.
- Synchronization limitations.
- Privacy and security implications.

Design the schedule to function independently without corporate integrations.

If an official integration is unavailable, evaluate appropriate alternatives such as manual schedule configuration or supported calendar imports.

Never represent locally recorded clock-in information as verified corporate attendance.

## 06. WORKSPACE AND APPLICATION LAUNCHER

Provide organized access to different working environments.

Examples:

- Coding.
- Writing.
- Animation.
- Design.
- Research.
- Other creative and technical activities.

Evaluate whether these should initially be project launchers, shortcuts, or integrated application modules.

Do not assume LIFE OS must recreate complete code editors, writing applications, or animation software.

The goal is to provide one organized environment from which I can access the tools and projects I use.

## 07. MUSIC

Provide music controls and appropriate music categories.

Possible categories:

- Focus music.
- Reset music.
- Work music.
- Personal music.

Evaluate suitable music integrations and their technical limitations.

Keep music controls accessible without allowing them to distract from the main task.

## 08. PROGRESS TRACKER AND STREAKS

Track meaningful progress across:

- Goals.
- Routine consistency.
- Task completion.
- Skill development.
- Focus duration.
- Work sessions.
- Completed projects.
- Historical activity.

Support daily, weekly, monthly, and yearly summaries.

### Streaks

Include a streak system, particularly for recurring routines and skill-development practices.

A streak should be based on defined routine completion rules.

Account for:

- Scheduled rest days.
- Skipped occurrences.
- Paused routines.
- Missed activities.
- Routine schedule changes.

Do not treat every incomplete activity as a broken streak.

Make streak rules understandable and configurable.

Avoid gamification that encourages unhealthy or unrealistic behavior.

## 09. NOTEPAD AND DESCRIPTIONS

Provide support for:

- Quick notes.
- Task descriptions.
- Goal descriptions.
- Routine descriptions.
- Project notes.
- Ideas.
- Journal entries.
- Research notes.
- General information.

Allow notes to be associated with relevant tasks, routines, goals, or projects when appropriate.

## 10. CLOCK

Provide a visible clock and date.

The clock should work consistently with:

- The user's timezone.
- The unified calendar.
- Scheduled events.
- Work schedules.
- Focus sessions.
- Reset sessions.
- Clock-in and clock-out records.

Use reliable timestamp handling and prevent conflicting or duplicate time records.

# 3. STATUS ARCHITECTURE

The status system is an important part of LIFE OS.

Do not treat all statuses as one flat status field.

Maintain separate but coordinated status dimensions.

## A. APPLICATION PRESENCE

- ONLINE
- OFFLINE

This describes the application's or user's presence state.

It must not automatically determine work attendance.

## B. WORK STATUS

Work status should follow this structure:

NOT CLOCKED IN

CLOCKED IN
    AVAILABLE / READY
        NO SESSION
        FOCUS SESSION
        RESET SESSION
        PAUSED SESSION

    CORPORATE BREAK

    LUNCH

CLOCKED OUT

Clock In activates Work Mode.

Clock Out deactivates Work Mode.

While Clocked In, the application should identify whether I am available, focusing, resetting, taking a corporate break, or having lunch.

Outside Clock In and Clock Out, the personal schedule and activities remain accessible.

## C. SESSION STATUS

Maintain separate session information:

- NO SESSION
- FOCUS
- RESET
- PAUSED

The active session must be associated with the appropriate work state.

Do not confuse a paused Focus session with a corporate break.

Do not confuse a Reset session with an official corporate break or lunch period.

# 4. CORPORATE BREAK AND POMODORO COORDINATION

The corporate schedule and the Focus/Reset system must work together.

Corporate breaks and lunch periods have priority over personal Pomodoro breaks.

Important rule:

If a Focus session ends at the same time that a scheduled corporate break or lunch begins, transition directly to the corporate break or lunch.

Do not start a separate Reset session.

The purpose of Reset is to let the mind recover before beginning another Focus session.

A scheduled corporate break already serves as the required recovery period.

Additional rules:

- Focus sessions must not continue through scheduled corporate breaks or lunch.
- Do not create overlapping or duplicate break records.
- Corporate break and lunch periods must be distinguishable from personal Reset sessions.
- After a corporate break ends, return to the appropriate Available / Ready state.
- After lunch ends, return to the appropriate Available / Ready state.
- If automatic Focus/Reset cycling is enabled, resume the next Focus session only when appropriate.
- Clock Out terminates the active work session.
- Preserve session history and attendance history.

Design an explicit state-transition system.

Create a transition table covering normal operation, scheduled breaks, lunch, manual pauses, session completion, clock-out, unexpected interruption, and overlapping schedule events.

Identify unresolved behavior and present recommendations instead of silently inventing rules.

# 5. FOCUS INTERFACE AND MINI SESSION WINDOW

Include two ways to interact with the current Focus session.

### A. Full Focus Screen

A distraction-free screen that prioritizes:

- Active task.
- Focus timer.
- Session status.
- Progress.
- Essential controls.
- Music controls, when appropriate.

Reduce unnecessary navigation and visual distractions.

### B. Mini Focus Interface

Provide a compact session interface that remains accessible while navigating other application screens.

The goal is similar to a video platform's mini-player.

It should allow me to continue using the application while retaining visibility and control over the active session.

Evaluate platform capabilities for:

- Compact floating windows.
- Minimized session controls.
- Always-on-top behavior where supported.
- Navigation without losing the session.
- Returning to the full Focus screen.

Do not promise operating-system capabilities that the selected technology cannot provide.

The active timer must not reset or lose its session state when switching screens.

# 6. SYSTEM ARCHITECTURE

Design the application using a maintainable architecture.

Prioritize:

- Modular components.
- Shared data foundation.
- Clear separation of interface, business logic, and persistence.
- Centralized time management.
- Centralized status transitions.
- Explicit scheduling rules.
- Consistent session management.
- Reusable components.
- Appropriate typing.
- Testable services.
- Secure data handling.

The Dashboard should display information from the underlying modules rather than maintaining duplicate information.

Do not duplicate scheduling, status, or session rules across multiple interface components.

Do not finalize the technology stack before assessing the project requirements and suitable alternatives.

# 7. USER EXPERIENCE PRINCIPLES

The application should be:

- Organized.
- Recognizable.
- Understandable.
- Intuitive.
- Visually consistent.
- Customizable.
- Efficient to navigate.
- Suitable for extended desktop use.

Prioritize clear hierarchy and information organization.

Avoid unnecessary dashboard clutter.

Use clear visual distinctions between personal activities, work activities, sessions, and breaks.

Make active work status and session information easy to recognize.

Do not add features merely because they are common in other productivity applications.

Every feature must serve the purpose of organizing work, improving focus, supporting progress, or maintaining continuity.

# 8. DEVELOPMENT PRIORITIES

Evaluate and propose an appropriate phased roadmap.

Use the following as an initial planning reference, not a finalized implementation order.

### Phase 1 — Foundation

- Application setup.
- Core architecture.
- Dashboard.
- Clock.
- Application presence.
- Work status.
- Clock In and Clock Out.
- Basic task management.
- Notes.
- Initial unified schedule.

### Phase 2 — Focus Engine

- Focus sessions.
- Reset sessions.
- Session history.
- Corporate break coordination.
- Lunch coordination.
- Music controls.
- Mini Focus interface.

### Phase 3 — Productivity Management

- Goals.
- Routines.
- To-do hierarchy.
- Skill-development routines.
- Streaks.
- Progress tracking.
- Historical summaries.

### Phase 4 — Workspace

- Coding workspace access.
- Writing workspace access.
- Animation and design workspace access.
- Project launchers.
- Full Focus interface improvements.

### Phase 5 — Integrations and Advanced Features

- Corporate schedule integrations.
- Calendar synchronization.
- Holiday calendar.
- Advanced analytics.
- Reports.
- Additional automation.

Evaluate feature dependencies before confirming the roadmap.

# 9. DOCUMENTATION REQUIREMENTS

Maintain appropriate documentation:

docs/
    PROJECT_BLUEPRINT.md
    PRODUCT_REQUIREMENTS.md
    SYSTEM_ARCHITECTURE.md
    DATABASE_SCHEMA.md
    FEATURE_SPECIFICATIONS.md
    BUSINESS_RULES.md
    UI_UX_GUIDELINES.md
    STATUS_STATE_MODEL.md
    SCHEDULING_RULES.md
    INTEGRATION_SPECIFICATIONS.md

project-management/
    MASTER_TASK_LIST.md
    MASTER_PROJECT_TRACKER.md
    QA_TRACKER.md
    RECOMMENDATIONS.md
    DECISION_LOG.md
    KNOWN_ISSUES.md
    NEXT_STEPS.md
    DEVELOPMENT_LOG.md

Keep documentation synchronized with actual functionality.

# 10. INITIAL PROJECT ASSIGNMENT

Your first task is to understand and evaluate the complete LIFE OS concept.

Do not immediately build the entire application.

First:

1. Review all available project materials.
2. Identify established requirements and unresolved ideas.
3. Evaluate the module structure.
4. Design the status architecture.
5. Design the Focus/Reset and corporate break transition rules.
6. Evaluate the Goals, Routines, and To-Do data model.
7. Evaluate the unified personal and corporate scheduling structure.
8. Assess the full-screen and mini Focus interfaces.
9. Investigate potential Calabrio and NICE integrations when relevant.
10. Recommend a suitable technology stack.
11. Propose a maintainable system architecture.
12. Establish a phased development roadmap.
13. Identify risks, dependencies, and missing requirements.
14. Propose the documentation and project-management structure.

Present the findings, recommended architecture, and initial implementation plan.

Explain significant technical decisions.

Wait for review before major implementation or architectural changes.

# ULTIMATE OBJECTIVE

Build LIFE OS as a personal productivity and work environment that gives me structure, supports focused activities, organizes projects and routines, coordinates personal and corporate schedules, and helps me monitor meaningful progress.

ONE LIFE. TWO MODES.

Life remains the foundation.

Clock In activates the work layer.

Clock Out deactivates the work layer.

All information should remain connected, organized, understandable, and maintainable.
