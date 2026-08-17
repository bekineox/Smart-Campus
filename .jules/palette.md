## 2024-05-19 - Missing ARIA labels in icon-only buttons
**Learning:** Found multiple icon-only buttons in interactive components like `IssueComments` (e.g., delete comment, attach photo, send message) lacking accessible names. This creates a confusing experience for screen reader users as they encounter interactive elements with no context.
**Action:** When working on complex interactive components with many actions, ensure all icon-only buttons include `aria-label` attributes and native browser tooltips (`title`) to support both screen readers and sighted users discovering functionality.
