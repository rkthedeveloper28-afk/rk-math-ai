let currentMode = "calc";
const inputEl = document.getElementById("mathInput");
const exactOut = document.getElementById("exactOut");
const floatOut = document.getElementById("floatOut");
const stepsList = document.getElementById("stepsList");

// Settings & Auto-Update Modal
const settingsModal = document.getElementById("settingsModal");
const settingsBtn = document.getElementById("settingsBtn");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const checkUpdateBtn = document.getElementById("checkUpdateBtn");
const updateStatus = document.getElementById("updateStatus");

settingsBtn.addEventListener("click", () => {
  updateStatus.textContent = "";
  settingsModal.classList.remove("hidden");
});

closeSettingsBtn.addEventListener("click", () => {
  settingsModal.classList.add("hidden");
});

settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) settingsModal.classList.add("hidden");
});

checkUpdateBtn.addEventListener("click", async () => {
  checkUpdateBtn.disabled = true;
  updateStatus.style.color = "#38bdf8";
  updateStatus.textContent = "Checking GitHub for latest updates...";

  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        await reg.unregister();
      }
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      for (const key of keys) {
        await caches.delete(key);
      }
    }
    updateStatus.style.color = "#34d399";
    updateStatus.textContent = "Cache cleared! Reloading latest version...";
    setTimeout(() => {
      const cleanUrl = window.location.href.split("?")[0];
      window.location.replace(`${cleanUrl}?v=${Date.now()}`);
    }, 800);
  } catch (err) {
    updateStatus.style.color = "#f87171";
    updateStatus.textContent = "Could not verify network. Reloading...";
    setTimeout(() => window.location.reload(true), 800);
  }
});

// Mode Switching
document.getElementById("modeTabs").addEventListener("click", (e) => {
  if (!e.target.classList.contains("mode-btn")) return;
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
  e.target.classList.add("active");
  currentMode = e.target.dataset.mode;

  if (currentMode === "diff") {
    inputEl.placeholder = "e.g., 3x^2 + 5x - 7 or sin(x)";
  } else if (currentMode === "int") {
    inputEl.placeholder = "e.g., 3x^2 + 4x + 2";
  } else {
    inputEl.placeholder = "e.g., x^2 - 5x + 6 = 0 or sin(30) + 3/4";
  }
});

// Two-Page Keypad Switcher
const page1Btn = document.getElementById("page1Btn");
const page2Btn = document.getElementById("page2Btn");
const page1Grid = document.getElementById("keypadPage1");
const page2Grid = document.getElementById("keypadPage2");

page1Btn.addEventListener("click", () => {
  page1Btn.classList.add("active");
  page2Btn.classList.remove("active");
  page1Grid.classList.remove("hidden");
  page2Grid.classList.add("hidden");
});

page2Btn.addEventListener("click", () => {
  page2Btn.classList.add("active");
  page1Btn.classList.remove("active");
  page2Grid.classList.remove("hidden");
  page1Grid.classList.add("hidden");
});

// Mobile System Keyboard Toggle
const toggleKbBtn = document.getElementById("toggleKbBtn");
toggleKbBtn.addEventListener("click", () => {
  const isReadOnly = inputEl.hasAttribute("readonly");
  if (isReadOnly) {
    inputEl.removeAttribute("readonly");
    inputEl.focus();
    toggleKbBtn.textContent = "⌨️ KB: ON";
  } else {
    inputEl.setAttribute("readonly", "true");
    toggleKbBtn.textContent = "⌨️ KB: OFF";
  }
});

// Keypad Button Clicks
document.querySelector(".keypad-wrapper").addEventListener("click", (e) => {
  const btn = e.target.closest(".key");
  if (!btn) return;

  if (btn.dataset.insert) {
    const start = inputEl.selectionStart || inputEl.value.length;
    const end = inputEl.selectionEnd || inputEl.value.length;
    const val = inputEl.value;
    inputEl.value = val.slice(0, start) + btn.dataset.insert + val.slice(end);
    const pos = start + btn.dataset.insert.length;
    inputEl.setSelectionRange(pos, pos);
  } else if (btn.dataset.action === "clear") {
    inputEl.value = "";
    exactOut.textContent = "—";
    floatOut.textContent = "—";
    stepsList.innerHTML = "<li>Cleared. Enter an expression and tap <strong>SOLVE</strong>.</li>";
  } else if (btn.dataset.action === "back") {
    inputEl.value = inputEl.value.slice(0, -1);
  } else if (btn.dataset.action === "solve") {
    runSolver();
  }
});

document.getElementById("solveBtn").addEventListener("click", runSolver);
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runSolver();
});

// Decimal to Fraction Converter
function toFraction(num) {
  if (!Number.isFinite(num)) return String(num);
  if (Number.isInteger(num)) return `${num}/1 (${num})`;
  const tolerance = 1.0e-7;
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
  let b = Math.abs(num);
  do {
    let a = Math.floor(b);
    let aux = h1; h1 = a * h1 + h2; h2 = aux;
    aux = k1; k1 = a * k1 + k2; k2 = aux;
    b = 1 / (b - a);
  } while (Math.abs(Math.abs(num) - h1 / k1) > Math.abs(num) * tolerance && k1 < 10000);

  const sign = num < 0 ? "-" : "";
  return k1 === 1 ? `${sign}${h1}` : `${sign}${h1}/${k1}`;
}

function factorial(n) {
  n = Math.floor(n);
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

// Evaluate Scientific Arithmetic
function evalArithmetic(raw, steps) {
  let expr = raw.replace(/\s+/g, "");
  steps.push(`Normalize expression: <code>${expr}</code>`);

  expr = expr.replace(/(\d+)!/g, (_, n) => factorial(Number(n)));

  const degToRad = (d) => (d * Math.PI) / 180;
  const radToDeg = (r) => (r * 180) / Math.PI;

  const scope = {
    sin: (x) => Math.sin(degToRad(x)),
    cos: (x) => Math.cos(degToRad(x)),
    tan: (x) => Math.tan(degToRad(x)),
    asin: (x) => radToDeg(Math.asin(x)),
    acos: (x) => radToDeg(Math.acos(x)),
    atan: (x) => radToDeg(Math.atan(x)),
    sqrt: Math.sqrt,
    log: Math.log10,
    ln: Math.log,
    abs: Math.abs,
    deg: radToDeg,
    rad: degToRad,
    pi: Math.PI,
    e: Math.E
  };

  let jsExpr = expr
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .replace(/\^/g, "**")
    .replace(/(\d)(pi|e|sin|cos|tan|sqrt|log|ln|\()/g, "$1*$2")
    .replace(/\b(sin|cos|tan|asin|acos|atan|sqrt|log|ln|abs|deg|rad|pi|e)\b/g, "scope.$1");

  steps.push(`Evaluate scientific functions (Trig in Degrees)`);
  const fn = new Function("scope", `return (${jsExpr});`);
  const val = fn(scope);

  if (typeof val !== "number" || Number.isNaN(val)) {
    throw new Error("Invalid arithmetic syntax");
  }
  const rounded = Number(val.toFixed(8));
  steps.push(`Computed numeric result: <strong>${rounded}</strong>`);
  return {
    exact: toFraction(rounded),
    float: String(rounded)
  };
}

// Quadratic & Linear Equation Solver
function solveEquation(raw, steps) {
  let clean = raw.replace(/\s+/g, "").replace(/\*\*/g, "^");
  steps.push(`Parse equation: <code>${clean}</code>`);

  let [lhs, rhs] = clean.split("=");
  if (rhs === undefined) rhs = "0";

  let poly = rhs === "0" ? lhs : `${lhs}-(${rhs})`;
  steps.push(`Standardize to f(x) = 0: <code>${poly} = 0</code>`);

  poly = poly.replace(/-\(([^)]+)\)/g, (_, inner) => {
    return inner.replace(/(^|[+-])([^+-]+)/g, (__, sign, term) => {
      return (sign === "-" ? "+" : "-") + term;
    });
  });

  let a = 0, b = 0, c = 0;
  const terms = poly.match(/[+-]?[^+-]+/g) || [];

  terms.forEach((t) => {
    if (t.includes("x^2")) {
      let coeff = t.replace("x^2", "");
      a += coeff === "" || coeff === "+" ? 1 : coeff === "-" ? -1 : parseFloat(coeff);
    } else if (t.includes("x")) {
      let coeff = t.replace("x", "");
      b += coeff === "" || coeff === "+" ? 1 : coeff === "-" ? -1 : parseFloat(coeff);
    } else {
      c += parseFloat(t);
    }
  });

  steps.push(`Identified coefficients: <strong>a = ${a}, b = ${b}, c = ${c}</strong>`);

  if (a === 0 && b === 0) {
    throw new Error("No variable x found to solve.");
  }

  if (a === 0) {
    const x = -c / b;
    steps.push(`Linear equation: x = -c / b = ${-c} / ${b}`);
    return {
      exact: `x = ${toFraction(x)}`,
      float: `x = ${Number(x.toFixed(6))}`
    };
  }

  const D = b * b - 4 * a * c;
  steps.push(`Calculate discriminant: Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = <strong>${D}</strong>`);

  if (D > 0) {
    const r1 = (-b + Math.sqrt(D)) / (2 * a);
    const r2 = (-b - Math.sqrt(D)) / (2 * a);
    steps.push(`Δ > 0 → Two distinct real roots: x = (-b ± √Δ) / 2a`);
    steps.push(`x₁ = (${-b} + √${D}) / ${2 * a} = ${Number(r1.toFixed(6))}`);
    steps.push(`x₂ = (${-b} - √${D}) / ${2 * a} = ${Number(r2.toFixed(6))}`);
    return {
      exact: `x₁ = ${toFraction(r1)}, x₂ = ${toFraction(r2)}`,
      float: `x₁ = ${Number(r1.toFixed(5))}, x₂ = ${Number(r2.toFixed(5))}`
    };
  } else if (D === 0) {
    const r = -b / (2 * a);
    steps.push(`Δ = 0 → One repeated real root: x = -b / 2a = ${-b} / ${2 * a}`);
    return {
      exact: `x = ${toFraction(r)}`,
      float: `x = ${Number(r.toFixed(6))}`
    };
  } else {
    const real = -b / (2 * a);
    const imag = Math.sqrt(Math.abs(D)) / (2 * a);
    steps.push(`Δ < 0 → Complex conjugate roots: (-b ± i√|Δ|) / 2a`);
    return {
      exact: `x = ${toFraction(real)} ± ${toFraction(imag)}i`,
      float: `x = ${Number(real.toFixed(4))} ± ${Number(imag.toFixed(4))}i`
    };
  }
}

// Symbolic Polynomial Differentiation & Integration
function solveCalculus(raw, mode, steps) {
  let clean = raw.replace(/\s+/g, "").replace(/\*\*/g, "^");
  steps.push(`Input function: <code>f(x) = ${clean}</code>`);

  const specialDiff = {
    "sin(x)": ["cos(x)", "Standard derivative rule: d/dx[sin(x)] = cos(x)"],
    "cos(x)": ["-sin(x)", "Standard derivative rule: d/dx[cos(x)] = -sin(x)"],
    "tan(x)": ["sec²(x)", "Standard derivative rule: d/dx[tan(x)] = sec²(x)"],
    "ln(x)": ["1/x", "Standard derivative rule: d/dx[ln(x)] = 1/x"],
    "e^x": ["e^x", "Exponential rule: d/dx[e^x] = e^x"]
  };

  const specialInt = {
    "sin(x)": ["-cos(x) + C", "Standard integral rule: ∫sin(x)dx = -cos(x) + C"],
    "cos(x)": ["sin(x) + C", "Standard integral rule: ∫cos(x)dx = sin(x) + C"],
    "1/x": ["ln|x| + C", "Logarithmic integral rule: ∫(1/x)dx = ln|x| + C"],
    "e^x": ["e^x + C", "Exponential integral rule: ∫e^x dx = e^x + C"]
  };

  if (mode === "diff" && specialDiff[clean]) {
    steps.push(specialDiff[clean][1]);
    return { exact: specialDiff[clean][0], float: specialDiff[clean][0] };
  }
  if (mode === "int" && specialInt[clean]) {
    steps.push(specialInt[clean][1]);
    return { exact: specialInt[clean][0], float: specialInt[clean][0] };
  }

  const terms = clean.match(/[+-]?[^+-]+/g) || [];
  const outTerms = [];

  terms.forEach((t) => {
    let sign = t.startsWith("-") ? -1 : 1;
    let body = t.replace(/^[+-]/, "");

    if (!body.includes("x")) {
      let c = sign * parseFloat(body);
      if (mode === "diff") {
        steps.push(`Derivative of constant ${c} is 0`);
      } else {
        steps.push(`Integral of constant ${c} is ${c}x`);
        outTerms.push(`${c >= 0 ? "+" : ""}${c}x`);
      }
      return;
    }

    let [coeffStr, powStr] = body.split("x");
    let coeff = sign * (coeffStr === "" ? 1 : parseFloat(coeffStr));
    let pow = powStr && powStr.startsWith("^") ? parseFloat(powStr.slice(1)) : 1;

    if (mode === "diff") {
      let newCoeff = coeff * pow;
      let newPow = pow - 1;
      steps.push(`Power rule on ${coeff}x^${pow} → (${coeff}×${pow})x^(${pow}-1) = ${newCoeff}x^${newPow}`);
      if (newPow === 0) outTerms.push(`${newCoeff >= 0 ? "+" : ""}${newCoeff}`);
      else if (newPow === 1) outTerms.push(`${newCoeff >= 0 ? "+" : ""}${newCoeff}x`);
      else outTerms.push(`${newCoeff >= 0 ? "+" : ""}${newCoeff}x^${newPow}`);
    } else {
      let newPow = pow + 1;
      let newCoeff = coeff / newPow;
      let frac = toFraction(newCoeff);
      steps.push(`Power rule on ${coeff}x^${pow} → (${coeff}/${newPow})x^(${pow}+1) = (${frac})x^${newPow}`);
      outTerms.push(`${newCoeff >= 0 ? "+" : ""}(${frac})x^${newPow}`);
    }
  });

  let result = outTerms.join(" ").replace(/^\+/, "").trim() || "0";
  if (mode === "int") result += " + C";

  return { exact: result, float: result };
}

function runSolver() {
  const raw = inputEl.value.trim();
  if (!raw) return;

  const steps = [];
  try {
    let res;
    if (currentMode === "diff" || currentMode === "int") {
      res = solveCalculus(raw, currentMode, steps);
    } else if (raw.includes("x")) {
      res = solveEquation(raw, steps);
    } else {
      res = evalArithmetic(raw, steps);
    }

    exactOut.textContent = res.exact;
    floatOut.textContent = res.float;
    stepsList.innerHTML = steps.map(s => `<li>${s}</li>`).join("");
  } catch (err) {
    exactOut.textContent = "Syntax Error";
    floatOut.textContent = err.message;
    stepsList.innerHTML = `<li>Check brackets or equation format and try again.</li>`;
  }
}

// Offline PWA Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
