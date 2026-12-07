function openCityExchangePage(shouldAddTab = true) {
  if (shouldAddTab) addOrActivateTab('同城换货单');
  leaveTongchengAppPage();
  leaveCustomTaskPage();
  document.body.classList.remove('unified-category-mode');
  unifiedCategorySidebar.hidden = true;
  const page = document.getElementById('cityExchangePage');
  for (const section of page.parentElement.children) {
    if (section.tagName === 'SECTION') section.hidden = section !== page;
  }
  pageTabs.hidden = false;
  tongchengMenu.hidden = true;
  interfaceMenu.hidden = true;
  legacyMenu.hidden = true;
  document.querySelectorAll('#tongchengMenu [data-page]').forEach(button => {
    button.classList.toggle('active', button.dataset.page === '同城换货单');
  });
  document.querySelectorAll('.side-nav [data-nav]').forEach(button => {
    button.classList.toggle('active', button.dataset.nav === '同城');
  });
}

(() => {
  const page = document.getElementById('cityExchangePage');
  const form = page.querySelector('form');
  const stores = form.querySelector('.city-exchange-stores');
  const selectedStores = form.querySelector('#cityExchangeStoresValue');
  const storeOptions = stores.querySelector('.city-exchange-store-options');
  const expandButton = form.querySelector('#cityExchangeExpand');
  const advanced = form.querySelector('#cityExchangeAdvanced');
  const defaultStore = '蚌埠万隆店';
  const demoBusiness = '大卖场';
  // 取自「订单管理（新）」的商品明细，换货配对和时间为演示数据。
  const sausage = {code: '934157', name: '思念脆皮烤肠（原味）500g/袋'};
  const hotpotBase = {code: '828980', name: '【火锅季】海底捞 牛油火锅底料 90g/袋'};
  const fishBalls = {code: '718343', name: '【火锅季】双汇 包心鱼味丸 450g/支'};
  const demoOrders = [
    {channel: '淘宝闪购', channelNo: '4036470399770102601'},
    {channel: '美团外卖', channelNo: '220240273292635821'},
    {channel: '淘宝闪购', channelNo: '4036470399770102602'},
    {channel: '美团外卖', channelNo: '220240273292635822'},
    {channel: '淘宝闪购', channelNo: '4036470399770102603'},
    {channel: '美团外卖', channelNo: '220240273292635823'},
  ].map(order => ({...order, store: defaultStore, storeCode: '1012'}));
  const [yuhuiOrder, yananOrder] = newOrderSeed;
  const examples = [
    [demoOrders[0], sausage, fishBalls, 1, '2026-12-04 13:26:08'],
    [demoOrders[1], fishBalls, sausage, 2, '2026-12-03 18:45:20'],
    [demoOrders[2], hotpotBase, fishBalls, 1, '2026-12-03 12:08:42'],
    [demoOrders[3], sausage, hotpotBase, 1, '2026-12-02 16:32:14'],
    [demoOrders[4], fishBalls, hotpotBase, 2, '2026-12-01 11:09:30'],
    [demoOrders[5], hotpotBase, sausage, 1, '2026-11-28 19:16:55'],
    [yananOrder, fishBalls, sausage, 1, '2026-11-23 17:12:05'],
    [yuhuiOrder, sausage, fishBalls, 2, '2026-11-22 15:40:26'],
  ];
  const names = new Set([defaultStore, ...newOrderSeed.map(order => order.store)]);
  for (const name of names) {
    const option = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.name = 'store';
    check.value = name;
    check.defaultChecked = name === defaultStore;
    option.append(check, name);
    storeOptions.append(option);
  }

  const scroll = page.querySelector('.city-exchange-scroll');
  const table = scroll.querySelector('table');
  const cols = [...table.querySelectorAll('col')];
  const headers = [...table.tHead.rows[0].cells];
  const results = table.tBodies[0];
  const pagination = page.querySelector('#cityExchangePagination');
  const previous = pagination.querySelector('#cityExchangePrevious');
  const next = pagination.querySelector('#cityExchangeNext');
  const pageNumbers = pagination.querySelector('#cityExchangePages');
  const pageSize = pagination.querySelector('#cityExchangePageSize');
  const pageJump = pagination.querySelector('#cityExchangePageJump');
  let matchingRows = [];
  let pageNumber = 1;

  function applyFilters() {
    const {startDate, endDate, orderNo, channel, business} = form.elements;
    const selected = new Set([...storeOptions.querySelectorAll(':checked')].map(option => option.value));
    const number = orderNo.value.trim();
    matchingRows = examples.filter(([order, , , , createdAt]) => {
      const date = createdAt.slice(0, 10);
      return (!selected.size || selected.has(order.store)) && (!number || order.channelNo === number)
        && (!channel.value || order.channel === channel.value) && (!business.value || demoBusiness === business.value)
        && (!startDate.value || date >= startDate.value) && (!endDate.value || date <= endDate.value);
    });
    goToPage(1);
  }

  function goToPage(number) {
    const size = Number(pageSize.value);
    const lastPage = Math.max(1, Math.ceil(matchingRows.length / size));
    pageNumber = Math.min(lastPage, Math.max(1, number));
    const first = (pageNumber - 1) * size;
    const visibleRows = matchingRows.slice(first, first + size)
      .map(([order, original, replacement, quantity, createdAt]) => [
        demoBusiness, order.channel, order.channelNo,
        [order.store, `门店编码：${order.storeCode}`],
        [original.name, `商品编码：${original.code}`],
        [replacement.name, `商品编码：${replacement.code}`],
        quantity, '门店运营', createdAt,
      ]);

    results.replaceChildren();
    if (!visibleRows.length) {
      const cell = results.insertRow().insertCell();
      cell.className = 'city-exchange-empty';
      cell.colSpan = headers.length;
      const label = document.createElement('span');
      label.textContent = '暂无数据';
      cell.append(label);
    }
    for (const values of visibleRows) {
      const row = results.insertRow();
      for (const value of values) {
        const cell = row.insertCell();
        if (Array.isArray(value)) {
          const [name, code] = value;
          const nameLine = document.createElement('span');
          const codeLine = document.createElement('small');
          nameLine.className = 'city-exchange-info-name';
          nameLine.textContent = name;
          codeLine.textContent = code;
          cell.className = 'city-exchange-info';
          cell.title = name + '\n' + code;
          cell.append(nameLine, codeLine);
        } else {
          cell.title = cell.textContent = String(value);
        }
      }
    }
    scroll.scrollTop = 0;

    previous.disabled = pageNumber === 1;
    next.disabled = pageNumber === lastPage;
    pageJump.max = lastPage;
    pageJump.value = pageNumber;

    if (pageNumbers.children.length !== lastPage) {
      const buttons = Array.from({length: lastPage}, (_, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = index + 1;
        button.addEventListener('click', () => goToPage(index + 1));
        return button;
      });
      pageNumbers.replaceChildren(...buttons);
    }
    pageNumbers.querySelector('[aria-current]')?.removeAttribute('aria-current');
    pageNumbers.children[pageNumber - 1].setAttribute('aria-current', 'page');
  }

  previous.addEventListener('click', () => goToPage(pageNumber - 1));
  next.addEventListener('click', () => goToPage(pageNumber + 1));
  pageSize.addEventListener('change', () => goToPage(1));
  function jumpToPage() {
    goToPage(Math.trunc(Number(pageJump.value)) || 1);
  }

  pageJump.addEventListener('change', jumpToPage);
  pageJump.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    jumpToPage();
  });

  function syncStores() {
    const names = [...storeOptions.querySelectorAll(':checked')].map(check => check.value);
    const label = names.join('、');
    selectedStores.textContent = label || '请选择';
    selectedStores.title = label;
    selectedStores.classList.toggle('is-placeholder', !names.length);
  }

  storeOptions.addEventListener('change', syncStores);
  document.addEventListener('pointerdown', event => {
    if (stores.open && !stores.contains(event.target)) stores.open = false;
  });
  stores.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !stores.open) return;
    event.preventDefault();
    stores.open = false;
    stores.querySelector('summary').focus();
  });

  function setFiltersExpanded(expanded) {
    advanced.hidden = !expanded;
    expandButton.setAttribute('aria-expanded', String(expanded));
    expandButton.setAttribute('aria-label', expanded ? '收起筛选' : '展开筛选');
    expandButton.textContent = expanded ? '⌃' : '⌄';
  }

  expandButton.addEventListener('click', () => setFiltersExpanded(advanced.hidden));

  form.addEventListener('submit', event => {
    event.preventDefault();
    const {startDate, endDate} = form.elements;
    if (startDate.value && endDate.value && startDate.value > endDate.value) {
      setFiltersExpanded(true);
      showToast('开始日期不能晚于结束日期');
      endDate.focus();
      return;
    }
    applyFilters();
    const count = matchingRows.length;
    showToast(count ? `查询完成，共 ${count} 条` : '查询完成，暂无数据');
  });

  form.addEventListener('reset', () => {
    stores.open = false;
    requestAnimationFrame(() => {
      syncStores();
      applyFilters();
    });
    showToast('查询条件已重置');
  });

  const widths = [92, 96, 196, 132, 280, 280, 90, 90, 174];
  const minimums = [80, 80, 152, 112, 152, 152, 80, 76];
  let resize;

  function applyWidths() {
    const totalWidth = widths.reduce((total, width) => total + width, 0);
    const contentWidth = scroll.clientWidth;
    const extra = Math.max(0, contentWidth - totalWidth);
    for (const [index, width] of widths.entries()) {
      const columnWidth = index === widths.length - 1 ? width + extra : width;
      cols[index].style.width = columnWidth + 'px';
      headers[index].querySelector('.onw-resize')?.setAttribute('aria-valuenow', width);
    }
    table.style.width = totalWidth + extra + 'px';
    if (contentWidth) table.style.setProperty('--city-exchange-scroll-width', contentWidth + 'px');
  }

  // 由末列填满宽屏剩余空间，拖拽时只改变目标列的宽度。
  new ResizeObserver(applyWidths).observe(scroll);

  function setColumnWidth(index, value) {
    widths[index] = Math.max(minimums[index], Math.round(value));
    applyWidths();
  }

  for (const [index, header] of headers.slice(0, -1).entries()) {
    const handle = document.createElement('span');
    handle.className = 'onw-resize';
    handle.tabIndex = 0;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', `调整${header.textContent}列宽`);
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-valuemin', minimums[index]);
    header.append(handle);

    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      resize = {width: widths[index], startX: event.clientX};
      handle.setPointerCapture(event.pointerId);
      document.body.classList.add('onw-resizing');
    });
    handle.addEventListener('pointermove', event => {
      if (resize) setColumnWidth(index, resize.width + event.clientX - resize.startX);
    });
    handle.addEventListener('lostpointercapture', () => {
      resize = undefined;
      document.body.classList.remove('onw-resizing');
    });
    handle.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      setColumnWidth(index, widths[index] + (event.key === 'ArrowRight' ? 16 : -16));
    });
  }
  applyWidths();
  syncStores();
  applyFilters();
})();
