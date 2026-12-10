/**
 * Offline-first deterministic mathematical expression formatter.
 * Renders common LaTeX engineering expressions (subscripts, superscripts, fractions,
 * Big-O notation, comparisons, Greek symbols, arrows, and sets) into readable Unicode
 * and accessible ARIA descriptions with ZERO CDN or external font requirements.
 */

const GREEK_AND_SYMBOL_MAP: Record<string, string> = {
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\delta': 'δ',
  '\\epsilon': 'ε',
  '\\theta': 'θ',
  '\\lambda': 'λ',
  '\\mu': 'μ',
  '\\sigma': 'σ',
  '\\Sigma': 'Σ',
  '\\Omega': 'Ω',
  '\\Theta': 'Θ',
  '\\pi': 'π',
  '\\sum': '∑',
  '\\prod': '∏',
  '\\le': '≤',
  '\\leq': '≤',
  '\\ge': '≥',
  '\\geq': '≥',
  '\\neq': '≠',
  '\\ne': '≠',
  '\\approx': '≈',
  '\\equiv': '≡',
  '\\in': '∈',
  '\\notin': '∉',
  '\\subset': '⊂',
  '\\subseteq': '⊆',
  '\\cup': '∪',
  '\\cap': '∩',
  '\\to': '→',
  '\\rightarrow': '→',
  '\\leftarrow': '←',
  '\\leftrightarrow': '↔',
  '\\Rightarrow': '⇒',
  '\\times': '×',
  '\\cdot': '·',
  '\\pm': '±',
  '\\infty': '∞',
  '\\lfloor': '⌊',
  '\\rfloor': '⌋',
  '\\lceil': '⌈',
  '\\rceil': '⌉',
};

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
  k: 'ᵏ',
};

const SUBSCRIPTS: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '(': '₍',
  ')': '₎',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  n: 'ₙ',
  a: 'ₐ',
  e: 'ₑ',
  o: 'ₒ',
  x: 'ₓ',
};

function mapChars(text: string, table: Record<string, string>, fallbackPrefix: string): string {
  const mapped = Array.from(text).map((c) => table[c]);
  if (mapped.every((m) => m !== undefined)) {
    return mapped.join('');
  }
  return `${fallbackPrefix}(${text})`;
}

export function renderOfflineMathText(rawTex: string): string {
  let out = rawTex.trim();

  // Handle simple \frac{a}{b} iteratively for non-nested fractions
  let prev = '';
  while (out !== prev) {
    prev = out;
    out = out.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1) / ($2)');
  }

  out = out.replace(/\\text\{([^{}]+)\}/g, '$1');
  out = out.replace(/\\mathrm\{([^{}]+)\}/g, '$1');
  out = out.replace(/\\qquad/g, '     ');
  out = out.replace(/\\quad/g, '   ');
  out = out.replace(/\\_/g, '_');
  out = out.replace(/\\log_2/g, 'log₂');
  out = out.replace(/\\log/g, 'log');
  out = out.replace(/\\O/g, 'O');

  // Replace known TeX control words
  out = out.replace(/\\[A-Za-z]+/g, (token) => GREEK_AND_SYMBOL_MAP[token] ?? token.slice(1));

  // Replace ^{...} and ^x
  out = out.replace(/\^\{([^{}]+)\}/g, (_, grp: string) => mapChars(grp, SUPERSCRIPTS, '^'));
  out = out.replace(/\^([0-9nik])/g, (_, ch: string) => SUPERSCRIPTS[ch] ?? `^${ch}`);

  // Replace _{...} and _x
  out = out.replace(/_\{([^{}]+)\}/g, (_, grp: string) => mapChars(grp, SUBSCRIPTS, '_'));
  out = out.replace(/_([0-9ijknaeox])/g, (_, ch: string) => SUBSCRIPTS[ch] ?? `_${ch}`);

  return out;
}
