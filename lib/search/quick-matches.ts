import { type SearchResult } from '@/vibes/soul/primitives/navigation';
import { getCabinetLines } from '~/lib/cabinets/cabinet-lines-data';
import { shortCollectionName } from '~/lib/cabinets/collection-name';
import { matchCollections, matchFaq, matchPages, searchTokens } from '~/lib/search/site-matches';

const COLLECTIONS_BUDGET_MS = 800;

function withinBudget<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);

    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

// "Cambridge Painted White", as the collection cards read; multi-colour lines keep their name.
function collectionLabel(line: { name: string; finish?: string }): string {
  const finish = (line.finish ?? '').trim();

  return finish === '' ? line.name : `${shortCollectionName(line.name, [finish])} ${finish}`;
}

// The header dropdown's share of the site matches (lib/search/site-matches): a few collections,
// pages and FAQ answers as link sections beside the product tiles, so "financing" or "white
// shaker" answers while the shopper is still typing. Never throws: a failed collection fetch just
// leaves that section out.
export async function quickSiteMatches(term: string): Promise<SearchResult[]> {
  const tokens = searchTokens(term);

  if (tokens.length === 0) return [];

  // The collection list is cached for an hour; a cold fetch must not hold the dropdown, so past
  // the budget the Collections section is simply left out this time.
  const [assembled, rta] = await withinBudget(
    Promise.all([
      getCabinetLines('assembled').catch(() => []),
      getCabinetLines('rta').catch(() => []),
    ]),
    COLLECTIONS_BUDGET_MS,
    [[], []],
  );
  const sections: SearchResult[] = [
    {
      type: 'links',
      title: 'Collections',
      links: matchCollections(tokens, assembled, rta, 4).map((line) => ({
        label: collectionLabel(line),
        href: line.href,
      })),
    },
    {
      type: 'links',
      title: 'Pages',
      links: matchPages(tokens, 3).map((page) => ({ label: page.title, href: page.href })),
    },
    {
      type: 'links',
      title: 'Help',
      links: matchFaq(tokens, 3).map((item) => ({ label: item.question, href: item.href })),
    },
  ];

  return sections.filter((section) => section.type === 'links' && section.links.length > 0);
}
