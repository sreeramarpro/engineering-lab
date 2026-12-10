import type { SupportedCodeLanguage } from '@/types/contentBlocks';

export interface CodeToken {
  kind: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'builtin';
  text: string;
}

const PY_KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'match',
  'case',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
]);

const PY_BUILTINS = new Set([
  'id',
  'type',
  'isinstance',
  'print',
  'len',
  'range',
  'list',
  'dict',
  'set',
  'tuple',
  'int',
  'float',
  'str',
  'bool',
  'sys',
  'copy',
  'enumerate',
  'zip',
  'min',
  'max',
  'sum',
]);

const BASH_KEYWORDS = new Set([
  'cd',
  'ls',
  'grep',
  'find',
  'curl',
  'jq',
  'git',
  'python',
  'pytest',
  'chmod',
  'chown',
  'echo',
  'export',
  'sudo',
  'apt',
  'systemctl',
  'wsl',
  'cat',
]);

const TOKEN_PATTERN =
  /(#.*$|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|--?[A-Za-z0-9_-]+)/;

export function tokenizeCodeLine(line: string, language: SupportedCodeLanguage): CodeToken[] {
  if (language === 'text' || language === 'ini') {
    return [{ kind: 'plain', text: line }];
  }

  const tokens: CodeToken[] = [];
  let rest = line;

  while (rest.length > 0) {
    const match = TOKEN_PATTERN.exec(rest);
    if (!match || match.index === undefined) {
      tokens.push({ kind: 'plain', text: rest });
      break;
    }

    if (match.index > 0) {
      tokens.push({ kind: 'plain', text: rest.slice(0, match.index) });
    }

    const raw = match[0];
    let kind: CodeToken['kind'] = 'plain';

    if (raw.startsWith('#')) {
      kind = 'comment';
    } else if (raw.startsWith('"') || raw.startsWith("'")) {
      kind = 'string';
    } else if (/^\d/.test(raw)) {
      kind = 'number';
    } else if (language === 'python') {
      if (PY_KEYWORDS.has(raw)) kind = 'keyword';
      else if (PY_BUILTINS.has(raw)) kind = 'builtin';
    } else if (language === 'bash') {
      if (raw.startsWith('-') || BASH_KEYWORDS.has(raw)) kind = 'keyword';
    } else if (language === 'json' && (raw === 'true' || raw === 'false' || raw === 'null')) {
      kind = 'keyword';
    } else if (language === 'yaml' && (raw === 'true' || raw === 'false' || raw === 'null')) {
      kind = 'keyword';
    }

    tokens.push({ kind, text: raw });
    rest = rest.slice(match.index + raw.length);
  }

  return tokens.length > 0 ? tokens : [{ kind: 'plain', text: line }];
}
