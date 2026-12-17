---
name: ui-patterns
description: "Rules for plans of stories that touch a screen, so they follow the platform's existing patterns instead of inventing interface. Loaded by the planner."
user-invocable: false
---

Apply whenever the story touches a screen.

The most expensive UI mistake is not a lack of creativity: it is a second way to do something the platform already does one way.

1. **Find the reference first:** which existing screen does something similar? Which design-system or Storybook component already exists for it? Write in the plan: "reuses <component> from <path>, same as screen <name>".
2. **One experience:** selecting one or many, opening details, moving, filtering. If the platform has a way, use it. No parallel button columns, drawers or modals.
3. **Vocabulary:** use the glossary's terms, never the ones it lists to avoid. A term missing from the glossary is a question for /skald:grill, not an invention.
4. **Nothing decorative:** bars, gradients, icons or columns that carry no information stay out.
5. **States:** loading, empty, error and slow. Define what each one shows.
6. **Visual reference:** name in the plan the screen or screenshot the reviewer should compare against.

If you find no reference in the platform, write that in the plan as a blocking question. Do not invent.
