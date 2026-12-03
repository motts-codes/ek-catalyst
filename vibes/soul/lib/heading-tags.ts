// Which element carries the heading in a hero: the headline by default, the kicker (eyebrow) when
// it is the page's real name and the headline is a promise. The visual styling of each stays put;
// only the tags swap, so the `.ek-eyebrow-heading` class must ride along on the kicker to undo the
// global h1/h2 type rule.
export function heroHeadingTags(heading: 'h1' | 'h2', kickerIsHeading: boolean) {
  return kickerIsHeading
    ? { KickerTag: heading, TitleTag: 'p' as const }
    : { KickerTag: 'p' as const, TitleTag: heading };
}
