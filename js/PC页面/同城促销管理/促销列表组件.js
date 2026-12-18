const promotionPages = new Map([
  ["同城促销", "cityPromotionPage"],
  ["同城渠道促销", "cityChannelPromotionPage"],
  ["同城促销日志", "cityPromotionLogPage"],
  ["同城延迟促销", "cityDelayedPromotionPage"],
  ["同城促销退补规则", "cityPromotionAdjustmentPage"]
]);

function openCityPromotionPage(pageName, shouldAddTab = true) {
  if (shouldAddTab) addOrActivateTab(pageName);
  leaveTongchengAppPage();
  leaveCustomTaskPage();
  document.body.classList.remove("unified-category-mode");
  unifiedCategorySidebar.hidden = true;

  const page = document.getElementById(promotionPages.get(pageName));
  for (const sibling of page.parentElement.children) {
    if (sibling.tagName === "SECTION" && sibling !== pageTabs) sibling.hidden = sibling !== page;
  }

  pageTabs.hidden = false;
  for (const menu of [tongchengMenu, interfaceMenu, legacyMenu, document.getElementById("qnhMenu"), document.getElementById("jpyMenu")]) {
    menu.hidden = true;
  }
  tongchengMenu.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });
  document.querySelectorAll(".side-nav [data-nav]").forEach(button => {
    button.classList.toggle("active", button.dataset.nav === "同城");
  });
}

function bindPromotionPagination(page, changePage) {
  const pageSize = page.querySelector('[name="pageSize"]');
  const pageJump = page.querySelector('[name="pageJump"]');
  const previous = page.querySelector('[data-promotion-page="prev"]');
  const next = page.querySelector('[data-promotion-page="next"]');
  const numbers = page.querySelector(".promotion-page-numbers");
  let currentPage = 1;

  previous.addEventListener("click", () => changePage(currentPage - 1));
  next.addEventListener("click", () => changePage(currentPage + 1));
  numbers.addEventListener("click", event => {
    const button = event.target.closest("[data-promotion-page]");
    if (button) changePage(Number(button.dataset.promotionPage));
  });
  pageSize.addEventListener("change", () => changePage(1));
  pageJump.addEventListener("change", () => changePage(pageJump.valueAsNumber));
  pageJump.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    changePage(pageJump.valueAsNumber);
  });

  return {
    get size() { return Number(pageSize.value); },
    render(selectedPage, totalPages) {
      currentPage = selectedPage;
      previous.disabled = currentPage === 1;
      next.disabled = currentPage === totalPages;
      if (numbers.hasAttribute("data-compact") && totalPages > 8) {
        const first = Math.max(2, Math.min(currentPage - 2, totalPages - 5));
        const visible = [1, ...Array.from({ length: 5 }, (_, i) => first + i), totalPages];
        numbers.innerHTML = visible.map((number, i) => {
          const gap = number > visible[i - 1] + 1 ? '<span aria-hidden="true">…</span>' : "";
          return `${gap}<button class="btn" type="button" data-promotion-page="${number}" aria-label="第 ${number} 页">${number}</button>`;
        }).join("");
      } else if (numbers.childElementCount !== totalPages || numbers.querySelector("span")) {
        numbers.innerHTML = Array.from({ length: totalPages }, (_, index) => {
          const number = index + 1;
          return `<button class="btn" type="button" data-promotion-page="${number}" aria-label="第 ${number} 页">${number}</button>`;
        }).join("");
      }
      numbers.querySelector('[aria-current="page"]')?.removeAttribute("aria-current");
      numbers.querySelector(`[data-promotion-page="${currentPage}"]`).setAttribute("aria-current", "page");
      pageJump.value = currentPage;
      pageJump.max = totalPages;
    }
  };
}

function bindPromotionColumnResize(table, minWidths) {
  const columns = [...table.querySelectorAll("col")];
  const headers = [...table.tHead.rows[0].cells];
  const measure = () => headers.map(header => header.getBoundingClientRect().width);

  function resizeColumn(widths, index, delta) {
    const next = [...widths];
    next[index] = Math.max(minWidths[index], next[index] + delta);
    columns.forEach((column, i) => { column.style.width = `${next[i]}px`; });
    table.style.width = `${next.reduce((sum, width) => sum + width, 0)}px`;
    table.style.minWidth = table.style.width;
  }

  headers.slice(0, -1).forEach((header, index) => {
    const handle = header.querySelector(".cc-column-resize");
    let drag;
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      drag = { x: event.clientX, widths: measure() };
      handle.setPointerCapture(event.pointerId);
      document.body.classList.add("resizing-column");
    });
    handle.addEventListener("pointermove", event => {
      if (drag) resizeColumn(drag.widths, index, event.clientX - drag.x);
    });
    handle.addEventListener("lostpointercapture", () => {
      drag = null;
      document.body.classList.remove("resizing-column");
    });
    handle.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      resizeColumn(measure(), index, event.key === "ArrowLeft" ? -16 : 16);
    });
  });
}
