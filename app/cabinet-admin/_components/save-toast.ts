import { toast } from '@/vibes/soul/primitives/toaster';

// Every admin editor reports a save the same way: a toast that disappears on its own instead of a
// line of text that stays until the next change. Errors stay a little longer so they can be read.
export function showSaveResult(res: { ok: boolean; error?: string }, savedMessage = 'Saved.') {
  if (res.ok) {
    toast.success(savedMessage, { duration: 3000 });
  } else {
    toast.error(res.error ?? 'Save failed.', { duration: 6000 });
  }
}
