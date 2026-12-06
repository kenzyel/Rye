import { AppError } from '../core/error-handler.js';

/**
 * Safe recursive-descent arithmetic evaluator (+, -, *, /, %, ^, parentheses).
 * Never uses eval() or Function().
 * @param {string} expr
 * @returns {number}
 */
export function evaluateMath(expr) {
  const input = String(expr || '').replace(/\s+/g, '');
  if (!input || !/^[0-9+\-*/%^().]+$/.test(input)) {
    throw new AppError('Ekspresi matematika tidak valid.', {
      code: 'INVALID_MATH_EXPR',
      userMessage: 'Ekspresi tidak valid. Gunakan angka dan operator + - * / % ^ ( ).',
    });
  }

  let pos = 0;

  function parseExpression() {
    let val = parseTerm();
    while (pos < input.length && (input[pos] === '+' || input[pos] === '-')) {
      const op = input[pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm() {
    let val = parsePower();
    while (pos < input.length && (input[pos] === '*' || input[pos] === '/' || input[pos] === '%')) {
      const op = input[pos++];
      const right = parsePower();
      if ((op === '/' || op === '%') && right === 0) {
        throw new AppError('Pembagian dengan nol.', {
          code: 'DIVIDE_BY_ZERO',
          userMessage: 'Tidak dapat membagi dengan nol.',
        });
      }
      if (op === '*') val *= right;
      else if (op === '/') val /= right;
      else val %= right;
    }
    return val;
  }

  function parsePower() {
    const base = parseUnary();
    if (pos < input.length && input[pos] === '^') {
      pos++;
      return base ** parsePower();
    }
    return base;
  }

  function parseUnary() {
    if (input[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (input[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    if (input[pos] === '(') {
      pos++;
      const val = parseExpression();
      if (input[pos] !== ')') {
        throw new AppError('Kurung tidak seimbang.', {
          code: 'UNBALANCED_PARENS',
          userMessage: 'Tanda kurung tidak seimbang.',
        });
      }
      pos++;
      return val;
    }

    const start = pos;
    while (pos < input.length && /[0-9.]/.test(input[pos])) {
      pos++;
    }
    const numStr = input.slice(start, pos);
    const num = Number(numStr);
    if (!numStr || Number.isNaN(num)) {
      throw new AppError('Angka tidak valid.', {
        code: 'INVALID_NUMBER',
        userMessage: 'Ekspresi matematika tidak valid.',
      });
    }
    return num;
  }

  const result = parseExpression();
  if (pos !== input.length || !Number.isFinite(result)) {
    throw new AppError('Ekspresi matematika tidak valid.', {
      code: 'INVALID_MATH_EXPR',
      userMessage: 'Ekspresi matematika tidak valid.',
    });
  }
  return result;
}
