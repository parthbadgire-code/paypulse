import { toast } from "sonner";

interface Shared {
  title: string;
  text: string;
  url: string;
}

const COPIED = "Link copied. Send it to the group.";
const REFUSED = "Could not copy the link. Your browser blocked it.";

/**
 * Phones hand the link to whichever chat the person picks. Where the browser
 * cannot share, the link goes to the clipboard.
 */
export async function shareLink(shared: Shared): Promise<void> {
  if (!navigator.share) {
    // The browser can refuse the clipboard, for example inside a frame.
    await navigator.clipboard.writeText(shared.url).then(
      () => toast.success(COPIED),
      () => toast.error(REFUSED),
    );
    return;
  }

  // Rejects when the person closes the share sheet, which is not an error.
  await navigator.share(shared).catch(() => undefined);
}
