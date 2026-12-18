(() => {
  const page = document.getElementById("cityPromotionPage");
  const filters = page.querySelector(".promotion-filters");
  const fields = page.querySelector(".promotion-filter-fields");
  const toggle = page.querySelector(".promotion-filter-toggle");
  const businessDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });
  function setDefaultCreatedRange() {
    const now = Date.now();
    filters.elements.createdStart.value = businessDate.format(now - 86400000) + "T00:00:00";
    filters.elements.createdEnd.value = businessDate.format(now) + "T23:59:59";
  }
  setDefaultCreatedRange();
  const filterDates = bindPromotionDateRanges(filters);
  const table = page.querySelector(".promotion-table");
  const channelOptions = [
    ["mt", "美团外卖", "美"],
    ["ele", "淘宝闪购", "淘"],
    ["jd", "京东到家", "京"],
    ["dou", "抖店", "抖"]
  ];
  const channelBadges = keys => channelOptions.filter(([key]) => !keys || keys.includes(key)).map(([key, name, label]) =>
    `<span class="cc-channel-badge" data-channel-badge="${key}" role="img" aria-label="${name}" title="${name}">${label}</span>`
  ).join("");
  const body = table.tBodies[0];
  const pagination = bindPromotionPagination(page, changePage);
  const dialog = page.querySelector(".promotion-dialog");
  const dialogForm = dialog.querySelector("form");
  const dialogBody = dialog.querySelector(".promotion-dialog-body");
  const dialogSubmit = dialog.querySelector('[type="submit"]');

  const referenceStart = "2026-12-14T00:00:00";
  const referenceEnd = "2026-12-17T23:59:59";
  // ERP 批量同步演示，同一批门店的操作时间相差几秒。
  const syncSeconds = ["01", "02", "03", "03", "06", "07", "08", "15", "17", "19"];
  const singleStorePromotions = [
    ["30983880666", "666店单店促销", "2026-12-14T09:19:02", "2026-12-14T09:28:33", "2026-12-14T23:59:59"],
    ["30979730674", "674店时点", "2026-12-14T08:50:47", "2026-12-14T09:00:00", "2026-12-14T23:59:59"],
    ["30976550605", "605店12.14–12.17", "2026-12-14T08:38:21", "2026-12-14T08:45:00"],
    ["30976080669", "669店12.15–12.17", "2026-12-14T08:35:52", "2026-12-15T00:00:00", referenceEnd, "待激活"],
    ["30944400649", "社区649店单店促销", "2026-12-13T17:02:49"],
    ["30943880617", "社区617店单店促销", "2026-12-13T17:00:59"],
    ["30934020616", "社区616店单店促销", "2026-12-13T15:35:09"],
    ["30924790619", "社区619店单店促销", "2026-12-13T13:01:30"],
    ["30924760652", "社区652店单店促销", "2026-12-13T12:58:56"],
    ["30922590667", "社区667店单店促销", "2026-12-13T11:00:29"]
  ].map(([code, name, created, start = referenceStart, end = referenceEnd, status = "已生效"], index) => ({
    code, name, created, start, end, status,
    updated: (created.startsWith("2026-12-13") ? "2026-12-13T18:40:" : "2026-12-14T09:40:") + syncSeconds[index]
  }));

  const freshFoodPromotions = [
    684, 641, 660, 682, 683, 608, 609, 628, 606, 626,
    656, 678, 653, 675, 697, 676, 652, 674, 696, 650
  ].map((store, index) => ({
    code: `30813540${store}`,
    name: `12.14–12.17生鲜促销（${store}店）`,
    created: "2026-12-11T17:23:35",
    updated: "2026-12-11T17:36:" + String(index + 1).padStart(2, "0"),
    start: referenceStart,
    end: referenceEnd,
    status: "已生效"
  }));

  // 补充不同来源与活动状态，便于演示筛选和各状态的操作入口。
  const extraPromotions = [
    ["30790600666", "666店周中蔬菜特价", "ERP", "待激活", "12-16", "12-18"],
    ["30790500674", "674店乳品早餐特价", "三方", "待激活", "12-17", "12-19"],
    ["30790400605", "605店晚间鲜食特价", "三方", "待激活", "12-15", "12-17"],
    ["30790300669", "669店水果拼盘特价", "ERP", "已生效", "12-14", "12-16"],
    ["30790200649", "社区649店鲜肉限时特价", "ERP", "已生效", "12-14", "12-14"],
    ["30790100617", "社区617店熟食特价", "三方", "已作废", "12-15", "12-16"],
    ["30790000616", "社区616店烘焙单店特价", "ERP", "已作废", "12-14", "12-15"],
    ["30789900619", "社区619店周末水果特价", "ERP", "已过期", "12-12", "12-13"],
    ["30789800652", "社区652店海鲜单店特价", "三方", "已过期", "12-11", "12-13"],
    ["30789700667", "社区667店蔬菜限时特价", "ERP", "已过期", "12-10", "12-12"]
  ].map(([code, name, source, status, startDay, endDay]) => ({
    code, name, source, status, type: "特价",
    created: "2026-12-09T16:30:00",
    start: `2026-${startDay}T08:00:00`,
    end: `2026-${endDay}T23:59:59`,
    ...(status === "已作废" && { updated: "2026-12-14T08:00:00" }),
    ...(status === "已过期" && { updated: `2026-${endDay}T23:59:59` })
  }));

  const currentCreator = "肖伟虎";
  const creators = ["系统", currentCreator];

  const rows = [...singleStorePromotions, ...freshFoodPromotions, ...extraPromotions].map(({
    code, name, start, end, status, created, updated = created, source = "ERP", type = "定价"
  }, index) => ({
    id: index + 1,
    creator: source === "ERP" ? "system" : creators[index % creators.length],
    operator: source === "三方" ? creators[index % creators.length] : "",
    code, name, start, end, status, created, updated, source, type,
    products: [String(10010001 + index), "10010100"]
  }));
  // 在默认日期范围内保留一条三方示例，便于对照两种来源的操作信息。
  const today = businessDate.format();
  rows.unshift({
    id: rows.length + 1, code: "30983880667", name: "社区店生鲜特价", creator: "张三", operator: "张三",
    created: today + "T11:44:00", updated: today + "T11:44:04",
    start: today + "T12:00:00", end: today + "T23:59:59",
    source: "三方", type: "特价", status: "已生效", products: ["128100079", "110910076"]
  });

  const actionsByStatus = {
    已生效: [],
    待激活: ["编辑", "生效", "作废"],
    已作废: [],
    已过期: []
  };
  const formValues = form => Object.fromEntries(new FormData(form));
  const productCodes = value => [...new Set(value.split(/[,，]/).map(code => code.trim()).filter(Boolean))];
  const escape = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const showTime = value => value.replace("T", " ");
  const infoLines = (person, time) => `${person ? `<div>${escape(person)}</div>` : ""}<div>${showTime(time)}</div>`;
  let nextId = rows.length + 1;
  let nextCode = Math.max(...rows.map(row => Number(row.code))) + 1;
  let currentPage = 1;
  let appliedFilters = formValues(filters);
  let totalPages = 1;
  let submitAction;

  function render() {
    const { code, name, products, source, status, creator, type, activityStart, activityEnd, createdStart, createdEnd } = appliedFilters;
    const codes = productCodes(products);
    const creatorKeyword = creator.trim().toLowerCase();
    const matches = rows.filter(row =>
      (!code.trim() || row.code === code.trim()) &&
      (!name || row.name.toLowerCase().includes(name.trim().toLowerCase())) &&
      (!codes.length || codes.some(product => row.products.includes(product))) &&
      (!source || row.source === source) &&
      (!status || row.status === status) &&
      row.creator.toLowerCase().includes(creatorKeyword) &&
      (!type || row.type === type) &&
      (!activityStart || row.end >= activityStart) &&
      (!activityEnd || row.start <= activityEnd) &&
      (!createdStart || row.created >= createdStart) &&
      (!createdEnd || row.created <= createdEnd)
    );
    const size = pagination.size;
    totalPages = Math.max(1, Math.ceil(matches.length / size));
    currentPage = Math.min(currentPage, totalPages);
    const visibleRows = matches.slice((currentPage - 1) * size, currentPage * size);
    body.innerHTML = visibleRows.map(row => `
      <tr data-promotion-row="${row.id}">
        <td><div>${escape(row.name)}</div><button type="button" class="link-button" data-promotion-action="详情">${row.code}</button></td>
        <td class="promotion-channel-cell"><div class="promotion-channel-badges">${channelBadges(row.channels)}</div></td>
        <td class="promotion-activity-time-cell"><div>${showTime(row.start)} ~</div><div>${showTime(row.end)}</div></td>
        <td class="promotion-activity-status-cell"><span class="promotion-status" data-status="${row.status}">${row.status}</span></td>
        <td><div>类型：${row.type}</div><div>来源：${row.source}</div></td>
        <td class="promotion-info-cell">${infoLines(row.creator, row.created)}</td>
        <td class="promotion-info-cell">${infoLines(row.operator, row.updated)}</td>
        <td><div class="promotion-row-actions">${actionsByStatus[row.status].map(action =>
          `<button type="button" class="link-button" data-promotion-action="${action}">${action}</button>`).join("")}</div></td>
      </tr>`).join("") || '<tr><td class="promotion-empty" colspan="8">暂无符合条件的活动</td></tr>';
    pagination.render(currentPage, totalPages);
    return matches.length;
  }

  function applyFilters(values) {
    appliedFilters = values;
    return changePage(1);
  }

  function setFiltersExpanded(expanded) {
    fields.classList.toggle("expanded", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "收起筛选" : "展开筛选");
    filterDates.close();
  }

  toggle.addEventListener("click", () => setFiltersExpanded(!fields.classList.contains("expanded")));

  filters.addEventListener("submit", event => {
    event.preventDefault();
    const count = applyFilters(formValues(filters));
    filterDates.close();
    showToast(count ? `查询完成，共 ${count} 条活动` : "查询完成，暂无活动");
  });

  filters.addEventListener("reset", event => {
    event.preventDefault();
    filters.querySelectorAll("input, select").forEach(field => { field.value = ""; });
    setDefaultCreatedRange();
    filterDates.sync();
    filterDates.close();
    applyFilters(formValues(filters));
    showToast("查询条件已重置");
  });

  function changePage(number) {
    currentPage = Math.min(totalPages, Math.max(1, Math.trunc(number) || 1));
    table.parentElement.scrollTop = 0;
    return render();
  }

  function showDialog(title, content, submitLabel, submit) {
    dialog.querySelector("h2").textContent = title;
    dialogBody.innerHTML = content;
    dialogSubmit.hidden = !submit;
    if (submit) dialogSubmit.textContent = submitLabel;
    submitAction = submit;
    dialog.showModal();
  }

  function updateTimestamp(row) {
    row.updated = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Shanghai", hour12: false }).replace(" ", "T");
    if (row.source === "三方") row.operator = currentCreator;
  }

  function saveActivity(row, values) {
    const activity = row || {
      id: nextId++, code: String(nextCode++), creator: currentCreator, status: "待激活", type: "特价", source: "三方"
    };
    Object.assign(activity, values);
    updateTimestamp(activity);
    if (!row) {
      activity.created = activity.updated;
      rows.unshift(activity);
      currentPage = 1;
      table.parentElement.scrollTop = 0;
    }
    render();
    showToast(row ? "活动已保存" : "活动已创建");
  }

  const openEditor = bindPromotionEditor(page, saveActivity);

  function showEditor(row) {
    // 旧演示记录只有商品编码，保留原编辑入口，避免给它们补写虚构的门店和价格。
    if (!row || row.items) return openEditor(row);
    showDialog("编辑活动", `
      <label class="promotion-field"><span>活动名称：</span><input name="name" maxlength="80" required value="${escape(row?.name || "")}" /></label>
      <div class="promotion-field" role="group" aria-labelledby="promotionEditorDateLabel">
        <span id="promotionEditorDateLabel">活动时间：</span>
        <div class="promotion-date-control" data-promotion-date-range="活动时间" data-range-required>
          <button type="button" class="select-like promotion-date-trigger" aria-expanded="false">开始时间 至 截止时间</button>
          <input type="hidden" name="start" value="${row?.start || ""}" />
          <input type="hidden" name="end" value="${row?.end || ""}" />
        </div>
      </div>
      <label class="promotion-field"><span>商品编码：</span><input name="products" required value="${escape(row?.products.join("，") || "")}" placeholder="支持多码，用逗号隔开" /></label>
    `, "保存", () => {
      const { name, start, end, products } = dialogForm.elements;
      const codes = productCodes(products.value);
      name.setCustomValidity(name.value.trim() ? "" : "请输入活动名称");
      products.setCustomValidity(codes.length ? "" : "请输入商品编码");
      if (!name.reportValidity()) return;
      if (!start.value || !end.value) {
        editorDates.open("请选择开始和截止时间");
        return;
      }
      if (!products.reportValidity()) return;
      saveActivity(row, { name: name.value.trim(), start: start.value, end: end.value, products: codes });
      dialog.close();
    });
    const editorDates = bindPromotionDateRanges(dialogBody);
  }

  function showDetails(row) {
    const items = [
      ["促销编码", row.code],
      ["活动名称", row.name],
      ["活动时间", `${showTime(row.start)} ~ ${showTime(row.end)}`],
      ["活动状态", row.status],
      ["活动类型", row.type],
      ["活动来源", row.source],
      ["商品编码", row.products.join("，")],
      ["创建人", row.creator],
      ["创建时间", showTime(row.created)]
    ];
    if (row.operator) items.push(["操作人", row.operator]);
    items.push(["操作时间", showTime(row.updated)]);
    if (row.items) {
      items.splice(2, 0,
        ["活动描述", row.description],
        ["选择业态", row.business],
        ["活动渠道", channelOptions.filter(([key]) => row.channels.includes(key)).map(([, name]) => name).join("、")],
        ["已选门店", row.stores.join("、")]
      );
      items.push(["商品信息", row.items.map(item => {
        const value = item.method === "不补偿" ? "" : item.amount + (item.method === "特供价" ? "元" : "%");
        return `${item.name}（${item.code}），活动价 ${item.price} 元，${item.method}${value}`;
      }).join("；")]);
    }
    showDialog("活动详情", `<dl>${items.map(([label, value]) => `<dt>${label}</dt><dd>${escape(value)}</dd>`).join("")}</dl>`);
  }

  function confirmAction(action, row) {
    const message = `确定${action}「${escape(row.name)}」？`;
    const notice = action === "生效" ? message : `<div class="promotion-confirm-notice"><i aria-hidden="true">i</i><p>${message}</p></div>`;
    showDialog(`${action}活动`, `<div>${notice}</div>`, `确认${action}`, () => {
      row.status = action === "生效" ? "已生效" : "已作废";
      updateTimestamp(row);
      render();
      dialog.close();
      showToast(`活动${row.status}`);
    });
  }

  page.addEventListener("click", event => {
    const button = event.target.closest("[data-promotion-action]");
    if (!button) return;
    const action = button.dataset.promotionAction;
    const id = Number(button.closest("[data-promotion-row]")?.dataset.promotionRow);
    const row = rows.find(activity => activity.id === id);
    if (action === "创建活动") showEditor();
    else if (action === "编辑") showEditor(row);
    else if (action === "详情") showDetails(row);
    else confirmAction(action, row);
  });

  dialog.querySelectorAll(".promotion-dialog-close").forEach(button => {
    button.addEventListener("click", () => dialog.close());
  });
  dialogForm.addEventListener("input", () => {
    dialogForm.querySelectorAll("input").forEach(input => input.setCustomValidity(""));
  });
  dialogForm.addEventListener("submit", event => {
    event.preventDefault();
    submitAction?.();
  });

  bindPromotionColumnResize(table, [146, 106, 182, 94, 106, 170, 170]);
  render();
})();
