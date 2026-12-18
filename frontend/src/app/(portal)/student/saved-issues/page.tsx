import AllIssuesPage from '../issues/page';

/**
 * Canonical global entry point for the issues a student has upvoted
 * ("saved" / tracked). Renders the shared issues browser with the
 * `My Supported` view active so the sidebar item has a stable, linkable URL.
 */
export default function SavedIssuesPage() {
  return <AllIssuesPage />;
}
