// Question depository. Each category is a generator returning { text, answer, hint, match(input) }.
// To add a category (e.g. 'geography'), register one more entry in CATEGORIES.
// The answer never leaves the server.
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// ---- fractions: add / subtract two PROPER fractions (one-digit numerator and denominator)
const proper = () => { const d = rnd(2, 9); return [rnd(1, d - 1), d]; }; // always < 1
// Read what the player typed: a fraction {n,d} or a decimal {x,k}. Tolerant of spaces, other slash
// characters (⁄ ∕ ／ ÷ :), full-width / Arabic-Indic / Persian digits, ⅓-style characters, and "," or "٫" as decimal point.
function parseAnswer(input) {
  const s = String(input).normalize('NFKC')
    .replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660)
    .replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6f0)
    .replace(/[\u2044\u2215\u29f8\u00f7:\\]/g, '/')
    .replace(/[\u066B,]/g, '.')
    .replace(/\s+/g, '');
  let m = s.match(/^(\d+)\/(\d+)$/);
  if (m) return +m[2] > 0 ? { n: +m[1], d: +m[2] } : null;
  m = s.match(/^(\d*)\.(\d+)$/);
  return m ? { x: parseFloat(`${m[1] || 0}.${m[2]}`), k: m[2].length } : null;
}
function fractionQuestion(num, den, text) {
  const g = gcd(num, den), rn = num / g, rd = den / g, v = rn / rd;
  const same = p => p.d !== undefined && p.n * den === num * p.d; // equal value as a fraction
  return {
    text, answer: `${rn}/${rd}`,
    hint: 'Answer as a fraction in simplest form, like 5/6. Decimals such as 0.5 also work.',
    parse: parseAnswer,
    // Correct = the simplest form exactly, or a decimal that equals it (exact, or rounded to 2+ places).
    match(input) {
      const p = parseAnswer(input);
      if (!p) return false;
      if (p.d !== undefined) return p.n === rn && p.d === rd;
      const diff = Math.abs(p.x - v);
      return diff < 1e-9 || (p.k >= 2 && diff < 0.5 * Math.pow(10, -p.k));
    },
    // Right value but not in lowest terms (e.g. 2/6): the server asks again without counting a wrong try.
    near(input) { const p = parseAnswer(input); return same(p || {}) && !(p.n === rn && p.d === rd); },
  };
}
function fractions() {
  const add = Math.random() < 0.5;
  for (;;) {
    const [a, b] = proper(), [c, d] = proper();
    if (add) {
      const num = a * d + c * b, den = b * d;
      if (num < den) return fractionQuestion(num, den, `${a}/${b} + ${c}/${d}`); // sum stays below 1
    } else {
      if (a * d === c * b) continue; // equal fractions would give 0
      const [l, r] = a * d > c * b ? [[a, b], [c, d]] : [[c, d], [a, b]]; // bigger fraction first -> positive result
      return fractionQuestion(l[0] * r[1] - r[0] * l[1], l[1] * r[1], `${l[0]}/${l[1]} \u2212 ${r[0]}/${r[1]}`);
    }
  }
}

// ---- arithmetic (kept for later use): 2-digit x 2-digit, or the exact division made from it
function arithmetic() {
  const a = rnd(11, 99), b = rnd(11, 99), p = a * b;
  if (Math.random() < 0.5) return { text: `${a} \u00d7 ${b}`, answer: p };
  return Math.random() < 0.5 ? { text: `${p} \u00f7 ${a}`, answer: b } : { text: `${p} \u00f7 ${b}`, answer: a };
}

const CATEGORIES = {
  fractions: { label: 'Adding / subtracting proper fractions', generate: fractions },
  arithmetic: { label: '2-digit multiplication / exact division', generate: arithmetic },
};

function generate(category = 'fractions') {
  return (CATEGORIES[category] || CATEGORIES.fractions).generate();
}
// false when the text is not even a fraction (the server then asks again without counting a wrong try)
function valid(q, input) { return q.parse ? !!q.parse(input) : true; }
function near(q, input) { return !!(q.near && q.near(input)); }
function check(q, input) {
  return q.match ? q.match(input) : String(q.answer).trim().toLowerCase() === String(input).trim().toLowerCase();
}
module.exports = { generate, check, valid, near, CATEGORIES };
