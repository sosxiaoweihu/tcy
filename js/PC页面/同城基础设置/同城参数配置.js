function openCityParametersPage(shouldAddTab = true) {
  if (shouldAddTab) addOrActivateTab('同城参数配置');
  leaveTongchengAppPage();
  leaveCustomTaskPage();
  document.body.classList.remove('unified-category-mode');
  unifiedCategorySidebar.hidden = true;
  const page = document.getElementById('cityParametersPage');
  for (const section of page.parentElement.children) {
    if (section.tagName === 'SECTION') section.hidden = section !== page;
  }
  pageTabs.hidden = false;
  tongchengMenu.hidden = true;
  interfaceMenu.hidden = true;
  legacyMenu.hidden = true;
  document.querySelectorAll('#tongchengMenu [data-page]').forEach(button => {
    button.classList.toggle('active', button.dataset.page === '同城参数配置');
  });
  document.querySelectorAll('.side-nav [data-nav]').forEach(button => {
    button.classList.toggle('active', button.dataset.nav === '同城');
  });
}

(() => {
  const page = document.getElementById('cityParametersPage');
  const form = page.querySelector('.city-parameters-filters');
  const table = page.querySelector('.city-parameters-table');
  const scroll = table.parentElement;
  const rows = table.tBodies[0];
  // 商家编辑入口仅为参考表明确标为「是」的参数开放。
  const parameters = [
    {
      code: 'channelFrontCate', name: '是否分渠道前台类目', value: '0', choices: ['0', '1'],
      remark: '控制三方商品是否分渠道前台类目。'
    },
    {
      code: 'tiktokGoodsServiceTel', name: '抖店商品客服电话', value: '400-000-0000',
      merchantEditable: true,
      remark: '配置抖店商品客服电话。'
    },
    {
      code: 'customSkuName', name: '三方自定义商品名称', value: 'skuName,unitName',
      merchantEditable: true,
      remark: 'skuName 商品名称，specName 规格，unitName 单位，placeName 产地，weight 重量。拼接字段用逗号分隔，skuName 必须排在第一位。'
    },
    {
      code: 'autoMatchMainPic', name: '自动匹配商品主图', value: '是',
      remark: '配置是否启用主图自动匹配功能，启用后中台图片为空时会调用图片库查询。'
    },
    {
      code: 'pullChannelInfoTenant', name: '拉取渠道信息租户号', value: 'MT:36-10001',
      remark: '配置拉取平台类目、品牌等渠道信息使用的租户号，格式为「渠道编码:业态编码-租户号」。'
    },
    {
      code: 'ddExempt', name: '是否抖音豁免', value: '否',
      remark: '配置是否抖音豁免。'
    },
    {
      code: 'tiktokTmpId', name: '抖店页面装修模板ID', value: '36:10001;125:10002',
      merchantEditable: true,
      remark: '格式为「业态:模板ID;业态:模板ID」。'
    },
    {
      code: 'chainAuth', name: '是否多级连锁授权', value: '否',
      remark: '配置租户的饿百授权类型是否为多级连锁。'
    },
    {
      code: 'syncTiktokProm', name: '是否同步抖店促销', value: '否',
      merchantEditable: true,
      remark: '配置租户是否同步抖店促销，默认不同步。'
    },
    {
      code: 'couponShareType', name: '券规则入账方式', value: '按实付金额入账',
      remark: '配置券规则的入账方式。'
    },
    {
      code: 'couponDeduction', name: '券规则是否可以完全抵扣', value: '否',
      remark: '配置券是否可以完全抵扣应付金额。'
    },
    {
      code: 'TPKKG', name: '同城图片库引用开关', value: '0', choices: ['0', '1'],
      remark: '默认 0（关闭），1 为开启。开启后支持引用图片库资源。'
    },
    {
      code: 'mtActCheckType', name: '美团强制修改开关', value: '0', choices: ['0', '1'],
      merchantEditable: true,
      remark: '0 为关闭，不传 act_check_type。1 为开启，传 act_check_type=2。'
    }
  ];
  const previous = page.querySelector('#cityParametersPrevious');
  const next = page.querySelector('#cityParametersNext');
  const numbers = page.querySelector('#cityParametersPages');
  const size = page.querySelector('#cityParametersSize');
  const jump = page.querySelector('#cityParametersJump');
  let matching = [];
  let currentPage = 1;

  const dialog = page.querySelector('#cityParameterEditDialog');
  const editor = page.querySelector('#cityParameterEditForm');
  const control = page.querySelector('#cityParameterEditControl');
  const logDialog = page.querySelector('#cityParameterLogDialog');
  const logRows = logDialog.querySelector('tbody');
  const operator = 'system';
  const initialUpdatedAt = '2026-10-19 10:00:05';
  const history = new Map([
    ['channelFrontCate', [{by: operator, at: initialUpdatedAt, before: '1', after: '0'}]],
    ['customSkuName', [
      {by: operator, at: initialUpdatedAt, before: 'skuName,specName', after: 'skuName,unitName'},
      {by: operator, at: '2026-10-18 16:35:22', before: 'skuName', after: 'skuName,specName'}
    ]],
    ['mtActCheckType', [{by: operator, at: initialUpdatedAt, before: '1', after: '0'}]]
  ]);
  const headers = [...table.tHead.rows[0].cells];
  const formatTime = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  let editing;

  function setValueText(cell, value) {
    cell.title = cell.textContent = value || '—';
  }

  function renderEmpty() {
    const cell = rows.insertRow().insertCell();
    cell.colSpan = headers.length;
    cell.className = 'city-parameters-empty';
    const label = document.createElement('span');
    label.textContent = '暂无数据';
    cell.append(label);
  }

  function openEditor(parameter, row) {
    page.querySelector('#cityParameterDialogName').textContent = parameter.name;
    page.querySelector('#cityParameterDialogDescription').textContent = parameter.remark || '—';
    const input = document.createElement(parameter.choices ? 'select' : 'input');
    input.id = 'cityParameterEditValue';
    input.name = 'value';
    if (parameter.choices) {
      for (const choice of parameter.choices) input.add(new Option(choice, choice));
    } else {
      input.type = 'text';
      input.placeholder = '请输入参数值';
    }
    input.value = parameter.value ?? '';
    control.replaceChildren(input);
    editing = {parameter, row};
    dialog.showModal();
    input.focus();
  }

  function openHistory(parameter) {
    logDialog.querySelector('#cityParameterLogName').textContent = parameter.name;
    const records = history.get(parameter.code) ?? [];
    logRows.replaceChildren();
    if (!records.length) {
      const cell = logRows.insertRow().insertCell();
      cell.colSpan = 3;
      cell.className = 'city-parameters-empty';
      cell.textContent = '暂无操作日志';
    }
    for (const record of records) {
      const row = logRows.insertRow();
      setValueText(row.insertCell(), record.by);
      setValueText(row.insertCell(), record.at);
      const details = document.createElement('dl');
      details.className = 'city-parameter-change';
      for (const [label, value] of [['修改前值', record.before], ['修改后值', record.after]]) {
        const term = document.createElement('dt');
        const definition = document.createElement('dd');
        term.textContent = label;
        definition.textContent = value || '—';
        details.append(term, definition);
      }
      row.insertCell().append(details);
    }
    logDialog.showModal();
    logRows.closest('.onw-table-scroll').scrollTop = 0;
  }

  editor.addEventListener('submit', event => {
    event.preventDefault();
    const {parameter, row} = editing;
    const value = editor.elements.value.value.trim();
    if (value !== parameter.value) {
      const updatedAt = formatTime.format(new Date()).replaceAll('/', '-');
      const record = {by: operator, at: updatedAt, before: parameter.value, after: value};
      history.set(parameter.code, [record, ...(history.get(parameter.code) ?? [])]);
      Object.assign(parameter, {value, updatedAt});
      setValueText(row.cells[2], value);
      setValueText(row.cells[4], updatedAt);
      showToast('参数已保存');
    }
    dialog.close();
  });
  page.querySelectorAll('[data-parameter-close]').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });

  function goToPage(number) {
    const perPage = Number(size.value);
    const last = Math.max(1, Math.ceil(matching.length / perPage));
    currentPage = Math.min(last, Math.max(1, number));
    const offset = (currentPage - 1) * perPage;
    rows.replaceChildren();
    if (!matching.length) renderEmpty();
    for (const parameter of matching.slice(offset, offset + perPage)) {
      const row = rows.insertRow();
      for (const value of [
        parameter.code, parameter.name, parameter.value, parameter.remark,
        parameter.updatedAt ?? initialUpdatedAt, operator
      ]) {
        setValueText(row.insertCell(), value);
      }
      const actions = row.insertCell();
      actions.className = 'city-parameters-actions';
      if (parameter.merchantEditable) {
        const editAction = document.createElement('button');
        editAction.type = 'button';
        editAction.textContent = '编辑';
        editAction.addEventListener('click', () => openEditor(parameter, row));
        actions.append(editAction);
      }
      const logAction = document.createElement('button');
      logAction.type = 'button';
      logAction.textContent = '操作日志';
      logAction.addEventListener('click', () => openHistory(parameter));
      actions.append(logAction);
    }
    scroll.scrollTop = 0;
    previous.disabled = currentPage === 1;
    next.disabled = currentPage === last;
    jump.max = last;
    jump.value = currentPage;
    if (numbers.children.length !== last) {
      const buttons = Array.from({length: last}, (_, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = index + 1;
        button.addEventListener('click', () => goToPage(index + 1));
        return button;
      });
      numbers.replaceChildren(...buttons);
    }
    numbers.querySelector('[aria-current]')?.removeAttribute('aria-current');
    numbers.children[currentPage - 1].setAttribute('aria-current', 'page');
  }

  function applyFilters() {
    const code = form.elements.code.value.trim().toLowerCase();
    const keyword = form.elements.keyword.value.trim().toLowerCase();
    matching = parameters.filter(parameter =>
      (!code || parameter.code.toLowerCase() === code) && parameter.name.toLowerCase().includes(keyword));
    goToPage(1);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    applyFilters();
  });
  form.addEventListener('reset', () => requestAnimationFrame(applyFilters));
  previous.addEventListener('click', () => goToPage(currentPage - 1));
  next.addEventListener('click', () => goToPage(currentPage + 1));
  size.addEventListener('change', () => goToPage(1));
  const jumpToPage = () => goToPage(Math.trunc(Number(jump.value)) || 1);
  jump.addEventListener('change', jumpToPage);
  jump.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    jumpToPage();
  });

  const columns = [...table.querySelectorAll('col')];
  const widths = [188, 215, 172, 330, 182, 112, 146];
  const minimums = [136, 160, 88, 180, 166, 96];
  let flexibleColumn = 3;

  function applyWidths() {
    const total = widths.reduce((sum, width) => sum + width, 0);
    const remaining = Math.max(0, scroll.clientWidth - total);
    const renderedWidths = [...widths];
    renderedWidths[flexibleColumn] += remaining;
    for (const [index, width] of renderedWidths.entries()) {
      columns[index].style.width = width + 'px';
      headers[index].querySelector('.onw-resize')?.setAttribute('aria-valuenow', width);
    }
    table.style.width = total + remaining + 'px';
    table.style.setProperty('--city-parameters-scroll-width', scroll.clientWidth + 'px');
  }

  function preserveDisplayedWidth(index) {
    if (index !== flexibleColumn) return;
    widths[index] = parseInt(columns[index].style.width, 10);
    flexibleColumn = index === 3 ? 1 : 3;
  }

  // 调整吸收宽屏余量的列时，从当前显示宽度开始，由另一列吸收余量。
  for (const [index, header] of headers.slice(0, -1).entries()) {
    const handle = document.createElement('span');
    handle.className = 'onw-resize';
    handle.tabIndex = 0;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', `调整${header.textContent}列宽`);
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-valuemin', minimums[index]);
    header.append(handle);
    let drag;
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      preserveDisplayedWidth(index);
      drag = {x: event.clientX, width: widths[index]};
      handle.setPointerCapture(event.pointerId);
      document.body.classList.add('onw-resizing');
    });
    handle.addEventListener('pointermove', event => {
      if (!drag) return;
      widths[index] = Math.max(minimums[index], drag.width + event.clientX - drag.x);
      applyWidths();
    });
    handle.addEventListener('lostpointercapture', () => {
      drag = undefined;
      document.body.classList.remove('onw-resizing');
    });
    handle.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      preserveDisplayedWidth(index);
      const delta = event.key === 'ArrowRight' ? 16 : -16;
      widths[index] = Math.max(minimums[index], widths[index] + delta);
      applyWidths();
    });
  }
  new ResizeObserver(applyWidths).observe(scroll);
  applyWidths();
  applyFilters();
})();
