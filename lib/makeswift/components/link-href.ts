// The builder's Link control resolves to "#" while it is unset, so "empty = keep the current
// link" has to treat "#" as empty too.
export function linkHref(link: { href?: string } | undefined): string | undefined {
  const href = link?.href?.trim();

  return href && href !== '#' ? href : undefined;
}
