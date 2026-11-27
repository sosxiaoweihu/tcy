function openNewOrderManagementPage(shouldAddTab=true, platformOrderNo=''){
  if(shouldAddTab)addOrActivateTab('订单管理（新）');
  leaveTongchengAppPage();leaveCustomTaskPage();document.body.classList.remove('unified-category-mode');unifiedCategorySidebar.hidden=true;
  const page=document.getElementById('cityOrderNewPage');
  [...page.parentElement.children].forEach(el=>{if(el.tagName==='SECTION')el.hidden=el!==page;});
  window.scrollTo({top:0,behavior:'instant'});
  page.hidden=false;pageTabs.hidden=false;tongchengMenu.hidden=true;interfaceMenu.hidden=true;legacyMenu.hidden=true;
  document.querySelectorAll('#tongchengMenu [data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page==='订单管理（新）'));
  document.querySelectorAll('.side-nav [data-nav]').forEach(button=>button.classList.toggle('active',button.dataset.nav==='同城'));
  if (platformOrderNo) {
    page.dispatchEvent(new CustomEvent('onw:lookup-order', {detail: platformOrderNo}));
  }
}
// 翻页或切换状态时回到卡片列表顶部。已滚过筛选区时，保留吸顶位置。
function resetOrderListScroll(scroller, keepToolbar = false) {
  if (!keepToolbar) {
    scroller.scrollTop = 0;
    return;
  }
  const panel = scroller.querySelector('.onw-list-panel');
  const toolbarStart = panel.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
  scroller.scrollTop = Math.min(scroller.scrollTop, toolbarStart);
}

(() => {
  const page=document.getElementById('cityOrderNewPage'),$=selector=>page.querySelector(selector),form=$('#onwFilters');
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => '¥' + Number(value).toFixed(2);
  const products=[
    {name:'思念脆皮烤肠（原味）500g/袋',code:'934157',barcode:'6921665747403',sku:'1348520053941254',spec:'500g',quantity:2,price:'12.08',original:'16.09',amount:'24.16',discount:'18.71',invoicePrice:'6.74',invoiceAmount:'13.47',image:'./assets/orders-new/product-1.png'},
    {name:'【火锅季】海底捞 牛油火锅底料 90g/袋',code:'828980',category:'火锅底料',barcode:'6975742473570',sku:'1370516984348997',spec:'90g',quantity:2,price:'6.37',original:'6.37',amount:'12.74',discount:'2.48',invoicePrice:'5.13',invoiceAmount:'10.26',image:'./assets/orders-new/product-2.png'},
    {name:'【火锅季】双汇 包心鱼味丸 450g/支',code:'718343',category:'火锅丸滑',barcode:'6902890267959',sku:'825037624214597',spec:'1*1',quantity:2,price:'12.42',original:'12.42',amount:'24.84',discount:'4.83',invoicePrice:'10.01',invoiceAmount:'20.01',image:'./assets/orders-new/product-3.webp'}
  ];
  const tabs=[['all','全部'],['picking','待拣货'],['ready','待配送'],['pickup','待自提'],['delivering','配送中'],['completed','已完成'],['cancelled','已取消']];
  const statusKey=status=>({'新订单':'new','已接单':'picking','已备货':'ready','待自提':'pickup','配送中':'delivering','异常单':'exception','已完成':'completed','已取消':'cancelled'}[status]);
  const displayStatus=status=>({'已接单':'待拣货','已备货':'待配送'}[status]||status);
  // 缺少明细的订单复用首条订单商品作为演示；各订单保留独立商品数据。
  // 首条订单的退款金额仅用于本地界面演示。
  const orders=newOrderSeed.map((order,i)=>({...order,products:products.map(product=>({...product})),total:69.76,refundAmount:i===0?5:0,created:order.timeline[0][1]}));
  // 首屏与上传快照一致；后续页使用本地演示记录，状态数量与参考页一致。
  const moreStatuses=[...Array(2).fill('已接单'),...Array(3).fill('配送中'),...Array(2093).fill('已完成'),...Array(109).fill('已取消')];
  moreStatuses.forEach((status,i)=>{
    const base=newOrderSeed[i%newOrderSeed.length],created=new Date(Date.UTC(2026,10,20,16,0)-i*30000).toISOString().slice(0,19).replace('T',' ');
    orders.push({...base,id:String(1745100000000000+i),seq:String(i+30),channelNo:String(4036000000000000000n+BigInt(i)),status,created,prints:0,products:products.map(product=>({...product})),total:69.76,picking:status==='已接单'?'拣货剩余8.00分钟':'',timeline:[['新订单',created],[status,created]]});
  });
  // 仅将首屏下方两笔现有订单改为自提演示，不影响其余订单。
  orders.slice(2,4).forEach(order=>Object.assign(order,{delivery:'自提',rider:'',riderPhone:'',deliveryMode:''}));
  // 从现有两笔自提样例中选择一笔，演示拣货完成后等待顾客自提。
  const pickupDemo = orders[3];
  pickupDemo.status = '待自提';
  pickupDemo.picking = '';
  pickupDemo.timeline = [...pickupDemo.timeline, ['待自提', '2026-11-20 17:20:00']];
  const columns=['商品图','商品信息','规格','数量','商品单价','商品合计','商品优惠','实付金额'];
  let widths=[82,236,72,52,88,88,136,90];
  const minWidths=[82,200,64,48,80,80,120,80];
  const defaultFilters=Object.fromEntries(new FormData(form));
  const state={tab:'all',page:1,size:10,applied:{...defaultFilters},selected:new Set(),expanded:new Set([orders[0].id])};
  const exportHistory=[];
  let toastTimer,dialogAction=null,resize=null;
  const listScroll = $('#onwListScroll');
  const feePopover=$('#onwFeePopover');
  let feeAnchor=null,feeHideTimer;
  function toast(message){$('#onwToast').textContent=message;$('#onwToast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#onwToast').hidden=true,2400);}
  const amountLabels={expectedIncome:'预计收入',paid:'顾客实付',total:'订单合计'};
  function orderAmount(order,field){const value=order[field];return value!==undefined&&value!==null&&value!==''&&Number.isFinite(Number(value))?Number(value):null;}
  function orderTime(order,field){
    if(field==='created')return order.created;
    const status={accepted:'已接单',completed:'已完成',cancelled:'已取消'}[field];
    return order.timeline.findLast(step=>step[0]===status)?.[1]||'';
  }
  function matches(order){
    const q=state.applied;
    if(q.platformSequence&&order.seq!==q.platformSequence.replace(/^#/,''))return false;
    if(q.platformOrderNo&&!order.channelNo.includes(q.platformOrderNo))return false;
    if(q.channel&&order.channel!==q.channel)return false;
    if(q.store&&order.store!==q.store)return false;
    if(q.phone&&![order.phone,order.tail].some(value=>value.includes(q.phone)))return false;
    if(q.refunded&&((Number(order.refundAmount)||0)>0)!==(q.refunded==='yes'))return false;
    if(q.delivery&&order.delivery!==q.delivery)return false;
    if(q.status&&order.status!==q.status)return false;
    if(q.product&&!order.products.some(product=>[product.name,product.code,product.barcode].some(value=>value.includes(q.product))))return false;
    if(q.category){
      const branch=unifiedCategoryTree.find(category=>category.name===q.category);
      const categories=new Set([q.category,...(branch?.children||[]).map(category=>category.name)]);
      if(!order.products.some(product=>categories.has(product.category)))return false;
    }
    const time=orderTime(order,q.timeField);
    if((q.start||q.end)&&!time)return false;
    if(q.start&&time<q.start.replace('T',' ')+':00')return false;
    if(q.end&&time>q.end.replace('T',' ')+':59')return false;
    // 使用所选金额字段筛选，缺失金额不使用顾客支付金额代替。
    if(q.incomeMin!==''||q.incomeMax!==''){
      const amount=orderAmount(order,q.amountField);if(amount===null)return false;
      if(q.incomeMin!==''&&amount<Number(q.incomeMin))return false;
      if(q.incomeMax!==''&&amount>Number(q.incomeMax))return false;
    }
    return true;
  }
  function filtered(){return orders.filter(order=>matches(order)&&(state.tab==='all'||statusKey(order.status)===state.tab));}
  function visible(){return filtered().slice((state.page-1)*state.size,state.page*state.size);}
  function discountBreakdown(product){
    // 演示分摊按分计算，商家与平台两项之和保持原商品优惠金额。
    const total=Math.round(Number(product.discount)*100),merchant=Math.round(total*0.6);
    return [['商家',merchant],['平台',total-merchant]].map(([label,cents])=>`<span class="onw-discount-part"><span class="onw-discount-label">${label}：</span><span class="onw-discount-value">${money(cents / 100)}</span></span>`).join('');
  }
  function table(order){
    if(!order.products.length)return '<div class="onw-empty">当前快照未提供此订单的商品明细</div>';
    return `<div class="onw-table-scroll"><table class="onw-table" style="width:100%;min-width:${widths.reduce((a,b)=>a+b,0)}px"><colgroup>${widths.map(width=>`<col style="width:${width}px">`).join('')}</colgroup><thead><tr>${columns.map((name,i)=>`<th scope="col">${name}${i<columns.length-1?`<span class="onw-resize" role="separator" tabindex="0" aria-label="调整${name}列宽" aria-orientation="vertical" aria-valuemin="${minWidths[i]}" aria-valuenow="${widths[i]}" data-onw-resize="${i}"></span>`:''}</th>`).join('')}</tr></thead><tbody>${order.products.map((p,i)=>`<tr><td><button type="button" class="onw-image-button" data-onw-image="${i}" aria-label="预览${esc(p.name)}"><img class="onw-image" src="${p.image}" alt="${esc(p.name)}"></button></td><td><span class="onw-product-name">${esc(p.name)}</span><small>商品编码：${p.code}</small><small>商品条码：${p.barcode}</small></td><td>${p.spec}</td><td>${p.quantity}</td><td>${money(p.price)}</td><td>${money(p.amount)}</td><td class="onw-discount-split">${discountBreakdown(p)}</td><td>${money(p.invoicePrice)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function feeSummary(order){
    // 费用与分摊均为原型演示金额；保留原订单总额和顾客支付数据。
    const pickup=order.delivery==='自提';
    const productTotal=order.products.reduce((sum,p)=>sum+Math.round(Number(p.amount)*100),0)/100;
    const merchantDiscount=order.products.reduce((sum,p)=>sum+Math.round(Math.round(Number(p.discount)*100)*0.6),0)/100;
    const discount=order.products.reduce((sum,p)=>sum+Math.round(Number(p.discount)*100),0)/100;
    return {total:Number(order.total||productTotal),goods:productTotal,packaging:1,packing:1,delivery:pickup?0:9,customerDelivery:pickup?0:4,merchantDiscount,platformDiscount:discount-merchantDiscount,commission:pickup?2.3:2.5,deliveryDiscount:pickup?0:5,merchantDeliveryDiscount:pickup?0:3.5,platformDeliveryDiscount:pickup?0:1.5,platformCommission:1.5,fulfillment:0.8,distance:pickup?0:0.2};
  }
  function amounts(order){
    const f=feeSummary(order),rows=[
      [['订单合计',f.total],['商品合计',f.goods],['包装费',f.packaging],['打包费',f.packing],['应付配送费',f.delivery]],
      [['顾客实付配送费',f.customerDelivery,'delivery'],['商家优惠',f.merchantDiscount],['平台优惠',f.platformDiscount],['佣金及服务费',f.commission,'commission']]
    ];
    return `<div class="onw-money">${rows.map(row=>`<div class="onw-money-row">${row.map(([label,value,kind])=>kind?`<button type="button" class="onw-money-field onw-fee-trigger" data-onw-fee="${kind}" data-id="${order.id}" aria-expanded="false" aria-describedby="onwFeePopover"><span>${label}：</span><b>${money(value)}</b><i class="onw-fee-arrow" aria-hidden="true"></i></button>`:`<span class="onw-money-field"><span>${label}：</span><b>${money(value)}</b></span>`).join('')}</div>`).join('')}</div>`;
  }

  function traceSteps(order){
    const timeOf=name=>order.timeline.findLast(([status])=>status===name)?.[1]||'';
    const accepted=timeOf('已接单'),completed=timeOf('已完成');
    // 首单仅在轨迹展示中补齐七个节点，用于完整流程演示。
    if(order.id===orders[0].id){
      const base=Date.parse((accepted||order.created).replace(' ','T')+'Z');
      const at=seconds=>new Date(base+seconds*1000).toISOString().slice(0,19).replace('T',' ');
      return [['顾客下单',-35],['接单成功',0],['小票打印',2],['拣货完成',180],['骑手已取货',300],['骑手已送达',1200],['订单已完成',1205]].map(([label,seconds])=>({label,time:at(seconds)}));
    }
    // 其余订单仅展示已有事件与打印记录，不补充未发生的节点。
    const created=timeOf('新订单')||order.created;
    // 原示例只有打印次数，已有打印记录暂按接单后 2 秒补充演示时间。
    const printed=timeOf('小票打印')||order.printedAt||(order.prints>0?new Date(Date.parse((accepted||created).replace(' ','T')+'Z')+2000).toISOString().slice(0,19).replace('T',' '):'');
    return [
      {label:'顾客下单',time:created},
      {label:'接单成功',time:accepted},
      {label:'小票打印',time:printed},
      {label:'拣货完成',time:timeOf('已备货')||timeOf('待自提')},
      {label:'骑手已取货',time:timeOf('配送中')},
      {label:'骑手已送达',time:timeOf('骑手已送达')||timeOf('已送达')},
      {label:'订单已完成',time:completed}
    ].filter(step=>step.time).sort((a,b)=>a.time.localeCompare(b.time));
  }
  function trace(order){
    const steps=traceSteps(order),current=steps.length-1;
    return `<aside class="onw-card-timeline" aria-label="订单${order.seq}轨迹"><div class="onw-trace-panel"><div class="onw-trace-scroll" tabindex="0" aria-label="订单${order.seq}轨迹，可上下滚动"><ol class="onw-trace-list">${steps.map((step,i)=>`<li class="is-done ${i===current?'is-current':''}"><span class="onw-trace-dot" aria-hidden="true">✓</span><span class="onw-trace-label">${esc(step.label)}</span><time>${esc(step.time)}</time></li>`).join('')}</ol></div></div></aside>`;
  }
  function card(order){
    const open=state.expanded.has(order.id),picking=statusKey(order.status)==='picking',completed=order.status==='已完成',pickup=order.delivery==='自提';
    const placedAt=traceSteps(order).find(step=>step.label==='顾客下单')?.time||order.created;
    const action=picking
      ?`<button type="button" class="onw-button onw-outline" data-onw-action="pick" data-id="${order.id}">拣货</button>`
      :completed?`<button type="button" class="onw-button onw-outline" data-onw-action="invoice" data-id="${order.id}" ${order.invoiceStatus==='开票中'?'disabled title="开票申请已提交"':''}>开票</button>`:'';
    return `<article class="onw-card ${open?'onw-detail-expanded':''} ${state.selected.has(order.id)?'selected':''}" data-onw-order="${order.id}">
      <header class="onw-card-header">
        <div class="onw-card-heading"><input type="checkbox" data-onw-select="${order.id}" aria-label="选择订单${order.seq} ${order.store}" ${state.selected.has(order.id)?'checked':''}><strong class="onw-sequence">#${order.seq}</strong><span class="onw-channel ${order.channel==='美团外卖'?'meituan':''}" aria-label="${order.channel}">${order.channel==='美团外卖'?'美':'淘'}</span><span class="onw-store-code onw-muted" aria-label="门店编码 ${esc(order.storeCode)}">${esc(order.storeCode)}</span><strong>${esc(order.store)}</strong><span class="onw-tag">${order.type}</span><span class="onw-tag onw-delivery ${pickup?'onw-pickup':''}">${order.delivery}</span><span class="onw-expected">预计 <b>${pickup?order.created.slice(5,10)+' '+order.expected:order.expected}</b> ${pickup?'前到店':'送达'}</span>${order.refundAmount>0?`<button type="button" class="onw-refund-tag" data-onw-refund="${order.id}" aria-label="查看订单${order.channelNo}退款">已退款 <span aria-hidden="true">›</span></button>`:''}</div>
        <div class="onw-card-state"><strong>${displayStatus(order.status)}</strong><button type="button" class="onw-link" data-onw-action="detail" data-id="${order.id}">订单详情 ›</button></div>
      </header>
      <div class="onw-card-layout"><div class="onw-card-main"><div class="onw-card-content">
        <div class="onw-card-info">
          <section class="onw-customer-section"><div class="onw-customer"><span class="onw-muted">顾客</span><strong>${esc(order.customer)}</strong><span>${esc(order.phone)}</span><span class="onw-muted onw-small">${esc(order.tail)}</span><span class="onw-address">${esc(order.address)}</span></div>
          ${order.note?`<div class="onw-notice"><i aria-hidden="true">i</i><span>备注：${esc(order.note)}</span></div>`:''}</section>
          ${pickup?'':`<div class="onw-delivery-info">${order.rider?`<span class="onw-muted">骑手</span><span>${esc(order.rider)}</span><span>${esc(order.riderPhone)}</span>`:''}<span class="onw-tag">${order.deliveryMode}</span></div>`}
          <div class="onw-summary"><span>商品 <strong>${order.quantity}</strong> 件 <span class="onw-muted">/ 总重量 ${order.weight}</span></span><span class="onw-paid">顾客支付：<strong>￥${order.paid}</strong></span><span class="onw-paid onw-expected-income">预计收入：<strong>${orderAmount(order,'expectedIncome')===null?'--':'￥'+Number(order.expectedIncome).toFixed(2)}</strong></span><button type="button" class="onw-link" data-onw-toggle="${order.id}" aria-expanded="${open}" aria-controls="onwDetail${order.id}">${open?'收起明细 ⌃':'展示明细 ⌄'}</button></div>
        </div>
      </div>
      <section class="onw-detail" id="onwDetail${order.id}" aria-label="订单${order.seq}商品明细" ${open?'':'hidden'}>${order.products.length?amounts(order):''}${open?table(order):''}</section>
      <footer class="onw-card-footer">
        <div class="onw-order-meta"><span class="onw-order-number">订单号 ${order.channelNo}<button type="button" class="onw-copy" data-onw-copy="${order.channelNo}" aria-label="复制订单号">⧉</button></span><span class="onw-order-created">下单时间 <time datetime="${esc(placedAt.replace(' ','T'))}">${esc(placedAt)}</time></span><span>打印次数 ${order.prints}</span>${action?`<div class="onw-footer-actions" aria-label="订单${order.seq}操作">${action}</div>`:''}</div>
      </footer></div>${trace(order)}</div>
    </article>`;
  }
  function hideFeePopover(){
    clearTimeout(feeHideTimer);
    if(feePopover.matches(':popover-open'))feePopover.hidePopover();
    feeAnchor?.setAttribute('aria-expanded','false');feeAnchor=null;
  }
  function showFeePopover(anchor){
    clearTimeout(feeHideTimer);
    const order=orders.find(order=>order.id===anchor.dataset.id);if(!order)return;
    if(feeAnchor&&feeAnchor!==anchor)feeAnchor.setAttribute('aria-expanded','false');
    feeAnchor=anchor;const f=feeSummary(order),delivery=anchor.dataset.onwFee==='delivery';
    const items=delivery?[['配送费总优惠',f.deliveryDiscount],['商家承担',f.merchantDeliveryDiscount],['平台承担',f.platformDeliveryDiscount]]:[['平台佣金',f.platformCommission],['履约服务费',f.fulfillment],['远距离配送费',f.distance]];
    feePopover.innerHTML=items.map(([label,value],i)=>`<div class="onw-fee-popover-row ${delivery&&i>0?'onw-fee-indent':''}"><span>${label}：</span><span>${money(value)}</span></div>`).join('');
    const host=anchor.closest('dialog')||page;if(feePopover.parentElement!==host){if(feePopover.matches(':popover-open'))feePopover.hidePopover();host.appendChild(feePopover);}
    if(!feePopover.matches(':popover-open'))feePopover.showPopover();
    anchor.setAttribute('aria-expanded','true');
    const a=anchor.getBoundingClientRect(),tip=feePopover.getBoundingClientRect();
    const left=Math.max(12,Math.min(a.left,innerWidth-tip.width-12));
    const below=a.bottom+8,top=below+tip.height<=innerHeight-12?below:Math.max(12,a.top-tip.height-8);
    feePopover.style.left=left+'px';feePopover.style.top=top+'px';
  }
  page.addEventListener('pointerover',event=>{const anchor=event.target.closest('[data-onw-fee]');if(anchor&&!anchor.contains(event.relatedTarget))showFeePopover(anchor);});
  page.addEventListener('pointerout',event=>{const anchor=event.target.closest('[data-onw-fee]');if(anchor&&!anchor.contains(event.relatedTarget)&&!feePopover.contains(event.relatedTarget))feeHideTimer=setTimeout(hideFeePopover,100);});
  page.addEventListener('focusin',event=>{const anchor=event.target.closest('[data-onw-fee]');if(anchor)showFeePopover(anchor);});
  page.addEventListener('focusout',event=>{if(event.target.closest('[data-onw-fee]')&&!feePopover.contains(event.relatedTarget))feeHideTimer=setTimeout(hideFeePopover,100);});
  feePopover.addEventListener('pointerenter',()=>clearTimeout(feeHideTimer));
  feePopover.addEventListener('pointerleave',hideFeePopover);
  listScroll.addEventListener('scroll',hideFeePopover,{passive:true});
  window.addEventListener('resize',hideFeePopover);
  document.addEventListener('pointerdown',event=>{if(!event.target.closest('[data-onw-fee]')&&!feePopover.contains(event.target))hideFeePopover();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&feePopover.matches(':popover-open')){event.preventDefault();hideFeePopover();}});
  const resetOrderScroll = keepToolbar => resetOrderListScroll(listScroll, keepToolbar);
  function renderSelection(){
    const rows=visible(),all=rows.length>0&&rows.every(order=>state.selected.has(order.id));
    $('#onwSelectAll').textContent=all?'取消全选':'全选';$('#onwSelectAll').setAttribute('aria-pressed',all);
    page.querySelectorAll('[data-onw-select]').forEach(input=>{input.checked=state.selected.has(input.dataset.onwSelect);input.closest('.onw-card').classList.toggle('selected',input.checked);});
  }
  function render(){
    hideFeePopover();
    const matchesRows=orders.filter(matches),rows=filtered(),max=Math.max(1,Math.ceil(rows.length/state.size));state.page=Math.min(max,Math.max(1,state.page));
    $('#onwStatusTabs').innerHTML=tabs.map(([key,name])=>`<button type="button" data-onw-tab="${key}" class="${state.tab===key?'active':''}" aria-pressed="${state.tab===key}">${name}(<span class="${key==='exception'?'onw-exception-count':''}">${key==='all'?matchesRows.length:matchesRows.filter(order=>statusKey(order.status)===key).length}</span>)</button>`).join('');
    $('#onwOrders').innerHTML=visible().map(card).join('')||'<div class="onw-empty">暂无符合条件的订单</div>';
    $('#onwTotal').textContent=`共 ${rows.length} 条信息`;
    const start=Math.max(1,Math.min(state.page-2,max-4)),numbers=Array.from({length:Math.min(5,max)},(_,i)=>start+i);
    $('#onwPages').innerHTML=`<button type="button" data-onw-page="${state.page-1}" aria-label="上一页" ${state.page===1?'disabled':''}>‹</button>${start>1?'<button type="button" data-onw-page="1">1</button><span>…</span>':''}${numbers.map(n=>`<button type="button" data-onw-page="${n}" ${state.page===n?'aria-current="page"':''}>${n}</button>`).join('')}${numbers.at(-1)<max?`<span>…</span><button type="button" data-onw-page="${max}">${max}</button>`:''}<button type="button" data-onw-page="${state.page+1}" aria-label="下一页" ${state.page===max?'disabled':''}>›</button>`;
    $('#onwPageJump').value=state.page;$('#onwPageJump').max=max;renderSelection();
  }
  function dialog(title,body,action=null,confirm='确定'){
    hideFeePopover();
    $('#onwDialog').classList.toggle('onw-dialog-compact',['开票','批量开票','查看导出'].includes(title));
    dialogAction=action;$('#onwDialogTitle').textContent=title;$('#onwDialogBody').innerHTML=body;$('#onwDialogFooter').innerHTML=`<button type="button" class="onw-button" data-onw-close>${action?'取消':'关闭'}</button>${action?`<button type="button" class="onw-button onw-primary" data-onw-confirm>${confirm}</button>`:''}`;$('#onwDialog').showModal();
  }
  const orderInfo=order=>`<dl><dt>订单序号</dt><dd>#${order.seq}</dd><dt>订单号</dt><dd>${order.channelNo}</dd><dt>门店名称</dt><dd>${esc(order.store)}</dd><dt>订单来源</dt><dd>${order.channel}</dd><dt>订单状态</dt><dd>${displayStatus(order.status)}</dd><dt>顾客支付</dt><dd>￥${order.paid}</dd></dl>`;
  function changeStatus(order,status){order.status=status;order.picking='';order.timeline.push([status,'2026-11-20 17:20:00']);}
  function operate(action,order){
    if(action==='detail')dialog('订单详情',orderInfo(order)+`<p>顾客：${esc(order.customer)}　${esc(order.phone)} ${esc(order.tail)}</p><p>${esc(order.address)}</p>${order.note?`<div class="onw-notice"><i>i</i><span>备注：${esc(order.note)}</span></div>`:''}`+(order.products.length?amounts(order):'')+table(order));
    if(action==='pick'){
      if(order.status!=='已接单'){toast('当前订单无需拣货');return;}
      const isPickup = order.delivery === '自提';
      dialog('拣货', orderInfo(order) + table(order), () => {
        changeStatus(order, isPickup ? '待自提' : '已备货');
        render();
        toast(`拣货完成，订单${displayStatus(order.status)}`);
      }, '拣货完成');
    }
    if(action==='invoice'){
      if(order.status!=='已完成'){toast('订单完成后才可开票');return;}
      if(order.invoiceStatus==='开票中'){toast('开票申请已提交');return;}
      dialog('开票',orderInfo(order),()=>{order.invoiceStatus='开票中';render();toast('开票申请已提交');},'提交开票申请');
    }
  }
  function applyOrderFilters(filters) {
    state.applied = filters;
    state.page = 1;
    state.selected.clear();
    render();
    resetOrderScroll();
  }
  page.addEventListener('onw:lookup-order', event => {
    const filters = {...defaultFilters, platformOrderNo: event.detail};
    for (const [name, value] of Object.entries(filters)) {
      form.elements[name].value = value;
    }
    form.elements.amountField.dispatchEvent(new Event('change'));
    if (!form.elements.platformOrderNo.getClientRects().length && $('#onwAdvanced').hidden) {
      $('#onwExpand').click();
    }
    state.tab = 'all';
    applyOrderFilters(filters);
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();const q=Object.fromEntries(new FormData(form));
    for(const key of ['platformSequence','platformOrderNo','phone','product'])q[key]=q[key].trim();
    if(q.start&&q.end&&q.start>q.end){toast('开始时间不能晚于结束时间');return;}
    if(q.incomeMin!==''&&q.incomeMax!==''&&Number(q.incomeMin)>Number(q.incomeMax)){toast('最低金额不能大于最高金额');return;}
    applyOrderFilters(q);
    toast((q.incomeMin!==''||q.incomeMax!=='')&&!orders.some(order=>orderAmount(order,q.amountField)!==null)?`当前示例未提供${amountLabels[q.amountField]}数据，暂无匹配结果`:'查询完成');
  });
  form.elements.amountField.addEventListener('change',()=>{const label=amountLabels[form.elements.amountField.value];form.elements.incomeMin.setAttribute('aria-label',label+'最低金额');form.elements.incomeMax.setAttribute('aria-label',label+'最高金额');});
  $('#onwDatePreset').addEventListener('change',event=>{
    const key=event.target.value;if(!key)return;
    const start=new Date(),end=new Date();
    if(key==='yesterday'){start.setDate(start.getDate()-1);end.setDate(end.getDate()-1);}
    if(key==='week')start.setDate(start.getDate()-6);
    if(key==='month')start.setDate(start.getDate()-29);
    const date=value=>`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
    form.elements.start.value=date(start)+'T00:00';form.elements.end.value=date(end)+'T23:59';
  });
  ['start','end'].forEach(name=>form.elements[name].addEventListener('input',()=>$('#onwDatePreset').value=''));
  form.addEventListener('reset',()=>{form.elements.incomeMin.setAttribute('aria-label','预计收入最低金额');form.elements.incomeMax.setAttribute('aria-label','预计收入最高金额');state.applied={...defaultFilters};state.tab='all';state.page=1;state.selected.clear();render();resetOrderScroll();toast('已重置查询条件');});
  $('#onwExpand').addEventListener('click',()=>{const open=$('#onwAdvanced').hidden;$('#onwAdvanced').hidden=!open;$('.onw-filter-main').classList.toggle('expanded',open);$('#onwExpand').setAttribute('aria-expanded',open);$('#onwExpand').setAttribute('aria-label',open?'收起筛选':'展开筛选');$('#onwExpand').textContent=open?'⌃':'⌄';});
  $('#onwSelectAll').addEventListener('click',()=>{const rows=visible(),all=rows.length>0&&rows.every(order=>state.selected.has(order.id));rows.forEach(order=>all?state.selected.delete(order.id):state.selected.add(order.id));renderSelection();});
  $('#onwBatchInvoice').addEventListener('click', () => {
    const selectedCompleted = orders.filter(order => state.selected.has(order.id) && order.status === '已完成');
    const invoiceableOrders = selectedCompleted.filter(order => order.invoiceStatus !== '开票中');
    if (!invoiceableOrders.length) {
      toast(!state.selected.size ? '请先勾选需要开票的订单'
        : selectedCompleted.length ? '所选已完成订单已提交开票申请'
        : '请勾选已完成的订单进行开票');
      return;
    }
    const items = invoiceableOrders.map(order =>
      `<li><strong>#${order.seq}　${esc(order.store)}</strong><span>${order.channelNo}</span></li>`
    ).join('');
    dialog('批量开票', `<p>所选订单中有 ${invoiceableOrders.length} 笔已完成订单可开票，请确认。</p><ul class="onw-menu-list">${items}</ul>`, () => {
      invoiceableOrders.forEach(order => order.invoiceStatus = '开票中');
      state.selected.clear();
      render();
      toast(`已提交 ${invoiceableOrders.length} 笔订单的批量开票申请`);
    }, '提交开票申请');
  });
  $('#onwViewExports').addEventListener('click', () => {
    const items = exportHistory.map(item =>
      `<li><strong>订单管理新.csv</strong><span>${item.time} · ${item.count} 条 · 已提交</span></li>`
    ).join('');
    dialog('查看导出', items ? `<ul class="onw-menu-list">${items}</ul>` : '<p class="onw-muted">暂无导出记录</p>');
  });
  $('#onwExport').addEventListener('click',()=>{
    const rows=filtered();if(!rows.length){toast('暂无可导出的订单');return;}
    const csv=[['订单ID','渠道订单号','门店名称','订单来源','订单状态','下单时间','顾客支付'],...rows.map(order=>[order.id,order.channelNo,order.store,order.channel,order.status,order.created,order.paid])].map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='订单管理新.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);exportHistory.unshift({count:rows.length,time:new Date().toLocaleTimeString('zh-CN',{hour12:false})});toast(`订单导出已提交，共 ${rows.length} 条`);
  });
  $('#onwPageSize').addEventListener('change',event=>{state.size=Number(event.target.value);state.page=1;state.selected.clear();render();resetOrderScroll(true);});
  $('#onwPageJump').addEventListener('change',event=>{const n=Number(event.target.value);if(!Number.isInteger(n)||n<1||n>Number(event.target.max)){event.target.value=state.page;toast('请输入有效页码');return;}state.page=n;state.selected.clear();render();resetOrderScroll(true);});
  page.addEventListener('change',event=>{if(event.target.matches('[data-onw-select]')){const id=event.target.dataset.onwSelect;event.target.checked?state.selected.add(id):state.selected.delete(id);renderSelection();}});
  page.addEventListener('click',async event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.onwFee){showFeePopover(button);return;}
    if(button.hasAttribute('data-onw-close')){hideFeePopover();$('#onwDialog').close();return;}
    if(button.hasAttribute('data-onw-confirm')){dialogAction?.();$('#onwDialog').close();return;}
    if(button.dataset.onwTab){state.tab=button.dataset.onwTab;state.page=1;state.selected.clear();render();resetOrderScroll(true);}
    if(button.dataset.onwToggle){const id=button.dataset.onwToggle;state.expanded.has(id)?state.expanded.delete(id):state.expanded.add(id);render();}
    if(button.dataset.onwPage){state.page=Number(button.dataset.onwPage);state.selected.clear();render();resetOrderScroll(true);}
    if(button.dataset.onwRefund){openConstructionPage('退单管理');return;}
    if(button.dataset.onwAction){const order=orders.find(order=>order.id===button.dataset.id);operate(button.dataset.onwAction,order);}
    if(button.dataset.onwCopy){try{await navigator.clipboard.writeText(button.dataset.onwCopy);toast('已复制');}catch{toast('复制未完成，请手动复制订单号');}}
    if(button.hasAttribute('data-onw-image')){const p=products[Number(button.dataset.onwImage)];dialog('商品图片',`<img class="onw-preview-image" src="${p.image}" alt="${esc(p.name)}">`);}
  });

  function applyWidths(){page.querySelectorAll('.onw-table').forEach(t=>{t.style.width='100%';t.style.minWidth=widths.reduce((a,b)=>a+b,0)+'px';t.querySelectorAll('col').forEach((col,i)=>col.style.width=widths[i]+'px');t.querySelectorAll('[data-onw-resize]').forEach(handle=>handle.setAttribute('aria-valuenow',widths[Number(handle.dataset.onwResize)]));});}
  page.addEventListener('pointerdown',event=>{const handle=event.target.closest('[data-onw-resize]');if(!handle||event.button!==0)return;event.preventDefault();const index=Number(handle.dataset.onwResize);widths=[...handle.closest('tr').cells].map(cell=>cell.getBoundingClientRect().width);resize={index,x:event.clientX,width:widths[index]};handle.setPointerCapture(event.pointerId);document.body.classList.add('onw-resizing');});
  page.addEventListener('pointermove',event=>{if(!resize)return;widths[resize.index]=Math.max(minWidths[resize.index],Math.round(resize.width+event.clientX-resize.x));applyWidths();});
  const finishResize=()=>{resize=null;document.body.classList.remove('onw-resizing');};['pointerup','pointercancel','lostpointercapture'].forEach(name=>page.addEventListener(name,finishResize));
  page.addEventListener('keydown',event=>{const handle=event.target.closest('[data-onw-resize]');if(!handle||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const index=Number(handle.dataset.onwResize);widths=[...handle.closest('tr').cells].map(cell=>cell.getBoundingClientRect().width);widths[index]=Math.max(minWidths[index],widths[index]+(event.key==='ArrowRight'?16:-16));applyWidths();});
  $('#onwStore').insertAdjacentHTML('beforeend',[...new Set(newOrderSeed.map(order=>order.store))].map(store=>`<option value="${esc(store)}">${esc(store)}</option>`).join(''));
  $('#onwCategory').insertAdjacentHTML('beforeend',unifiedCategoryTree.filter(category=>category.name!=='全部商品').map(category=>`<option value="${esc(category.name)}">${esc(category.name)}</option>${category.children.map(child=>`<option value="${esc(child.name)}">　${esc(child.name)}</option>`).join('')}`).join(''));
  render();
})();
