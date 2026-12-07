(() => {
  'use strict';

  const error = Object.freeze({ formulaError: true });
  const factorRows = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  const editableFactors = [3, 4, 5, 6, 7, 8, 9, 10, 13];
  const binaryRows = [3, 4, 5, 6, 7, 8, 13];
  const defaults = {
    factor: { 3: '1', 4: '1.25', 5: '1', 6: '1.25', 7: '1.25', 8: '1.25', 9: '1.5', 10: '1.25', 13: '1.15' },
    flag: { 3: '1', 4: '0', 5: '1', 6: '1', 7: '0', 8: '0', 9: '1', 10: '50', 13: '0' },
    amount: '250',
    share: '0.2'
  };

  const formulaText = [
    'G3:G8, G13 = IF(ISERROR(INDEX({0,1},1,Frow,1)),"must be 1 or 0",Frow)',
    'H3:H8, H13 = Crow ^ Grow     ·     I3:I8, I13 = IFERROR(Hrow,"ERROR: " & Grow)',
    'G9 = ROUNDUP(F9,0)     ·     H9 = C9 ^ (G9 - 1)     ·     I9 = IFERROR(H9,"ERROR: " & G9)',
    'G10 = ROUNDUP(F10 / 30,0) * 30',
    'H10 = IF(F10 < (3 * 60), C10 ^ ((G10 / 30) - 1), 1)',
    'C11 = 4 * 2 * C10     ·     H11 = IF(AND(G10 > 180,G10 <= 720),C11,1)',
    'C12 = 16 * 2 * C10     ·     H12 = IF(G10 > 720,C12 ^ ROUNDUP(G10 / 1440,0),1)',
    'I9:I12 = IFERROR(Hrow,"ERROR: " & Grow)',
    'H15 = PRODUCT(H3:H13)     ·     I15 = IF(0 = MIN(--ISNUMBER(I3:I13)),"Fix the inputs",PRODUCT(I3:I13))',
    'H16 = $B$15 * H15     ·     I16 = $B$15 * I15',
    'H17 = ROUNDDOWN(H16 / 5,0) * 5     ·     I17 = ROUNDDOWN(I16 / 5,0) * 5',
    'H18 = $B$16 * H17     ·     I18 = $B$16 * I17',
    'H19 = (1 - $B$16) * H17     ·     I19 = (1 - $B$16) * I17',
    'G25 = F10 / 30     ·     I21 = MIN(--ISNUMBER(I3:I13))',
    'B26:B32 = ROUNDDOWN(#REF! / $Drow,0) * $Drow     ·     C26:C32 = ROUNDUP(#REF! / $Drow,0) * $Drow',
    'F32 = IF(ISERROR(INDEX({0,1},1,$E15,1)),"must be 1 or 0",99)'
  ].join('\n');

  const factorBody = document.getElementById('factor-rows');
  const formulaBody = document.getElementById('formula-rows');
  const referenceBody = document.getElementById('reference-rows');
  const formulaMap = document.getElementById('formula-map');
  formulaMap.textContent = formulaText;

  function makeInput(id, value, label, placeholder = '') {
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.className = 'cell-input';
    input.id = id;
    input.value = value;
    input.placeholder = placeholder;
    input.setAttribute('aria-label', label);
    input.addEventListener('input', render);
    return input;
  }

  function cellTag(address) {
    const tag = document.createElement('span');
    tag.className = 'cell-ref';
    tag.textContent = address;
    return tag;
  }

  function addCellText(parent, address) {
    parent.appendChild(cellTag(address));
  }

  for (const row of factorRows) {
    const tr = document.createElement('tr');
    const rowNumber = document.createElement('th');
    rowNumber.scope = 'row';
    rowNumber.className = 'row-number';
    rowNumber.textContent = String(row);
    tr.appendChild(rowNumber);

    const factorCell = document.createElement('td');
    if (editableFactors.includes(row)) {
      const input = makeInput(`factor-${row}`, defaults.factor[row], `Factor value in C${row}`);
      factorCell.appendChild(input);
    } else {
      const value = document.createElement('span');
      value.id = `factor-${row}-derived`;
      value.className = 'derived-value';
      factorCell.appendChild(value);
    }
    addCellText(factorCell, `C${row}`);
    tr.appendChild(factorCell);

    const flagCell = document.createElement('td');
    if (row === 11 || row === 12) {
      flagCell.textContent = '—';
      flagCell.className = 'derived-value';
    } else {
      const placeholder = binaryRows.includes(row) ? '0 or 1' : '';
      flagCell.appendChild(makeInput(`flag-${row}`, defaults.flag[row], binaryRows.includes(row) ? `Validation flag in F${row}, enter 0 or 1` : `Period input in F${row}`, placeholder));
    }
    addCellText(flagCell, `F${row}`);
    tr.appendChild(flagCell);

    const appliedCell = document.createElement('td');
    const applied = document.createElement('span');
    applied.id = `applied-${row}`;
    applied.className = 'applied-value';
    appliedCell.appendChild(applied);
    addCellText(appliedCell, `H${row}`);
    tr.appendChild(appliedCell);
    factorBody.appendChild(tr);
  }

  for (let row = 26; row <= 32; row += 1) {
    const div = document.createElement('div');
    div.className = 'step-cell';
    const step = document.createElement('span');
    step.textContent = `D${row} · step`;
    const value = document.createElement('strong');
    value.textContent = ['5', '10', '15', '20', '25', '50', '100'][row - 26];
    const result = document.createElement('span');
    result.textContent = 'B / C result';
    const refError = document.createElement('strong');
    refError.textContent = '#REF!';
    div.append(step, value, result, refError);
    referenceBody.appendChild(div);
  }

  const amountInput = document.getElementById('base-amount');
  const shareInput = document.getElementById('share-rate');
  amountInput.addEventListener('input', render);
  shareInput.addEventListener('input', render);

  function readNumber(id) {
    const text = document.getElementById(id).value.trim();
    if (text === '') return 0;
    const n = Number(text);
    return Number.isFinite(n) ? n : error;
  }

  function isError(value) { return value === error; }
  function calcPower(base, exponent) {
    if (isError(base) || isError(exponent)) return error;
    if (typeof base !== 'number' || typeof exponent !== 'number') return error;
    if (base < 0 && !Number.isInteger(exponent)) return error;
    const value = Math.pow(base, exponent);
    return Number.isFinite(value) ? value : error;
  }
  function roundup(value, digits = 0) {
    if (isError(value) || !Number.isFinite(value)) return error;
    const scale = 10 ** digits;
    const rounded = Math.sign(value) * Math.ceil(Math.abs(value) * scale) / scale;
    return Number.isFinite(rounded) ? rounded : error;
  }
  function rounddown(value, digits = 0) {
    if (isError(value) || !Number.isFinite(value)) return error;
    const scale = 10 ** digits;
    const rounded = Math.sign(value) * Math.floor(Math.abs(value) * scale) / scale;
    return Number.isFinite(rounded) ? rounded : error;
  }
  function multiply(a, b) {
    if (isError(a) || isError(b) || typeof a !== 'number' || typeof b !== 'number') return error;
    const value = a * b;
    return Number.isFinite(value) ? value : error;
  }
  function divide(a, b) {
    if (isError(a) || isError(b) || typeof a !== 'number' || typeof b !== 'number' || b === 0) return error;
    const value = a / b;
    return Number.isFinite(value) ? value : error;
  }
  function product(values) {
    if (values.some(isError) || values.some(value => typeof value !== 'number')) return error;
    const value = values.reduce((result, n) => result * n, 1);
    return Number.isFinite(value) ? value : error;
  }
  function comparisonValue(value, invalidText) {
    if (isError(value)) return invalidText;
    return value;
  }
  function branchSafe(value, check) {
    if (!isError(value)) return value;
    return `ERROR: ${check === undefined || check === '' ? '' : displayValue(check)}`;
  }
  function formatGeneral(value) {
    if (isError(value)) return '#VALUE!';
    if (typeof value !== 'number') return String(value);
    if (!Number.isFinite(value)) return '#NUM!';
    return String(Number(value.toPrecision(15)));
  }
  function formatCurrency(value) {
    if (isError(value) || typeof value !== 'number' || !Number.isFinite(value)) return formatGeneral(value);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  }
  function displayValue(value, currency = false) {
    return currency ? formatCurrency(value) : formatGeneral(value);
  }
  function put(id, value, currency = false) {
    document.getElementById(id).textContent = displayValue(value, currency);
  }

  function compute() {
    const values = {};
    for (const row of editableFactors) values[`C${row}`] = readNumber(`factor-${row}`);
    values.C11 = isError(values.C10) ? error : values.C10 * 8;
    values.C12 = isError(values.C10) ? error : values.C10 * 32;
    for (const row of factorRows) {
      const factor = values[`C${row}`];
      if (row === 9) {
        const input = readNumber('flag-9');
        const period = roundup(input, 0);
        const raw = calcPower(factor, isError(period) ? error : period - 1);
        values[`G${row}`] = period;
        values[`H${row}`] = raw;
        values[`I${row}`] = branchSafe(raw, period);
      } else if (row === 10) {
        const input = readNumber('flag-10');
        const period = isError(input) ? error : multiply(roundup(divide(input, 30), 0), 30);
        const raw = isError(input) || isError(period) ? error : (input < 180 ? calcPower(factor, divide(period, 30) - 1) : 1);
        values[`G${row}`] = period;
        values[`H${row}`] = raw;
        values[`I${row}`] = branchSafe(raw, period);
      } else if (row === 11) {
        const period = values.G10;
        const raw = isError(period) ? error : (period > 180 && period <= 720 ? values.C11 : 1);
        values[`G${row}`] = undefined;
        values[`H${row}`] = raw;
        values[`I${row}`] = branchSafe(raw, '');
      } else if (row === 12) {
        const period = values.G10;
        const days = isError(period) ? error : roundup(divide(period, 1440), 0);
        const raw = isError(period) ? error : (period > 720 ? calcPower(values.C12, days) : 1);
        values[`G${row}`] = undefined;
        values[`H${row}`] = raw;
        values[`I${row}`] = branchSafe(raw, '');
      } else {
        const flag = readNumber(`flag-${row}`);
        const validFlag = !isError(flag) && (flag === 0 || flag === 1);
        const check = validFlag ? flag : 'must be 1 or 0';
        const raw = validFlag ? calcPower(factor, flag) : error;
        values[`G${row}`] = check;
        values[`H${row}`] = raw;
        values[`I${row}`] = branchSafe(raw, check);
      }
    }

    const rawProduct = product(factorRows.map(row => values[`H${row}`]));
    const safeRows = factorRows.map(row => values[`I${row}`]);
    const safeProduct = safeRows.every(value => typeof value === 'number' && Number.isFinite(value)) ? product(safeRows) : 'Fix the inputs';
    const amount = readNumber('base-amount');
    const share = readNumber('share-rate');
    values.H15 = rawProduct;
    values.I15 = safeProduct;
    values.H16 = multiply(amount, rawProduct);
    values.I16 = multiply(amount, safeProduct);
    values.H17 = isError(values.H16) ? error : multiply(rounddown(divide(values.H16, 5), 0), 5);
    values.I17 = isError(values.I16) ? error : multiply(rounddown(divide(values.I16, 5), 0), 5);
    values.H18 = multiply(share, values.H17);
    values.I18 = multiply(share, values.I17);
    values.H19 = multiply(isError(share) ? error : 1 - share, values.H17);
    values.I19 = multiply(isError(share) ? error : 1 - share, values.I17);
    values.G25 = divide(readNumber('flag-10'), 30);
    values.I21 = safeRows.every(value => typeof value === 'number' && Number.isFinite(value)) ? 1 : 0;
    return values;
  }

  function appendOutputRow(row, label, raw, safe, checkText = '') {
    const tr = document.createElement('tr');
    const rowHeader = document.createElement('th');
    rowHeader.scope = 'row';
    rowHeader.className = 'row-number';
    rowHeader.textContent = label;
    tr.appendChild(rowHeader);
    const check = document.createElement('td');
    check.textContent = checkText;
    tr.appendChild(check);
    const rawCell = document.createElement('td');
    rawCell.textContent = displayValue(raw, [17, 18, 19].includes(row));
    tr.appendChild(rawCell);
    const safeCell = document.createElement('td');
    safeCell.textContent = displayValue(safe, [17, 18, 19].includes(row));
    tr.appendChild(safeCell);
    formulaBody.appendChild(tr);
  }

  function render() {
    const values = compute();
    for (const row of factorRows) {
      const factor = values[`C${row}`];
      const period = values[`G${row}`];
      const applied = values[`H${row}`];
      const factorInput = document.getElementById(`factor-${row}`);
      const flagInput = document.getElementById(`flag-${row}`);
      if (factorInput) factorInput.classList.toggle('invalid', isError(factor));
      if (!factorInput) document.getElementById(`factor-${row}-derived`).textContent = displayValue(factor);
      if (flagInput && binaryRows.includes(row)) {
        const flag = readNumber(`flag-${row}`);
        const invalid = isError(flag) || (flag !== 0 && flag !== 1);
        flagInput.classList.toggle('invalid', invalid);
        flagInput.setAttribute('aria-invalid', String(invalid));
      }
      document.getElementById(`applied-${row}`).textContent = displayValue(applied);
    }

    formulaBody.replaceChildren();
    for (const row of factorRows) {
      const check = values[`G${row}`];
      const checkText = check === undefined ? '—' : displayValue(check);
      appendOutputRow(row, String(row), values[`H${row}`], values[`I${row}`], checkText);
    }
    const lineItems = [
      [15, '15 · product', 'Product of rows 3–13'],
      [16, '16 · amount', 'Starting amount × product'],
      [17, '17 · rounded', 'Round down to a multiple of 5'],
      [18, '18 · share', 'Share rate × rounded total'],
      [19, '19 · balance', '(1 − share rate) × rounded total']
    ];
    for (const [row, label, formula] of lineItems) appendOutputRow(row, label, values[`H${row}`], values[`I${row}`], formula);

    put('rounded-total', values.H17, true);
    put('product-multiplier', values.H15);
    put('before-rounding', values.H16, true);
    put('share-value', values.H18, true);
    put('remaining-value', values.H19, true);
    put('raw-product', values.H15);
    put('safe-product', values.I15);
    put('period-ratio', values.G25);
    put('branch-status', values.I21 === 1 ? '1 · numeric' : '0 · fix inputs');
    document.getElementById('share-rate-hint').textContent = isError(readNumber('share-rate')) ? 'Enter a number' : `${(readNumber('share-rate') * 100).toLocaleString('en-US')}%`;
    const invalid = values.I21 !== 1;
    const status = document.getElementById('validation-status');
    status.textContent = invalid ? 'Check inputs' : 'Valid inputs';
    status.classList.toggle('invalid', invalid);
    const sourceValidation = document.getElementById('source-validation');
    sourceValidation.textContent = 'Source validation formula result (F32): must be 1 or 0';
  }

  async function decryptOne(armored, privateText, passphrase) {
    if (!window.openpgp) throw new Error('OpenPGP.js did not load. Check the browser connection and integrity hash.');
    const normalized = armored.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const message = await window.openpgp.readMessage({ armoredMessage: normalized });
    const failures = [];
    if (privateText.trim()) {
      try {
        let privateKey = await window.openpgp.readPrivateKey({ armoredKey: privateText.trim() });
        if (!privateKey.isDecrypted()) {
          if (!passphrase) throw new Error('This private key needs a passphrase.');
          privateKey = await window.openpgp.decryptKey({ privateKey, passphrase });
        }
        const result = await window.openpgp.decrypt({ message, decryptionKeys: privateKey, format: 'utf8' });
        return result.data;
      } catch (cause) {
        failures.push(cause);
      }
    }
    if (passphrase) {
      try {
        const result = await window.openpgp.decrypt({ message, passwords: [passphrase], format: 'utf8' });
        return result.data;
      } catch (cause) {
        failures.push(cause);
      }
    }
    const detail = failures.length ? 'The provided key or passphrase could not decrypt this message.' : 'Enter a private key or passphrase to decrypt these messages.';
    throw new Error(detail);
  }

  function renderDecryptedLabels(results) {
    const container = document.getElementById('label-results');
    container.replaceChildren();
    for (const item of results) {
      const row = document.createElement('div');
      row.className = 'label-result';
      const address = document.createElement('code');
      address.textContent = item.address;
      const value = document.createElement('output');
      value.textContent = item.value;
      row.append(address, value);
      container.appendChild(row);
    }
  }

  document.getElementById('decrypt-button').addEventListener('click', async event => {
    const button = event.currentTarget;
    const status = document.getElementById('decrypt-status');
    const privateText = document.getElementById('private-key').value;
    const passphrase = document.getElementById('pgp-passphrase').value;
    const cells = window.workbookEncryptedLabels || {};
    button.disabled = true;
    status.textContent = 'Decrypting locally…';
    const results = [];
    try {
      for (const [address, armored] of Object.entries(cells)) {
        try {
          results.push({ address, value: await decryptOne(armored, privateText, passphrase) });
        } catch (_error) {
          // Keep each cell isolated so one damaged message does not suppress the rest.
        }
      }
      renderDecryptedLabels(results);
      status.textContent = results.length
        ? `${results.length} of ${Object.keys(cells).length} messages decrypted in this browser.`
        : 'No messages decrypted. Check the key or passphrase.';
    } catch (cause) {
      status.textContent = cause instanceof Error ? cause.message : 'Decryption failed.';
    } finally {
      button.disabled = false;
    }
  });

  render();
})();
