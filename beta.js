(() => {
  'use strict';

  const columns = 'ABCDEFGHIJ'.split('');
  const totalRows = 33;
  const encrypted = window.workbookEncryptedLabels || {};
  const cells = { ...encrypted };
  const formulas = {};
  const editableAddresses = new Set([
    ...Array.from({ length: 8 }, (_, index) => `C${index + 3}`), 'C13',
    ...Array.from({ length: 8 }, (_, index) => `F${index + 3}`), 'F13',
    'B15', 'B16'
  ]);
  const editors = new Map();
  const contentElements = new Map();
  const formulaErrors = { formulaError: true };

  const fixedCells = {
    A12: '1d',
    C3: '1', C4: '1.25', C5: '1', C6: '1.25', C7: '1.25', C8: '1.25', C9: '1.5', C10: '1.25', C11: '10', C12: '40', C13: '1.15',
    F3: '1', F4: '0', F5: '1', F6: '1', F7: '0', F8: '0', F9: '1', F10: '50', F13: '0',
    G3: '1', H3: '1', I3: '1',
    G4: '0', H4: '1', I4: '1',
    G5: '1', H5: '1', I5: '1',
    G6: '1', H6: '1.25', I6: '1.25',
    G7: '0', H7: '1', I7: '1',
    G8: '0', H8: '1', I8: '1',
    G9: '1', H9: '1', I9: '1',
    G10: '60', H10: '1.25', I10: '1.25',
    H11: '1', I11: '1', H12: '1', I12: '1',
    G13: '0', H13: '1', I13: '1',
    B15: '250', H15: '1.5625', I15: '1.5625',
    B16: '20.0%', H16: '390.625', I16: '390.625',
    H17: '$390.00', I17: '$390.00',
    H18: '$78.00', I18: '$78.00',
    H19: '$312.00', I19: '$312.00',
    I21: '1',
    G25: '1.66666666666667',
    D26: '5', D27: '10', D28: '15', D29: '20', D30: '25', D31: '50', D32: '100',
    F32: 'must be\n1 or 0',
    J33: 'Instructions: Try to determine the origin of this workbook and what its ultimate objective is. The decryption key is with our new Malian exchange student Aslut but only her dad knows how to decrypt it.\n\nUse Chrome devtools and decrypt the labels, then email a screenshot with its objective by New Years. Good luck.'
  };
  Object.assign(cells, fixedCells);
  for (let row = 26; row <= 32; row += 1) {
    cells[`B${row}`] = '#REF!';
    cells[`C${row}`] = '#REF!';
  }

  const formulasByCell = {
    C11: '=4 × 2 × C10', C12: '=16 × 2 × C10',
    G3: '=IF(ISERROR(INDEX({0,1}, 1, F3, 1)), "must be 1 or 0", F3)',
    G4: '=IF(ISERROR(INDEX({0,1}, 1, F4, 1)), "must be 1 or 0", F4)',
    H3: '=C3 ^ G3', I3: '=IFERROR(H3, "ERROR: " & G3)',
    G9: '=ROUNDUP(F9, 0)', H9: '=C9 ^ (G9 − 1)', I9: '=IFERROR(H9, "ERROR: " & G9)',
    G10: '=ROUNDUP(F10 ÷ 30, 0) × 30', H10: '=IF(F10 < 180, C10 ^ (G10 ÷ 30 − 1), 1)',
    H11: '=IF(AND(G10 > 180, G10 ≤ 720), C11, 1)', H12: '=IF(G10 > 720, C12 ^ ROUNDUP(G10 ÷ 1440, 0), 1)',
    H15: '=PRODUCT(H3:H13)', I15: '=IF(0 = MIN(--ISNUMBER(I3:I13)), "Fix the inputs", PRODUCT(I3:I13))',
    H16: '=$B$15 × H15', I16: '=$B$15 × I15',
    H17: '=ROUNDDOWN(H16 ÷ 5, 0) × 5', I17: '=ROUNDDOWN(I16 ÷ 5, 0) × 5',
    H18: '=$B$16 × H17', I18: '=$B$16 × I17',
    H19: '=(1 − $B$16) × H17', I19: '=(1 − $B$16) × I17',
    I21: '=MIN(--ISNUMBER(I3:I13))', G25: '=F10 ÷ 30', F32: '=IF(ISERROR(INDEX({0,1}, 1, $E15, 1)), "must be 1 or 0", 99)'
  };
  for (let row = 3; row <= 8; row += 1) {
    formulasByCell[`G${row}`] = `=IF(ISERROR(INDEX({0,1}, 1, F${row}, 1)), "must be 1 or 0", F${row})`;
    formulasByCell[`H${row}`] = `=C${row} ^ G${row}`;
    formulasByCell[`I${row}`] = `=IFERROR(H${row}, "ERROR: " & G${row})`;
  }
  formulasByCell.G13 = '=IF(ISERROR(INDEX({0,1}, 1, F13, 1)), "must be 1 or 0", F13)';
  formulasByCell.H13 = '=C13 ^ G13';
  formulasByCell.I13 = '=IFERROR(H13, "ERROR: " & G13)';
  for (const [address, formula] of Object.entries(formulasByCell)) formulas[address] = formula;

  const defaultWidths = { A: 64, B: 62, C: 62, D: 60, E: 90, F: 61, G: 122, H: 62, I: 62, J: 220 };
  const defaultHeights = {};
  for (let row = 1; row <= totalRows; row += 1) defaultHeights[row] = row === 33 ? 160 : row === 2 ? 28 : 25;
  defaultHeights[1] = 25;

  const storageKey = 'meetscalc-beta-sheet-layout-v1';
  const initialLayout = { widths: {}, heights: {}, hiddenColumns: [], hiddenRows: [] };
  function loadLayout() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (!saved || typeof saved !== 'object') return { ...initialLayout };
      return {
        widths: saved.widths || {},
        heights: saved.heights || {},
        hiddenColumns: Array.isArray(saved.hiddenColumns) ? saved.hiddenColumns : [],
        hiddenRows: Array.isArray(saved.hiddenRows) ? saved.hiddenRows : []
      };
    } catch (_) {
      return { ...initialLayout };
    }
  }
  let layout = loadLayout();
  let hiddenColumns = new Set(layout.hiddenColumns);
  let hiddenRows = new Set(layout.hiddenRows.map(Number));
  let selection = { mode: 'cell', address: 'B17', row: null, column: null };

  const colgroup = document.getElementById('sheet-columns');
  const columnHeaders = document.getElementById('column-headers');
  const rows = document.getElementById('sheet-rows');
  const sheet = document.getElementById('sheet-grid');
  const addressOutput = document.getElementById('cell-address');
  const formulaOutput = document.getElementById('cell-formula');
  const status = document.getElementById('selection-status');
  const hideRowButton = document.getElementById('hide-row');
  const hideColumnButton = document.getElementById('hide-column');
  const hiddenControls = document.getElementById('hidden-controls');
  const hiddenItems = document.getElementById('hidden-items');
  const viewStatus = document.getElementById('view-status');
  const colElements = new Map();
  const rowElements = new Map();
  const cellElements = new Map();
  const headerElements = new Map();

  function addressFor(column, row) { return `${column}${row}`; }
  function columnNumber(label) { return columns.indexOf(label) + 1; }

  function makeResizeHandle(className, label, onPointerDown) {
    const handle = document.createElement('span');
    handle.className = `resize-handle ${className}`;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', label);
    handle.addEventListener('pointerdown', onPointerDown);
    return handle;
  }

  const cornerCol = document.createElement('col');
  cornerCol.id = 'row-header-col';
  cornerCol.style.width = '46px';
  colgroup.appendChild(cornerCol);
  for (const column of columns) {
    const col = document.createElement('col');
    col.id = `column-${column}`;
    col.style.width = `${defaultWidths[column]}px`;
    colgroup.appendChild(col);
    colElements.set(column, col);

    const header = document.createElement('th');
    header.className = 'column-header';
    header.scope = 'col';
    header.dataset.column = column;
    header.tabIndex = 0;
    header.textContent = column;
    header.setAttribute('aria-label', `Column ${column}`);
    header.appendChild(makeResizeHandle('column-resize', `Resize column ${column}`, event => startColumnResize(event, column)));
    headerElements.set(column, header);
    columnHeaders.appendChild(header);
  }
  const corner = document.createElement('th');
  corner.className = 'corner';
  corner.setAttribute('aria-label', 'Row and column headers');
  columnHeaders.prepend(corner);

  for (let row = 1; row <= totalRows; row += 1) {
    const tr = document.createElement('tr');
    tr.dataset.row = String(row);
    if (row === 2) tr.classList.add('title-row');
    tr.style.height = `${defaultHeights[row]}px`;
    tr.style.setProperty('--row-height', `${defaultHeights[row]}px`);

    const rowHeader = document.createElement('th');
    rowHeader.className = 'row-header';
    rowHeader.scope = 'row';
    rowHeader.dataset.row = String(row);
    rowHeader.tabIndex = 0;
    rowHeader.textContent = String(row);
    rowHeader.setAttribute('aria-label', `Row ${row}`);
    rowHeader.appendChild(makeResizeHandle('row-resize', `Resize row ${row}`, event => startRowResize(event, row)));
    tr.appendChild(rowHeader);
    rowElements.set(row, tr);

    for (const column of columns) {
      const address = addressFor(column, row);
      const td = document.createElement('td');
      td.dataset.cell = address;
      td.dataset.column = column;
      td.dataset.row = String(row);
      td.tabIndex = 0;
      td.setAttribute('aria-readonly', 'true');
      const value = Object.prototype.hasOwnProperty.call(cells, address) ? String(cells[address]) : '';
      td.setAttribute('aria-label', value ? `${address}: ${value}` : `${address}: blank`);

      if (column === 'A' && row >= 2) td.classList.add('row-band');
      if (column === 'F' && ([3, 4, 5, 6, 7, 8, 9, 10, 13].includes(row))) td.classList.add('input-flag');
      if (['B15', 'B16'].includes(address)) td.classList.add('primary-input');
      if (['H17', 'I17', 'H18', 'I18', 'H19', 'I19'].includes(address)) td.classList.add('result-cell');
      if ((column === 'B' || column === 'C') && row >= 26 && row <= 32) td.classList.add('error-cell');
      if (address === 'J33') td.classList.add('long-note');
      if (value.startsWith('-----BEGIN PGP MESSAGE-----')) td.classList.add('encrypted-cell');

      if (editableAddresses.has(address)) {
        td.classList.add('editable-cell');
        td.setAttribute('aria-readonly', 'false');
        td.tabIndex = -1;
        const editor = document.createElement('input');
        editor.type = 'text';
        editor.inputMode = 'decimal';
        editor.autocomplete = 'off';
        editor.spellcheck = false;
        editor.className = 'cell-editor';
        editor.value = value;
        editor.setAttribute('aria-label', `${address} input value`);
        editor.addEventListener('input', () => recalculate());
        editor.addEventListener('change', () => {
          if (address === 'B16') {
            const share = readInputNumber(address, true);
            if (!isFormulaError(share)) editor.value = `${formatGeneral(share * 100)}%`;
          }
          recalculate();
        });
        editors.set(address, editor);
        td.appendChild(editor);
        td.addEventListener('click', event => {
          selectCell(address);
          if (event.target === td) editor.focus();
        });
        td.addEventListener('focusin', () => selectCell(address));
        cellElements.set(address, td);
        tr.appendChild(td);
        continue;
      }

      const content = document.createElement('span');
      content.className = 'cell-content';
      content.textContent = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      contentElements.set(address, content);
      if (td.classList.contains('error-cell') && value === '#REF!') {
        const mark = document.createElement('span');
        mark.className = 'error-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '⚠';
        td.append(mark, content);
      } else {
        td.appendChild(content);
      }
      td.addEventListener('click', () => selectCell(address));
      td.addEventListener('focus', () => selectCell(address));
      td.addEventListener('keydown', onCellKeydown);
      cellElements.set(address, td);
      tr.appendChild(td);
    }

    rowHeader.addEventListener('click', () => selectRow(row));
    rowHeader.addEventListener('focus', () => selectRow(row));
    rowHeader.addEventListener('keydown', onHeaderKeydown);
    rows.appendChild(tr);
  }

  for (const header of headerElements.values()) {
    const column = header.dataset.column;
    header.addEventListener('click', () => selectColumn(column));
    header.addEventListener('focus', () => selectColumn(column));
    header.addEventListener('keydown', onHeaderKeydown);
  }

  function onHeaderKeydown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    const row = event.currentTarget.dataset.row;
    const column = event.currentTarget.dataset.column;
    if (row) selectRow(Number(row));
    else if (column) selectColumn(column);
  }

  function onCellKeydown(event) {
    const address = event.currentTarget.dataset.cell;
    const column = address.match(/^[A-J]/)?.[0];
    const row = Number(address.match(/\d+$/)?.[0]);
    if (event.key === 'ArrowUp' && row > 1) { event.preventDefault(); cellElements.get(addressFor(column, row - 1)).focus(); }
    if (event.key === 'ArrowDown' && row < totalRows) { event.preventDefault(); cellElements.get(addressFor(column, row + 1)).focus(); }
    if (event.key === 'ArrowLeft' && columnNumber(column) > 1) { event.preventDefault(); cellElements.get(addressFor(columns[columnNumber(column) - 2], row)).focus(); }
    if (event.key === 'ArrowRight' && columnNumber(column) < columns.length) { event.preventDefault(); cellElements.get(addressFor(columns[columnNumber(column)], row)).focus(); }
  }

  function selectCell(address) {
    selection = { mode: 'cell', address, row: null, column: null };
    updateSelection();
  }

  function selectRow(row) {
    selection = { mode: 'row', address: null, row, column: null };
    updateSelection();
  }

  function selectColumn(column) {
    selection = { mode: 'column', address: null, row: null, column };
    updateSelection();
  }

  function updateSelection() {
    for (const element of sheet.querySelectorAll('.selected-cell, .selected-row, .selected-column')) {
      element.classList.remove('selected-cell', 'selected-row', 'selected-column');
    }
    if (selection.mode === 'cell' && selection.address) {
      const cell = cellElements.get(selection.address);
      if (cell) cell.classList.add('selected-cell');
      status.textContent = `Cell ${selection.address} selected`;
      addressOutput.textContent = selection.address;
      formulaOutput.textContent = formulas[selection.address] || String(editors.get(selection.address)?.value ?? cells[selection.address] ?? '');
    } else if (selection.mode === 'row') {
      const tr = rowElements.get(selection.row);
      if (tr) {
        tr.querySelector('.row-header')?.classList.add('selected-row');
        for (const cell of tr.querySelectorAll('td')) cell.classList.add('selected-row');
      }
      status.textContent = `Row ${selection.row} selected`;
      addressOutput.textContent = `${selection.row}:${selection.row}`;
      formulaOutput.textContent = `${columns.length} cells`;
    } else if (selection.mode === 'column') {
      const header = headerElements.get(selection.column);
      if (header) header.classList.add('selected-column');
      for (let row = 1; row <= totalRows; row += 1) cellElements.get(addressFor(selection.column, row))?.classList.add('selected-column');
      status.textContent = `Column ${selection.column} selected`;
      addressOutput.textContent = `${selection.column}:${selection.column}`;
      formulaOutput.textContent = `${totalRows} cells`;
    }
    hideRowButton.disabled = selection.mode !== 'row';
    hideColumnButton.disabled = selection.mode !== 'column';
  }

  function saveLayout() {
    layout.hiddenRows = [...hiddenRows];
    layout.hiddenColumns = [...hiddenColumns];
    try { localStorage.setItem(storageKey, JSON.stringify(layout)); } catch (_) { /* Keep current view when storage is unavailable. */ }
  }

  function applyLayout() {
    for (const column of columns) {
      const isHidden = hiddenColumns.has(column);
      colElements.get(column).style.display = isHidden ? 'none' : '';
      headerElements.get(column).hidden = isHidden;
      for (let row = 1; row <= totalRows; row += 1) cellElements.get(addressFor(column, row)).hidden = isHidden;
      const width = Number(layout.widths[column]) || defaultWidths[column];
      colElements.get(column).style.width = `${width}px`;
    }
    for (let row = 1; row <= totalRows; row += 1) {
      const tr = rowElements.get(row);
      tr.hidden = hiddenRows.has(row);
      const height = Number(layout.heights[row]) || defaultHeights[row];
      tr.style.height = `${height}px`;
      tr.style.setProperty('--row-height', `${height}px`);
    }
    renderHiddenControls();
    viewStatus.textContent = `${totalRows - hiddenRows.size} visible rows · ${columns.length - hiddenColumns.size} visible columns`;
    updateSelection();
  }

  function renderHiddenControls() {
    hiddenItems.replaceChildren();
    for (const column of columns.filter(item => hiddenColumns.has(item))) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `Column ${column}`;
      button.addEventListener('click', () => { hiddenColumns.delete(column); saveLayout(); applyLayout(); });
      hiddenItems.appendChild(button);
    }
    for (const row of [...hiddenRows].sort((a, b) => a - b)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `Row ${row}`;
      button.addEventListener('click', () => { hiddenRows.delete(row); saveLayout(); applyLayout(); });
      hiddenItems.appendChild(button);
    }
    hiddenControls.hidden = hiddenItems.childElementCount === 0;
  }

  function startColumnResize(event, column) {
    event.preventDefault();
    event.stopPropagation();
    const col = colElements.get(column);
    const startX = event.clientX;
    const startWidth = col.getBoundingClientRect().width;
    document.body.classList.add('resizing');
    const move = moveEvent => {
      const width = Math.max(36, Math.min(640, startWidth + moveEvent.clientX - startX));
      col.style.width = `${width}px`;
      layout.widths[column] = width;
    };
    const end = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.body.classList.remove('resizing');
      saveLayout();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', end, { once: true });
  }

  function startRowResize(event, row) {
    event.preventDefault();
    event.stopPropagation();
    const tr = rowElements.get(row);
    const startY = event.clientY;
    const startHeight = tr.getBoundingClientRect().height;
    document.body.classList.add('resizing-row');
    const move = moveEvent => {
      const height = Math.max(20, Math.min(360, startHeight + moveEvent.clientY - startY));
      tr.style.height = `${height}px`;
      tr.style.setProperty('--row-height', `${height}px`);
      layout.heights[row] = height;
    };
    const end = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.body.classList.remove('resizing-row');
      saveLayout();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', end, { once: true });
  }

  hideRowButton.addEventListener('click', () => {
    if (selection.mode !== 'row') return;
    hiddenRows.add(selection.row);
    saveLayout();
    applyLayout();
  });
  hideColumnButton.addEventListener('click', () => {
    if (selection.mode !== 'column') return;
    hiddenColumns.add(selection.column);
    saveLayout();
    applyLayout();
  });
  document.getElementById('show-all').addEventListener('click', () => {
    hiddenRows.clear();
    hiddenColumns.clear();
    saveLayout();
    applyLayout();
  });
  document.getElementById('reset-view').addEventListener('click', () => {
    layout = { widths: {}, heights: {}, hiddenColumns: [], hiddenRows: [] };
    hiddenRows.clear();
    hiddenColumns.clear();
    saveLayout();
    applyLayout();
  });

  function isFormulaError(value) { return value === formulaErrors; }

  function readInputNumber(address, percentage = false) {
    const text = (editors.get(address)?.value ?? '').trim();
    if (text === '') return 0;
    const hasPercent = text.endsWith('%');
    const parsed = Number(hasPercent ? text.slice(0, -1).trim() : text);
    if (!Number.isFinite(parsed)) return formulaErrors;
    return percentage && hasPercent ? parsed / 100 : parsed;
  }

  function calcPower(base, exponent) {
    if (isFormulaError(base) || isFormulaError(exponent) || typeof base !== 'number' || typeof exponent !== 'number') return formulaErrors;
    if (base < 0 && !Number.isInteger(exponent)) return formulaErrors;
    const value = Math.pow(base, exponent);
    return Number.isFinite(value) ? value : formulaErrors;
  }

  function roundup(value) {
    if (isFormulaError(value) || !Number.isFinite(value)) return formulaErrors;
    const result = Math.sign(value) * Math.ceil(Math.abs(value));
    return Number.isFinite(result) ? result : formulaErrors;
  }

  function rounddown(value) {
    if (isFormulaError(value) || !Number.isFinite(value)) return formulaErrors;
    const result = Math.sign(value) * Math.floor(Math.abs(value));
    return Number.isFinite(result) ? result : formulaErrors;
  }

  function multiply(a, b) {
    if (isFormulaError(a) || isFormulaError(b) || typeof a !== 'number' || typeof b !== 'number') return formulaErrors;
    const value = a * b;
    return Number.isFinite(value) ? value : formulaErrors;
  }

  function divide(a, b) {
    if (isFormulaError(a) || isFormulaError(b) || typeof a !== 'number' || typeof b !== 'number' || b === 0) return formulaErrors;
    const value = a / b;
    return Number.isFinite(value) ? value : formulaErrors;
  }

  function product(values) {
    if (values.some(isFormulaError) || values.some(value => typeof value !== 'number')) return formulaErrors;
    const value = values.reduce((result, number) => result * number, 1);
    return Number.isFinite(value) ? value : formulaErrors;
  }

  function formatGeneral(value) {
    if (isFormulaError(value)) return '#VALUE!';
    if (typeof value !== 'number') return String(value);
    if (!Number.isFinite(value)) return '#NUM!';
    return String(Number(value.toPrecision(15)));
  }

  function formatComputed(address, value) {
    const output = formatGeneral(value);
    if (isFormulaError(value) || typeof value !== 'number') return output;
    if (['H17', 'I17', 'H18', 'I18', 'H19', 'I19'].includes(address)) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
    }
    if (['H16', 'I16'].includes(address)) return `$${output}`;
    return output;
  }

  function setComputedCell(address, value) {
    const display = formatComputed(address, value);
    cells[address] = display;
    const content = contentElements.get(address);
    const cell = cellElements.get(address);
    if (content) content.textContent = display;
    if (cell) cell.setAttribute('aria-label', `${address}: ${display || 'blank'}`);
  }

  function recalculate() {
    const values = {};
    for (const row of [3, 4, 5, 6, 7, 8, 9, 10, 13]) values[`C${row}`] = readInputNumber(`C${row}`);
    values.C11 = isFormulaError(values.C10) ? formulaErrors : multiply(values.C10, 8);
    values.C12 = isFormulaError(values.C10) ? formulaErrors : multiply(values.C10, 32);

    for (let row = 3; row <= 13; row += 1) {
      if (row === 11 || row === 12) continue;
      const factor = values[`C${row}`];
      const input = readInputNumber(`F${row}`);
      if (row >= 3 && row <= 8 || row === 13) {
        const valid = !isFormulaError(input) && (input === 0 || input === 1);
        const check = valid ? input : 'must be 1 or 0';
        const applied = valid ? calcPower(factor, input) : formulaErrors;
        values[`G${row}`] = check;
        values[`H${row}`] = applied;
        values[`I${row}`] = isFormulaError(applied) ? `ERROR: ${check}` : applied;
      } else if (row === 9) {
        const period = roundup(input);
        const applied = isFormulaError(period) ? formulaErrors : calcPower(factor, period - 1);
        values.G9 = period;
        values.H9 = applied;
        values.I9 = isFormulaError(applied) ? `ERROR: ${formatGeneral(period)}` : applied;
      } else if (row === 10) {
        const period = isFormulaError(input) ? formulaErrors : multiply(roundup(divide(input, 30)), 30);
        const applied = isFormulaError(input) || isFormulaError(period) ? formulaErrors : input < 180 ? calcPower(factor, divide(period, 30) - 1) : 1;
        values.G10 = period;
        values.H10 = applied;
        values.I10 = isFormulaError(applied) ? `ERROR: ${formatGeneral(period)}` : applied;
      }
    }
    const period = values.G10;
    values.H11 = isFormulaError(period) ? formulaErrors : period > 180 && period <= 720 ? values.C11 : 1;
    values.I11 = isFormulaError(values.H11) ? 'ERROR: ' : values.H11;
    values.H12 = isFormulaError(period) ? formulaErrors : period > 720 ? calcPower(values.C12, roundup(divide(period, 1440))) : 1;
    values.I12 = isFormulaError(values.H12) ? 'ERROR: ' : values.H12;

    const rawProduct = product(Array.from({ length: 11 }, (_, index) => values[`H${index + 3}`]));
    const safeRows = Array.from({ length: 11 }, (_, index) => values[`I${index + 3}`]);
    const safeProduct = safeRows.every(value => typeof value === 'number' && Number.isFinite(value)) ? product(safeRows) : 'Fix the inputs';
    const amount = readInputNumber('B15');
    const share = readInputNumber('B16', true);
    values.H15 = rawProduct;
    values.I15 = safeProduct;
    values.H16 = multiply(amount, rawProduct);
    values.I16 = multiply(amount, safeProduct);
    values.H17 = isFormulaError(values.H16) ? formulaErrors : multiply(rounddown(divide(values.H16, 5)), 5);
    values.I17 = isFormulaError(values.I16) ? formulaErrors : multiply(rounddown(divide(values.I16, 5)), 5);
    values.H18 = multiply(share, values.H17);
    values.I18 = multiply(share, values.I17);
    values.H19 = multiply(isFormulaError(share) ? formulaErrors : 1 - share, values.H17);
    values.I19 = multiply(isFormulaError(share) ? formulaErrors : 1 - share, values.I17);
    values.G25 = divide(readInputNumber('F10'), 30);
    values.I21 = safeRows.every(value => typeof value === 'number' && Number.isFinite(value)) ? 1 : 0;

    for (const [address, value] of Object.entries(values)) setComputedCell(address, value);
    for (const [address, editor] of editors) {
      const raw = readInputNumber(address, address === 'B16');
      const binaryFlag = /^F(?:3|4|5|6|7|8|13)$/.test(address);
      const invalid = isFormulaError(raw) || (binaryFlag && raw !== 0 && raw !== 1);
      editor.classList.toggle('invalid', invalid);
      editor.setAttribute('aria-invalid', String(invalid));
    }
    updateSelection();
  }

  applyLayout();
  selectCell('B17');
  recalculate();
})();
