import { useEffect } from "react";

/** The colors the page can turn when a pool closes. */
export type PageField = "settled" | "expired";

/** Repaints the whole page while this component is on screen with a closed pool. */
export function usePageField(field: PageField | null) {
  useEffect(() => {
    if (!field) return;
    document.body.dataset.field = field;
    return () => {
      delete document.body.dataset.field;
    };
  }, [field]);
}
