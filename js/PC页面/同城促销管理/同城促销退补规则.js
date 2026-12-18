(() => {
  const page = document.getElementById("cityPromotionAdjustmentPage");
  const form = page.querySelector("form");
  const toggle = form.querySelector(".promotion-filter-toggle");
  const fields = form.querySelector(".promotion-filter-fields");
  const table = page.querySelector("table");
  const pagination = bindPromotionPagination(page, render);
  const businessDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });

  function defaultDates() {
    const now = Date.now();
    form.elements.start.value = businessDate.format(now - 86400000) + "T00:00:00";
    form.elements.end.value = businessDate.format(now) + "T23:59:59";
  }
  defaultDates();
  const dates = bindPromotionDateRanges(form);
  const today = form.elements.end.value.slice(0, 10);
  const yesterday = form.elements.start.value.slice(0, 10);
  const channels = {
    美团: ["mt", "美团外卖", "美"],
    饿百: ["ele", "淘宝闪购", "淘"],
    京东: ["jd", "京东到家", "京"],
    抖店: ["dou", "抖店", "抖"]
  };
  function channelBadge(channel) {
    const [key, name, label] = channels[channel];
    return `<span class="cc-channel-badge" data-channel-badge="${key}" role="img" aria-label="${name}" title="${name}">${label}</span>`;
  }
  const examples = [
    ["200087478680713", "1045", "460500586", "美团", "", "14:00:25"],
    ["200087479795639", "1021", "460500586", "美团", "", "14:00:24"],
    ["200087468381900", "1026", "460500586", "美团", "", "14:00:24"],
    ["200087482334077", "1025", "460500586", "美团", "", "14:00:24"],
    ["200087422060968", "1036", "341100361", "美团", "8.41", "12:00:37"],
    ["200087443808288", "1036", "341100164", "美团", "16.3", "12:00:37"],
    ["200087419186633", "1036", "341140104", "美团", "5.85", "12:00:37"],
    ["6000004359953755", "1036", "341100164", "饿百", "16.3", "11:55:35"],
    ["1713315010483508", "1036", "341100164", "京东", "16.3", "11:55:35"],
    ["1713315010483508", "1036", "341100361", "京东", "8.41", "11:55:35"]
  ];
  // 编码按字符串处理，保留长编码的每一位。
  const rows = Array.from({ length: 1991 }, (_, i) => {
    const [platform, store, product, channel, price, time] = examples[i % examples.length];
    const sample = i < examples.length;
    const ratio = !sample && i % 7 === 0;
    const discount = !sample && i % 9 === 0;
    const day = i < 900 ? today : yesterday;
    const minutes = 680 - Math.floor((i < 900 ? i : i - 900) / 2);
    const clock = [Math.floor(minutes / 60), minutes % 60, i % 2 ? 0 : 30].map(n => String(n).padStart(2, "0")).join(":");
    return {
      platform: sample ? platform : platform.slice(0, -6) + String(500000 + i),
      code: store + (sample ? (i < 4 ? "00020261208268886" : "00020261215274030") : "000202612" + (15000000 + i)),
      type: discount ? "满减" : "定价", name: discount ? "门店满减" : "普通特价",
      product, store, channel,
      method: ratio ? "供应商承担比例" : price ? "特供价" : "不补偿",
      value: ratio ? "30" : price,
      status: !sample && i % 6 === 0 ? "失效" : "生效",
      created: day + "T" + (sample ? time : clock), creator: "system"
    };
  });
  let matches = rows;

  function render(number) {
    const size = pagination.size;
    const pages = Math.max(1, Math.ceil(matches.length / size));
    const current = Math.max(1, Math.min(pages, Math.trunc(number) || 1));
    const offset = (current - 1) * size;
    table.tBodies[0].innerHTML = matches.slice(offset, offset + size).map(row => `
      <tr>
        <td>${row.platform}</td><td>${row.code}</td><td>${row.type}</td><td>${row.name}</td>
        <td>${row.product}</td><td>${row.store}</td><td>${channelBadge(row.channel)}</td>
        <td>${row.method}</td><td>${row.value}</td>
        <td><span class="promotion-status" data-status="${row.status}">${row.status}</span></td>
        <td>${row.created.replace("T", " ")}</td><td>${row.creator}</td>
      </tr>`).join("") || '<tr><td colspan="12" class="promotion-empty">暂无符合条件的退补规则</td></tr>';
    table.parentElement.scrollTop = 0;
    pagination.render(current, pages);
  }

  function query() {
    const { start, end, ...filters } = Object.fromEntries(new FormData(form));
    const criteria = Object.entries(filters).map(([key, value]) => [key, value.trim()]);
    matches = rows.filter(row => (!start || row.created >= start) && (!end || row.created <= end) &&
      criteria.every(([key, value]) => !value || row[key] === value));
    render(1);
  }

  toggle.addEventListener("click", () => {
    const expanded = fields.classList.toggle("expanded");
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "收起筛选" : "展开筛选");
    dates.close();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    dates.close();
    query();
  });
  form.addEventListener("reset", event => {
    event.preventDefault();
    form.querySelectorAll("input, select").forEach(field => { field.value = ""; });
    defaultDates();
    dates.close();
    dates.sync();
    query();
  });
  bindPromotionColumnResize(table, [144, 180, 80, 80, 94, 80, 56, 92, 102, 80, 158]);
  query();
})();
