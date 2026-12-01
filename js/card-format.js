// The card file format, shared by the website (js/calendar.js) and the
// checker that runs on every pull request (scripts/check-cards.js).

export const DAYS = 25;
export const MAX_BODY = 700; // characters, so the text fits on a card

export const FIELDS = ['from', 'title', 'by', 'year', 'link', 'image'];
export const IMAGE_PATH = /^images\/[\w.-]+\.(?:jpe?g|png|webp)$/i;

const pad = (day) => String(day).padStart(2, '0');
export const cardPath = (day) => `cards/${pad(day)}.md`;

/**
 * Parse one card file:
 *
 *   ---
 *   from: Jane Doe            <- the colleague who wrote the card
 *   title: A paper I love
 *   by: A. Author and B. Author   <- the authors of the paper
 *   year: 1970
 *   link: https://example.org     <- optional
 *   image: images/19.jpg          <- optional, a picture in images/
 *   ---
 *   The main insight of the paper, in Markdown.
 *
 * A card with no title, by and year is a message card: only the text (and
 * the optional link) is shown, signed by "from".
 */
export function parseCard(text) {
  const source = text.replace(/^\uFEFF/, '');
  const match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(source);
  if (!match) {
    return { error: 'the file must start with a header between two --- lines' };
  }

  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = trimmed.indexOf(':');
    if (colon < 0) return { error: `cannot read the header line "${trimmed}"` };
    const key = trimmed.slice(0, colon).trim().toLowerCase();
    let value = trimmed.slice(colon + 1).trim();
    if (/^(".*"|'.*')$/.test(value)) value = value.slice(1, -1).trim();
    fields[key] = value;
  }

  const body = (match[2] || '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const unknown = Object.keys(fields).filter((k) => !FIELDS.includes(k));
  const card = { body, unknown };
  for (const key of FIELDS) card[key] = fields[key] || '';
  card.filled = Boolean(body || FIELDS.some((key) => card[key]));
  card.message = card.filled && !card.title && !card.by && !card.year;
  return card;
}

/** Problems with a parsed card, as a list of sentences. Empty cards are fine. */
export function validateCard(card) {
  if (card.error) return [card.error];
  const problems = card.unknown.map(
    (key) => `unknown header field "${key}". The fields are: ${FIELDS.join(', ')}`
  );
  if (!card.filled) return problems;
  if (!card.from) problems.push('"from" is empty: sign your card with your name');
  if (!card.message) {
    if (!card.title) problems.push('"title" is empty: give the title of the paper');
    if (!card.by) problems.push('"by" is empty: give the authors of the paper');
    if (!card.year) problems.push('"year" is empty: give the year of the paper');
  }
  if (!card.body) problems.push('the card has no text under the header: add a few sentences');
  if (card.image && !IMAGE_PATH.test(card.image)) {
    problems.push('"image" must be a picture in the images folder, like images/19.jpg');
  }
  if (card.body.length > MAX_BODY) {
    problems.push(`the text is ${card.body.length} characters long; the limit is ${MAX_BODY}`);
  }
  if (card.year && !/^\d{4}$/.test(card.year)) problems.push('"year" must be four digits, like 1970');
  if (card.link && !/^https?:\/\/\S+$/.test(card.link)) {
    problems.push('"link" must be a full URL starting with http:// or https://');
  }
  return problems;
}

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(text) {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s.,;:!?)])/g, '$1<em>$2</em>');
}

/** A small, safe subset of Markdown: paragraphs, > quotes, - lists, bold, italic, links. */
export function renderMarkdown(body) {
  return body
    .split(/\r?\n\s*\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return '';
      if (lines.every((l) => l.startsWith('>'))) {
        return `<blockquote>${lines.map((l) => inline(l.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
      }
      if (lines.every((l) => /^[-*]\s+/.test(l))) {
        return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
      }
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}
