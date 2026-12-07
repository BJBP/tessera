import { useCallback, useEffect, useState } from "react";
import { listHtmlBlocks, type HtmlBlock } from "./api.ts";

export interface HtmlBlocksState {
  items: HtmlBlock[];
  loading: boolean;
  /** The list could not be loaded; `items` keeps the last good list. */
  failed: boolean;
  reload: () => void;
}

/** The organization's HTML blocks, loaded once per mount; `reload` fetches them again after a change. */
export function useHtmlBlocks(): HtmlBlocksState {
  const [items, setItems] = useState<HtmlBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    listHtmlBlocks()
      .then((list) => {
        if (!alive) return;
        setItems(list);
        setFailed(false);
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [version]);

  const reload = useCallback(() => setVersion((n) => n + 1), []);
  return { items, loading, failed, reload };
}
