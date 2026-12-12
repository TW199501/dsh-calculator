/**
 * Browser half of the calculator bundle: one left-sidebar entry that opens a
 * root-scoped main-area page for evaluating arithmetic expressions.
 *
 * The Host module has no behaviour; everything here is a Client artifact
 * loaded through the browser module table. The evaluator is a small recursive
 * descent parser, so the page never runs user input as code. History and
 * display settings live in the plugin, not in the page: switching panels and
 * returning keeps them, while DSH restarts clear them (this bundle persists
 * nothing).
 */
window.__ModuleLoader__.load({
  id: 'dsh-calculator',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'calculator';
    const PANEL_ID = 'calculator';
    const HISTORY_LIMIT = 20;

    const en = {
      panel: 'Calculator',
      title: 'Calculator',
      subtitle: 'Type an expression or use the keypad. Supports + − × ÷, percentage %, remainder mod, power ^ and parentheses. Press Enter, = or Record to keep the result.',
      inputLabel: 'Expression',
      placeholder: 'e.g. 105 × 5% or 10 mod 3',
      resultLabel: 'Result',
      record: 'Record',
      copyResult: 'Copy result',
      keypadLabel: 'Calculator keypad',
      keyClear: 'AC (clear expression)',
      keyOpen: 'Left parenthesis',
      keyClose: 'Right parenthesis',
      keyBackspace: 'Backspace',
      keyPercent: 'Percentage',
      keyPower: 'Power',
      keyMultiply: 'Multiply',
      keyDivide: 'Divide',
      keyMinus: 'Minus',
      keyPlus: 'Plus',
      keyDecimal: 'Decimal point',
      keyEquals: 'Equals',
      processTitle: 'Calculation & results',
      settingsLabel: 'Display settings',
      clearAllLabel: 'Clear all',
      copyEntryLabel: 'Copy this result',
      historyEmpty: 'Nothing recorded yet. Press Enter to keep a result.',
      historyNote: 'History lasts until DSH restarts. It is not saved with your sessions.',
      settingsTitle: 'Display settings',
      decimalsLabel: 'Decimal places',
      decimalsInteger: 'Integer',
      decimalsOne: '1 decimal place',
      decimalsTwo: '2 decimal places',
      decimalsThree: '3 decimal places',
      decimalsFour: '4 decimal places',
      decimalsUnlimited: 'Unlimited',
      roundingLabel: 'Rounding',
      roundingHalfUp: 'Round half up',
      roundingCeil: 'Round up',
      roundingFloor: 'Round down',
      settingsNote: 'Display settings last until DSH restarts.',
      done: 'Done',
      statusEmpty: 'Type an expression first.',
      statusRecorded: 'Recorded.',
      statusDuplicate: 'Already the newest entry.',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      reuseEntry: 'Reuse {expression}',
      errorUnexpectedChar: 'Unsupported character "{char}" at position {position}.',
      errorMissingOperand: 'Missing a number or "(" near position {position}.',
      errorExpectedCloseParen: 'Missing ")" for the group that starts at position {position}.',
      errorNumberFormat: 'Invalid number at position {position}.',
      errorUnexpectedToken: 'Cannot parse "{token}" at position {position}.',
      errorDivideByZero: 'Cannot divide by zero (operator at position {position}).',
      errorOverflow: 'The result is too large to display.',
    };

    const zh = {
      panel: '计算器',
      title: '计算器',
      subtitle: '输入算式或使用下方按键：支持 + − × ÷、百分比 %、取余 mod、乘方 ^ 与括号，按 Enter、= 或记录保存结果。',
      inputLabel: '算式',
      placeholder: '例如 105 × 5% 或 10 mod 3',
      resultLabel: '结果',
      record: '记录',
      copyResult: '复制结果',
      keypadLabel: '计算器键盘',
      keyClear: 'AC（清除算式）',
      keyOpen: '左括号',
      keyClose: '右括号',
      keyBackspace: '退格',
      keyPercent: '百分比',
      keyPower: '乘方',
      keyMultiply: '乘',
      keyDivide: '除',
      keyMinus: '减',
      keyPlus: '加',
      keyDecimal: '小数点',
      keyEquals: '等于',
      processTitle: '计算过程与结果',
      settingsLabel: '显示设置',
      clearAllLabel: '清除全部',
      copyEntryLabel: '复制这笔结果',
      historyEmpty: '还没有记录，按 Enter 保存一条。',
      historyNote: '历史保留到重新启动 DSH 为止，不会写入会话。',
      settingsTitle: '显示设置',
      decimalsLabel: '小数位数',
      decimalsInteger: '整数',
      decimalsOne: '小数 1 位',
      decimalsTwo: '小数 2 位',
      decimalsThree: '小数 3 位',
      decimalsFour: '小数 4 位',
      decimalsUnlimited: '不限制',
      roundingLabel: '进位方式',
      roundingHalfUp: '四舍五入',
      roundingCeil: '无条件进位',
      roundingFloor: '无条件舍去',
      settingsNote: '设置保留到重新启动 DSH 为止。',
      done: '完成',
      statusEmpty: '请先输入算式。',
      statusRecorded: '已记录。',
      statusDuplicate: '与最新一条记录相同。',
      copied: '已复制',
      copyFailed: '复制失败',
      reuseEntry: '使用算式 {expression}',
      errorUnexpectedChar: '不支持的字元「{char}」（第 {position} 个字符）',
      errorMissingOperand: '第 {position} 个字符附近缺少数字或括号',
      errorExpectedCloseParen: '从第 {position} 个字符开始的括号缺少右括号',
      errorNumberFormat: '数字格式错误（第 {position} 个字符）',
      errorUnexpectedToken: '第 {position} 个字符附近有无法解析的「{token}」',
      errorDivideByZero: '不能除以零（第 {position} 个字符的运算符）',
      errorOverflow: '结果太大，无法显示。',
    };

    const zhTW = {
      panel: '計算機',
      title: '計算機',
      subtitle: '輸入算式或使用下方按鍵：支援 + − × ÷、百分比 %、取餘數 mod、次方 ^ 與括號，按 Enter、= 或記錄儲存結果。',
      inputLabel: '算式',
      placeholder: '例如 105 × 5% 或 10 mod 3',
      resultLabel: '結果',
      record: '記錄',
      copyResult: '複製結果',
      keypadLabel: '計算機鍵盤',
      keyClear: 'AC（清除算式）',
      keyOpen: '左括號',
      keyClose: '右括號',
      keyBackspace: '退格',
      keyPercent: '百分比',
      keyPower: '次方',
      keyMultiply: '乘',
      keyDivide: '除',
      keyMinus: '減',
      keyPlus: '加',
      keyDecimal: '小數點',
      keyEquals: '等於',
      processTitle: '計算過程與結果',
      settingsLabel: '顯示設定',
      clearAllLabel: '清除全部',
      copyEntryLabel: '複製這筆結果',
      historyEmpty: '還沒有紀錄，按 Enter 儲存一筆。',
      historyNote: '紀錄保留到重新啟動 DSH 為止，不會寫入工作階段。',
      settingsTitle: '顯示設定',
      decimalsLabel: '小數位數',
      decimalsInteger: '整數',
      decimalsOne: '小數 1 位',
      decimalsTwo: '小數 2 位',
      decimalsThree: '小數 3 位',
      decimalsFour: '小數 4 位',
      decimalsUnlimited: '不限制',
      roundingLabel: '進位方式',
      roundingHalfUp: '四捨五入',
      roundingCeil: '無條件進位',
      roundingFloor: '無條件捨去',
      settingsNote: '設定保留到重新啟動 DSH 為止。',
      done: '完成',
      statusEmpty: '請先輸入算式。',
      statusRecorded: '已記錄。',
      statusDuplicate: '與最新一筆紀錄相同。',
      copied: '已複製',
      copyFailed: '複製失敗',
      reuseEntry: '使用算式 {expression}',
      errorUnexpectedChar: '不支援的字元「{char}」（第 {position} 個字元）',
      errorMissingOperand: '第 {position} 個字元附近缺少數字或括號',
      errorExpectedCloseParen: '從第 {position} 個字元開始的括號缺少右括號',
      errorNumberFormat: '數字格式錯誤（第 {position} 個字元）',
      errorUnexpectedToken: '第 {position} 個字元附近有無法解析的「{token}」',
      errorDivideByZero: '不能除以零（第 {position} 個字元的運算子）',
      errorOverflow: '結果太大，無法顯示。',
    };

    /* calc-evaluator:start */
    /** A parse or evaluation failure carrying a stable code and its position. */
    class CalculatorError extends Error {
      constructor(code, params) {
        super(code);
        this.name = 'CalculatorError';
        this.code = code;
        this.params = params ?? {};
      }
    }

    const DEFAULT_SETTINGS = Object.freeze({ decimals: 'unlimited', rounding: 'half-up' });
    const DECIMAL_KEYS = Object.freeze(['integer', 'one', 'two', 'three', 'four', 'unlimited']);
    const ROUNDING_KEYS = Object.freeze(['half-up', 'ceil', 'floor']);
    const DECIMAL_PLACES = Object.freeze({ integer: 0, one: 1, two: 2, three: 3, four: 4 });
    const PRETTY_OPERATOR = Object.freeze({ '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^', mod: 'mod' });

    /** Map the operator, digit and percent forms an IME produces onto the ASCII the parser reads. */
    function normalizeExpression(source) {
      return String(source)
        .replace(/[×✕xX]/g, '*')
        .replace(/÷/g, '/')
        .replace(/[−–—]/g, '-')
        .replace(/[（]/g, '(')
        .replace(/[）]/g, ')')
        .replace(/[＋]/g, '+')
        .replace(/[－]/g, '-')
        .replace(/[＊]/g, '*')
        .replace(/[／]/g, '/')
        .replace(/[％]/g, '%')
        .replace(/[０-９]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xFEE0));
    }

    /** One token with its position in the (length-preserving) normalized source. */
    function tokenizeExpression(source) {
      const tokens = [];
      let index = 0;
      while (index < source.length) {
        const char = source[index];
        if (/\s/u.test(char)) { index += 1; continue; }
        if (/[0-9.]/u.test(char)) {
          let end = index;
          while (end < source.length && /[0-9.]/u.test(source[end])) end += 1;
          const raw = source.slice(index, end);
          const firstDot = raw.indexOf('.');
          if (firstDot !== -1 && raw.indexOf('.', firstDot + 1) !== -1) {
            throw new CalculatorError('number-format', { position: index + raw.indexOf('.', firstDot + 1) + 1 });
          }
          if (raw === '.') throw new CalculatorError('number-format', { position: index + 1 });
          tokens.push({ type: 'number', value: Number(raw), start: index, end });
          index = end;
          continue;
        }
        if (/[A-Za-z]/u.test(char)) {
          if (!/^mod/iu.test(source.slice(index))) {
            throw new CalculatorError('unexpected-char', { char, position: index + 1 });
          }
          tokens.push({ type: 'mod', start: index, end: index + 3 });
          index += 3;
          continue;
        }
        if ('+-*/%^()'.includes(char)) {
          tokens.push({ type: char, start: index, end: index + 1 });
          index += 1;
          continue;
        }
        throw new CalculatorError('unexpected-char', { char, position: index + 1 });
      }
      return tokens;
    }

    /** Render a value without binary floating-point noise and without exponent noise. */
    function formatCompact(value) {
      if (!Number.isFinite(value)) throw new CalculatorError('overflow');
      const finite = Object.is(value, -0) ? 0 : value;
      const rounded = Number.parseFloat(finite.toPrecision(12));
      const magnitude = Math.abs(rounded);
      if (magnitude !== 0 && (magnitude >= 1e15 || magnitude < 1e-9)) {
        return rounded.toExponential(6).replace(/\.?0+e/, 'e');
      }
      return String(rounded);
    }

    /** Render a result under the page's decimal-place and rounding settings. */
    function formatDisplay(value, settings) {
      if (!Number.isFinite(value)) throw new CalculatorError('overflow');
      const options = settings ?? DEFAULT_SETTINGS;
      const decimals = DECIMAL_PLACES[options.decimals];
      if (decimals === undefined) return formatCompact(value);
      const factor = 10 ** decimals;
      const scaled = Number.parseFloat((value * factor).toPrecision(15));
      if (!Number.isFinite(scaled)) throw new CalculatorError('overflow');
      let rounded;
      if (options.rounding === 'ceil') rounded = Math.ceil(scaled);
      else if (options.rounding === 'floor') rounded = Math.floor(scaled);
      else rounded = scaled < 0 ? -Math.round(-scaled) : Math.round(scaled);
      const result = rounded / factor;
      if (!Number.isFinite(result)) throw new CalculatorError('overflow');
      return result.toFixed(decimals);
    }

    /**
     * Parse one expression into an AST, evaluating as it builds. Supports
     * + - * / ^, the `mod` keyword, postfix `%` and parentheses; `^` is
     * right-associative, and additive percentages follow the calculator
     * convention A ± B% = A ± A × B / 100.
     */
    function parseExpressionSource(source) {
      const original = String(source);
      const normalizedSource = normalizeExpression(original);
      const tokens = tokenizeExpression(normalizedSource);
      if (tokens.length === 0) throw new CalculatorError('missing-operand', { position: 1 });
      let position = 0;
      const peek = () => tokens[position];
      const endPosition = () => original.length + 1;
      const tokenText = token => original.slice(token.start, token.end);
      const fail = (code, params) => { throw new CalculatorError(code, params); };
      const ensureOperand = (token) => {
        if (token === undefined) fail('missing-operand', { position: endPosition() });
        fail('missing-operand', { position: token.start + 1 });
      };

      const parsePrimary = () => {
        const token = peek();
        if (token === undefined) return ensureOperand(token);
        if (token.type === 'number') {
          position += 1;
          return { type: 'number', value: token.value };
        }
        if (token.type === '(') {
          position += 1;
          const expression = parseExpression();
          const close = peek();
          if (close === undefined || close.type !== ')') {
            fail('expected-close-paren', { position: close === undefined ? endPosition() : close.start + 1 });
          }
          position += 1;
          return { type: 'group', expression, value: nodeValue(expression) };
        }
        return ensureOperand(token);
      };

      const parsePostfix = () => {
        let node = parsePrimary();
        const token = peek();
        if (token !== undefined && token.type === '%') {
          position += 1;
          node = { type: 'percent', operand: node, value: nodeValue(node) / 100 };
        }
        return node;
      };

      const parsePower = () => {
        const base = parsePostfix();
        const token = peek();
        if (token === undefined || token.type !== '^') return base;
        position += 1;
        const exponent = parseUnary();
        const value = Math.pow(nodeValue(base), nodeValue(exponent));
        if (!Number.isFinite(value)) fail('overflow', {});
        return { type: 'binary', op: '^', left: base, right: exponent, value };
      };

      const parseUnary = () => {
        const token = peek();
        if (token !== undefined && (token.type === '+' || token.type === '-')) {
          position += 1;
          const operand = parseUnary();
          return { type: 'unary', op: token.type, operand, value: token.type === '-' ? -nodeValue(operand) : nodeValue(operand) };
        }
        return parsePower();
      };

      const parseTerm = () => {
        let left = parseUnary();
        for (;;) {
          const token = peek();
          if (token === undefined || (token.type !== '*' && token.type !== '/' && token.type !== 'mod')) return left;
          position += 1;
          const right = parseUnary();
          const leftValue = nodeValue(left);
          const rightValue = nodeValue(right);
          if (token.type !== '*' && rightValue === 0) fail('divide-by-zero', { position: token.start + 1 });
          const value = token.type === '*' ? leftValue * rightValue
            : token.type === '/' ? leftValue / rightValue
              : leftValue % rightValue;
          if (!Number.isFinite(value)) fail('overflow', {});
          left = { type: 'binary', op: token.type, left, right, value };
        }
      };

      const parseExpression = () => {
        let left = parseTerm();
        for (;;) {
          const token = peek();
          if (token === undefined || (token.type !== '+' && token.type !== '-')) return left;
          position += 1;
          const right = parseTerm();
          const leftValue = nodeValue(left);
          const rightValue = nodeValue(right);
          const additive = right.type === 'percent';
          const value = additive
            ? (token.type === '+' ? leftValue + leftValue * rightValue : leftValue - leftValue * rightValue)
            : (token.type === '+' ? leftValue + rightValue : leftValue - rightValue);
          if (!Number.isFinite(value)) fail('overflow', {});
          left = { type: 'binary', op: token.type, left, right, value, additive };
        }
      };

      const root = parseExpression();
      if (position !== tokens.length) {
        const token = tokens[position];
        fail('unexpected-token', { token: tokenText(token), position: token.start + 1 });
      }
      if (!Number.isFinite(nodeValue(root))) fail('overflow', {});
      return root;
    }

    /** Read an AST node's evaluated value. */
    function nodeValue(node) {
      return node.value;
    }

    /** Render one node; `expanded` replaces percentages with their decimals. */
    function displayNode(node, expanded) {
      switch (node.type) {
        case 'number':
          return formatCompact(node.value);
        case 'percent':
          return expanded ? formatCompact(node.value) : `${displayNode(node.operand, false)}%`;
        case 'group':
          return `(${displayNode(node.expression, expanded)})`;
        case 'unary': {
          const inner = displayNode(node.operand, expanded);
          const wrapped = node.operand.type === 'binary' ? `(${inner})` : inner;
          return `${node.op === '-' ? '−' : '+'}${wrapped}`;
        }
        case 'binary': {
          const left = displayNode(node.left, expanded);
          const operator = PRETTY_OPERATOR[node.op] ?? node.op;
          if (expanded && node.additive) {
            const repeated = node.left.type === 'binary' ? `(${left})` : left;
            return `${repeated} ${operator} ${repeated} × ${formatCompact(nodeValue(node.right))}`;
          }
          return `${left} ${operator} ${displayNode(node.right, expanded)}`;
        }
        default:
          return '';
      }
    }

    /** Evaluate one expression and return its value plus both display forms. */
    function evaluateExpression(source) {
      const root = parseExpressionSource(source);
      return {
        value: nodeValue(root),
        normalized: displayNode(root, false),
        expanded: displayNode(root, true),
      };
    }

    /** Translate a CalculatorError into the dictionary sentence shown by the page. */
    function describeCalculatorError(error, t) {
      const params = (error && error.params) || {};
      switch (error && error.code) {
        case 'unexpected-char':
          return t('errorUnexpectedChar', { char: params.char ?? '?', position: params.position ?? 1 });
        case 'missing-operand':
          return t('errorMissingOperand', { position: params.position ?? 1 });
        case 'expected-close-paren':
          return t('errorExpectedCloseParen', { position: params.position ?? 1 });
        case 'number-format':
          return t('errorNumberFormat', { position: params.position ?? 1 });
        case 'divide-by-zero':
          return t('errorDivideByZero', { position: params.position ?? 1 });
        case 'overflow':
          return t('errorOverflow');
        default:
          return t('errorUnexpectedToken', { token: params.token ?? '?', position: params.position ?? 1 });
      }
    }
    /* calc-evaluator:end */

    /**
     * Plugin-scoped history source: plain getSnapshot/subscribe so the renderer
     * binds it as a component hook, plus narrow record/clear actions. Entries
     * keep the normalized expression, the percent-expanded process and the raw
     * value, so display settings can re-format them later.
     */
    function createHistory() {
      let entries = [];
      let nextId = 1;
      const listeners = new Set();
      const publish = (next) => {
        entries = next;
        for (const listener of [...listeners]) listener();
      };
      return {
        getSnapshot: () => entries,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        record: (entry) => {
          if (entries.length > 0 && entries[0].normalized === entry.normalized && entries[0].value === entry.value) {
            return false;
          }
          publish([{ ...entry, id: nextId++ }, ...entries].slice(0, HISTORY_LIMIT));
          return true;
        },
        clear: () => {
          if (entries.length === 0) return;
          publish([]);
        },
      };
    }

    /** Plugin-scoped decimal-place and rounding preference. */
    function createDisplaySettings() {
      let value = { ...DEFAULT_SETTINGS };
      const listeners = new Set();
      const publish = (next) => {
        value = next;
        for (const listener of [...listeners]) listener();
      };
      return {
        getSnapshot: () => value,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        update: (patch) => {
          const next = { ...value, ...patch };
          if (!DECIMAL_KEYS.includes(next.decimals)) next.decimals = value.decimals;
          if (!ROUNDING_KEYS.includes(next.rounding)) next.rounding = value.rounding;
          if (next.decimals === value.decimals && next.rounding === value.rounding) return;
          publish(next);
        },
      };
    }

    const CSS = `
.dsh-calc-page{--dsh-calc-accent:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));--dsh-scrollbar-width:9px;--dsh-scrollbar-thumb-border:2px;height:100%;min-height:0;overflow:auto;scrollbar-gutter:stable;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.6;}
.dsh-calc-content{box-sizing:border-box;width:100%;max-width:1080px;margin:0 auto;padding:0 clamp(24px,4vw,48px) 48px;}
.dsh-calc-head{padding-top:28px;margin-bottom:24px;}
html[data-platform='darwin'] .dsh-calc-head{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}
.dsh-calc-head h1{margin:0;font-size:20px;line-height:28px;font-weight:500;}
.dsh-calc-sub{margin:8px 0 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,340px);gap:24px;align-items:stretch;}
.dsh-calc-left{min-width:0;}
.dsh-calc-card{display:grid;gap:16px;padding:20px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);}
.dsh-calc-field{display:grid;gap:6px;}
.dsh-calc-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-input{box-sizing:border-box;width:100%;height:52px;padding:0 14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:22px;}
.dsh-calc-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.85;}
.dsh-calc-input:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
.dsh-calc-resultRow{display:flex;align-items:baseline;justify-content:space-between;gap:16px;min-height:44px;padding:0 2px;}
.dsh-calc-result{min-width:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:30px;line-height:40px;font-weight:500;text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}
.dsh-calc-feedback{min-height:20px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-feedbackSuccess{color:var(--dsw-alias-state-success-primary);}
.dsh-calc-feedbackError{color:var(--dsw-alias-state-error-primary);}
.dsh-calc-actions{display:flex;flex-wrap:wrap;gap:8px;}
.dsh-calc-button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:16px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;}
.dsh-calc-button:disabled{opacity:.45;cursor:default;}
.dsh-calc-buttonPrimary{border-color:var(--dsh-calc-accent);color:var(--dsh-calc-accent);font-weight:500;}
.dsh-calc-button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
@media (hover: hover){.dsh-calc-button:hover:enabled{background:var(--dsw-alias-interactive-bg-hover);}}
.dsh-calc-button:active:enabled{background:var(--dsw-alias-interactive-bg-active);}
.dsh-calc-keypad{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(5,44px);grid-template-areas:"ac open close back pct" "seven eight nine divide power" "four five six multiply equals" "one two three minus equals" "zero zero dot plus equals";gap:8px;}
.dsh-calc-key{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;height:100%;padding:0;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:18px;line-height:1;cursor:pointer;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}
.dsh-calc-key:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
@media (hover: hover){.dsh-calc-key:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsh-calc-key:active{background:var(--dsw-alias-interactive-bg-active);}
.dsh-calc-keyFunction{background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);color:var(--dsw-alias-label-secondary);font-size:15px;}
.dsh-calc-keyOperator{color:var(--dsh-calc-accent);font-size:20px;}
.dsh-calc-keyEquals{border-color:var(--dsh-calc-accent);background:color-mix(in srgb,var(--dsh-calc-accent) 12%,transparent);color:var(--dsh-calc-accent);font-size:22px;font-weight:500;}
@media (hover: hover){.dsh-calc-keyEquals:hover{background:color-mix(in srgb,var(--dsh-calc-accent) 20%,transparent);}}
.dsh-calc-keyEquals:active{background:color-mix(in srgb,var(--dsh-calc-accent) 26%,transparent);}
.dsh-calc-side{position:relative;min-width:0;min-height:480px;}
.dsh-calc-sideInner{position:absolute;inset:0;display:flex;flex-direction:column;min-height:0;box-sizing:border-box;overflow:hidden;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);}
.dsh-calc-sideHead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px 10px;border-bottom:0.5px solid var(--dsw-alias-border-l1);}
.dsh-calc-sideHead h2{margin:0;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-secondary);}
.dsh-calc-sideActions{display:flex;gap:2px;}
.dsh-calc-iconButton{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;}
.dsh-calc-iconButton:disabled{opacity:.4;cursor:default;}
.dsh-calc-iconButton:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
@media (hover: hover){.dsh-calc-iconButton:hover:enabled{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsh-calc-iconButton:active:enabled{background:var(--dsw-alias-interactive-bg-active);}
.dsh-calc-sideList{flex:1;min-height:0;overflow:auto;padding:8px;}
.dsh-calc-sideNote{margin:0;padding:10px 16px 14px;border-top:0.5px solid var(--dsw-alias-border-l1);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-entries{display:grid;gap:2px;list-style:none;margin:0;padding:0;}
.dsh-calc-entry{display:flex;align-items:flex-start;gap:2px;border-radius:var(--dsw-radius-md,8px);}
@media (hover: hover){.dsh-calc-entry:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsh-calc-entryBody{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:10px 6px 10px 10px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;}
.dsh-calc-entryBody:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;}
.dsh-calc-entryExpression{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
.dsh-calc-entryStep{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);opacity:.85;overflow-wrap:anywhere;}
.dsh-calc-entryResult{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:17px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}
.dsh-calc-entryCopy{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-top:6px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;}
.dsh-calc-entryCopy:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;}
@media (hover: hover){.dsh-calc-entryCopy:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsh-calc-empty{margin:0;padding:12px 6px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-overlay{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--dsw-alias-bg-mask-1,rgba(15,23,42,.32));}
.dsh-calc-dialog{box-sizing:border-box;width:min(420px,100%);border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 16px 48px rgba(0,0,0,.24);}
.dsh-calc-dialogHead{padding:18px 20px 0;}
.dsh-calc-dialogHead h2{margin:0;font-size:16px;line-height:24px;font-weight:500;}
.dsh-calc-dialogBody{display:grid;gap:16px;padding:16px 20px 4px;}
.dsh-calc-setting{display:grid;gap:6px;}
.dsh-calc-settingLabel{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-select{box-sizing:border-box;width:100%;height:34px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;}
.dsh-calc-select:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
.dsh-calc-dialogNote{margin:0;padding:0 20px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-dialogFoot{display:flex;justify-content:flex-end;padding:16px 20px 18px;}
@media (max-width:900px){.dsh-calc-layout{grid-template-columns:minmax(0,1fr);}.dsh-calc-side{position:static;min-height:0;}.dsh-calc-sideInner{position:static;height:auto;max-height:460px;}.dsh-calc-sideList{max-height:320px;}}
@media (max-width:767px){.dsh-calc-content{padding-inline:20px;}}
`;

    /* calc-keypad:start */
    /**
     * On-screen keypad. Every grid area name here must appear in the CSS
     * `grid-template-areas`; spans (the double-width 0 and the tall equals)
     * live in that CSS, not in this list.
     */
    const KEYPAD = [
      { area: 'ac', label: 'AC', kind: 'function', action: 'clear', aria: 'keyClear' },
      { area: 'open', label: '(', kind: 'function', insert: '(', aria: 'keyOpen' },
      { area: 'close', label: ')', kind: 'function', insert: ')', aria: 'keyClose' },
      { area: 'back', icon: 'backspace', kind: 'function', action: 'backspace', aria: 'keyBackspace' },
      { area: 'pct', label: '%', kind: 'operator', insert: '%', aria: 'keyPercent' },
      { area: 'seven', label: '7', insert: '7' },
      { area: 'eight', label: '8', insert: '8' },
      { area: 'nine', label: '9', insert: '9' },
      { area: 'divide', label: '÷', kind: 'operator', insert: '÷', aria: 'keyDivide' },
      { area: 'power', label: '^', kind: 'operator', insert: '^', aria: 'keyPower' },
      { area: 'four', label: '4', insert: '4' },
      { area: 'five', label: '5', insert: '5' },
      { area: 'six', label: '6', insert: '6' },
      { area: 'multiply', label: '×', kind: 'operator', insert: '×', aria: 'keyMultiply' },
      { area: 'equals', label: '=', kind: 'equals', action: 'equals', aria: 'keyEquals' },
      { area: 'one', label: '1', insert: '1' },
      { area: 'two', label: '2', insert: '2' },
      { area: 'three', label: '3', insert: '3' },
      { area: 'minus', label: '−', kind: 'operator', insert: '−', aria: 'keyMinus' },
      { area: 'zero', label: '0', insert: '0' },
      { area: 'dot', label: '.', insert: '.', aria: 'keyDecimal' },
      { area: 'plus', label: '+', kind: 'operator', insert: '+', aria: 'keyPlus' },
    ];

    /** Append one key; a second decimal point in the same number is ignored. */
    function appendKey(previous, text) {
      if (text === '.') {
        const tail = previous.split(/[^0-9.]/).pop() ?? '';
        if (tail.includes('.')) return previous;
      }
      return previous + text;
    }
    /* calc-keypad:end */

    /** Decorative calculator glyph on the sidebar's 16/18px grid; the row owns the label. */
    function CalculatorIcon({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('rect', { x: 3.2, y: 2.4, width: 17.6, height: 19.2, rx: 3, stroke: 'currentColor', strokeWidth: 2.2 }),
        h('rect', { x: 6.4, y: 6, width: 11.2, height: 3, rx: 0.9, fill: 'currentColor' }),
        h('circle', { cx: 8, cy: 13.6, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 12, cy: 13.6, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 16, cy: 13.6, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 8, cy: 18, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 12, cy: 18, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 16, cy: 18, r: 1.55, fill: 'currentColor' }),
      );
    }

    /** Backspace glyph for the keypad; the key's aria-label names the action. */
    function BackspaceIcon() {
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 20 20', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('path', {
          d: 'M7.4 4.5h8.1a1.6 1.6 0 0 1 1.6 1.6v7.8a1.6 1.6 0 0 1-1.6 1.6H7.4L2.9 10z',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M9.4 8.2l4.2 3.6M13.6 8.2l-4.2 3.6',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
        }),
      );
    }

    function SettingsIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('path', {
          d: 'M6.97 1.48 L9.03 1.48 L9.27 3.27 L10.45 3.76 L11.88 2.66 L13.34 4.12 L12.24 5.55 L12.73 6.73 L14.52 6.97 L14.52 9.03 L12.73 9.27 L12.24 10.45 L13.34 11.88 L11.88 13.34 L10.45 12.24 L9.27 12.73 L9.03 14.52 L6.97 14.52 L6.73 12.73 L5.55 12.24 L4.12 13.34 L2.66 11.88 L3.76 10.45 L3.27 9.27 L1.48 9.03 L1.48 6.97 L3.27 6.73 L3.76 5.55 L2.66 4.12 L4.12 2.66 L5.55 3.76 L6.73 3.27 Z M6 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0 Z',
          fill: 'currentColor',
          fillRule: 'evenodd',
          clipRule: 'evenodd',
        }),
      );
    }

    function TrashIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('path', {
          d: 'M2.8 4.2h10.4M6.2 4.2V2.8h3.6v1.4M4.4 4.2l.55 8.4a.8.8 0 0 0 .8.6h4.5a.8.8 0 0 0 .8-.6l.55-8.4M6.7 6.6v4.8M9.3 6.6v4.8',
          stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
      );
    }

    function CopyIcon() {
      return h('svg', {
        width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('rect', { x: 5.4, y: 2.6, width: 8, height: 9.4, rx: 1.4, stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', { d: 'M10.3 12v.6a1.4 1.4 0 0 1-1.4 1.4H3.4A1.4 1.4 0 0 1 2 12.6V5.7a1.4 1.4 0 0 1 1.4-1.4H4', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }),
      );
    }

    function CheckIcon() {
      return h('svg', {
        width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('path', {
          d: 'M2.8 8.6l3.1 3.1 7.3-7.3', stroke: 'currentColor', strokeWidth: 1.6,
          strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
      );
    }

    /** Display-settings dialog with a locked backdrop, focus trap and Escape handling. */
    function SettingsDialog({ t, settings, onChange, onClose }) {
      const dialogRef = React.useRef(null);
      const closeRef = React.useRef(onClose);
      closeRef.current = onClose;

      React.useEffect(() => {
        const node = dialogRef.current;
        const previous = document.activeElement;
        const focusable = () => (node === null ? [] : Array.from(node.querySelectorAll('button, select')));
        const first = focusable()[0];
        if (first !== undefined) first.focus();
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            closeRef.current();
            return;
          }
          if (event.key !== 'Tab') return;
          const items = focusable();
          if (items.length === 0) return;
          const firstItem = items[0];
          const lastItem = items[items.length - 1];
          if (event.shiftKey && document.activeElement === firstItem) {
            event.preventDefault();
            lastItem.focus();
          } else if (!event.shiftKey && document.activeElement === lastItem) {
            event.preventDefault();
            firstItem.focus();
          }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
          document.removeEventListener('keydown', onKeyDown);
          if (previous instanceof HTMLElement) previous.focus();
        };
      }, []);

      const decimalsOptions = [
        ['integer', t('decimalsInteger')],
        ['one', t('decimalsOne')],
        ['two', t('decimalsTwo')],
        ['three', t('decimalsThree')],
        ['four', t('decimalsFour')],
        ['unlimited', t('decimalsUnlimited')],
      ];
      const roundingOptions = [
        ['half-up', t('roundingHalfUp')],
        ['ceil', t('roundingCeil')],
        ['floor', t('roundingFloor')],
      ];

      return h('div', {
        className: 'dsh-calc-overlay',
        onClick: (event) => { if (event.target === event.currentTarget) closeRef.current(); },
      },
        h('div', {
          ref: dialogRef,
          className: 'dsh-calc-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'dsh-calc-settings-title',
        },
          h('div', { className: 'dsh-calc-dialogHead' },
            h('h2', { id: 'dsh-calc-settings-title' }, t('settingsTitle')),
          ),
          h('div', { className: 'dsh-calc-dialogBody' },
            h('label', { className: 'dsh-calc-setting' },
              h('span', { className: 'dsh-calc-settingLabel' }, t('decimalsLabel')),
              h('select', {
                className: 'dsh-calc-select',
                value: settings.decimals,
                onChange: (event) => { onChange({ decimals: event.target.value }); },
              }, decimalsOptions.map(([value, label]) => h('option', { key: value, value }, label))),
            ),
            h('label', { className: 'dsh-calc-setting' },
              h('span', { className: 'dsh-calc-settingLabel' }, t('roundingLabel')),
              h('select', {
                className: 'dsh-calc-select',
                value: settings.rounding,
                onChange: (event) => { onChange({ rounding: event.target.value }); },
              }, roundingOptions.map(([value, label]) => h('option', { key: value, value }, label))),
            ),
          ),
          h('p', { className: 'dsh-calc-dialogNote' }, t('settingsNote')),
          h('div', { className: 'dsh-calc-dialogFoot' },
            h('button', { type: 'button', className: 'dsh-calc-button dsh-calc-buttonPrimary', onClick: () => { closeRef.current(); } }, t('done')),
          ),
        ),
      );
    }

    /**
     * Main-area calculator page: expression input and keypad on the left, the
     * recorded calculation process on the right, and one polite feedback line.
     *
     * The page has no return control of its own: like the shipped global pages,
     * any Session row in the left sidebar returns to the conversation, and that
     * keeps keyboard focus on the control the user just used.
     */
    function CalculatorPage(props) {
      const { t, useHistory, useSettings, pushEntry, clearHistory, updateSettings } = props;
      const [expression, setExpression] = React.useState('');
      const [error, setError] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const [copiedId, setCopiedId] = React.useState(null);
      const [settingsOpen, setSettingsOpen] = React.useState(false);
      const inputRef = React.useRef(null);
      const entries = useHistory(value => value);
      const settings = useSettings(value => value);

      const preview = React.useMemo(() => {
        if (expression.trim() === '') return null;
        try {
          return evaluateExpression(expression);
        } catch (_error) {
          return null;
        }
      }, [expression]);

      const displayed = React.useMemo(() => {
        if (preview === null) return null;
        try {
          return formatDisplay(preview.value, settings);
        } catch (_error) {
          return null;
        }
      }, [preview, settings]);

      React.useEffect(() => {
        if (copiedId === null) return undefined;
        const timer = window.setTimeout(() => { setCopiedId(null); }, 1600);
        return () => { window.clearTimeout(timer); };
      }, [copiedId]);

      const resetFeedback = () => {
        setError(null);
        setNotice(null);
      };

      const focusInput = () => {
        if (inputRef.current !== null) inputRef.current.focus();
      };

      const record = (refocus) => {
        const trimmed = expression.trim();
        if (trimmed === '') {
          setError(null);
          setNotice({ key: 'statusEmpty', tone: 'info' });
          if (refocus) focusInput();
          return;
        }
        try {
          const result = evaluateExpression(trimmed);
          setError(null);
          const added = pushEntry({
            expression: trimmed,
            normalized: result.normalized,
            expanded: result.expanded,
            value: result.value,
          });
          setNotice({ key: added ? 'statusRecorded' : 'statusDuplicate', tone: added ? 'success' : 'info' });
        } catch (caught) {
          setError(caught);
          setNotice(null);
        }
        if (refocus) focusInput();
      };

      const copyResult = async () => {
        if (displayed === null) return;
        try {
          await navigator.clipboard.writeText(displayed);
          setError(null);
          setNotice({ key: 'copied', tone: 'success' });
        } catch (_error) {
          setError(null);
          setNotice({ key: 'copyFailed', tone: 'error' });
        }
      };

      const copyEntry = async (entry, event) => {
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(formatDisplay(entry.value, settings));
          setCopiedId(entry.id);
        } catch (_error) {
          setNotice({ key: 'copyFailed', tone: 'error' });
        }
      };

      const reuse = (entry) => {
        setExpression(entry.expression);
        resetFeedback();
        focusInput();
      };

      const pressKey = (key, event) => {
        if (key.action === 'equals') {
          record(event.detail > 0);
          return;
        }
        if (key.action === 'clear') {
          setExpression('');
          resetFeedback();
        } else if (key.action === 'backspace') {
          setExpression(previous => previous.slice(0, -1));
          resetFeedback();
        } else if (key.insert !== undefined) {
          setExpression(previous => appendKey(previous, key.insert));
          resetFeedback();
        }
        // A pointer press continues on the physical keyboard from the display;
        // a keyboard or assistive-technology activation keeps focus on the
        // keypad so Tab and Enter stay usable without a pointer.
        if (event.detail > 0) focusInput();
      };

      const feedback = error !== null
        ? { text: describeCalculatorError(error, t), tone: 'error' }
        : notice !== null ? { text: t(notice.key), tone: notice.tone } : null;
      const feedbackClass = feedback === null ? 'dsh-calc-feedback'
        : feedback.tone === 'error' ? 'dsh-calc-feedback dsh-calc-feedbackError'
          : feedback.tone === 'success' ? 'dsh-calc-feedback dsh-calc-feedbackSuccess'
            : 'dsh-calc-feedback';

      return h('section', { className: 'dsh-calc-page', 'aria-label': t('title') },
        h('style', null, CSS),
        h('div', { className: 'dsh-calc-content' },
          h('header', { className: 'dsh-calc-head' },
            h('h1', null, t('title')),
            h('p', { className: 'dsh-calc-sub' }, t('subtitle')),
          ),
          h('div', { className: 'dsh-calc-layout' },
            h('div', { className: 'dsh-calc-left' },
              h('form', {
                className: 'dsh-calc-card',
                onSubmit: (event) => { event.preventDefault(); record(true); },
              },
                h('div', { className: 'dsh-calc-field' },
                  h('label', { className: 'dsh-calc-label', htmlFor: 'dsh-calc-input' }, t('inputLabel')),
                  h('input', {
                    id: 'dsh-calc-input',
                    ref: inputRef,
                    className: 'dsh-calc-input',
                    type: 'text',
                    inputMode: 'text',
                    autoComplete: 'off',
                    spellCheck: false,
                    autoFocus: true,
                    placeholder: t('placeholder'),
                    value: expression,
                    onChange: (event) => {
                      setExpression(event.target.value);
                      resetFeedback();
                    },
                    'aria-invalid': error !== null ? true : undefined,
                    'aria-describedby': 'dsh-calc-feedback',
                  }),
                ),
                h('div', { className: 'dsh-calc-resultRow' },
                  h('span', { className: 'dsh-calc-label', id: 'dsh-calc-result-label' }, t('resultLabel')),
                  h('span', {
                    className: 'dsh-calc-result',
                    'aria-labelledby': 'dsh-calc-result-label',
                  }, displayed ?? ''),
                ),
                h('div', {
                  id: 'dsh-calc-feedback',
                  className: feedbackClass,
                  role: 'status',
                  'aria-live': 'polite',
                }, feedback === null ? '' : feedback.text),
                h('div', {
                  className: 'dsh-calc-keypad',
                  role: 'group',
                  'aria-label': t('keypadLabel'),
                },
                  KEYPAD.map(key => h('button', {
                    key: key.area,
                    type: 'button',
                    className: key.kind === undefined ? 'dsh-calc-key'
                      : key.kind === 'function' ? 'dsh-calc-key dsh-calc-keyFunction'
                        : key.kind === 'operator' ? 'dsh-calc-key dsh-calc-keyOperator'
                          : 'dsh-calc-key dsh-calc-keyEquals',
                    style: { gridArea: key.area },
                    'aria-label': key.aria === undefined ? undefined : t(key.aria),
                    onClick: (event) => { pressKey(key, event); },
                  }, key.icon === 'backspace' ? h(BackspaceIcon) : key.label)),
                ),
                h('div', { className: 'dsh-calc-actions' },
                  h('button', { type: 'submit', className: 'dsh-calc-button dsh-calc-buttonPrimary' }, t('record')),
                  h('button', {
                    type: 'button',
                    className: 'dsh-calc-button',
                    onClick: copyResult,
                    disabled: displayed === null,
                  }, t('copyResult')),
                ),
              ),
            ),
            h('aside', { className: 'dsh-calc-side' },
              h('div', { className: 'dsh-calc-sideInner' },
                h('div', { className: 'dsh-calc-sideHead' },
                  h('h2', null, t('processTitle')),
                  h('div', { className: 'dsh-calc-sideActions' },
                    h('button', {
                      type: 'button',
                      className: 'dsh-calc-iconButton',
                      'aria-label': t('settingsLabel'),
                      title: t('settingsLabel'),
                      onClick: () => { setSettingsOpen(true); },
                    }, h(SettingsIcon)),
                    h('button', {
                      type: 'button',
                      className: 'dsh-calc-iconButton',
                      'aria-label': t('clearAllLabel'),
                      title: t('clearAllLabel'),
                      disabled: entries.length === 0,
                      onClick: () => { clearHistory(); setNotice(null); },
                    }, h(TrashIcon)),
                  ),
                ),
                h('div', { className: 'dsh-calc-sideList' },
                  entries.length === 0
                    ? h('p', { className: 'dsh-calc-empty' }, t('historyEmpty'))
                    : h('ul', { className: 'dsh-calc-entries' },
                      entries.map(entry => h('li', { key: entry.id },
                        h('div', { className: 'dsh-calc-entry' },
                          h('button', {
                            type: 'button',
                            className: 'dsh-calc-entryBody',
                            'aria-label': t('reuseEntry', { expression: entry.normalized }),
                            onClick: () => { reuse(entry); },
                          },
                            h('span', { className: 'dsh-calc-entryExpression' }, entry.normalized),
                            entry.expanded === entry.normalized ? null : h('span', { className: 'dsh-calc-entryStep' }, `= ${entry.expanded}`),
                            h('span', { className: 'dsh-calc-entryResult' }, `= ${formatDisplay(entry.value, settings)}`),
                          ),
                          h('button', {
                            type: 'button',
                            className: 'dsh-calc-entryCopy',
                            'aria-label': t('copyEntryLabel'),
                            title: t('copyEntryLabel'),
                            onClick: (event) => { void copyEntry(entry, event); },
                          }, copiedId === entry.id ? h(CheckIcon) : h(CopyIcon)),
                        ),
                      )),
                    ),
                ),
                h('p', { className: 'dsh-calc-sideNote' }, t('historyNote')),
              ),
            ),
          ),
        ),
        settingsOpen ? h(SettingsDialog, {
          t,
          settings,
          onChange: updateSettings,
          onClose: () => { setSettingsOpen(false); },
        }) : null,
      );
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { en, zh, 'zh-TW': zhTW }), 'calculator: dictionaries');
      const t = ctx.locale.bind(NS);
      const history = createHistory();
      const settings = createDisplaySettings();
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({
          hooks: { history, settings },
          pushEntry: history.record,
          clearHistory: history.clear,
          updateSettings: settings.update,
        }),
      }, CalculatorPage));
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        locale: NS,
        label: () => t('panel'),
      }, CalculatorIcon));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    };
  },
});
