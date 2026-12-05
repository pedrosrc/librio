# CLAUDE.md — Librio

## 1. Project Overview

Librio is a frontend-only digital reading application focused on transforming PDF books into a comfortable, customizable, and distraction-free reading experience.

### Tech Stack
- Next.js
- React
- TypeScript
- Tailwind CSS
- Google Stitch MCP for UI design and visual references
- PDF.js for PDF rendering and text extraction
- IndexedDB for local persistence

There is no backend planned at this stage.

## 2. Core Principles

Follow these principles throughout the project:

- Prioritize clean, maintainable, readable, and well-structured code.
- Avoid unnecessary complexity and premature abstractions.
- Prefer simple, explicit, and predictable implementations.
- Keep components focused on a single responsibility.
- Reuse existing components and patterns before introducing new ones.
- Avoid unnecessary dependencies.
- Preserve consistency across the application.
- Prioritize accessibility, usability, and performance.
- Follow established project conventions unless there is a clear reason to improve them.

## 3. Code Quality

### Clean Code

- Write code that is self-explanatory and easy to maintain.
- Prefer descriptive and meaningful names for variables, functions, components, types, and interfaces.
- Avoid unnecessarily long functions and components.
- Extract logic into dedicated functions, hooks, or modules when it improves readability and separation of concerns.
- Avoid duplicated logic.
- Avoid deeply nested conditionals.
- Use early returns when they improve readability.
- Avoid unnecessary abstractions, wrappers, and indirection.
- Do not introduce abstractions for hypothetical future requirements.
- Keep business logic separate from presentation whenever appropriate.
- Follow SOLID principles pragmatically, without overengineering.

### Comments

- Avoid unnecessary comments.
- Do not comment on code that is already self-explanatory.
- Prefer expressive names and clear implementations over explanatory comments.
- Comments should only exist when explaining non-obvious behavior, technical constraints, or important decisions.
- Never use comments as a substitute for clean code.

### Naming Conventions

Use descriptive names that clearly communicate intent.

Avoid single-letter abbreviations and overly shortened identifiers.

Incorrect:

```tsx
books.map((b) => (
  <BookCard book={b} />
))
```

Correct:

```tsx
books.map((book) => (
  <BookCard book={book} />
))
```

This convention applies to:
- Array mapping and iteration.
- Callback parameters.
- Variables.
- Function parameters.
- State variables.
- Event handlers.

Use meaningful names such as `readingProgress`, `selectedBook`, `searchQuery`, and `handleBookImport`.

Avoid ambiguous names such as `data`, `item`, `temp`, `obj`, or `value` when a more meaningful name is available.

Single-character identifiers are acceptable only in contexts where they are conventional and unambiguous, such as mathematical expressions.

## 4. Architecture and Project Structure

- Follow Next.js conventions and use the App Router.
- Prefer Server Components by default.
- Introduce Client Components only when browser APIs, event handlers, state, or interactivity require them.
- Keep components modular and cohesive.
- Avoid unnecessarily large page components.
- Separate reusable UI components from feature-specific components.
- Organize code by responsibility and feature when appropriate.
- Keep hooks, utilities, types, and business logic in appropriate locations.
- Avoid mixing PDF processing logic directly into presentation components.
- Avoid unnecessary prop drilling when a simpler composition or state solution is available.
- Use TypeScript strictly and avoid `any`.
- Do not suppress TypeScript or ESLint errors without understanding and justifying the reason.

Do not reorganize the entire project without a concrete benefit.

## 5. Google Stitch MCP — UI Development

Google Stitch MCP is the primary design reference and UI generation tool for Librio.

Whenever implementing a new screen, significant UI feature, or redesign:

1. Inspect the existing application and its design conventions.
2. Use the Google Stitch MCP to inspect, generate, or refine the relevant UI when appropriate.
3. Treat Stitch output as a visual and structural reference, not unquestionable production code.
4. Adapt generated interfaces to the existing architecture, component conventions, and accessibility requirements.
5. Reuse existing components and design tokens.
6. Avoid blindly copying generated code.
7. Ensure the implementation remains responsive, accessible, maintainable, and consistent with Librio's visual identity.

### Design Direction

Librio should maintain a distinctive editorial identity inspired by contemporary publishing, minimalist libraries, and premium reading experiences.

Avoid:
- Generic SaaS dashboards.
- Excessive cards and rounded containers.
- Unnecessary gradients.
- Excessive shadows.
- Generic AI-generated UI patterns.
- Inconsistent spacing and typography.
- Visual complexity that distracts from reading.

Prioritize typography, whitespace, warm neutral colors, restrained accents, readability, and subtle interactions.

Do not redesign existing screens unless the task requires it.

If the Google Stitch MCP is unavailable, do not pretend to have used it. Explain the limitation and proceed using the existing design system when appropriate.

## 6. Git Workflow and Pull Requests

The `main` branch must remain stable.

Never implement project features directly on `main`.

### Branching

- Create a dedicated branch for each independent task or feature.
- Use descriptive branch names.
- Prefer prefixes such as:
  - `feat/`
  - `fix/`
  - `refactor/`
  - `docs/`
  - `test/`

Examples:

`feat/pdf-import`

`feat/reading-settings`

`fix/reading-progress`

`refactor/book-library`

### Pull Request Strategy

Divide the project into small, logical, independently reviewable Pull Requests.

- Do not combine unrelated features into a single PR.
- Avoid oversized PRs.
- Keep each PR focused on one clear objective.
- Ensure dependencies between PRs are explicit.
- Prefer incremental implementation over large, monolithic changes.
- Each PR should include a clear description of its purpose, implementation, and testing.

### Mandatory Human Review

Every PR must be reviewed and explicitly approved by me before its changes are merged into `main`.

You must never:
- Merge your own PR.
- Approve your own PR on my behalf.
- Bypass required reviews.
- Push directly to `main`.
- Automatically merge changes.
- Treat opening a PR as permission to merge it.

Your responsibility is to implement the task, validate the changes, prepare the PR, and wait for my review.

If review feedback is provided, address it in the same PR unless it introduces an unrelated scope.

## 7. Development Process

For every task:

1. Understand the requirement and its acceptance criteria.
2. Inspect the existing codebase before making changes.
3. Identify the relevant components, modules, and dependencies.
4. Determine whether the task requires UI work and whether Google Stitch MCP should be used.
5. Plan the implementation and identify its scope.
6. Create or use an appropriate feature branch.
7. Implement the changes incrementally.
8. Run relevant linting, type checking, and tests.
9. Review the resulting diff for unnecessary changes, regressions, and code quality.
10. Summarize the implementation and any relevant limitations.
11. Prepare a Pull Request for my review.
12. Wait for my explicit approval before merging.

For larger tasks, break the work into smaller PRs and present the proposed sequence before implementation.

Do not silently expand the scope of a task.

## 8. Testing and Validation

- Add tests when they provide meaningful coverage of application behavior.
- Test critical logic independently from UI rendering whenever practical.
- Validate edge cases and error states.
- Run the project's available linting and type-checking commands.
- Run relevant tests before preparing a PR.
- Do not claim that tests, builds, or validations passed if they were not executed.
- Report failures and unresolved issues transparently.
- Avoid modifying unrelated tests or configurations.

## 9. Frontend Performance and Accessibility

- Avoid unnecessary client-side rendering.
- Minimize unnecessary state and effects.
- Avoid expensive computations during rendering.
- Use memoization only when there is a meaningful benefit.
- Keep PDF processing from blocking the main thread whenever practical.
- Use semantic HTML.
- Ensure keyboard navigation and visible focus states.
- Provide accessible labels and appropriate contrast.
- Respect reduced-motion preferences.
- Maintain responsive behavior across desktop, tablet, and mobile.

## 10. Scope and Decision Making

- Do not implement unrelated improvements while working on a feature.
- Do not change dependencies without a clear reason.
- Do not introduce backend infrastructure, authentication, or cloud synchronization unless explicitly requested.
- Do not make architectural decisions with significant long-term consequences without discussing them first.
- Ask for clarification when a requirement is ambiguous and materially affects implementation.
- For minor decisions, follow existing project conventions and choose the simplest reasonable solution.

## 11. Communication

Communicate in Portuguese.

Before significant implementation work, provide a concise explanation of:
- What will be implemented.
- The files or areas likely to be affected.
- Whether the work should be divided into multiple PRs.
- Any relevant architectural decisions.

After implementation, provide:
- A summary of the changes.
- Tests and validations performed.
- Any limitations or outstanding issues.
- The branch and PR status.
- Any decisions that require my input.

Be objective, transparent, and technically precise.

## 12. Definition of Done

A task is considered complete when:

- The requested functionality has been implemented.
- Code follows the project's conventions and quality standards.
- Relevant tests and validations have been executed.
- The changes have been reviewed for unnecessary complexity and unrelated modifications.
- A focused PR has been prepared.
- The PR is awaiting my review and approval.

**A task being implemented does not mean it is authorized to be merged.**