function bindPromotionEditor(page, save) {
  const list = page.querySelector(".promotion-card");
  const form = page.querySelector(".promotion-editor");
  const fields = form.elements;
  const dates = bindPromotionDateRanges(form);
  const feedback = form.querySelector(".promotion-editor-actions [role=alert]");
  const channels = [...fields.channels];
  const dateTrigger = form.querySelector(".promotion-date-trigger");
  dateTrigger.addEventListener("focus", () => {
    if (fields.start.value && fields.end.value) feedback.textContent = "";
  });
  const stores = {
    综超: [
      ["1", "甜水园"], ["112", "石佛营"], ["114", "府前东街"], ["116", "里仁街"],
      ["120", "怀柔"], ["143", "红松园北里"], ["147", "南皋路"], ["148", "北苑"],
      ["15", "东坝"], ["154", "东关"], ["155", "金顶街"], ["156", "古城南路"],
      ["157", "双井"], ["158", "望京"], ["16", "酒仙桥"], ["160", "团结湖"],
      ["161", "八里庄"], ["162", "十里堡"], ["163", "劲松"], ["165", "朝阳公园"],
      ["17", "将台路"], ["18", "和平里"], ["19", "芍药居"], ["2", "东直门"],
      ["20", "安贞"], ["21", "双桥"], ["22", "常营"], ["23", "管庄"],
      ["24", "孙河"], ["25", "百子湾"], ["26", "红庙"], ["27", "垡头"],
      ["28", "四惠"], ["29", "潘家园"], ["3", "西坝河"], ["30", "三元桥"],
      ["31", "南湖"], ["32", "东大桥"], ["33", "大望路"], ["34", "北沙滩"],
      ["35", "花家地"], ["36", "亚运村"], ["37", "立水桥"], ["38", "双榆树"]
    ].map(([id, name]) => [id, `京客隆（${name}店）`]),
    廊坊: [["2101", "廊坊广阳店"], ["2102", "廊坊安次店"]],
    便利店: [["3101", "望京便利店"], ["3102", "双井便利店"]]
  };
  const examples = [
    { code: "128100079", name: "黔鲜惠冬瓜块", price: "10", method: "特供价", amount: "7" },
    { code: "110910076", name: "鲜美来带鱼段700g", price: "20", method: "不补偿", amount: "" }
  ];
  let editing;
  let selections;
  const currentStores = () => stores[fields.businessType.value];
  const selected = () => selections[fields.businessType.value];

  function syncAll(box, count, total) {
    box.checked = total > 0 && count === total;
    box.indeterminate = count > 0 && count < total;
    box.disabled = !total;
  }

  function updateCounters() {
    for (const input of [fields.name, fields.description]) {
      input.nextElementSibling.textContent = `${input.value.length}/${input.maxLength}`;
    }
  }

  function syncChannels() {
    syncAll(fields.allChannels, channels.filter(input => input.checked).length, channels.length);
  }
  fields.allChannels.addEventListener("change", () => {
    channels.forEach(input => { input.checked = fields.allChannels.checked; });
  });
  channels.forEach(input => input.addEventListener("change", syncChannels));
  fields.name.addEventListener("input", updateCounters);
  fields.description.addEventListener("input", updateCounters);

  const left = form.querySelector("[data-stores]");
  const right = form.querySelector("[data-selected-stores]");
  const storeText = ([id, name]) => `[${id}] ${name}`;
  const matchesStore = input => store => storeText(store).includes(input.value.trim());
  const visibleStores = () => currentStores().filter(matchesStore(fields.storeSearch));

  function renderStores() {
    const list = visibleStores();
    const chosen = selected();
    const visibleSelected = currentStores().filter(([id]) => chosen.has(id)).filter(matchesStore(fields.selectedSearch));
    syncAll(fields.allStores, list.filter(([id]) => chosen.has(id)).length, list.length);
    form.querySelector("[data-store-count]").textContent = `（${list.length}/${currentStores().length}）`;
    form.querySelector("[data-selected-count]").textContent = `（${chosen.size}）`;
    form.querySelector("[data-clear-stores]").disabled = !chosen.size;
    left.innerHTML = list.map(store => `<label><input type="checkbox" value="${store[0]}" ${chosen.has(store[0]) ? "checked" : ""} />${storeText(store)}</label>`).join("") || "未找到门店";
    right.innerHTML = visibleSelected.map(store => `<div>${storeText(store)}<button type="button" class="icon-button" data-remove-store="${store[0]}" aria-label="移除${store[1]}">
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" fill="currentColor"/>
        <path d="M5.5 5.5l5 5m0-5-5 5" stroke="white" stroke-linecap="round"/>
      </svg>
    </button></div>`).join("") || (chosen.size ? "未找到门店" : "暂未选择门店");
  }

  function resetStoreSearch() {
    fields.storeSearch.value = fields.selectedSearch.value = "";
    left.scrollTop = right.scrollTop = 0;
    renderStores();
  }

  for (const radio of fields.businessType) radio.addEventListener("change", resetStoreSearch);
  for (const input of [fields.storeSearch, fields.selectedSearch]) {
    input.addEventListener("input", () => {
      (input === fields.storeSearch ? left : right).scrollTop = 0;
      renderStores();
    });
  }
  fields.allStores.addEventListener("change", () => {
    for (const [id] of visibleStores()) {
      if (fields.allStores.checked) selected().add(id);
      else selected().delete(id);
    }
    renderStores();
  });
  left.addEventListener("change", event => {
    const input = event.target;
    if (input.checked) selected().add(input.value);
    else selected().delete(input.value);
    renderStores();
    left.querySelector(`input[value="${input.value}"]`)?.focus({ preventScroll: true });
  });
  right.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-store]");
    if (!button) return;
    selected().delete(button.dataset.removeStore);
    renderStores();
  });
  form.querySelector("[data-clear-stores]").addEventListener("click", () => {
    selected().clear();
    renderStores();
  });

  const goods = bindPromotionItems(form, page.querySelector(".promotion-item-picker"), examples, {
    currentStores,
    replace(ids) {
      selected().clear();
      for (const id of ids) selected().add(id);
      fields.storeSearch.value = fields.selectedSearch.value = "";
      renderStores();
    }
  });

  function returnToList() {
    dates.close();
    form.hidden = true;
    list.hidden = false;
    const editButton = editing && list.querySelector(`[data-promotion-row="${editing.id}"] [data-promotion-action="编辑"]`);
    (editButton || list.querySelector('[data-promotion-action="创建活动"]')).focus({ preventScroll: true });
  }

  form.querySelector("[data-editor-close]").addEventListener("click", returnToList);
  form.addEventListener("input", () => { feedback.textContent = ""; });
  form.addEventListener("keydown", event => {
    if (event.key === "Enter" && event.target.type === "search") event.preventDefault();
    if (event.key === "Escape" && !event.isComposing && !event.defaultPrevented) returnToList();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    feedback.textContent = "";
    if (!fields.name.value.trim()) {
      fields.name.focus();
      return;
    }
    if (!fields.start.value || !fields.end.value) {
      dateTrigger.scrollIntoView({ block: "nearest" });
      feedback.textContent = "请选择活动开始和截止日期";
      dates.open();
      return;
    }
    const keys = channels.filter(input => input.checked).map(input => input.value);
    if (!keys.length) {
      fields.allChannels.focus();
      feedback.textContent = "请选择活动渠道";
      return;
    }
    const items = goods.validatedItems();
    if (!items) return;
    save(editing, {
      name: fields.name.value.trim(), description: fields.description.value.trim(),
      start: fields.start.value, end: fields.end.value, business: fields.businessType.value,
      channels: keys, stores: currentStores().filter(([id]) => selected().has(id)).map(storeText),
      items, products: items.map(item => item.code)
    });
    returnToList();
  });

  return row => {
    editing = row;
    form.reset();
    feedback.textContent = "";
    form.querySelector("h2").textContent = row ? "编辑活动" : "创建活动";
    fields.name.value = row?.name || "";
    fields.description.value = row?.description || "";
    fields.start.value = row?.start || "";
    fields.end.value = row?.end || "";
    fields.businessType.value = row?.business || "综超";
    channels.forEach(input => { input.checked = !!row?.channels.includes(input.value); });
    selections = { 综超: new Set(), 廊坊: new Set(), 便利店: new Set() };
    for (const store of currentStores()) {
      if (row ? row.stores.includes(storeText(store)) : !["1", "116", "148"].includes(store[0])) selected().add(store[0]);
    }
    dates.sync();
    updateCounters();
    syncChannels();
    resetStoreSearch();
    goods.reset(row?.items || examples);
    list.hidden = true;
    form.hidden = false;
    form.querySelector(".promotion-editor-content").scrollTop = 0;
    fields.name.focus({ preventScroll: true });
  };
}

function bindPromotionItems(form, picker, examples, storeSelection) {
  const table = form.querySelector(".promotion-items");
  const body = table.tBodies[0];
  const pagination = bindPromotionPagination(form, render);
  bindPromotionColumnResize(table, [56, 110, 145, 90, 108, 145, 202]);
  const feedback = form.querySelector(".promotion-editor-actions [role=alert]");
  const search = form.elements.itemSearch;
  const pickerSearch = picker.querySelector("[type=search]");
  const catalog = picker.querySelector(".promotion-catalog");
  const queryForm = pickerSearch.form;
  const catalogBody = catalog.querySelector("tbody");
  const catalogNav = picker.querySelector(".promotion-pagination");
  const catalogPagination = bindPromotionPagination(catalogNav, renderCatalogPage);
  let matchingRows = [];
  const checkAll = catalog.querySelector("thead input");
  const importer = picker.querySelector(".promotion-import");
  const file = importer.querySelector("input");
  const runImport = importer.querySelector("[data-run-import]");
  const result = importer.querySelector(".promotion-import-result");
  const fileName = importer.querySelector("[data-file-name]");
  const storeHint = importer.querySelector("[data-store-hint]");
  const templateStatus = importer.querySelector("[data-template-status]");
  let sourceFile;
  let importedItems = [];
  const error = picker.querySelector("[role=alert]");
  let items = [];
  let pageNumber = 1;
  let catalogItems;
  const sampleProducts = [
    { code: "10127818", name: "L散称雀巢金装榛子燕麦巧克力", barcode: "2173321" },
    { code: "10127808", name: "蔬菜大肉扒面包J", barcode: "6977834752105" },
    { code: "10127817", name: "L散称雀巢金装蔓越莓燕麦巧克力", barcode: "2173320" },
    { code: "10127813", name: "L散称徐福记巴旦木牛轧糖", barcode: "2173316" },
    { code: "10127809", name: "全麦核桃黄油果J", barcode: "6977834752099" }
  ];
  // 本地目录没有售价，按商品编码提供只读演示价，与可编辑的活动价独立。
  const salePrices = {
    "10127818": 39.9, "10127808": 8.9, "10127817": 39.9, "10127813": 29.9, "10127809": 9.9,
    "128100079": 12.8, "110910076": 25.9, "10112589": 9.9, "10109193": 2.5,
    "10109196": 3.5, "10109194": 4.9, "10111107": 29.9, "10112787": 15.9,
    "10112784": 12.9, "151603073": 49.9, "10023594": 12.8, "1100166": 45.9,
    "1100188": 28.9, "11400886": 69.9, "11400891": 49.9, "11201943": 89.9,
    "11000543": 9.9, "11000652": 18.9, "11001066": 12.9, "11000444": 29.9,
    "11002800": 19.9, "11002799": 8.9, "11000926": 25.9, "11001054": 15.9,
    "11002372": 5.9, "11002371": 8.9
  };
  const methods = ["特供价", "不补偿", "供应商承担比例"];
  const blankItem = ({ code, name }, price = "") => ({ code, name, price, method: "不补偿", amount: "" });
  const currency = value => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && /^\d+(\.\d{1,2})?$/.test(value);

  function render(number) {
    const pages = Math.max(1, Math.ceil(items.length / pagination.size));
    pageNumber = Math.max(1, Math.min(pages, Math.trunc(number) || 1));
    const offset = (pageNumber - 1) * pagination.size;
    body.innerHTML = items.slice(offset, offset + pagination.size).map((item, i) => `
      <tr data-index="${offset + i}">
        <td>${offset + i + 1}</td><td>${ccEscape(item.code)}</td><td>${ccEscape(item.name)}</td>
        <td>${salePrices[item.code]?.toFixed(2) ?? "—"}</td>
        <td><input type="number" min="0" step="0.01" aria-label="活动价" data-key="price" value="${item.price}" /></td>
        <td><select aria-label="补偿方式" data-key="method">${methods.map(method =>
          `<option ${item.method === method ? "selected" : ""}>${method}</option>`).join("")}</select></td>
        <td><input type="number" min="0" step="0.01" aria-label="特供价或供应商承担比例" data-key="amount" value="${item.amount}" ${item.method === "不补偿" ? "disabled" : ""} ${item.method === "供应商承担比例" ? 'max="100"' : ""} /></td>
        <td><button class="link-button" type="button" data-remove-item>删除</button></td>
      </tr>`).join("") || '<tr><td colspan="8" class="promotion-empty">暂无商品</td></tr>';
    pagination.render(pageNumber, pages);
    table.parentElement.scrollTop = 0;
  }

  body.addEventListener("input", event => {
    const input = event.target;
    const key = input.dataset.key;
    if (!key) return;
    const row = input.closest("tr");
    const item = items[row.dataset.index];
    item[key] = input.value;
    if (key === "method") {
      const amount = row.querySelector("[data-key=amount]");
      item.amount = amount.value = "";
      amount.disabled = input.value === "不补偿";
      amount.max = input.value === "供应商承担比例" ? "100" : "";
    }
  });
  body.addEventListener("click", event => {
    if (!event.target.closest("[data-remove-item]")) return;
    items.splice(Number(event.target.closest("tr").dataset.index), 1);
    render(pageNumber);
  });
  form.querySelector("[data-clear-items]").addEventListener("click", () => {
    items = [];
    render(1);
  });

  function append(batch) {
    const existing = new Set(items.map(item => item.code));
    const first = items.length;
    for (const item of batch) {
      if (!existing.has(item.code)) {
        items.push(item);
        existing.add(item.code);
      }
    }
    if (first === items.length) {
      (picker.open ? error : feedback).textContent = "商品已添加，请勿重复添加";
      return;
    }
    if (picker.open) picker.close();
    search.value = feedback.textContent = "";
    render(Math.floor(first / pagination.size) + 1);
    body.querySelector(`[data-index="${first}"] [data-key=price]`).focus();
  }

  function matches(query) {
    const keyword = query.trim().toLowerCase();
    return [...catalogItems.values()].filter(item => item.code.includes(keyword) || item.name.toLowerCase().includes(keyword));
  }

  function updateSelection() {
    const available = [...catalogBody.querySelectorAll("tr:not([hidden]) input:enabled")];
    const count = available.filter(input => input.checked).length;
    checkAll.disabled = !available.length;
    checkAll.checked = count > 0 && count === available.length;
    checkAll.indeterminate = count > 0 && count < available.length;
    error.textContent = "";
  }

  function renderCatalogPage(number) {
    const size = catalogPagination.size;
    const pages = Math.max(1, Math.ceil(matchingRows.length / size));
    const current = Math.max(1, Math.min(pages, Math.trunc(number) || 1));
    const offset = (current - 1) * size;
    // 只切换行的可见性，保留跨页、跨查询的勾选。
    const visible = new Set(matchingRows.slice(offset, offset + size));
    for (const row of catalogBody.querySelectorAll("tr[data-product]")) row.hidden = !visible.has(row);
    catalogBody.querySelector(".promotion-empty").parentElement.hidden = matchingRows.length > 0;
    catalogNav.querySelector("[data-catalog-total]").textContent = `共 ${matchingRows.length} 条`;
    catalogPagination.render(current, pages);
    catalog.scrollTop = catalog.scrollLeft = 0;
    updateSelection();
  }

  function filterCatalog() {
    const keyword = pickerSearch.value.trim().toLowerCase();
    matchingRows = [...catalogBody.querySelectorAll("tr[data-product]")].filter(row => row.dataset.product.includes(keyword));
    renderCatalogPage(1);
  }

  queryForm.addEventListener("submit", event => {
    event.preventDefault();
    filterCatalog();
  });
  queryForm.addEventListener("reset", event => {
    event.preventDefault();
    pickerSearch.value = "";
    filterCatalog();
    pickerSearch.focus();
  });
  checkAll.addEventListener("change", () => {
    for (const input of catalogBody.querySelectorAll("tr:not([hidden]) input:enabled")) {
      input.checked = checkAll.checked;
    }
    updateSelection();
  });
  catalogBody.addEventListener("change", updateSelection);
  catalogBody.addEventListener("click", event => {
    if (event.target.matches("input")) return;
    event.target.closest("tr")?.querySelector("input:enabled")?.click();
  });

  const template = importer.querySelector("[download]");
  const selectFile = importer.querySelector("[data-select-file]");
  let importingStores = false;

  function openPicker(mode = "catalog") {
    const importing = mode !== "catalog";
    importingStores = mode === "stores";
    importer.querySelector(".promotion-store-notice").hidden = !importingStores;
    importer.querySelector("[data-result-label]").hidden = result.hidden = importingStores;
    const target = importingStores ? "门店" : "商品";
    const columns = importingStores ? "门店编码" : "商品编码,活动价";
    template.download = `促销${target}导入模板.csv`;
    template.href = `data:text/csv;charset=utf-8,%EF%BB%BF${columns}%0D%0A`;
    file.setAttribute("aria-label", `选择${target}文件`);
    selectFile.title = "支持 CSV、TXT 文件，也可直接粘贴" + columns.replace(",", "和");
    picker.querySelector("h2").textContent = importing ? "批量导入" + target : "选择商品";
    queryForm.hidden = catalog.hidden = catalogNav.hidden = importing;
    importer.hidden = !importing;
    picker.querySelector("footer [data-picker-close]").textContent = importing ? "关闭" : "取消";
    file.value = "";
    selectSource(null);
    if (!importing) {
      pickerSearch.value = search.value;
      const present = new Set(items.map(item => item.code));
      catalogBody.innerHTML = [...catalogItems.values()].map(({ code, name, articleNo = "", barcode = "" }) => {
        const values = [code, name, articleNo, barcode];
        return `<tr data-product="${ccEscape(values.join(" ").toLowerCase())}">
          <td><input type="checkbox" value="${ccEscape(code)}" aria-label="${ccEscape(name)}" ${present.has(code) ? "checked disabled" : ""} /></td>
          ${values.map(value => `<td>${ccEscape(value)}</td>`).join("")}
        </tr>`;
      }).join("") + '<tr hidden><td class="promotion-empty" colspan="5">暂无商品</td></tr>';
      filterCatalog();
    }
    picker.showModal();
    if (!importing) pickerSearch.focus();
  }

  function addItem() {
    const query = search.value.trim();
    const candidates = matches(query);
    const item = catalogItems.get(query) || candidates.find(item => item.name === query) || (candidates.length === 1 && candidates[0]);
    if (item) append([blankItem(item)]);
    else if (/^\d+$/.test(query)) append([blankItem({ code: query, name: "演示商品" + query })]);
    else openPicker();
  }

  form.querySelector("[data-add-item]").addEventListener("click", () => openPicker());
  search.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addItem();
  });
  form.querySelector("[data-pick-item]").addEventListener("click", () => openPicker());
  form.querySelector("[data-import-stores]").addEventListener("click", () => openPicker("stores"));
  form.querySelector("[data-import-items]").addEventListener("click", () => openPicker("products"));
  picker.querySelectorAll("[data-picker-close]").forEach(button => button.addEventListener("click", () => picker.close()));
  function selectSource(source) {
    sourceFile = source;
    storeHint.hidden = true;
    templateStatus.textContent = "";
    importedItems = [];
    error.textContent = "";
    fileName.textContent = fileName.title = source?.name || "";
    result.classList.remove("has-result");
    result.textContent = "暂无导入结果";
    runImport.disabled = !source;
  }

  template.addEventListener("click", () => {
    templateStatus.textContent = "已发起下载";
  });
  selectFile.addEventListener("click", () => file.click());
  file.addEventListener("change", () => {
    selectSource(file.files[0]);
    file.value = "";
  });
  picker.addEventListener("paste", event => {
    if (importer.hidden) return;
    const content = event.clipboardData.getData("text/plain");
    if (!content.trim()) return;
    event.preventDefault();
    selectSource(new File([content], importingStores ? "粘贴的门店.txt" : "粘贴的商品.txt"));
  });

  function parseProducts(content, details) {
    const existing = new Set(items.map(item => item.code));
    content.split(/\r?\n/).forEach((line, index) => {
      if (!line.trim()) return;
      const [code, price = "", extra] = line.trim().split(/[,，\t]/).map(value => value.trim());
      if (code === "商品编码") return;
      if (!/^\d+$/.test(code) || (price && !currency(price)) || extra !== undefined) {
        details.push(`第 ${index + 1} 行格式错误，请按“商品编码,活动价”填写`);
      } else if (existing.has(code)) {
        details.push(`第 ${index + 1} 行商品 ${code} 重复`);
      } else {
        existing.add(code);
        importedItems.push(blankItem(catalogItems.get(code) || { code, name: "演示商品" + code }, price));
      }
    });
  }

  runImport.addEventListener("click", async () => {
    const source = sourceFile;
    runImport.disabled = true;
    error.textContent = "";
    importedItems = [];
    result.textContent = "正在读取文件…";
    let content;
    try {
      content = await source.text();
    } catch {
      if (source === sourceFile) {
        (importingStores ? error : result).textContent = "文件读取失败，请重新选择";
        runImport.disabled = false;
      }
      return;
    }
    if (source !== sourceFile || !picker.open) return;
    if (importingStores) {
      const available = new Set(storeSelection.currentStores().map(([id]) => id));
      const codes = new Set(content.split(/[,，\s]+/).filter(id => id && id !== "门店编码"));
      importedItems = [...codes].filter(id => available.has(id));
      const skipped = codes.size - importedItems.length;
      if (!importedItems.length) error.textContent = "未找到当前业态的有效门店，请重新选择文件";
      else if (skipped) error.textContent = `有 ${skipped} 个门店编码未匹配，确定后仅保留匹配的 ${importedItems.length} 家门店`;
      else {
        storeHint.hidden = false;
        storeHint.textContent = "请点击「确定」完成导入";
      }
      runImport.disabled = false;
      return;
    }
    const details = [];
    parseProducts(content, details);
    result.classList.add("has-result");
    result.textContent = [
      `可导入 ${importedItems.length} 条，跳过 ${details.length} 条。`,
      importedItems.length ? "点击「确定」添加到活动商品列表。" : "请检查文件后重新选择。",
      ...details
    ].join("\n");
    result.scrollTop = 0;
    runImport.disabled = false;
  });
  picker.querySelector("[data-confirm-items]").addEventListener("click", () => {
    if (importer.hidden) {
      const batch = [...catalogBody.querySelectorAll("input:checked:not(:disabled)")].map(input => blankItem(catalogItems.get(input.value)));
      if (batch.length) append(batch);
      else error.textContent = "请选择要添加的商品";
      return;
    }
    if (!importedItems.length) {
      error.textContent = sourceFile ? "请先成功执行导入" : "请先选择文件";
    } else if (importingStores) {
      storeSelection.replace(importedItems);
      picker.close();
    } else {
      append(importedItems);
    }
  });

  return {
    reset(initial) {
      catalogItems = new Map(sampleProducts.map(item => [item.code, item]));
      // 目录未提供货号，给本地商品补充可查询的演示货号。
      for (const item of products) catalogItems.set(item.code, { articleNo: "SP" + item.code, ...item });
      for (const item of [...standardProducts, ...ccState.products, ...examples, ...initial]) {
        catalogItems.set(item.code, { ...catalogItems.get(item.code), ...item });
      }
      items = initial.map(item => ({ ...item }));
      table.parentElement.scrollLeft = 0;
      render(1);
    },
    validatedItems() {
      if (!items.length) {
        feedback.textContent = "请添加商品";
        search.focus();
        return;
      }
      for (const [index, item] of items.entries()) {
        const ratio = item.method === "供应商承担比例";
        const invalidPrice = !currency(item.price);
        if (invalidPrice || (item.method !== "不补偿" && (!currency(item.amount) || (ratio && Number(item.amount) > 100)))) {
          render(Math.floor(index / pagination.size) + 1);
          body.querySelector(`[data-index="${index}"] [data-key="${invalidPrice ? "price" : "amount"}"]`).focus();
          feedback.textContent = invalidPrice ? "请填写有效的活动价" : ratio ? "请填写 0 至 100 的承担比例" : "请填写有效的特供价";
          return;
        }
      }
      return items;
    }
  };
}
