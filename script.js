const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const keys = document.querySelector(".calculator__keys");

let currentExpression = "0";
let lastResult = 0;

const updateDisplay = () => {
  expressionEl.textContent = currentExpression;
  resultEl.textContent = Number.isNaN(lastResult) ? "Error" : String(lastResult);
};

const sanitizeExpression = (expression) =>
  expression
    .replace(/[×]/g, "*")
    .replace(/[÷]/g, "/")
    .replace(/−/g, "-");

const tokenize = (expression) => {
  const tokens = [];
  const sanitized = sanitizeExpression(expression.replace(/\s+/g, ""));
  let index = 0;

  while (index < sanitized.length) {
    const char = sanitized[index];
    const prevToken = tokens[tokens.length - 1];
    const isUnaryMinus =
      char === "-" &&
      (!prevToken || (prevToken.type === "operator" || prevToken.value === "("));

    if (isUnaryMinus) {
      const nextChar = sanitized[index + 1];
      if (nextChar && /[0-9.]/.test(nextChar)) {
        let number = "-";
        index += 1;
        while (index < sanitized.length && /[0-9.]/.test(sanitized[index])) {
          number += sanitized[index];
          index += 1;
        }
        tokens.push({ type: "number", value: Number(number) });
        continue;
      }
      tokens.push({ type: "number", value: 0 });
      tokens.push({ type: "operator", value: "-" });
      index += 1;
      continue;
    }

    if (/[0-9.]/.test(char)) {
      let number = "";
      while (index < sanitized.length && /[0-9.]/.test(sanitized[index])) {
        number += sanitized[index];
        index += 1;
      }
      tokens.push({ type: "number", value: Number(number) });
      continue;
    }

    if (/[+*/-]/.test(char)) {
      tokens.push({ type: "operator", value: char });
      index += 1;
      continue;
    }

    if (char === "(" || char === ")") {
      tokens.push({ type: "paren", value: char });
      index += 1;
      continue;
    }

    throw new Error("Invalid character");
  }

  return tokens;
};

const toRpn = (tokens) => {
  const output = [];
  const operators = [];
  const precedence = { "+": 1, "-": 1, "*": 2, "/": 2 };

  tokens.forEach((token) => {
    if (token.type === "number") {
      output.push(token);
      return;
    }

    if (token.type === "operator") {
      while (
        operators.length &&
        operators[operators.length - 1].type === "operator" &&
        precedence[operators[operators.length - 1].value] >= precedence[token.value]
      ) {
        output.push(operators.pop());
      }
      operators.push(token);
      return;
    }

    if (token.value === "(") {
      operators.push(token);
      return;
    }

    if (token.value === ")") {
      while (operators.length && operators[operators.length - 1].value !== "(") {
        output.push(operators.pop());
      }
      if (!operators.length) {
        throw new Error("Mismatched parentheses");
      }
      operators.pop();
    }
  });

  while (operators.length) {
    const operator = operators.pop();
    if (operator.type === "paren") {
      throw new Error("Mismatched parentheses");
    }
    output.push(operator);
  }

  return output;
};

const evaluateRpn = (tokens) => {
  const stack = [];

  tokens.forEach((token) => {
    if (token.type === "number") {
      stack.push(token.value);
      return;
    }

    if (token.type === "operator") {
      const right = stack.pop();
      const left = stack.pop();
      if (left === undefined || right === undefined) {
        throw new Error("Invalid expression");
      }
      switch (token.value) {
        case "+":
          stack.push(left + right);
          break;
        case "-":
          stack.push(left - right);
          break;
        case "*":
          stack.push(left * right);
          break;
        case "/":
          stack.push(left / right);
          break;
        default:
          throw new Error("Invalid operator");
      }
    }
  });

  if (stack.length !== 1) {
    throw new Error("Invalid expression");
  }

  return stack[0];
};

const evaluateExpression = () => {
  try {
    const tokens = tokenize(currentExpression);
    const rpn = toRpn(tokens);
    const computed = evaluateRpn(rpn);
    lastResult = Number.isFinite(computed) ? Number(computed.toFixed(8)) : 0;
  } catch (error) {
    lastResult = NaN;
  }
};

const appendValue = (value) => {
  if (currentExpression === "0" && value !== ".") {
    currentExpression = value;
  } else {
    currentExpression += value;
  }
};

const toggleSign = () => {
  if (currentExpression === "0") {
    return;
  }
  if (currentExpression.startsWith("-")) {
    currentExpression = currentExpression.slice(1);
  } else {
    currentExpression = `-${currentExpression}`;
  }
};

const applyPercent = () => {
  const numericValue = Number(currentExpression);
  if (!Number.isNaN(numericValue)) {
    currentExpression = String(numericValue / 100);
  }
};

keys.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) {
    return;
  }

  const { action, value } = target.dataset;

  if (value) {
    appendValue(value);
    evaluateExpression();
    updateDisplay();
    return;
  }

  if (action === "clear") {
    currentExpression = "0";
    lastResult = 0;
    updateDisplay();
    return;
  }

  if (action === "sign") {
    toggleSign();
    evaluateExpression();
    updateDisplay();
    return;
  }

  if (action === "percent") {
    applyPercent();
    evaluateExpression();
    updateDisplay();
    return;
  }

  if (action === "equals") {
    evaluateExpression();
    if (!Number.isNaN(lastResult)) {
      currentExpression = String(lastResult);
    }
    updateDisplay();
  }
});

updateDisplay();
