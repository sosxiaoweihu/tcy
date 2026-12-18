(() => {
  const page = document.getElementById("cityDelayedPromotionPage");
  const form = page.querySelector(".promotion-filters");
  const businessDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });
  const dayAt = (now, offset) => businessDate.format(now + offset * 86400000);
  function setDefaultRange(now) {
    form.elements.start.value = dayAt(now, -7) + "T00:00:00";
    form.elements.end.value = dayAt(now, 0) + "T23:59:59";
  }
  const loadedAt = Date.now();
  setDefaultRange(loadedAt);
  const dates = bindPromotionDateRanges(form);
  const table = page.querySelector("table");
  const body = table.tBodies[0];
  const dialog = page.querySelector("dialog");
  const pagination = bindPromotionPagination(page, render);
  bindPromotionColumnResize(table, [178, 96, 88, 64, 196, 118]);

  // 长编码以字符串保存，避免数字精度丢失。
  const codes = [
    "100200020241205053357", "100200020241205053306", "100200020241205053272",
    "100200020241205053179", "100200020241205053154", "100200020241204052553",
    "100200020241204052503", "100200020241204052337", "100200020241204052325",
    "100200020241203051962"
  ];
  const channelOptions = [
    ["jd", "京东到家", "京"], ["mt", "美团外卖", "美"], ["ele", "淘宝闪购", "淘"]
  ];
  const channelNames = channelOptions.map(([, name]) => name).join("、");
  const badges = channelOptions.map(([key, name, label]) =>
    `<span class="cc-channel-badge" data-channel-badge="${key}" role="img" aria-label="${name}" title="${name}">${label}</span>`
  ).join("");
  const seconds = [28, 27, 26, 25, 24, 23, 23, 21, 20, 16];
  const rows = Array.from({ length: 30 }, (_, index) => {
    const day = dayAt(loadedAt, -Math.floor(index / 10));
    const start = dayAt(loadedAt, index === 0 ? 1 : 0);
    const end = dayAt(loadedAt, index === 0 ? 6 : index < 4 ? 21 : 22);
    return {
      code: codes[index] ?? `10020002024120205${1962 - index}`,
      name: index % 10 === 1 ? "限时批量价" : "普通特价",
      type: "定价",
      source: "erp",
      period: `${start} 00:00:00 ~ ${end} 23:59:59`,
      created: `${day} 16:27:${seconds[index % 10]}`
    };
  });
  let matches;

  function render(number) {
    const size = pagination.size;
    const pages = Math.max(1, Math.ceil(matches.length / size));
    const current = Math.min(pages, Math.max(1, Math.trunc(number) || 1));
    const offset = (current - 1) * size;
    body.innerHTML = matches.slice(offset, offset + size).map(row => `
      <tr>
        <td><button class="link-button" type="button" data-code="${row.code}">${row.code}</button></td>
        <td>${row.name}</td><td>${row.type}</td><td>${row.source}</td>
        <td>${row.period}</td><td data-channels="${channelNames}"><div class="promotion-channel-badges">${badges}</div></td><td>${row.created}</td>
      </tr>`).join("") || '<tr><td class="promotion-empty" colspan="7">暂无符合条件的延迟促销</td></tr>';
    pagination.render(current, pages);
    table.parentElement.scrollTop = 0;
  }

  body.addEventListener("click", event => {
    const button = event.target.closest("[data-code]");
    if (!button) return;
    const cells = button.closest("tr").cells;
    dialog.querySelector("dl").innerHTML = [...table.tHead.rows[0].cells].map((header, index) =>
      `<dt>${header.textContent}</dt><dd>${ccEscape(cells[index].dataset.channels || cells[index].textContent)}</dd>`).join("");
    dialog.showModal();
  });
  function query() {
    const { code, start, end } = Object.fromEntries(new FormData(form));
    matches = rows.filter(row => {
      const day = row.created.slice(0, 10);
      return (!code.trim() || row.code === code.trim()) &&
        (!start || day >= start.slice(0, 10)) && (!end || day <= end.slice(0, 10));
    });
    render(1);
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    dates.close();
    query();
  });
  form.addEventListener("reset", event => {
    event.preventDefault();
    form.elements.code.value = "";
    setDefaultRange(Date.now());
    dates.close();
    dates.sync();
    query();
  });
  query();
})();
