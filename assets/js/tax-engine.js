/*!
 * SelfEmployedTaxCalculator - 2026-2027 Tax Engine
 * Zero-dependency UMD module (Browser window.TaxEngine + Node module.exports)
 * Covers: US IRS 2026 (Fed + SE + QBI + 50 States + DC), UK HMRC 2026/27,
 * Canada CRA 2026, Australia ATO 2026-27, Quarterly 1040-ES Safe Harbor,
 * 2026 H1/H2 Mileage & Deductions Savings, and 1099 vs W-2 Break-Even Solver.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TaxEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var US_STD_DEDUCTION_2026 = {
    single: 16100,
    mfj: 32200,
    mfs: 16100,
    hoh: 24150
  };

  var US_FED_RATES_2026 = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];

  var US_FED_BRACKETS_2026 = {
    single: [12400, 50400, 105700, 201775, 256225, 640600, Infinity],
    mfj: [24800, 100800, 211400, 403550, 512450, 768700, Infinity],
    mfs: [12400, 50400, 105700, 201775, 256225, 384350, Infinity],
    hoh: [17700, 67450, 105700, 201750, 256200, 640600, Infinity]
  };

  var US_SS_WAGE_BASE_2026 = 184500;

  var US_ADD_MEDICARE_THRESHOLD = {
    single: 200000,
    hoh: 200000,
    mfj: 250000,
    mfs: 125000
  };

  var US_QBI_PHASEOUT_2026 = {
    single: [201775, 276775],
    mfs: [201775, 276775],
    hoh: [201775, 276775],
    mfj: [403500, 553500]
  };

  // 50 US States + DC (2026 estimates: stdDed [single, mfj], brackets [[upperLimit, rate], ...])
  var US_STATES_2026 = {
    NONE: { name: 'No State Tax (0%)', std: [0, 0], b: [[Infinity, 0]] },
    AK: { name: 'Alaska', std: [0, 0], b: [[Infinity, 0]] },
    FL: { name: 'Florida', std: [0, 0], b: [[Infinity, 0]] },
    NV: { name: 'Nevada', std: [0, 0], b: [[Infinity, 0]] },
    NH: { name: 'New Hampshire', std: [0, 0], b: [[Infinity, 0]] },
    SD: { name: 'South Dakota', std: [0, 0], b: [[Infinity, 0]] },
    TN: { name: 'Tennessee', std: [0, 0], b: [[Infinity, 0]] },
    TX: { name: 'Texas', std: [0, 0], b: [[Infinity, 0]] },
    WA: { name: 'Washington', std: [0, 0], b: [[Infinity, 0]] },
    WY: { name: 'Wyoming', std: [0, 0], b: [[Infinity, 0]] },

    AL: { name: 'Alabama', std: [3000, 8500], b: [[500, 0.02], [3000, 0.04], [Infinity, 0.05]] },
    AZ: { name: 'Arizona', std: [15000, 30000], b: [[Infinity, 0.025]] },
    AR: { name: 'Arkansas', std: [2410, 4820], b: [[4500, 0.0], [9000, 0.02], [13600, 0.03], [24300, 0.034], [Infinity, 0.039]] },
    CA: {
      name: 'California',
      std: [5706, 11412],
      b: [
        [10756, 0.01], [25499, 0.02], [40245, 0.04], [55866, 0.06],
        [70606, 0.08], [360659, 0.093], [432787, 0.103], [721314, 0.113],
        [1000000, 0.123], [Infinity, 0.133]
      ]
    },
    CO: { name: 'Colorado', std: [16100, 32200], b: [[Infinity, 0.044]] },
    CT: { name: 'Connecticut', std: [15000, 24000], b: [[10000, 0.02], [50000, 0.045], [100000, 0.055], [200000, 0.06], [250000, 0.065], [500000, 0.069], [Infinity, 0.0699]] },
    DE: { name: 'Delaware', std: [3250, 6500], b: [[2000, 0.0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]] },
    DC: { name: 'District of Columbia', std: [15000, 30000], b: [[10000, 0.04], [40000, 0.06], [60000, 0.065], [250000, 0.085], [500000, 0.0925], [1000000, 0.0975], [Infinity, 0.1075]] },
    GA: { name: 'Georgia', std: [12000, 24000], b: [[Infinity, 0.0519]] },
    HI: { name: 'Hawaii', std: [4400, 8800], b: [[9600, 0.014], [19200, 0.032], [28800, 0.055], [38400, 0.064], [48000, 0.068], [72000, 0.072], [96000, 0.076], [125000, 0.079], [175000, 0.0825], [225000, 0.09], [275000, 0.10], [Infinity, 0.11]] },
    ID: { name: 'Idaho', std: [16100, 32200], b: [[4673, 0.0], [Infinity, 0.05695]] },
    IL: { name: 'Illinois', std: [2850, 5700], b: [[Infinity, 0.0495]] },
    IN: { name: 'Indiana', std: [1000, 2000], b: [[Infinity, 0.0295]] },
    IA: { name: 'Iowa', std: [16100, 32200], b: [[Infinity, 0.038]] },
    KS: { name: 'Kansas', std: [3605, 8240], b: [[23000, 0.052], [Infinity, 0.0558]] },
    KY: { name: 'Kentucky', std: [3270, 6540], b: [[Infinity, 0.035]] },
    LA: { name: 'Louisiana', std: [12500, 25000], b: [[Infinity, 0.03]] },
    ME: { name: 'Maine', std: [15000, 30000], b: [[26800, 0.058], [63450, 0.0675], [Infinity, 0.0715]] },
    MD: { name: 'Maryland', std: [2700, 5400], b: [[1000, 0.02], [2000, 0.03], [3000, 0.04], [100000, 0.0475], [125000, 0.05], [150000, 0.0525], [250000, 0.055], [Infinity, 0.0575]] },
    MA: { name: 'Massachusetts', std: [4400, 8800], b: [[1083150, 0.05], [Infinity, 0.09]] },
    MI: { name: 'Michigan', std: [5800, 11600], b: [[Infinity, 0.0425]] },
    MN: { name: 'Minnesota', std: [14950, 29900], b: [[32570, 0.0535], [106990, 0.068], [198630, 0.0785], [Infinity, 0.0985]] },
    MS: { name: 'Mississippi', std: [8300, 16600], b: [[10000, 0.0], [Infinity, 0.04]] },
    MO: { name: 'Missouri', std: [16100, 32200], b: [[1313, 0.0], [2626, 0.02], [3939, 0.025], [5252, 0.03], [6565, 0.035], [7878, 0.04], [9191, 0.045], [Infinity, 0.047]] },
    MT: { name: 'Montana', std: [16100, 32200], b: [[21100, 0.047], [Infinity, 0.059]] },
    NE: { name: 'Nebraska', std: [8600, 17200], b: [[3930, 0.0246], [23560, 0.0351], [37950, 0.0501], [Infinity, 0.052]] },
    NJ: { name: 'New Jersey', std: [1000, 2000], b: [[20000, 0.014], [35000, 0.0175], [40000, 0.035], [75000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]] },
    NM: { name: 'New Mexico', std: [16100, 32200], b: [[5500, 0.015], [16500, 0.032], [33500, 0.043], [66500, 0.047], [210000, 0.049], [Infinity, 0.059]] },
    NY: {
      name: 'New York',
      std: [8000, 16050],
      b: [
        [8500, 0.04], [11700, 0.045], [13900, 0.0525], [80650, 0.055],
        [215400, 0.06], [1077550, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]
      ]
    },
    NC: { name: 'North Carolina', std: [12750, 25500], b: [[Infinity, 0.0399]] },
    ND: { name: 'North Dakota', std: [16100, 32200], b: [[47500, 0.0], [239000, 0.0195], [Infinity, 0.025]] },
    OH: { name: 'Ohio', std: [2400, 4800], b: [[26050, 0.0], [Infinity, 0.0275]] },
    OK: { name: 'Oklahoma', std: [6350, 12700], b: [[1000, 0.0025], [2500, 0.0075], [3750, 0.0175], [4900, 0.0275], [7200, 0.0375], [Infinity, 0.0475]] },
    OR: { name: 'Oregon', std: [2835, 5670], b: [[4400, 0.0475], [11050, 0.0675], [125000, 0.0875], [Infinity, 0.099]] },
    PA: { name: 'Pennsylvania', std: [0, 0], b: [[Infinity, 0.0307]] },
    RI: { name: 'Rhode Island', std: [10900, 21800], b: [[77450, 0.0375], [176050, 0.0475], [Infinity, 0.0599]] },
    SC: { name: 'South Carolina', std: [16100, 32200], b: [[3560, 0.0], [17830, 0.03], [Infinity, 0.06]] },
    UT: { name: 'Utah', std: [1800, 3600], b: [[Infinity, 0.0455]] },
    VT: { name: 'Vermont', std: [7400, 14850], b: [[47900, 0.0335], [116000, 0.066], [242000, 0.076], [Infinity, 0.0875]] },
    VA: { name: 'Virginia', std: [8500, 17000], b: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]] },
    WV: { name: 'West Virginia', std: [2000, 4000], b: [[10000, 0.0222], [25000, 0.0296], [40000, 0.0333], [60000, 0.0444], [Infinity, 0.0482]] },
    WI: { name: 'Wisconsin', std: [13560, 25110], b: [[14680, 0.035], [29370, 0.044], [323290, 0.053], [Infinity, 0.0765]] }
  };

  // Canadian 2026 Provincial/Territorial progressive estimates (brackets + BPA)
  var CA_PROVINCES_2026 = {
    ON: { name: 'Ontario', bpa: 12747, b: [[52886, 0.0505], [105775, 0.0915], [150000, 0.1116], [220000, 0.1216], [Infinity, 0.1316]] },
    BC: { name: 'British Columbia', bpa: 12932, b: [[49279, 0.0506], [98560, 0.077], [113158, 0.105], [137407, 0.1229], [186306, 0.147], [259829, 0.168], [Infinity, 0.205]] },
    AB: { name: 'Alberta', bpa: 22323, b: [[60000, 0.08], [151234, 0.10], [181481, 0.12], [241974, 0.13], [362961, 0.14], [Infinity, 0.15]] },
    QC: { name: 'Quebec', bpa: 18571, b: [[53255, 0.14], [106495, 0.19], [129590, 0.24], [Infinity, 0.2575]], fedAbatement: 0.165 },
    MB: { name: 'Manitoba', bpa: 15780, b: [[47000, 0.108], [100000, 0.1275], [Infinity, 0.174]] },
    SK: { name: 'Saskatchewan', bpa: 19491, b: [[53463, 0.105], [152750, 0.125], [Infinity, 0.145]] },
    NS: { name: 'Nova Scotia', bpa: 11744, b: [[30507, 0.0879], [61015, 0.1495], [95883, 0.1667], [154650, 0.175], [Infinity, 0.21]] },
    NB: { name: 'New Brunswick', bpa: 13396, b: [[51306, 0.094], [102614, 0.14], [190060, 0.16], [Infinity, 0.195]] },
    NL: { name: 'Newfoundland and Labrador', bpa: 11067, b: [[44192, 0.087], [88382, 0.145], [157792, 0.158], [220910, 0.178], [282214, 0.198], [Infinity, 0.218]] },
    PE: { name: 'Prince Edward Island', bpa: 14650, b: [[33328, 0.095], [64656, 0.1347], [105000, 0.166], [140000, 0.1762], [Infinity, 0.19]] },
    YT: { name: 'Yukon', bpa: 16452, b: [[58523, 0.064], [117045, 0.09], [181440, 0.109], [500000, 0.128], [Infinity, 0.15]] },
    NT: { name: 'Northwest Territories', bpa: 17842, b: [[51964, 0.059], [103930, 0.086], [168967, 0.122], [Infinity, 0.1405]] },
    NU: { name: 'Nunavut', bpa: 19274, b: [[54707, 0.04], [109413, 0.07], [177881, 0.09], [Infinity, 0.115]] }
  };

  function num(v, fallback) {
    var n = Number(v);
    if (!isFinite(n) || isNaN(n)) return fallback || 0;
    return n;
  }

  function pos(v) {
    return Math.max(0, num(v, 0));
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function calcProgressive(taxable, limits, rates) {
    var tax = 0;
    var prev = 0;
    var marginalRate = rates[0];
    var inc = Math.max(0, taxable);
    if (inc <= 0) {
      return { tax: 0, marginalRate: rates[0] };
    }
    for (var i = 0; i < limits.length; i++) {
      var cap = limits[i];
      var rate = rates[i];
      if (inc > prev) {
        var slice = Math.min(inc, cap) - prev;
        tax += slice * rate;
        marginalRate = rate;
        prev = cap;
      } else {
        break;
      }
    }
    return { tax: tax, marginalRate: marginalRate };
  }

  function calcPairBrackets(taxable, pairs) {
    var tax = 0;
    var prev = 0;
    var marginalRate = pairs[0][1];
    var inc = Math.max(0, taxable);
    if (inc <= 0) {
      return { tax: 0, marginalRate: pairs[0][1] };
    }
    for (var i = 0; i < pairs.length; i++) {
      var cap = pairs[i][0];
      var rate = pairs[i][1];
      if (inc > prev) {
        var slice = Math.min(inc, cap) - prev;
        tax += slice * rate;
        marginalRate = rate;
        prev = cap;
      } else {
        break;
      }
    }
    return { tax: tax, marginalRate: marginalRate };
  }

  function calcUSStateTax(agi, stateCode, filingStatus) {
    var code = (stateCode || 'NONE').toUpperCase();
    var st = US_STATES_2026[code] || US_STATES_2026.NONE;
    var stdIdx = filingStatus === 'mfj' ? 1 : 0;
    var stdDed = st.std[stdIdx] || 0;
    var scale = filingStatus === 'mfj' ? 2 : 1;
    var scaledPairs = [];
    for (var i = 0; i < st.b.length; i++) {
      var lim = st.b[i][0];
      scaledPairs.push([lim === Infinity ? Infinity : lim * scale, st.b[i][1]]);
    }
    var taxable = Math.max(0, agi - stdDed);
    var res = calcPairBrackets(taxable, scaledPairs);
    return {
      code: code,
      name: st.name,
      taxable: round2(taxable),
      tax: round2(res.tax),
      marginalRate: res.marginalRate
    };
  }

  function calcUSTax(opts) {
    var o = opts || {};
    var gross1099 = pos(o.gross1099);
    var businessExpenses = pos(o.businessExpenses);
    var w2Wages = pos(o.w2Wages);
    var status = US_STD_DEDUCTION_2026[o.filingStatus] ? o.filingStatus : 'single';
    var stateCode = (o.stateCode || 'TX').toUpperCase();
    var solo401kInput = pos(o.solo401k);
    var seHealthInput = pos(o.seHealthIns);
    var enableQbi = o.enableQbi !== false;
    var paidSoFar = pos(o.paidSoFar);

    var netProfit = Math.max(0, gross1099 - businessExpenses);

    // 1. Self-Employment Tax (2026)
    var seBase = netProfit >= 400 ? netProfit * 0.9235 : 0;
    var remainingSSCap = Math.max(0, US_SS_WAGE_BASE_2026 - w2Wages);
    var ssTaxable = Math.min(seBase, remainingSSCap);
    var ssTax = ssTaxable * 0.124;
    var medicareTax = seBase * 0.029;

    var addMedThresh = US_ADD_MEDICARE_THRESHOLD[status];
    var addMedCombined = Math.max(0, (w2Wages + seBase) - addMedThresh) * 0.009;
    var addMedW2 = Math.max(0, w2Wages - addMedThresh) * 0.009;
    var addMedicareSE = Math.max(0, addMedCombined - addMedW2);

    var seTaxTotal = ssTax + medicareTax + addMedicareSE;
    var halfSE = (ssTax + medicareTax) * 0.5;

    // 2. Adjustments & AGI
    var availProfitForDed = Math.max(0, netProfit - halfSE);
    var seHealthIns = Math.min(seHealthInput, availProfitForDed);
    var solo401k = Math.min(solo401kInput, Math.max(0, availProfitForDed - seHealthIns));

    var agi = Math.max(0, w2Wages + netProfit - halfSE - solo401k - seHealthIns);
    var stdDeduction = US_STD_DEDUCTION_2026[status];
    var preQbiTaxable = Math.max(0, agi - stdDeduction);

    // 3. 20% QBI Deduction (Sec. 199A)
    var qbiQualified = Math.max(0, netProfit - halfSE - solo401k - seHealthIns);
    var phaseRange = US_QBI_PHASEOUT_2026[status];
    var qbiFactor = 1;
    if (preQbiTaxable > phaseRange[0]) {
      if (preQbiTaxable >= phaseRange[1]) {
        qbiFactor = 0;
      } else {
        qbiFactor = 1 - (preQbiTaxable - phaseRange[0]) / (phaseRange[1] - phaseRange[0]);
      }
    }
    var qbiDeduction = enableQbi
      ? Math.min(qbiQualified * 0.20 * qbiFactor, preQbiTaxable * 0.20)
      : 0;

    var taxableIncome = Math.max(0, preQbiTaxable - qbiDeduction);

    // 4. Federal Income Tax (combined and incremental 1099 slice)
    var fedBrackets = US_FED_BRACKETS_2026[status];
    var combinedFedRes = calcProgressive(taxableIncome, fedBrackets, US_FED_RATES_2026);
    var w2OnlyTaxable = Math.max(0, w2Wages - stdDeduction);
    var w2OnlyFedRes = calcProgressive(w2OnlyTaxable, fedBrackets, US_FED_RATES_2026);
    var fedIncomeTaxOn1099 = Math.max(0, combinedFedRes.tax - w2OnlyFedRes.tax);

    // 5. State Income Tax (combined and incremental 1099 slice)
    var combinedStateRes = calcUSStateTax(agi, stateCode, status);
    var w2OnlyStateRes = calcUSStateTax(w2Wages, stateCode, status);
    var stateTaxOn1099 = Math.max(0, combinedStateRes.tax - w2OnlyStateRes.tax);

    // 6. Totals on 1099 Profit & Combined Summary
    var totalTax1099 = seTaxTotal + fedIncomeTaxOn1099 + stateTaxOn1099;
    var remainingBalance = totalTax1099 - paidSoFar;
    var quarterlySetAside = Math.max(0, remainingBalance) / 4;

    var combinedTaxTotal = seTaxTotal + combinedFedRes.tax + combinedStateRes.tax;
    var effectiveRate = netProfit > 0 ? (totalTax1099 / netProfit) * 100 : 0;
    var setAsidePct = netProfit > 0 ? (totalTax1099 / netProfit) * 100 : 0;
    var takeHome = Math.max(0, netProfit - totalTax1099);

    // 7. S-Corp FICA Savings Comparison (above $75k net profit)
    var sCorp = {
      eligible: netProfit > 75000,
      reasonableSalary: 0,
      sCorpFica: 0,
      grossFicaSavings: 0,
      netSavings: 0,
      note: 'Sole Proprietor / single-member LLC is usually simpler below $75,000 net profit once payroll and S-Corp filing costs (~$2,500/yr) are factored in.'
    };
    if (netProfit > 75000) {
      var reasSalary = clamp(netProfit * 0.55, 45000, 184500);
      var scRemCap = Math.max(0, US_SS_WAGE_BASE_2026 - w2Wages);
      var scSS = Math.min(reasSalary, scRemCap) * 0.124;
      var scMed = reasSalary * 0.029;
      var scAddMed = Math.max(0, (w2Wages + reasSalary) - addMedThresh) * 0.009 - addMedW2;
      var scFica = scSS + scMed + Math.max(0, scAddMed);
      var grossSav = Math.max(0, seTaxTotal - scFica);
      var overhead = 2500;
      var netSav = Math.max(0, grossSav - overhead);
      sCorp.reasonableSalary = round2(reasSalary);
      sCorp.sCorpFica = round2(scFica);
      sCorp.grossFicaSavings = round2(grossSav);
      sCorp.netSavings = round2(netSav);
      if (netSav > 500) {
        sCorp.note = 'At $' + Math.round(netProfit).toLocaleString('en-US') + ' net profit, an S-Corp election with a ~$' +
          Math.round(reasSalary).toLocaleString('en-US') + ' reasonable W-2 salary could reduce FICA by ~$' +
          Math.round(grossSav).toLocaleString('en-US') + '/yr (~$' + Math.round(netSav).toLocaleString('en-US') + ' net after ~$2,500 payroll/1120-S overhead).';
      } else {
        sCorp.note = 'FICA savings (~$' + Math.round(grossSav).toLocaleString('en-US') + '/yr) are largely offset by ~$2,500 S-Corp payroll and tax prep overhead.';
      }
    }

    return {
      country: 'us',
      currency: 'USD',
      gross1099: round2(gross1099),
      businessExpenses: round2(businessExpenses),
      netProfit: round2(netProfit),
      w2Wages: round2(w2Wages),
      filingStatus: status,
      stateCode: combinedStateRes.code,
      stateName: combinedStateRes.name,
      seBase: round2(seBase),
      ssTax: round2(ssTax),
      medicareTax: round2(medicareTax),
      addMedicareSE: round2(addMedicareSE),
      seTax: round2(seTaxTotal),
      halfSE: round2(halfSE),
      solo401k: round2(solo401k),
      seHealthIns: round2(seHealthIns),
      agi: round2(agi),
      stdDeduction: stdDeduction,
      preQbiTaxable: round2(preQbiTaxable),
      qbiDeduction: round2(qbiDeduction),
      taxableIncome: round2(taxableIncome),
      fedIncomeTax: round2(fedIncomeTaxOn1099),
      combinedFedIncomeTax: round2(combinedFedRes.tax),
      stateTax: round2(stateTaxOn1099),
      combinedStateTax: round2(combinedStateRes.tax),
      totalTax: round2(totalTax1099),
      combinedTaxTotal: round2(combinedTaxTotal),
      paidSoFar: round2(paidSoFar),
      remainingBalance: round2(remainingBalance),
      quarterlySetAside: round2(quarterlySetAside),
      effectiveRate: round2(effectiveRate),
      setAsidePct: round2(setAsidePct),
      marginalRate: round2(combinedFedRes.marginalRate * 100),
      takeHome: round2(takeHome),
      sCorp: sCorp
    };
  }

  // UK HMRC 2026/27 (England, Wales, NI)
  function calcUKTax(opts) {
    var o = opts || {};
    var gross = pos(o.gross1099 != null ? o.gross1099 : o.grossIncome);
    var expenses = pos(o.businessExpenses != null ? o.businessExpenses : o.expenses);
    var w2Wages = pos(o.w2Wages != null ? o.w2Wages : o.otherIncome);
    var pension = pos(o.solo401k != null ? o.solo401k : o.pension);
    var paidSoFar = pos(o.paidSoFar);

    var netProfit = Math.max(0, gross - expenses);
    var adjustedNetSE = Math.max(0, netProfit - pension);
    var totalIncome = w2Wages + adjustedNetSE;

    function ukIncomeTaxFor(inc) {
      var pa = Math.max(0, 12570 - Math.max(0, inc - 100000) * 0.5);
      var taxable = Math.max(0, inc - pa);
      // 20% up to 37,700 taxable, 40% up to 125,140 taxable, 45% above
      var res = calcProgressive(taxable, [37700, 125140, Infinity], [0.20, 0.40, 0.45]);
      return { pa: pa, taxable: taxable, tax: res.tax, marginalRate: res.marginalRate };
    }

    var combined = ukIncomeTaxFor(totalIncome);
    var w2Only = ukIncomeTaxFor(w2Wages);
    var incomeTaxOnSE = Math.max(0, combined.tax - w2Only.tax);

    // Class 4 NIC on netProfit: 6% between £12,570 and £50,270; 2% above £50,270
    var class4Lower = Math.max(0, Math.min(netProfit, 50270) - 12570) * 0.06;
    var class4Upper = Math.max(0, netProfit - 50270) * 0.02;
    var class4Nic = class4Lower + class4Upper;

    var totalTax = incomeTaxOnSE + class4Nic;
    var remainingBalance = totalTax - paidSoFar;
    var quarterlySetAside = Math.max(0, remainingBalance) / 4;
    var effectiveRate = netProfit > 0 ? (totalTax / netProfit) * 100 : 0;
    var takeHome = Math.max(0, netProfit - totalTax);

    return {
      country: 'uk',
      currency: 'GBP',
      gross1099: round2(gross),
      businessExpenses: round2(expenses),
      netProfit: round2(netProfit),
      w2Wages: round2(w2Wages),
      personalAllowance: round2(combined.pa),
      taxableIncome: round2(combined.taxable),
      seTax: round2(class4Nic),
      fedIncomeTax: round2(incomeTaxOnSE),
      stateTax: 0,
      totalTax: round2(totalTax),
      paidSoFar: round2(paidSoFar),
      remainingBalance: round2(remainingBalance),
      quarterlySetAside: round2(quarterlySetAside),
      effectiveRate: round2(effectiveRate),
      setAsidePct: round2(effectiveRate),
      marginalRate: round2(combined.marginalRate * 100),
      takeHome: round2(takeHome),
      sCorp: {
        eligible: netProfit > 50000,
        note: netProfit > 50000
          ? 'Above £50,000 profit, UK sole traders often compare Incorporating a Limited Company (19%-25% Corporation Tax + dividend allowance) with an accountant.'
          : 'Sole trader Self Assessment is typically optimal below £50,000 net profit.'
      }
    };
  }

  // Canada CRA 2026 (Federal 14% lowest bracket + CPP 11.90% + Provincial)
  function calcCATax(opts) {
    var o = opts || {};
    var gross = pos(o.gross1099 != null ? o.gross1099 : o.grossIncome);
    var expenses = pos(o.businessExpenses != null ? o.businessExpenses : o.expenses);
    var employmentIncome = pos(o.w2Wages != null ? o.w2Wages : o.employmentIncome);
    var rrsp = pos(o.solo401k != null ? o.solo401k : o.rrsp);
    var provCode = (o.province || o.stateCode || 'ON').toUpperCase();
    var prov = CA_PROVINCES_2026[provCode] ? provCode : 'ON';
    var provObj = CA_PROVINCES_2026[prov];
    var paidSoFar = pos(o.paidSoFar);

    var netProfit = Math.max(0, gross - expenses);

    // 2026 CPP SE: 11.90% on pensionable earnings ($3,500 - $74,600), max $8,460.90
    var cppTotalCap = Math.max(0, Math.min(netProfit + employmentIncome, 74600) - 3500);
    var cppEmpCap = Math.max(0, Math.min(employmentIncome, 74600) - 3500);
    var cppPensionableSE = Math.max(0, cppTotalCap - cppEmpCap);
    var cppTax = Math.min(8460.90, cppPensionableSE * 0.1190);
    var cppDeductionHalf = cppTax * 0.5;
    var cppCreditHalf = cppTax * 0.5;

    function caFedAndProv(netInc, empCppCredit) {
      // BPA tapers from $16,452 to $14,829 over $181,440 - $258,482
      var taper = clamp((netInc - 181440) / (258482 - 181440), 0, 1);
      var bpa = 16452 - (16452 - 14829) * taper;
      var fedRes = calcProgressive(netInc, [58523, 117045, 181440, 258482, Infinity], [0.14, 0.205, 0.26, 0.29, 0.33]);
      var fedCredits = (bpa + empCppCredit) * 0.14;
      var fedTax = Math.max(0, fedRes.tax - fedCredits);
      if (provObj.fedAbatement) {
        fedTax = fedTax * (1 - provObj.fedAbatement);
      }
      var provRes = calcPairBrackets(netInc, provObj.b);
      var provMinRate = provObj.b[0][1];
      var provTax = Math.max(0, provRes.tax - (provObj.bpa + empCppCredit) * provMinRate);
      return { fedTax: fedTax, provTax: provTax, marginalRate: fedRes.marginalRate, bpa: bpa };
    }

    var netIncomeCombined = Math.max(0, netProfit + employmentIncome - rrsp - cppDeductionHalf);
    var combined = caFedAndProv(netIncomeCombined, cppCreditHalf);
    var empOnly = caFedAndProv(employmentIncome, 0);

    var fedTaxOnSE = Math.max(0, combined.fedTax - empOnly.fedTax);
    var provTaxOnSE = Math.max(0, combined.provTax - empOnly.provTax);
    var totalTax = cppTax + fedTaxOnSE + provTaxOnSE;

    var remainingBalance = totalTax - paidSoFar;
    var quarterlySetAside = Math.max(0, remainingBalance) / 4;
    var effectiveRate = netProfit > 0 ? (totalTax / netProfit) * 100 : 0;
    var takeHome = Math.max(0, netProfit - totalTax);

    return {
      country: 'ca',
      currency: 'CAD',
      province: prov,
      provinceName: provObj.name,
      gross1099: round2(gross),
      businessExpenses: round2(expenses),
      netProfit: round2(netProfit),
      w2Wages: round2(employmentIncome),
      taxableIncome: round2(netIncomeCombined),
      bpa: round2(combined.bpa),
      seTax: round2(cppTax),
      fedIncomeTax: round2(fedTaxOnSE),
      stateTax: round2(provTaxOnSE),
      totalTax: round2(totalTax),
      paidSoFar: round2(paidSoFar),
      remainingBalance: round2(remainingBalance),
      quarterlySetAside: round2(quarterlySetAside),
      effectiveRate: round2(effectiveRate),
      setAsidePct: round2(effectiveRate),
      marginalRate: round2((combined.marginalRate + provObj.b[0][1]) * 100),
      takeHome: round2(takeHome),
      sCorp: {
        eligible: netProfit > 90000,
        note: netProfit > 90000
          ? 'Above $90,000 CAD, retaining earnings inside a Canadian Controlled Private Corporation (CCPC) can defer personal tax compared to sole proprietorship.'
          : 'Sole proprietorship keeps CRA T2125 reporting simple below $90,000 net profit.'
      }
    };
  }

  // Australia ATO 2026-27 (Stage 3 updated 15% bracket + 2% Medicare Levy)
  function calcAUTax(opts) {
    var o = opts || {};
    var gross = pos(o.gross1099 != null ? o.gross1099 : o.grossIncome);
    var expenses = pos(o.businessExpenses != null ? o.businessExpenses : o.expenses);
    var salaryIncome = pos(o.w2Wages != null ? o.w2Wages : o.salaryIncome);
    var superContrib = pos(o.solo401k != null ? o.solo401k : o.superContrib);
    var paidSoFar = pos(o.paidSoFar);

    var netProfit = Math.max(0, gross - expenses);
    var taxableCombined = Math.max(0, netProfit + salaryIncome - superContrib);

    function auTaxFor(inc) {
      var res = calcProgressive(inc, [18200, 45000, 135000, 190000, Infinity], [0, 0.15, 0.30, 0.37, 0.45]);
      // Medicare levy 2% with low-income threshold shade-in above $27,222
      var medicare = inc <= 27222 ? 0 : Math.min(inc * 0.02, (inc - 27222) * 0.10);
      return { incomeTax: res.tax, medicare: medicare, marginalRate: res.marginalRate };
    }

    var combined = auTaxFor(taxableCombined);
    var salaryOnly = auTaxFor(salaryIncome);

    var incomeTaxOnSE = Math.max(0, combined.incomeTax - salaryOnly.incomeTax);
    var medicareOnSE = Math.max(0, combined.medicare - salaryOnly.medicare);
    var totalTax = incomeTaxOnSE + medicareOnSE;

    var remainingBalance = totalTax - paidSoFar;
    var quarterlySetAside = Math.max(0, remainingBalance) / 4;
    var effectiveRate = netProfit > 0 ? (totalTax / netProfit) * 100 : 0;
    var takeHome = Math.max(0, netProfit - totalTax);

    return {
      country: 'au',
      currency: 'AUD',
      gross1099: round2(gross),
      businessExpenses: round2(expenses),
      netProfit: round2(netProfit),
      w2Wages: round2(salaryIncome),
      taxableIncome: round2(taxableCombined),
      seTax: round2(medicareOnSE),
      fedIncomeTax: round2(incomeTaxOnSE),
      stateTax: 0,
      totalTax: round2(totalTax),
      paidSoFar: round2(paidSoFar),
      remainingBalance: round2(remainingBalance),
      quarterlySetAside: round2(quarterlySetAside),
      effectiveRate: round2(effectiveRate),
      setAsidePct: round2(effectiveRate),
      marginalRate: round2(combined.marginalRate * 100),
      takeHome: round2(takeHome),
      sCorp: {
        eligible: netProfit > 120000,
        note: netProfit > 120000
          ? 'At higher profits, Australian sole traders often review concessional Superannuation contributions (up to cap) and BAS PAYG instalments with a registered tax agent.'
          : 'Concessional Super contributions and quarterly ATO PAYG instalments help smooth Australian sole trader cash flow.'
      }
    };
  }

  // Split 1: IRS Form 1040-ES Quarterly Safe Harbor Calculator
  function calcQuarterlySafeHarbor(opts) {
    var o = opts || {};
    var currentTax = pos(o.currentTax);
    var priorTax = pos(o.priorTax);
    var priorHighAgi = Boolean(o.priorHighAgi);
    var withholding = pos(o.withholding);
    var paidSoFar = pos(o.paidSoFar);
    var remainingQuarters = clamp(Math.round(num(o.remainingQuarters, 4)), 1, 4);

    var targetCurrent = currentTax * 0.90;
    var priorMultiplier = priorHighAgi ? 1.10 : 1.00;
    var targetPrior = priorTax * priorMultiplier;

    var safeHarborTotal = targetCurrent;
    var ruleUsed = '90% of 2026 Current-Year Tax';

    if (priorTax > 0) {
      if (targetPrior <= targetCurrent) {
        safeHarborTotal = targetPrior;
        ruleUsed = priorHighAgi
          ? '110% of 2025 Prior-Year Tax (AGI > $150k)'
          : '100% of 2025 Prior-Year Tax';
      }
    }

    var deMinimisExempt = Math.max(0, currentTax - withholding) < 1000;
    var remainingDue = Math.max(0, safeHarborTotal - withholding - paidSoFar);
    var perPayment = remainingDue / remainingQuarters;

    var deadlines = [
      { quarter: 'Q1', period: 'Jan 1 - Mar 31, 2026', dueDate: 'Apr 15, 2026', dueIso: '2026-04-15' },
      { quarter: 'Q2', period: 'Apr 1 - May 31, 2026', dueDate: 'Jun 15, 2026', dueIso: '2026-06-15' },
      { quarter: 'Q3', period: 'Jun 1 - Aug 31, 2026', dueDate: 'Sep 15, 2026', dueIso: '2026-09-15' },
      { quarter: 'Q4', period: 'Sep 1 - Dec 31, 2026', dueDate: 'Jan 15, 2027', dueIso: '2027-01-15' }
    ];

    var startIndex = 4 - remainingQuarters;
    var todayIso = o.todayIso || '';
    var nextAssigned = false;
    var schedule = [];
    for (var i = 0; i < deadlines.length; i++) {
      var active = i >= startIndex;
      var statusLabel = active ? 'Upcoming' : 'Past / Paid';
      if (todayIso && active) {
        if (deadlines[i].dueIso < todayIso) {
          statusLabel = 'Past Due Date';
        } else if (!nextAssigned) {
          statusLabel = 'Next Due';
          nextAssigned = true;
        }
      }
      schedule.push({
        quarter: deadlines[i].quarter,
        period: deadlines[i].period,
        dueDate: deadlines[i].dueDate,
        dueIso: deadlines[i].dueIso,
        status: statusLabel,
        amount: active ? round2(perPayment) : 0
      });
    }

    return {
      currentTax: round2(currentTax),
      priorTax: round2(priorTax),
      targetCurrent: round2(targetCurrent),
      targetPrior: round2(targetPrior),
      safeHarborTotal: round2(safeHarborTotal),
      ruleUsed: deMinimisExempt ? 'Under $1,000 Due (Penalty Exempt)' : ruleUsed,
      deMinimisExempt: deMinimisExempt,
      withholding: round2(withholding),
      paidSoFar: round2(paidSoFar),
      remainingDue: round2(remainingDue),
      remainingQuarters: remainingQuarters,
      perPayment: round2(perPayment),
      schedule: schedule
    };
  }

  // Split 2: Self-Employed Deductions & 2026 H1/H2 IRS Mileage Calculator
  function calcDeductionsSavings(opts) {
    var o = opts || {};
    var gross1099 = pos(o.gross1099);
    var status = US_STD_DEDUCTION_2026[o.filingStatus] ? o.filingStatus : 'single';
    var stateCode = (o.stateCode || 'NONE').toUpperCase();
    var milesH1 = pos(o.milesH1);
    var milesH2 = pos(o.milesH2);
    var homeSqFt = pos(o.homeSqFt);
    var healthIns = pos(o.healthIns);
    var retirement = pos(o.retirement);
    var equipment = pos(o.equipment);
    var otherExpenses = pos(o.otherExpenses);

    // 2026 Dual IRS Standard Mileage Rates: $0.725/mi H1 (Jan-Jun), $0.76/mi H2 (Jul-Dec)
    var mileageH1Val = milesH1 * 0.725;
    var mileageH2Val = milesH2 * 0.76;
    var mileageValue = mileageH1Val + mileageH2Val;

    // Simplified Home Office: $5/sq ft up to 300 sq ft max ($1,500)
    var cappedSqFt = Math.min(300, homeSqFt);
    var homeOfficeValue = cappedSqFt * 5;

    var scheduleCDeductions = mileageValue + homeOfficeValue + equipment + otherExpenses;
    var aboveLineDeductions = healthIns + retirement;
    var totalDeductions = scheduleCDeductions + aboveLineDeductions;

    var baseline = calcUSTax({
      gross1099: gross1099,
      businessExpenses: 0,
      filingStatus: status,
      stateCode: stateCode,
      enableQbi: true
    });

    var withDed = calcUSTax({
      gross1099: gross1099,
      businessExpenses: scheduleCDeductions,
      solo401k: retirement,
      seHealthIns: healthIns,
      filingStatus: status,
      stateCode: stateCode,
      enableQbi: true
    });

    var taxSaved = Math.max(0, baseline.totalTax - withDed.totalTax);
    var seTaxSaved = Math.max(0, baseline.seTax - withDed.seTax);
    var incomeTaxSaved = Math.max(0, (baseline.fedIncomeTax + baseline.stateTax) - (withDed.fedIncomeTax + withDed.stateTax));

    return {
      gross1099: round2(gross1099),
      mileageH1Value: round2(mileageH1Val),
      mileageH2Value: round2(mileageH2Val),
      mileageValue: round2(mileageValue),
      homeOfficeValue: round2(homeOfficeValue),
      equipment: round2(equipment),
      otherExpenses: round2(otherExpenses),
      healthIns: round2(healthIns),
      retirement: round2(retirement),
      scheduleCDeductions: round2(scheduleCDeductions),
      aboveLineDeductions: round2(aboveLineDeductions),
      totalDeductions: round2(totalDeductions),
      baselineTax: baseline.totalTax,
      postDeductionTax: withDed.totalTax,
      taxSaved: round2(taxSaved),
      seTaxSaved: round2(seTaxSaved),
      incomeTaxSaved: round2(incomeTaxSaved),
      newNetProfit: withDed.netProfit
    };
  }

  // Split 3: 1099 Contractor vs W-2 Employee Comparison + Break-Even Solver
  function calc1099vsW2(opts) {
    var o = opts || {};
    var w2Salary = pos(o.w2Salary);
    var w2Match = pos(o.w2Match);
    var w2Health = pos(o.w2Health);
    var w2Pto = pos(o.w2Pto);
    var contractorRev = pos(o.contractorRev);
    var contractorExp = pos(o.contractorExp);
    var status = US_STD_DEDUCTION_2026[o.filingStatus] ? o.filingStatus : 'single';
    var stateCode = (o.stateCode || 'TX').toUpperCase();

    // W-2 Employee Taxes
    var ssW2 = Math.min(w2Salary, US_SS_WAGE_BASE_2026) * 0.062;
    var medW2 = w2Salary * 0.0145;
    var addMedThresh = US_ADD_MEDICARE_THRESHOLD[status];
    var addMedW2 = Math.max(0, w2Salary - addMedThresh) * 0.009;
    var w2Fica = ssW2 + medW2 + addMedW2;

    var stdDed = US_STD_DEDUCTION_2026[status];
    var w2TaxableFed = Math.max(0, w2Salary - stdDed);
    var w2FedTax = calcProgressive(w2TaxableFed, US_FED_BRACKETS_2026[status], US_FED_RATES_2026).tax;
    var w2StateRes = calcUSStateTax(w2Salary, stateCode, status);
    var w2TotalTax = w2Fica + w2FedTax + w2StateRes.tax;

    var w2CashTakeHome = Math.max(0, w2Salary - w2TotalTax);
    var w2TotalValue = w2CashTakeHome + w2Match + w2Health + w2Pto;

    // 1099 Contractor Side
    var c1099 = calcUSTax({
      gross1099: contractorRev,
      businessExpenses: contractorExp,
      filingStatus: status,
      stateCode: stateCode,
      enableQbi: true
    });

    var diffNet = c1099.takeHome - w2TotalValue;

    // Binary search for break-even 1099 gross revenue matching w2TotalValue
    var lo = 0;
    var hi = Math.max(600000, w2TotalValue * 3 + contractorExp + 100000);
    for (var iter = 0; iter < 55; iter++) {
      var mid = (lo + hi) * 0.5;
      var probe = calcUSTax({
        gross1099: mid,
        businessExpenses: contractorExp,
        filingStatus: status,
        stateCode: stateCode,
        enableQbi: true
      });
      if (probe.takeHome < w2TotalValue) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    var breakEvenAnnual = (lo + hi) * 0.5;

    return {
      w2Salary: round2(w2Salary),
      w2BenefitsTotal: round2(w2Match + w2Health + w2Pto),
      w2Fica: round2(w2Fica),
      w2FedTax: round2(w2FedTax),
      w2StateTax: round2(w2StateRes.tax),
      w2TotalTax: round2(w2TotalTax),
      w2CashTakeHome: round2(w2CashTakeHome),
      w2NetTotal: round2(w2TotalValue),
      contractorRev: round2(contractorRev),
      contractorExp: round2(contractorExp),
      contractorProfit: c1099.netProfit,
      contractorSeTax: c1099.seTax,
      contractorFedTax: c1099.fedIncomeTax,
      contractorStateTax: c1099.stateTax,
      contractorQbi: c1099.qbiDeduction,
      contractorTotalTax: c1099.totalTax,
      contractorNet: c1099.takeHome,
      diffNet: round2(diffNet),
      breakEvenAnnual: round2(breakEvenAnnual),
      breakEvenHourly2080: round2(breakEvenAnnual / 2080),
      breakEvenHourly1840: round2(breakEvenAnnual / 1840)
    };
  }

  return {
    US_STD_DEDUCTION_2026: US_STD_DEDUCTION_2026,
    US_SS_WAGE_BASE_2026: US_SS_WAGE_BASE_2026,
    US_STATES_2026: US_STATES_2026,
    CA_PROVINCES_2026: CA_PROVINCES_2026,
    calcUSTax: calcUSTax,
    calcUKTax: calcUKTax,
    calcCATax: calcCATax,
    calcAUTax: calcAUTax,
    calcQuarterlySafeHarbor: calcQuarterlySafeHarbor,
    calcDeductionsSavings: calcDeductionsSavings,
    calc1099vsW2: calc1099vsW2
  };
}));
