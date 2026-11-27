function openNewRefundManagementPage(shouldAddTab=true){
  if(shouldAddTab)addOrActivateTab('退单管理（新）');
  leaveTongchengAppPage();leaveCustomTaskPage();
  document.body.classList.remove('unified-category-mode');unifiedCategorySidebar.hidden=true;
  const page=document.getElementById('cityRefundNewPage');
  [...page.parentElement.children].forEach(el=>{if(el.tagName==='SECTION')el.hidden=el!==page;});
  document.querySelectorAll('.module-panel').forEach(el=>el.hidden=true);
  page.hidden=false;pageTabs.hidden=false;
  document.querySelectorAll('#tongchengMenu [data-page]').forEach(el=>el.classList.toggle('active',el.dataset.page==='退单管理（新）'));
  document.querySelectorAll('.side-nav [data-nav]').forEach(el=>el.classList.toggle('active',el.dataset.nav==='同城'));
  window.scrollTo({top:0,behavior:'instant'});
}

(()=>{
  const page=document.getElementById('cityRefundNewPage'),$=s=>page.querySelector(s),form=$('#rnwFilters');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => '¥' + Number(value).toFixed(2);
  const demoProducts=[
    {name:'百岁山景田纯净水 560ml*12/组',code:'502579',barcode:'6922255400111',spec:'560ml*12/组',quantity:1,refundWeightKg:6.720,original:16.09,refund:8.84,discount:7.25,imageIndex:0},
    {name:'娃哈哈饮用纯净水596ml*12/组',code:'268318',barcode:'6902083892104',spec:'596ml*12/组',quantity:1,refundWeightKg:7.152,original:15.01,refund:8.84,discount:6.17,imageIndex:1}
  ];
  // 截图中的配送费演示金额，单位为分。
  const deliveryFee = 600;
  const merchantDeliveryDiscount = 350;
  const platformDeliveryDiscount = 150;
  const deliveryDiscount = merchantDeliveryDiscount + platformDeliveryDiscount;
  const customerDeliveryRefund = deliveryFee - deliveryDiscount;
  const commissionRefund = 151;
  const fulfillmentRefund = 350;
  const demoRefundTotal = (demoProducts.reduce((sum, product) =>
    sum + Math.round(product.refund * 100), 0) + customerDeliveryRefund) / 100;
  const columns=['商品图','商品信息','规格','商品原价','退款数量','退款重量','商品合计','商品优惠','应退金额'];
  const minWidths=[80,220,112,84,84,96,84,120,84];
  let widths=[...minWidths],resize=null;
  // 基础记录来自上传的 HTML，补充的记录用于本地演示。
  const rows=structuredClone(jpyRefundSeed);
  const more=[...Array(178).fill('待处理'),...Array(1203).fill('已取消'),...Array(34626).fill('已退款'),...Array(62).fill('已拒绝')];
  more.forEach((status,i)=>{const o=jpyRefundSeed[i%10];rows.push({...o,id:String(1747500000000000+i),orderId:String(1747400000000000+i),channelOrderId:String(2202300000000000000n+BigInt(i)),channelRefundId:String(89600000000+i),seq:String(i+20),status,timeline:[[status,'2026-11-23 15:00:00']],images:[]});});
  // 已有门店沿用订单管理（新）的演示编码；新增门店在此基础上顺延。
  const storeCodes=new Map(newOrderSeed.map(o=>[o.store,o.storeCode]));
  let nextStoreCode=Math.max(...[...storeCodes.values()].map(Number))+1;
  rows.forEach(o=>{if(!storeCodes.has(o.store))storeCodes.set(o.store,String(nextStoreCode++));o.storeCode=storeCodes.get(o.store);});
  // 截图中的两条商品作为退单明细演示，同步卡片汇总，避免收起和展开金额不一致。
  // 两种售后类型交替演示，首笔为退货退款，第二笔为仅退款。
  rows.forEach((o,i)=>Object.assign(o,{products:demoProducts,kinds:2,quantity:2,paid:demoRefundTotal,weight:'13.872kg',aftersaleType:i%2===0?'退货退款':'仅退款'}));
  // 待处理记录分为待审核和待退货，首批包含三种操作按钮的演示场景。
  rows.forEach((o,i)=>{if(o.status==='待处理')o.status=o.aftersaleType==='退货退款'&&i%4===0?'待退货':'待审核';});
  // 将三种待处理场景置于首屏，保留全部记录及各状态的数量。
  const actionScenarios = [
    ['仅退款', '待审核'],
    ['退货退款', '待退货'],
    ['退货退款', '待审核']
  ];
  const featuredRows = [];
  for (const [type, status] of actionScenarios) {
    const index = rows.findIndex(row => row.aftersaleType === type && row.status === status);
    if (index !== -1) featuredRows.push(rows.splice(index, 1)[0]);
  }
  // 两份原型快照独立。关联首条本地退单样例与同门店、同渠道的订单，供跳转演示。
  const refundDemo = featuredRows[0];
  const linkedOrder = refundDemo && newOrderSeed.find(order =>
    order.store === refundDemo.store && order.channel === refundDemo.channel
  );
  if (linkedOrder) {
    const {id, channelNo, seq, customer, phone, address} = linkedOrder;
    Object.assign(refundDemo, {orderId: id, channelOrderId: channelNo, seq, customer, phone, address});
  }
  rows.unshift(...featuredRows);
  const tabs=['全部','待处理','已取消','已完成','已拒绝'],statusGroup=o=>o.status==='已退款'?'已完成':['待审核','待退货'].includes(o.status)?'待处理':o.status;
  const defaults=Object.fromEntries(new FormData(form));
  const state={applied:{...defaults},tab:'全部',page:1,size:10,expanded:new Set()};
  const exportHistory=[];
  let toastTimer;
  function toast(text){$('#rnwToast').textContent=text;$('#rnwToast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#rnwToast').hidden=true,2400);}
  function matches(o){
    const q=state.applied,time=(q.start||q.end)?traceSteps(o).find(([label])=>label==='售后申请时间')?.[1]||'':'';
    return (!q.platformSequence||o.seq===q.platformSequence.replace(/^#/,'').replace(/\s*退$/,''))&&
      (!q.platformOrderNo||o.channelOrderId.includes(q.platformOrderNo))&&(!q.refundNo||o.channelRefundId.includes(q.refundNo))&&
      (!q.store||o.store===q.store)&&(!q.channel||o.channel===q.channel)&&(!q.type||o.type.startsWith(q.type+'-'))&&
      (!q.refundType||o.aftersaleType===q.refundType)&&(!q.status||o.status===q.status||statusGroup(o)===q.status)&&
      (!q.phone||o.phone.includes(q.phone))&&(!q.start||time>=q.start.replace('T',' ')+':00')&&(!q.end||time<=q.end.replace('T',' ')+':59');
  }
  const filtered=()=>rows.filter(o=>matches(o)&&(state.tab==='全部'||statusGroup(o)===state.tab));
  function traceSteps(o){
    const find=(...labels)=>o.timeline.findLast(([label])=>labels.includes(label))?.[1]||'';
    const last=o.timeline.at(-1)?.[1]||'';
    const seconds=(time,offset)=>new Date(Date.parse(time.replace(' ','T')+'Z')+offset*1000).toISOString().slice(0,19).replace('T',' ');
    const finished=o.status==='已退款'?(find('退款完成时间','已退款')||last):'';
    // 参考文件缺失的申请/初审时间使用本地演示时间补齐；退款完成时间沿用原记录。
    const applied=find('售后申请时间','新售后单')||seconds(last,['已退款','已拒绝','已取消','待退货'].includes(o.status)?-600:0);
    const steps=[['售后申请时间',applied]];
    if(o.aftersaleType==='退货退款'){
      const interval=finished?(Date.parse(finished.replace(' ','T')+'Z')-Date.parse(applied.replace(' ','T')+'Z'))/1000:0;
      const reviewed=find('初审时间')||(finished?seconds(applied,Math.floor(interval/2)):['已拒绝','待退货'].includes(o.status)?last:'');
      if(reviewed)steps.push(['初审时间',reviewed]);
    }
    if(finished)steps.push(['退款完成时间',finished]);
    return steps.sort((a,b)=>a[1].localeCompare(b[1]));
  }
  const trace=o=>`<ol class="onw-trace-list">${traceSteps(o).map(([s,t])=>`<li><span class="onw-trace-dot" aria-hidden="true">✓</span><span class="onw-trace-label">${esc(s)}</span><time>${esc(t)}</time></li>`).join('')}</ol>`;
  function availableActions(o){
    if(o.status==='待审核')return o.aftersaleType==='仅退款'?
      [{key:'approve-refund',label:'同意退款',next:'已退款'},{key:'reject-refund',label:'拒绝退款',next:'已拒绝'}]:
      [{key:'approve-return',label:'同意退货',next:'待退货'},{key:'reject-return',label:'拒绝退货',next:'已拒绝'}];
    if(o.aftersaleType==='退货退款'&&o.status==='待退货')return [{key:'receive-refund',label:'收货同意退款',next:'已退款'},{key:'reject-unreceived',label:'未收货拒绝退款',next:'已拒绝'}];
    return [];
  }
  function processAction(o,key){
    const action=availableActions(o).find(a=>a.key===key);if(!action){toast('退单状态已更新，请刷新后查看');return;}
    const previous=traceSteps(o),applied=previous.find(([s])=>s==='售后申请时间')[1],reviewed=previous.find(([s])=>s==='初审时间')?.[1];
    const now=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai',hour12:false});
    o.timeline=[['售后申请时间',applied]];
    if(o.aftersaleType==='退货退款')o.timeline.push(['初审时间',reviewed||now]);
    if(action.next==='已退款')o.timeline.push(['退款完成时间',now]);
    o.status=action.next;$('#rnwDialog').close();render();toast(`${action.label}操作已完成`);
  }
  const subtotalCents = product => Math.round(product.original * 100) * product.quantity;
  function discountShares(product) {
    // 演示分摊沿用订单管理的比例，统一按分计算。
    const total = Math.round(product.discount * 100);
    const merchant = Math.round(total * 0.6);
    return {merchant, platform: total - merchant};
  }
  function discountBreakdown(product) {
    const {merchant, platform} = discountShares(product);
    return [['商家', merchant], ['平台', platform]].map(([label, cents]) =>
      `<span class="onw-discount-part"><span class="onw-discount-label">${label}：</span><span>${money(cents / 100)}</span></span>`
    ).join('');
  }
  function refundAmounts(order) {
    let subtotal = 0;
    let merchantDiscount = 0;
    let platformDiscount = 0;
    for (const product of order.products) {
      const {merchant, platform} = discountShares(product);
      subtotal += subtotalCents(product);
      merchantDiscount += merchant;
      platformDiscount += platform;
    }
    // 演示退单未发生打包费和包装费退款。
    const amountRows = [
      [
        ['退给顾客金额', order.paid],
        ['退款商品合计', subtotal / 100],
        ['退回打包费', 0],
        ['退回包装费', 0],
        ['退回佣金及服务费', (commissionRefund + fulfillmentRefund) / 100, 'commission']
      ],
      [
        ['应退运费', deliveryFee / 100],
        ['退回顾客支付配送费', customerDeliveryRefund / 100, 'delivery'],
        ['退回商家优惠', merchantDiscount / 100],
        ['退回平台优惠', platformDiscount / 100]
      ]
    ];
    return `<div class="rnw-detail-money">${amountRows.map(row =>
      `<div class="rnw-detail-money-row">${row.map(([label, value, feeKind]) => feeKind
        ? `<button type="button" class="rnw-fee-trigger" data-rnw-fee="${feeKind}" aria-controls="rnwFeePopover" aria-expanded="false"><span>${label}：</span><b>${money(value)}</b><i class="onw-fee-arrow" aria-hidden="true"></i></button>`
        : `<span>${label}：<b>${money(value)}</b></span>`
      ).join('')}</div>`
    ).join('')}</div>`;
  }
  function detail(o){
    return `${refundAmounts(o)}
      <div class="onw-table-scroll"><table class="onw-table rnw-product-table" aria-label="退单${o.id}商品明细表" style="min-width:${widths.reduce((a,b)=>a+b,0)}px"><colgroup>${widths.map(w=>`<col style="width:${w}px">`).join('')}</colgroup><thead><tr>${columns.map((label,i)=>`<th scope="col">${label}${i<columns.length-1?`<span class="onw-resize" role="separator" tabindex="0" aria-label="调整${label}列宽" aria-orientation="vertical" aria-valuemin="${minWidths[i]}" aria-valuenow="${widths[i]}" data-rnw-resize="${i}"></span>`:''}</th>`).join('')}</tr></thead><tbody>${o.products.map(p=>`<tr><td><span class="rnw-product-thumb rnw-product-thumb-${p.imageIndex}"><img src="./assets/refunds-new/product-reference.png" alt="${esc(p.name)}" draggable="false"></span></td><td><span class="onw-product-name">${esc(p.name)}</span><small>商品编码：<button type="button" class="onw-link rnw-product-code" data-rnw-product="${p.code}">${p.code}</button></small><small>商品条码：${p.barcode}</small></td><td>${esc(p.spec)}</td><td>${money(p.original)}</td><td>${p.quantity}</td><td>${p.refundWeightKg.toFixed(3)}kg</td><td>${money(subtotalCents(p) / 100)}</td><td>${discountBreakdown(p)}</td><td>${money(p.refund)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function card(o){
    const open=state.expanded.has(o.id);
    return `<article class="onw-card rnw-card ${open?'onw-detail-expanded':''}" data-rnw-order="${o.id}">
      <header class="onw-card-header"><div class="onw-card-heading"><strong class="onw-sequence">#${o.seq} 退</strong><span class="onw-channel ${o.channel==='美团闪购'?'meituan':''}" aria-label="${o.channel}">${o.channel==='美团闪购'?'美':'淘'}</span><span class="onw-store-code onw-muted" aria-label="门店编码 ${esc(o.storeCode)}">${esc(o.storeCode)}</span><strong>${esc(o.store)}</strong><span class="onw-tag">${esc(o.type.split('-')[0])}-${esc(o.aftersaleType)}</span></div><div class="onw-card-state"><strong>${esc(o.status)}</strong><button type="button" class="onw-link" data-rnw-detail="${o.id}" aria-haspopup="dialog">退单详情 <span aria-hidden="true">›</span></button></div></header>
      <div class="onw-card-layout"><div class="onw-card-main">
        <div class="onw-card-content"><div class="onw-customer"><span class="onw-muted">顾客</span><strong>${esc(o.customer)}</strong><span>${esc(o.phone)}</span><span class="onw-address">${esc(o.address)}</span></div>
          <div class="rnw-aftersale"><span>售后发起方：<strong>${esc(o.initiator)}</strong></span><span>申请原因：<strong>${esc(o.reason)}</strong></span></div>
          ${o.note?`<div class="onw-notice"><i aria-hidden="true">i</i><span>售后备注：${esc(o.note)}</span></div>`:''}
          <div class="onw-summary"><span>退款商品 <strong>${o.kinds}</strong> 种 / 共 <strong>${o.quantity}</strong> 件 / 总重量 ${esc(o.weight)}</span><span class="onw-paid">退款给顾客金额：<strong>${money(o.paid)}</strong></span><button type="button" class="onw-link" data-rnw-toggle="${o.id}" aria-expanded="${open}" aria-controls="rnwDetail${o.id}">${open?'收起明细 ⌃':'展示明细 ⌄'}</button></div>
        </div>
        <section class="rnw-detail" id="rnwDetail${o.id}" aria-label="退单${o.id}商品明细" ${open?'':'hidden'}>${open?detail(o):''}</section>
        <footer class="onw-card-footer"><div class="rnw-meta"><span>订单号 <button type="button" class="onw-link rnw-order-link" data-rnw-order-link="${esc(o.channelOrderId)}" aria-label="查看订单 ${esc(o.channelOrderId)}">${esc(o.channelOrderId)}</button></span><span>退单号 ${o.channelRefundId}</span>${availableActions(o).length?`<div class="rnw-meta-actions">${availableActions(o).map(a=>`<button type="button" class="onw-button" data-rnw-process="${a.key}" data-id="${o.id}" aria-haspopup="dialog">${a.label}</button>`).join('')}</div>`:''}</div></footer>
      </div><aside class="onw-card-timeline" aria-label="退单${o.id}轨迹"><div class="onw-trace-panel"><div class="onw-trace-scroll" tabindex="0" aria-label="退单${o.id}轨迹，可上下滚动">${trace(o)}</div></div></aside></div>
    </article>`;
  }
  const listScroll = $('#rnwListScroll');
  const feePopover = $('#rnwFeePopover');
  const feeBreakdowns = {
    delivery: [
      ['退回配送费总优惠', deliveryDiscount],
      ['退回商家承担', merchantDeliveryDiscount, true],
      ['退回平台承担', platformDeliveryDiscount, true]
    ],
    commission: [
      ['退回佣金', commissionRefund],
      ['退回履约服务费', fulfillmentRefund]
    ]
  };

  let feeAnchor = null;
  let feeHideTimer;
  function hideFeePopover() {
    clearTimeout(feeHideTimer);
    if (feePopover.matches(':popover-open')) feePopover.hidePopover();
    feeAnchor?.setAttribute('aria-expanded', 'false');
    feeAnchor = null;
  }
  function showFeePopover(anchor) {
    clearTimeout(feeHideTimer);
    if (feeAnchor !== anchor) feeAnchor?.setAttribute('aria-expanded', 'false');
    feeAnchor = anchor;
    feePopover.innerHTML = feeBreakdowns[anchor.dataset.rnwFee].map(([label, cents, indent]) =>
      `<div class="onw-fee-popover-row ${indent ? 'onw-fee-indent' : ''}"><span>${label}：</span><span>${money(cents / 100)}</span></div>`
    ).join('');
    if (!feePopover.matches(':popover-open')) feePopover.showPopover();
    anchor.setAttribute('aria-expanded', 'true');

    const trigger = anchor.getBoundingClientRect();
    const panel = feePopover.getBoundingClientRect();
    const left = Math.max(12, Math.min(trigger.left, innerWidth - panel.width - 12));
    const below = trigger.bottom + 8;
    const top = below + panel.height <= innerHeight - 12 ? below : Math.max(12, trigger.top - panel.height - 8);
    feePopover.style.left = left + 'px';
    feePopover.style.top = top + 'px';
  }
  feePopover.addEventListener('toggle', () => {
    if (!feePopover.matches(':popover-open')) hideFeePopover();
  });
  page.addEventListener('pointerover', event => {
    const anchor = event.target.closest('[data-rnw-fee]');
    if (event.pointerType === 'mouse' && anchor && !anchor.contains(event.relatedTarget)) {
      showFeePopover(anchor);
    }
  });
  page.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && event.target.closest('[data-rnw-fee]') === feeAnchor &&
        feeAnchor && !feeAnchor.contains(event.relatedTarget)) {
      feeHideTimer = setTimeout(hideFeePopover, 150);
    }
  });
  feePopover.addEventListener('pointerenter', () => clearTimeout(feeHideTimer));
  feePopover.addEventListener('pointerleave', hideFeePopover);
  listScroll.addEventListener('scroll', hideFeePopover, {passive:true});
  window.addEventListener('resize', hideFeePopover);

  function render(){
    hideFeePopover();
    const all=rows.filter(matches),data=filtered(),max=Math.max(1,Math.ceil(data.length/state.size));
    state.page=Math.min(max,Math.max(1,state.page));
    const counts={};for(const o of all){const k=statusGroup(o);counts[k]=(counts[k]||0)+1;}
    $('#rnwStatusTabs').innerHTML=tabs.map(n=>`<button type="button" class="${state.tab===n?'active':''}" data-rnw-tab="${n}" aria-pressed="${state.tab===n}">${n}(${n==='全部'?all.length:counts[n]||0})</button>`).join('');
    $('#rnwOrders').innerHTML=data.slice((state.page-1)*state.size,state.page*state.size).map(card).join('')||'<div class="onw-empty">暂无符合条件的退单</div>';
    const start=Math.max(1,Math.min(state.page-2,max-4)),nums=Array.from({length:Math.min(5,max)},(_,i)=>start+i);
    $('#rnwPages').innerHTML=`<button type="button" data-rnw-page="${state.page-1}" aria-label="上一页" ${state.page===1?'disabled':''}>‹</button>${nums.map(n=>`<button type="button" data-rnw-page="${n}" ${state.page===n?'aria-current="page"':''}>${n}</button>`).join('')}${nums.at(-1)<max?`<span>…</span><button type="button" data-rnw-page="${max}">${max}</button>`:''}<button type="button" data-rnw-page="${state.page+1}" aria-label="下一页" ${state.page===max?'disabled':''}>›</button>`;
    $('#rnwJump').value=state.page;$('#rnwJump').max=max;
  }
  const resetScroll = keepToolbar => resetOrderListScroll(listScroll, keepToolbar);
  function dialog(title,body,footer=''){
    hideFeePopover();
    $('#rnwDialogTitle').textContent=title;$('#rnwDialogBody').innerHTML=body;
    $('#rnwDialogFooter').innerHTML=`<button type="button" class="onw-button" data-rnw-close>关闭</button>${footer}`;$('#rnwDialog').showModal();
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();const q=Object.fromEntries(new FormData(form));
    for(const k of ['platformSequence','platformOrderNo','refundNo','phone'])q[k]=q[k].trim();
    if(q.start&&q.end&&q.start>q.end){toast('开始日期不能晚于结束日期');return;}
    state.applied=q;state.page=1;render();resetScroll();toast('查询完成');
  });
  const dateInputs = [form.elements.start, form.elements.end];
  function syncDateHints() {
    for (const input of dateInputs) {
      input.parentElement.toggleAttribute('data-empty', !input.value);
    }
  }
  $('#rnwDatePreset').addEventListener('change',event=>{
    const key=event.target.value;if(!key)return;
    const start=new Date(),end=new Date();
    if(key==='yesterday'){start.setDate(start.getDate()-1);end.setDate(end.getDate()-1);}
    if(key==='week')start.setDate(start.getDate()-6);
    if(key==='month')start.setDate(start.getDate()-29);
    const date=value=>`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
    form.elements.start.value=date(start)+'T00:00';form.elements.end.value=date(end)+'T23:59';
    syncDateHints();
  });
  for (const input of dateInputs) {
    input.addEventListener('input', () => {
      $('#rnwDatePreset').value = '';
      syncDateHints();
    });
  }
  form.addEventListener('reset', () => {
    for (const input of dateInputs) {
      input.parentElement.toggleAttribute('data-empty', !input.defaultValue);
    }
    state.applied = {...defaults};
    state.tab = '全部';
    state.page = 1;
    render();
    resetScroll();
    toast('查询条件已重置');
  });
  $('#rnwExpand').addEventListener('click',()=>{
    const open=$('#rnwAdvanced').hidden;$('#rnwAdvanced').hidden=!open;$('.rnw-filter-main').classList.toggle('expanded',open);
    $('#rnwExpand').setAttribute('aria-expanded',open);$('#rnwExpand').setAttribute('aria-label',open?'收起筛选':'展开筛选');$('#rnwExpand').textContent=open?'⌃':'⌄';
  });
  $('#rnwExport').addEventListener('click',()=>{
    const count=filtered().length;if(!count){toast('暂无可导出的退单');return;}
    exportHistory.unshift({count,time:new Date().toLocaleString('zh-CN',{hour12:false})});
    toast(`退单导出已提交，共 ${count} 条`);
  });
  $('#rnwViewExports').addEventListener('click',()=>dialog('查看导出',exportHistory.length?`<ul class="onw-menu-list">${exportHistory.map(item=>`<li><strong>退单导出</strong><span>${esc(item.time)} · ${item.count} 条 · 已提交</span></li>`).join('')}</ul>`:'<p class="onw-muted">暂无导出记录</p>'));
  $('#rnwSize').addEventListener('change',e=>{state.size=Number(e.target.value);state.page=1;render();resetScroll(true);});
  function jump(e){const n=Number(e.target.value);if(!Number.isInteger(n)||n<1||n>Number(e.target.max)){toast('请输入有效页码');e.target.value=state.page;return;}state.page=n;render();resetScroll(true);}
  $('#rnwJump').addEventListener('change',jump);$('#rnwJump').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();jump(e);}});
  page.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if (b.dataset.rnwOrderLink) {
      hideFeePopover();
      openNewOrderManagementPage(true, b.dataset.rnwOrderLink);
      return;
    }
    if (b.hasAttribute('data-rnw-fee')) {
      showFeePopover(b);
      return;
    }
    if(b.hasAttribute('data-rnw-close'))$('#rnwDialog').close();
    if(b.dataset.rnwProcess){const o=rows.find(o=>o.id===b.dataset.id),a=o&&availableActions(o).find(a=>a.key===b.dataset.rnwProcess);if(a)dialog(a.label,`<dl><dt>退单号</dt><dd>${esc(o.channelRefundId)}</dd><dt>退款类型</dt><dd>${esc(o.aftersaleType)}</dd><dt>退款金额</dt><dd>${money(o.paid)}</dd></dl><p>确认${a.label}？</p>`,`<button type="button" class="onw-button onw-primary" data-rnw-confirm-process="${a.key}" data-id="${o.id}">确认</button>`);}
    if(b.dataset.rnwConfirmProcess){const o=rows.find(o=>o.id===b.dataset.id);if(o)processAction(o,b.dataset.rnwConfirmProcess);}
    if(b.dataset.rnwTab){state.tab=b.dataset.rnwTab;state.page=1;render();resetScroll(true);}
    if(b.dataset.rnwPage){state.page=Number(b.dataset.rnwPage);render();resetScroll(true);}
    if(b.dataset.rnwToggle){const id=b.dataset.rnwToggle;state.expanded.has(id)?state.expanded.delete(id):state.expanded.add(id);render();}
    if(b.dataset.rnwProduct){const p=demoProducts.find(p=>p.code===b.dataset.rnwProduct);dialog('商品信息',`<dl><dt>商品名称</dt><dd>${esc(p.name)}</dd><dt>商品编码</dt><dd>${p.code}</dd><dt>商品条码</dt><dd>${p.barcode}</dd><dt>规格</dt><dd>${esc(p.spec)}</dd></dl>`);}
    if(b.dataset.rnwDetail){const o=rows.find(o=>o.id===b.dataset.rnwDetail);dialog('退单详情',`<p class="onw-muted">退单号：${esc(o.channelRefundId)}</p><div class="onw-empty">退单详情页建设中</div>`);}
  });
  function applyWidths(){page.querySelectorAll('.rnw-product-table').forEach(t=>{t.style.minWidth=widths.reduce((a,b)=>a+b,0)+'px';t.querySelectorAll('col').forEach((c,i)=>c.style.width=widths[i]+'px');t.querySelectorAll('[data-rnw-resize]').forEach(h=>h.setAttribute('aria-valuenow',widths[Number(h.dataset.rnwResize)]));});}
  page.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-rnw-resize]');if(!h||e.button!==0)return;e.preventDefault();const index=Number(h.dataset.rnwResize);widths=[...h.closest('tr').cells].map(c=>c.getBoundingClientRect().width);resize={index,x:e.clientX,width:widths[index]};h.setPointerCapture(e.pointerId);document.body.classList.add('onw-resizing');});
  page.addEventListener('pointermove',e=>{if(!resize)return;widths[resize.index]=Math.max(minWidths[resize.index],Math.round(resize.width+e.clientX-resize.x));applyWidths();});
  const finishResize=()=>{resize=null;document.body.classList.remove('onw-resizing');};['pointerup','pointercancel','lostpointercapture'].forEach(n=>page.addEventListener(n,finishResize));
  page.addEventListener('keydown',e=>{const h=e.target.closest('[data-rnw-resize]');if(!h||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const index=Number(h.dataset.rnwResize);widths=[...h.closest('tr').cells].map(c=>c.getBoundingClientRect().width);widths[index]=Math.max(minWidths[index],widths[index]+(e.key==='ArrowRight'?16:-16));applyWidths();});
  $('#rnwStores').innerHTML='<option value="">请选择</option>'+[...storeCodes].map(([store,code])=>`<option value="${esc(store)}">${esc(code)} ${esc(store)}</option>`).join('');render();
})();
