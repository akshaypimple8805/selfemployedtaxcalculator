/*!
 * SelfEmployedTaxCalculator - UI Controller
 * Wires Theme Toggle, Mobile Nav, Language Switcher, Mobile Sticky Result Bar,
 * Multi-Country Tax Calculator (US/UK/CA/AU), Cross-Tool State Sync,
 * Quarterly Safe Harbor, Deductions & 2026 Mileage, 1099 vs W-2, and Contact Form.
 */
(function () {
  'use strict';

  var THEME_KEY = 'setc_theme';
  var PROFILE_KEY = 'setc_profile_v1';
  var I18N = {};
  try {
    var i18nNode = document.getElementById('i18n-data');
    if (i18nNode) I18N = JSON.parse(i18nNode.textContent || '{}');
  } catch (e) {}
  function tx(k, fb) {
    return (I18N && I18N[k]) ? I18N[k] : fb;
  }
  var CURRENCY_PREFIX = {
    us: '$',
    uk: '£',
    ca: 'CA$',
    au: 'A$'
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function numVal(id, fallback) {
    var el = $(id);
    if (!el) return fallback || 0;
    var n = parseFloat(el.value);
    return isFinite(n) && !isNaN(n) ? Math.max(0, n) : (fallback || 0);
  }

  function strVal(id, fallback) {
    var el = $(id);
    return el && el.value ? el.value : (fallback || '');
  }

  function boolVal(id, fallback) {
    var el = $(id);
    if (!el) return Boolean(fallback);
    if (el.type === 'checkbox') return el.checked;
    var v = String(el.value || '').toLowerCase();
    return v === 'true' || v === '1' || v === 'yes' || v === 'on';
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function setHtml(id, html) {
    var el = $(id);
    if (el) el.innerHTML = html;
  }

  function updateStickyBar(valText, subText) {
    var valEl = $('mobile-tax-val');
    var subEl = $('mobile-tax-sub');
    if (valEl) valEl.textContent = valText;
    if (subEl) subEl.textContent = subText;
  }

  function saveSharedProfile(patch) {
    try {
      var cur = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      var keys = Object.keys(patch);
      for (var i = 0; i < keys.length; i++) {
        cur[keys[i]] = patch[keys[i]];
      }
      cur.ts = Date.now();
      localStorage.setItem(PROFILE_KEY, JSON.stringify(cur));
    } catch (e) {
      // Ignore storage failure
    }
  }

  function loadSharedProfile() {
    try {
      var raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts || Date.now() - parsed.ts > 86400000) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function fmtMoney(amount, country) {
    var sym = CURRENCY_PREFIX[country || 'us'] || '$';
    var n = Number(amount) || 0;
    var sign = n < 0 ? '-' : '';
    var absVal = Math.abs(Math.round(n));
    return sign + sym + absVal.toLocaleString('en-US');
  }

  function fmtMoneyExact(amount, country) {
    var sym = CURRENCY_PREFIX[country || 'us'] || '$';
    var n = Number(amount) || 0;
    var sign = n < 0 ? '-' : '';
    var absVal = Math.abs(n);
    return sign + sym + absVal.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function fmtPct(pct) {
    var n = Number(pct) || 0;
    return n.toFixed(1) + '%';
  }

  function copyToClipboard(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, function () {
        fallbackCopy(text, onDone);
      });
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      // Ignore copy failure
    }
    document.body.removeChild(ta);
    if (onDone) onDone();
  }

  // 1. Mobile Hamburger Menu
  function initMobileNav() {
    var btn = $('nav-toggle');
    var nav = $('primary-nav');
    if (!btn || !nav) return;

    btn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function () {
        nav.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      });
    }
  }

  // 1b. Compact Header Start Jump Button (#calculator)
  function initStartButton() {
    var cta = document.querySelector('.start-cta');
    if (!cta) return;
    cta.addEventListener('click', function (e) {
      var href = cta.getAttribute('href') || '';
      if (href === '#calculator') {
        var target = $('calculator');
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          var firstInput = $('inp-gross') || $('q-current-tax') || $('d-gross') || $('c-w2-salary');
          if (firstInput && firstInput.focus) {
            setTimeout(function () {
              try {
                firstInput.focus({ preventScroll: true });
              } catch (err) {
                // Ignore focus error
              }
            }, 350);
          }
        }
      }
    });
  }

  // 2. Theme Toggle (Daylight default, Dark secondary)
  function initTheme() {
    var saved = 'day';
    try {
      var stored = localStorage.getItem(THEME_KEY);
      if (stored === 'dark' || stored === 'day') saved = stored;
    } catch (e) {
      saved = 'day';
    }

    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      var sun = $('icon-sun');
      var moon = $('icon-moon');
      if (sun) sun.toggleAttribute('hidden', theme !== 'dark');
      if (moon) moon.toggleAttribute('hidden', theme === 'dark');
      var btn = $('theme-toggle');
      if (btn) {
        btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
        btn.setAttribute('title', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
      }
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        // Ignore storage errors
      }
    }

    applyTheme(saved);

    var toggleBtn = $('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') || 'day';
        applyTheme(cur === 'dark' ? 'day' : 'dark');
      });
    }
  }

  // 3. Language Switcher
  function initLangSwitcher() {
    var sel = $('lang-switcher');
    if (!sel) return;

    var parts = (window.location.pathname || '/').split('/').filter(Boolean);
    if (parts.length > 0) {
      var maybeCode = parts[0];
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === maybeCode) {
          sel.value = maybeCode;
          break;
        }
      }
    }

    sel.addEventListener('change', function () {
      var code = sel.value || 'en';
      window.location.href = code === 'en' ? '/' : '/' + encodeURIComponent(code) + '/';
    });
  }

  // 4. Service Worker Registration
  function initServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
      });
    }
  }

  // 5. Homepage Multi-Country Tax Calculator
  function initHomeCalculator(engine) {
    var country = 'us';
    var activeTab = document.querySelector('.tab-btn[data-country].active') ||
      document.querySelector('[data-country].active');
    if (activeTab && activeTab.getAttribute('data-country')) {
      country = activeTab.getAttribute('data-country');
    }

    var stateSelect = $('inp-state');
    var statusSelect = $('inp-status');
    var qbiInput = $('inp-qbi');
    var pretaxInput = $('inp-pretax');
    var healthInput = $('inp-health');
    var usStateHtml = stateSelect ? stateSelect.innerHTML : '';
    var lastUsState = stateSelect ? (stateSelect.value || 'CA') : 'CA';
    var lastCaProv = 'ON';

    var stateField = stateSelect ? stateSelect.closest('.field') : null;
    var stateLabel = stateField ? stateField.querySelector('label') : null;
    var statusField = statusSelect ? statusSelect.closest('.field') : null;
    var qbiField = qbiInput ? qbiInput.closest('.field') : null;
    var healthField = healthInput ? healthInput.closest('.field') : null;
    var pretaxField = pretaxInput ? pretaxInput.closest('.field') : null;

    var grossField = $('inp-gross') ? $('inp-gross').closest('.field') : null;
    var expField = $('inp-expenses') ? $('inp-expenses').closest('.field') : null;
    var w2Field = $('inp-w2') ? $('inp-w2').closest('.field') : null;
    var paidField = $('inp-paid') ? $('inp-paid').closest('.field') : null;

    var grossLabel = grossField ? grossField.querySelector('label') : null;
    var grossHint = grossField ? grossField.querySelector('small') : null;
    var expLabel = expField ? expField.querySelector('label') : null;
    var expHint = expField ? expField.querySelector('small') : null;
    var w2Label = w2Field ? w2Field.querySelector('label') : null;
    var w2Hint = w2Field ? w2Field.querySelector('small') : null;
    var pretaxLabel = pretaxField ? pretaxField.querySelector('label') : null;
    var paidLabel = paidField ? paidField.querySelector('label') : null;
    var advBtnLabel = $('toggle-advanced') ? $('toggle-advanced').querySelector('span') : null;

    var presetBtns = document.querySelectorAll('.preset-btn');
    var origPresets = [];
    for (var pb = 0; pb < presetBtns.length; pb++) {
      origPresets.push(presetBtns[pb].textContent);
    }

    var origUs = {
      stateLabel: stateLabel ? stateLabel.textContent : 'State',
      grossLabel: grossLabel ? grossLabel.textContent : '',
      grossHint: grossHint ? grossHint.textContent : '',
      expLabel: expLabel ? expLabel.textContent : '',
      expHint: expHint ? expHint.textContent : '',
      w2Label: w2Label ? w2Label.textContent : '',
      w2Hint: w2Hint ? w2Hint.textContent : '',
      pretaxLabel: pretaxLabel ? pretaxLabel.textContent : '',
      paidLabel: paidLabel ? paidLabel.textContent : '',
      advToggle: advBtnLabel ? advBtnLabel.textContent : '',
      subQuarterly: $('kpi-quarterly-sub') ? $('kpi-quarterly-sub').textContent : '',
      seTaxTitle: $('kpi-se-title') ? $('kpi-se-title').textContent : '',
      legSe: $('leg-se-text') ? $('leg-se-text').textContent : '',
      legFed: $('leg-fed-text') ? $('leg-fed-text').textContent : ''
    };

    var COUNTRY_UI = {
      uk: {
        grossLabel: 'Self-Employed Trading Income (£)',
        grossHint: 'Total sole trader revenue before expenses (HMRC Self Assessment)',
        expLabel: 'Allowable Business Expenses (£)',
        expHint: 'Travel, office costs, software, equipment (SA103)',
        w2Label: 'PAYE Employment Salary (Optional £)',
        w2Hint: 'Combined salary taxed before your self-employed profits',
        pretaxLabel: 'Pension / SIPP Contribution (£)',
        paidLabel: 'Payments on Account Already Paid (£)',
        advToggle: 'Pension & Payments Already Paid',
        subQuarterly: 'HMRC Payment on Account (Jan 31 / Jul 31)',
        seTaxTitle: 'Class 4 National Insurance',
        legSe: 'Class 4 NIC',
        legFed: 'UK Income Tax',
        presets: ['£30k Side Hustle', '£50k Freelancer', '£100k Contractor', '£80k + £50k PAYE'],
        p4w2: '50000'
      },
      ca: {
        grossLabel: 'Self-Employed Business Income (CA$)',
        grossHint: 'Total freelance, gig, or T2125 business income',
        expLabel: 'Business Expenses (T2125)',
        expHint: 'Vehicle, home office, supplies, software',
        w2Label: 'T4 Employment Salary (Optional CA$)',
        w2Hint: 'Counts toward the CA$74,600 CPP pensionable ceiling',
        pretaxLabel: 'RRSP Contribution (CA$)',
        paidLabel: 'CRA Instalments Already Paid (CA$)',
        advToggle: 'RRSP & Instalments Paid',
        subQuarterly: 'CRA Quarterly Instalment Target',
        seTaxTitle: 'Self-Employed CPP (11.9%)',
        legSe: 'CPP Contribution',
        legFed: 'Federal Tax',
        presets: ['CA$30k Side Hustle', 'CA$50k Freelancer', 'CA$100k Contractor', 'CA$100k + CA$60k T4'],
        p4w2: '60000'
      },
      au: {
        grossLabel: 'Sole Trader Business Income (A$)',
        grossHint: 'Total ABN freelance or gig revenue before GST & deductions',
        expLabel: 'ATO Business Deductions (A$)',
        expHint: 'Work vehicle, tools, office expenses, software',
        w2Label: 'PAYG Salary / Wages (Optional A$)',
        w2Hint: 'Combined employment income sets your ATO tax bracket',
        pretaxLabel: 'Concessional Super Contribution (A$)',
        paidLabel: 'PAYG Instalments Already Paid (A$)',
        advToggle: 'Super & PAYG Paid',
        subQuarterly: 'ATO PAYG Quarterly Instalment',
        seTaxTitle: 'Medicare Levy (2%)',
        legSe: 'Medicare Levy',
        legFed: 'ATO Income Tax',
        presets: ['A$30k Side Hustle', 'A$50k Freelancer', 'A$100k Contractor', 'A$100k + A$80k PAYG'],
        p4w2: '80000'
      }
    };

    var lastResult = null;
    var lastRows = [];

    function syncCountryControls(nextCountry) {
      country = nextCountry;
      var tabs = document.querySelectorAll('[data-country]');
      for (var i = 0; i < tabs.length; i++) {
        var isMatch = tabs[i].getAttribute('data-country') === country;
        tabs[i].classList.toggle('active', isMatch);
        tabs[i].setAttribute('aria-selected', isMatch ? 'true' : 'false');
      }

      if (stateSelect) {
        if (country === 'us') {
          if (usStateHtml) stateSelect.innerHTML = usStateHtml;
          stateSelect.value = lastUsState;
          if (stateLabel) stateLabel.textContent = origUs.stateLabel;
          if (stateField) stateField.removeAttribute('hidden');
        } else if (country === 'ca') {
          var provs = engine.CA_PROVINCES_2026 || {};
          var opts = '';
          var keys = Object.keys(provs);
          for (var k = 0; k < keys.length; k++) {
            var code = keys[k];
            opts += '<option value="' + escapeHtml(code) + '">' + escapeHtml(code + ' - ' + provs[code].name) + '</option>';
          }
          stateSelect.innerHTML = opts;
          stateSelect.value = lastCaProv;
          if (stateLabel) stateLabel.textContent = 'Province / Territory';
          if (stateField) stateField.removeAttribute('hidden');
        } else {
          if (stateField) stateField.setAttribute('hidden', '');
        }
      }

      if (statusField) statusField.toggleAttribute('hidden', country !== 'us');
      if (qbiField) qbiField.toggleAttribute('hidden', country !== 'us');
      if (healthField) healthField.toggleAttribute('hidden', country !== 'us');
      if ($('bar-state-legend')) $('bar-state-legend').toggleAttribute('hidden', country === 'uk' || country === 'au');

      var meta = COUNTRY_UI[country];
      if (!meta) {
        if (grossLabel) grossLabel.textContent = origUs.grossLabel;
        if (grossHint) grossHint.textContent = origUs.grossHint;
        if (expLabel) expLabel.textContent = origUs.expLabel;
        if (expHint) expHint.textContent = origUs.expHint;
        if (w2Label) w2Label.textContent = origUs.w2Label;
        if (w2Hint) w2Hint.textContent = origUs.w2Hint;
        if (pretaxLabel) pretaxLabel.textContent = origUs.pretaxLabel;
        if (paidLabel) paidLabel.textContent = origUs.paidLabel;
        if (advBtnLabel) advBtnLabel.textContent = origUs.advToggle;
        if ($('kpi-quarterly-sub')) $('kpi-quarterly-sub').textContent = origUs.subQuarterly;
        if ($('kpi-se-title')) $('kpi-se-title').textContent = origUs.seTaxTitle;
        if ($('leg-se-text')) $('leg-se-text').textContent = origUs.legSe;
        if ($('leg-fed-text')) $('leg-fed-text').textContent = origUs.legFed;
        for (var p0 = 0; p0 < presetBtns.length; p0++) {
          presetBtns[p0].textContent = origPresets[p0];
          if (p0 === 3) presetBtns[p0].setAttribute('data-w2', '150000');
        }
      } else {
        if (grossLabel) grossLabel.textContent = meta.grossLabel;
        if (grossHint) grossHint.textContent = meta.grossHint;
        if (expLabel) expLabel.textContent = meta.expLabel;
        if (expHint) expHint.textContent = meta.expHint;
        if (w2Label) w2Label.textContent = meta.w2Label;
        if (w2Hint) w2Hint.textContent = meta.w2Hint;
        if (pretaxLabel) pretaxLabel.textContent = meta.pretaxLabel;
        if (paidLabel) paidLabel.textContent = meta.paidLabel;
        if (advBtnLabel) advBtnLabel.textContent = meta.advToggle;
        if ($('kpi-quarterly-sub')) $('kpi-quarterly-sub').textContent = meta.subQuarterly;
        if ($('kpi-se-title')) $('kpi-se-title').textContent = meta.seTaxTitle;
        if ($('leg-se-text')) $('leg-se-text').textContent = meta.legSe;
        if ($('leg-fed-text')) $('leg-fed-text').textContent = meta.legFed;
        for (var p1 = 0; p1 < presetBtns.length && p1 < meta.presets.length; p1++) {
          presetBtns[p1].textContent = meta.presets[p1];
          if (p1 === 3) presetBtns[p1].setAttribute('data-w2', meta.p4w2);
        }
      }
    }

    function buildRows(res) {
      var c = res.country;
      var rows = [
        [tx('ws_r1', 'Gross Self-Employed Revenue'), fmtMoney(res.gross1099, c)],
        [tx('ws_r2', 'Business Expenses'), '-' + fmtMoney(res.businessExpenses, c)],
        [tx('ws_r3', 'Net Business Profit'), fmtMoney(res.netProfit, c)]
      ];

      if (c === 'us') {
        rows.push([tx('ws_r4', 'Taxable SE Base (92.35%)'), fmtMoney(res.seBase, c)]);
        rows.push([tx('ws_r5', 'Social Security Tax (12.4% up to $184,500)'), fmtMoney(res.ssTax, c)]);
        rows.push([tx('ws_r6', 'Medicare Tax (2.9% + 0.9% Addl)'), fmtMoney(res.medicareTax + res.addMedicareSE, c)]);
        rows.push([tx('ws_r7', 'Half-SE Tax Deduction'), '-' + fmtMoney(res.halfSE, c)]);
        if (res.solo401k > 0 || res.seHealthIns > 0) {
          rows.push(['Retirement & SE Health Insurance', '-' + fmtMoney(res.solo401k + res.seHealthIns, c)]);
        }
        rows.push([tx('ws_agi', 'Adjusted Gross Income (Combined)'), fmtMoney(res.agi, c)]);
        rows.push([tx('ws_std', '2026 Standard Deduction') + ' (' + res.filingStatus.toUpperCase() + ')', '-' + fmtMoney(res.stdDeduction, c)]);
        rows.push([tx('ws_r8', '20% QBI Deduction (Sec. 199A)'), '-' + fmtMoney(res.qbiDeduction, c)]);
        rows.push([tx('ws_taxable', 'Federal Taxable Income (Combined)'), fmtMoney(res.taxableIncome, c)]);
        rows.push([tx('ws_r9', 'Federal Income Tax (1099 Portion)'), fmtMoney(res.fedIncomeTax, c)]);
        rows.push([tx('ws_r10', 'State Income Tax (' + res.stateCode + ')').replace('(CA)', '(' + res.stateCode + ')'), fmtMoney(res.stateTax, c)]);
        rows.push([tx('ws_marginal', 'Marginal Federal Bracket'), fmtPct(res.marginalRate)]);
      } else if (c === 'uk') {
        rows.push(['Personal Allowance (2026/27)', fmtMoney(res.personalAllowance, c)]);
        rows.push(['Taxable Income (Combined)', fmtMoney(res.taxableIncome, c)]);
        rows.push(['UK Income Tax (20% / 40% / 45%)', fmtMoney(res.fedIncomeTax, c)]);
        rows.push(['Class 4 NIC (6% / 2%)', fmtMoney(res.seTax, c)]);
        rows.push(['Marginal UK Income Tax Band', fmtPct(res.marginalRate)]);
      } else if (c === 'ca') {
        rows.push(['Basic Personal Amount (2026)', fmtMoney(res.bpa, c)]);
        rows.push(['Self-Employed CPP (11.90%)', fmtMoney(res.seTax, c)]);
        rows.push(['Federal Income Tax (14% - 33%)', fmtMoney(res.fedIncomeTax, c)]);
        rows.push(['Provincial Tax (' + res.province + ')', fmtMoney(res.stateTax, c)]);
        rows.push(['Marginal Federal Bracket', fmtPct(res.marginalRate)]);
      } else if (c === 'au') {
        rows.push(['ATO Taxable Income (2026-27)', fmtMoney(res.taxableIncome, c)]);
        rows.push(['Australian Income Tax (0% - 45%)', fmtMoney(res.fedIncomeTax, c)]);
        rows.push(['Medicare Levy (2%)', fmtMoney(res.seTax, c)]);
        rows.push(['Marginal ATO Tax Bracket', fmtPct(res.marginalRate)]);
      }

      rows.push([tx('ws_r11', 'Total Estimated Tax'), fmtMoney(res.totalTax, c)]);
      if (res.paidSoFar > 0) {
        rows.push(['Payments / Withholding Applied', '-' + fmtMoney(res.paidSoFar, c)]);
        rows.push(['Remaining Tax Balance', fmtMoney(res.remainingBalance, c)]);
      }
      rows.push([tx('ws_quarterly', 'Quarterly Set-Aside (per quarter)'), fmtMoney(res.quarterlySetAside, c)]);
      rows.push([tx('ws_eff', 'Effective Tax Rate on Net Profit'), fmtPct(res.effectiveRate)]);
      rows.push([tx('ws_r12', 'Take-Home Net Profit'), fmtMoney(res.takeHome, c)]);
      return rows;
    }

    function recalculateHome(persistUserEdit) {
      var gross = numVal('inp-gross', 0);
      var expenses = numVal('inp-expenses', 0);
      var w2 = numVal('inp-w2', 0);
      var status = strVal('inp-status', 'single');
      var region = strVal('inp-state', country === 'ca' ? 'ON' : 'CA');
      var pretax = numVal('inp-pretax', 0);
      var health = numVal('inp-health', 0);
      var enableQbi = $('inp-qbi') ? boolVal('inp-qbi', true) : true;
      var paid = numVal('inp-paid', 0);

      if (country === 'us' && region) lastUsState = region;
      if (country === 'ca' && region) lastCaProv = region;

      var params = {
        gross1099: gross,
        businessExpenses: expenses,
        w2Wages: w2,
        filingStatus: status,
        stateCode: region,
        province: region,
        solo401k: pretax,
        seHealthIns: health,
        enableQbi: enableQbi,
        paidSoFar: paid
      };

      var res;
      if (country === 'uk') res = engine.calcUKTax(params);
      else if (country === 'ca') res = engine.calcCATax(params);
      else if (country === 'au') res = engine.calcAUTax(params);
      else res = engine.calcUSTax(params);

      lastResult = res;
      lastRows = buildRows(res);

      if (persistUserEdit && country === 'us') {
        saveSharedProfile({
          gross: gross,
          expenses: expenses,
          w2: w2,
          status: status,
          state: region,
          totalTax: Math.round(res.totalTax)
        });
      }

      var taxFormatted = fmtMoney(res.totalTax, res.country);
      var qFormatted = fmtMoney(res.quarterlySetAside, res.country);
      setText('res-total-tax', taxFormatted);
      setText('res-eff-rate', fmtPct(res.effectiveRate));
      setText('res-take-home', fmtMoney(res.takeHome, res.country));
      setText('res-quarterly', qFormatted);
      setText('res-se-tax', fmtMoney(res.seTax, res.country));
      setText('res-setaside-pct', fmtPct(res.setAsidePct));

      // Country-clean KPI sub-line (never show "Fed / State: £0" for UK or AU)
      var breakdownSubEl = $('kpi-income-sub');
      if (breakdownSubEl) {
        if (country === 'uk' || country === 'au') {
          breakdownSubEl.innerHTML = escapeHtml(tx('lbl_income_tax', 'Income Tax:')) + ' <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.fedIncomeTax, res.country)) + '</strong>';
        } else if (country === 'ca') {
          breakdownSubEl.innerHTML = escapeHtml(tx('kpi_fed_tax', 'Federal')) + ': <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.fedIncomeTax, 'ca')) + '</strong> | ' + escapeHtml(tx('lbl_prov', 'Prov:')) + ' <strong id="res-state-tax">' +
            escapeHtml(fmtMoney(res.stateTax, 'ca')) + '</strong>';
        } else {
          breakdownSubEl.innerHTML = escapeHtml(tx('kpi_fed_tax', 'Federal')) + ': <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.fedIncomeTax, 'us')) + '</strong> | ' + escapeHtml(tx('kpi_state_tax', 'State')) + ': <strong id="res-state-tax">' +
            escapeHtml(fmtMoney(res.stateTax, 'us')) + '</strong>';
        }
      } else {
        setText('res-fed-tax', fmtMoney(res.fedIncomeTax, res.country));
        setText('res-state-tax', fmtMoney(res.stateTax, res.country));
      }

      updateStickyBar(
        tx('mob_est_tax', 'Est. Tax:') + ' ' + taxFormatted + ' (' + fmtPct(res.effectiveRate) + ')',
        tx('mob_quarterly', 'Quarterly:') + ' ' + qFormatted + ' | ' + tx('mob_take_home', 'Take-Home:') + ' ' + fmtMoney(res.takeHome, res.country)
      );

      // Stacked breakdown bar
      var denom = res.netProfit > 0 ? res.netProfit : 1;
      var seW = res.netProfit > 0 ? (res.seTax / denom) * 100 : 0;
      var fedW = res.netProfit > 0 ? (res.fedIncomeTax / denom) * 100 : 0;
      var stW = res.netProfit > 0 ? (res.stateTax / denom) * 100 : 0;
      var netW = res.netProfit > 0 ? Math.max(0, 100 - seW - fedW - stW) : 100;

      if ($('bar-se')) $('bar-se').style.width = seW.toFixed(2) + '%';
      if ($('bar-fed')) $('bar-fed').style.width = fedW.toFixed(2) + '%';
      if ($('bar-state')) $('bar-state').style.width = stW.toFixed(2) + '%';
      if ($('bar-net')) $('bar-net').style.width = netW.toFixed(2) + '%';

      // Worksheet rows
      var tbodyHtml = '';
      for (var i = 0; i < lastRows.length; i++) {
        var isTotal = lastRows[i][0] === tx('ws_r11', 'Total Estimated Tax') || lastRows[i][0] === tx('ws_r12', 'Take-Home Net Profit');
        tbodyHtml += '<tr' + (isTotal ? ' class="row-highlight"' : '') + '><td>' +
          escapeHtml(lastRows[i][0]) + '</td><td class="num">' + escapeHtml(lastRows[i][1]) + '</td></tr>';
      }
      setHtml('worksheet-body', tbodyHtml);

      if ($('scorp-callout')) {
        if (res.sCorp && res.sCorp.note) {
          if (country === 'us' && Math.round(res.netProfit) === 85000 && I18N.scorp_callout) {
            setText('scorp-callout', I18N.scorp_callout);
          } else {
            setText('scorp-callout', res.sCorp.note);
          }
          $('scorp-callout').removeAttribute('hidden');
        } else {
          $('scorp-callout').setAttribute('hidden', '');
        }
      }
    }

    // Wire country tabs
    var countryTabs = document.querySelectorAll('[data-country]');
    for (var i = 0; i < countryTabs.length; i++) {
      countryTabs[i].addEventListener('click', function () {
        var targetCountry = this.getAttribute('data-country');
        if (targetCountry) {
          syncCountryControls(targetCountry);
          recalculateHome(false);
        }
      });
    }

    // Wire presets: NEVER overwrite user's current State or Country!
    for (var p = 0; p < presetBtns.length; p++) {
      presetBtns[p].addEventListener('click', function () {
        var ds = this.dataset || {};
        for (var j = 0; j < presetBtns.length; j++) {
          presetBtns[j].classList.remove('active');
        }
        this.classList.add('active');
        if (ds.gross != null && $('inp-gross')) $('inp-gross').value = ds.gross;
        if (ds.expenses != null && $('inp-expenses')) $('inp-expenses').value = ds.expenses;
        if ($('inp-w2')) $('inp-w2').value = ds.w2 != null ? ds.w2 : '0';
        recalculateHome(true);
      });
    }

    // Wire inputs
    var inputIds = ['inp-gross', 'inp-expenses', 'inp-w2', 'inp-status', 'inp-state', 'inp-pretax', 'inp-health', 'inp-qbi', 'inp-paid'];
    for (var j = 0; j < inputIds.length; j++) {
      var el = $(inputIds[j]);
      if (el) {
        el.addEventListener('input', function () { recalculateHome(true); });
        el.addEventListener('change', function () { recalculateHome(true); });
      }
    }

    // Advanced drawer toggle
    var advBtn = $('toggle-advanced');
    var advPanel = $('advanced-panel');
    if (advBtn && advPanel) {
      advBtn.addEventListener('click', function () {
        var nowHidden = advPanel.hasAttribute('hidden');
        if (nowHidden) {
          advPanel.removeAttribute('hidden');
          advBtn.setAttribute('aria-expanded', 'true');
        } else {
          advPanel.setAttribute('hidden', '');
          advBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Copy summary
    var copyBtn = $('btn-copy-summary');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!lastResult) return;
        var lines = ['SelfEmployedTaxCalculator 2026 Summary (' + lastResult.country.toUpperCase() + ')'];
        for (var r = 0; r < lastRows.length; r++) {
          lines.push(lastRows[r][0] + ': ' + lastRows[r][1]);
        }
        copyToClipboard(lines.join('\n'), function () {
          var toast = $('copy-toast');
          if (toast) {
            toast.removeAttribute('hidden');
            setTimeout(function () {
              toast.setAttribute('hidden', '');
            }, 2500);
          }
        });
      });
    }

    // Export CSV
    var csvBtn = $('btn-export-csv');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        if (!lastRows.length) return;
        var csvLines = ['Line Item,Amount'];
        for (var r = 0; r < lastRows.length; r++) {
          var label = '"' + String(lastRows[r][0]).replace(/"/g, '""') + '"';
          var val = '"' + String(lastRows[r][1]).replace(/"/g, '""') + '"';
          csvLines.push(label + ',' + val);
        }
        var blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'self-employed-tax-2026-summary.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    }

    // Print PDF
    var printBtn = $('btn-print-pdf');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    recalculateHome(false);
  }

  // 6. Split Page 1: Quarterly Safe Harbor Calculator
  function initQuarterlyCalculator(engine) {
    var prof = loadSharedProfile();
    if (prof && prof.totalTax > 0 && $('q-current-tax')) {
      $('q-current-tax').value = prof.totalTax;
    }

    var ids = ['q-current-tax', 'q-prior-tax', 'q-prior-high-agi', 'q-withholding', 'q-paid', 'q-quarter-sel'];
    var todayIso = new Date().toISOString().slice(0, 10);

    function recalc() {
      var res = engine.calcQuarterlySafeHarbor({
        currentTax: numVal('q-current-tax', 18000),
        priorTax: numVal('q-prior-tax', 15000),
        priorHighAgi: boolVal('q-prior-high-agi', false),
        withholding: numVal('q-withholding', 0),
        paidSoFar: numVal('q-paid', 0),
        remainingQuarters: numVal('q-quarter-sel', 4),
        todayIso: todayIso
      });

      setText('q-safe-harbor-amt', fmtMoney(res.safeHarborTotal, 'us'));
      setText('q-remaining-due', fmtMoney(res.remainingDue, 'us'));
      setText('q-per-payment', fmtMoney(res.perPayment, 'us'));
      setText('q-rule-used', res.ruleUsed);

      updateStickyBar(
        'Quarterly Payment: ' + fmtMoney(res.perPayment, 'us'),
        'Safe Harbor: ' + fmtMoney(res.safeHarborTotal, 'us') + ' (' + res.ruleUsed + ')'
      );

      var rowsHtml = '';
      for (var i = 0; i < res.schedule.length; i++) {
        var row = res.schedule[i];
        rowsHtml += '<tr><td>' + escapeHtml(row.quarter) + '</td><td>' +
          escapeHtml(row.period) + '</td><td>' +
          escapeHtml(row.dueDate) + '</td><td>' +
          escapeHtml(row.status) + '</td><td class="num">' +
          escapeHtml(fmtMoney(row.amount, 'us')) + '</td></tr>';
      }
      setHtml('q-schedule-rows', rowsHtml);
    }

    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) {
        el.addEventListener('input', recalc);
        el.addEventListener('change', recalc);
      }
    }
    recalc();
  }

  // 7. Split Page 2: Deductions & 2026 Mileage Calculator
  function initDeductionsCalculator(engine) {
    var prof = loadSharedProfile();
    if (prof) {
      if (prof.gross && $('d-gross')) $('d-gross').value = prof.gross;
      if (prof.status && $('d-status')) $('d-status').value = prof.status;
      if (prof.state && $('d-state')) $('d-state').value = prof.state;
    }

    var ids = ['d-gross', 'd-status', 'd-state', 'd-miles-h1', 'd-miles-h2', 'd-home-sqft', 'd-health', 'd-retire', 'd-equip', 'd-other'];

    function recalc() {
      var stateCode = strVal('d-state', 'TX');
      var res = engine.calcDeductionsSavings({
        gross1099: numVal('d-gross', 90000),
        filingStatus: strVal('d-status', 'single'),
        stateCode: stateCode,
        milesH1: numVal('d-miles-h1', 4000),
        milesH2: numVal('d-miles-h2', 4000),
        homeSqFt: numVal('d-home-sqft', 200),
        healthIns: numVal('d-health', 4800),
        retirement: numVal('d-retire', 6000),
        equipment: numVal('d-equip', 2200),
        otherExpenses: numVal('d-other', 1800)
      });

      setText('d-total-ded', fmtMoney(res.totalDeductions, 'us'));
      setText('d-mileage-val', fmtMoneyExact(res.mileageValue, 'us'));
      setText('d-home-val', fmtMoney(res.homeOfficeValue, 'us'));
      setText('d-tax-saved', fmtMoney(res.taxSaved, 'us'));
      setText('d-new-profit', fmtMoney(res.newNetProfit, 'us'));

      updateStickyBar(
        'Tax Saved: ' + fmtMoney(res.taxSaved, 'us'),
        'Deductions: ' + fmtMoney(res.totalDeductions, 'us') + ' | New Profit: ' + fmtMoney(res.newNetProfit, 'us')
      );

      var breakdown = [
        ['2026 H1 Mileage (Jan 1 - Jun 30 @ $0.725/mi)', fmtMoneyExact(res.mileageH1Value, 'us')],
        ['2026 H2 Mileage (Jul 1 - Dec 31 @ $0.76/mi)', fmtMoneyExact(res.mileageH2Value, 'us')],
        ['Simplified Home Office ($5/sq ft, max 300 sq ft)', fmtMoney(res.homeOfficeValue, 'us')],
        ['Equipment, Software & Supplies', fmtMoney(res.equipment, 'us')],
        ['Other Schedule C Expenses', fmtMoney(res.otherExpenses, 'us')],
        ['Self-Employed Health Insurance', fmtMoney(res.healthIns, 'us')],
        ['Solo 401(k) / SEP IRA Contribution', fmtMoney(res.retirement, 'us')],
        ['Total Tax-Reducing Deductions', fmtMoneyExact(res.totalDeductions, 'us')],
        ['SE Tax Saved', fmtMoney(res.seTaxSaved, 'us')],
        ['Federal + State (' + stateCode + ') Income Tax Saved', fmtMoney(res.incomeTaxSaved, 'us')],
        ['Total Estimated Tax Saved', fmtMoney(res.taxSaved, 'us')]
      ];

      var html = '';
      for (var i = 0; i < breakdown.length; i++) {
        var highlight = i === 7 || i === 10;
        html += '<tr' + (highlight ? ' class="row-highlight"' : '') + '><td>' +
          escapeHtml(breakdown[i][0]) + '</td><td class="num">' +
          escapeHtml(breakdown[i][1]) + '</td></tr>';
      }
      setHtml('d-breakdown-rows', html);
    }

    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) {
        el.addEventListener('input', recalc);
        el.addEventListener('change', recalc);
      }
    }
    recalc();
  }

  // 8. Split Page 3: 1099 vs W-2 Calculator
  function initCompareCalculator(engine) {
    var prof = loadSharedProfile();
    if (prof) {
      if (prof.gross && $('c-1099-rev')) $('c-1099-rev').value = prof.gross;
      if (prof.expenses != null && $('c-1099-exp')) $('c-1099-exp').value = prof.expenses;
      if (prof.status && $('c-status')) $('c-status').value = prof.status;
      if (prof.state && $('c-state')) $('c-state').value = prof.state;
    }

    var ids = ['c-w2-salary', 'c-w2-match', 'c-w2-health', 'c-w2-pto', 'c-1099-rev', 'c-1099-exp', 'c-status', 'c-state'];

    function recalc() {
      var res = engine.calc1099vsW2({
        w2Salary: numVal('c-w2-salary', 100000),
        w2Match: numVal('c-w2-match', 4000),
        w2Health: numVal('c-w2-health', 6500),
        w2Pto: numVal('c-w2-pto', 5769),
        contractorRev: numVal('c-1099-rev', 130000),
        contractorExp: numVal('c-1099-exp', 8000),
        filingStatus: strVal('c-status', 'single'),
        stateCode: strVal('c-state', 'TX')
      });

      setText('c-w2-net', fmtMoney(res.w2NetTotal, 'us'));
      setText('c-1099-net', fmtMoney(res.contractorNet, 'us'));
      setText('c-diff-net', (res.diffNet >= 0 ? '+' : '') + fmtMoney(res.diffNet, 'us'));
      setText('c-breakeven-annual', fmtMoney(res.breakEvenAnnual, 'us'));
      setText('c-breakeven-hourly', fmtMoneyExact(res.breakEvenHourly1840, 'us') + '/hr (1,840h) | ' +
        fmtMoneyExact(res.breakEvenHourly2080, 'us') + '/hr (2,080h)');

      updateStickyBar(
        'Break-Even 1099: ' + fmtMoney(res.breakEvenAnnual, 'us'),
        fmtMoneyExact(res.breakEvenHourly1840, 'us') + '/hr (1,840h billable)'
      );

      var rows = [
        ['Gross Pay / Revenue', fmtMoney(res.w2Salary, 'us'), fmtMoney(res.contractorRev, 'us')],
        ['Business Expenses', '$0', '-' + fmtMoney(res.contractorExp, 'us')],
        ['FICA / Self-Employment Tax', '-' + fmtMoney(res.w2Fica, 'us'), '-' + fmtMoney(res.contractorSeTax, 'us')],
        ['20% QBI Deduction (Sec. 199A)', '$0', fmtMoney(res.contractorQbi, 'us')],
        ['Federal Income Tax', '-' + fmtMoney(res.w2FedTax, 'us'), '-' + fmtMoney(res.contractorFedTax, 'us')],
        ['State Income Tax', '-' + fmtMoney(res.w2StateTax, 'us'), '-' + fmtMoney(res.contractorStateTax, 'us')],
        ['Employer Benefits (401k + Health + PTO)', '+' + fmtMoney(res.w2BenefitsTotal, 'us'), '$0'],
        ['Net Total Compensation Value', fmtMoney(res.w2NetTotal, 'us'), fmtMoney(res.contractorNet, 'us')]
      ];

      var html = '';
      for (var i = 0; i < rows.length; i++) {
        html += '<tr' + (i === rows.length - 1 ? ' class="row-highlight"' : '') + '><td>' +
          escapeHtml(rows[i][0]) + '</td><td class="num">' +
          escapeHtml(rows[i][1]) + '</td><td class="num">' +
          escapeHtml(rows[i][2]) + '</td></tr>';
      }
      setHtml('c-compare-rows', html);
    }

    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) {
        el.addEventListener('input', recalc);
        el.addEventListener('change', recalc);
      }
    }
    recalc();
  }

  // 9. Contact Form
  function initContactForm() {
    var form = $('contact-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = ($('cf-name') && $('cf-name').value || '').trim();
      var email = ($('cf-email') && $('cf-email').value || '').trim();
      var topic = ($('cf-topic') && $('cf-topic').value || 'Tax Calculator Inquiry').trim();
      var msg = ($('cf-msg') && $('cf-msg').value || '').trim();
      var statusEl = $('cf-status');

      if (!name || !email || email.indexOf('@') === -1 || msg.length < 10) {
        if (statusEl) {
          statusEl.textContent = 'Please enter your name, a valid email address, and a message of at least 10 characters.';
          statusEl.className = 'form-status form-error';
          statusEl.removeAttribute('hidden');
        }
        return;
      }

      var subject = encodeURIComponent('[SelfEmployedTaxCalculator] ' + topic + ' - ' + name);
      var body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\nTopic: ' + topic + '\n\n' + msg);
      var mailtoHref = 'mailto:marathijosh143@gmail.com?subject=' + subject + '&body=' + body;

      if (statusEl) {
        statusEl.innerHTML = 'Message prepared locally with zero server logging. Click to send via your email client: <a href="' +
          mailtoHref + '">Send Email to marathijosh143@gmail.com</a>';
        statusEl.className = 'form-status form-success';
        statusEl.removeAttribute('hidden');
      }
    });
  }

  // Bootstrap on DOM Ready
  function init() {
    initMobileNav();
    initStartButton();
    initTheme();
    initLangSwitcher();
    initServiceWorker();
    initContactForm();

    var engine = window.TaxEngine;
    if (!engine) return;

    var page = document.body ? (document.body.getAttribute('data-page') || '') : '';
    if (page === 'home' || $('inp-gross')) {
      initHomeCalculator(engine);
    }
    if (page === 'quarterly' || $('q-current-tax')) {
      initQuarterlyCalculator(engine);
    }
    if (page === 'deductions' || $('d-gross')) {
      initDeductionsCalculator(engine);
    }
    if (page === 'compare' || $('c-w2-salary')) {
      initCompareCalculator(engine);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
