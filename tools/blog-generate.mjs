#!/usr/bin/env node
// Static blog generator for middleton.io
// Reads markdown posts from blog/_posts/ (authored via Sveltia CMS at /admin),
// renders each through the site's blog template, and writes static HTML into
// ../blog/. Runs at publish time via GitHub Actions; commit+push deploys.
//
// Usage:  node tools/blog-generate.mjs        (from the repo root)

import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync, statSync, copyFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { createHash } from 'node:crypto';

const SITE = 'https://middleton.io';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const BLOG_DIR = resolve(ROOT, 'blog');

// ---------- helpers ----------
const esc = (s='') => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escAttr = (s='') => esc(s).replace(/"/g,'&quot;');
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
function isoDate(iso) { return iso ? new Date(iso).toISOString().slice(0,10) : ''; }

// Today's date in New York, as YYYY-MM-DD. Kevin is in NYC and a post dated the
// 8th should go live on the 8th here, not at 8pm on the 7th.
//
// The comparison has to be date-string against date-string. YAML parses
// `published_at: 2026-06-08` into a Date at UTC MIDNIGHT, which is 8pm on the
// 7th in New York, so `new Date(published_at) <= Date.now()` calls a post "past"
// a day early. isoDate() reads the calendar date back out of that Date, so
// comparing the two strings compares what was actually authored.
function todayInNY() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);  // no tz data: never hold a post back
  }
}

// ---------- mini markdown ----------
function inline(text) {
  const lit = [];   // backslash-escaped literals
  const code = [];  // inline-code spans (pre-escaped, shielded from further processing)
  let s = String(text);
  // Inline code FIRST — before emphasis and before the escape pass — so * and _
  // inside a span aren't mangled. Accept real backticks (`x`) AND Sveltia's
  // paste-escaped backticks (\`x\`), which is what the CMS actually emits.
  s = s.replace(/\\?`([^`\n]+?)\\?`/g, (_, c) => {
    const unesc = c.replace(/\\([\\`*_\[\](){}#+\-.!>~])/g, '$1'); // undo CMS escaping inside the span
    const e = unesc.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    code.push(e);
    return `\x02${code.length - 1}\x03`;
  });
  // remaining backslash-escaped punctuation (\* \[ etc.) renders as the literal char
  s = s.replace(/\\([\\`*_\[\](){}#+\-.!>~])/g, (_, c) => { lit.push(c); return `\x00${lit.length - 1}\x01`; });
  s = esc(s);
  // links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_,t,u)=>`<a href="${u}">${t}</a>`);
  // bold **text**
  s = s.replace(/\*\*([^*]+)\*\*/g, (_,t)=>`<strong>${t}</strong>`);
  // italic *text*
  s = s.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, (_,p,t)=>`${p}<em>${t}</em>`);
  // bold __text__ / italic _text_ (underscore style, as Sveltia emits). The
  // (^|[^\w]) / (?!\w) guards keep underscores intraword (file_name, URLs) literal.
  s = s.replace(/(^|[^\w])__([^_]+)__(?!\w)/g, (_,p,t)=>`${p}<strong>${t}</strong>`);
  s = s.replace(/(^|[^\w])_([^_]+)_(?!\w)/g, (_,p,t)=>`${p}<em>${t}</em>`);
  s = s.replace(/\x00(\d+)\x01/g, (_, n) => esc(lit[+n]));
  s = s.replace(/\x02(\d+)\x03/g, (_, n) => `<code>${code[+n]}</code>`);
  return s;
}
// Inline PDF embed:
//   {{pdf: /assets/docs/deck.pdf | title=Deck | pages=15 | download=Deck.pdf}}
// src is the only required part. Authored from Sveltia as a plain line, the same
// way an image is, so there is nothing to learn beyond the token itself.
//
// Matched LOOSELY and unescaped afterwards rather than matched precisely,
// because Sveltia escapes markdown punctuation on its way out and the set it
// escapes -- see the inline() pass below, which already has to undo it for code
// spans -- covers braces, hyphens and dots. A token typed as
//   {{pdf: /assets/docs/magenta-pdp-agile.pdf}}
// can therefore reach this file as
//   \{\{pdf: /assets/docs/magenta\-pdp\-agile\.pdf\}\}
// and a strict pattern silently renders it as a paragraph of literal braces.
const PDF_LINE = /^\\?\{\\?\{\s*pdf:\s*(.+?)\s*\\?\}\\?\}$/i;
const unCms = (s) => String(s).replace(/\\([\\`*_\[\](){}#+\-.!>~|])/g, '$1');
const IMG_LINE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;
// linked image: [![alt](src "title")](url) -> figure whose image is a link
const IMG_LINK_LINE = /^\[!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\]\(([^)\s]+)\)$/;

// Params are `key=value` separated by |. Values may contain spaces (a title
// usually does), so only the FIRST = splits, and an unknown key is ignored
// rather than fatal: a typo in Sveltia should cost a missing subtitle, not a
// broken build.
function pdfParams(parts) {
  const out = {};
  for (const part of parts) {
    const t = part.trim();
    if (!t) continue;
    const eq = t.indexOf('=');
    if (eq < 1) continue;
    out[t.slice(0, eq).trim().toLowerCase()] = t.slice(eq + 1).trim();
  }
  return out;
}

// The feed gets a link, never the component. A viewer built from a module, two
// IntersectionObservers and a canvas has no meaning inside an RSS reader, and
// several of them strip the markup to an empty box.
function pdfFeedLink(src, title, pages) {
  const n = Number(pages);
  const what = Number.isInteger(n) && n > 0 ? `PDF, ${n} page${n === 1 ? '' : 's'}` : 'PDF';
  return `<p><a href="${escAttr(src)}">${esc(title)}</a> (${what})</p>`;
}

function pdfEmbed(src, p, slug) {
  const title = p.title || src.split('/').pop().replace(/\.pdf$/i, '');
  const file = p.download || src.split('/').pop();
  const n = Number(p.pages);
  const sub = Number.isInteger(n) && n > 0 ? `${n} page${n === 1 ? '' : 's'}` : 'PDF document';
  // target="_self" on the download is not redundant. Every anchor in the body
  // that does not already declare a target gets target="_blank" bolted on
  // further down, and a download link that opens a tab is a download link that
  // flashes a tab. Declaring the default is what opts it out of that rule.
  // Plausible goals are class-based, matching every other tracked control on
  // this site. That is also what sidesteps the +-decodes-to-a-space trap: the
  // classes below are the ONLY place these two goals are fired, so there is no
  // direct plausible() call anywhere that could disagree about the separator.
  const tag = (goal) => `plausible-event-name=${goal}` + (slug ? ` plausible-event-post=${escAttr(slug)}` : '');
  // open=true renders the viewer immediately instead of waiting for a click.
  // Off by default: it costs the reader the document plus pdf.js on pageview.
  const auto = /^(1|true|yes)$/i.test(p.open || '') ? ' data-open' : '';
  return `<div class="pdf-embed" role="group" aria-label="${escAttr(title)}, PDF document"` +
    ` data-src="${escAttr(src)}" data-title="${escAttr(title)}"${auto}>
  <div class="pdf-poster">
    <div class="pdf-poster-meta">
      <span class="pdf-kind">PDF</span>
      <h3 class="pdf-title">${esc(title)}</h3>
      <p class="pdf-sub">${esc(sub)}</p>
    </div>
    <div class="pdf-actions">
      <button type="button" class="pdf-btn pdf-open ${tag('PDF+View')}">View document</button>
      <a class="pdf-btn pdf-btn-primary pdf-dl ${tag('PDF+Download')}" href="${escAttr(src)}" download="${escAttr(file)}" target="_self">Download</a>
      <a class="pdf-btn pdf-tab" href="${escAttr(src)}" target="_blank" rel="noopener">Open in new tab \u2197</a>
    </div>
  </div>
  <div class="pdf-stage"></div>
</div>`;
}

// One image line -> its <figure>, or null. The linked form is checked first;
// its pattern is a superset of the standalone image.
function imageFigure(line) {
  const iml = line.trim().match(IMG_LINK_LINE);
  if (iml) {
    const [, alt, src, cap, url] = iml;
    return `<figure>\n  <a href="${escAttr(url)}" target="_blank" rel="noopener noreferrer"><img src="${escAttr(src)}"${dimAttrs(src)} alt="${escAttr(alt)}" loading="lazy"></a>${cap?`\n  <figcaption>${inline(cap)}</figcaption>`:''}\n</figure>`;
  }
  const im = line.trim().match(IMG_LINE);
  if (im) {
    const [, alt, src, cap] = im;
    return `<figure>\n  <img src="${escAttr(src)}"${dimAttrs(src)} alt="${escAttr(alt)}" loading="lazy">${cap?`\n  <figcaption>${inline(cap)}</figcaption>`:''}\n</figure>`;
  }
  return null;
}

// Two or three images on one line, separated only by whitespace -> their
// figures, or null. Each image may be plain or linked.
const ONE_IMG = /\[!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)\]\([^)\s]+\)|!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)/g;
function imageRow(line) {
  const t = line.trim();
  const parts = t.match(ONE_IMG);
  if (!parts || parts.length < 2 || t.replace(ONE_IMG, '').trim() !== '') return null;
  return parts.map(imageFigure);
}

function renderMarkdown(md='', opts={}) {
  const lines = md.replace(/\r\n/g,'\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    let line = lines[i];
    if (line.trim() === '') { i++; continue; }
    // fenced code / prompt block
    if (line.trim().startsWith('```')) {
      const t = line.trim();
      // single-line fence: ``` content ```
      if (t.length > 6 && t.endsWith('```')) {
        out.push(`<div class="prompt-block">${esc(t.slice(3, -3).trim())}</div>`);
        i++; continue;
      }
      i++; const buf = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) { buf.push(lines[i]); i++; }
      i++; // closing fence
      out.push(`<div class="prompt-block">${esc(buf.join('\n'))}</div>`);
      continue;
    }
    // inline PDF embed
    const pdf = line.trim().match(PDF_LINE);
    if (pdf) {
      const bits = unCms(pdf[1]).split('|').map((x) => x.trim());
      const src = bits.shift();
      const params = pdfParams(bits);
      out.push(opts.feed
        ? pdfFeedLink(src, params.title || src.split('/').pop().replace(/\.pdf$/i, ''), params.pages)
        : pdfEmbed(src, params, opts.slug));
      i++; continue;
    }
    // image(s) -> figure. Several images in one row render side by side: either
    // back-to-back image lines, or images on the SAME line separated by spaces.
    // The same-line form is the one to use from Sveltia, whose editor puts a
    // blank line between image paragraphs on save and would split the row.
    // A lone image is unchanged.
    if (imageFigure(line) || imageRow(line)) {
      const figs = [];
      while (i < lines.length && (imageFigure(lines[i]) || imageRow(lines[i]))) {
        const one = imageFigure(lines[i]);
        figs.push(...(one ? [one] : imageRow(lines[i])));
        i++;
      }
      out.push(figs.length > 1
        ? `<div class="figure-row figure-row--${Math.min(figs.length, 3)}">\n${figs.join('\n')}\n</div>`
        : figs[0]);
      continue;
    }
    // heading
    // Posts author their top section level as ###, and none uses ##, so
    // passing the level straight through produced h1 -> h3 with no h2 on every
    // article. Shift by one: ## and ### both become h2, #### becomes h3.
    let h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) { const lvl = Math.max(2, h[1].length - 1); out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`); i++; continue; }
    // list (unordered) — tolerates blank lines between items (one list, not many)
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length) {
        if (/^[-*]\s+/.test(lines[i])) { items.push(`<li>${inline(lines[i].replace(/^[-*]\s+/,''))}</li>`); i++; }
        else if (lines[i].trim() === '') { let j = i; while (j < lines.length && lines[j].trim() === '') j++; if (/^[-*]\s+/.test(lines[j] || '')) i = j; else break; }
        else break;
      }
      out.push(`<ul>\n${items.join('\n')}\n</ul>`);
      continue;
    }
    // list (ordered) — tolerates blank lines between items so numbering stays continuous
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length) {
        if (/^\d+\.\s+/.test(lines[i])) { items.push(`<li>${inline(lines[i].replace(/^\d+\.\s+/,''))}</li>`); i++; }
        else if (lines[i].trim() === '') { let j = i; while (j < lines.length && lines[j].trim() === '') j++; if (/^\d+\.\s+/.test(lines[j] || '')) i = j; else break; }
        else break;
      }
      out.push(`<ol>\n${items.join('\n')}\n</ol>`);
      continue;
    }
    // blockquote (> ...) — one or more lines, blank-line-separated paragraphs inside
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
      const inner = buf.join('\n').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
        .map(s => `<p>${inline(s.replace(/\n/g, ' '))}</p>`).join('\n  ');
      out.push(`<blockquote>\n  ${inner}\n</blockquote>`);
      continue;
    }
    // paragraph (gather until blank / block start)
    const para = [];
    while (i < lines.length && lines[i].trim() !== '' && !lines[i].trim().startsWith('```')
           && !/^(#{2,3})\s+/.test(lines[i]) && !/^[-*]\s+/.test(lines[i]) && !/^\d+\.\s+/.test(lines[i]) && !/^>\s?/.test(lines[i]) && !lines[i].trim().match(IMG_LINE) && !lines[i].trim().match(IMG_LINK_LINE)
           && !lines[i].trim().match(PDF_LINE)) {
      para.push(lines[i]); i++;
    }
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n\n');
}

// ---------- series cross-links ----------
// A title that already ends a sentence does not need another period after it.
// Eight of the sixteen published titles do, so "Try this one." was rendering as
// "Try this one.." wherever a callout linked to it.
//
// The trailing class allows anything non-alphanumeric after the punctuation, so
// a title that ends in an emoji or a closing bracket still counts as terminated:
// "An AI tool for us? 🙈" needs no period, while "...audiences (yet)" does.
const endsSentence = (t) => /[.!?…][^\p{L}\p{N}]*$/u.test(String(t).trim());
const stop = (t) => (endsSentence(t) ? '' : '.');

// Topic -> hue. The six triads already exist for the homepage sector pills.
// Every one was measured against BOTH the card ground and the page ground, in
// BOTH modes: minimum 4.98:1. c2 is the fallback so an unrecognised topic still
// resolves rather than rendering an empty custom property.
// Four topics since 2026-12-14 (Kevin, tg:22312): Product and Leadership merged
// into one, and Job Search and Work & Life folded into Career.
const TOPIC_HUE = {
  'Building with AI': 4, 'Product & Leadership': 5, 'Career': 1,
  'Tech & Society': 6,
};
const hueClass = (topic) => `hue-${TOPIC_HUE[topic] || 2}`;

// Descriptions lifted from the Claude plugins card on the homepage and
// lengthened slightly for this page. Event names deliberately match the
// homepage so a repo's clicks aggregate across both surfaces.
const TAKEAWAYS = [
  ['Recruiter BFF', 'A free job search plugin for job seekers. It scores any posting, preps you for the interview, and keeps your pipeline in a file you own.',
   'https://github.com/kevinmmiddleton/recruiter-bff', 'Building+JobSearchAgent',
   { src: '/recruiter-bff/images/recruiter-bff-mark.svg', cls: 'take-art--bff' }],
  ['Unpaid Intern', 'A free second brain for work. Hand it your transcripts, docs, and tickets; get back your briefing, meeting prep, and follow-ups.',
   'https://github.com/kevinmmiddleton/unpaid-intern', 'Building+UnpaidIntern',
   { src: '/unpaid-intern/images/mark.svg', cls: 'take-art--intern' }],
  ['Personal Site', 'Answer some questions, get a website. Claude interviews you, then builds a site you own.',
   '/personal-site/', 'Building+PersonalSite',
   { src: '/blog/images/personal-site-mark.svg', cls: 'take-art--site' }],
];

// The compact tool cards show only the first sentence of each description
// (Kevin, tg:22329). The full text stays above as the source of truth.
const firstSentence = (t) => (String(t).match(/^.*?[.!?](?=\s|$)/) || [String(t)])[0];

const SHORT_MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function shortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${SHORT_MON[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

// Index card date: "Oct 25", plus the year only when it is not this year (in
// New York, same clock the publish gate uses). The daily build keeps it honest
// across New Year.
function cardDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const yr = d.getUTCFullYear();
  return yr === Number(todayInNY().slice(0, 4)) ? shortDate(iso) : `${shortDate(iso)}, ${yr}`;
}

// "Tech & Society" -> "tech-and-society". Used for the chip ids and the bare
// #topic-<slug> hash, so it has to be stable and URL-safe.
const topicSlug = (t) => String(t).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// topic_new wins when it is filled in, which is how a topic outside the
// dropdown gets created. Trimmed, because a stray space would fork the
// taxonomy silently: that is exactly how the tags ended up with both
// "Job Search" and "job search".
const topicOf = (post) => ((post.topic_new || '').trim() || post.topic || '');

const seriesMembers = (post, all) =>
  all.filter((p) => p.series && p.series === post.series)
     .sort((a, b) => (a.series_order || 0) - (b.series_order || 0));

// The series signal, as one line of metadata rather than a component.
// It used to be a bordered 672x52 box above the lede carrying the name, the
// position, five decorative pips and a "Start at Part 1" link. The pips
// duplicated the position in ink and their margin-left:auto is what wrapped the
// row onto three lines at 390px. hubPage() already prints series context in the
// card kicker as "Topic - Part N of M", so putting it in the article kicker
// makes the card and the article one pattern instead of two.
// It REPLACES the topic here rather than appending to it: two mono uppercase
// kickers in the same band would collide.
function seriesKicker(post, all) {
  if (!post.series) return esc(topicOf(post));
  const sibs = seriesMembers(post, all);
  const idx = sibs.findIndex((p) => p.id === post.id);
  const part = post.series_order || (idx + 1);
  const first = sibs[0];
  // The series name is the link, so it describes its own destination. The old
  // "Start at Part 1" read as a bare, referent-free string in a links list.
  const name = idx === 0
    ? esc(post.series)
    : `<a href="/blog/${first.slug}/">${esc(post.series)}</a>`;
  return `${name} <span class="kick-sep" aria-hidden="true">&middot;</span> Part ${part} of ${sibs.length}`;
}

// Every post gets an exit. Eight of the sixteen had none: only the series posts
// carried onward links, and purely by accident of having a mechanism. Order is
// next-in-series first, then same-topic newest, then newest on the site, so a
// post can never end in a dead end regardless of its metadata.
function readNext(post, all) {
  const picks = [];
  const taken = new Set([post.id]);
  if (post.series) {
    const sibs = seriesMembers(post, all);
    const idx = sibs.findIndex((p) => p.id === post.id);
    const next = sibs[idx + 1];
    if (next) {
      picks.push({ p: next, kicker: `Part ${next.series_order || idx + 2} of ${sibs.length}` });
      taken.add(next.id);
    }
  }
  for (const p of all) {
    if (picks.length >= 2) break;
    if (taken.has(p.id) || topicOf(p) !== topicOf(post)) continue;
    picks.push({ p, kicker: `More in ${topicOf(p)}` });
    taken.add(p.id);
  }
  for (const p of all) {
    if (picks.length >= 2) break;
    if (taken.has(p.id)) continue;
    picks.push({ p, kicker: 'From the blog' });
    taken.add(p.id);
  }
  if (!picks.length) return '';
  const inSeries = picks[0].kicker.startsWith('Part');
  const cards = picks.map((c) => `            <a class="rn ${hueClass(topicOf(c.p))}" href="/blog/${c.p.slug}/">
                <span class="rn-k">${esc(c.kicker)}</span>
                <span class="rn-t">${esc(c.p.title)}</span>
                <span class="rn-x">${esc(c.p.excerpt || '')}</span>
            </a>`).join('\n');
  return `<nav class="readnext" aria-label="Read next">
        <h2 class="rn-lbl">${inSeries ? 'Next in this series' : 'Read next'}</h2>
        <div class="rn-grid">
${cards}
        </div>
    </nav>`;
}


// ---------- shared chrome ----------
// Cache stamps are COMPUTED, never hardcoded. They were literal strings here
// until 2026-08-01, pinned at fv.css?v=3bb54490. fv.css had moved on, so every
// regenerated post shipped a dead stamp and silently undid the cache-busting
// the rest of the site relies on. Worse, it was invisible: tools/stamp-assets.mjs
// only ever saw the already-correct committed pages, because nothing had been
// regenerated since. Same md5-head-8 that stamp-assets.mjs uses, so the two
// agree by construction rather than by anyone remembering.
const stamp = (rel) => createHash('md5')
  .update(readFileSync(resolve(ROOT, rel)))
  .digest('hex').slice(0, 8);

const HEAD_LINKS = `    <!-- One stylesheet for the whole site. No webfont request: fv.css uses a
         system stack, which is also why the old Inter/Epilogue links are gone. -->
    <link rel="stylesheet" href="/fv.css?v=${stamp('fv.css')}">
    <link rel="stylesheet" href="/blog/blog.css?v=${stamp('blog/blog.css')}">
    <link rel="icon" type="image/x-icon" href="/favicon.ico">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <!-- Identity verification. Same three profiles the homepage claims, so every
         page resolves to one entity rather than a separate author blob.
         Wikidata is the disambiguating anchor. -->
    <link rel="me" href="https://www.linkedin.com/in/kevinmiddleton/">
    <link rel="me" href="https://github.com/kevinmmiddleton">
    <link rel="me" href="https://www.wikidata.org/wiki/Q140389537">`;
const PLAUSIBLE = `    <!-- Privacy-friendly analytics by Plausible -->
    <script async src="https://plausible.io/js/pa-CycHtdoRKtjDMtDpjBTA4.js"></script>
    <script>
    window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
    plausible.init()
    </script>`;
const HEADER = `    <nav class="nav pad">
        <a class="mk" href="/">Kevin Middleton<small>Senior Product Manager &middot; New York City</small></a>
        <span class="nav-l">
          <a href="/#about">About</a>
          <a href="/#building">Building</a>
          <a href="/enablement/">AI Enablement</a>
          <a href="/#record">Experience</a>
          <a href="/#cases">Case Studies</a>
          <a href="/blog/">Blog</a>
        </span>
        <a class="cta plausible-event-name=Header+OfficeHours" href="/officehours/">Office Hours</a>
      </nav>`;
const FOOTER = `    <footer id="footer" class="footer">
        <div class="container footer-content">
            <p class="footer-text">&copy;2026 Kevin Middleton. 👋</p>
        </div>
    </footer>`;
// The lightbox markup used to be emitted here. Its only CSS lives in fv.css
// scoped `body.p-case`, and blog articles carry no such class, so none of it
// applied: the container sat in normal flow and painted a bare 10x19px "×"
// glyph BELOW the footer on all 16 posts, plus 26px of dead page. blog.css also
// advertised `cursor: zoom-in` on figures for a zoom that could never happen.
// Removed rather than wired up, because a real lightbox owes a dialog role,
// Escape, focus return and a keyboard path to open it, and none of that is in
// scope here. Figures are plain images again.

// ---------- article page ----------
function articlePage(post, all) {
  const url = `${SITE}/blog/${post.slug}/`;
  const cover = post.cover_image || `${SITE}/images/kevin-middleton-og.png`;
  const coverAbs = cover.startsWith('http') ? cover : `${SITE}${cover.startsWith('/')?'':'/'}${cover}`;
  // OG/Twitter share images must be raster (JPG/PNG). SVG or missing covers fall back to the
  // branded default so a shared link never previews blank.
  // og_image (optional) overrides the share image, e.g. a still for an animated GIF cover,
  // whose first frame may be empty.
  const ogSrc = post.og_image || post.cover_image;
  const ogAbs = ogSrc && (ogSrc.startsWith('http') ? ogSrc : `${SITE}${ogSrc.startsWith('/')?'':'/'}${ogSrc}`);
  const ogImage = (ogSrc && !/\.svg(\?|#|$)/i.test(ogSrc))
    ? ogAbs : `${SITE}/images/kevin-middleton-og.png`;
  const pub = isoDate(post.published_at);
  const mod = isoDate(post.updated_at) || pub;
  const next = readNext(post, all);
  const metaLink = post.linkedin_url
    ? `\n            <span class="dot" aria-hidden="true">·</span>\n            <a href="${escAttr(post.linkedin_url)}" target="_blank" rel="noopener">First published on LinkedIn</a>` : '';
  const article = {
    "@context":"https://schema.org","@type":"Article",
    headline: post.title, description: post.excerpt,
    author:{"@type":"Person","@id":"https://middleton.io/#kevin",name:"Kevin Middleton",url:SITE,sameAs:["https://www.linkedin.com/in/kevinmiddleton","https://github.com/kevinmmiddleton","https://www.wikidata.org/wiki/Q140389537","https://news.ycombinator.com/user?id=kevinmiddleton"]},
    publisher:{"@type":"Person","@id":"https://middleton.io/#kevin",name:"Kevin Middleton",url:SITE},
    mainEntityOfPage:{"@type":"WebPage","@id":url}, url, image: coverAbs,
    articleSection:"Blog", keywords: post.tags||[],
    wordCount: (post.body_markdown||'').split(/\s+/).filter(Boolean).length,
    datePublished: pub, dateModified: mod };
  const crumbs = {
    "@context":"https://schema.org","@type":"BreadcrumbList",
    itemListElement:[
      {"@type":"ListItem",position:1,name:"Home",item:`${SITE}/`},
      {"@type":"ListItem",position:2,name:"Blog",item:`${SITE}/blog/`},
      {"@type":"ListItem",position:3,name:post.title,item:url}]};
  const body = [renderMarkdown(post.body_markdown, { slug: post.slug })].filter(Boolean).join('\n\n');
  // The viewer's stylesheet and module live at the site root and /js rather
  // than under /blog, because /slides/ uses the same component. They ride along
  // only on posts that carry an embed. Every other post pays nothing, which is the point of the whole
  // click-to-load design.
  const hasPdf = body.includes('class="pdf-embed"');
  const pdfCss = hasPdf
    ? `\n    <link rel="stylesheet" href="/pdf-embed.css?v=${stamp('pdf-embed.css')}">`
    : '';
  // type="module" is doing real work: a browser that cannot run it never marks
  // the embed ready, so the reader never sees a View button that cannot fire.
  const pdfJs = hasPdf
    ? `\n    <script type="module" src="/js/pdf-embed.js?v=${stamp('js/pdf-embed.js')}"></script>`
    : '';

  // Section anchors. Posts author their section heads as ###, which the remap
  // above turns into h2, so the contents list keys off h2 and not h3.
  const sections = [];
  const seen = new Set();
  const bodyAnchored = body.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
    const text = inner.replace(/<[^>]+>/g, '');
    let id = text.normalize('NFKD').replace(/[^\x00-\x7F]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'section';
    // Two sections can share a title. A duplicate id would send both anchors to
    // the first one, so later collisions get a suffix.
    let uniq = id, n = 2;
    while (seen.has(uniq)) uniq = id + '-' + n++;
    seen.add(uniq);
    sections.push({ id: uniq, text });
    return `<h2 id="${uniq}" class="sec">${inner}</h2>`;
  });

  // Below three sections a contents list is noise rather than navigation.
  // Two of the published posts sit under that line and get nothing.
  const toc = sections.length < 3 ? '' : `
        <nav class="toc" aria-label="Sections">
            <p class="toc-lbl">In this piece</p>
            <ol>
${sections.map((sec) => `                <li><a href="#${sec.id}">${esc(sec.text)}</a></li>`).join('\n')}
            </ol>
        </nav>`;
  // Every post ends with a route back to the proof. The Read next module below
  // is blog-to-blog only, so before this a reader who finished a post had no
  // one-click path to a case study, the experience record, or Shortlist.
  // Measured across every published post at the time: zero case-study links.
  // Template-level on purpose, so it lands on all of them from one edit.
  const rail =
    `<p class="article-rail">More from Kevin: <a href="/casestudies/">Case studies</a> <span class="dot" aria-hidden="true">\u00b7</span> <a href="/#record">Experience</a> <span class="dot" aria-hidden="true">\u00b7</span> <a href="https://shortlist.middleton.io/" target="_blank" rel="noopener">Shortlist</a></p>`;

  const bio =
    // Says nothing about employment status in either direction, per the rule
    // adopted 2026-07-31. This line read "Currently looking for his next role
    // in NYC" until 2026-08-01: the sweep that stripped the homepage, KevinOS,
    // llms.txt and the KevBot worker missed the generator, so the claim stayed
    // live at the foot of all 16 posts after it stopped being true. Keep it
    // status-free, and avoid implying a current role indirectly too.
    `<div class="article-bio">\n  <p>Kevin Middleton is a Senior Product Manager in New York who builds systems that help teams not lose their minds. More at <a href="https://middleton.io">middleton.io</a> and <a href="https://middleton.io/officehours/">middleton.io/officehours</a>.</p>\n</div>`;
  // every link in the article body opens in a new tab
  const bodyLinked = bodyAnchored.replace(/<a (?![^>]*\btarget=)/g, '<a target="_blank" rel="noopener" ');

  return `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#F4F4F5" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#0F0F12" media="(prefers-color-scheme: dark)">
    <!-- No " | Kevin Middleton" suffix: it cost 18 chars of a ~60 char budget and
         pushed real titles past the truncation point. og:title, twitter:title, the
         h1, the blog card and the RSS item all use post.title directly, so nothing
         visible changes. -->
    <title>${esc(post.title)}</title>
    <meta name="description" content="${escAttr(post.excerpt)}">

    <link rel="canonical" href="${url}">
    <link rel="alternate" type="application/rss+xml" title="Kevin Middleton" href="${SITE}/blog/feed.xml">

    <!-- Open Graph -->
    <meta property="og:type" content="article">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${escAttr(post.title)}">
    <meta property="og:description" content="${escAttr(post.excerpt)}">
    <meta property="og:image" content="${escAttr(ogImage)}">
    <meta property="og:site_name" content="Kevin Middleton">
    <meta property="article:published_time" content="${pub}">
    <meta property="article:author" content="Kevin Middleton">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escAttr(post.title)}">
    <meta name="twitter:description" content="${escAttr(post.excerpt)}">
    <meta name="twitter:image" content="${escAttr(ogImage)}">

${HEAD_LINKS}${pdfCss}

    <!-- JSON-LD: Article -->
    <script type="application/ld+json">
    ${JSON.stringify(article, null, 4).replace(/\n/g,'\n    ')}
    </script>

    <!-- JSON-LD: Breadcrumb -->
    <script type="application/ld+json">
    ${JSON.stringify(crumbs, null, 4).replace(/\n/g,'\n    ')}
    </script>

${PLAUSIBLE}
</head>
<body class="p-post">
    <a class="skip" href="#content">Skip to content</a>
${HEADER}

    <main id="content" tabindex="-1">
    <article class="article ${hueClass(topicOf(post))}">
        <!-- The lede. The headline sits ON the art rather than after it: the
             image used to arrive below the eyebrow, title, dek and byline, at
             exactly the text column's width, so it read as an illustration
             dropped into the queue instead of an opening.

             The hero is the LCP element on every post, so it is never lazy and
             always high priority. alt is empty because the headline beside it
             carries the meaning; a descriptive alt here would be read out
             immediately before the same words in the h1. -->
        <div class="article-lede">
            <img class="article-hero" src="${escAttr(post.cover_image||'')}"${dimAttrs(post.cover_image)}${post.cover_full ? ' style="height:auto;aspect-ratio:16/9"' : ''} alt="${escAttr(post.cover_alt||'')}" fetchpriority="high" decoding="async">
            <div class="article-lede-in${post.lede_align === 'right' ? ' lede-right' : ''}">
                ${post.series ? `<p class="article-eyebrow">${seriesKicker(post, all)}</p>` : ''}
                <h1 class="article-title">${post.title_break ? esc(post.title).replace(/([.!?]) (?=\S)/g, '$1<br>') : esc(post.title)}</h1>
                <!-- The dek. Already written for every post as the excerpt
                     field, already used on the index card and in
                     og:description, and previously thrown away on the page
                     where it does the most work. -->
                <p class="article-dek">${esc(post.excerpt||'')}</p>
                <!-- No byline. It is a single-author blog, the name is in the
                     nav lockup and again in the bio at the foot, so a third
                     printing of it only cost a line in the band. -->
                <div class="article-meta">
                    <time datetime="${isoDate(post.published_at)}">${fmtDate(post.published_at)}</time>${metaLink}
                </div>
            </div>
        </div>

${toc}

        <div class="article-body">
${bodyLinked}
        </div>
${next}
        ${rail}
        ${bio}
        <a class="article-back article-back-bottom" href="/blog/"><span class="arw-back" aria-hidden="true"></span>Back to the Blog</a>
    </article>
    </main>

${FOOTER}

    <script src="/blog/blog-nav.js?v=${stamp('blog/blog-nav.js')}"></script>${pdfJs}
</body>
</html>
`;
}

// ---------- hub page ----------
function hubPage(posts) {
  const blogLd = {
    "@context":"https://schema.org","@type":"Blog",name:"Kevin Middleton's Blog",url:`${SITE}/blog/`,
    author:{"@type":"Person","@id":"https://middleton.io/#kevin",name:"Kevin Middleton",url:SITE},
    blogPost: posts.map(p=>({"@type":"BlogPosting",headline:p.title,url:`${SITE}/blog/${p.slug}/`,datePublished:isoDate(p.published_at)}))};
  const crumbs = {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
    {"@type":"ListItem",position:1,name:"Home",item:`${SITE}/`},
    {"@type":"ListItem",position:2,name:"Blog",item:`${SITE}/blog/`}]};
  // The first row is above the fold at every width, so those three are the LCP
  // candidates and must not be lazy. Lazy-loading an in-viewport image defers
  // the request behind the main parse, which is a straight LCP regression.
  // One card renderer, used by every band. `n` is the card's position across
  // the whole page, not within its band: it drives eager loading, and the LCP
  // candidate is always in the first band regardless of which band it is in.
  // No part marker here. A series post shows as a card only in Latest (or a
  // filtered grid), where its topic is the useful label; outside a multi-post
  // series "Part 1 of 1" is noise. The span and its CSS
  // are gone; the band carries the numbering.
  // `also` marks a card for a post that is already shown above the grid (in
  // Latest or the series). It ships hidden and only appears under a topic
  // filter, so a filtered view lists every post in that topic.
  const card = (p, n, also = false) => {
    const eager = n < 3 && !also;
    const date = cardDate(p.published_at);
    return `            <a class="post-card ${hueClass(topicOf(p))} plausible-event-name=Blog+Card+Click plausible-event-post=${p.slug}" href="/blog/${p.slug}/" data-topic="${topicSlug(topicOf(p))}"${also ? ' data-also hidden' : ''}>
                <img class="post-card__thumb" src="${escAttr(p.cover_image||'')}"${dimAttrs(p.cover_image)} alt=""${eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"'}>
                <div class="post-card__body">
                    <p class="post-eyebrow"><span>${esc(topicOf(p))}</span>${date ? `<time class="post-date" datetime="${isoDate(p.published_at)}">${date}</time>` : ''}</p>
                    <h3>${esc(p.title)}</h3>
                    <p>${esc(p.excerpt||'')}</p>
                </div>
            </a>`;
  };

  const bandHead = (title, aside) => `            <div class="band-h">
                <h2>${esc(title)}</h2>${aside ? `\n                <span>${esc(aside)}</span>` : ''}
            </div>`;

  // The series comes out of the river entirely. In the flat grid its five parts
  // landed at positions 1, 11, 13, 14 and 16 and printed backwards, part five
  // first, so the only way to read it in order was to reconstruct it from five
  // separate kickers. As one numbered list it is also text-only by
  // construction, which needs no per-post decision about suppressing art.
  // Grouped, not flattened. Two things were wrong with filtering on `p.series`
  // alone: a series with a single post was pulled out of the solo list but the
  // band needs two members to render, so that post appeared NOWHERE on the
  // index; and a second series would have been merged into the first band under
  // the first series' name. A series earns a band at two posts; anything short
  // of that stays an ordinary card.
  const bySeries = new Map();
  for (const p of posts) {
    if (!p.series) continue;
    if (!bySeries.has(p.series)) bySeries.set(p.series, []);
    bySeries.get(p.series).push(p);
  }
  for (const [name, list] of bySeries) {
    if (list.length < 2) bySeries.delete(name);
    else list.sort((a, b) => (a.series_order || 0) - (b.series_order || 0));
  }
  const banded = new Set([...bySeries.values()].flat());

  // Latest is always the three newest published posts, series or not
  // (Kevin, tg:22323): a series post can sit in Latest and in its series list.
  // The More writing grid (under the default "More" chip) skips anything already shown above.
  const leadPosts = posts.slice(0, 3);
  const leadSet = new Set(leadPosts);
  const restPosts = posts.filter((p) => !banded.has(p) && !leadSet.has(p));

  // Two series since 2026-12-14 (Kevin, tg:22323/22329). Each renders as its
  // own numbered band. Bands are ordered by their newest post, so the live
  // series sits first and the finished one below the tools. The header is the
  // series name; SERIES_ASIDE sets the right-hand note (Kevin, tg:22341).
  const SERIES_ASIDE = {
    'Building a job search agent': 'Where it started',
  };
  const newestOf = (list) => list.map((p) => isoDate(p.published_at)).sort().pop() || '';
  const seriesBands = [...bySeries.entries()]
    .sort((a, b) => newestOf(b[1]).localeCompare(newestOf(a[1])))
    .map(([name, list], k) => {
      const aside = SERIES_ASIDE[name] || 'Build with me';
      const live = k === 0;
      return `
        <div class="band">
${bandHead(name, aside)}
            <div class="ser-list">
${list.map((p, i) => `                <a class="ser-row ${hueClass(topicOf(p))} plausible-event-name=Blog+Series+Click plausible-event-part=${i + 1}" href="/blog/${p.slug}/">
                    <span class="ser-n">${i + 1}</span>
                    <span class="ser-t">${esc(p.title)}</span>
                    <span class="ser-d">${shortDate(p.published_at)}${live && i === list.length - 1 ? ' <b>Newest</b>' : ''}</span>
                </a>`).join('\n')}
            </div>
        </div>`;
    });

  // Not a promo: the nav already links every section of the site. This is the
  // one thing the nav cannot say, which is that these exist, they are free, and
  // several of these posts are their write-ups. Event names match the homepage
  // so clicks aggregate per repo; the source property keeps the two separable.
  const takeBand = `
        <div class="band">
${bandHead('Things you can take', 'Free, on GitHub')}
            <div class="take">
${TAKEAWAYS.map(([t, x, u, ev, art]) => `                <a class="take-card plausible-event-name=${ev} plausible-event-source=blog" href="${u}"${u.startsWith('/') ? '' : ' target="_blank" rel="noopener noreferrer"'}>
                    <span class="take-art${art.cls ? ' ' + art.cls : ''}"><img src="${art.src}"${dimAttrs(art.src)} alt="" loading="lazy" decoding="async"></span>
                    <span class="take-body">
                        <span class="take-t">${esc(t)}</span>
                        <span class="take-x">${esc(firstSentence(x))}</span>
                        <span class="take-k">${u.startsWith('/') ? 'middleton.io' + u : 'GitHub<span class="vh"> (opens in a new tab)</span>'}</span>
                    </span>
                </a>`).join('\n')}
            </div>
        </div>`;

  // Topic chips filter the archive grid in place. Built from the archive's own
  // posts, so every chip has at least one card behind it. The row ships with
  // `hidden` and blog-nav.js reveals it, so with JS off there is no dead
  // control and every card simply shows.
  // Topic counts are over EVERY published post: picking a topic shows every
  // post in it, including the ones in Latest and the series, via the hidden
  // `data-also` cards. The default chip is "More" and counts exactly the cards
  // the default grid shows, i.e. the posts not already shown above (Kevin,
  // tg:22350: "All 19" undercounted, "All 27" overpromised).
  const allTopics = new Map();
  for (const p of posts) {
    const t = topicOf(p);
    if (t) allTopics.set(t, (allTopics.get(t) || 0) + 1);
  }
  const chipTopics = [...allTopics.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
  const chips = chipTopics.length > 1 ? `            <div class="topic-chips" role="group" aria-label="Filter by topic" hidden>
                <div class="topic-chips-in">
                    <button type="button" class="chip" data-topic="" aria-pressed="true">More <span class="chip-n">${restPosts.length}</span></button>
${chipTopics.map((t) => `                    <button type="button" class="chip ${hueClass(t)}" data-topic="${topicSlug(t)}" aria-pressed="false">${esc(t)} <span class="chip-n">${allTopics.get(t)}</span></button>`).join('\n')}
                </div>
            </div>
            <p class="vh" id="topic-status" role="status" aria-live="polite"></p>
` : '';

  const bands = [
    `        <div class="band band-lead">
${bandHead('Latest')}
            <div class="post-list">
${leadPosts.map((p, i) => card(p, i)).join('\n\n')}
            </div>
        </div>`,
    seriesBands[0] || '',
    takeBand,
    ...seriesBands.slice(1),
    restPosts.length ? `        <div class="band band-more">
${bandHead('More writing')}
${chips}            <div class="post-list">
${(() => { const rest = new Set(restPosts); let n = leadPosts.length; return posts.map((p) => card(p, rest.has(p) ? n++ : n, !rest.has(p))).join('\n\n'); })()}
            </div>
        </div>` : '',
  ].filter(Boolean).join('\n\n');
  return `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#F4F4F5" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#0F0F12" media="(prefers-color-scheme: dark)">
    <title>Blog | Kevin Middleton</title>
    <meta name="description" content="Kevin Middleton on building with AI, product, and the systems in between. Essays on AI workflows, automation, privacy, and where personal AI is headed.">

    <link rel="canonical" href="${SITE}/blog/">
    <link rel="alternate" type="application/rss+xml" title="Kevin Middleton" href="${SITE}/blog/feed.xml">

    <!-- Open Graph -->
    <meta property="og:type" content="website">
    <meta property="og:url" content="${SITE}/blog/">
    <meta property="og:title" content="Blog | Kevin Middleton">
    <meta property="og:description" content="Essays on building with AI, product, and the systems in between.">
    <meta property="og:image" content="${SITE}/images/blog-og.png?v=20261121">
    <meta property="og:site_name" content="Kevin Middleton">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="Blog | Kevin Middleton">
    <meta name="twitter:description" content="Essays on building with AI, product, and the systems in between.">
    <meta name="twitter:image" content="${SITE}/images/blog-og.png?v=20261121">

${HEAD_LINKS}

    <!-- JSON-LD: Blog + posts -->
    <script type="application/ld+json">
    ${JSON.stringify(blogLd, null, 4).replace(/\n/g,'\n    ')}
    </script>

    <!-- JSON-LD: Breadcrumb -->
    <script type="application/ld+json">
    ${JSON.stringify(crumbs, null, 4).replace(/\n/g,'\n    ')}
    </script>

${PLAUSIBLE}
</head>
<body class="p-blog">
    <a class="skip" href="#content">Skip to content</a>
${HEADER}

    <main id="content" tabindex="-1">
    <section class="blog-index">
        <div class="blog-index-header">
            <div class="blog-index-top">
                <a class="blog-sub plausible-event-name=Blog+RSS plausible-event-source=header" href="/blog/feed.xml"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6.18" cy="17.82" r="2.18"/><path d="M4 4.44v2.83c7.03 0 12.73 5.7 12.73 12.73h2.83c0-8.59-6.97-15.56-15.56-15.56zm0 5.66v2.83c3.9 0 7.07 3.17 7.07 7.07h2.83c0-5.47-4.43-9.9-9.9-9.9z"/></svg>Subscribe via RSS</a>
            </div>
            <h1>Product, He Built</h1>
            <p class="subhead">Essays on product, AI, leadership, and building. Long-form, hands-on, and occasionally about what broke.</p>
        </div>

${bands}

        <!-- RSS appears twice on purpose, and the source property separates them:
             the masthead catches the reader who already knows they want the feed,
             the tail catches the one who just finished reading and decided. -->
        <div class="blog-tail">
            <p>Follow along</p>
            <a class="plausible-event-name=Blog+RSS plausible-event-source=tail" href="/blog/feed.xml">Subscribe via RSS</a>
            <a class="plausible-event-name=Blog+OfficeHours" href="/officehours/">Office hours</a>
        </div>
    </section>
    </main>

${FOOTER}

    <script src="/blog/blog-nav.js?v=${stamp('blog/blog-nav.js')}"></script>
</body>
</html>
`;
}

// ---------- sitemap + llms (replace marked blog region) ----------
function replaceRegion(text, start, end, replacement) {
  const s = text.indexOf(start), e = text.indexOf(end);
  if (s === -1 || e === -1) return null;
  return text.slice(0, s+start.length) + '\n' + replacement + '\n' + text.slice(e);
}
function updateSitemap(posts) {
  const f = resolve(ROOT,'sitemap.xml');
  let xml = readFileSync(f,'utf8');
  // deterministic hub lastmod = most recent post date (so re-runs with an
  // unchanged DB produce no diff — safe for a scheduled/auto job)
  const latest = posts.map(p => isoDate(p.updated_at) || isoDate(p.published_at)).filter(Boolean).sort().pop() || '';
  const entries = [`  <url>\n    <loc>${SITE}/blog/</loc>\n    <lastmod>${latest}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`]
    .concat(posts.map(p=>`  <url>\n    <loc>${SITE}/blog/${p.slug}/</loc>\n    <lastmod>${isoDate(p.updated_at)||isoDate(p.published_at)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`)).join('\n');
  const out = replaceRegion(xml, '<!-- BLOG:START -->', '<!-- BLOG:END -->', entries);
  if (out) { writeFileSync(f, out); return true; }
  console.warn('  ! sitemap markers not found; skipped'); return false;
}
function updateLlms(posts) {
  const f = resolve(ROOT,'llms.txt');
  let txt = readFileSync(f,'utf8');
  const lines = [`- [Blog index](${SITE}/blog/): Essays on building with AI, product, and the systems in between.`]
    .concat(posts.map(p=>`- [${p.title}](${SITE}/blog/${p.slug}/): ${p.excerpt||''}`)).join('\n');
  const out = replaceRegion(txt, '<!-- BLOG:START -->', '<!-- BLOG:END -->', lines);
  if (out) { writeFileSync(f, out); return true; }
  console.warn('  ! llms.txt markers not found; skipped'); return false;
}
// RSS 2.0 feed at /blog/feed.xml — full-content (content:encoded), newest first.
// Reader apps (and QuietFeed) subscribe to this. lastBuildDate is derived from
// the newest post date, not now(), so re-runs stay byte-identical (idempotent).
function rfc822(iso) { return iso ? new Date(iso).toUTCString() : ''; }
// make relative src/href absolute so the content reads correctly inside a reader
function absolutize(html) {
  return html.replace(/(\b(?:src|href)=")(\/[^"]*)"/g, (_, p, path) => `${p}${SITE}${path}"`);
}
function cdata(s) { return `<![CDATA[${String(s).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`; }
const IMG_MIME = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp', avif:'image/avif' };
// The post's hero image, resolved for the feed: absolute URL, mime type, and
// real byte length. Without this readers guess by scraping the first <img> in
// the body — which is often an inline screenshot, not the hero. SVG or missing
// covers fall back to the branded raster (same rule as the OG tags).
function feedImage(p) {
  let path = p.cover_image;
  if (!path || /\.svg(\?|#|$)/i.test(path)) path = '/images/kevin-middleton-og.png';
  const abs = path.startsWith('http') ? path : `${SITE}${path.startsWith('/') ? '' : '/'}${path}`;
  const ext = (abs.toLowerCase().replace(/[?#].*$/, '').match(/\.([a-z0-9]+)$/) || [])[1] || '';
  const type = IMG_MIME[ext] || 'image/png';
  let length = 0;
  if (!path.startsWith('http')) {
    try { length = statSync(resolve(ROOT, path.replace(/^\//, ''))).size; } catch {}
  }
  return { abs, type, length };
}
function writeFeed(posts) {
  const items = posts.slice(0, 20).map(p => {
    const url = `${SITE}/blog/${p.slug}/`;
    const html = absolutize(renderMarkdown(p.body_markdown, { slug: p.slug, feed: true }));
    const img = feedImage(p);
    return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(p.published_at)}</pubDate>
      <description>${esc(p.excerpt || '')}</description>
      <enclosure url="${escAttr(img.abs)}" type="${img.type}" length="${img.length}"/>
      <media:content url="${escAttr(img.abs)}" medium="image" type="${img.type}"/>
      <media:thumbnail url="${escAttr(img.abs)}"/>
      <content:encoded>${cdata(html)}</content:encoded>
    </item>`;
  }).join('\n');
  // posts arrives sorted newest-first, so the head post carries the latest date.
  // Derive lastBuildDate from it (not now()) so re-runs stay byte-identical.
  const built = posts.length ? posts[0].published_at : '';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Kevin Middleton</title>
    <link>${SITE}/blog/</link>
    <atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Essays on building with AI, product, and the systems in between.</description>
    <language>en-us</language>
    <lastBuildDate>${rfc822(built)}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  writeFileSync(resolve(BLOG_DIR, 'feed.xml'), xml);
  return true;
}
// Homepage "Writing on AI & Work" card: featured posts first (newest first),
// topped up with the newest non-featured, 8 total. Injected between WRITING markers in
// index.htm so the homepage never goes stale.
function updateWriting(posts) {
  const f = resolve(ROOT, 'index.htm');
  let html = readFileSync(f, 'utf8');
  // The Writing card left the homepage deck on 2026-12-17 (the deck now mirrors
  // visionbort.com). No markers means nothing to refresh, not an error.
  if (!html.includes('<!-- WRITING:START -->')) return false;
  const featured = posts.filter(p => p.featured);
  const rest = posts.filter(p => !p.featured);
  const picks = featured.concat(rest).slice(0, 8);

  // Two markups, chosen by sniffing the target rather than by anyone remembering
  // to flip a switch on relaunch day. The Full Volume homepage styles its dots
  // with .d1-.d6 -> --dot-1..6 so they follow dark mode; the legacy homepage
  // styles .writing-item/.writing-dot and needs the inline hex. Emitting the
  // wrong one silently breaks the card, and this function also runs unattended
  // from a daily cron, so it must not depend on deploy ordering.
  const isFullVolume = html.includes('<div class="fv"') || html.includes('class="posts"');
  let items;
  if (isFullVolume) {
    items = picks.map((p, i) =>
      `          <a href="/blog/${p.slug}/" class="plausible-event-name=Writing+Click plausible-event-post=${p.slug}"><i class="d${(i % 6) + 1}"></i>${esc(p.title)}</a>`).join('\n');
  } else {
    const colors = ['#3b82f6', '#e07caa', '#f59e0b', '#7c5ce0', '#14b8a6', '#f97316'];
    items = picks.map((p, i) =>
      `                        <a href="/blog/${p.slug}/" class="writing-item plausible-event-name=Writing+Click plausible-event-post=${p.slug}">\n` +
      `                            <span class="writing-dot" style="background:${colors[i % colors.length]}"></span>${esc(p.title)}\n` +
      `                        </a>`).join('\n');
  }
  const out = replaceRegion(html, '<!-- WRITING:START -->', '<!-- WRITING:END -->', items);
  if (out) { writeFileSync(f, out); return true; }
  console.warn('  ! index.htm WRITING markers not found; skipped'); return false;
}
// KevinOS writing/ window: latest 5 published posts between KEVINOS-WRITING markers.
function updateKevinosWriting(posts) {
  const f = resolve(ROOT, 'kevinos', 'index.html');
  if (!existsSync(f)) return false;
  let html = readFileSync(f, 'utf8');
  const shortDate = iso => { const d = new Date(iso); return `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}`; };
  // "unread" = the two newest posts, positionally — deterministic, so re-runs stay diff-free
  const items = posts.slice(0, 5).map((p, i) =>
    `                        <a href="${SITE}/blog/${p.slug}/?from=kevinos" target="_blank" class="kos-feed-row${i < 2 ? ' unread' : ''} plausible-event-name=Writing+Click plausible-event-post=${p.slug}">\n` +
    `                            <span class="kos-feed-dot" aria-hidden="true"></span>\n` +
    `                            <span class="kos-feed-info">\n` +
    `                                <span class="kos-feed-row-title">${esc(p.title)}</span>\n` +
    `                                <span class="kos-feed-excerpt">${esc(p.excerpt || '')}</span>\n` +
    `                                <span class="kos-feed-date">${shortDate(p.published_at)}</span>\n` +
    `                            </span>\n` +
    `                        </a>`).join('\n');
  const out = replaceRegion(html, '<!-- KEVINOS-WRITING:START -->', '<!-- KEVINOS-WRITING:END -->', items);
  if (out) { writeFileSync(f, out); return true; }
  console.warn('  ! kevinos KEVINOS-WRITING markers not found; skipped'); return false;
}

// ---------- image optimization ----------
// Keep full-size originals in the repo (blog/images/_originals/), serve resized
// copies from blog/images/. An image is optimized only when it's BOTH wide
// (> MAX_IMG_W) AND heavy (> MAX_IMG_BYTES): heavy is the real cost, and "wide
// too" guarantees resizing has room to actually shrink it — so the result is
// always smaller and <= MAX_IMG_W, which means re-runs skip it (idempotent) and
// CI/Linux and a local Mac never fight over bytes. A small-but-wide graphic
// (e.g. a 60KB banner) is left untouched, so we never bloat an already-lean file.
// A re-upload (fresh heavy+wide file at the same name) re-triggers and refreshes
// its original. As a final guard the resized copy is only adopted if it's
// genuinely smaller. Format is preserved so a cover_image / inline ref never
// breaks. Resilient: if sharp is missing, optimization is skipped and the blog
// still publishes.
const MAX_IMG_W = 1600;
const MAX_IMG_BYTES = 500 * 1024;
// Mean absolute per-channel difference, 0-255, above which a palette-quantized
// PNG is rejected as visibly degraded. Flat illustration lands near 0.5; a
// photograph does not.
const PALETTE_MAX_ERR = 2;

// Both buffers are compared after normalising to RGBA, because a palette PNG
// decodes to a different channel count than the RGBA original and a raw
// byte-length comparison would just report a mismatch.
async function meanChannelError(sharp, aBuf, bBuf) {
  const [a, b] = await Promise.all([
    sharp(aBuf).ensureAlpha().raw().toBuffer(),
    sharp(bBuf).ensureAlpha().raw().toBuffer(),
  ]);
  if (a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}
const IMG_DIR = resolve(BLOG_DIR, 'images');
const IMG_ORIGINALS = resolve(IMG_DIR, '_originals');
async function optimizeImages() {
  if (!existsSync(IMG_DIR)) return;
  let sharp;
  try { sharp = (await import('sharp')).default; }
  catch { console.warn('  ! sharp not installed; skipping image optimization'); return; }
  let changed = 0;
  for (const name of readdirSync(IMG_DIR)) {
    if (!/\.(png|jpe?g)$/i.test(name)) continue; // skips _originals/ (a dir) too
    const file = resolve(IMG_DIR, name);
    const bytes = statSync(file).size;
    if (bytes <= MAX_IMG_BYTES) continue; // already lean -> leave it (idempotent)
    let width;
    try { ({ width } = await sharp(file).metadata()); } catch { continue; }
    // Was `width <= MAX_IMG_W`, which permanently exempted any file exactly
    // 1600px wide however heavy it was. Four covers had been resized to exactly
    // 1600 by an earlier run and were excluded from every run after, so the
    // index shipped 4.4MB in two PNGs. Recompression alone is worth taking, and
    // the "only adopt if genuinely smaller" guard below already makes a no-op
    // re-encode safe and idempotent.
    if (!width) continue;
    // resize + recompress, keeping the same format/extension
    const ext = name.toLowerCase().match(/\.(png|jpe?g)$/)[1];
    const targetW = Math.min(width, MAX_IMG_W);
    const pipe = () => sharp(file).resize({ width: targetW, withoutEnlargement: true });
    let buf;
    if (ext === 'png') {
      // compressionLevel 9 alone does nothing to an already-compressed PNG:
      // all four heavy covers came back byte-identical, which is why the
      // "only adopt if smaller" guard kept declining them. What actually works
      // is palette quantization, which is the right container for flat
      // illustration and the wrong one for a photograph.
      //
      // Rather than classify by hand, quantize and then MEASURE: adopt only if
      // the mean per-channel error against the plain re-encode is negligible.
      // A photograph banded by a 256-colour palette fails that test on its own.
      // Measured across the nine heavy PNGs here, every one came in under
      // 0.53/255 and the set went 9.79MB -> 3.91MB.
      const plain = await pipe().png({ compressionLevel: 9 }).toBuffer();
      const pal = await pipe().png({ compressionLevel: 9, effort: 10, palette: true, quality: 100 }).toBuffer();
      buf = plain;
      if (pal.length < plain.length) {
        const err = await meanChannelError(sharp, plain, pal);
        if (err < PALETTE_MAX_ERR) buf = pal;
        else console.log(`  kept ${name} unquantized (mean error ${err.toFixed(2)} exceeds ${PALETTE_MAX_ERR})`);
      }
    } else {
      buf = await pipe().jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    }
    // Must be a MEANINGFUL win, not any win. A palette re-encode of an already
    // palette-quantized PNG comes back a few bytes smaller every time, so a
    // plain `>=` comparison re-triggered on every run and the job was never
    // idempotent.
    if (buf.length >= bytes * 0.98) continue;
    mkdirSync(IMG_ORIGINALS, { recursive: true });
    // Preserve the full-size original, and NEVER replace a preserved original
    // with an already-optimized copy. Without this guard the second run copied
    // the 734KB optimized file over the 4.9MB source and the original was gone.
    // A genuine re-upload is larger than what is stored, so it still refreshes.
    const keep = resolve(IMG_ORIGINALS, name);
    if (!existsSync(keep) || statSync(keep).size < bytes) copyFileSync(file, keep);
    writeFileSync(file, buf);
    changed++;
    console.log(`  optimized blog/images/${name} (${width}px/${Math.round(bytes/1024)}KB -> ${MAX_IMG_W}px/${Math.round(buf.length/1024)}KB; original kept in _originals/)`);
  }
  if (!changed) console.log('  images: all web-sized, nothing to optimize');
}

// Intrinsic dimensions for blog images so rendered <img> can reserve space and
// avoid layout shift (CLS). Read once after optimization; paired with the CSS
// (width:100%; height:auto) this keeps images responsive AND stable.
let IMG_DIMS = {};
async function loadImageDims() {
  if (!existsSync(IMG_DIR)) return;
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { return; }
  for (const name of readdirSync(IMG_DIR)) {
    if (!/\.(png|jpe?g|webp|gif)$/i.test(name)) continue;
    try {
      const { width, height } = await sharp(resolve(IMG_DIR, name)).metadata();
      if (width && height) IMG_DIMS[name] = { w: width, h: height };
    } catch {}
  }
}
function dimAttrs(src) {
  if (!src) return '';
  const base = src.split('/').pop().split('?')[0].split('#')[0];
  const d = IMG_DIMS[base];
  return d ? ` width="${d.w}" height="${d.h}"` : '';
}

// ---------- load posts from markdown (blog/_posts/*.md) ----------
// Source of truth is markdown-in-repo (edited via Sveltia CMS at /admin).
// Slug = frontmatter `slug` field (falls back to filename for older posts).
// Frontmatter -> post fields; document body -> body_markdown.
const POSTS_DIR = resolve(BLOG_DIR, '_posts');
function loadPosts() {
  if (!existsSync(POSTS_DIR)) return [];
  return readdirSync(POSTS_DIR).filter(f => f.endsWith('.md')).map(f => {
    const { data, content } = matter(readFileSync(resolve(POSTS_DIR, f), 'utf8'));
    const slug = (data.slug || f.replace(/\.md$/, '')).toString().trim();
    return { ...data, slug, id: slug, body_markdown: content };
  });
}

// ---------- main ----------
async function main() {
  await optimizeImages(); // resize oversized images before anything reads their size
  await loadImageDims();  // then capture final dimensions for CLS-safe <img> tags
  const all = loadPosts();
  const skipped = all.filter(p => p.status === 'published' && !p.published_at);
  for (const p of skipped) console.warn(`  ! SKIPPED "${p.slug}": status=published but published_at is empty — set a date to publish.`);

  // Scheduling. status=published with a date in the future is a post waiting for
  // its day, not a post to build now. The workflow's daily cron re-runs this, so
  // the post goes live on the morning of its date without anyone touching it.
  const today = todayInNY();
  const held = all.filter(p => p.status === 'published' && p.published_at && isoDate(p.published_at) > today);
  for (const p of held) console.log(`  HELD "${p.slug}": scheduled for ${isoDate(p.published_at)} (today in New York is ${today}).`);

  const posts = all
    .filter(p => p.status === 'published' && p.published_at && isoDate(p.published_at) <= today)
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));
  console.log(`Loaded ${all.length} post file(s); ${posts.length} published${held.length ? `, ${held.length} scheduled` : ''}.`);
  const adhoc = [...new Set(posts.filter(p => (p.topic_new || '').trim()).map(p => topicOf(p)))];
  if (adhoc.length) {
    console.warn(`  ! topic(s) set via "New topic" and not yet in the dropdown: ${adhoc.join(', ')}`);
    console.warn('    Promote them into the topic options in admin/config.yml so they are one click next time.');
  }
  for (const p of posts) {
    const dir = resolve(BLOG_DIR, p.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'index.html'), articlePage(p, posts));
    console.log(`  wrote blog/${p.slug}/index.html`);
  }
  writeFileSync(resolve(BLOG_DIR, 'index.html'), hubPage(posts));
  console.log('  wrote blog/index.html (hub)');
  // Clean up article dirs whose post was unpublished or renamed. Only dirs that
  // contain just a generated index.html are removed; anything else is left alone.
  const keep = new Set([...posts.map(p => p.slug), 'images', '_posts']);
  for (const entry of readdirSync(BLOG_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || keep.has(entry.name)) continue;
    const dir = resolve(BLOG_DIR, entry.name);
    const contents = readdirSync(dir);
    if (contents.length <= 1 && (contents.length === 0 || contents[0] === 'index.html')) {
      rmSync(dir, { recursive: true });
      console.log(`  removed stale blog/${entry.name}/`);
    } else {
      console.warn(`  ! blog/${entry.name}/ is not a published post but has extra files — left in place.`);
    }
  }
  updateSitemap(posts);
  updateLlms(posts);
  if (writeFeed(posts)) console.log('  wrote blog/feed.xml');
  if (updateWriting(posts)) console.log('  updated index.htm writing card');
  if (updateKevinosWriting(posts)) console.log('  updated kevinos writing window');
  console.log('Done.');
}
main().catch(e => { console.error(e); process.exit(1); });
