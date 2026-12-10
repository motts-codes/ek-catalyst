// Collection names as shown to shoppers. Pure string helpers shared by the listing cards and
// the collection page, kept apart from the data modules so either can import them.

// The collection name without its line or colour, for "Shop Avon cabinets": "Avon Painted
// White" → "Avon", "Derry Stratus" → "Derry" (a colour's last word counts too, since names carry
// "Stratus" for "Painted Stratus"), "Euro Max Tribeca Shaker" → "Tribeca Shaker".
export function shortCollectionName(
  name: string,
  colorNames: string[],
  productLine?: string,
): string {
  // The line prefix ("Prism Avon", "Euro Max Tribeca Shaker") goes too: it is already in the tag
  // beside the name and in the breadcrumb.
  const base =
    productLine && name.toLowerCase().startsWith(`${productLine.toLowerCase()} `)
      ? name.slice(productLine.length).trim()
      : name;
  const tokens = colorNames.flatMap((c) => {
    const words = c.trim().split(/\s+/);

    return words.length > 1 ? [c.trim(), words[words.length - 1] ?? ''] : [c.trim()];
  });
  const stripped = tokens
    .filter((t) => t !== '')
    .reduce(
      (acc, t) =>
        acc.replace(new RegExp(`\\s+${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), ''),
      base,
    )
    .trim();

  return stripped === '' ? name : stripped;
}
