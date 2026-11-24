// Brace-depth scanner for the CSS contract tests: not a full CSS parser, only enough to read
// rules, their declarations and the at-rules that enclose them.

export function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

// Splits on `separator` outside parentheses and quotes.
export function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
    } else if (depth === 0 && (separator === ' ' ? /\s/.test(char) : char === separator)) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current.trim());
  return parts.filter((part) => part !== '');
}

function squash(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function nestSelector(parent, child) {
  const parents = splitTopLevel(parent, ',');
  return splitTopLevel(child, ',')
    .flatMap((part) =>
      parents.map((outer) => (part.includes('&') ? part.replaceAll('&', outer) : `${outer} ${part}`)),
    )
    .join(', ');
}

// Yields { selector, body, atRules[] } for each rule, at-rules listed outermost first. Declarations
// written directly inside an at-rule nested in a style rule are reported under the parent selector.
export function parseRules(css) {
  const text = stripComments(css);
  const rules = [];
  const stack = [];
  let buffer = '';
  let quote = null;
  let parens = 0;

  const top = () => stack[stack.length - 1];

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      buffer += char;
      if (char === '\\') {
        buffer += text[index + 1] ?? '';
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      buffer += char;
    } else if (char === '(') {
      parens += 1;
      buffer += char;
    } else if (char === ')') {
      parens -= 1;
      buffer += char;
    } else if (char === ';' && parens === 0) {
      const frame = top();
      if (frame?.selector != null) frame.body += `${buffer.trim()}; `;
      buffer = '';
    } else if (char === '{' && parens === 0) {
      const prelude = squash(buffer);
      buffer = '';
      const parent = top();
      if (prelude.startsWith('@')) {
        const inherited = parent?.selector != null && !parent.keyframes ? parent.selector : null;
        stack.push({ atRule: prelude, selector: inherited, body: '', keyframes: /^@(-\w+-)?keyframes\b/i.test(prelude) });
      } else {
        const selector = parent?.selector != null && !parent.keyframes ? nestSelector(parent.selector, prelude) : prelude;
        stack.push({ atRule: null, selector, body: '', keyframes: false });
      }
    } else if (char === '}' && parens === 0) {
      const frame = stack.pop();
      if (!frame) {
        buffer = '';
        continue;
      }
      if (frame.selector != null && buffer.trim() !== '') frame.body += `${buffer.trim()}; `;
      buffer = '';
      const isStyleRule = frame.atRule === null;
      if (frame.selector != null && (isStyleRule || frame.body.trim() !== '')) {
        const atRules = stack.filter((outer) => outer.atRule !== null).map((outer) => outer.atRule);
        if (!isStyleRule) atRules.push(frame.atRule);
        rules.push({ selector: frame.selector, body: frame.body.trim(), atRules });
      }
    } else {
      buffer += char;
    }
  }
  return rules;
}

// Splits a rule body into { property, value } pairs; property names are lower-cased.
export function parseDeclarations(body) {
  return splitTopLevel(body, ';').flatMap((declaration) => {
    const colon = declaration.indexOf(':');
    if (colon === -1) return [];
    return [{ property: declaration.slice(0, colon).trim().toLowerCase(), value: squash(declaration.slice(colon + 1)) }];
  });
}
