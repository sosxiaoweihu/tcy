function openJpyOrderPage(shouldAddTab = true) {
  if (shouldAddTab) addOrActivateTab('jpy / 订单管理');
  leaveTongchengAppPage(); leaveCustomTaskPage();
  document.body.classList.remove('unified-category-mode');
  unifiedCategorySidebar.hidden = true;
  const page = document.getElementById('jpyOrderPage');
  [...page.parentElement.children].forEach(el => { if (el.tagName === 'SECTION') el.hidden = el !== page; });
  document.querySelectorAll('.module-panel').forEach(el => el.hidden = true);
  document.querySelectorAll('.side-nav [data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === 'jpy'));
  document.querySelectorAll('#jpyMenu [data-page]').forEach(el=>el.classList.toggle('active',el.dataset.page==='jpy / 订单管理'));
  page.hidden = false; pageTabs.hidden = false;
  window.scrollTo({top:0,behavior:"instant"});
}
(() => {
  const page = document.getElementById('jpyOrderPage'), $ = selector => page.querySelector(selector), form = $('#jpoFilters');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const products = [
    {name:'思念脆皮烤肠（原味）500g/袋',code:'934157',barcode:'6921665747403',sku:'1348520053941254',spec:'500g',quantity:2,price:'12.08',original:'16.09',amount:'24.16',discount:'18.71',invoicePrice:'6.74',invoiceAmount:'13.47',image:'./assets/orders-new/product-1.png'},
    {name:'【火锅季】海底捞 牛油火锅底料 90g/袋',code:'828980',barcode:'6975742473570',sku:'1370516984348997',spec:'90g',quantity:2,price:'6.37',original:'6.37',amount:'12.74',discount:'2.48',invoicePrice:'5.13',invoiceAmount:'10.26',image:'./assets/orders-new/product-2.png'},
    {name:'【火锅季】双汇 包心鱼味丸 450g/支',code:'718343',barcode:'6902890267959',sku:'825037624214597',spec:'1*1',quantity:2,price:'12.42',original:'12.42',amount:'24.84',discount:'4.83',invoicePrice:'10.01',invoiceAmount:'20.01',image:'./assets/orders-new/product-3.webp'}
  ];
  const orders = jpyOrderSeed.map((o, i) => ({...structuredClone(o), products:i === 0 ? structuredClone(products) : [], created:o.timeline[0][1], reserved:false}));
  // 首屏以外为本地演示记录，使状态数量、分页与快照保持一致。
  [...Array(2).fill('已接单'), ...Array(3).fill('配送中'), ...Array(2093).fill('已完成'), ...Array(109).fill('已取消')].forEach((status, i) => {
    const o = structuredClone(jpyOrderSeed[i % jpyOrderSeed.length]);
    orders.push({...o,id:String(1745100000000000 + i),channelNo:String(4036000000000000000n + BigInt(i)),seq:String(i+30),status,created:'2026-11-19 16:00:00',timeline:[[status,'2026-11-19 16:00:00']],products:[],reserved:false});
  });
  const tabs = [['all','全部'],['new','新订单'],['picking','待备货'],['ready','待配送'],['pickup','待自提'],['delivering','配送中'],['exception','异常单'],['completed','已完成'],['cancelled','已取消']];
  const statusKey = status => ({'新订单':'new','已接单':'picking','已备货':'ready','待自提':'pickup','配送中':'delivering','异常单':'exception','已完成':'completed','已取消':'cancelled'}[status]);
  const columns = ['商品图','商品信息','SKUID','规格','属性','库位','数量','售价/原价','商品金额','总优惠金额','开票价格','开票金额'];
  let widths = [82,240,180,88,64,64,64,100,100,100,100,100];
  const minimums = [72,180,150,72,60,60,60,88,88,88,88,88];
  const defaults = Object.fromEntries(new FormData(form));
  const state = {applied:{...defaults},tab:'all',page:1,size:10,selected:new Set(),expanded:new Set([orders[0].id])};
  let timer, confirmAction, resize;
  function toast(message) { $('#jpoToast').textContent=message; $('#jpoToast').hidden=false; clearTimeout(timer); timer=setTimeout(()=>$('#jpoToast').hidden=true,2600); }
  function matches(o) {
    const q=state.applied;
    return (!q.sequence || o.seq===q.sequence.replace(/^#/,'')) && (!q.channelNo || o.channelNo.includes(q.channelNo)) && (!q.channel || o.channel===q.channel)
      && (!q.store || [o.store,o.storeCode,'蚌埠合家福（总部）'].some(v=>v.includes(q.store)))
      && (!q.product || o.products.some(p=>p.name.includes(q.product))) && (!q.reserved || o.reserved===(q.reserved==='yes'))
      && (!q.phone || [o.phone,o.tail].some(v=>v.includes(q.phone))) && (!q.status || o.status===q.status)
      && (!q.start || o.created.replace(' ','T')>=q.start) && (!q.end || o.created.replace(' ','T')<=q.end);
  }
  const filtered = () => orders.filter(o=>matches(o)&&(state.tab==='all'||statusKey(o.status)===state.tab));
  const visible = () => filtered().slice((state.page-1)*state.size,state.page*state.size);
  function table(o) {
    if (!o.products.length) return '<div class="jpo-empty">上传文件未展开此订单的商品明细</div>';
    return `<div class="jpo-table-scroll" tabindex="0" aria-label="商品明细，可横向滚动"><table class="jpo-table" style="width:${widths.reduce((a,b)=>a+b,0)}px"><colgroup>${widths.map(w=>`<col style="width:${w}px">`).join('')}</colgroup><thead><tr>${columns.map((n,i)=>`<th scope="col">${n}${i<columns.length-1?`<span class="jpo-resize" role="separator" tabindex="0" aria-label="调整${n}列宽" aria-orientation="vertical" aria-valuemin="${minimums[i]}" aria-valuenow="${widths[i]}" data-jpo-resize="${i}"></span>`:''}</th>`).join('')}</tr></thead><tbody>${o.products.map((p,i)=>`<tr><td><button class="jpo-image-button" type="button" data-jpo-image="${i}" aria-label="预览${esc(p.name)}"><img class="jpo-image" src="${p.image}" alt="${esc(p.name)}"></button></td><td><span class="jpo-product-name">${esc(p.name)}</span><small>商品编码：${p.code}</small><small>商品条码：${p.barcode}</small></td><td>${p.sku}</td><td>${p.spec}</td><td>--</td><td></td><td>${p.quantity}</td><td>${p.price}<small><s>${p.original}</s></small></td><td>${p.amount}</td><td>${p.discount}</td><td>${p.invoicePrice}</td><td>${p.invoiceAmount}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function amounts(o) {
    if (!o.products.length) return '';
    return `<div class="jpo-money">${[['商品总金额','69.76'],['实付金额',o.paid],['总优惠金额','30.02'],['顾客支付配送费','4.00'],['顾客支付包装费','1.00']].map(([n,v])=>`<span>${n}：<b>￥${v}</b></span>`).join('')}<button class="jpo-link" data-jpo-action="discount" data-id="${o.id}">查看优惠详情</button></div>`;
  }
  function card(o) {
    const expanded=state.expanded.has(o.id),picking=o.status==='已接单';
    return `<article class="jpo-card ${state.selected.has(o.id)?'selected':''}" data-jpo-order="${o.id}"><header class="jpo-card-header"><div class="jpo-card-heading"><input type="checkbox" data-jpo-select="${o.id}" aria-label="选择订单${o.seq} ${esc(o.store)}" ${state.selected.has(o.id)?'checked':''}><strong class="jpo-sequence">#${o.seq}</strong><span class="jpo-channel ${o.channel==='美团外卖'?'meituan':''}" aria-label="${o.channel}">${o.channel==='美团外卖'?'美':'淘'}</span><strong>${esc(o.store)}</strong><span class="jpo-tag">${o.type}</span><span class="jpo-tag jpo-delivery">${o.delivery}</span><span class="jpo-expected">预计 <b>${o.expected}</b> 送达</span>${o.distance?`<span class="jpo-time-warning">距超时 ${o.distance}</span>`:''}</div><div class="jpo-card-state"><strong>${o.status}</strong><span>${o.status==='已完成'?'未核销':'不应核销'}</span><button class="jpo-link" data-jpo-action="detail" data-id="${o.id}">订单详情 ›</button></div></header>
      <div class="jpo-card-content"><div class="jpo-customer"><span class="jpo-muted">顾客</span><strong>${esc(o.customer)}</strong><span>${esc(o.phone)}</span><span class="jpo-muted jpo-small">${esc(o.tail)}</span><span class="jpo-address">${esc(o.address)}</span></div>${o.note?`<div class="jpo-notice"><i aria-hidden="true">i</i><span>备注：${esc(o.note)}</span></div>`:''}<div class="jpo-delivery-info">${o.rider?`<span class="jpo-muted">骑手</span><span>${esc(o.rider)}</span><span>${esc(o.riderPhone)}</span>`:''}<span class="jpo-tag">${o.deliveryMode}</span></div><div class="jpo-summary"><span>商品 <strong>${o.quantity}</strong> 件 <span class="jpo-muted">/ 总重量 ${o.weight}</span></span>${picking?`<span class="jpo-time-warning">${o.picking}</span>`:''}<span class="jpo-paid">顾客支付：<strong>￥${o.paid}</strong></span><button class="jpo-link" data-jpo-toggle="${o.id}" aria-expanded="${expanded}" aria-controls="jpoDetail${o.id}">${expanded?'收起明细 ⌃':'展示明细 ⌄'}</button></div><div class="jpo-card-actions">${picking?`<button class="jpo-button jpo-primary" data-jpo-action="ready" data-id="${o.id}">备货完成</button>`:''}${o.status!=='已取消'?`<button class="jpo-button" data-jpo-action="cancel" data-id="${o.id}">取消订单</button><button class="jpo-button" data-jpo-action="refund" data-id="${o.id}">部分退款</button>`:''}${picking?`<button class="jpo-button" data-jpo-action="exchange" data-id="${o.id}">换货</button>`:''}</div></div>
      <section id="jpoDetail${o.id}" class="jpo-detail" aria-label="订单${o.seq}商品明细" ${expanded?'':'hidden'}>${expanded?amounts(o)+table(o):''}</section><footer class="jpo-card-footer"><div class="jpo-order-meta"><span>订单ID ${o.id}</span><span>渠道订单号 ${o.channelNo}</span><span>打印次数 ${o.prints}</span></div></footer><div class="jpo-bottom-trace"><span class="jpo-muted">订单轨迹：</span>${o.timeline.map(([s,t])=>`<span class="jpo-step">${esc(s)}　${esc(t)}</span>`).join('')}<button class="jpo-link" data-jpo-action="trace" data-id="${o.id}">轨迹详情</button></div></article>`;
  }
  function renderSelection() {
    const rows=visible(),all=rows.length>0&&rows.every(o=>state.selected.has(o.id));
    $('#jpoSelectAll').textContent=all?'取消全选':'全选'; $('#jpoSelectAll').setAttribute('aria-pressed',all);
    $('#jpoSelectionCount').hidden=!state.selected.size; $('#jpoSelectionCount').textContent=`已选 ${state.selected.size} 单`;
    page.querySelectorAll('[data-jpo-select]').forEach(el=>{el.checked=state.selected.has(el.dataset.jpoSelect);el.closest('article').classList.toggle('selected',el.checked);});
  }
  function render() {
    const rows=filtered(),all=orders.filter(matches),max=Math.max(1,Math.ceil(rows.length/state.size));state.page=Math.min(max,Math.max(1,state.page));
    $('#jpoStatusTabs').innerHTML=tabs.map(([k,n])=>`<button type="button" data-jpo-tab="${k}" class="${state.tab===k?'active':''}" aria-pressed="${state.tab===k}">${n}(<span class="${k==='exception'?'jpo-exception-count':''}">${k==='all'?all.length:all.filter(o=>statusKey(o.status)===k).length}</span>)</button>`).join('');
    $('#jpoOrders').innerHTML=visible().map(card).join('')||'<div class="jpo-empty">暂无符合条件的订单</div>';
    $('#jpoTotal').textContent=`共 ${rows.length} 条信息`;
    const start=Math.max(1,Math.min(state.page-2,max-4)),numbers=Array.from({length:Math.min(5,max)},(_,i)=>start+i);
    $('#jpoPages').innerHTML=`<button data-jpo-page="${state.page-1}" aria-label="上一页" ${state.page===1?'disabled':''}>‹</button>${numbers.map(n=>`<button data-jpo-page="${n}" ${n===state.page?'aria-current="page"':''}>${n}</button>`).join('')}${numbers.at(-1)<max?`<span>…</span><button data-jpo-page="${max}">${max}</button>`:''}<button data-jpo-page="${state.page+1}" aria-label="下一页" ${state.page===max?'disabled':''}>›</button>`;
    $('#jpoPageJump').max=max;$('#jpoPageJump').value=state.page;renderSelection();
    window.jpyOrderDetail.refresh();
  }
  function dialog(title,body,action=null,confirm='确定') {
    confirmAction=action;$('#jpoDialogTitle').textContent=title;$('#jpoDialogBody').innerHTML=body;
    $('#jpoDialogFooter').innerHTML=`<button class="jpo-button" data-jpo-close>${action?'取消':'关闭'}</button>${action?`<button class="jpo-button jpo-primary" data-jpo-confirm>${confirm}</button>`:''}`;
    $('#jpoDialog').showModal();
  }
  const info=o=>`<dl>${[['订单ID',o.id],['渠道订单号',o.channelNo],['门店名称',o.store],['渠道',o.channel],['订单状态',o.status],['顾客支付','￥'+o.paid]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  function changeStatus(o,status) { o.status=status; o.timeline.push([status,new Date().toLocaleString('sv-SE')]);o.picking=''; }
  function operate(action,o) {
    if(action==='detail') { window.jpyOrderDetail.show(o,{operate,toast,render,preview:i=>{const p=o.products[i];dialog('商品图片',`<img class="jpo-preview-image" src="./assets/jpy-order-detail/product-${i+1}.${i===2?'webp':'png'}" alt="${esc(p.name)}">`);}}); return; }
    if(action==='trace') dialog('轨迹详情',info(o)+`<ol class="jpo-trace-detail">${o.timeline.map(([s,t])=>`<li>${esc(s)}　${esc(t)}</li>`).join('')}</ol>`);
    if(action==='discount') dialog('优惠详情',`<p>总优惠金额：￥30.02</p><div class="jpo-notice"><i>i</i><span>上传文件仅提供优惠总额，未提供优惠项目与承担方明细。</span></div>`);
    if(action==='ready') dialog('备货完成',info(o)+'<p>确认此订单已完成备货？</p>',()=>{changeStatus(o,'已备货');render();toast('备货完成，订单已移至待配送');});
    if(action==='cancel') dialog('取消订单',info(o)+'<label class="jpo-form-row"><span>取消原因：</span><textarea id="jpoReason" required placeholder="请输入取消原因"></textarea></label>',()=>{if(!$('#jpoReason').value.trim()){toast('请填写取消原因');return false;}changeStatus(o,'已取消');render();toast('订单已取消（本地演示）');});
    if(action==='refund') dialog('部分退款',info(o)+`<label class="jpo-form-row"><span>退款金额：</span><input id="jpoRefundAmount" type="number" min="0.01" max="${o.paid}" step="0.01" placeholder="不得超过顾客支付金额"></label><label class="jpo-form-row"><span>退款原因：</span><textarea id="jpoReason" placeholder="请输入退款原因"></textarea></label>`,()=>{const amount=Number($('#jpoRefundAmount').value);if(!(amount>0&&amount<=Number(o.paid))||!$('#jpoReason').value.trim()){toast('请填写有效退款金额和原因');return false;}toast('部分退款申请已提交（本地演示）');});
    if(action==='exchange') dialog('换货',info(o)+table(o)+'<label class="jpo-form-row"><span>换货说明：</span><textarea id="jpoReason" placeholder="请输入换货商品及原因"></textarea></label>',()=>{if(!$('#jpoReason').value.trim()){toast('请填写换货说明');return false;}toast('换货申请已提交（本地演示）');});
  }
  form.addEventListener('submit',event=>{event.preventDefault();const q=Object.fromEntries(new FormData(form));for(const k of ['sequence','channelNo','store','product','phone'])q[k]=q[k].trim();if(q.channelNo&&q.channelNo.length<4){toast('渠道订单号至少输入四位');return;}if(q.start&&q.end&&q.start>q.end){toast('开始日期不能晚于结束日期');return;}state.applied=q;state.page=1;state.selected.clear();render();toast('查询完成');});
  form.addEventListener('reset',()=>{state.applied={...defaults};state.tab='all';state.page=1;state.selected.clear();render();toast('已重置查询条件');});
  $('#jpoExpand').addEventListener('click',()=>{const expanded=$('#jpoAdvanced').hidden;$('#jpoAdvanced').hidden=!expanded;$('.jpo-filter-main').classList.toggle('expanded',expanded);$('#jpoExpand').setAttribute('aria-expanded',expanded);$('#jpoExpand').setAttribute('aria-label',expanded?'收起筛选':'展开筛选');$('#jpoExpand').textContent=expanded?'⌃':'⌄';});
  $('#jpoSelectAll').addEventListener('click',()=>{const rows=visible(),all=rows.every(o=>state.selected.has(o.id));rows.forEach(o=>all?state.selected.delete(o.id):state.selected.add(o.id));renderSelection();});
  function closeBatch(){$('#jpoBatchMenu').hidden=true;$('#jpoBatch').setAttribute('aria-expanded','false');}
  $('#jpoBatch').addEventListener('click',()=>{const show=$('#jpoBatchMenu').hidden;$('#jpoBatchMenu').hidden=!show;$('#jpoBatch').setAttribute('aria-expanded',show);});
  $('#jpoExport').addEventListener('click',()=>toast(filtered().length?`订单导出已提交，共 ${filtered().length} 条`:'暂无可导出的订单'));
  $('#jpoPageSize').addEventListener('change',event=>{state.size=Number(event.target.value);state.page=1;state.selected.clear();render();});
  function jumpPage(event){const n=Number(event.target.value);if(!Number.isInteger(n)||n<1||n>Number(event.target.max)){toast('请输入有效页码');event.target.value=state.page;return;}state.page=n;state.selected.clear();render();}
  $('#jpoPageJump').addEventListener('change',jumpPage);
  $('#jpoPageJump').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();jumpPage(event);}});
  page.addEventListener('change',event=>{if(event.target.matches('[data-jpo-select]')){const id=event.target.dataset.jpoSelect;event.target.checked?state.selected.add(id):state.selected.delete(id);renderSelection();}});
  page.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-jpo-close'))$('#jpoDialog').close();
    if(button.hasAttribute('data-jpo-confirm')&&confirmAction?.()!==false)$('#jpoDialog').close();
    if(button.dataset.jpoTab){state.tab=button.dataset.jpoTab;state.page=1;state.selected.clear();render();}
    if(button.dataset.jpoPage){state.page=Number(button.dataset.jpoPage);state.selected.clear();render();$('#jpoStatusTabs').scrollIntoView({block:'start'});}
    if(button.dataset.jpoToggle){const id=button.dataset.jpoToggle;state.expanded.has(id)?state.expanded.delete(id):state.expanded.add(id);render();}
    if(button.dataset.jpoAction)operate(button.dataset.jpoAction,orders.find(o=>o.id===button.dataset.id));
    if(button.hasAttribute('data-jpo-image')){const p=products[Number(button.dataset.jpoImage)];dialog('商品图片',`<img class="jpo-preview-image" src="${p.image}" alt="${esc(p.name)}">`);}
    if(button.dataset.jpoBatch){closeBatch();const action=button.dataset.jpoBatch,selected=orders.filter(o=>state.selected.has(o.id)&&(action==='ready'?o.status==='已接单':o.status!=='已取消'));if(!selected.length){toast(state.selected.size?'所选订单不支持此操作':'请先勾选订单');return;}dialog('批量'+(action==='ready'?'备货完成':'取消订单'),`<p>确认操作 ${selected.length} 笔符合条件的订单？</p>`,()=>{selected.forEach(o=>changeStatus(o,action==='ready'?'已备货':'已取消'));state.selected.clear();render();toast('批量操作完成（本地演示）');});}
  });
  document.addEventListener('click',event=>{if(!event.target.closest('#jpoBatch,#jpoBatchMenu'))closeBatch();});
  page.addEventListener('keydown',event=>{if(event.key==='Escape')closeBatch();});
  function applyWidths(){page.querySelectorAll('.jpo-table').forEach(t=>{t.style.width=widths.reduce((a,b)=>a+b,0)+'px';t.querySelectorAll('col').forEach((col,i)=>col.style.width=widths[i]+'px');t.querySelectorAll('[data-jpo-resize]').forEach(h=>h.setAttribute('aria-valuenow',widths[Number(h.dataset.jpoResize)]));});}
  page.addEventListener('pointerdown',event=>{const h=event.target.closest('[data-jpo-resize]');if(!h||event.button!==0)return;event.preventDefault();const index=Number(h.dataset.jpoResize);resize={index,x:event.clientX,width:widths[index]};h.setPointerCapture(event.pointerId);});
  page.addEventListener('pointermove',event=>{if(!resize)return;widths[resize.index]=Math.max(minimums[resize.index],Math.round(resize.width+event.clientX-resize.x));applyWidths();});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>page.addEventListener(n,()=>resize=null));
  page.addEventListener('keydown',event=>{const h=event.target.closest('[data-jpo-resize]');if(!h||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const i=Number(h.dataset.jpoResize);widths[i]=Math.max(minimums[i],widths[i]+(event.key==='ArrowRight'?16:-16));applyWidths();});
  $('#jpoStores').innerHTML=[...new Set(jpyOrderSeed.map(o=>o.store))].map(s=>`<option value="${esc(s)}">`).join('');
  render();
})();
