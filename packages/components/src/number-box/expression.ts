/**
 * WinUI NumberBoxParser (controls/dev/NumberBox/NumberBoxParser.cpp), for AcceptsExpression.
 *
 * - Operands are runs of anything but `+ - * / ^ ( )` and spaces, with an optional
 *   leading minus, read by the number parser; operators are `+ - * / ^`.
 * - Precedence: `+ -` 0, `* /` 1, `^` 2, every operator left-associative (2^3^2 is 64).
 * - Unbalanced parentheses, a missing operand or an unreadable token make the whole
 *   expression invalid (null); division by zero gives NaN, which empties the box.
 */

type Token = { kind: 'num'; value: number } | { kind: 'op'; op: string } | { kind: 'paren'; open: boolean };

const OPERATORS = '+-*/^';

function precedence(op: string): number {
  if (op === '*' || op === '/') return 1;
  if (op === '^') return 2;
  return 0;
}

function tokenize(input: string, parse: (text: string) => number | null): Token[] | null {
  const tokens: Token[] = [];
  let expectNumber = true;
  let i = 0;
  while (i < input.length) {
    const c = input[i];
    if (c === ' ') {
      i++;
      continue;
    }
    if (expectNumber) {
      if (c === '(') {
        tokens.push({ kind: 'paren', open: true });
        i++;
        continue;
      }
      const m = /^-?[^-+/*()^\s]+/.exec(input.slice(i));
      const value = m ? parse(m[0]) : null;
      if (!m || value === null) return null;
      tokens.push({ kind: 'num', value });
      i += m[0].length;
      expectNumber = false;
    } else if (OPERATORS.includes(c)) {
      tokens.push({ kind: 'op', op: c });
      expectNumber = true;
      i++;
    } else if (c === ')') {
      tokens.push({ kind: 'paren', open: false });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

function toPostfix(tokens: Token[]): Token[] | null {
  const out: Token[] = [];
  const stack: Token[] = [];
  for (const t of tokens) {
    if (t.kind === 'num') {
      out.push(t);
    } else if (t.kind === 'op') {
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (top.kind !== 'op' || precedence(top.op) < precedence(t.op)) break;
        out.push(stack.pop()!);
      }
      stack.push(t);
    } else if (t.open) {
      stack.push(t);
    } else {
      while (stack.length && !(stack[stack.length - 1].kind === 'paren')) out.push(stack.pop()!);
      if (!stack.length) return null;
      stack.pop();
    }
  }
  while (stack.length) {
    const t = stack.pop()!;
    if (t.kind === 'paren') return null;
    out.push(t);
  }
  return out;
}

function compute(postfix: Token[]): number | null {
  const stack: number[] = [];
  for (const t of postfix) {
    if (t.kind === 'num') {
      stack.push(t.value);
      continue;
    }
    if (t.kind !== 'op' || stack.length < 2) return null;
    const b = stack.pop()!;
    const a = stack.pop()!;
    switch (t.op) {
      case '-':
        stack.push(a - b);
        break;
      case '+':
        stack.push(a + b);
        break;
      case '*':
        stack.push(a * b);
        break;
      case '/':
        if (b === 0) return NaN;
        stack.push(a / b);
        break;
      case '^':
        stack.push(Math.pow(a, b));
        break;
      default:
        return null;
    }
  }
  return stack.length === 1 ? stack[0] : null;
}

/** Evaluate a NumberBox expression; null when it is not a valid expression. */
export function evaluateExpression(input: string, parse: (text: string) => number | null): number | null {
  const tokens = tokenize(input, parse);
  if (!tokens || !tokens.length) return null;
  const postfix = toPostfix(tokens);
  return postfix ? compute(postfix) : null;
}
