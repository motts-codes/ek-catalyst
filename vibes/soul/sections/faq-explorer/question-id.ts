// Anchor id for a question: "Do you install?" -> "do-you-install". Shared by the explorer (a
// client component) and the search page's FAQ matches, so their links open the right question.
export function questionId(question: string): string {
  return question
    .toLowerCase()
    .replace(/×/g, 'x')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
}
