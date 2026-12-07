function openOrderWarningPage(shouldAddTab = true) {
  if (shouldAddTab) addOrActivateTab('订单预警');
  leaveTongchengAppPage();
  leaveCustomTaskPage();
  document.body.classList.remove('unified-category-mode');
  unifiedCategorySidebar.hidden = true;
  const page = document.getElementById('cityOrderWarningPage');
  for (const section of page.parentElement.children) {
    if (section.tagName === 'SECTION') section.hidden = section !== page;
  }
  pageTabs.hidden = false;
  tongchengMenu.hidden = true;
  interfaceMenu.hidden = true;
  legacyMenu.hidden = true;
  document.querySelectorAll('#tongchengMenu [data-page]').forEach(button => {
    button.classList.toggle('active', button.dataset.page === '订单预警');
  });
  document.querySelectorAll('.side-nav [data-nav]').forEach(button => {
    button.classList.toggle('active', button.dataset.nav === '同城');
  });
}

(() => {
  const page = document.getElementById('cityOrderWarningPage');
  const $ = selector => page.querySelector(selector);
  const form = $('#orderWarningFilters');
  const table = $('#orderWarningTable');
  const scroll = $('#orderWarningScroll');
  const dialog = $('#orderWarningDialog');
  const dialogBody = $('#orderWarningDialogBody');
  const confirm = $('#orderWarningConfirm');
  const tabs = [...page.querySelectorAll('[data-warning-tab]')];
  const rowsByWarningType = { platform: [...orderWarningSeed], accounting: [] };
  let warningType = 'platform';
  const filterNames = ['store', 'source', 'type', 'orderNo', 'serial'];
  const columns = [
    ['select', '勾选', 48, 44, 'order-warning-select'],
    ['sequence', '序号', 62, 54, 'order-warning-sequence'],
    ['source', '订单来源', 98, 88],
    ['type', '订单类型', 94, 88],
    ['storeCode', '门店编码', 92, 88],
    ['store', '门店名称', 126, 110],
    ['thirdPartyStore', '三方门店编码', 120, 112],
    ['orderNo', '平台订单号', 200, 192],
    ['serial', '平台小号', 90, 80],
    ['orderedAt', '下单时间', 180, 172],
    ['pushedAt', '推送时间', 180, 172],
    ['reason', '失败原因', 260, 160],
    ['actions', '操作', 154, 146, 'order-warning-row-actions']
  ].map(([key, label, width, min, className = '']) => ({key, label, width, min, className}));
  const fixedColumns = new Set(['select', 'sequence', 'orderNo', 'actions']);
  const hiddenColumns = new Set();
  const selected = new Set();
  const exports = [];
  let filters = {};
  let pageNumber = 1;
  let pageSize = 10;
  let email = '';
  let visibleRows = [];
  let resize;

  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const visibleColumns = () => columns.filter(({key}) => !hiddenColumns.has(key));

  for (const name of ['store', 'source', 'type']) {
    const values = new Set(orderWarningSeed.map(row => row[name]));
    form.elements[name].append(...[...values].map(value => new Option(value, value)));
  }

  function matchingRows() {
    return rowsByWarningType[warningType].filter(row => {
      const time = row[filters.timeField || 'orderedAt'].replace(' ', 'T');
      return filterNames.every(name => !filters[name] || row[name] === filters[name]) &&
        (!filters.start || time >= filters.start) &&
        (!filters.end || time <= filters.end);
    });
  }

  function applyColumnWidths() {
    const displayed = visibleColumns();
    for (const {key, width} of displayed) {
      table.querySelector(`col[data-column="${key}"]`).style.width = width + 'px';
      table.querySelector(`[data-warning-resize="${key}"]`)?.setAttribute('aria-valuenow', width);
    }
    table.style.width = displayed.reduce((total, column) => total + column.width, 0) + 'px';
    table.style.setProperty('--order-warning-select-width', displayed[0].width + 'px');
  }

  function renderHeader() {
    const displayed = visibleColumns();
    table.querySelector('colgroup').innerHTML = displayed.map(({key}) => `<col data-column="${key}">`).join('');
    table.tHead.innerHTML = '<tr>' + displayed.map(({key, label, min, className}) => {
      const heading = key === 'select'
        ? '<input type="checkbox" id="orderWarningSelectAll" aria-label="全选当前页预警" />' : label;
      const handle = key === 'actions' ? '' : `
        <span class="onw-resize" role="separator" aria-orientation="vertical" tabindex="0"
          aria-label="调整${label}列宽" aria-valuemin="${min}" data-warning-resize="${key}"></span>`;
      return `<th scope="col" class="${className}">${heading}${handle}</th>`;
    }).join('') + '</tr>';
    applyColumnWidths();
  }

  function renderCell(row, key, sequence) {
    switch (key) {
      case 'select':
        return `<input type="checkbox" data-warning-select="${escape(row.orderNo)}" aria-label="选择第 ${sequence} 条预警" />`;
      case 'sequence':
        return sequence;
      case 'actions':
        return `<button type="button" class="onw-link" data-warning-repair="repair">修正</button>
          <button type="button" class="onw-link" data-warning-repair="print">修正并打单</button>`;
      default: {
        const value = escape(row[key]);
        return `<span class="order-warning-cell" title="${value}">${value}</span>`;
      }
    }
  }

  function syncSelection() {
    for (const check of table.querySelectorAll('[data-warning-select]')) {
      check.checked = selected.has(check.dataset.warningSelect);
      check.closest('tr').classList.toggle('is-selected', check.checked);
    }
    const currentSelected = visibleRows.filter(row => selected.has(row.orderNo)).length;
    const all = $('#orderWarningSelectAll');
    all.checked = currentSelected > 0 && currentSelected === visibleRows.length;
    all.indeterminate = currentSelected > 0 && currentSelected < visibleRows.length;
    all.disabled = !visibleRows.length;
    for (const button of page.querySelectorAll('[data-order-warning-batch]')) button.disabled = !selected.size;
  }

  function render() {
    const matching = matchingRows();
    const last = Math.max(1, Math.ceil(matching.length / pageSize));
    pageNumber = Math.min(last, Math.max(1, pageNumber));
    const first = (pageNumber - 1) * pageSize;
    const displayed = visibleColumns();
    visibleRows = matching.slice(first, first + pageSize);
    const emptyText = warningType === 'accounting' ? '暂无入账推送异常' : '暂无符合条件的预警';
    table.tBodies[0].innerHTML = visibleRows.length
      ? visibleRows.map((row, index) => `<tr data-warning-order="${escape(row.orderNo)}">
          ${displayed.map(({key, className}) => `<td class="${className}">${renderCell(row, key, first + index + 1)}</td>`).join('')}
        </tr>`).join('')
      : `<tr><td colspan="${displayed.length}" class="onw-muted">${emptyText}</td></tr>`;
    $('#orderWarningTotal').textContent = `共 ${matching.length} 条`;
    $('#orderWarningPages').innerHTML = `
      <button type="button" data-warning-page="${pageNumber - 1}" aria-label="上一页" ${pageNumber === 1 ? 'disabled' : ''}>‹</button>
      ${Array.from({length: last}, (_, index) => {
        const number = index + 1;
        return `<button type="button" data-warning-page="${number}" ${number === pageNumber ? 'aria-current="page"' : ''}>${number}</button>`;
      }).join('')}
      <button type="button" data-warning-page="${pageNumber + 1}" aria-label="下一页" ${pageNumber === last ? 'disabled' : ''}>›</button>`;
    const jump = $('#orderWarningPageJump');
    jump.value = pageNumber;
    jump.max = last;
    syncSelection();
  }

  function changePage(number = 1) {
    pageNumber = number;
    render();
    scroll.scrollTop = 0;
  }

  function activateWarningTab(tab) {
    if (warningType === tab.dataset.warningTab) return;
    warningType = tab.dataset.warningTab;
    for (const button of tabs) {
      const active = button === tab;
      button.setAttribute('aria-selected', active);
      button.classList.toggle('onw-primary', active);
      button.tabIndex = active ? 0 : -1;
    }
    $('#orderWarningView').setAttribute('aria-labelledby', tab.id);
    selected.clear();
    scroll.scrollLeft = 0;
    changePage();
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => activateWarningTab(tab));
    tab.addEventListener('keydown', event => {
      const destinations = {
        ArrowLeft: tabs.find(button => button !== tab),
        ArrowRight: tabs.find(button => button !== tab),
        Home: tabs[0],
        End: tabs[tabs.length - 1]
      };
      const next = destinations[event.key];
      if (!next) return;
      event.preventDefault();
      activateWarningTab(next);
      next.focus();
    });
  }

  const dates = [form.elements.start, form.elements.end];
  const datePreset = form.elements.datePreset;
  function syncDateHints() {
    for (const input of dates) input.parentElement.toggleAttribute('data-empty', !input.value);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const next = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (next.start && next.end && next.start > next.end) {
      showToast('开始时间不能晚于结束时间');
      return;
    }
    if (next.end.length === 16) next.end += ':59';
    filters = next;
    selected.clear();
    changePage();
    showToast('查询完成');
  });

  form.addEventListener('reset', () => {
    filters = {};
    selected.clear();
    changePage();
    queueMicrotask(syncDateHints);
    showToast('查询条件已重置');
  });

  datePreset.addEventListener('change', () => {
    if (!datePreset.value) return;
    const daysBack = {today: 0, yesterday: 1, week: 6, month: 29};
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - daysBack[datePreset.value]);
    if (datePreset.value === 'yesterday') end.setDate(end.getDate() - 1);
    const date = value => [value.getFullYear(), value.getMonth() + 1, value.getDate()]
      .map(part => String(part).padStart(2, '0')).join('-');
    dates[0].value = date(start) + 'T00:00';
    dates[1].value = date(end) + 'T23:59';
    syncDateHints();
  });

  for (const input of dates) input.addEventListener('input', () => {
    datePreset.value = '';
    syncDateHints();
  });

  $('#orderWarningExpand').addEventListener('click', event => {
    const advanced = $('#orderWarningAdvanced');
    const expanded = advanced.hidden;
    advanced.hidden = !expanded;
    $('.onw-filter-main').classList.toggle('expanded', expanded);
    event.currentTarget.setAttribute('aria-expanded', expanded);
    event.currentTarget.setAttribute('aria-label', expanded ? '收起筛选' : '展开筛选');
    event.currentTarget.textContent = expanded ? '⌃' : '⌄';
  });

  $('#orderWarningPageSize').addEventListener('change', event => {
    pageSize = Number(event.currentTarget.value);
    changePage();
  });
  $('#orderWarningPageJump').addEventListener('change', event => {
    changePage(Math.trunc(Number(event.currentTarget.value)) || 1);
  });

  function setSelected(orderNo, checked) {
    if (checked) selected.add(orderNo);
    else selected.delete(orderNo);
  }

  table.addEventListener('change', event => {
    const input = event.target;
    if (input.id === 'orderWarningSelectAll') {
      for (const row of visibleRows) setSelected(row.orderNo, input.checked);
    } else if (input.dataset.warningSelect) {
      setSelected(input.dataset.warningSelect, input.checked);
    }
    syncSelection();
  });

  function showDialog(title, body, onConfirm) {
    $('#orderWarningDialogTitle').textContent = title;
    dialogBody.innerHTML = body;
    confirm.hidden = !onConfirm;
    confirm.onclick = onConfirm ? () => {
      if (onConfirm() !== false) dialog.close();
    } : null;
    dialog.showModal();
  }

  function confirmRepair(orderNumbers, mode, batch = false) {
    const rows = rowsByWarningType[warningType];
    const target = new Set(orderNumbers);
    const label = mode === 'print' ? '修正并打单' : '修正';
    const order = batch ? null : rows.find(row => target.has(row.orderNo));
    const details = order ? `<dl>
      <dt>平台订单号</dt><dd>${escape(order.orderNo)}</dd>
      <dt>失败原因</dt><dd>${escape(order.reason)}</dd>
      </dl>` : `<p>已勾选 ${target.size} 条预警。</p>`;
    showDialog(batch ? '批量' + label : label, details, () => {
      for (let index = rows.length - 1; index >= 0; index--) {
        if (target.has(rows[index].orderNo)) rows.splice(index, 1);
      }
      for (const number of target) selected.delete(number);
      render();
      showToast(`已模拟${label}，共 ${target.size} 条`);
    });
  }

  $('#orderWarningEmail').addEventListener('click', () => {
    showDialog('预警邮箱设置', `<label class="onw-field"><span>预警邮箱：</span>
      <input id="orderWarningEmailAddress" type="email" placeholder="请输入邮箱地址" value="${escape(email)}" />
      </label>`, () => {
      const input = $('#orderWarningEmailAddress');
      if (!input.reportValidity()) return false;
      email = input.value.trim();
      showToast('预警邮箱设置已保存');
    });
  });

  $('#orderWarningExport').addEventListener('click', () => {
    const count = selected.size || matchingRows().length;
    if (!count) {
      showToast('暂无可导出的预警');
      return;
    }
    exports.unshift({count, time: new Date().toLocaleString('zh-CN', {hour12: false})});
    showToast(`预警导出已提交，共 ${count} 条`);
  });

  $('#orderWarningExports').addEventListener('click', () => {
    const history = exports.map(({count, time}) =>
      `<li><strong>订单预警导出 · ${count} 条</strong><span>${escape(time)}</span></li>`).join('');
    showDialog('查看导出', history ? `<ul class="onw-menu-list">${history}</ul>` : '<p>暂无导出记录</p>');
  });

  $('#orderWarningOptions').addEventListener('click', () => {
    const controls = columns.filter(({key}) => key !== 'select').map(({key, label}) =>
      `<label><input type="checkbox" value="${key}" ${hiddenColumns.has(key) ? '' : 'checked'}
        ${fixedColumns.has(key) ? 'disabled' : ''} />${label}</label>`).join('');
    showDialog('表格列选项', `<div class="order-warning-options">${controls}</div>`, () => {
      hiddenColumns.clear();
      for (const input of dialogBody.querySelectorAll('input:not(:checked)')) hiddenColumns.add(input.value);
      renderHeader();
      render();
    });
  });

  page.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-order-warning-close')) dialog.close();
    if (button.dataset.warningPage) changePage(Number(button.dataset.warningPage));
    if (button.dataset.orderWarningBatch && selected.size) confirmRepair(selected, button.dataset.orderWarningBatch, true);
    if (button.dataset.warningRepair) confirmRepair([button.closest('tr').dataset.warningOrder], button.dataset.warningRepair);
  });

  function resizeColumn(column, width) {
    column.width = Math.max(column.min, Math.round(width));
    applyColumnWidths();
  }

  table.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-warning-resize]');
    if (!handle || event.button !== 0) return;
    event.preventDefault();
    const column = columns.find(item => item.key === handle.dataset.warningResize);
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
    const handle = event.target.closest('[data-warning-resize]');
    if (!handle || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const column = columns.find(item => item.key === handle.dataset.warningResize);
    const width = handle.closest('th').getBoundingClientRect().width;
    resizeColumn(column, width + (event.key === 'ArrowRight' ? 16 : -16));
  });

  renderHeader();
  render();
})();
