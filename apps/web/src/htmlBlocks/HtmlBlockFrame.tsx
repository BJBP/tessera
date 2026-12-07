/**
 * Draws one HTML block in a sandboxed frame (`sandbox="allow-scripts"`, without the same-origin permission, so the
 * block cannot reach the panel's page, storage or session). The block asks for data with `postMessage`; the panel answers only
 * the sources the block declared (`reads`), under a per-minute limit.
 */
import { useEffect, useRef } from "react";
import {
  FRAME_SANDBOX,
  REPLY_TYPE,
  admitRequest,
  buildFrame,
  checkRequest,
  parseRequest,
  type ReadableSource,
} from "../core/htmlBlocks.ts";
import { SOURCE_LOADERS } from "./api.ts";

export interface HtmlBlockFrameProps {
  html: string;
  /** Sources the block may read; any other request gets an error reply. */
  reads: readonly string[];
  /** Accessible name of the frame (the block's name). */
  title: string;
  height?: number;
}

export default function HtmlBlockFrame({ html, reads, title, height = 240 }: HtmlBlockFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // The listener is installed once; it reads the latest declared sources from here.
  const readsRef = useRef(reads);
  readsRef.current = reads;

  useEffect(() => {
    const hits: number[] = [];

    function onMessage(event: MessageEvent) {
      const win = frameRef.current?.contentWindow;
      // Only the messages of this frame count; the block's origin is opaque, so the source is the check.
      if (!win || event.source !== win) return;
      const request = parseRequest(event.data);
      if (!request) return;
      const reply = (body: Record<string, unknown>) => win.postMessage({ type: REPLY_TYPE, id: request.id, ...body }, "*");

      if (!admitRequest(hits, Date.now())) {
        reply({ error: "too_many" });
        return;
      }
      const refusal = checkRequest(request, readsRef.current);
      if (refusal) {
        reply({ error: refusal });
        return;
      }
      SOURCE_LOADERS[request.source as ReadableSource]()
        .then((rows) => reply({ rows }))
        .catch(() => reply({ error: "load_failed" }));
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <iframe
      ref={frameRef}
      title={title}
      sandbox={FRAME_SANDBOX}
      referrerPolicy="no-referrer"
      srcDoc={buildFrame(html)}
      style={{ height, width: "100%" }}
      className="block w-full rounded-lg border border-[var(--color-border)]"
    />
  );
}
