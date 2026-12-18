(() => {
  const page = document.getElementById("cityChannelPromotionPage");
  const filters = page.querySelector(".promotion-filters");
  const fields = page.querySelector(".promotion-filter-fields");
  const toggle = page.querySelector(".promotion-filter-toggle");
  const businessDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });
  function setDefaults() {
    const now = Date.now();
    filters.elements.createdStart.value = businessDate.format(now - 86400000) + "T00:00:00";
    filters.elements.createdEnd.value = businessDate.format(now) + "T23:59:59";
    filters.elements.type.value = "定价";
  }
  setDefaults();
  const filterDates = bindPromotionDateRanges(filters);
  const table = page.querySelector(".channel-promotion-table");
  const body = table.tBodies[0];
  const moreButton = page.querySelector('[aria-controls="channelPromotionMore"]');
  const menu = page.querySelector("#channelPromotionMore");
  const exportButton = page.querySelector('[data-channel-promotion-action="export"]');
  const dialog = page.querySelector(".promotion-dialog");
  const dialogForm = dialog.querySelector("form");
  const dialogBody = dialog.querySelector(".promotion-dialog-body");
  const dialogSubmit = dialog.querySelector('[type="submit"]');
  const pagination = bindPromotionPagination(page, changePage);

  const stores = {
    综超: [["0102", "京客隆（望京店）"], ["0105", "京客隆（双井店）"], ["0116", "京客隆（酒仙桥店）"]],
    廊坊: [["2101", "廊坊广阳店"], ["2102", "廊坊安次店"]],
    便利店: [["3101", "望京便利店"], ["3102", "双井便利店"]]
  };
  const samples = [
    ["410287", "味尔佳500g三去黄花鱼", "10.88"],
    ["410291", "鲜牛乳250mL", "6.90"],
    ["410305", "红富士苹果500g", "8.80"],
    ["410316", "鲜鸡蛋10枚", "12.90"],
    ["410328", "原味酸奶200g", "4.50"],
    ["410333", "奶香吐司300g", "9.90"],
    ["410344", "小番茄250g", "7.50"],
    ["410358", "精制小麦粉1kg", "11.90"]
  ];
  const today = filters.elements.createdEnd.value.slice(0, 10);
  const yesterday = filters.elements.createdStart.value.slice(0, 10);
  const exampleCreated = yesterday + "T11:00:00";
  const screenshotRows = [
    ["ERP", "生效", "10.88", "2127777124"],
    ["ERP", "失效", "20.9", "6000002221676324"],
    ["三方", "生效", "10.88", "2127777124"],
    ["三方", "失效", "20.9", "6000002221676324"]
  ].map(([source, status, price, channelId]) => ({
    business: "综超", store: "0102", storeName: stores.综超[0][1],
    product: samples[0][0], productName: samples[0][1], code: "10000102", name: "五一满减促销",
    type: "定价", channel: "美团外卖", source, status, price, channelId,
    start: yesterday + "T13:00:00", end: today + "T23:59:59",
    created: exampleCreated, updated: exampleCreated
  }));

  function makeExamples(business, count, offset) {
    const channels = ["美团外卖", "京东到家", "淘宝闪购", "抖店"];
    const activityNames = ["周末生鲜特价", "家庭囤货满减", "门店限时特价", "社区门店促销"];
    return Array.from({ length: count }, (_, index) => {
      const [store, storeName] = stores[business][index % stores[business].length];
      const [product, productName, price] = samples[index % samples.length];
      const type = index % 5 === 4 ? "满减" : "定价";
      const created = (index % 2 ? yesterday : today) + "T07:00:00";
      return {
        business, store, storeName, product, productName, price, type,
        code: String(10000200 + offset + index),
        name: `${storeName}${activityNames[index % activityNames.length]}`,
        channel: channels[index % channels.length],
        source: index % 2 === 0 ? "三方" : "ERP",
        status: index % 4 === 3 ? "失效" : "生效",
        channelId: String(2127777200 + offset + index),
        start: today + "T08:00:00", end: today + "T23:59:59", created, updated: created
      };
    });
  }

  const rows = [
    ...screenshotRows,
    ...makeExamples("综超", 16, 0),
    ...makeExamples("廊坊", 10, 100),
    ...makeExamples("便利店", 10, 200)
  ].map((row, index) => ({ ...row, id: index + 1 }));

  const selected = new Set();
  const tasks = [];
  const values = () => Object.fromEntries(new FormData(filters));
  const formatTime = time => time.replace("T", " ");
  const localTimestamp = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
  };
  const storeFilter = filters.elements.store;
  let business = page.querySelector('input[name="channelPromotionBusiness"]:checked').value;
  let conditions = values();
  let currentPage = 1;
  let totalPages = 1;
  let matches = [];
  let visibleRows = [];
  let submitAction;

  const channelBadges = {
    美团外卖: ["mt", "美"], 京东到家: ["jd", "京"], 淘宝闪购: ["ele", "淘"], 抖店: ["dou", "抖"]
  };

  function formatRow(row) {
    const [badge, label] = channelBadges[row.channel];
    const buttons = row.status === "生效"
      ? '<button class="link-button" type="button" data-channel-promotion-action="void">作废</button>'
      : "–";
    return `
      <tr data-channel-promotion-row="${row.id}" tabindex="0">
        <td>
          <div>${row.name}</div>
          <div class="channel-promotion-meta">促销编码：<button class="link-button" type="button" data-channel-promotion-action="detail">${row.code}</button></div>
          <div class="channel-promotion-meta">平台促销编码：${row.channelId}</div>
        </td>
        <td><span class="cc-channel-badge" data-channel-badge="${badge}" role="img" aria-label="${row.channel}" title="${row.channel}">${label}</span></td>
        <td><div>${row.storeName}</div><div class="channel-promotion-meta">门店编码：${row.store}</div></td>
        <td><div>${formatTime(row.start)} ~</div><div>${formatTime(row.end)}</div></td>
        <td><div>类型：${row.type}</div><div>来源：${row.source}</div></td>
        <td>${row.price}</td>
        <td><span class="promotion-status" data-status="${row.status}">${row.status}</span></td>
        <td><div>创建：${formatTime(row.created)}</div><div>更新：${formatTime(row.updated)}</div></td>
        <td><div class="promotion-row-actions">${buttons}</div></td>
      </tr>`;
  }

  function renderSelection() {
    for (const row of body.querySelectorAll("[data-channel-promotion-row]")) {
      const active = selected.has(Number(row.dataset.channelPromotionRow));
      row.classList.toggle("selected", active);
      row.setAttribute("aria-selected", String(active));
    }
  }

  function render() {
    const { code, name, start, end, createdStart, createdEnd, products, store, channel, source, status, type } = conditions;
    const productCodes = products.split(/[,，]/).map(value => value.trim()).filter(Boolean);
    matches = rows.filter(row =>
      row.business === business &&
      (!code.trim() || row.code === code.trim()) &&
      row.name.includes(name.trim()) &&
      (!productCodes.length || productCodes.includes(row.product)) &&
      (!store || row.store === store) &&
      (!channel || row.channel === channel) &&
      (!source || row.source === source) &&
      (!status || row.status === status) &&
      (!type || row.type === type) &&
      (!createdStart || row.created >= createdStart) &&
      (!createdEnd || row.created <= createdEnd) &&
      (!start || row.end >= start) &&
      (!end || row.start <= end)
    );
    totalPages = Math.max(1, Math.ceil(matches.length / pagination.size));
    currentPage = Math.min(currentPage, totalPages);
    visibleRows = matches.slice((currentPage - 1) * pagination.size, currentPage * pagination.size);
    body.innerHTML = visibleRows.map(formatRow).join("") ||
      '<tr><td colspan="9" class="promotion-empty">暂无符合条件的渠道促销</td></tr>';
    pagination.render(currentPage, totalPages);
    exportButton.disabled = !matches.length;
    renderSelection();
  }

  function changePage(number) {
    currentPage = Math.min(totalPages, Math.max(1, Math.trunc(number) || 1));
    table.parentElement.scrollTop = 0;
    render();
  }

  function setExpanded(expanded) {
    fields.classList.toggle("expanded", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "收起筛选" : "展开筛选");
    filterDates.close();
  }

  function renderStoreOptions() {
    storeFilter.replaceChildren(new Option("请选择", ""), ...stores[business].map(([code, name]) =>
      new Option(`${name}（${code}）`, code)));
  }

  toggle.addEventListener("click", () => setExpanded(!fields.classList.contains("expanded")));
  page.querySelector(".channel-promotion-business").addEventListener("change", event => {
    business = event.target.value;
    renderStoreOptions();
    conditions.store = "";
    selected.clear();
    changePage(1);
  });

  filters.addEventListener("submit", event => {
    event.preventDefault();
    conditions = values();
    selected.clear();
    filterDates.close();
    changePage(1);
    showToast(matches.length ? `查询完成，共 ${matches.length} 条渠道促销` : "查询完成，暂无渠道促销");
  });
  filters.addEventListener("reset", event => {
    event.preventDefault();
    filters.querySelectorAll("input, select").forEach(field => { field.value = ""; });
    setDefaults();
    conditions = values();
    selected.clear();
    filterDates.close();
    filterDates.sync();
    changePage(1);
    showToast("查询条件已重置");
  });

  function toggleRow(event) {
    const row = event.target.closest("[data-channel-promotion-row]");
    if (!row || event.target.closest("button")) return;
    if (event.type === "keydown") {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
    }
    const id = Number(row.dataset.channelPromotionRow);
    if (!selected.delete(id)) selected.add(id);
    renderSelection();
  }
  body.addEventListener("click", toggleRow);
  body.addEventListener("keydown", toggleRow);

  function showDialog(title, content, label, action) {
    dialog.querySelector("h2").textContent = title;
    dialogBody.innerHTML = content;
    submitAction = action;
    dialogSubmit.hidden = !action;
    dialogSubmit.disabled = false;
    if (action) dialogSubmit.textContent = label;
    if (!dialog.open) dialog.showModal();
    else if (action) (dialogBody.querySelector("input") || dialogSubmit).focus();
  }

  function showDetail(row) {
    const details = [
      ["商品信息", `${row.productName}（${row.product}）`], ["渠道", row.channel],
      ["门店", `${row.storeName}（${row.store}）`], ["活动信息", `${row.name}（${row.code}）`],
      ["活动类型", row.type], ["活动来源", row.source],
      ["活动时间", `${formatTime(row.start)} ~ ${formatTime(row.end)}`],
      ["活动价", row.price], ["平台促销编码", row.channelId], ["活动状态", row.status],
      ["创建时间", formatTime(row.created)], ["更新时间", formatTime(row.updated)]
    ];
    showDialog("活动详情", `<dl>${details.map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join("")}</dl>`);
  }

  function addTask(label, count) {
    tasks.unshift({ label, count, business, time: formatTime(localTimestamp()) });
  }

  function showTasks() {
    const items = tasks.map(task =>
      `<li><div>${task.label}<small>${task.business} · ${task.time}</small></div><div>${task.count === null ? "模拟上传" : task.count + " 条 · 已完成"}</div></li>`);
    showDialog("查看任务", items.length ? `<ul class="channel-promotion-task-list">${items.join("")}</ul>` : "<p>暂无任务</p>");
  }

  function confirmVoid(label, targets, recordTask) {
    if (!targets.length) return;
    const message = recordTask
      ? `演示模式仅按列表选中项匹配，未读取文件内容。确认对 ${targets.length} 条渠道促销执行「${label}」？`
      : `确认${label}这 ${targets.length} 条渠道促销？`;
    const content = `<div class="promotion-confirm-notice"><i aria-hidden="true">i</i><p>${message}</p></div>`;
    showDialog(label, content, "确认", () => {
      const time = localTimestamp();
      for (const row of targets) {
        row.status = "失效";
        row.updated = time;
        selected.delete(row.id);
      }
      if (recordTask) addTask(label, targets.length);
      render();
      dialog.close();
      showToast(`${label}完成，共 ${targets.length} 条`);
    });
  }

  function toggleMenu(open) {
    menu.hidden = !open;
    moreButton.setAttribute("aria-expanded", String(open));
  }
  moreButton.addEventListener("click", () => toggleMenu(menu.hidden));
  document.addEventListener("click", event => {
    if (!menu.hidden && !moreButton.parentElement.contains(event.target)) toggleMenu(false);
  });
  moreButton.parentElement.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      toggleMenu(false);
      moreButton.focus();
    }
  });
  const uploadDialog = page.querySelector(".channel-void-upload");
  const uploadForm = uploadDialog.querySelector("form");
  const workbook = uploadForm.elements.workbook;
  const fileName = uploadForm.querySelector("[data-upload-name]");
  const uploadStatus = uploadForm.querySelector("[role=status]");
  const template = uploadForm.querySelector("[download]");
  const validWorkbook = file => file && /\.xlsx$/i.test(file.name);

  uploadForm.querySelector("[data-choose-file]").addEventListener("click", () => workbook.click());
  uploadForm.querySelectorAll("[data-upload-close]").forEach(button => {
    button.addEventListener("click", () => uploadDialog.close());
  });
  template.addEventListener("click", () => { uploadStatus.textContent = "已发起下载"; });
  workbook.addEventListener("change", () => {
    const file = workbook.files[0];
    if (file && !validWorkbook(file)) workbook.value = "";
    fileName.textContent = fileName.title = workbook.files[0]?.name || "";
    uploadStatus.textContent = file && !validWorkbook(file) ? "仅支持xlsx文件" : "";
  });
  menu.addEventListener("click", event => {
    const button = event.target.closest("[data-void-scope]");
    if (!button) return;
    toggleMenu(false);
    moreButton.focus();
    uploadForm.reset();
    fileName.textContent = fileName.title = uploadStatus.textContent = "";
    uploadForm.querySelector("h2").textContent = button.textContent;
    uploadForm.dataset.scope = button.dataset.voidScope;
    template.download = button.textContent + "模板.xlsx";
    template.href = "assets/templates/" + template.download;
    uploadDialog.showModal();
  });

  uploadForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!validWorkbook(workbook.files[0])) {
      uploadStatus.textContent = "请选择文件";
      return;
    }
    const label = uploadForm.querySelector("h2").textContent;
    uploadDialog.close();
    // 原型只演示上传，未选行时不修改列表中的任何记录。
    const chosen = matches.filter(row => selected.has(row.id));
    if (!chosen.length) {
      addTask(label, null);
      showToast("已创建演示任务，可在查看任务中查看");
      return;
    }
    // 演示范围限定在当前业态，同城规则按促销编码、平台规则按渠道活动 ID 归组。
    const scope = uploadForm.dataset.scope;
    const targets = rows.filter(row => row.business === business && row.status !== "失效" &&
      chosen.some(item => {
        if (scope === "cityRule") return row.code === item.code;
        if (scope === "platformRule") return row.channel === item.channel && row.channelId === item.channelId;
        if (scope === "ruleProduct") return row.code === item.code && row.product === item.product;
        return row.id === item.id;
      }));
    if (!targets.length) return showToast("没有可作废的渠道促销");
    confirmVoid(label, targets, true);
  });

  const toolbarActions = {
    export: () => {
      addTask("导出渠道促销", matches.length);
      showToast(`导出任务已创建，共 ${matches.length} 条`);
    },
    tasks: showTasks
  };

  page.addEventListener("click", event => {
    const button = event.target.closest("[data-channel-promotion-action]");
    if (!button) return;
    const action = button.dataset.channelPromotionAction;
    const tableRow = button.closest("[data-channel-promotion-row]");
    if (!tableRow) {
      toolbarActions[action]();
      return;
    }
    const row = rows.find(item => item.id === Number(tableRow.dataset.channelPromotionRow));
    if (action === "detail") showDetail(row);
    else if (action === "void") confirmVoid("作废", [row], false);
  });

  dialog.querySelectorAll(".channel-promotion-dialog-close").forEach(button => {
    button.addEventListener("click", () => dialog.close());
  });
  dialogForm.addEventListener("submit", event => {
    event.preventDefault();
    submitAction?.();
  });

  renderStoreOptions();
  bindPromotionColumnResize(table, [204, 60, 130, 180, 96, 76, 94, 202]);
  render();
})();
