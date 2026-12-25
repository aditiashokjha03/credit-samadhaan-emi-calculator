(() => {
  'use strict';

  const PRESETS = {
    home: { amount: 2500000, rate: 8.5, tenure: 20, unit: 'years' },
    car: { amount: 800000, rate: 9.2, tenure: 5, unit: 'years' },
    personal: { amount: 500000, rate: 12.5, tenure: 3, unit: 'years' },
  };

  const LIMITS = {
    amount: { min: 10000, max: 100000000, sliderMax: 20000000 },
    rate: { min: 0, max: 40, sliderMax: 30 },
    years: { min: 1, max: 30, sliderMax: 30, step: 1 },
    months: { min: 1, max: 360, sliderMax: 360, step: 1 },
  };

  const DONUT_RADIUS = 46;
  const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

  const inrFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  const el = {
    amountInput: document.getElementById('amountInput'),
    amountSlider: document.getElementById('amountSlider'),
    amountHelp: document.getElementById('amountHelp'),
    amountError: document.getElementById('amountError'),

    rateInput: document.getElementById('rateInput'),
    rateSlider: document.getElementById('rateSlider'),
    rateError: document.getElementById('rateError'),

    tenureInput: document.getElementById('tenureInput'),
    tenureSlider: document.getElementById('tenureSlider'),
    tenureAffix: document.getElementById('tenureAffix'),
    tenureMin: document.getElementById('tenureMin'),
    tenureMax: document.getElementById('tenureMax'),
    tenureHelp: document.getElementById('tenureHelp'),
    tenureError: document.getElementById('tenureError'),

    presetButtons: Array.from(document.querySelectorAll('.preset-btn')),
    unitButtons: Array.from(document.querySelectorAll('.unit-btn')),

    emiValue: document.getElementById('emiValue'),
    emiSubtext: document.getElementById('emiSubtext'),
    principalOut: document.getElementById('principalOut'),
    interestOut: document.getElementById('interestOut'),
    totalOut: document.getElementById('totalOut'),

    donutPrincipal: document.getElementById('donutPrincipal'),
    donutInterest: document.getElementById('donutInterest'),
    interestShare: document.getElementById('interestShare'),

    scheduleDetails: document.getElementById('scheduleDetails'),
    scheduleBody: document.getElementById('scheduleBody'),
  };

  let tenureUnit = 'years';

  function formatINR(value) {
    if (!Number.isFinite(value)) return '—';
    return inrFormatter.format(Math.round(value));
  }

  function formatIndianShort(amount) {
    if (amount >= 10000000) {
      const cr = amount / 10000000;
      return `₹${Number(cr.toFixed(2))} Cr`;
    }
    if (amount >= 100000) {
      const lakh = amount / 100000;
      return `₹${Number(lakh.toFixed(2))} Lakh`;
    }
    return formatINR(amount);
  }

  function setSliderProgress(slider) {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const val = Math.min(Math.max(Number(slider.value), min), max);
    const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--progress', `${pct}%`);
  }

  function setError(inputEl, errorEl, message) {
    const box = inputEl.closest('.number-box');
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      box?.classList.add('is-invalid');
      inputEl.setAttribute('aria-invalid', 'true');
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
      box?.classList.remove('is-invalid');
      inputEl.removeAttribute('aria-invalid');
    }
  }

  function formatTenureSubtext(months) {
    const years = Math.floor(months / 12);
    const rem = months % 12;
    const parts = [];
    if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
    if (rem > 0) parts.push(`${rem} ${rem === 1 ? 'month' : 'months'}`);
    const label = parts.join(' ') || '0 months';
    return `payable every month for ${label} (${months} ${months === 1 ? 'EMI' : 'EMIs'})`;
  }

  function computeEMI(principal, annualRate, months) {
    if (months <= 0 || principal <= 0) {
      return { emi: 0, totalPayable: 0, totalInterest: 0, monthlyRate: 0 };
    }
    const monthlyRate = annualRate / (12 * 100);
    if (monthlyRate === 0) {
      const emi = principal / months;
      return { emi, totalPayable: principal, totalInterest: 0, monthlyRate: 0 };
    }
    const factor = Math.pow(1 + monthlyRate, months);
    const emi = (principal * monthlyRate * factor) / (factor - 1);
    const totalPayable = emi * months;
    const totalInterest = totalPayable - principal;
    return { emi, totalPayable, totalInterest, monthlyRate };
  }

  function updateDonut(principal, totalInterest) {
    const total = principal + totalInterest;
    const principalRatio = total > 0 ? principal / total : 1;
    const interestRatio = total > 0 ? totalInterest / total : 0;

    const principalArc = principalRatio * DONUT_CIRCUMFERENCE;
    const interestArc = interestRatio * DONUT_CIRCUMFERENCE;

    el.donutPrincipal.setAttribute('stroke-dasharray', `${principalArc} ${DONUT_CIRCUMFERENCE}`);
    el.donutPrincipal.setAttribute('stroke-dashoffset', '0');

    el.donutInterest.setAttribute('stroke-dasharray', `${interestArc} ${DONUT_CIRCUMFERENCE}`);
    el.donutInterest.setAttribute('stroke-dashoffset', String(-principalArc));

    el.interestShare.textContent = `${Math.round(interestRatio * 100)}%`;
  }

  function renderSchedule(principal, monthlyRate, months, emi) {
    const rows = [];
    let balance = principal;
    let yearPrincipal = 0;
    let yearInterest = 0;
    let yearIndex = 1;

    for (let month = 1; month <= months; month++) {
      const interest = balance * monthlyRate;
      let principalPaid = emi - interest;
      if (month === months || principalPaid > balance) {
        principalPaid = balance;
      }
      balance = Math.max(0, balance - principalPaid);
      yearPrincipal += principalPaid;
      yearInterest += interest;

      if (month % 12 === 0 || month === months) {
        rows.push({
          year: yearIndex,
          principal: yearPrincipal,
          interest: yearInterest,
          total: yearPrincipal + yearInterest,
          balance,
        });
        yearPrincipal = 0;
        yearInterest = 0;
        yearIndex += 1;
      }
    }

    const fragment = document.createDocumentFragment();
    for (const row of rows) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>Year ${row.year}</td>
        <td>${formatINR(row.principal)}</td>
        <td>${formatINR(row.interest)}</td>
        <td>${formatINR(row.total)}</td>
        <td>${formatINR(row.balance)}</td>
      `;
      fragment.appendChild(tr);
    }

    el.scheduleBody.textContent = '';
    el.scheduleBody.appendChild(fragment);
  }

  function clearActivePreset() {
    el.presetButtons.forEach((btn) => btn.classList.remove('is-active'));
  }

  function applyUnit(nextUnit, convertValue) {
    if (nextUnit === tenureUnit) return;
    const currentVal = Number(el.tenureInput.value);
    tenureUnit = nextUnit;

    const cfg = LIMITS[tenureUnit];
    el.tenureInput.min = String(cfg.min);
    el.tenureInput.max = String(cfg.max);
    el.tenureInput.step = String(cfg.step);

    el.tenureSlider.min = String(cfg.min);
    el.tenureSlider.max = String(cfg.sliderMax);
    el.tenureSlider.step = String(cfg.step);

    el.tenureAffix.textContent = tenureUnit === 'years' ? 'yr' : 'mo';
    el.tenureMin.textContent = tenureUnit === 'years' ? '1 Yr' : '1 Mo';
    el.tenureMax.textContent = tenureUnit === 'years' ? '30 Yr' : '360 Mo';

    el.unitButtons.forEach((btn) => {
      const active = btn.dataset.unit === tenureUnit;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (convertValue && Number.isFinite(currentVal) && currentVal > 0) {
      const converted =
        tenureUnit === 'months'
          ? Math.min(LIMITS.months.max, Math.round(currentVal * 12))
          : Math.max(LIMITS.years.min, Math.round(currentVal / 12));
      el.tenureInput.value = String(converted);
      el.tenureSlider.value = String(Math.min(converted, cfg.sliderMax));
    }
    setSliderProgress(el.tenureSlider);
  }

  function update() {
    const rawAmount = Number(el.amountInput.value);
    const rawRate = Number(el.rateInput.value);
    const rawTenure = Number(el.tenureInput.value);
    const tCfg = LIMITS[tenureUnit];

    let valid = true;

    if (el.amountInput.value === '' || !Number.isFinite(rawAmount) || rawAmount < LIMITS.amount.min || rawAmount > LIMITS.amount.max) {
      setError(el.amountInput, el.amountError, `Enter an amount between ₹10,000 and ₹10 Cr.`);
      valid = false;
    } else {
      setError(el.amountInput, el.amountError, '');
      el.amountHelp.textContent = formatIndianShort(rawAmount);
      el.amountSlider.value = String(Math.min(rawAmount, LIMITS.amount.sliderMax));
      setSliderProgress(el.amountSlider);
    }

    if (el.rateInput.value === '' || !Number.isFinite(rawRate) || rawRate < LIMITS.rate.min || rawRate > LIMITS.rate.max) {
      setError(el.rateInput, el.rateError, `Enter an interest rate between 0% and 40%.`);
      valid = false;
    } else {
      setError(el.rateInput, el.rateError, '');
      el.rateSlider.value = String(Math.min(rawRate, LIMITS.rate.sliderMax));
      setSliderProgress(el.rateSlider);
    }

    if (el.tenureInput.value === '' || !Number.isFinite(rawTenure) || rawTenure < tCfg.min || rawTenure > tCfg.max) {
      const unitLabel = tenureUnit === 'years' ? 'years' : 'months';
      setError(el.tenureInput, el.tenureError, `Enter a tenure between ${tCfg.min} and ${tCfg.max} ${unitLabel}.`);
      valid = false;
    } else {
      setError(el.tenureInput, el.tenureError, '');
      el.tenureSlider.value = String(Math.min(rawTenure, tCfg.sliderMax));
      setSliderProgress(el.tenureSlider);
    }

    if (!valid) {
      el.emiValue.textContent = '—';
      el.emiSubtext.textContent = 'Fix the highlighted input to calculate your EMI';
      el.principalOut.textContent = '—';
      el.interestOut.textContent = '—';
      el.totalOut.textContent = '—';
      el.interestShare.textContent = '—';
      el.scheduleBody.textContent = '';
      el.donutPrincipal.setAttribute('stroke-dasharray', `0 ${DONUT_CIRCUMFERENCE}`);
      el.donutInterest.setAttribute('stroke-dasharray', `0 ${DONUT_CIRCUMFERENCE}`);
      return;
    }

    const months = tenureUnit === 'years' ? Math.round(rawTenure * 12) : Math.round(rawTenure);
    el.tenureHelp.textContent = `${months} monthly ${months === 1 ? 'payment' : 'payments'}`;

    const { emi, totalPayable, totalInterest, monthlyRate } = computeEMI(rawAmount, rawRate, months);

    el.emiValue.textContent = formatINR(emi);
    el.emiSubtext.textContent = formatTenureSubtext(months);
    el.principalOut.textContent = formatINR(rawAmount);
    el.interestOut.textContent = formatINR(totalInterest);
    el.totalOut.textContent = formatINR(totalPayable);

    updateDonut(rawAmount, totalInterest);
    renderSchedule(rawAmount, monthlyRate, months, emi);
  }

  // Event bindings
  el.amountInput.addEventListener('input', () => {
    clearActivePreset();
    update();
  });
  el.amountSlider.addEventListener('input', () => {
    clearActivePreset();
    el.amountInput.value = el.amountSlider.value;
    update();
  });

  el.rateInput.addEventListener('input', () => {
    clearActivePreset();
    update();
  });
  el.rateSlider.addEventListener('input', () => {
    clearActivePreset();
    el.rateInput.value = el.rateSlider.value;
    update();
  });

  el.tenureInput.addEventListener('input', () => {
    clearActivePreset();
    update();
  });
  el.tenureSlider.addEventListener('input', () => {
    clearActivePreset();
    el.tenureInput.value = el.tenureSlider.value;
    update();
  });

  el.unitButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      clearActivePreset();
      applyUnit(btn.dataset.unit, true);
      update();
    });
  });

  el.presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS[btn.dataset.preset];
      if (!preset) return;
      el.presetButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      applyUnit(preset.unit, false);
      el.amountInput.value = String(preset.amount);
      el.rateInput.value = String(preset.rate);
      el.tenureInput.value = String(preset.tenure);
      update();
    });
  });

  // Initial render
  update();
})();
