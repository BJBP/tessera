/**
 * HTML blocks (pure): the rules the panel applies to a block's HTML and to the data requests a block sends.
 * No React and no DOM, so the rules load with `node --test`. The server checks the HTML again
 * (apps/server/html_block_rules.py); READABLE_SOURCES must list the same sources there.
 */

/** Sandbox of the frame: scripts run, but without the same-origin permission the block gets its own opaque origin. */
export const FRAME_SANDBOX = "allow-scripts";

/** Content-Security-Policy of the frame: no connections out, no images from other sites, inline code only. */
export const FRAME_CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:";

export const READABLE_SOURCES = ["samples", "notes"] as const;
export type ReadableSource = (typeof READABLE_SOURCES)[number];

export const MAX_BLOCK_BYTES = 64 * 1024;
export const MAX_NAME_LENGTH = 60;
/** Data requests a block may send per minute; more get the error `too_many`. */
export const MAX_REQUESTS_PER_MINUTE = 60;

/** Message a block posts to ask for data: `{ type: "tessera:read", source, id }`. */
export const REQUEST_TYPE = "tessera:read";
/** Message the panel posts back: `{ type: "tessera:reply", id, rows }` or `{ type: "tessera:reply", id, error }`. */
export const REPLY_TYPE = "tessera:reply";

export type ReplyError = "unknown_source" | "not_declared" | "too_many" | "load_failed";

export interface BlockRequest {
  id: string | number;
  source: string;
}

export function isReadableSource(value: string): value is ReadableSource {
  return (READABLE_SOURCES as readonly string[]).includes(value);
}

/**
 * The sources a block declares in its `tessera-reads` tag, for the preview of a draft that is not saved yet.
 * A regular expression is enough here; the server parses the HTML for real and decides what is stored.
 */
export function declaredReads(html: string): string[] {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metas) {
    if (!/\bname\s*=\s*["']?tessera-reads\b/i.test(tag)) continue;
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const list = content ? (content[1] ?? content[2] ?? "") : "";
    return list.split(/[\s,]+/).filter(Boolean);
  }
  return [];
}

/** The document the frame loads: the block's HTML with the frame's policy right after the doctype (or first). */
export function buildFrame(html: string): string {
  const policy = `<meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}">`;
  const doctype = html.match(/^\s*<!doctype[^>]*>/i);
  if (doctype) return doctype[0] + policy + html.slice(doctype[0].length);
  return policy + html;
}

/** The request a block posted, or null when the message is not one. */
export function parseRequest(data: unknown): BlockRequest | null {
  if (data == null || typeof data !== "object") return null;
  const message = data as { type?: unknown; source?: unknown; id?: unknown };
  if (message.type !== REQUEST_TYPE) return null;
  if (typeof message.source !== "string" || message.source.length > 20) return null;
  const id = message.id;
  const validId = (typeof id === "string" && id.length > 0 && id.length <= 64) || (typeof id === "number" && Number.isFinite(id));
  if (!validId) return null;
  return { id: id as string | number, source: message.source };
}

/** Why a request is refused, or null when the panel may answer it. */
export function checkRequest(request: BlockRequest, reads: readonly string[]): ReplyError | null {
  if (!isReadableSource(request.source)) return "unknown_source";
  if (!reads.includes(request.source)) return "not_declared";
  return null;
}

/**
 * Admits one request under the per-minute limit. `hits` holds the times of the admitted requests and is updated
 * in place: requests older than a minute are dropped first.
 */
export function admitRequest(hits: number[], now: number, limit: number = MAX_REQUESTS_PER_MINUTE): boolean {
  const recent = hits.filter((time) => now - time < 60_000);
  hits.splice(0, hits.length, ...recent);
  if (recent.length >= limit) return false;
  hits.push(now);
  return true;
}

/** Example block for the Creator: draws the sales sample as bars and reads it through the request protocol. */
export const EXAMPLE_BLOCK = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="tessera-reads" content="samples">
<style>
  /* Transparent background; the text follows the system light or dark scheme (CanvasText). */
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 12px; font: 13px system-ui, sans-serif; color: CanvasText; background: transparent; }
  .bars { display: flex; align-items: stretch; gap: 6px; height: 160px; }
  .bar { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; }
  .bar span { display: block; background: #38bdf8; border-radius: 4px; }
  .bar small { text-align: center; opacity: 0.7; }
</style>
</head>
<body>
<div id="app">…</div>
<script>
  // The server sends neutral keys (m1 to m7); this map gives the month names shown under the bars.
  var MONTHS = { m1: "ene", m2: "feb", m3: "mar", m4: "abr", m5: "may", m6: "jun", m7: "jul" };
  var nextId = 1;
  var pending = {};
  window.addEventListener("message", function (event) {
    var message = event.data;
    if (!message || message.type !== "tessera:reply" || !pending[message.id]) return;
    pending[message.id](message);
    delete pending[message.id];
  });
  function read(source) {
    return new Promise(function (resolve, reject) {
      var id = nextId++;
      pending[id] = function (reply) { reply.error ? reject(new Error(reply.error)) : resolve(reply.rows); };
      parent.postMessage({ type: "tessera:read", source: source, id: id }, "*");
    });
  }
  read("samples").then(function (rows) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; })) || 1;
    document.getElementById("app").innerHTML = '<div class="bars">' + rows.map(function (r) {
      return '<div class="bar"><span style="height:' + (r.value / max * 100) + '%"></span><small>' + (MONTHS[r.label] || "") + '</small></div>';
    }).join("") + "</div>";
  }).catch(function (error) {
    document.getElementById("app").textContent = String(error.message);
  });
</script>
</body>
</html>
`;
