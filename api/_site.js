// Reads a company's public website so the email can be built on what they really say.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const PRIVATE = /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|22[4-9]\.|2[3-5]\d\.|::|fc|fd|fe80)/i;
const WORTH = /(about|company|product|platform|features|solution|pricing|customers|blog|changelog|updates|news|careers|jobs|docs|faq|help)/i;

/** Only public web addresses: this runs on a server, so it must not reach inside it. */
export async function publicURL(input, resolve = lookup) {
  const text = String(input ?? "").trim();
  const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  const host = url.hostname.toLowerCase();
  if (!/^https?:$/.test(url.protocol) || url.port || url.username || !host.includes(".") || isIP(host) || host.startsWith("[") || /\.(local|internal|localhost)$/.test(host)) {
    throw new Error("not a public web address");
  }
  const found = await resolve(host, { all: true });
  if (!found.length || found.some((a) => PRIVATE.test(a.address.replace(/^::ffff:/i, "")))) throw new Error("not a public web address");
  return url;
}

const decode = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&#x27;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"');

export function pageText(html) {
  const meta = [...html.matchAll(/<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]*content=["']([^"']*)["']/gi)].map((m) => m[1]);
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
  const body = html.replace(/<(title|script|style|noscript|svg|nav|footer)\b[\s\S]*?<\/\1>/gi, " ").replace(/<(br|\/p|\/li|\/h\d|\/div|\/section)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  const lines = decode([title, ...meta, body].join("\n")).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l.length > 2);
  return [...new Set(lines)].join("\n");
}

export function pageLinks(html, base) {
  const site = (h) => h.replace(/^www\./, "");
  const out = new Set();
  for (const [, href] of html.matchAll(/<a[^>]+href=["']([^"'#?]+)/gi)) {
    try {
      const url = new URL(href, base);
      if (site(url.hostname) === site(base.hostname) && url.pathname !== base.pathname && WORTH.test(url.pathname) && !/\.(pdf|png|jpe?g|zip)$/i.test(url.pathname)) out.add(url.origin + url.pathname);
    } catch { /* a broken link */ }
  }
  // One page of each kind, shortest address first.
  const kinds = new Map();
  for (const url of [...out].sort((a, b) => a.length - b.length)) {
    const kind = new URL(url).pathname.match(WORTH)[1].toLowerCase();
    if (!kinds.has(kind)) kinds.set(kind, url);
  }
  return [...kinds.values()].slice(0, 5);
}

async function get(address) {
  let url = await publicURL(address);
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; ApplyAI/1.0)", Accept: "text/html" }, signal: AbortSignal.timeout(7000) });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) { url = await publicURL(new URL(res.headers.get("location"), url).href); continue; }
    if (!res.ok || !/text\/html/i.test(res.headers.get("content-type") || "")) throw new Error(`HTTP ${res.status}`);
    return { url, html: (await res.text()).slice(0, 600_000) };
  }
  throw new Error("too many redirects");
}

export async function readSite(website, load = get) {
  const home = await load(website);
  const more = await Promise.allSettled(pageLinks(home.html, home.url).map(load));
  return [home, ...more.filter((r) => r.status === "fulfilled").map((r) => r.value)]
    .map((p, i) => ({ url: p.url.href, text: pageText(p.html).slice(0, i ? 2200 : 3500) }))
    .filter((p) => p.text.length > 80);
}
