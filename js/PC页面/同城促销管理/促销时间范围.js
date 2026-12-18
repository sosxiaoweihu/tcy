const bindPromotionDateRanges = (() => {
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
  const defaults = ["00:00:00", "23:59:59"];
  let active;
  let nextId = 0;

  function calendarDate(year, month, day = 1) {
    const date = new Date(0);
    date.setUTCFullYear(year, month, day);
    return date;
  }

  const dateKey = date => date.toISOString().slice(0, 10);
  const monthAt = (date, offset) => calendarDate(date.getUTCFullYear(), date.getUTCMonth() + offset);

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = calendarDate(year, month - 1, day);
    return year && dateKey(date) === value ? date : null;
  }

  function parseTime(value, fallback) {
    if (!value) return fallback;
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) return "";
    return value.length === 5 ? `${value}:00` : value;
  }

  document.addEventListener("pointerdown", event => {
    if (active && !active.control.contains(event.target)) active.close();
  });
  document.addEventListener("close", event => {
    if (active && event.target.contains(active.control)) active.close();
  }, true);
  window.addEventListener("resize", () => active?.position());
  window.addEventListener("scroll", () => active?.position(), true);

  function bindRange(control) {
    const dateOnly = control.hasAttribute("data-date-only");
    const placeholders = dateOnly ? ["开始日期", "截止日期"] : ["开始时间", "截止时间"];
    const week = dateOnly ? [...weekdays.slice(1), weekdays[0]] : weekdays;
    const button = control.querySelector(".promotion-date-trigger");
    const values = [...control.querySelectorAll('input[type="hidden"]')];
    const id = `promotionDateRange${++nextId}`;
    button.setAttribute("aria-controls", id);
    button.setAttribute("aria-haspopup", "dialog");
    const endpoint = `<span class="promotion-date-part">
      <span class="promotion-date-full"></span><span class="promotion-date-short"></span><span class="promotion-date-time" hidden></span>
    </span>`;
    button.innerHTML = `${endpoint}<span class="promotion-date-separator" aria-hidden="true">至</span>${endpoint}`;
    const endpoints = [...button.querySelectorAll(".promotion-date-part")];
    if (dateOnly) {
      button.insertAdjacentHTML("afterend", `<button type="button" class="icon-button promotion-date-clear" aria-label="清空${control.dataset.promotionDateRange}" hidden>×</button>`);
    }
    const clearButton = control.querySelector(".promotion-date-clear");
    clearButton?.addEventListener("click", () => {
      commit(["", ""]);
      button.focus();
    });
    control.insertAdjacentHTML("beforeend", `
      <div class="promotion-date-popover" id="${id}" role="dialog" aria-label="${control.dataset.promotionDateRange}" hidden>
        ${dateOnly ? "" : `<div class="promotion-calendar-fields">
          <div>
            <input type="text" data-range-date aria-label="开始日期" placeholder="开始日期" maxlength="10" />
            <input type="text" data-range-time aria-label="开始时间" placeholder="开始时间" maxlength="8" />
          </div>
          <span aria-hidden="true">›</span>
          <div>
            <input type="text" data-range-date aria-label="截止日期" placeholder="截止日期" maxlength="10" />
            <input type="text" data-range-time aria-label="截止时间" placeholder="截止时间" maxlength="8" />
          </div>
        </div>`}
        <div class="promotion-calendar-months">
          <div class="promotion-calendar-month">
            <div class="promotion-calendar-heading">
              <button class="icon-button" type="button" data-month-offset="-12" aria-label="上一年">«</button>
              <button class="icon-button" type="button" data-month-offset="-1" aria-label="上个月">‹</button>
              <strong></strong>
            </div>
            <div class="promotion-calendar-weekdays" aria-hidden="true">${week.map(day => `<span>${day}</span>`).join("")}</div>
            <div class="promotion-calendar-days" role="group"></div>
          </div>
          <div class="promotion-calendar-month">
            <div class="promotion-calendar-heading">
              <strong></strong>
              <button class="icon-button" type="button" data-month-offset="1" aria-label="下个月">›</button>
              <button class="icon-button" type="button" data-month-offset="12" aria-label="下一年">»</button>
            </div>
            <div class="promotion-calendar-weekdays" aria-hidden="true">${week.map(day => `<span>${day}</span>`).join("")}</div>
            <div class="promotion-calendar-days" role="group"></div>
          </div>
        </div>
        ${dateOnly ? "" : `<div class="promotion-calendar-footer">
          <p role="alert" hidden></p>
          <button class="link-button" type="button" data-range-clear>清空</button>
          <button class="btn outline" type="button" data-range-confirm>确定</button>
        </div>`}
      </div>`);
    const panel = control.querySelector(".promotion-date-popover");
    const dates = [...panel.querySelectorAll("[data-range-date]")];
    const times = [...panel.querySelectorAll("[data-range-time]")];
    const calendars = [...panel.querySelectorAll(".promotion-calendar-month")];
    const status = panel.querySelector('[role="alert"]');
    const nativePopover = typeof panel.showPopover === "function";
    if (nativePopover) panel.setAttribute("popover", "manual");
    let firstMonth;
    let selectingEnd;
    let draftDates;

    function updateTrigger() {
      const labels = values.map((input, i) =>
        (dateOnly ? input.value.slice(0, 10) : input.value.replace("T", " ")) || placeholders[i]);
      if (clearButton) clearButton.hidden = !values.some(input => input.value);
      endpoints.forEach((part, i) => {
        const [date, time] = labels[i].split(" ");
        const [full, short, clock] = part.children;
        full.textContent = date;
        short.textContent = date.slice(5);
        clock.textContent = time || "";
        clock.hidden = !time;
        part.classList.toggle("has-time", Boolean(time));
      });
      button.title = labels.join(" 至 ");
      button.setAttribute("aria-label", `${control.dataset.promotionDateRange}，${button.title}`);
      button.classList.toggle("has-value", values.some(input => input.value));
    }

    function error(message = "") {
      status.textContent = message;
      status.hidden = !message;
      if (active?.control === control && button.getAttribute("aria-expanded") === "true") position();
    }

    function renderCalendars() {
      const [start, end] = dateOnly ? draftDates : dates.map(input => input.value.trim());
      calendars.forEach((calendar, index) => {
        const month = monthAt(firstMonth, index);
        const year = month.getUTCFullYear();
        const monthIndex = month.getUTCMonth();
        const heading = `${year} 年 ${monthIndex + 1} 月`;
        const grid = calendar.querySelector(".promotion-calendar-days");
        calendar.querySelector("strong").textContent = heading;
        grid.setAttribute("aria-label", heading);
        const offset = (month.getUTCDay() + (dateOnly ? 6 : 0)) % 7;
        grid.innerHTML = Array.from({ length: 42 }, (_, dayIndex) => {
          const date = calendarDate(year, monthIndex, dayIndex + 1 - offset);
          const key = dateKey(date);
          const day = date.getUTCDate();
          if (date.getUTCMonth() !== monthIndex) return `<span aria-hidden="true">${day}</span>`;
          const endpoint = key === start || key === end;
          const inRange = start && end && key >= start && key <= end;
          const classes = [inRange ? "is-in-range" : "", endpoint ? "is-endpoint" : ""].join(" ");
          return `<button class="${classes}" type="button" data-range-day="${key}" ${dateOnly ? `title="${key}"` : ""} aria-label="${key}" aria-pressed="${endpoint}"><span>${day}</span></button>`;
        }).join("");
      });
    }

    function position() {
      if (!button.getClientRects().length) {
        close();
        return;
      }
      const anchor = button.getBoundingClientRect();
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      const edge = 12;
      const gap = 6;
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const preferredTop = anchor.bottom + gap + height <= viewportHeight - edge || anchor.top - height - gap < edge
        ? anchor.bottom + gap : anchor.top - height - gap;
      const filterBounds = control.closest(".promotion-filters")?.getBoundingClientRect();
      const filterLeft = Math.max(edge, filterBounds?.left ?? edge);
      const filterRight = Math.min(viewportWidth - edge, filterBounds?.right ?? viewportWidth - edge);
      const fitsFilters = filterRight - filterLeft >= width;
      const leftEdge = fitsFilters ? filterLeft : edge;
      const rightEdge = fitsFilters ? filterRight : viewportWidth - edge;
      const left = Math.max(leftEdge, Math.min(anchor.left, rightEdge - width));
      const top = Math.max(edge, Math.min(preferredTop, viewportHeight - height - edge));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    }

    function close(restoreFocus = false) {
      if (active?.control !== control) return;
      active = null;
      if (nativePopover) panel.hidePopover();
      panel.hidden = true;
      button.setAttribute("aria-expanded", "false");
      if (restoreFocus) button.focus({ preventScroll: true });
    }

    function open(message = "") {
      active?.close();
      draftDates = values.map(input => input.value.slice(0, 10));
      for (let i = 0; i < dates.length; i++) {
        const [date, time] = values[i].value.split("T");
        dates[i].value = date || "";
        times[i].value = time || (date ? defaults[i] : "");
      }
      const current = new Date();
      firstMonth = parseDate(draftDates[0]) || parseDate(draftDates[1]) ||
        calendarDate(current.getFullYear(), current.getMonth());
      selectingEnd = Boolean(draftDates[0] && !draftDates[1]);
      panel.hidden = false;
      active = { control, close, position };
      renderCalendars();
      if (!dateOnly) error(message);
      button.setAttribute("aria-expanded", "true");
      if (nativePopover) panel.showPopover();
      position();
      const focusTarget = dateOnly
        ? panel.querySelector(".is-endpoint") || panel.querySelector("[data-range-day]")
        : dates[0];
      focusTarget.focus({ preventScroll: true });
    }

    function commit(range) {
      values.forEach((input, i) => { input.value = range[i]; });
      updateTrigger();
      close(true);
    }

    function confirm() {
      const range = [];
      for (let i = 0; i < dates.length; i++) {
        const date = dates[i].value.trim();
        const time = times[i].value.trim();
        if ((date && !parseDate(date)) || (time && !date)) {
          error(`请填写有效的${placeholders[i].slice(0, 2)}日期，格式为 YYYY-MM-DD`);
          dates[i].focus({ preventScroll: true });
          return;
        }
        const parsedTime = parseTime(time, defaults[i]);
        if (!parsedTime) {
          error("请填写有效的时间，格式为 HH:mm:ss");
          times[i].focus({ preventScroll: true });
          return;
        }
        range.push(date ? `${date}T${parsedTime}` : "");
      }
      if (control.hasAttribute("data-range-required") && range.some(value => !value)) {
        error("请选择开始和截止时间");
        dates[range[0] ? 1 : 0].focus({ preventScroll: true });
        return;
      }
      if (range[0] && range[1] && range[0] > range[1]) {
        error("开始时间不能晚于截止时间");
        times[1].focus({ preventScroll: true });
        return;
      }
      commit(range);
    }

    button.addEventListener("click", () => {
      if (active?.control === control) close(true);
      else open();
    });
    panel.addEventListener("click", event => {
      const nav = event.target.closest("[data-month-offset]");
      const day = event.target.closest("[data-range-day]");
      if (nav) {
        const nextMonth = monthAt(firstMonth, Number(nav.dataset.monthOffset));
        if (nextMonth.getUTCFullYear() > 0 && monthAt(nextMonth, 1).getUTCFullYear() <= 9999) {
          firstMonth = nextMonth;
          renderCalendars();
        }
      } else if (day) {
        const key = day.dataset.rangeDay;
        if (dateOnly) {
          if (selectingEnd) {
            // 查询包含起止两天的全部记录，列表和活动表单仍保留秒级时间。
            const range = [draftDates[0], key].sort();
            commit(range.map((date, i) => `${date}T${defaults[i]}`));
            return;
          }
          draftDates = [key, ""];
          selectingEnd = true;
        } else if (selectingEnd && dates[0].value) {
          const range = [dates[0].value, key].sort();
          dates.forEach((input, i) => { input.value = range[i]; });
          if (!times[1].value) times[1].value = defaults[1];
          selectingEnd = false;
        } else {
          dates[0].value = key;
          dates[1].value = "";
          if (!times[0].value) times[0].value = defaults[0];
          times[1].value = "";
          selectingEnd = true;
        }
        if (!dateOnly) error();
        renderCalendars();
        panel.querySelector(`[data-range-day="${key}"]`)?.focus({ preventScroll: true });
      } else if (event.target.closest("[data-range-clear]")) {
        commit(["", ""]);
      } else if (event.target.closest("[data-range-confirm]")) {
        confirm();
      }
    });
    panel.addEventListener("input", event => {
      error();
      if (event.target.matches("[data-range-date]")) {
        const entered = parseDate(event.target.value.trim());
        if (entered) {
          const enteredMonth = monthAt(entered, 0);
          const visibleStart = monthAt(firstMonth, 0);
          if (enteredMonth < visibleStart || enteredMonth > monthAt(firstMonth, 1)) firstMonth = enteredMonth;
          selectingEnd = Boolean(dates[0].value && !dates[1].value);
        }
        renderCalendars();
      }
    });
    control.addEventListener("keydown", event => {
      if (active?.control !== control) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      } else if (event.key === "Enter" && event.target.matches(".promotion-calendar-fields input")) {
        event.preventDefault();
        confirm();
      }
    });
    updateTrigger();
    return { open, close, updateTrigger };
  }

  return root => {
    const ranges = [...root.querySelectorAll("[data-promotion-date-range]")].map(bindRange);
    return {
      close: () => ranges.forEach(range => range.close()),
      sync: () => ranges.forEach(range => range.updateTrigger()),
      open: message => ranges[0]?.open(message)
    };
  };
})();
