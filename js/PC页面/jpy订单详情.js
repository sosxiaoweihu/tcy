// 独立详情视图：只操作 jpy 页面，上传快照数据仅适用于对应订单。
(() => {
  const page=document.getElementById('jpyOrderPage'),view=document.getElementById('jpoDetailView');
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const referenceId='1745140334313861';
  const subsidyLabels=['商家_门店','商家_总部','渠道','品牌'];
  const subsidies=[
    [[8.02,0,0,0],[2.81,0,7.88,0],[1.17,0,0.39,0],[0,0,0,0]],
    [[0,0,0,0],[1.49,0,0.99,0],[0.63,0,0.21,0],[0,0,0,0]],
    [[0,0,0,0],[2.90,0,1.93,0],[1.20,0,0.40,0],[0,0,0,0]]
  ];
  const activities=[
    ['商品特价','商品名称：思念脆皮烤肠（原味）500g/袋','6000004237486486','8.02','0.00','0.00','0.00'],
    ['平台红包','','13894746750280','7.20','0.00','4.80','0.00'],
    ['商家券','','6000004181273654','0.00','0.00','6.00','0.00']
  ];
  const referenceTrace=[
    ['等待分配骑手','淘宝闪购','2026-11-20 17:17:08'],
    ['鲸品云拣货单创建成功，拣货单号：【子单】【1745140358177541】','system','2026-11-20 17:17:10'],
    ['鲸品云拣货单创建成功，拣货单号：【母单】【1745140354564869】','system','2026-11-20 17:17:10'],
    ['订单创建成功，订单号：【4036470399770120858】','淘宝闪购平台','2026-11-20 17:17:10']
  ];
  const tables={
    products:{names:['商品信息','规格','属性','库位','数量','售价/原价','商品金额','单品补贴','整单补贴','运费补贴','支付补贴'],widths:[300,80,64,64,64,96,100,154,154,154,154],min:[240,64,60,60,60,88,88,144,144,144,144]},
    discounts:{names:['活动信息','商家_门店补贴','商家_总部补贴','渠道补贴','品牌补贴'],widths:[400,150,150,130,130],min:[280,130,130,112,112]}
  };
  let current=null,handlers=null,listScroll=0,resize=null;
  const known=()=>current?.id===referenceId;
  const money=value=>'￥'+Number(value).toFixed(2);
  function dataList(rows){return `<dl class="jpd-data">${rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${esc(value??'--')}</dd></div>`).join('')}</dl>`;}
  function table(type,rows){
    const t=tables[type];
    return `<div class="jpd-table-scroll" tabindex="0" aria-label="${type==='products'?'商品补贴明细':'优惠信息'}，可横向滚动"><table class="jpd-table" data-jpd-table="${type}" style="width:${t.widths.reduce((a,b)=>a+b,0)}px"><colgroup>${t.widths.map(w=>`<col style="width:${w}px">`).join('')}</colgroup><thead><tr>${t.names.map((n,i)=>`<th scope="col">${n}${i<t.names.length-1?`<span class="jpd-resize" tabindex="0" role="separator" aria-orientation="vertical" aria-label="调整详情${n}列宽" aria-valuemin="${t.min[i]}" aria-valuenow="${t.widths[i]}" data-jpd-resize="${i}"></span>`:''}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function productTable(){
    if(!current.products.length)return '<div class="jpd-empty">当前上传文件未提供此订单的商品补贴明细</div>';
    const rows=current.products.map((p,i)=>`<tr><td><div class="jpd-product"><button type="button" class="jpd-image-button" data-jpd-image="${i}" aria-label="预览${esc(p.name)}"><img src="./assets/jpy-order-detail/product-${i+1}.${i===2?'webp':'png'}" alt="${esc(p.name)}"></button><div><strong>${esc(p.name)}</strong><small>SKUID：${p.sku}</small><small>编码：${p.code}</small><small>条码：${p.barcode}</small></div></div></td><td>${p.spec}</td><td>--</td><td></td><td>${p.quantity}</td><td>${p.price}<small><s>${p.original}</s></small></td><td>${p.amount}</td>${(known()?subsidies[i]:Array(4).fill(null)).map(group=>`<td>${group?group.map((v,j)=>`<div class="jpd-subsidy"><span>${subsidyLabels[j]}：</span><b>${Number(v).toFixed(2)}</b></div>`).join(''):'--'}</td>`).join('')}</tr>`).join('');
    return table('products',rows);
  }
  function render(){
    if(!current||view.hidden)return;
    const o=current,isReference=known();
    const finance=[['商品总金额',isReference?'69.76':null],['付款金额',o.paid],['商家应收金额',isReference?'46.08':null],['核销金额',isReference?'55.54':null],['佣金',isReference?'5.13':null],['商家_门店补贴',isReference?'18.22':null],['商家_总部补贴',isReference?'0.00':null],['渠道补贴',isReference?'11.80':null],['品牌总补贴',isReference?'0.00':null],['包装费',isReference?'1.00':null]];
    const trace=isReference?[...referenceTrace,...o.timeline.filter(([s,t])=>t>'2026-11-20 17:17:10').map(([s,t])=>[s,'本地演示',t])]:o.timeline.map(([s,t])=>[s,o.channel,t]);
    view.innerHTML=`<header class="jpd-header"><div><button class="jpo-link" type="button" data-jpd-back>‹ 返回订单列表</button><div class="jpd-heading"><h1 tabindex="-1">订单详情</h1><strong>#${o.seq}</strong><span class="jpo-channel ${o.channel==='美团外卖'?'meituan':''}" aria-label="${o.channel}">${o.channel==='美团外卖'?'美':'淘'}</span><span class="jpd-status">${esc(o.status)}</span><span class="jpo-tag">平台配送</span></div></div><div class="jpd-actions"><button class="jpo-button" type="button" data-jpd-print>打印</button><button class="jpo-button jpo-outline" type="button" data-jpd-action="refund" ${o.status==='已取消'?'disabled':''}>部分退款</button><button class="jpo-button" type="button" data-jpd-action="cancel" ${o.status==='已取消'?'disabled':''}>取消订单</button></div></header>
    <div class="jpd-layout"><div class="jpd-left">
      <section class="jpd-card"><header><h2>商品信息</h2><span class="jpd-muted">${o.products.length?o.products.length+'种/':''}共${o.quantity}件/总重量${o.weight}</span></header>${productTable()}</section>
      <section class="jpd-card"><header><h2>金额信息</h2></header><dl class="jpd-finance">${finance.map(([n,v])=>`<div><dt>${n}</dt><dd>${v===null?'--':money(v)}</dd></div>`).join('')}</dl></section>
      <section class="jpd-card"><header><h2>优惠信息</h2></header>${isReference?table('discounts',activities.map(([name,product,id,...values])=>`<tr><td><strong>${name}</strong>${product?`<small>${product}</small>`:''}<small>渠道活动编码：${id}</small></td>${values.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')):'<div class="jpd-empty">当前上传文件未提供此订单的优惠明细</div>'}</section>
      <section class="jpd-card"><header><h2>配送信息</h2></header>${dataList([['配送方式',o.delivery],['配送状态','--'],['物流单号','--'],['骑手姓名',o.rider||'--'],['配送费',isReference?'￥4.00':'--']])}</section>
    </div><aside class="jpd-right" aria-label="订单和顾客信息">
      <section class="jpd-card"><header><h2>订单信息</h2></header>${dataList([['订单ID',o.id],['渠道订单号',o.channelNo],['订单类型','普通订单'],['门店',o.store],['拣货时长',isReference?'0秒':'--'],['预计送达',isReference?'2026-11-20 17:59:37':o.expected],['下单时间',isReference?'2026-11-20 17:17:07':o.created]])}</section>
      <section class="jpd-card"><header><h2>顾客信息</h2></header>${dataList([['顾客姓名',o.customer],['顾客虚拟号码',o.phone],['下单手机',isReference?'198****9950':o.tail],['收货地址',o.address],['备注',o.note||'--']])}</section>
      <section class="jpd-card"><header><h2>订单轨迹</h2></header><ol class="jpd-timeline">${trace.map(([title,operator,time])=>`<li><strong>${esc(title)}</strong><span>操作人：${esc(operator)}</span><time>${esc(time)}</time></li>`).join('')}</ol></section>
    </aside></div>`;
  }
  function back(){
    view.hidden=true;current=null;handlers.render();
    page.querySelector('#jpoFilters').hidden=false;page.querySelector('.jpo-list-panel').hidden=false;
    window.scrollTo({top:listScroll,behavior:'instant'});
  }
  view.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-jpd-back'))back();
    if(b.hasAttribute('data-jpd-print')){current.prints++;handlers.toast('订单打印已提交（本地演示）');}
    if(b.dataset.jpdAction)handlers.operate(b.dataset.jpdAction,current);
    if(b.hasAttribute('data-jpd-image'))handlers.preview(Number(b.dataset.jpdImage));
  });
  function applyWidths(type){const t=tables[type],el=view.querySelector(`[data-jpd-table="${type}"]`);if(!el)return;el.style.width=t.widths.reduce((a,b)=>a+b,0)+'px';el.querySelectorAll('col').forEach((col,i)=>col.style.width=t.widths[i]+'px');el.querySelectorAll('[data-jpd-resize]').forEach(h=>h.setAttribute('aria-valuenow',t.widths[Number(h.dataset.jpdResize)]));}
  view.addEventListener('pointerdown',event=>{const h=event.target.closest('[data-jpd-resize]');if(!h||event.button!==0)return;event.preventDefault();const type=h.closest('table').dataset.jpdTable,index=Number(h.dataset.jpdResize);resize={type,index,x:event.clientX,width:tables[type].widths[index]};h.setPointerCapture(event.pointerId);});
  view.addEventListener('pointermove',event=>{if(!resize)return;const t=tables[resize.type];t.widths[resize.index]=Math.max(t.min[resize.index],Math.round(resize.width+event.clientX-resize.x));applyWidths(resize.type);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>view.addEventListener(n,()=>resize=null));
  view.addEventListener('keydown',event=>{const h=event.target.closest('[data-jpd-resize]');if(!h||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const type=h.closest('table').dataset.jpdTable,i=Number(h.dataset.jpdResize),t=tables[type];t.widths[i]=Math.max(t.min[i],t.widths[i]+(event.key==='ArrowRight'?16:-16));applyWidths(type);});
  window.jpyOrderDetail={show(order,callbacks){current=order;handlers=callbacks;listScroll=window.scrollY;page.querySelector('#jpoFilters').hidden=true;page.querySelector('.jpo-list-panel').hidden=true;view.hidden=false;render();window.scrollTo({top:0,behavior:'instant'});view.querySelector('h1').focus({preventScroll:true});},refresh:render};
})();
