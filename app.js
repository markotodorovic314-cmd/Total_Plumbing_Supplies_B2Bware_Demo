/* B2Bware interactive concept. All transactions stay in this browser. */
(() => {
  'use strict';
  const profiles = window.DEMO_DATA.profiles;
  const profile = profiles[0];
  const products = window.DEMO_DATA.products(profile);
  const assets = (window.ASSET_MANIFEST || {})[profile.id] || {};
  const byId = id => products.find(p => p.id === id);
  const $ = (s, root = document) => root.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => new Intl.NumberFormat('en-GB', {style:'currency', currency:profile.currency}).format(Number(n) || 0);
  const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const day = offset => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
  const dateLabel = s => new Intl.DateTimeFormat('en-GB', {day:'numeric',month:'short',year:'numeric'}).format(new Date(s + 'T12:00:00'));
  const key = 'b2bware-abm-v2:' + profile.id;
  const catalogState = {q:'', category:'All products', sort:'recommended', fav:false, stock:false};
  let orderQuery = '', orderFilter = 'All orders', captureText = '', review = [], reviewed = false;
  let quickRows = Array.from({length:5}, () => ({sku:'',qty:1}));
  let pdfModule;
  const symbols = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
    inbox:'<path d="M4 4h16l2 12v4H2v-4z"/><path d="M2 16h6l2 3h4l2-3h6M8 8h8M8 11h5"/>',
    box:'<path d="m3 7 9-4 9 4v11l-9 4-9-4zM3 7l9 4 9-4M12 11v11M7.5 5l9 4"/>',
    file:'<path d="M14 2H5v20h14V7zM14 2v6h5M8 12h8M8 16h8"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    cart:'<path d="M2 3h3l3 12h11l3-8H6M8 15l-1 3h12"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    check:'<path d="m5 12 4 4L20 5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
    truck:'<path d="M2 5h12v12H2zM14 9h4l4 5v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    repeat:'<path d="m17 2 4 4-4 4M3 10V6h18M7 22l-4-4 4-4M21 14v4H3"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    settings:'<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="3" fill="var(--card)"/><circle cx="16" cy="17" r="3" fill="var(--card)"/>',
    moon:'<path d="M21 13a9 9 0 0 1-10-10A9 9 0 1 0 21 13z"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    shield:'<path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6z"/><path d="m8 12 3 3 5-6"/>',
    credit:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M6 15h4"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 17v4h16v-4"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    plus:'<path d="M12 5v14M5 12h14"/>'
  };
  const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name] || symbols.box}</svg>`;
  const art = p => "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(window.PRODUCT_ART[p.art]);
  const stock = p => Math.max(0, p.stock - (state.reserved[p.id] || 0));
  const tier = (p, qty) => round(p.price * (qty >= 25 ? 0.95 : qty >= 10 ? 0.97 : 1));
  const totals = (lines, shipping = 0) => {
    const subtotal = round(lines.reduce((sum, line) => sum + (line.price ?? tier(byId(line.id), line.qty)) * line.qty, 0));
    const vat = round((subtotal + shipping) * profile.vat);
    return {subtotal, shipping, vat, total:round(subtotal + shipping + vat)};
  };
  function defaults() {
    const seeded = [
      {num:1042, ago:-4, status:'Delivered', source:'Customer portal', qty:[4,8,2]},
      {num:1041, ago:-11, status:'Delivered', source:'Email · reviewed', qty:[6,4,3]},
      {num:1040, ago:-18, status:'ERP handover simulated', source:'Customer portal', qty:[12,5,2]},
      {num:1039, ago:-25, status:'Delivered', source:'Account team', qty:[4,6,8]}
    ].map((s,i) => {
      const lines = s.qty.map((qty,j) => ({id:products[(i + j) % products.length].id, qty, variant:products[(i+j)%products.length].variants[0], price:tier(products[(i+j)%products.length],qty)}));
      return {id:profile.code+'-'+s.num, date:day(s.ago), status:s.status, source:s.source, po:'SITE-'+(1042-i), delivery:'Delivery', address:'12 Example Way, Trade Park', requested:day(s.ago+2), notes:'', lines, ...totals(lines,0), erp:s.status==='ERP handover simulated'?'DEMO-ERP-'+s.num:null};
    });
    return {schema:2, cart:[], favorites:[products[0].id,products[3].id], orders:seeded, next:1043, reserved:{}, aliases:{}, account:{company:profile.customer, name:'Alex Morgan', email:'buyer@example.com', phone:'+00 000 000 000', address:'12 Example Way, Trade Park', reference:'DEMO-'+profile.code+'-1007'}, checkout:{delivery:'Delivery', address:'12 Example Way, Trade Park', date:day(3), po:'', notes:''}, theme:'light'};
  }
  let state;
  try { const saved = JSON.parse(localStorage.getItem(key)); state = saved?.schema === 2 ? saved : defaults(); } catch { state = defaults(); }
  function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch { toast('Browser storage is unavailable. Changes last for this session.',true); } }
  function toast(message, error = false) {
    const node = document.createElement('div'); node.className = 'toast' + (error ? ' error' : '');
    node.innerHTML = icon(error?'info':'check',17) + `<span>${esc(message)}</span>`;
    $('#toasts').append(node); setTimeout(() => node.remove(),4500);
  }
  const routes = [['overview','home','Overview'],['catalog','grid','Product catalogue'],['quick','bolt','Quick order'],['capture','inbox','Email & PDF orders'],['orders','box','My orders'],['invoices','file','Invoices'],['account','user','My account']];
  const route = () => location.hash.slice(1) || 'overview';
  function go(name) { if (route() === name) render(); else location.hash = name; }
  function badge(status) {
    const color = /approval|Ready|review|Pending/.test(status) ? 'amber' : /simulated/.test(status) ? 'blue' : '';
    return `<span class="badge ${color}">${esc(status)}</span>`;
  }
  function shell() {
    document.title = `${profile.name} · Trade portal concept`;
    document.documentElement.style.setProperty('--brand',profile.color);
    document.documentElement.dataset.theme = state.theme;
    const logo = assets.logo?.path || (typeof assets.logo === 'string' ? assets.logo : null);
    $('#app').innerHTML = `<div class="mobile-backdrop" data-action="menu-close"></div>
      <aside class="sidebar"><a class="brand-lockup" href="#overview" aria-label="${esc(profile.name)} overview">${logo ? `<img src="${esc(logo)}" alt="${esc(profile.name)}" ${profile.id==='label'?'style="background:#184638;padding:7px;border-radius:5px"':''}>` : `<span class="brand-name">${esc(profile.name)}</span>`}<span class="brand-sub">${esc(profile.sub)}</span></a>
      <div class="sidebar-label">YOUR TRADE ACCOUNT</div><nav aria-label="Main navigation">${routes.map(([id,ico,label])=>`<a class="nav-link" href="#${id}" data-nav="${id}">${icon(ico)}<span>${label}</span>${id==='orders'?`<span class="nav-count" id="orderCount">${state.orders.length}</span>`:''}</a>`).join('')}</nav>
      <div class="sidebar-label">ACCOUNT TEAM</div><a class="nav-link" href="#desk" data-nav="desk">${icon('settings')}<span>Order desk</span><span class="pill" style="padding:3px 5px;font-size:8px">DEMO</span></a>
      <div class="sidebar-bottom"><div class="b2b-logo"><span class="b2b-symbol">b</span>b2bware</div><p>An independent ordering concept.<br>Sample account · Local demo only.</p><button class="text-link" style="font-size:10px;margin-top:12px" data-action="reset">Reset this demo ${icon('repeat',12)}</button></div></aside>
      <div class="workspace"><div class="demo-banner"><span class="demo-dot"></span>Interactive concept <span>·</span> Illustrative products, prices and stock <span>·</span> No live ERP connection</div>
      <header class="topbar"><button class="icon-btn menu-btn" data-action="menu" aria-label="Open menu">${icon('menu')}</button><span class="topbar-title" id="routeTitle">Overview</span>
      <form class="top-search" id="globalSearch" role="search">${icon('search',16)}<input name="search" aria-label="Search products or SKU" placeholder="Search products or SKU…" autocomplete="off"><button type="submit" aria-label="Search" style="padding:0">${icon('arrow',14)}</button></form>
      <div class="top-actions"><button class="icon-btn" data-action="theme" aria-label="Switch light or dark view" title="Switch light or dark view">${icon('moon',17)}</button><a class="account-chip" href="#account"><span class="avatar">AM</span><span><strong id="customerName">${esc(state.account.company)}</strong><small>Trade account · ${esc(state.account.reference)}</small></span></a><a href="#cart" class="btn cart-btn">${icon('cart',17)}Basket <span class="cart-count" id="cartCount">0</span></a></div></header>
      <main class="page" id="page" tabindex="-1"></main><footer class="portal-footer"><div class="footer-line"><span>Powered by B2Bware · ${esc(profile.name)} ordering concept</span><span>All orders and changes stay in this browser. No payments or messages are sent.</span></div></footer></div>`;
    updateCounters();
  }
  function updateCounters() {
    if ($('#cartCount')) $('#cartCount').textContent = state.cart.reduce((sum,l)=>sum+l.qty,0);
    if ($('#orderCount')) $('#orderCount').textContent = state.orders.length;
    if ($('#customerName')) $('#customerName').textContent = state.account.company;
  }
  function pageIntro(label,title,description,button='') { return `<div class="page-intro"><div><span class="eyebrow">${label}</span><h1>${title}</h1><p>${description}</p></div>${button}</div>`; }
  function qtyInput(value,attrs='',max=9999) { return `<div class="qty"><button type="button" data-action="qty" data-step="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="${max}" step="1" value="${value}" aria-label="Quantity" ${attrs}><button type="button" data-action="qty" data-step="1" aria-label="Increase quantity">+</button></div>`; }
  function cards(list) {
    return list.map(p=>`<article class="product-card" data-product="${p.id}"><div class="product-image"><button style="width:100%;height:100%;display:grid;place-items:center" data-action="product" data-id="${p.id}" aria-label="View ${esc(p.name)}"><img src="${art(p)}" alt="${esc(p.name)} · illustrative product" loading="lazy"></button><button class="fav ${state.favorites.includes(p.id)?'on':''}" data-action="favorite" data-id="${p.id}" aria-label="${state.favorites.includes(p.id)?'Remove from':'Add to'} favourites" aria-pressed="${state.favorites.includes(p.id)}">${icon('heart',13)}</button></div><div class="product-info"><div class="sku">${p.id} · ${esc(p.category)}</div><button class="product-name" data-action="product" data-id="${p.id}">${esc(p.name)}</button><span class="stock ${stock(p)<30?'low':''}">${stock(p)} ${stock(p)===1?'unit':'units'} available</span><div class="product-price">${money(p.price)}<span class="price-unit">per ${esc(p.unit)} · ex. VAT · sample price</span></div><div class="product-bottom">${qtyInput(1,'data-card-qty="'+p.id+'"',stock(p))}<button class="btn primary" data-action="add" data-id="${p.id}">${icon('plus',12)} Add</button></div></div></article>`).join('');
  }
  function overview() {
    const categories = [...new Set(products.map(p=>p.category))];
    const hero = assets.hero || null;
    return `<section class="welcome-hero"><div class="hero-copy"><span class="eyebrow">WELCOME BACK, ${esc(state.account.name.split(' ')[0].toUpperCase())}</span><h1>${esc(profile.headline)}</h1><p>${esc(profile.tagline)}</p><div class="hero-buttons"><a href="#catalog" class="btn primary">Browse your range ${icon('arrow',14)}</a><a href="#quick" class="btn">${icon('bolt',14)} Quick order</a></div></div><div class="hero-visual">${hero?`<img src="${esc(hero)}" alt="${esc(profile.name)} product and business photography">`:`<img src="${art(products[0])}" alt="Illustrative product range" style="object-fit:contain;padding:12px;opacity:.85">`}<div class="hero-stamp">${icon('shield',24)}<span><strong>Your agreed trade account</strong><small>Contract range · Clear order history</small></span></div></div></section>
      <section class="stat-grid" aria-label="Your account at a glance"><div class="card stat"><div><p class="stat-label">Orders in this demo account</p><strong>${state.orders.length}</strong><small>View and repeat previous orders</small></div><span class="stat-icon">${icon('box',21)}</span></div><div class="card stat"><div><p class="stat-label">Agreed product range</p><strong>${products.length} <span style="font-size:13px;font-weight:500">products</span></strong><small>Customer-specific sample pricing</small></div><span class="stat-icon">${icon('grid',21)}</span></div><div class="card stat"><div><p class="stat-label">Available demo credit</p><strong>${money(17500)}</strong><small>30-day sample payment terms</small></div><span class="stat-icon">${icon('credit',21)}</span></div></section>
      <div class="section-head"><h2>Shop by category</h2><a class="text-link" href="#catalog">View catalogue ${icon('arrow',14)}</a></div><div class="category-row">${categories.map(c=>{const p=products.find(x=>x.category===c);return `<button class="category-tile" data-action="category" data-category="${esc(c)}"><img class="category-thumb" src="${art(p)}" alt=""><span><strong>${esc(c)}</strong><small>${products.filter(x=>x.category===c).length} products ${icon('chevron',10)}</small></span></button>`;}).join('')}</div>
      <div class="section-head"><h2>Your regular essentials</h2><button class="text-link" data-action="favorites">Your favourites ${icon('heart',14)}</button></div><div class="product-grid">${cards(products.slice(0,4))}</div>
      <div class="overview-bottom"><section class="card card-pad"><div class="section-head"><h2>Recent orders</h2><a class="text-link" href="#orders">All orders ${icon('arrow',14)}</a></div>${orderTable(state.orders.slice(0,3),true)}</section><section class="card card-pad"><h2>One route into your ERP</h2><p class="small muted">Explore how online orders and emailed lists reach the same review and handover step.</p><div class="activity-list"><div class="activity"><span class="activity-dot">${icon('inbox',13)}</span><div><strong>Start with an emailed order</strong><p>Extract product lines from a sample email or text-based PDF.</p></div></div><div class="activity"><span class="activity-dot">${icon('check',13)}</span><div><strong>Review the exceptions</strong><p>Match unclear lines before approving the order.</p></div></div><div class="activity"><span class="activity-dot">${icon('repeat',13)}</span><div><strong>Prepare the ERP handover</strong><p>See the approved order in the simulated order desk.</p></div></div></div><a class="btn" style="width:100%;margin-top:18px" href="#capture">Try the order flow ${icon('arrow',14)}</a></section></div>`;
  }
  function filteredProducts() {
    const q=catalogState.q.toLowerCase().trim();
    let list=products.filter(p=>(catalogState.category==='All products'||p.category===catalogState.category)&&(!catalogState.fav||state.favorites.includes(p.id))&&(!catalogState.stock||stock(p)>0)&&(!q||[p.id,p.name,p.category,...p.tags].join(' ').toLowerCase().includes(q)));
    if(catalogState.sort==='price-low')list.sort((a,b)=>a.price-b.price);
    if(catalogState.sort==='price-high')list.sort((a,b)=>b.price-a.price);
    if(catalogState.sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
    return list;
  }
  function catalog() {
    const categories=['All products',...new Set(products.map(p=>p.category))];
    return pageIntro('YOUR AGREED RANGE','Product catalogue','Customer-specific sample prices, pack sizes and stock in one clear view.',`<a href="#quick" class="btn">${icon('bolt',15)} Quick order</a>`)+`<div class="catalog-layout"><aside class="card catalog-filters"><h3>Categories</h3><div class="filters-list">${categories.map(c=>`<button class="filter-item ${catalogState.category===c?'active':''}" data-action="category" data-category="${esc(c)}"><span>${esc(c)}</span><span>${c==='All products'?products.length:products.filter(p=>p.category===c).length}</span></button>`).join('')}</div><div class="filter-group"><h3>Refine your range</h3><label class="checkline"><input id="favOnly" type="checkbox" ${catalogState.fav?'checked':''}> My favourites</label><label class="checkline"><input id="stockOnly" type="checkbox" ${catalogState.stock?'checked':''}> In stock</label><button class="text-link" data-action="clear-filters" style="font-size:10px">Clear filters</button></div></aside><section><div class="catalog-toolbar"><p id="catalogCount"></p><div class="flex"><label class="small muted" for="catalogSort">Sort by</label><select id="catalogSort"><option value="recommended">Recommended</option><option value="name">Product name</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div></div><div class="product-grid catalog-grid" id="catalogGrid"></div></section></div>`;
  }
  function updateCatalog() {
    const list=filteredProducts();$('#catalogCount').textContent=`${list.length} products${catalogState.q?' matching “'+catalogState.q+'”':''}`;
    $('#catalogGrid').innerHTML=cards(list)||`<div class="card empty">${icon('search',28)}<h2>No matching products</h2><p>Try a different product name or SKU.</p><button class="btn" data-action="clear-filters">Clear filters</button></div>`;
    $('#catalogSort').value=catalogState.sort;
  }
  function addLines(lines, message=true) {
    const additions=new Map();
    for(const line of lines){const p=byId(line.id);if(!p||!Number.isInteger(line.qty)||line.qty<1||line.qty>9999){toast('Choose a valid product and whole-number quantity.',true);return false;} additions.set(p.id,(additions.get(p.id)||0)+line.qty);}
    for(const [id,qty] of additions){const already=state.cart.filter(l=>l.id===id).reduce((sum,l)=>sum+l.qty,0);if(already+qty>stock(byId(id))){toast(`Only ${stock(byId(id))} units of ${id} are available in this sample.`,true);return false;}}
    lines.forEach(line=>{const p=byId(line.id),variant=line.variant||p.variants[0];const existing=state.cart.find(l=>l.id===line.id&&l.variant===variant);if(existing)existing.qty+=line.qty;else state.cart.push({id:line.id,qty:line.qty,variant});});
    save();updateCounters();if(message)toast(`${lines.length===1?'Product':'Products'} added to your basket.`);return true;
  }
  function productModal(id) {
    const p=byId(id);if(!p)return;
    openModal('Product details',`<div class="product-detail"><div class="detail-photo"><img src="${art(p)}" alt="${esc(p.name)} · illustrative product"></div><div><span class="sku">${p.id} · ${esc(p.category)}</span><h2>${esc(p.name)}</h2><p>${esc(p.description)}</p><span class="stock ${stock(p)<30?'low':''}">${stock(p)} units · ${esc(p.location)}</span><div class="detail-price">${money(p.price)} <small>per ${esc(p.unit)} · ex. VAT</small></div><div class="field"><label for="productVariant">Specification</label><select id="productVariant">${p.variants.map(v=>`<option>${esc(v)}</option>`).join('')}</select></div><div class="tier-table table-wrap"><table><thead><tr><th>Sample quantity tier</th><th>Unit price, ex. VAT</th></tr></thead><tbody>${[[1,'1–9'],[10,'10–24'],[25,'25+']].map(([qty,label])=>`<tr><td>${label}</td><td>${money(tier(p,qty))}</td></tr>`).join('')}</tbody></table></div><div class="flex">${qtyInput(1,'id="detailQty"',stock(p))}<button class="btn primary" data-action="add-detail" data-id="${p.id}">${icon('cart',16)} Add to basket</button></div><p class="field-note">Illustrative product and price. Final specification is agreed with your account team.</p></div></div>`);
  }
  function openModal(title,body,actions='') {
    const modal=$('#modal');if(modal.open)modal.close();modal.innerHTML=`<div class="modal-head"><h2>${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon('close',17)}</button></div><div class="modal-body">${body}</div>${actions?`<div class="modal-actions">${actions}</div>`:''}`;modal.showModal();
  }
  function closeModal(){if($('#modal').open)$('#modal').close();}
  function miniProduct(line) { const p=byId(line.id);return `<div class="mini-product"><img src="${art(p)}" alt=""><div><strong>${esc(p.name)}</strong><p>${p.id} · ${esc(p.unit)}${line.variant?' · '+esc(line.variant):''}</p></div></div>`; }
  function orderTable(list,compact=false) {
    if(!list.length)return `<div class="empty"><h2>No matching orders</h2><p>Adjust your search or place a sample order.</p></div>`;
    return `<div class="table-wrap"><table><thead><tr><th>Order / PO reference</th>${compact?'':'<th>Date</th><th>Source</th>'}<th>Status</th><th>Total</th><th></th></tr></thead><tbody>${list.map(o=>`<tr><td><button class="text-link" data-action="order-detail" data-id="${o.id}">${o.id}</button><p style="margin:4px 0 0" class="small muted">${esc(o.po)}</p></td>${compact?'':`<td class="nowrap">${dateLabel(o.date)}</td><td>${esc(o.source)}</td>`}<td>${badge(o.status)}</td><td class="nowrap">${money(o.total)}</td><td><button class="icon-btn" data-action="repeat" data-id="${o.id}" aria-label="Repeat order ${o.id}" title="Repeat order">${icon('repeat',14)}</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  function cartTotals() {
    const sub=totals(state.cart).subtotal;
    const shipping=state.checkout.delivery==='Collection'||sub>=250?0:12;
    return totals(state.cart,shipping);
  }
  function cart() {
    if(!state.cart.length)return pageIntro('YOUR NEXT ORDER','Your basket','Build a clear order from your agreed range.')+`<div class="card empty">${icon('cart',38)}<h2>Your basket is ready for the next job</h2><p>Add products from the catalogue or enter a list in Quick order.</p><a class="btn primary" href="#catalog">Browse products ${icon('arrow',15)}</a></div>`;
    const t=cartTotals(),credit=t.total>17500;
    return pageIntro('REVIEW & PLACE','Your basket','Check quantities, add a PO reference and choose your delivery preference.',`<a href="#catalog" class="btn">Continue shopping</a>`)+`<form id="checkoutForm"><div class="cart-layout"><div><section class="card"><div class="table-wrap"><table><thead><tr><th>Product</th><th>Unit price</th><th>Quantity</th><th>Line total</th><th></th></tr></thead><tbody>${state.cart.map((l,i)=>{const p=byId(l.id);return `<tr><td>${miniProduct(l)}</td><td class="nowrap">${money(tier(p,l.qty))}<p class="field-note">per ${esc(p.unit)}</p></td><td>${qtyInput(l.qty,'data-cart-line="'+i+'"',stock(p))}</td><td class="nowrap"><strong>${money(round(tier(p,l.qty)*l.qty))}</strong></td><td><button type="button" class="line-remove" data-action="remove" data-index="${i}" aria-label="Remove ${esc(p.name)}">${icon('trash',16)}</button></td></tr>`;}).join('')}</tbody></table></div></section>
      <section class="card cart-delivery"><h2>Order details</h2><p class="small muted">Sample fulfilment preferences · No delivery is booked.</p><div class="form-grid"><div class="field"><label for="deliveryMethod">Fulfilment</label><select id="deliveryMethod" name="delivery"><option ${state.checkout.delivery==='Delivery'?'selected':''}>Delivery</option><option ${state.checkout.delivery==='Collection'?'selected':''}>Collection</option></select></div><div class="field"><label for="requestedDate">Requested ${state.checkout.delivery==='Collection'?'collection':'delivery'} date</label><input id="requestedDate" type="date" name="date" min="${day(1)}" value="${state.checkout.date}" required></div><div class="field full"><label for="deliveryAddress">${state.checkout.delivery==='Collection'?'Collection location':'Site / delivery address'}</label><input id="deliveryAddress" name="address" value="${esc(state.checkout.address)}" maxlength="240" required></div><div class="field full"><label for="poReference">Your purchase order reference <span class="muted">(required)</span></label><input id="poReference" name="po" value="${esc(state.checkout.po)}" placeholder="e.g. SITE-2048" maxlength="80" required></div><div class="field full"><label for="orderNotes">Order notes</label><textarea id="orderNotes" name="notes" placeholder="Site access or delivery instructions…" maxlength="1000">${esc(state.checkout.notes)}</textarea></div></div></section></div>
      <aside class="card summary"><h2>Order summary</h2><div class="summary-line"><span>Products, ex. VAT</span><strong>${money(t.subtotal)}</strong></div><div class="summary-line"><span>${state.checkout.delivery}</span><strong>${t.shipping?money(t.shipping):'Included'}</strong></div><div class="summary-line"><span>Sample VAT (${Math.round(profile.vat*100)}%)</span><strong>${money(t.vat)}</strong></div><div class="summary-line total"><span>Order total</span><span>${money(t.total)}</span></div><div class="notice ${credit?'amber':''}">${credit?'This sample order exceeds the available credit. It will be held for account-team approval.':'On account · 30-day sample terms'}<br>Available demo credit: ${money(17500)}</div><button class="btn primary" type="submit">Place sample order ${icon('arrow',16)}</button><p class="small">Illustrative prices and tax. This creates a local demo order; no payment, delivery or ERP entry is made.</p></aside></div></form>`;
  }
  function placeOrder(form) {
    const data=new FormData(form);
    state.checkout={delivery:String(data.get('delivery')),date:String(data.get('date')),address:String(data.get('address')).trim(),po:String(data.get('po')).trim(),notes:String(data.get('notes')).trim()};
    if(!state.checkout.po||!state.checkout.address||state.checkout.date<day(1)){toast('Add a PO reference, address and a future requested date.',true);return;}
    for(const p of products){const qty=state.cart.filter(l=>l.id===p.id).reduce((s,l)=>s+l.qty,0);if(qty>stock(p)){toast(`Check the available stock for ${p.id}.`,true);return;}}
    const lines=state.cart.map(l=>({...l,price:tier(byId(l.id),l.qty)})),t=cartTotals(),credit=t.total>17500;
    const o={id:profile.code+'-'+state.next++,date:day(0),status:credit?'Awaiting credit approval':'Ready for ERP handover',source:'Customer portal',po:state.checkout.po,delivery:state.checkout.delivery,address:state.checkout.address,requested:state.checkout.date,notes:state.checkout.notes,lines,...t};
    state.orders.unshift(o);if(!credit)lines.forEach(l=>state.reserved[l.id]=(state.reserved[l.id]||0)+l.qty);
    state.cart=[];state.checkout.po='';state.checkout.notes='';save();go('orders');updateCounters();
    openModal('Sample order created',`<div class="success-body"><div class="success-icon">${icon('check',29)}</div><span class="eyebrow">${o.id}</span><h2 style="font-size:27px;margin-top:12px">Your order is ready for the next step.</h2><p>PO ${esc(o.po)} · ${money(o.total)}<br>${credit?'The demo account team must approve the credit limit.':'The order is in the simulated ERP handover queue.'}</p>${badge(o.status)}<p class="field-note">Local demonstration only. No order has been sent to ${esc(profile.name)}.</p><button class="btn primary" data-action="close-modal">View my orders ${icon('arrow',15)}</button></div>`);
  }
  function quickOrder() {
    return pageIntro('SKU & QUANTITY','Quick order','Already know your product references? Enter a list or import a CSV.')+`<div class="quick-grid"><section class="card card-pad"><div class="table-wrap"><table><thead><tr><th>Product / SKU</th><th>Quantity</th><th>Matched product</th><th></th></tr></thead><tbody id="quickBody">${quickTable()}</tbody></table></div><div class="quick-actions"><button class="text-link" data-action="quick-row">${icon('plus',14)} Add a row</button><button class="btn primary" data-action="quick-add">Add valid list to basket ${icon('cart',15)}</button></div><div id="quickError" class="error-text" role="status" style="margin-top:12px"></div></section><aside class="card quick-help"><h2>Bring your product list</h2><p>Use one SKU and a whole-number quantity per line. Pack quantities follow the catalogue unit.</p><button class="btn sm" data-action="quick-example">Use an example list</button><div class="file-zone">${icon('upload',22)}<p style="margin:10px 0">Import a CSV file</p><input id="quickFile" type="file" accept=".csv,text/csv" aria-label="Upload quick order CSV"></div><button class="text-link" data-action="download-csv">${icon('download',15)} Download sample CSV</button><p class="field-note">Columns: <code>sku,quantity</code><br>Unknown SKUs are flagged. Nothing is added until the entire list is valid.</p></aside></div>`;
  }
  function quickTable() {
    return quickRows.map((r,i)=>{const p=byId(r.sku.trim().toUpperCase());return `<tr><td><input class="input" style="min-width:100px;font-size:11px;padding:9px" aria-label="SKU row ${i+1}" data-quick-sku="${i}" value="${esc(r.sku)}" placeholder="${products[0].id}"></td><td><input class="input" style="width:70px;font-size:11px;padding:9px" type="number" min="1" max="9999" step="1" aria-label="Quantity row ${i+1}" data-quick-qty="${i}" value="${r.qty}"></td><td class="quick-match" data-match="${i}">${r.sku.trim()?(p?`<span class="small">${esc(p.name)}</span>`:'<span class="error-text">SKU not recognised</span>'):'<span class="muted">—</span>'}</td><td><button class="line-remove" data-action="quick-remove" data-index="${i}" aria-label="Remove row ${i+1}">${icon('close',13)}</button></td></tr>`;}).join('');
  }
  function csvRows(text) {
    const rows=[];let row=[],cell='',quoted=false;
    text=String(text).replace(/^\uFEFF/,'');
    for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if((c===','||c===';')&&!quoted){row.push(cell.trim());cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}
    if(quoted)throw new Error('CSV contains an unfinished quoted field.');row.push(cell.trim());if(row.some(Boolean))rows.push(row);return rows;
  }
  function download(name,content,type='text/plain;charset=utf-8') {
    const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function orders() {
    return pageIntro('YOUR ORDER HISTORY','My orders','Review a previous order, check its handover status or repeat the same products.',`<a class="btn primary" href="#catalog">New order ${icon('plus',14)}</a>`)+`<section class="card card-pad"><div class="order-filters"><div class="top-search" style="margin:0;max-width:340px">${icon('search',15)}<input id="orderSearch" aria-label="Search orders" value="${esc(orderQuery)}" placeholder="Search order or PO reference…"></div><select id="orderFilter" class="inline-select" aria-label="Filter order status">${['All orders','Delivered','Ready for ERP handover','ERP handover simulated','Awaiting credit approval'].map(s=>`<option ${orderFilter===s?'selected':''}>${s}</option>`).join('')}</select></div><div id="ordersTable"></div></section><p class="status-note">Order records are illustrative. “ERP handover simulated” describes the demo workflow and does not confirm an entry in a real ERP.</p>`;
  }
  function updateOrders(){const q=orderQuery.toLowerCase();$('#ordersTable').innerHTML=orderTable(state.orders.filter(o=>(orderFilter==='All orders'||o.status===orderFilter)&&(!q||[o.id,o.po,o.source].join(' ').toLowerCase().includes(q))));}
  function orderDetail(id) {
    const o=state.orders.find(x=>x.id===id);if(!o)return;
    openModal(`Order ${o.id}`,`<div class="order-detail-meta"><div><small>PO reference</small><strong>${esc(o.po)}</strong></div><div><small>Created</small><strong>${dateLabel(o.date)}</strong></div><div><small>Status</small>${badge(o.status)}</div><div><small>Requested fulfilment</small><strong>${o.delivery} · ${dateLabel(o.requested)}</strong></div><div><small>Source</small><strong>${esc(o.source)}</strong></div><div><small>Sample ERP reference</small><strong>${esc(o.erp||'Awaiting simulated handover')}</strong></div></div><div class="table-wrap"><table><thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Line total</th></tr></thead><tbody>${o.lines.map(l=>`<tr><td>${miniProduct(l)}</td><td>${l.qty}</td><td class="nowrap">${money(l.price)}</td><td class="nowrap">${money(round(l.qty*l.price))}</td></tr>`).join('')}</tbody></table></div><div style="margin:20px 0 0;display:flex;justify-content:space-between;gap:25px;flex-wrap:wrap"><p class="small muted">${esc(o.address)}${o.notes?'<br>'+esc(o.notes):''}<br>Sample transaction · No live ERP connection</p><div style="min-width:200px"><div class="summary-line"><span>Subtotal</span><span>${money(o.subtotal)}</span></div><div class="summary-line"><span>Delivery</span><span>${money(o.shipping)}</span></div><div class="summary-line"><span>Sample VAT</span><span>${money(o.vat)}</span></div><div class="summary-line total"><span>Total</span><span>${money(o.total)}</span></div></div></div>`,`<button class="btn" data-action="print">Print order</button><button class="btn primary" data-action="repeat" data-id="${o.id}">${icon('repeat',15)} Repeat order</button>`);
  }
  function invoices() {
    const list=state.orders.slice(-4);
    return pageIntro('ACCOUNT DOCUMENTS','Invoices','View illustrative account documents and payment status.')+`<section class="card"><div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Order</th><th>Issued</th><th>Status</th><th>Amount</th><th></th></tr></thead><tbody>${list.map((o,i)=>`<tr><td><strong>DEMO-INV-${1042-i}</strong></td><td>${o.id}</td><td class="nowrap">${dateLabel(o.date)}</td><td>${badge(i===0?'Awaiting payment':'Paid')}</td><td class="nowrap">${money(o.total)}</td><td><button class="btn sm" data-action="invoice" data-id="${o.id}">${icon('file',13)} View</button></td></tr>`).join('')}</tbody></table></div></section><p class="status-note">Illustrative account documents only. Not tax invoices or a payment service.</p>`;
  }
  function invoiceDetail(id) {
    const o=state.orders.find(x=>x.id===id);if(!o)return;
    openModal('Sample invoice',`<div class="notice amber">SAMPLE DOCUMENT · Not a tax invoice. No payment is due.</div><div style="margin:24px 0" class="row-between"><div><h2>${esc(profile.name)}</h2><p class="small muted">Independent ordering concept</p></div><div style="text-align:right"><span class="eyebrow">SAMPLE INVOICE</span><h2 style="margin-top:9px">${o.id.replace(profile.code,'DEMO-INV')}</h2></div></div><div class="order-detail-meta"><div><small>Sample customer</small><strong>${esc(state.account.company)}</strong><p class="small muted">${esc(state.account.address)}</p></div><div><small>Related order</small><strong>${o.id}</strong><p class="small muted">PO ${esc(o.po)}</p></div><div><small>Issued</small><strong>${dateLabel(o.date)}</strong><p class="small muted">30-day sample terms</p></div></div><div class="table-wrap"><table><thead><tr><th>Description</th><th>Qty</th><th>Net</th></tr></thead><tbody>${o.lines.map(l=>`<tr><td>${esc(byId(l.id).name)}</td><td>${l.qty}</td><td>${money(round(l.qty*l.price))}</td></tr>`).join('')}</tbody></table></div><div style="max-width:270px;margin:20px 0 0 auto"><div class="summary-line"><span>Subtotal</span><span>${money(o.subtotal)}</span></div><div class="summary-line"><span>Delivery</span><span>${money(o.shipping)}</span></div><div class="summary-line"><span>Sample VAT</span><span>${money(o.vat)}</span></div><div class="summary-line total"><span>Total</span><span>${money(o.total)}</span></div></div>`,`<button class="btn primary" data-action="print">${icon('download',15)} Print / save as PDF</button>`);
  }
  function account() {
    const a=state.account;
    return pageIntro('YOUR TRADE ACCOUNT','My account','Customer details, sample payment terms and your agreed product range.')+`<div class="account-layout"><section class="card card-pad"><h2>Account details</h2><p class="small muted">Fictional buyer account · Changes are saved in this browser only.</p><form id="accountForm"><div class="form-grid"><div class="field full"><label for="accountCompany">Company name</label><input id="accountCompany" name="company" value="${esc(a.company)}" maxlength="100" required></div><div class="field"><label for="accountName">Contact name</label><input id="accountName" name="name" value="${esc(a.name)}" maxlength="80" required></div><div class="field"><label for="accountEmail">Account email</label><input id="accountEmail" name="email" type="email" value="${esc(a.email)}" maxlength="120" required></div><div class="field"><label for="accountPhone">Telephone</label><input id="accountPhone" name="phone" value="${esc(a.phone)}" maxlength="40"></div><div class="field"><label>Account reference</label><input value="${esc(a.reference)}" readonly aria-label="Account reference"></div><div class="field full"><label for="accountAddress">Default delivery address</label><input id="accountAddress" name="address" value="${esc(a.address)}" maxlength="240" required></div></div><button class="btn primary" style="margin-top:20px" type="submit">Save account details ${icon('check',15)}</button></form></section><aside class="stack"><section class="card card-pad"><span class="eyebrow muted">DEMO CREDIT ACCOUNT</span><h2 style="font-size:28px;margin:15px 0 5px">${money(17500)}</h2><p class="small muted">Sample available credit of ${money(25000)}</p><div class="credit-track"><span style="width:30%"></span></div><div class="summary-line"><span>Illustrative balance</span><strong>${money(7500)}</strong></div><div class="summary-line"><span>Sample terms</span><strong>30 days</strong></div><p class="field-note">Illustrative account values. Credit decisions remain with your account team.</p></section><section class="card card-pad"><h3>Delivery address</h3><div class="address-card"><strong>${esc(a.company)}</strong><br>${esc(a.address)}<br><span class="muted">Fictional demo address</span></div></section></aside></div><section class="card card-pad account-table"><div class="section-head"><h2>Sample customer price agreement</h2><span class="pill">Ex. VAT · Illustrative</span></div><div class="table-wrap"><table><thead><tr><th>SKU</th><th>Product</th><th>Unit</th><th>1–9</th><th>10–24</th><th>25+</th></tr></thead><tbody>${products.map(p=>`<tr><td>${p.id}</td><td>${esc(p.name)}</td><td>${esc(p.unit)}</td><td>${money(tier(p,1))}</td><td>${money(tier(p,10))}</td><td>${money(tier(p,25))}</td></tr>`).join('')}</tbody></table></div></section>`;
  }
  let capturePO='DEMO-PO-2048', captureFileName='', captureBusy=false;
  function exampleEmail() {
    return `From: buyer@example.com\nSubject: Purchase order DEMO-PO-2048\n\nHello,\nPlease arrange the following order:\n\n${products[0].id} | ${products[0].name} | 12\n${products[2].id} | ${products[2].name} | 8\nWORKSHOP-EXTRA | Special item described by the customer | 3\n\nRequested delivery: ${day(3)}\nPlease use PO reference DEMO-PO-2048.\n\nThank you,\nAlex\nFictional sample email — no message is sent.`;
  }
  function capture() {
    if(!captureText)captureText=exampleEmail();
    return pageIntro('FROM INBOX TO ORDER','Email & PDF orders','Bring an order list into a review step before preparing the ERP handover.')+`<div class="capture-intro"><section class="card capture-source"><div class="section-head"><h2>1. Start with the order</h2><button class="text-link" data-action="capture-example">Load sample email</button></div><div class="field"><label for="captureText">Customer email or extracted order text</label><textarea id="captureText" spellcheck="false">${esc(captureText)}</textarea></div><div class="file-zone" style="margin:17px 0"><div class="row-between" style="flex-wrap:wrap"><div class="small" style="text-align:left"><strong>${icon('upload',16)} Open a local document</strong><p class="field-note" style="margin-bottom:0">Text-based PDF, CSV, TXT or EML · Maximum 10 MB</p></div><input id="captureFile" type="file" accept=".pdf,.csv,.txt,.eml,application/pdf,text/plain,text/csv" aria-label="Upload order PDF or text file" style="max-width:210px"></div><p class="field-note" id="captureFileStatus" role="status" style="text-align:left">${esc(captureFileName)}</p></div><div class="row-between" style="flex-wrap:wrap"><a class="text-link" href="assets/docs/${profile.id}-order.pdf" download="${profile.id}-sample-order.pdf">${icon('download',15)} Sample purchase order PDF</a><button class="btn primary" id="extractButton" data-action="extract">Prepare order lines ${icon('arrow',15)}</button></div></section>
      <aside class="card capture-panel"><span class="eyebrow muted">ONE CLEAR REVIEW STEP</span><h2 style="margin-top:11px">Keep control of every order.</h2><p class="small muted">The customer keeps their ordering method. Your team checks the important details before handover.</p><div class="workflow-steps"><div class="workflow-step done"><span class="step-number">1</span><div><strong>Read the order</strong><p>Text extraction runs in this browser. No document leaves this demo.</p></div></div><div class="workflow-step"><span class="step-number">2</span><div><strong>Match and check the lines</strong><p>Known SKUs match automatically. Your team resolves unknown references.</p></div></div><div class="workflow-step"><span class="step-number">3</span><div><strong>Approve the order</strong><p>Nothing enters the handover queue without your confirmation.</p></div></div><div class="workflow-step"><span class="step-number">4</span><div><strong>Prepare ERP handover</strong><p>The approved order appears in a simulated account-team queue.</p></div></div></div><div class="notice">This concept uses SKU matching and locally saved corrections. Production AI matching and ERP integration are scoped separately. Scanned PDFs need OCR and are not supported here.</div></aside></div><div id="captureReview" style="margin-top:22px"></div>`;
  }
  const aliasKey = s => s.toLowerCase().replace(/\s+/g,' ').trim();
  function lineFrom(source,sku,qty) {
    let p=byId(String(sku).toUpperCase());
    if(!p){const remembered=state.aliases[aliasKey(source)]||state.aliases[aliasKey(sku)];p=byId(remembered);}
    return {source:source.trim(),reference:String(sku).trim(),id:p?.id||'',qty:Number(qty),remembered:!!p&&p.id!==String(sku).toUpperCase()};
  }
  function extractLines(text) {
    const clean=String(text).replace(/\r/g,'').trim(),found=[];
    const rows=/^(sku|product.?code|item.?code)\s*[,;]/i.test(clean)?csvRows(clean):[];
    if(rows.length&&rows[0].length>=2&&/sku|product.?code|item.?code/i.test(rows[0][0])&&/qty|quantity/i.test(rows[0].join(' '))){
      const header=rows.shift(),quantityIndex=header.findIndex(x=>/qty|quantity/i.test(x));
      for(const row of rows.slice(0,100)){if(row[0])found.push(lineFrom(row[0],row[0],row[quantityIndex]));}
    }else{
      const knownIds=products.map(p=>p.id);
      for(const line of clean.split('\n').slice(0,500)){
        const source=line.trim();if(!source||/^(from:|to:|subject:|date:|requested|please use|po reference|purchase order|sku\b|product\b|quantity\b)/i.test(source))continue;
        let match=source.match(/^([A-Z0-9][A-Z0-9_.-]{2,})\s*[|,;\t]\s*(?:.*[|,;\t]\s*)?(\d+(?:\.\d+)?)\s*$/i);
        if(match){found.push(lineFrom(source,match[1],match[2]));continue;}
        match=source.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*([A-Z0-9][A-Z0-9_.-]{2,})(?:\s|$)/i);
        if(match){found.push(lineFrom(source,match[2],match[1]));continue;}
        const code=knownIds.find(id=>new RegExp('(?:^|\\s)'+id+'(?:\\s|$)','i').test(source));
        if(code){const rest=source.replace(new RegExp(code,'i'),'').trim();const last=rest.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*$/);if(last){found.push(lineFrom(source,code,last[1]));continue;}}
        const remembered=state.aliases[aliasKey(source)];
        if(remembered){const last=source.match(/(\d+(?:\.\d+)?)\s*$/);if(last)found.push(lineFrom(source,remembered,last[1]));}
      }
    }
    return found;
  }
  function reviewIssue(line) {
    if(!byId(line.id))return 'Needs product match';
    if(!Number.isInteger(line.qty)||line.qty<1||line.qty>9999)return 'Check quantity';
    const combined=review.filter(x=>x.id===line.id).reduce((n,x)=>n+x.qty,0);
    if(combined>stock(byId(line.id)))return 'Check sample stock';
    return '';
  }
  function renderReview() {
    const target=$('#captureReview');if(!target)return;
    if(!review.length){target.innerHTML='';return;}
    const flagged=review.filter(r=>reviewIssue(r)).length;
    target.innerHTML=`<section class="card"><div class="review-header"><div><h2 style="font-size:18px;margin-bottom:5px">2. Review the extracted lines</h2><p class="small muted" style="margin:0">${review.length} lines · ${flagged?'Resolve every flagged line before approval.':'Every line has a product match and valid quantity.'}</p></div><span class="badge ${flagged?'amber':''}">${flagged?flagged+' to review':'Ready for review'}</span></div><div class="table-wrap"><table><thead><tr><th>Customer's original line</th><th>Matched product</th><th>Quantity</th><th>Review status</th><th></th></tr></thead><tbody>${review.map((r,i)=>{const issue=reviewIssue(r);return `<tr class="review-row ${issue?'flagged':''}"><td style="min-width:200px;max-width:310px"><span class="small">${esc(r.source)}</span></td><td><select data-review-match="${i}" aria-label="Product match line ${i+1}"><option value="">Choose a product…</option>${products.map(p=>`<option value="${p.id}" ${r.id===p.id?'selected':''}>${p.id} · ${esc(p.name)}</option>`).join('')}</select></td><td><input type="number" min="1" max="9999" step="1" value="${Number.isFinite(r.qty)?r.qty:0}" data-review-qty="${i}" aria-label="Review quantity line ${i+1}"></td><td>${issue?`<span class="badge amber">${issue}</span>`:`<span class="badge">${r.remembered?'Saved match':'Matched'}</span>`}</td><td><button class="line-remove" data-action="review-remove" data-index="${i}" aria-label="Remove captured line ${i+1}">${icon('close',14)}</button></td></tr>`;}).join('')}</tbody></table></div><div class="review-actions"><div style="flex:1;min-width:230px"><div class="field" style="max-width:280px;margin-bottom:14px"><label for="capturePO">Purchase order reference</label><input id="capturePO" value="${esc(capturePO)}" maxlength="80" placeholder="Customer PO reference"></div><label class="checkline"><input id="confirmReview" type="checkbox" ${reviewed?'checked':''} ${flagged?'disabled':''}> I have checked the products, quantities and PO reference.</label><p class="field-note">Corrections are remembered in this browser for this company only.</p></div><button class="btn primary" id="approveCapture" data-action="approve-capture" ${flagged||!reviewed||!capturePO.trim()?'disabled':''}>Approve & prepare ERP order ${icon('arrow',15)}</button></div></section>`;
  }
  async function readOrderFile(file) {
    if(!file)return;if(file.size>10*1024*1024){toast('Choose a file smaller than 10 MB.',true);return;}
    captureBusy=true;const status=$('#captureFileStatus');if(status)status.textContent='Reading '+file.name+'…';const button=$('#extractButton');if(button)button.disabled=true;
    try{
      let text='';
      if(/\.pdf$/i.test(file.name)){
        pdfModule ||= await import('./assets/vendor/pdf.mjs');
        pdfModule.GlobalWorkerOptions.workerSrc=new URL('assets/vendor/pdf.worker.mjs',location.href).href;
        const pdf=await pdfModule.getDocument({data:new Uint8Array(await file.arrayBuffer()),standardFontDataUrl:new URL('assets/vendor/standard_fonts/',location.href).href,isEvalSupported:false}).promise;
        if(pdf.numPages>15){await pdf.destroy();throw new Error('Use a sample PDF with 15 pages or fewer.');}
        const lines=[];
        for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),content=await page.getTextContent();let row='',y=null;for(const item of content.items){if(!('str'in item))continue;const nextY=Math.round(item.transform[5]);if(y!==null&&Math.abs(nextY-y)>3){if(row.trim())lines.push(row.trim());row='';}row+=(row?' ':'')+item.str;y=nextY;if(item.hasEOL){if(row.trim())lines.push(row.trim());row='';y=null;}}if(row.trim())lines.push(row.trim());}
        await pdf.destroy();text=lines.join('\n');if(text.trim().length<20)throw new Error('No readable text was found. Scanned PDFs need OCR; try the included text-based sample.');
      }else if(/\.(csv|txt|eml)$/i.test(file.name)){text=await file.text();}
      else throw new Error('Choose a PDF, CSV, TXT or EML document.');
      if(text.length>150000)throw new Error('This document is too large for the sample workflow.');
      captureText=text;captureFileName=file.name+' · Read locally';review=[];reviewed=false;if($('#captureText'))$('#captureText').value=text;if(status)status.textContent=captureFileName;renderReview();toast('Document read. Prepare the lines to start your review.');
    }catch(e){if(status)status.textContent='Could not read this document.';toast(e.message||'The document could not be read.',true);}
    finally{captureBusy=false;if(button?.isConnected)button.disabled=false;}
  }
  function approveCapture() {
    if(!review.length||!reviewed||!capturePO.trim()||review.some(reviewIssue)){toast('Resolve the flagged lines and confirm your review first.',true);return;}
    const lines=review.map(r=>({id:r.id,qty:r.qty,variant:byId(r.id).variants[0],price:tier(byId(r.id),r.qty)}));
    const t=totals(lines),credit=t.total>17500;
    const o={id:profile.code+'-'+state.next++,date:day(0),status:credit?'Awaiting credit approval':'Ready for ERP handover',source:captureFileName?'Document · reviewed':'Email · reviewed',po:capturePO.trim(),delivery:'Delivery',address:state.account.address,requested:day(3),notes:'Reviewed order capture. ERP integration is simulated.',lines,...t};
    review.forEach(r=>{state.aliases[aliasKey(r.source)]=r.id;state.aliases[aliasKey(r.reference)]=r.id;});
    if(!credit)lines.forEach(l=>state.reserved[l.id]=(state.reserved[l.id]||0)+l.qty);
    state.orders.unshift(o);review=[];reviewed=false;save();go('desk');updateCounters();toast(credit?'Order held for account-team credit approval.':'Reviewed order added to the simulated ERP handover queue.');
  }
  function desk() {
    const ready=state.orders.filter(o=>o.status==='Ready for ERP handover'),held=state.orders.filter(o=>o.status==='Awaiting credit approval'),done=state.orders.filter(o=>o.erp);
    const queue=[...ready,...held];
    return pageIntro('ACCOUNT-TEAM VIEW','Order desk','Review the same order record, regardless of where the customer started.',`<a href="#capture" class="btn">${icon('inbox',15)} Capture an order</a>`)+`<div class="notice" style="margin-bottom:22px">${icon('info',16)} Simulation only — no ERP is connected. A production handover uses the agreed connector, field mapping and approval rules.</div><section class="erp-grid"><div class="card erp-card"><span class="eyebrow">READY FOR HANDOVER</span><h2>${ready.length}</h2><p>Approved order records</p></div><div class="card erp-card"><span class="eyebrow">ACCOUNT REVIEW</span><h2>${held.length}</h2><p>Credit approval needed</p></div><div class="card erp-card"><span class="eyebrow">SIMULATED HANDOVERS</span><h2>${done.length}</h2><p>Local demo references</p></div></section><section class="card card-pad"><div class="section-head"><h2>ERP handover queue</h2><span class="pill">Human approval required</span></div>${queue.length?`<div class="table-wrap"><table><thead><tr><th>Order / PO</th><th>Source</th><th>Status</th><th>Total</th><th>Next step</th></tr></thead><tbody>${queue.map(o=>`<tr><td><button class="text-link" data-action="order-detail" data-id="${o.id}">${o.id}</button><p class="field-note">${esc(o.po)}</p></td><td>${esc(o.source)}</td><td>${badge(o.status)}</td><td class="nowrap">${money(o.total)}</td><td>${o.status==='Awaiting credit approval'?`<button class="btn sm" data-action="credit-approve" data-id="${o.id}">Approve sample credit</button>`:`<button class="btn primary sm" data-action="erp-sync" data-id="${o.id}">${icon('repeat',13)} Simulate ERP handover</button>`}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${icon('inbox',30)}<h2>The queue is clear.</h2><p>Place a portal order or approve an email/PDF order to see it here.</p><a href="#capture" class="btn">Try order capture ${icon('arrow',14)}</a></div>`}</section><section class="card card-pad" style="margin-top:22px"><h2>Handover trace</h2>${done.length?`<div class="table-wrap"><table><thead><tr><th>Portal order</th><th>Local ERP reference</th><th>Result</th></tr></thead><tbody>${done.map(o=>`<tr><td><button class="text-link" data-action="order-detail" data-id="${o.id}">${o.id}</button></td><td>${esc(o.erp)}</td><td>${badge('ERP handover simulated')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">No handovers have been simulated yet.</p>'}<p class="field-note">A completed simulation changes this local order record only.</p></section>`;
  }
  function render() {
    const r=route();
    const views={overview,catalog,quick:quickOrder,cart,orders,invoices,account,capture,desk};
    const title=r==='cart'?'Your basket':r==='desk'?'Order desk':(routes.find(x=>x[0]===r)?.[2]||'Overview');
    $('#routeTitle').textContent=title;document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===r));
    $('.sidebar').classList.remove('open');$('.mobile-backdrop').classList.remove('open');
    $('#page').innerHTML=(views[r]||overview)();
    if(r==='catalog')updateCatalog();if(r==='orders')updateOrders();if(r==='capture')renderReview();
    $('#globalSearch input').value=catalogState.q;
    updateCounters();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
    e.preventDefault();
    if(action==='menu'||action==='menu-close'){$('.sidebar').classList.toggle('open',action==='menu');$('.mobile-backdrop').classList.toggle('open',action==='menu');}
    else if(action==='theme'){state.theme=state.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=state.theme;save();}
    else if(action==='category'){catalogState.category=b.dataset.category;catalogState.fav=false;go('catalog');}
    else if(action==='favorites'){catalogState.fav=true;catalogState.category='All products';go('catalog');}
    else if(action==='clear-filters'){Object.assign(catalogState,{q:'',category:'All products',fav:false,stock:false});go('catalog');}
    else if(action==='product')productModal(b.dataset.id);
    else if(action==='favorite'){const id=b.dataset.id;state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];save();b.classList.toggle('on',state.favorites.includes(id));b.setAttribute('aria-pressed',state.favorites.includes(id));b.setAttribute('aria-label',state.favorites.includes(id)?'Remove from favourites':'Add to favourites');if(route()==='catalog'&&catalogState.fav)updateCatalog();}
    else if(action==='qty'){const input=$('input',b.parentElement);input.value=Math.max(1,Math.min(Number(input.max)||9999,(Number(input.value)||1)+Number(b.dataset.step)));input.dispatchEvent(new Event('change',{bubbles:true}));}
    else if(action==='add'){const id=b.dataset.id;addLines([{id,qty:Number($(`[data-card-qty="${id}"]`).value)}]);}
    else if(action==='add-detail'){if(addLines([{id:b.dataset.id,qty:Number($('#detailQty').value),variant:$('#productVariant').value}]))closeModal();}
    else if(action==='close-modal')closeModal();
    else if(action==='remove'){state.cart.splice(Number(b.dataset.index),1);save();render();}
    else if(action==='order-detail')orderDetail(b.dataset.id);
    else if(action==='repeat'){const o=state.orders.find(x=>x.id===b.dataset.id);if(o&&addLines(o.lines.map(l=>({id:l.id,qty:l.qty,variant:l.variant})))){closeModal();toast('Previous products added. Review your basket before placing a new order.');}}
    else if(action==='print')window.print();
    else if(action==='invoice')invoiceDetail(b.dataset.id);
    else if(action==='quick-row'){quickRows.push({sku:'',qty:1});$('#quickBody').innerHTML=quickTable();}
    else if(action==='quick-remove'){quickRows.splice(Number(b.dataset.index),1);if(!quickRows.length)quickRows.push({sku:'',qty:1});$('#quickBody').innerHTML=quickTable();}
    else if(action==='quick-example'){quickRows=products.slice(0,3).map((p,i)=>({sku:p.id,qty:[4,8,2][i]}));$('#quickBody').innerHTML=quickTable();$('#quickError').textContent='';}
    else if(action==='download-csv')download(profile.id+'-sample-order.csv','sku,quantity\n'+products.slice(0,3).map((p,i)=>`${p.id},${[4,8,2][i]}`).join('\n'),'text/csv;charset=utf-8');
    else if(action==='quick-add'){
      const lines=quickRows.filter(r=>r.sku.trim());const invalid=lines.some(r=>!byId(r.sku.trim().toUpperCase())||!Number.isInteger(Number(r.qty))||Number(r.qty)<1);
      if(!lines.length||invalid){$('#quickError').textContent='Enter a recognised SKU and positive whole-number quantity on every used row.';return;}
      if(addLines(lines.map(r=>({id:r.sku.trim().toUpperCase(),qty:Number(r.qty)})))){$('#quickError').textContent='';quickRows=Array.from({length:5},()=>({sku:'',qty:1}));$('#quickBody').innerHTML=quickTable();}
    }
    else if(action==='capture-example'){captureText=exampleEmail();captureFileName='';review=[];reviewed=false;render();}
    else if(action==='extract'){
      if(captureBusy)return;captureText=$('#captureText').value;
      try{review=extractLines(captureText);}catch(error){toast(error.message||'Check the order list format.',true);return;}reviewed=false;
      const po=captureText.match(/(?:PO reference|Purchase order|Subject:\s*Purchase order)\s*[:#]?\s*([A-Z0-9][A-Z0-9_.-]{2,})/i);if(po)capturePO=po[1];
      renderReview();if(!review.length)toast('No order lines found. Use “SKU | description | quantity” or the sample PDF.',true);else{$('#captureReview').scrollIntoView({behavior:'smooth',block:'start'});toast('Order lines prepared. Check the flagged items before approval.');}
    }
    else if(action==='review-remove'){review.splice(Number(b.dataset.index),1);reviewed=false;renderReview();}
    else if(action==='approve-capture')approveCapture();
    else if(action==='erp-sync'){
      const o=state.orders.find(x=>x.id===b.dataset.id);if(!o||o.status!=='Ready for ERP handover')return;
      o.status='ERP handover simulated';o.erp='DEMO-ERP-'+o.id;o.handoverAt=new Date().toISOString();save();render();toast('ERP handover simulated. The local reference is now in the trace.');
    }
    else if(action==='credit-approve'){
      const o=state.orders.find(x=>x.id===b.dataset.id);if(!o)return;
      for(const p of products){const qty=o.lines.filter(l=>l.id===p.id).reduce((s,l)=>s+l.qty,0);if(qty>stock(p)){toast(`Recheck stock for ${p.id} before approving.`,true);return;}}
      o.lines.forEach(l=>state.reserved[l.id]=(state.reserved[l.id]||0)+l.qty);o.status='Ready for ERP handover';save();render();toast('Sample credit approved. Ready for simulated handover.');
    }
    else if(action==='reset')openModal('Reset this demonstration?',`<p class="small muted">This removes this company's local basket, orders, matches and account edits, then restores the fictional sample data.</p>`,`<button class="btn" data-action="close-modal">Keep my demo</button><button class="btn primary" data-action="reset-confirm">Reset sample account</button>`);
    else if(action==='reset-confirm'){state=defaults();save();closeModal();review=[];reviewed=false;captureText='';captureFileName='';shell();go('overview');render();toast('Sample account restored.');}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='globalSearch'){e.preventDefault();catalogState.q=new FormData(e.target).get('search').toString();catalogState.category='All products';go('catalog');}
    else if(e.target.id==='checkoutForm'){e.preventDefault();placeOrder(e.target);}
    else if(e.target.id==='accountForm'){e.preventDefault();const d=new FormData(e.target);for(const k of ['company','name','email','phone','address'])state.account[k]=String(d.get(k)).trim();if(!state.account.company||!state.account.name||!state.account.address){toast('Complete the required account details.',true);return;}state.checkout.address=state.account.address;save();updateCounters();toast('Demo account details saved in this browser.');}
  });
  document.addEventListener('input',e=>{
    const t=e.target;
    if(t.id==='orderSearch'){orderQuery=t.value;updateOrders();}
    else if(t.id==='captureText'){captureText=t.value;if(review.length){review=[];reviewed=false;renderReview();}}
    else if(t.id==='capturePO'){capturePO=t.value;if($('#approveCapture'))$('#approveCapture').disabled=!reviewed||!capturePO.trim()||review.some(reviewIssue);}
    else if(t.dataset.quickSku!==undefined){const i=Number(t.dataset.quickSku);quickRows[i].sku=t.value;const p=byId(t.value.trim().toUpperCase());$(`[data-match="${i}"]`).innerHTML=t.value.trim()?(p?`<span class="small">${esc(p.name)}</span>`:'<span class="error-text">SKU not recognised</span>'):'<span class="muted">—</span>';}
    else if(t.dataset.quickQty!==undefined)quickRows[Number(t.dataset.quickQty)].qty=Number(t.value);
    else if(t.closest('#checkoutForm')&&t.name){state.checkout[t.name]=t.value;save();}
  });
  document.addEventListener('change',async e=>{
    const t=e.target;
    if(t.id==='catalogSort'){catalogState.sort=t.value;updateCatalog();}
    else if(t.id==='favOnly'){catalogState.fav=t.checked;updateCatalog();}
    else if(t.id==='stockOnly'){catalogState.stock=t.checked;updateCatalog();}
    else if(t.dataset.cartLine!==undefined){const i=Number(t.dataset.cartLine),l=state.cart[i],n=Number(t.value),other=state.cart.filter((x,j)=>j!==i&&x.id===l.id).reduce((s,x)=>s+x.qty,0);if(!Number.isInteger(n)||n<1||n+other>stock(byId(l.id))){toast('Choose a whole-number quantity within the available stock.',true);t.value=l.qty;return;}l.qty=n;save();render();}
    else if(t.id==='deliveryMethod'){state.checkout.delivery=t.value;state.checkout.address=t.value==='Collection'?'Trade warehouse · Sample collection point':state.account.address;save();render();}
    else if(t.id==='orderFilter'){orderFilter=t.value;updateOrders();}
    else if(t.id==='quickFile'){
      const f=t.files[0];if(!f)return;if(f.size>1024*1024){toast('Choose a CSV smaller than 1 MB.',true);return;}
      try{const rows=csvRows(await f.text());if(rows.length&&/sku|product/i.test(rows[0][0]))rows.shift();if(rows.length>100)throw new Error('Use a maximum of 100 lines in the demo.');quickRows=rows.filter(r=>r.some(Boolean)).map(r=>({sku:r[0]||'',qty:r[1]===''||r[1]===undefined?0:Number(r[1])}));if(!quickRows.length)throw new Error('This CSV has no order lines.');$('#quickBody').innerHTML=quickTable();toast('CSV loaded. Check the product matches before adding.');}catch(err){toast(err.message,true);}
    }
    else if(t.id==='captureFile')await readOrderFile(t.files[0]);
    else if(t.dataset.reviewMatch!==undefined){const l=review[Number(t.dataset.reviewMatch)];l.id=t.value;l.remembered=false;reviewed=false;renderReview();}
    else if(t.dataset.reviewQty!==undefined){review[Number(t.dataset.reviewQty)].qty=Number(t.value);reviewed=false;renderReview();}
    else if(t.id==='confirmReview'){reviewed=t.checked;$('#approveCapture').disabled=!reviewed||!capturePO.trim()||review.some(reviewIssue);}
  });
  window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0});});
  $('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
  shell();render();save();
})();
