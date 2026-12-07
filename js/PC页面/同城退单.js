function openRefundManagementPage(shouldAddTab = true) {
  if (shouldAddTab) addOrActivateTab('退单管理');
  leaveTongchengAppPage();
  leaveCustomTaskPage();
  document.body.classList.remove('unified-category-mode');
  unifiedCategorySidebar.hidden = true;
  const page = document.getElementById('cityRefundPage');
  for (const section of page.parentElement.children) {
    if (section.tagName === 'SECTION') section.hidden = section !== page;
  }
  pageTabs.hidden = false;
  tongchengMenu.hidden = true;
  interfaceMenu.hidden = true;
  legacyMenu.hidden = true;
  document.querySelectorAll('#tongchengMenu [data-page]').forEach(button => {
    button.classList.toggle('active', button.dataset.page === '退单管理');
  });
  document.querySelectorAll('.side-nav [data-nav]').forEach(button => {
    button.classList.toggle('active', button.dataset.nav === '同城');
  });
}

(() => {
  const page = document.getElementById('cityRefundPage');
  const $ = selector => page.querySelector(selector);
  const form = $('#legacyRefundFilters');
  const table = $('#legacyRefundTable');
  const scroll = $('#legacyRefundScroll');
  const dialog = $('#legacyRefundDialog');
  const dialogBody = $('#legacyRefundDialogBody');
  const confirm = $('#legacyRefundConfirm');
  const pendingTab = $('[data-legacy-refund-tab="pending"]');
  const filterKeys = ['store', 'source', 'orderNo', 'returnType', 'refundType', 'refundStatus', 'refundNo', 'serial', 'phone'];
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const definitions = [
    ['refundNo', '退款单号', 184, 178],
    ['orderNo', '平台订单号', 190, 178],
    ['serial', '平台小号', 88, 80],
    ['store', '门店名称', 126, 112],
    ['storeCode', '门店编码', 88, 80],
    ['source', '订单来源', 98, 88],
    ['appliedAt', '申请时间', 168, 160],
    ['refundStatus', '退款状态', 100, 88],
    ['refundType', '退款类型', 94, 88],
    ['returnType', '退货类型', 94, 88],
    ['refundAmount', '退款金额', 106, 96],
    ['returnedIncome', '退回收入', 106, 96],
    ['expectedIncome', '原单预计收入', 126, 112],
    ['orderStatus', '订单状态', 96, 88],
    ['commission', '退回佣金', 106, 96],
    ['fulfillmentFee', '退回履约服务费', 134, 124],
    ['actions', '操作', 160, 146]
  ];
  const columns = definitions.map(([key, label, width, min]) => ({key, label, width, min}));
  const amountKeys = new Set(['refundAmount', 'returnedIncome', 'expectedIncome', 'commission', 'fulfillmentFee']);
  const fixedColumns = new Set(['refundNo', 'actions']);
  const exportHistory = [];
  const state = {tab: 'all', page: 1, size: 10, filters: {}, hiddenColumns: new Set()};
  let resize;

  for (const name of ['store', 'source', 'returnType', 'refundType', 'refundStatus']) {
    const values = new Set(legacyRefundRows.map(row => row[name]));
    form.elements[name].append(...[...values].map(value => new Option(value, value)));
  }

  const getColumns = () => columns.filter(column => !state.hiddenColumns.has(column.key));
  const displayValue = (row, key) => amountKeys.has(key) ? '¥' + Number(row[key]).toFixed(2) : row[key];
  const matchesFilters = row => {
    const filters = state.filters;
    const appliedAt = row.appliedAt.replace(' ', 'T');
    return filterKeys.every(key => !filters[key] || row[key] === filters[key]) &&
      (!filters.start || appliedAt >= filters.start) &&
      (!filters.end || appliedAt <= filters.end);
  };
  const inActiveTab = row => state.tab === 'all' || row.refundStatus === '待审核';
  const filteredRows = () => legacyRefundRows.filter(row => matchesFilters(row) && inActiveTab(row));

  function cellClass(key) {
    if (key === 'actions') return 'legacy-refund-actions';
    if (amountKeys.has(key)) return 'legacy-refund-number';
    return '';
  }

  function renderHeader() {
    const visible = getColumns();
    table.querySelector('colgroup').innerHTML = visible.map(({key}) => `<col data-column="${key}">`).join('');
    table.tHead.innerHTML = '<tr>' + visible.map(({key, label, min}) => {
      const handle = key === 'actions' ? '' : `
        <span class="onw-resize" role="separator" tabindex="0" aria-label="调整${label}列宽"
          aria-orientation="vertical" aria-valuemin="${min}" data-legacy-refund-resize="${key}"></span>`;
      return `<th scope="col" class="${cellClass(key)}">${label}${handle}</th>`;
    }).join('') + '</tr>';
    applyWidths();
  }

  function applyWidths() {
    const visible = getColumns();
    for (const column of visible) {
      table.querySelector(`col[data-column="${column.key}"]`).style.width = column.width + 'px';
      table.querySelector(`[data-legacy-refund-resize="${column.key}"]`)?.setAttribute('aria-valuenow', column.width);
    }
    table.style.width = visible.reduce((total, column) => total + column.width, 0) + 'px';
  }

  function renderCell(row, key) {
    if (key === 'actions') {
      return row.refundStatus === '待审核' ? `
        <button type="button" class="onw-link" data-legacy-refund-action="approve">同意退款</button>
        <button type="button" class="onw-link" data-legacy-refund-action="reject">拒绝退款</button>` : '';
    }
    const value = escape(displayValue(row, key));
    if (key === 'refundNo' || key === 'orderNo') {
      return `<button type="button" class="onw-link" data-legacy-refund-detail="${key}" aria-haspopup="dialog">${value}</button>`;
    }
    return value;
  }

  function render() {
    const all = legacyRefundRows.filter(matchesFilters);
    const rows = all.filter(inActiveTab);
    const maxPage = Math.max(1, Math.ceil(rows.length / state.size));
    state.page = Math.max(1, Math.min(state.page, maxPage));
    const visible = getColumns();
    const first = (state.page - 1) * state.size;
    table.tBodies[0].innerHTML = rows.length
      ? rows.slice(first, first + state.size).map(row => `
        <tr data-refund-no="${escape(row.refundNo)}">
          ${visible.map(({key}) => `<td class="${cellClass(key)}">${renderCell(row, key)}</td>`).join('')}
        </tr>`).join('')
      : `<tr><td colspan="${visible.length}" class="legacy-refund-empty">暂无符合条件的退单</td></tr>`;
    for (const tab of page.querySelectorAll('[data-legacy-refund-tab]')) {
      const selected = tab.dataset.legacyRefundTab === state.tab;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-pressed', selected);
    }
    pendingTab.textContent = `待审核(${all.filter(row => row.refundStatus === '待审核').length})`;
    $('#legacyRefundTotal').textContent = `共 ${rows.length} 条`;
    $('#legacyRefundPages').innerHTML = `
      <button type="button" data-legacy-refund-page="${state.page - 1}" aria-label="上一页" ${state.page === 1 ? 'disabled' : ''}>‹</button>
      ${Array.from({length: maxPage}, (_, index) => {
        const number = index + 1;
        return `<button type="button" data-legacy-refund-page="${number}" ${number === state.page ? 'aria-current="page"' : ''}>${number}</button>`;
      }).join('')}
      <button type="button" data-legacy-refund-page="${state.page + 1}" aria-label="下一页" ${state.page === maxPage ? 'disabled' : ''}>›</button>`;
    const jump = $('#legacyRefundPageJump');
    jump.value = state.page;
    jump.max = maxPage;
  }

  function changePage(number = 1) {
    state.page = number;
    render();
    scroll.scrollTop = 0;
  }

  const dates = [form.elements.start, form.elements.end];
  function syncDateHints() {
    for (const field of dates) field.parentElement.toggleAttribute('data-empty', !field.value);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const filters = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (filters.start && filters.end && filters.start > filters.end) {
      showToast('开始时间不能晚于结束时间');
      return;
    }
    if (filters.end && filters.end.length === 16) filters.end += ':59';
    state.filters = filters;
    changePage();
    showToast('查询完成');
  });

  form.addEventListener('reset', () => {
    state.filters = {};
    state.tab = 'all';
    changePage();
    queueMicrotask(syncDateHints);
    showToast('查询条件已重置');
  });

  const datePreset = form.elements.datePreset;
  datePreset.addEventListener('change', () => {
    if (!datePreset.value) return;
    const days = {today: 0, yesterday: 1, week: 6, month: 29};
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days[datePreset.value]);
    if (datePreset.value === 'yesterday') end.setDate(end.getDate() - 1);
    const date = value => [value.getFullYear(), value.getMonth() + 1, value.getDate()]
      .map(part => String(part).padStart(2, '0')).join('-');
    dates[0].value = date(start) + 'T00:00';
    dates[1].value = date(end) + 'T23:59';
    syncDateHints();
  });

  for (const field of dates) field.addEventListener('input', () => {
    datePreset.value = '';
    syncDateHints();
  });

  $('#legacyRefundExpand').addEventListener('click', event => {
    const advanced = $('#legacyRefundAdvanced');
    const expanded = advanced.hidden;
    advanced.hidden = !expanded;
    $('.onw-filter-main').classList.toggle('expanded', expanded);
    event.currentTarget.setAttribute('aria-expanded', expanded);
    event.currentTarget.setAttribute('aria-label', expanded ? '收起筛选' : '展开筛选');
    event.currentTarget.textContent = expanded ? '⌃' : '⌄';
  });

  $('#legacyRefundPageSize').addEventListener('change', event => {
    state.size = Number(event.currentTarget.value);
    changePage();
  });
  $('#legacyRefundPageJump').addEventListener('change', event => {
    changePage(Math.trunc(Number(event.currentTarget.value)) || 1);
  });

  function showDialog(title, body, onConfirm) {
    $('#legacyRefundDialogTitle').textContent = title;
    dialogBody.innerHTML = body;
    confirm.hidden = !onConfirm;
    confirm.onclick = onConfirm ? () => {
      onConfirm();
      dialog.close();
    } : null;
    dialog.showModal();
  }

  function showRecord(row, key) {
    const fields = key === 'refundNo'
      ? ['refundNo', 'orderNo', 'store', 'source', 'appliedAt', 'refundStatus', 'refundType', 'returnType', 'refundAmount', 'returnedIncome', 'commission', 'fulfillmentFee']
      : ['orderNo', 'serial', 'store', 'storeCode', 'source', 'orderStatus', 'expectedIncome'];
    const body = columns.filter(column => fields.includes(column.key))
      .map(({key: field, label}) => `<dt>${label}</dt><dd>${escape(displayValue(row, field))}</dd>`).join('');
    showDialog(key === 'refundNo' ? '退单详情' : '订单详情', `<dl>${body}</dl>`);
  }

  $('#legacyRefundExport').addEventListener('click', () => {
    const count = filteredRows().length;
    if (!count) {
      showToast('暂无可导出的退单');
      return;
    }
    exportHistory.unshift({count, time: new Date().toLocaleString('zh-CN', {hour12: false})});
    showToast(`退单导出已提交，共 ${count} 条`);
  });

  $('#legacyRefundExports').addEventListener('click', () => {
    const history = exportHistory.map(({count, time}) =>
      `<li><strong>退单导出 · ${count} 条</strong><span>${escape(time)}</span></li>`).join('');
    showDialog('查看导出', history ? `<ul class="onw-menu-list">${history}</ul>` : '<p>暂无导出记录</p>');
  });

  $('#legacyRefundOptions').addEventListener('click', () => {
    const items = columns.map(({key, label}) => `<label>
      <input type="checkbox" value="${key}" ${state.hiddenColumns.has(key) ? '' : 'checked'} ${fixedColumns.has(key) ? 'disabled' : ''} />
      ${label}</label>`).join('');
    showDialog('表格列选项', `<div class="legacy-refund-options">${items}</div>`, () => {
      state.hiddenColumns = new Set([...dialogBody.querySelectorAll('input:not(:checked)')].map(input => input.value));
      renderHeader();
      render();
    });
  });

  page.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-legacy-refund-close')) dialog.close();
    if (button.dataset.legacyRefundTab) {
      state.tab = button.dataset.legacyRefundTab;
      changePage();
    }
    if (button.dataset.legacyRefundPage) changePage(Number(button.dataset.legacyRefundPage));
    const refundNo = button.closest('[data-refund-no]')?.dataset.refundNo;
    if (!refundNo) return;
    const row = legacyRefundRows.find(record => record.refundNo === refundNo);
    if (button.dataset.legacyRefundDetail) showRecord(row, button.dataset.legacyRefundDetail);
    if (button.dataset.legacyRefundAction && row.refundStatus === '待审核') {
      const approve = button.dataset.legacyRefundAction === 'approve';
      const label = approve ? '同意退款' : '拒绝退款';
      showDialog(label, `<p>确认${label}？退款单号 ${escape(row.refundNo)}</p>`, () => {
        row.refundStatus = approve ? '退款成功' : '已拒绝';
        render();
        showToast(approve ? '已同意退款' : '已拒绝退款');
      });
    }
  });

  function resizeColumn(column, width) {
    column.width = Math.max(column.min, Math.round(width));
    applyWidths();
  }

  table.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-legacy-refund-resize]');
    if (!handle || event.button !== 0) return;
    event.preventDefault();
    const column = columns.find(item => item.key === handle.dataset.legacyRefundResize);
    resize = {column, startX: event.clientX, startWidth: handle.closest('th').getBoundingClientRect().width};
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add('onw-resizing');
  });

  table.addEventListener('pointermove', event => {
    if (resize) resizeColumn(resize.column, resize.startWidth + event.clientX - resize.startX);
  });

  table.addEventListener('lostpointercapture', () => {
    resize = null;
    document.body.classList.remove('onw-resizing');
  });

  table.addEventListener('keydown', event => {
    const handle = event.target.closest('[data-legacy-refund-resize]');
    if (!handle || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const column = columns.find(item => item.key === handle.dataset.legacyRefundResize);
    const width = handle.closest('th').getBoundingClientRect().width;
    resizeColumn(column, width + (event.key === 'ArrowRight' ? 16 : -16));
  });

  renderHeader();
  render();
})();
