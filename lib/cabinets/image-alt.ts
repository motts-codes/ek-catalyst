// Descriptive alt text for cabinet collection photos. The store keeps only URLs for these (no alt
// field), so the description comes from what the photo is: the collection's own door-sample and
// kitchen slots are named by the server, and the rest of the gallery is told apart by file name
// (EK names them <Collection>_B12_Construction.jpg, …_Features.jpg, …_Specifications.jpg).
// Audit of every live collection, 14 Dec 2026: door 50, kitchen 31, construction 15, features 15,
// specifications 15, plus one kitchen render per finish (306). Nothing else reaches the gallery.

export type CollectionImageKind =
  'door' | 'kitchen' | 'construction' | 'features' | 'specifications' | 'other';

const FILE_KINDS: Array<[RegExp, CollectionImageKind]> = [
  [/construct/i, 'construction'],
  [/feature/i, 'features'],
  [/specif/i, 'specifications'],
  [/kitchen/i, 'kitchen'],
  [/door|_DS_DFS/i, 'door'],
];

// What a gallery image is, read from its file name (the last path segment, URL-decoded).
export function collectionImageKindFromSrc(src: string | undefined): CollectionImageKind {
  if (!src) return 'other';

  let file = src.split(/[?#]/)[0] ?? '';

  file = file.slice(file.lastIndexOf('/') + 1);

  try {
    file = decodeURIComponent(file);
  } catch {
    // Leave a malformed escape as it is; the match is case-insensitive anyway.
  }

  return FILE_KINDS.find(([pattern]) => pattern.test(file))?.[1] ?? 'other';
}

// A finish already spelled out in the collection's name ("Avon Painted White") is not repeated.
function withFinish(collection: string, finish: string | undefined): string {
  if (!finish || collection.toLowerCase().includes(finish.toLowerCase())) return collection;

  return `${collection} ${finish}`;
}

// Alt text for one collection photo: what it shows, which collection, which finish.
export function collectionImageAlt({
  collection,
  finish,
  kind,
}: {
  collection: string;
  finish?: string;
  kind: CollectionImageKind;
}): string {
  const named = withFinish(collection, finish);

  switch (kind) {
    case 'door':
      return `${named} cabinet door sample`;

    case 'kitchen':
      return `Kitchen with ${named} cabinets`;

    case 'construction':
      return `${collection} cabinet construction diagram showing how the box, drawers and doors are built`;

    case 'features':
      return `${collection} cabinet features chart`;

    case 'specifications':
      return `${collection} cabinet specifications sheet`;

    default:
      return `${named} cabinets`;
  }
}
