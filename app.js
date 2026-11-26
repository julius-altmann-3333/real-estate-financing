/* Apex Private Finance — calculator and interface logic */
"use strict";

const $ = (id) => document.getElementById(id);

const lenderProfiles = {
  apex:      { name: "Apex Select", rate: 6.25 },
  northstar: { name: "Northstar Bank", rate: 6.45 },
  heritage:  { name: "Heritage Mortgage", rate: 6.10 },
  summit:    { name: "Summit Lending", rate: 6.35 },
  custom:    { name: "Custom quote", rate: null }
};

const defaults = {
  currency: "USD", propertyType: "Single-family home", purchasePrice: 450000,
  marketValue: 450000, downPayment: 90000, occupancy: "primary", bank: "apex",
  loanType: "conventional", interestRate: 6.25, loanTerm: 30, rateType: "Fixed rate",
  creditScore: "Excellent (740+)", propertyTax: 5400, insurance: 1800, hoa: 150,
  pmi: 125, closingPercent: 3, points: 0, extraPayment: 0, monthlyIncome: 12000,
  monthlyDebt: 600
};

function getNumber(id) {
  const value = Number($(id).value);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function money(value) {
  const currency = $("currency").value || "USD";
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency", currency, maximumFractionDigits: 0
    }).format(Number.isFinite(value) ? value : 0);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString()}`;
  }
}

function paymentFor(principal, annualRate, months) {
  if (principal <= 0 || months <= 0) return 0;
  const monthlyRate = annualRate / 100 / 12;
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return principal * monthlyRate * factor / (factor - 1);
}

function getLoanData() {
  const price = getNumber("purchasePrice");
  const marketValue = getNumber("marketValue");
  const down = Math.min(getNumber("downPayment"), price);
  const principal = Math.max(0, price - down);
  const rate = getNumber("interestRate");
  const years = Number($("loanTerm").value);
  const months = years * 12;
  const monthlyPI = paymentFor(principal, rate, months);
  const monthlyTax = getNumber("propertyTax") / 12;
  const monthlyInsurance = getNumber("insurance") / 12;
  const monthlyHoa = getNumber("hoa");
  const monthlyPmi = getNumber("pmi");
  const totalMonthly = monthlyPI + monthlyTax + monthlyInsurance + monthlyHoa + monthlyPmi;
  const ltv = marketValue > 0 ? principal / marketValue * 100 : 0;
  const closingCosts = price * getNumber("closingPercent") / 100;
  const pointsCost = principal * getNumber("points") / 100;
  const cashToClose = down + closingCosts + pointsCost;
  const income = getNumber("monthlyIncome");
  const debt = getNumber("monthlyDebt");
  const dti = income > 0 ? (totalMonthly + debt) / income * 100 : null;
  const totalPayments = monthlyPI * months;
  const totalInterest = Math.max(0, totalPayments - principal);

  return { price, marketValue, down, principal, rate, years, months, monthlyPI,
    monthlyTax, monthlyInsurance, monthlyHoa, monthlyPmi, totalMonthly, ltv,
    closingCosts, pointsCost, cashToClose, income, debt, dti, totalPayments, totalInterest };
}

function estimatePayoff(principal, annualRate, scheduledPayment, extra) {
  if (principal <= 0) return "No loan";
  const payment = scheduledPayment + extra;
  const monthlyRate = annualRate / 100 / 12;
  if (monthlyRate > 0 && payment <= principal * monthlyRate) return "Payment too low";
  let balance = principal;
  let month = 0;
  const limit = 1200;
  while (balance > 0.01 && month < limit) {
    const interest = balance * monthlyRate;
    const principalPaid = Math.min(balance, payment - interest);
    if (principalPaid <= 0) return "Not amortizing";
    balance -= principalPaid;
    month++;
  }
  if (month >= limit) return "Over 100 years";
  const years = Math.floor(month / 12);
  const months = month % 12;
  return `${years} yr ${months} mo`;
}

function updateCalculator() {
  const data = getLoanData();
  const values = {
    totalMonthly: data.totalMonthly, monthlyPI: data.monthlyPI,
    monthlyTax: data.monthlyTax, monthlyInsurance: data.monthlyInsurance,
    monthlyHoa: data.monthlyHoa, monthlyPmi: data.monthlyPmi,
    loanAmount: data.principal, cashToClose: data.cashToClose,
    totalInterest: data.totalInterest, totalPayments: data.totalPayments
  };
  Object.entries(values).forEach(([id, value]) => { $(id).textContent = money(value); });

  $("ltv").textContent = `${data.ltv.toFixed(1)}%`;
  $("dti").textContent = data.dti === null ? "Add income" : `${data.dti.toFixed(1)}%`;
  $("payoffTime").textContent = estimatePayoff(data.principal, data.rate, data.monthlyPI, getNumber("extraPayment"));
  $("heroMonthly").textContent = money(data.totalMonthly);
  $("heroLoan").textContent = money(data.principal);
  $("heroLtv").textContent = `${data.ltv.toFixed(1)}%`;
  $("heroBank").textContent = lenderProfiles[$("bank").value].name;
  $("downPercent").textContent = `${data.price > 0 ? (data.down / data.price * 100).toFixed(1) : 0}% of price`;

  const warning = $("affordabilityMessage");
  if (data.dti === null) {
    warning.textContent = "Add gross monthly household income to estimate your debt-to-income ratio.";
  } else if (data.dti <= 36) {
    warning.textContent = `Indicative DTI: ${data.dti.toFixed(1)}%. This is within a commonly used planning benchmark, but lender rules vary.`;
  } else if (data.dti <= consideredThreshold()) {
    warning.textContent = `Indicative DTI: ${data.dti.toFixed(1)}%. Review your budget and verify lender affordability criteria.`;
  } else {
    warning.textContent = `Indicative DTI: ${data.dti.toFixed(1)}%. This may be a high debt burden; consider revisiting the purchase budget.`;
  }

  updateSchedule(data);
}

function consideredThreshold() { return 43; }

function updateSchedule(data) {
  const body = $("scheduleBody");
  const yearsToShow = Number($("scheduleYears").value);
  const maxRows = Math.min(data.months, yearsToShow * 12);
  let balance = data.principal;
  const monthlyRate = data.rate / 100 / 12;
  let rows = "";
  for (let month = 1; month <= maxRows && balance > 0.005; month++) {
    const interest = balance * monthlyRate;
    const principalPaid = Math.min(balance, Math.max(0, data.monthlyPI - interest));
    const ending = Math.max(0, balance - principalPaid);
    rows += `<tr><td>${month}</td><td>${money(balance)}</td><td>${money(principalPaid)}</td><td>${money(interest)}</td><td>${money(ending)}</td></tr>`;
    balance = ending;
  }
  body.innerHTML = rows || '<tr><td colspan="5" class="text-secondary">Enter a purchase price and loan amount to see the schedule.</td></tr>';
}

function updateComparison() {
  const data = getLoanData();
  const tbody = $("comparisonBody");
  tbody.innerHTML = Object.entries(lenderProfiles).map(([key, lender]) => {
    const rate = lender.rate === null ? data.rate : lender.rate;
    const monthly = paymentFor(data.principal, rate, data.months);
    const isSelected = $("bank").value === key;
    return `<tr>
      <td><strong>${lender.name}</strong>${isSelected ? ' <span class="badge text-bg-warning">Selected</span>' : ''}</td>
      <td class="rate-cell">${rate.toFixed(3)}%</td>
      <td>${data.years} years</td>
      <td>${money(monthly)}</td>
      <td><button class="btn btn-outline-gold use-lender" type="button" data-lender="${key}">Use rate</button></td>
    </tr>`;
  }).join("");
}

function setBankRate() {
  const profile = lenderProfiles[$("bank").value];
  if (profile.rate !== null) {
    $("interestRate").value = profile.rate;
    $("rateHint").textContent = `Sample rate for ${profile.name}. Edit this field to model a different quote.`;
  } else {
    $("rateHint").textContent = "Enter the interest rate from your own lender quote.";
  }
  refreshAll();
}

function refreshAll() {
  updateCalculator();
  updateComparison();
}

function syncPriceRange() {
  const price = getNumber("purchasePrice");
  $("purchasePriceRange").value = Math.min(2000000, Math.max(50000, price));
  $("marketValue").value = $("marketValue").value || price;
}

function syncDownRange() {
  const price = getNumber("purchasePrice");
  const down = getNumber("downPayment");
  $("downPaymentRange").value = price > 0 ? Math.min(100, down / price * 100) : 0;
}

function resetForm() {
  Object.entries(defaults).forEach(([id, value]) => { if ($(id)) $(id).value = value; });
  $("purchasePriceRange").value = defaults.purchasePrice;
  $("downPaymentRange").value = 20;
  $("scheduleYears").value = "5";
  setBankRate();
  syncPriceRange();
  syncDownRange();
  refreshAll();
}

function init() {
  $("year").textContent = new Date().getFullYear();
  $("startDate").value = new Date().toISOString().slice(0, 10);

  $("purchasePrice").addEventListener("input", () => {
    $("purchasePriceRange").value = Math.min(2000000, Math.max(50000, getNumber("purchasePrice")));
    syncDownRange();
    refreshAll();
  });
  $("purchasePriceRange").addEventListener("input", () => {
    $("purchasePrice").value = $("purchasePriceRange").value;
    $("marketValue").value = $("purchasePriceRange").value;
    syncDownRange();
    refreshAll();
  });
  $("downPayment").addEventListener("input", () => { syncDownRange(); refreshAll(); });
  $("downPaymentRange").addEventListener("input", () => {
    $("downPayment").value = getNumber("purchasePrice") * Number($("downPaymentRange").value) / 100;
    refreshAll();
  });

  ["bank"].forEach(id => $(id).addEventListener("change", setBankRate));
  ["currency","marketValue","occupancy","loanType","interestRate","loanTerm","rateType","creditScore",
   "propertyTax","insurance","hoa","pmi","closingPercent","points","extraPayment","monthlyIncome",
   "monthlyDebt","scheduleYears","propertyType"].forEach(id => {
    $(id).addEventListener("input", refreshAll);
    $(id).addEventListener("change", refreshAll);
  });

  $("comparisonBody").addEventListener("click", event => {
    const button = event.target.closest(".use-lender");
    if (!button) return;
    $("bank").value = button.dataset.lender;
    setBankRate();
    $("calculator").scrollIntoView({ behavior: "smooth" });
  });

  $("resetButton").addEventListener("click", resetForm);
  $("printButton").addEventListener("click", () => window.print());
  $("enquiryForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    $("formSuccess").classList.remove("d-none");
    event.currentTarget.reset();
  });

  syncPriceRange();
  syncDownRange();
  refreshAll();
}

document.addEventListener("DOMContentLoaded", init);
