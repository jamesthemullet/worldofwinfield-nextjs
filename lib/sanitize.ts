import sanitizeHtml from 'sanitize-html';

// sanitize-html is a pure-JS parser, so it runs the same during static generation, in the browser
// and on Cloudflare Workers. It replaced a jsdom-backed DOMPurify, which was large and Node-only.
// The allow-list below covers every tag and attribute that real WordPress posts on this site use.

// Getty's embed widget ships as a `gie-single` link plus two <script> tags: its loader (served
// over https or a protocol-relative `//` URL) and an inline `window.gie` bootstrap. Callers that
// opt in with `allowEmbedScripts` get exactly those scripts through, and no others.
const GETTY_SCRIPT_SRC = /^(?:https:)?\/\/embed-cdn\.gettyimages\.com\//i;
const GETTY_BOOTSTRAP_SCRIPT = /window\.gie\b/;

const ALLOWED_TAGS = [
  'a',
  'abbr',
  'b',
  'blockquote',
  'br',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'ins',
  'kbd',
  'li',
  'mark',
  'ol',
  'p',
  'picture',
  'pre',
  'q',
  's',
  'small',
  'source',
  'span',
  'strike',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
  'video',
];

const ALLOWED_ATTRIBUTES: sanitizeHtml.IOptions['allowedAttributes'] = {
  '*': ['class', 'id', 'style', 'title', 'lang', 'dir', 'align', 'role', 'data-*', 'aria-*'],
  a: ['href', 'rel', 'type', 'name'],
  img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding', 'border'],
  source: ['src', 'srcset', 'sizes', 'type', 'media'],
  video: [
    'src',
    'poster',
    'width',
    'height',
    'controls',
    'preload',
    'muted',
    'loop',
    'playsinline',
  ],
  table: ['border', 'cellpadding', 'cellspacing', 'width'],
  td: ['colspan', 'rowspan', 'width'],
  th: ['colspan', 'rowspan', 'width', 'scope'],
  col: ['span', 'width'],
  colgroup: ['span', 'width'],
  ol: ['start', 'type', 'reversed'],
  ul: ['type'],
  script: ['src', 'async', 'charset'],
};

const BASE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: ALLOWED_ATTRIBUTES,
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: true,
};

const EMBED_SCRIPT_OPTIONS: sanitizeHtml.IOptions = {
  ...BASE_OPTIONS,
  allowedTags: [...ALLOWED_TAGS, 'script'],
  // Scripts are only allowed through the Getty check in exclusiveFilter below.
  allowVulnerableTags: true,
  exclusiveFilter: (frame) => {
    if (frame.tag !== 'script') return false;
    const src = frame.attribs.src ?? '';
    return !(GETTY_SCRIPT_SRC.test(src) || (!src && GETTY_BOOTSTRAP_SCRIPT.test(frame.text)));
  },
};

export type SanitizeOptions = {
  /** Let Getty's embed scripts through (post bodies only). */
  allowEmbedScripts?: boolean;
};

export function sanitize(html: string, options: SanitizeOptions = {}): string {
  return sanitizeHtml(html, options.allowEmbedScripts ? EMBED_SCRIPT_OPTIONS : BASE_OPTIONS);
}

export function stripExternalLinks(html: string): string {
  return html.replace(/<a\s+(?:[^>]*?\s+)?href="https?:\/\/[^"]*"[^>]*>.*?<\/a>/g, '');
}
