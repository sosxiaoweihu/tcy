(() => {
  const page = document.getElementById("cityPromotionLogPage");
  const form = page.querySelector(".promotion-filters");
  const fields = page.querySelector(".promotion-filter-fields");
  const toggle = page.querySelector(".promotion-filter-toggle");
  const businessDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });
  const daysAgo = (now, days) => businessDate.format(now - days * 86400000);
  function setDefaultCreatedRange(now) {
    form.elements.start.value = daysAgo(now, 7) + "T00:00:00";
    form.elements.end.value = daysAgo(now, 0) + "T23:59:59";
  }
  const loadedAt = Date.now();
  setDefaultCreatedRange(loadedAt);
  const filterDates = bindPromotionDateRanges(form);
  const table = page.querySelector(".promotion-log-table");
  const body = table.tBodies[0];
  const pagination = bindPromotionPagination(page, changePage);

  const channels = ["京东到家", "美团外卖", "淘宝闪购", "抖店"];
  form.elements.channel.append(...channels.map(channel => new Option(channel, channel)));
  const tasks = ["创建促销", "作废促销"];
  const operators = ["system", "张三", "李晓明", "王小雨", "陈志远", "赵欣"];
  const products = [
    ["410287", "味尔佳500g三去黄花鱼"], ["410291", "鲜牛乳250mL"],
    ["410305", "红富士苹果500g"], ["410316", "鲜鸡蛋10枚"],
    ["410328", "原味酸奶200g"], ["410333", "奶香吐司300g"],
    ["410344", "小番茄250g"], ["410358", "精制小麦粉1kg"]
  ];
  const stores = [
    ["0102", "京客隆（望京店）"], ["0105", "京客隆（双井店）"], ["0116", "京客隆（酒仙桥店）"],
    ["2101", "廊坊广阳店"], ["2102", "廊坊安次店"], ["3101", "望京便利店"], ["3102", "双井便利店"]
  ];
  const reasons = ["平台活动时间冲突", "门店未授权", "商品未关联平台商品", "平台促销已失效"];
  const rows = Array.from({ length: 30 }, (_, index) => {
    const [store, storeName] = stores[index % stores.length];
    const [product, productName] = products[index % products.length];
    const sample = index < 5;
    const offset = index - 5;
    const failed = sample ? index === 2 || index === 3 : offset % 3 === 2;
    const day = daysAgo(loadedAt, Math.floor(index / 5));
    return {
      code: String(100001 + index),
      task: tasks[(sample ? index : offset) % tasks.length],
      channel: channels[index % channels.length],
      platformCode: sample ? "10000001" : String(10000002 + offset),
      store, storeName, product, productName,
      status: failed ? "失败" : "成功",
      reason: failed && !sample ? reasons[offset % reasons.length] : "",
      operator: operators[index % operators.length],
      created: `${day}T${sample ? 11 : 16 - offset % 5}:00:00`
    };
  });

  const formValues = () => Object.fromEntries(new FormData(form));
  const showTime = time => time.replace("T", " ");
  let activeFilters = formValues();
  let currentPage = 1;
  let totalPages = 1;

  function showCode(name, label, code) {
    return `<div>${name}</div><div class="promotion-log-secondary">${label}：${code}</div>`;
  }

  function render() {
    const { code, type, status, start, end, store, channel, product } = activeFilters;
    const matching = rows.filter(row => {
      return (!code.trim() || row.code === code.trim()) &&
        (!type || row.task === type) &&
        (!status || row.status === status) &&
        (!start || row.created >= start) &&
        (!end || row.created <= end) &&
        (!store.trim() || row.store === store.trim()) &&
        (!channel || row.channel === channel) &&
        (!product.trim() || row.product === product.trim());
    });
    const size = pagination.size;
    totalPages = Math.max(1, Math.ceil(matching.length / size));
    currentPage = Math.min(currentPage, totalPages);
    body.innerHTML = matching.slice((currentPage - 1) * size, currentPage * size).map(row => `
      <tr data-promotion-log-code="${row.code}">
        <td>${row.code}</td>
        <td>${row.task}</td>
        <td>${row.channel}</td>
        <td>${row.platformCode}</td>
        <td>${showCode(row.storeName, "门店编码", row.store)}</td>
        <td>${showCode(row.productName, "商品编码", row.product)}</td>
        <td><span class="promotion-status" data-status="${row.status}">${row.status}</span></td>
        <td>${row.reason}</td>
        <td>${row.operator}</td>
        <td>${showTime(row.created)}</td>
      </tr>`).join("") || '<tr><td class="promotion-empty" colspan="10">暂无符合条件的促销日志</td></tr>';
    pagination.render(currentPage, totalPages);
    return matching.length;
  }

  function changePage(number) {
    currentPage = Math.min(totalPages, Math.max(1, Math.trunc(number) || 1));
    table.parentElement.scrollTop = 0;
    return render();
  }

  toggle.addEventListener("click", () => {
    const expanded = fields.classList.toggle("expanded");
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "收起筛选" : "展开筛选");
    filterDates.close();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    activeFilters = formValues();
    filterDates.close();
    const count = changePage(1);
    showToast(count ? `查询完成，共 ${count} 条促销日志` : "查询完成，暂无促销日志");
  });
  form.addEventListener("reset", event => {
    event.preventDefault();
    form.querySelectorAll("input, select").forEach(field => { field.value = ""; });
    setDefaultCreatedRange(Date.now());
    activeFilters = formValues();
    filterDates.close();
    filterDates.sync();
    changePage(1);
    showToast("查询条件已重置");
  });

  bindPromotionColumnResize(table, [80, 80, 84, 106, 136, 148, 80, 108, 68]);
  render();
})();
