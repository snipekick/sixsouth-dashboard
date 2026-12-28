/* Six South: the IDX coverage section (#coverage/...).
   South Research's reports on the companies listed in Jakarta: how far the work has come, what the desks think, how
   the calls have done, the inputs behind the models, and every report in a paper and a reading view.
   Feeds: coverage_index, coverage_drivers, coverage_desk_<desk> and coverage_doc_<ticker>, written by
   scripts/cov_publish.py, plus the feeds the shell has already loaded. Every string is escaped before it is drawn. */
"use strict";
(function(){
const PAGE=typeof document==='undefined'?null:document;
const CV={index:null,drivers:null,busy:new Map(),nav:0,at:null,failed:false};
const view=()=>PAGE.getElementById('view-coverage');
const live=my=>my===CV.nav;                      // a slow answer never overwrites the page the reader has moved to
function put(my,html){
  if(!live(my))return false;const v=view();if(!v)return false;v.innerHTML=html;
  const on=v.querySelector('.rnav .on'),bar=on&&on.parentNode;if(bar&&bar.scrollWidth>bar.clientWidth)bar.scrollLeft=Math.max(0,on.offsetLeft-bar.offsetLeft-60);   // on a phone the open tab is in sight
  return true;
}
const inside=q=>{const v=view();return v?v.querySelector(q):null;};      // controls are looked up here, never by a page-wide id
const own=f=>{try{return f();}catch(_e){return null;}};                  // the shell's own feeds, once it has loaded them

/* ------------------------------------------------------------------ feeds: ask once, keep what arrived */
const feed=name=>{
  if(!CV.busy.has(name))CV.busy.set(name,Promise.resolve(api(name)).then(v=>{if(!isRecord(v)){CV.busy.delete(name);return null;}return v;},()=>{CV.busy.delete(name);return null;}));
  return CV.busy.get(name);
};
async function loadIndex(){
  const s=own(()=>CI);if(s&&records(s.rows).length)return CV.index=s;
  const v=await feed('coverage_index');return CV.index=v&&records(v.rows).length?v:null;
}
async function loadDrivers(){return CV.drivers=await feed('coverage_drivers');}
const docKey=t=>'coverage_doc_'+String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
async function loadDoc(t){const k=docKey(t);return /^coverage_doc_[a-z0-9-]{1,120}$/.test(k)?feed(k):null;}
async function loadDesk(d){const k='coverage_desk_'+String(d||'').toLowerCase();return /^coverage_desk_[a-z_]{2,40}$/.test(k)?feed(k):null;}
const rowOf=t=>records(CV.index&&CV.index.rows).find(r=>r.ticker===t)||null;

/* ------------------------------------------------------------------ the frame every page of the section shares */
const TABS=[['','Overview'],['screener','Screener'],['sectors','Sectors'],['drivers','Models and inputs'],['method','How it works']];
const tabs=on=>`<nav class="rnav" aria-label="Coverage pages">${TABS.map(([k,l])=>`<a href="#coverage${k?'/'+k:''}"${k===on?' class="on" aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
// side: what stands to the right of the title (a portrait); crumb: a way back above it. Both are ready-made, escaped html
const frame=(on,title,lead,body,side,crumb)=>`${crumb?`<p class="rcrumb">${crumb}</p>`:''}<div class="pagehead"><div><h1>${esc(title)}</h1><p>${esc(lead)}</p></div>${side||''}</div>${tabs(on)}<div id="cvBody">${body}</div>`;
const wait=t=>`<div class="empty" role="status">${esc(t)}</div>`;
const NOFEED='The coverage records cannot be read right now. This page fills in once they load again, so please try later.';
const query=q=>{const o={};new URLSearchParams(q||'').forEach((v,k)=>{o[k]=v;});return o;};
function address(path,o){                        // filters live in the address, so a filtered list can be shared
  const p=new URLSearchParams();Object.keys(o||{}).forEach(k=>{if(o[k])p.set(k,o[k]);});const s=p.toString(),sub=path+(s?'?'+s:'');
  CV.at=sub;try{history.replaceState(history.state,'','#coverage'+(sub?'/'+sub:''));}catch(_e){}
}

/* A link opens a page at its top. The back button returns to where the reader was: the place in each page is kept. */
const places=new Map();let followed=false;
const jump=y=>{try{window.scrollTo({top:y,left:0,behavior:'instant'});}catch(_e){window.scrollTo(0,y);}};
if(PAGE&&PAGE.addEventListener&&window.addEventListener){
  const keep=()=>{const v=CV.at==null?null:view();if(v&&v.offsetParent)places.set(CV.at,window.scrollY);};
  PAGE.addEventListener('click',e=>{const a=e.target&&e.target.closest?e.target.closest('a[href^="#"]'):null;if(a)keep();followed=!!a&&/^#coverage(\/|$)/.test(a.getAttribute('href'));if(followed)setTimeout(()=>{followed=false;},600);},true);
  window.addEventListener('scroll',keep,{passive:true});
}
async function render(sub){
  if(!PAGE||!view())return;sub=String(sub||'');
  const s=own(()=>CI),fresh=!s||!CV.index||s===CV.index||s.asof===CV.index.asof,busy=view().contains(PAGE.activeElement)&&/^(INPUT|SELECT)$/.test(PAGE.activeElement.tagName);
  if(CV.at===sub&&view().childElementCount&&!CV.failed&&(fresh||busy)){if(CV.named&&CV.named[0]===sub)PAGE.title=CV.named[1];return;}       // the five-minute refresh leaves the reader alone
  CV.failed=false;if(!fresh)CV.busy.clear();                            // newer records: ask for everything again
  const my=++CV.nav,back=followed?0:CV.at===sub?window.scrollY:places.get(sub)||0;CV.at=sub;if(followed)jump(0);followed=false;
  const [path,qs]=sub.split('?'),seg=path.split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x);}catch(_e){return x;}}),q=query(qs),top=seg[0]||'';
  const page={'':()=>pageOverview(my),overview:()=>pageOverview(my),screener:()=>pageScreener(my,q),sectors:()=>pageSectors(my),desk:()=>pageDesk(my,seg[1]||'',q),
    drivers:()=>pageDrivers(my),method:()=>pageMethod(my),report:()=>pageReport(my,seg[1]||'',q)}[top];
  try{
    if(page)await page();else put(my,frame('','IDX coverage','This address does not lead anywhere.','<div class="empty">Nothing is filed under this address. <a href="#coverage/screener">All companies</a></div>'));
    if(live(my)&&back>0)jump(back);
    if(live(my)&&CV.failed)setTimeout(()=>{if(live(my)&&CV.failed&&CV.at===sub&&view()&&view().offsetParent)render(sub);},6e4);   // the records did not load: ask again in a minute
  }catch(e){if(live(my))put(my,frame('','IDX coverage','','<div class="empty">This page could not be drawn. Reload it to try again.</div>'));if(typeof console!=='undefined')console.warn('coverage page',e&&e.message);}
}

/* ------------------------------------------------------------------ overview, screener, sectors, one sector, models and inputs, how it works */
const CSS_PAGES=`
.cv-boss{display:flex;gap:10px;align-items:center}
.cv-one{margin-top:26px}
#cvBody p,#cvBody dd,.cv-mw{text-wrap-style:pretty}.cv-host td.cv-c-status{text-wrap-style:balance}
.cv-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr;gap:0 20px;margin-top:44px}
.cv-pair>section{display:grid;grid-template-rows:subgrid;grid-row:span 2;min-width:0}.cv-pair .shead{align-content:start;align-items:start}.cv-pair .panel{display:flex;flex-direction:column}.cv-pair .pnote{margin-top:auto}
/* one bar for the whole exchange, its three groups explained right under their part of it */
.cv-bar{display:grid;gap:2px;height:38px}
.cv-bar>span{display:flex;gap:2px;min-width:0}
.cv-seg{display:block;min-width:3px;height:100%}
.cv-seg:hover,.cv-rb a:hover{filter:brightness(1.18)}
.cv-s1{background:var(--south-mark)}
.cv-s2{background:repeating-linear-gradient(90deg,var(--south-mark) 0 2px,transparent 2px 4px)}
.cv-s3{background:color-mix(in srgb,var(--south-mark) 52%,var(--bg))}
.cv-s4{background:repeating-linear-gradient(135deg,var(--south-mark) 0 3px,transparent 3px 7px);box-shadow:inset 0 0 0 1px var(--south-mark)}
.cv-s5{box-shadow:inset 0 0 0 1px var(--south-mark)}
.cv-s6{background:color-mix(in srgb,var(--dim) 55%,var(--bg))}
.cv-s8{background:repeating-linear-gradient(90deg,var(--dim) 0 2px,transparent 2px 5px)}
.cv-s7{background:repeating-linear-gradient(135deg,var(--dim) 0 2px,transparent 2px 6px);box-shadow:inset 0 0 0 1px var(--dim)}
.cv-s9{background:repeating-linear-gradient(135deg,var(--south-mark) 0 4px,color-mix(in srgb,var(--south-mark) 52%,var(--bg)) 4px 7px)}
.cv-s10{background:color-mix(in srgb,var(--south-mark) 26%,var(--bg))}
.cv-groups{display:grid;gap:2px}
.cv-groups>div{padding-right:18px;min-width:0}
.cv-brace{display:block;height:7px;margin:4px 0 9px;border:1px solid var(--dim);border-top:0}
.cv-groups>div .cv-brace{margin-right:-18px}
.cv-gt{font-size:15px;font-weight:600;margin-bottom:5px}.cv-gt .num{font-size:23px;line-height:1.2;margin-right:3px}.cv-gt .muted{font-weight:400;font-size:13px}
.cv-k{display:grid;grid-template-columns:16px 34px minmax(0,1fr);gap:0 8px;align-items:baseline;padding:3px 0;color:var(--ink2);text-decoration:none;font-size:13.5px}
.cv-k:hover{color:var(--ink)}.cv-k:hover span{text-decoration:underline}
.cv-k i{width:16px;height:11px;align-self:center}.cv-k .num{text-align:right;color:var(--ink);font-size:14px}
/* ratings */
.cv-rb{height:32px}.cv-rb a{display:block;min-width:3px}
.cv-t td{vertical-align:middle}
/* one endless word in a name is broken, it never pushes the page */
.cv-host td.cv-c-name,.cv-host td.cv-c-desk,#view-coverage .lrow .lt,.cv-who span,.cv-leads span{overflow-wrap:anywhere;min-width:0}
.cv-sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:9px}
.cv-nr{box-shadow:inset 0 0 0 1px var(--dim)}
.cv-rk{margin-top:10px}.cv-sc .sub1{white-space:nowrap}.cv-rk td:first-child{white-space:nowrap}.cv-rk .sub1{white-space:normal}.cv-rk .cv-lim{white-space:nowrap}.cv-rk a,.cv-sc a{color:inherit;text-decoration:none;font-weight:600}.cv-rk a:hover,.cv-sc a:hover{text-decoration:underline}
/* how the calls have done: two thin bars on one axis */
.cv-sc td{border-bottom:0;padding-top:0;padding-bottom:0;height:46px}.cv-sc tbody tr:hover td{background:transparent}
.cv-sc .cv-pl{position:relative;height:46px;min-width:120px;display:block}
.cv-pl u{position:absolute;top:0;bottom:0;width:1px;background:var(--hair2)}.cv-pl u.z{background:var(--dim)}
.cv-pl i{position:absolute;height:9px;min-width:2px}
.cv-a{background:var(--south-mark)}.cv-b{background:repeating-linear-gradient(90deg,var(--south-mark) 0 4px,transparent 4px 6px)}
.cv-pl .cv-a{top:12px}.cv-pl .cv-b{top:26px;height:5px}
.cv-axis{position:relative;height:22px}.cv-axis span{position:absolute;transform:translateX(-50%);font:12px/20px var(--cond);color:var(--muted);white-space:nowrap}
.cv-lg{display:flex;gap:4px 18px;flex-wrap:wrap;font-size:12.5px;color:var(--ink2)}.cv-lg i{display:inline-block;width:18px;height:9px;margin-right:7px}.cv-lg i.cv-b{height:5px;vertical-align:2px}
.cv-say{padding:12px 16px 14px;color:var(--ink2);border-top:1px solid var(--hair2)}
/* the company table */
.cv-sort{background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;cursor:pointer;white-space:nowrap}
.cv-sort:hover{color:var(--ink)}
th[aria-sort] .cv-sort{color:var(--ink);font-weight:600}
th[aria-sort] .cv-sort::after{content:"";display:inline-block;margin-left:5px;vertical-align:2px;border:4px solid transparent;border-top-color:currentColor;border-bottom:0}
th[aria-sort="ascending"] .cv-sort::after{border:4px solid transparent;border-bottom-color:currentColor;border-top:0}
@media (min-width:761px){.cv-host,.cv-host>.scroll{overflow:visible}.cv-host thead th{position:sticky;top:var(--cv-top,0px);z-index:3;background:var(--panel);border-bottom:0;box-shadow:inset 0 -1px 0 var(--hair)}.cv-host thead th:first-child{border-top-left-radius:var(--r)}.cv-host thead th:last-child{border-top-right-radius:var(--r)}}
.cv-due,.cv-due span{white-space:nowrap}.cv-due{color:var(--warn)}
@media (min-width:761px){.cv-host th.num,.cv-host th[data-col=rating]{width:1px}.cv-susp{white-space:nowrap}}
@media (min-width:1001px){.cv-host th[data-col=name]{width:20%}}@media (min-width:1241px){.cv-host th[data-col=name]{width:16.5%}}
.cv-q{height:34px}
.cv-sum{display:flex;gap:8px 20px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin:0 0 12px;color:var(--ink2)}
.cv-sum .cv-act{display:flex;gap:8px;flex-wrap:wrap}
.cv-more{padding:12px 16px;border-top:1px solid var(--hair2);display:flex;gap:14px;align-items:center;flex-wrap:wrap;color:var(--muted);font-size:13px}
/* sectors */
.cv-who{display:flex;gap:12px;align-items:center}
#view-coverage .rcrumb+.pagehead{margin-top:0}
.cv-mix{height:12px;min-width:110px;margin:5px 0 4px}.cv-mix i{min-width:2px}
.cv-means{margin:4px 0 2px;font-size:13.5px;max-width:78ch}.cv-means div{padding:5px 0}.cv-means dt{font-weight:600}.cv-means dd{margin:0;color:var(--ink2)}
.cv-gapline{height:9px;border-top:1px solid var(--hair2);border-bottom:1px solid var(--hair2);background:var(--bg)}
.cv-cover{color:var(--ink2);font-size:13px;line-height:1.45;max-width:58ch}
/* inputs */
details.cv-deck{margin-top:12px}details.cv-deck>summary{list-style:none;cursor:pointer}details.cv-deck>summary::-webkit-details-marker{display:none}
details.cv-deck>summary::before{content:"";width:0;height:0;border:5px solid transparent;border-left-color:var(--muted);border-right:0;align-self:center;margin:0 1px 0 2px}
details.cv-deck[open]>summary::before{border:5px solid transparent;border-top-color:var(--muted);border-bottom:0;margin:0 -2px 0 0}
details.cv-deck>summary:hover{background:var(--panel2)}details.cv-deck .face{--fs:24px!important}
.cv-sm{font-weight:400;font-size:13px}
@media (min-width:761px){details.cv-deck>summary{flex-wrap:nowrap}details.cv-deck>summary>span:first-of-type,details.cv-deck>summary .aux{flex:none}}
.cv-e{color:var(--agent)}
.cv-one1{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 32px;padding:6px 16px 10px;border-top:1px solid var(--hair)}
.cv-one1>div{font-size:13.5px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 16px;padding:8px 0;border-bottom:1px solid var(--hair2);align-items:baseline}.cv-one1 .num{text-align:right}.cv-one1 .num .sub1{margin-top:0}
.cv-src{columns:2;column-gap:28px;padding:6px 0 4px;margin:0;list-style:none;font-size:13px}.cv-src li{break-inside:avoid;padding:3px 0;color:var(--muted);overflow-wrap:anywhere}
.cv-mv{display:grid;grid-template-columns:minmax(150px,320px) minmax(0,1fr) 56px;gap:0 14px;font-size:13.5px;line-height:20px}.cv-mv>span{padding:3px 0}.cv-mv>.num{align-self:center}
.cv-mv .cv-ln{position:relative;min-height:26px}
.cv-mv .cv-ln u{position:absolute;top:0;bottom:0;width:1px;background:var(--hair2)}
.cv-mv .cv-ln b{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--agent-mark)}
.cv-mv .cv-ln s{position:absolute;top:50%;height:1px;background:var(--dim)}
.cv-mv .cv-ln i{position:absolute;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--ink)}
.cv-mv .cv-ax{position:relative;height:20px;font:12px/20px var(--cond);color:var(--muted)}.cv-mv .cv-ax span{position:absolute;transform:translateX(-50%);white-space:nowrap}
.cv-mv .num{text-align:right}
/* how it works */
.cv-leads{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:2px 20px}
.cv-leads a{display:flex;gap:11px;align-items:center;padding:7px 0;color:inherit;text-decoration:none}.cv-leads a:hover b{text-decoration:underline}
@media (min-width:761px){.cv-five{grid-template-columns:repeat(5,minmax(0,1fr))!important}}
@media (min-width:761px) and (max-width:1100px){.cv-news{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.cv-news>.ptitle{grid-column:1/-1}.cv-news>:nth-last-child(2):nth-child(even){border-bottom:0}}
@media (max-width:1240px){.cv-h1{display:none!important}.cv-host .cv-due{white-space:normal}.cv-host .cv-c-last_update{padding-right:16px}}
@media (min-width:761px) and (max-width:1240px){.cv-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.cv-filters label.grow{min-width:0}.cv-filters select{width:100%;min-width:0;max-width:none!important}}
@media (max-width:1000px){.cv-h2{display:none!important}.cv-host .cv-c-mcap_idr{padding-right:16px}.cv-pair{display:block}.cv-pair>section{display:block}.cv-pair>section+section{margin-top:36px}.cv-src{columns:1}.cv-one1{grid-template-columns:1fr}}
.cv-ph{display:none!important}.cv-in-s{display:none}
@media (max-width:1100px){.cv-h4{display:none!important}}
@media (max-width:900px){.cv-h3{display:none!important}}
@media (max-width:350px){#view-coverage .panel{overflow-x:auto}#view-coverage .panel :is(th,td){padding-left:6px;padding-right:6px}}
@media (max-width:760px){
  .cv-ph{display:flex!important}.cv-in-s{display:inline}
  .cv-rk .sub1{margin-left:19px}.cv-rk th,.cv-rk td{padding-left:6px;padding-right:6px}.cv-rk th:first-child,.cv-rk td:first-child{padding-left:16px}.cv-rk th:last-child,.cv-rk td:last-child{padding-right:16px}.cv-rk th:last-child{white-space:normal;width:112px}
  .cv-gaps{table-layout:fixed}.cv-gaps th,.cv-gaps td{padding-left:6px;padding-right:6px}.cv-gaps th:first-child,.cv-gaps td:first-child{padding-left:16px}.cv-gaps td:first-child{overflow-wrap:anywhere}.cv-gaps th:nth-child(2){width:66px}.cv-gaps th:nth-child(5){width:88px;white-space:normal}.cv-gaps th:nth-child(5),.cv-gaps td:nth-child(5){padding-right:16px}
  .cv-five .cell:first-child{grid-column:1/-1}.cv-five .cell:nth-child(2){border-top:1px solid var(--hair2)}.cv-five .cell:nth-child(even){border-left:0;padding-left:0}.cv-five .cell:nth-child(odd):not(:first-child){border-left:1px solid var(--hair);padding-left:12px}.cv-sc th,.cv-sc td{padding-left:6px;padding-right:6px}.cv-sc th:first-child,.cv-sc td:first-child{padding-left:16px}.cv-sc th:nth-child(4),.cv-sc td:nth-child(4){padding-right:16px}.cv-sc .cv-pl{min-width:84px}
  details.cv-deck>summary .cv-sm{order:3;flex-basis:100%}details.cv-deck>summary>span:first-of-type{flex:1 1 0;min-width:0}.cv-vars th:nth-last-child(2),.cv-vars td:nth-last-child(2){padding-right:16px}
  .cv-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cv-filters .grow{grid-column:1/-1}.cv-filters select{width:100%;min-width:0;max-width:none!important;min-height:38px;height:38px}
  .cv-host table{table-layout:fixed}.cv-host th,.cv-host td{padding-left:6px;padding-right:6px}.cv-host th:first-child,.cv-host td:first-child{padding-left:16px}.cv-host .cv-c-tr_pct{padding-right:16px}
  .cv-host th[data-col=rating]{width:86px}.cv-host th[data-col=tr_pct]{width:80px}.cv-host .cv-sort,.cv-host .cv-due{white-space:normal}.cv-host th.num .cv-sort{text-align:right}
  .cv-desks thead{display:none}
  .cv-desks,.cv-desks tbody{display:block}.cv-desks tr{display:grid;grid-template-columns:minmax(0,1fr) 116px;gap:8px 16px;padding:13px 16px;border-bottom:1px solid var(--hair2);align-items:center}.cv-desks td{padding:0;border:0;min-width:0!important}.cv-desks td.num{text-align:left}.cv-desks td.num,.cv-desks td.num .sub1{white-space:normal}
  .cv-groups{grid-template-columns:1fr!important;margin-top:10px}.cv-brace{display:none}.cv-groups>div{padding:8px 0 10px;border-top:1px solid var(--hair2)}
  .cv-k{padding:6px 0;min-height:32px}.cv-leads{grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 12px}
  .cv-sort{min-height:32px}.cv-rb a{min-height:32px}
  .cv-act .rbtn,.cv-more .rbtn{min-height:38px}
  .cv-mv{grid-template-columns:118px minmax(0,1fr) 46px;gap:0 10px}
  .cv-q{height:38px}
}`;
function dress(){if(PAGE.getElementById('cv-pages-style'))return;const st=PAGE.createElement('style');st.id='cv-pages-style';st.textContent=CSS_PAGES;PAGE.head.insertBefore(st,PAGE.getElementById('a4-style'));}

/* ---- words and figures the pages share ---- */
const RATES=['BUY','ADD','HOLD','REDUCE','SELL'],BOTH={BUY_ADD:['BUY','ADD'],REDUCE_SELL:['REDUCE','SELL'],NOT_RATED:['NOT RATED']};
const upFirst=s=>{const t=String(s||'').trim();return t?t[0].toUpperCase()+t.slice(1):'';};
const reportOf=t=>`#coverage/report/${encodeURIComponent(t)}`;
const allRows=()=>records(CV.index&&CV.index.rows),allDesks=()=>records(CV.index&&CV.index.desks),allInds=()=>records(CV.index&&CV.index.industries);
const deskAt=k=>allDesks().find(d=>d.desk===k)||null,indAt=k=>allInds().find(i=>i.code===k)||null;
const sectorName=k=>String((deskAt(k)||{}).name||words(k)),indName=k=>String((indAt(k)||{}).name||words(k));
const sum=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
const middle=a=>{const v=a.map(Number).filter(Number.isFinite).sort((x,y)=>x-y),n=v.length;return n?(n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2):null;};
// the feed writes some names as "PT. X, Tbk" or in capitals; print them like the others
const firm=r=>{let n=nameOf(r);if(r&&n===code(r.ticker)){const m=company(r.name);if(m)n=m.length>4&&m===m.toUpperCase()?m[0]+m.slice(1).toLowerCase():m;}
  n=n.replace(/\(\s+/,'(').replace(/\s*Tbk\.?\s*\)/,')').replace(/^PT(\.\s*|\s+)/,'').replace(/^Perusahaan Perseroan PT\s+/,'').replace(/^Perusahaan Perkebunan\s+/,'PP ').replace(/[\s,]+(Tbk\.?)?$/i,'');
  if(n.length>5&&n===n.toUpperCase()&&/[A-Z]{4}/.test(n))n=n.toLowerCase().replace(/(^|[\s(])([a-z])/g,(m,a,b)=>a+b.toUpperCase());return n||code(r&&r.ticker);};
const usualDay=rows=>{const m=new Map();rows.forEach(r=>{if(r.price_date)m.set(r.price_date,(m.get(r.price_date)||0)+1);});return ([...m].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?1:-1))[0]||[null])[0];};
const countBy=rows=>{const c={};rows.forEach(r=>{if(r.rating)c[r.rating]=(c[r.rating]||0)+1;});return c;};
const worth=rows=>sum(rows,r=>r.mcap_idr);
const bands=()=>{const b=asRecord(asRecord(asRecord(asRecord(own(()=>L)||CV.limits).limits).coverage).ratings);
  if(!['buy_min_pct','add_min_pct','reduce_max_pct','sell_max_pct'].every(k=>validNumber(b[k])))return{};const p=v=>signed(v,0,'%');
  return{BUY:`${p(b.buy_min_pct)} or more`,ADD:`${p(b.add_min_pct)} to ${p(b.buy_min_pct)}`,HOLD:`${p(b.reduce_max_pct)} to ${p(b.add_min_pct)}`,REDUCE:`${p(b.sell_max_pct)} to ${p(b.reduce_max_pct)}`,SELL:`${p(b.sell_max_pct)} or worse`};};
const isAre=n=>Number(n)===1?'is':'are',about=x=>x>0&&x<1?'less than 1%':`about ${fmt0(x)}%`;
const moved=v=>{const r=Number(Number(v).toFixed(1));return r===0?'unchanged':`${r>0?'up':'down'} ${fmt(Math.abs(r),1)}%`;};
const rateText=r=>r==='NOT RATED'?'Not rated':words(r);
const totals=()=>{const t=asRecord(CV.index&&CV.index.totals),a=allRows();return{universe:validNumber(t.universe)?t.universe:a.length,published:validNumber(t.published)?t.published:a.filter(r=>r.published).length};};
const bookOf=i=>/^models\/[\w-]+\.xlsx$/.test(i.workbook||'')?i.workbook:'';
const role=k=>asRecord(asRecord(CV.index&&CV.index.division)[k]);
const portraitOf=(name,title)=>name?`<div class="cv-boss">${face(name,48)}<span><b>${esc(name)}</b><span class="sub1">${esc(title)}</span></span></div>`:'';
const mixBar=(c,total,label)=>`<span class="ratebar cv-mix" role="img" aria-label="${esc(label)}">${[...RATES,'NOT RATED'].map(k=>c[k]?`<i class="${k==='NOT RATED'?'cv-nr':'rb-'+k.toLowerCase()}" style="flex:${Number(c[k])}"></i>`:'').join('')}</span>`;
const mixText=c=>[...RATES,'NOT RATED'].filter(k=>c[k]).map(k=>`${rateText(k).toLowerCase()} ${c[k]}`).join(', ');
async function begin(my,on,title,lead){           // every page needs the index; the wait shows only while it is really loading
  dress();if(!CV.index&&!own(()=>CI))put(my,frame(on,title,lead||'',wait('Loading the coverage records…')));
  // the rating thresholds and the names of the macro desk help, but a page never waits long for them
  const extra=Promise.all([own(()=>L)?null:feed('limits').then(v=>{CV.limits=v;}),own(()=>RO)?null:feed('roster').then(v=>{CV.people=v;})]),ix=await loadIndex();
  await Promise.race([extra,new Promise(r=>setTimeout(r,1500))]);if(!live(my))return false;
  CV.failed=!ix;if(!ix){put(my,frame(on,title,lead||'',wait(NOFEED)));return false;}return true;
}

/* ---- overview ---- */
const STAND={published:[0,1],review_due:[0,9],update_in_review:[0,2],update_on_hold:[0,3],suspended:[0,10],in_work:[1,4],not_started:[1,5],hold_statements:[2,6],hold_data:[2,8],hold_review:[2,7]},GROUPS=['With a report','Not reached yet','On hold'];
const statusLabel=(s,bare)=>{const x=records(CV.index&&CV.index.status_counts).find(y=>y.status===s),t=String(x&&x.label||words(s));return bare?upFirst(t.replace(/^Published,\s*/,'').replace(/^On hold(:| )\s*/,'')):t;};
function standFigure(){
  const parts=records(CV.index.status_counts).filter(s=>Number(s.names)>0),total=sum(parts,s=>s.names);if(!total)return wait('The count of companies appears here with the next update.');
  const groups=GROUPS.map((t,g)=>{const p=parts.filter(s=>(STAND[s.status]||[1])[0]===g);return{t,p,n:sum(p,s=>s.names)};}).filter(g=>g.n>0);
  const cols=groups.map(g=>`minmax(0,${g.n}fr)`).join(' '),even=groups.some(g=>g.n/total<.2)?`repeat(${groups.length},minmax(0,1fr))`:cols;
  const link=s=>`#coverage/screener?status=${encodeURIComponent(s.status)}`,look=s=>`cv-s${(STAND[s.status]||[1,5])[1]}`;
  return `<div class="cv-bar" style="grid-template-columns:${cols}">${groups.map(g=>`<span>${g.p.map(s=>`<a class="cv-seg ${look(s)}" style="flex:${Number(s.names)}" href="${link(s)}" title="${esc(`${statusLabel(s.status)}: ${fmt0(s.names)}`)}" aria-label="${esc(`${statusLabel(s.status)}: ${plural(s.names,'company','companies')}`)}"></a>`).join('')}</span>`).join('')}</div>
    <div class="cv-groups" style="grid-template-columns:${even}">${groups.map(g=>`<div><span class="cv-brace" aria-hidden="true"></span><div class="cv-gt"><span class="num">${fmt0(g.n)}</span> ${esc(g.t)}<span class="muted">, ${fmt0(g.n/total*100)}%</span></div>
      ${g.p.map(s=>`<a class="cv-k" href="${link(s)}"><i class="${look(s)}"></i><span class="num">${fmt0(s.names)}</span><span>${esc(statusLabel(s.status,true))}</span></a>`).join('')}</div>`).join('')}</div>`;
}
function standStory(rows,t){
  const done=rows.filter(r=>r.published),all=worth(rows),big=rows.filter(r=>validNumber(r.mcap_idr)).sort((a,b)=>b.mcap_idr-a.mcap_idr).slice(0,50),n=big.filter(r=>r.published).length;
  const held=records(CV.index.status_counts).filter(s=>/^hold_/.test(s.status)&&Number(s.names)>0),h=sum(held,s=>s.names),why={hold_statements:x=>`${x===1?'its':'their'} financial statements are missing`,hold_data:x=>`data for ${x===1?'its model':'their models'} is missing`,hold_review:x=>`${x===1?'its report':'their reports'} did not pass the review`};
  const known=held.filter(s=>why[s.status]),because=known.length===1&&held.length===1?`, ${h===1?'':h===2?'both ':'all of them '}because ${why[known[0].status](h)}`:known.length?`, ${list(known.map(s=>`${fmt0(s.names)} because ${why[s.status](Number(s.names))}`))}`:'';
  return (all>0&&done.length?`${done.length===1?'The one company with a report makes up':'The companies with a report make up'} ${about(worth(done)/all*100)} of the exchange’s market value. `:'')+(big.length===50?`${n?`${n} of the 50 largest ${n===1?'has':'have'} one. `:'None of the 50 largest has one yet. '}`:'')
    +(h?`${plural(h,'company','companies')} ${h===1?'is':'are'} on hold${because}.`:'');
}
function thinkStory(c,rows){
  const n=sum(RATES,k=>c[k]),up=(c.BUY||0)+(c.ADD||0),dn=(c.REDUCE||0)+(c.SELL||0),h=c.HOLD||0,off=rows.filter(r=>r.suspended).length,nr=c['NOT RATED']||0;
  if(!n)return'The first ratings appear here once a report is published.';
  if(n===1)return`The one rated company so far is a ${rateText(RATES.find(k=>c[k])).toLowerCase()}.`;
  return `Of ${plural(n,'rated company','rated companies')}, the desks would buy or add ${fmt0(up)} and reduce or sell ${fmt0(dn)}. ${!h?'None is a hold.':h/n<.2?`They rarely sit on the fence: only ${fmt0(h)} ${h===1?'is':'are'} a hold.`:`${fmt0(h)} ${h===1?'is':'are'} a hold.`}`
    +(nr?` ${plural(nr,'report')} ${nr===1?'carries':'carry'} no rating${off?`, ${off===nr?'':fmt0(off)+' of them '}because the rating was withdrawn`:''}.`:'');
}
function thinkPanel(c,rows){
  const n=sum(RATES,k=>c[k]),w=bands(),due=rows.filter(TESTS.review_due).length,nr=c['NOT RATED']||0,live1=RATES.filter(k=>c[k]),med=k=>middle(rows.filter(r=>r.rating===k&&validNumber(r.tr_pct)).map(r=>r.tr_pct));
  if(!n)return'<div class="panel"><div class="empty">No rating is published yet.</div></div>';
  const go1=k=>`#coverage/screener?rating=${k==='NOT RATED'?'NOT_RATED':k}`;
  return `<div class="panel"><div class="ptitle">The latest rating on each company<span class="aux">by expected 12-month return</span></div><div class="pbody"><div class="ratebar cv-rb">${live1.map(k=>`<a class="rb-${k.toLowerCase()}" style="flex:${c[k]}" href="${go1(k)}" title="${esc(`${rateText(k)}: ${fmt0(c[k])}`)}" aria-label="${esc(`${rateText(k)}: ${plural(c[k],'company','companies')}`)}"></a>`).join('')}</div></div>
    <table class="cv-t cv-rk"><thead><tr><th>Rating</th><th class="hide-s">Given for</th><th class="num">Companies</th><th class="num">Median expected return</th></tr></thead><tbody>${RATES.map(k=>{const m=med(k);
      return `<tr><td><span class="cv-sw rb-${k.toLowerCase()}"></span><a href="${go1(k)}">${esc(rateText(k))}</a><span class="sub1 cv-lim show-s">${esc(w[k]||'')}</span></td><td class="num hide-s" style="text-align:left">${esc(w[k]||'—')}</td><td class="num">${fmt0(c[k]||0)}</td><td class="num ${cls(m)}">${m==null?'—':esc(pct1(m))}</td></tr>`;}).join('')}
      ${nr?`<tr><td><span class="cv-sw cv-nr"></span><a href="${go1('NOT RATED')}">Not rated</a><span class="sub1 show-s">Rating withdrawn or too little data</span></td><td class="muted hide-s">Rating withdrawn or too little data</td><td class="num">${fmt0(nr)}</td><td class="num">—</td></tr>`:''}</tbody></table>${due?`<p class="pnote">The rating is the one in the report, and the return moves with the share price. On <a href="#coverage/screener?status=review_due">${esc(plural(due,'company','companies'))}</a> the price has moved so far that another rating would apply today. ${due===1?'Its report is':'Their reports are'} due for review.</p>`:''}</div>`;
}
function doneStory(sc){
  const at=k=>records(sc.ratings).find(r=>r.rating===k&&validNumber(r.avg_pct)),b=at('BUY'),s=at('SELL'),two=r=>r&&validNumber(r.index_avg_pct);let t='';
  if(two(b)){const d=Number((b.avg_pct-b.index_avg_pct).toFixed(1));
    t+=`${b.names===1?'The one buy call':'The buy calls'} ${d>0?(b.names===1?'beats':'beat'):d<0?(b.names===1?'trails':'trail'):(b.names===1?'keeps pace with':'keep pace with')} the index so far: ${b.names===1?'the share is':`the ${fmt0(b.names)} shares are`} ${moved(b.avg_pct)}${b.names===1?'':' on average'} since ${b.names===1?'its report':'their reports'}, the index ${moved(b.index_avg_pct)}. `;}
  if(b&&s){const g=Number((s.avg_pct-b.avg_pct).toFixed(1));
    t+=g<0?`The sell calls did worse than the buys, as they should: ${moved(s.avg_pct)}. `:g>0?`The sell calls did better than the buys, which is the wrong way round: ${moved(s.avg_pct)}. `:'The sell calls did the same as the buys. ';}
  const a=dayMs(sc.since),z=dayMs(sc.asof);
  if(a!=null&&z!=null&&z>a){const d=Math.round((z-a)/864e5);t+=d<300?`It is early: a target looks 12 months ahead, and the oldest call is ${plural(d,'day')} old.`:'';}
  return t.trim();
}
function donePanel(sc){
  const rows=records(sc.ratings).filter(r=>validNumber(r.avg_pct)).sort((a,b)=>RATES.indexOf(a.rating)-RATES.indexOf(b.rating));
  if(!rows.length)return'<div class="panel"><div class="empty">The score appears here once the first report is a day old.</div></div>';
  const v=rows.flatMap(r=>[Number(r.avg_pct),validNumber(r.index_avg_pct)?Number(r.index_avg_pct):0]).concat(0),step=niceStep((Math.max(...v)-Math.min(...v)||1)/4),lo=Math.floor(Math.min(...v)/step-1e-9)*step,hi=Math.ceil(Math.max(...v)/step+1e-9)*step;
  const X=x=>((x-lo)/(hi-lo)*100).toFixed(2),ticks=[];for(let x=lo;x<=hi+step*1e-6;x+=step)ticks.push(Math.abs(x)<step*1e-6?0:x);
  const grid=ticks.map(x=>`<u class="${x===0?'z':''}" style="left:${X(x)}%"></u>`).join(''),bar=(x,c)=>validNumber(x)?`<i class="${c}" style="left:${X(Math.min(0,x))}%;width:${(Math.abs(x)/(hi-lo)*100).toFixed(2)}%"></i>`:'';
  return `<div class="panel"><div class="ptitle">Average change since each report<span class="aux cv-lg"><span><i class="cv-a"></i>The shares</span><span><i class="cv-b"></i>Jakarta index, same days</span></span></div>
    <table class="cv-t cv-sc"><thead><tr><th>Rating</th><th><span class="sr-only">Chart</span></th><th class="num">Shares</th><th class="num">Index</th><th class="num hide-s">Gap, points</th></tr></thead>
    <tbody>${rows.map(r=>{const d=validNumber(r.index_avg_pct)?r.avg_pct-r.index_avg_pct:null;return `<tr><td><a href="#coverage/screener?rating=${esc(String(r.rating))}">${esc(rateText(r.rating))}</a><span class="sub1">${esc(plural(r.names,'call'))}</span></td>
      <td style="width:46%"><span class="cv-pl" aria-hidden="true">${grid}${bar(r.avg_pct,'cv-a')}${bar(r.index_avg_pct,'cv-b')}</span></td><td class="num ${cls(r.avg_pct)}"><b>${esc(pct1(r.avg_pct))}</b></td><td class="num">${esc(pct1(r.index_avg_pct))}</td><td class="num hide-s ${cls(d)}">${esc(signed(d,1))}</td></tr>`;}).join('')}
      <tr aria-hidden="true"><td style="height:24px"></td><td style="height:24px"><div class="cv-axis">${ticks.map(x=>`<span style="left:${X(x)}%">${esc(signed(x,step<1?1:0,'%'))}</span>`).join('')}</div></td><td style="height:24px" colspan="2"></td><td class="hide-s" style="height:24px"></td></tr></tbody></table>
    <p class="pnote">${sc.asof?`To the close of ${esc(day(sc.asof))}. `:''}${esc(sc.note||'')}</p></div>`;
}
const KIND={initiation:'First report',update:'Update',results:'After results',refresh:'Full rewrite'};
async function pageOverview(my){
  if(!await begin(my,'','IDX coverage','South Research writes reports on the companies listed in Jakarta.'))return;
  const ix=CV.index,rows=allRows(),t=totals(),c=asRecord(ix.ratings),done=rows.filter(r=>r.published),sc=asRecord(ix.scorecard),boss=role('director').persona,day0=usualDay(done);
  const ideas=done.filter(isIdea).sort((a,b)=>b.tr_pct-a.tr_pct),news=done.filter(r=>r.last_update).sort((a,b)=>a.last_update<b.last_update?1:a.last_update>b.last_update?-1:(b.mcap_idr||0)-(a.mcap_idr||0)).slice(0,10);
  put(my,frame('','IDX coverage',`South Research is the fund’s research division${allDesks().length>1?`: ${fmt0(allDesks().length)} desks of AI agents, one for each sector`:', run by AI agents'}. The aim is a full report on every company listed in Jakarta. So far ${fmt0(t.published)} of ${fmt0(t.universe)} ${isAre(t.published)} published.`,`
    <section class="cv-one"><div class="shead"><h2>Where the companies stand</h2><a class="more" href="#coverage/screener">Open the screener</a><p>${esc(standStory(rows,t))}</p></div>${standFigure()}</section>
    <div class="cv-pair">
      <section><div class="shead"><h2>What the desks think</h2><p>${esc(thinkStory(c,done))}</p></div>${thinkPanel(c,done)}</section>
      <section><div class="shead"><h2>How the calls have done</h2><p>${esc(doneStory(sc))}</p></div>${donePanel(sc)}</section>
    </div>
    <section class="section"><div class="dgrid wide-l" style="align-items:stretch">
      <div class="panel"><div class="ptitle"><h2 style="font-size:15px">Largest gaps to target</h2><span class="aux"><a href="#coverage/screener?rating=BUY_ADD&amp;status=fits&amp;reach=yes&amp;sort=-tr_pct">${ideas.length>10?`All ${fmt0(ideas.length)} in the screener`:'Open in the screener'}</a></span></div>
        ${ideas.length?`<div class="scroll"><table class="cv-t cv-gaps"><thead><tr><th>Company<span class="sub1 show-s">price to target, Rp</span></th><th>Rating</th><th class="num hide-s">Price, Rp</th><th class="num hide-s">Target, Rp</th><th class="num">Expected return</th><th class="num hide-s">Report</th></tr></thead><tbody>${ideas.slice(0,10).map(r=>`<tr><td><span class="nm"><a href="${reportOf(r.ticker)}">${esc(firm(r))}</a></span><span class="sub1">${esc(r.code)}<span class="hide-s">, ${esc(sectorName(r.desk))}</span></span><span class="sub1 show-s">${esc(pxFmt(r.price,'IDR'))} to ${esc(pxFmt(r.tp,'IDR'))}</span></td><td>${rateTag(r.rating)}</td><td class="num hide-s">${esc(pxFmt(r.price,'IDR'))}</td><td class="num hide-s">${esc(pxFmt(r.tp,'IDR'))}</td><td class="num ${cls(r.tr_pct)}">${esc(pct1(r.tr_pct))}</td><td class="num hide-s">${esc(dayShort(r.last_update))}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No share the fund could buy is rated buy or add at today’s price.</div>'}
        <p class="pnote">Shares large and liquid enough for the fund, rated buy or add, whose rating still fits the price${day0?` of ${esc(dayShort(day0))}`:''}. The return is over 12 months with dividends. A wide gap means the desk disagrees with the market, and the desk can be wrong.</p></div>
      <div class="panel cv-news"><div class="ptitle"><h2 style="font-size:15px">Newest reports</h2><span class="aux"><a href="#coverage/screener?status=has_report&amp;sort=-last_update">All by date</a></span></div>${news.map(r=>`<a class="lrow" href="${reportOf(r.ticker)}"><span class="lt"><b style="color:var(--ink)">${esc(firm(r))}</b><span class="sub1">${esc(r.code)}, ${esc((KIND[r.report_type]||'Report').toLowerCase())}</span></span>${rateTag(r.suspended?'':r.rating)}<span class="lm">${esc(dayShort(r.last_update))}</span></a>`).join('')||'<div class="empty">New reports appear here as the desks sign them off.</div>'}</div>
    </div></section>`,portraitOf(boss,'Director of research')));
}

/* ---- the company table: the screener and the sector pages share it ---- */
const isIdea=r=>r.published&&r.investable===true&&!r.suspended&&/^(BUY|ADD)$/.test(r.rating||'')&&r.band_now==null&&validNumber(r.tr_pct);
const TESTS={has_report:r=>r.published,no_report:r=>!r.published,fits:r=>RATES.includes(r.rating)&&r.band_now==null,review_due:r=>RATES.includes(r.rating)&&r.band_now!=null,suspended:r=>r.suspended===true};
const COLS=[['name','Company'],['desk','Sector','hide-s cv-h2'],['rating','Rating'],['tp','Target, Rp','hide-s',1],['price','Price, Rp','hide-s',1],['tr_pct','Expected return','',1],['mcap_idr','Market value','hide-s',1],['adtv_idr','Traded a day','hide-s cv-h1',1],['last_update','Report date','hide-s cv-h2',1],['status','Status','hide-s cv-h1']];
const TEXTY=new Set(['name','desk','rating','status']);
const sortOf=s=>{const m=/^(-?)([a-z_]+)$/.exec(String(s||''));return m&&COLS.some(c=>c[0]===m[2])?{k:m[2],dir:m[1]?-1:1}:{k:'mcap_idr',dir:-1};};
function sorted(rows,s){
  const val=r=>s.k==='name'?firm(r).toLowerCase():s.k==='desk'?`${sectorName(r.desk)} ${indName(r.industry)}`.toLowerCase():s.k==='rating'?(r.rating==null?null:RATES.includes(r.rating)?RATES.indexOf(r.rating):9):s.k==='status'?statusLabel(r.status):r[s.k];
  return rows.map(r=>[val(r),r]).sort((a,b)=>{const x=a[0],y=b[0];if(x==null||y==null)return x==null&&y==null?0:x==null?1:-1;
    return (typeof x==='number'&&typeof y==='number'?x-y:String(x)<String(y)?-1:String(x)>String(y)?1:0)*s.dir||(b[1].mcap_idr||0)-(a[1].mcap_idr||0);}).map(x=>x[1]);
}
// the heads of the long table stay in sight, right below the site's own bar where that bar stays too
function headHeight(){const h=PAGE.querySelector('header.top'),v=view();if(h&&v)v.style.setProperty('--cv-top',(getComputedStyle(h).position==='sticky'?h.offsetHeight:0)+'px');}
if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('resize',()=>{if(inside('.cv-host'))headHeight();},{passive:true});
const splitText=f=>!validNumber(f)||Number(f)===1?'':Number.isInteger(Number(f))&&f>1?`adjusted after a ${fmt0(f)}-for-1 split`:f>1?'adjusted for new shares':'adjusted after a reverse split';
function rowHtml(r,day0,cols){
  const has=r.published,off=r.suspended,sp=splitText(r.split_since_report),old=r.price_date&&r.price_date!==day0,zero=has&&validNumber(r.tp)&&Number(r.tp)===0?'no value left':'';   // debts above the worth of the business
  const cell={
    name:`<span class="nm">${has?`<a href="${reportOf(r.ticker)}">${esc(firm(r))}</a>`:esc(firm(r))}</span><span class="sub1">${esc(r.code||code(r.ticker))}</span>${has&&validNumber(r.tp)?`${sp?`<span class="sub1 hide-s">target ${esc(sp)}</span>`:''}<span class="sub1 show-s">${esc(pxFmt(r.price,'IDR'))}${old?` on ${esc(dayShort(r.price_date))}`:''} to ${esc(pxFmt(r.tp,'IDR'))}${zero?`, ${zero}`:''}${sp?`, ${esc(sp)}`:''}</span>`:`<span class="sub1 show-s">${esc(statusLabel(r.status,has))}</span>`}`,
    desk:cols.has('desk')?`<a href="#coverage/desk/${encodeURIComponent(r.desk||'')}" style="color:inherit;text-decoration:none">${esc(sectorName(r.desk))}</a><span class="sub1">${esc(indName(r.industry))}</span>`:esc(indName(r.industry)),
    rating:has?`${rateTag(off?'':r.rating)}${off?'<span class="sub1 cv-susp">Rating withdrawn</span>':r.band_now?`<span class="sub1 cv-due"><span>now ${esc(rateText(r.band_now))},</span> <span>review due</span></span>`:''}`:'<span class="muted">No report</span>',
    tp:validNumber(r.tp)?`${esc(pxFmt(r.tp,'IDR'))}${zero?`<span class="sub1">${zero}</span>`:''}`:'<span class="muted">—</span>',
    price:validNumber(r.price)?`${esc(pxFmt(r.price,'IDR'))}${old?`<span class="sub1">${esc(dayShort(r.price_date))}</span>`:''}`:'<span class="muted">—</span>',
    tr_pct:validNumber(r.tr_pct)?`<span class="${cls(r.tr_pct)}">${esc(pct1(r.tr_pct))}</span>`:'<span class="muted">—</span>',
    mcap_idr:validNumber(r.mcap_idr)?esc(moneyC(r.mcap_idr,'IDR')):'<span class="muted">—</span>',adtv_idr:validNumber(r.adtv_idr)?esc(moneyC(r.adtv_idr,'IDR')):'<span class="muted">—</span>',
    
    last_update:r.last_update?`${esc(day(r.last_update))}`:'<span class="muted">—</span>',status:`<span class="${has?'':'muted'}">${esc(statusLabel(r.status,has))}</span>${r.stale?'<span class="sub1 cv-due">too old, rewrite due</span>':''}`};
  return `<tr>${COLS.filter(c=>cols.has(c[0])||c[0]==='desk').map(c=>`<td class="${[`cv-c-${c[0]}`,c[3]?'num':'',c[2]||''].filter(Boolean).join(' ')}">${cell[c[0]]}</td>`).join('')}</tr>`;
}
// o: {rows(), sort, shown, cols (keys), empty, changed()}: draws into `host` and leaves the heads alone, so the focus stays put
function companyTable(host,o){
  const cols=new Set(o.cols||COLS.map(c=>c[0])),list1=COLS.filter(c=>cols.has(c[0])||c[0]==='desk'),day0=usualDay(allRows().filter(r=>r.published));
  host.innerHTML=`<div class="scroll"><table class="cv-t"><thead><tr>${list1.map(c=>`<th class="${[`cv-c-${c[0]}`,c[3]?'num':'',c[2]||''].filter(Boolean).join(' ')}" data-col="${c[0]}"><button type="button" class="cv-sort" data-sort="${c[0]}">${esc(c[0]==='desk'&&!cols.has('desk')?'Industry':c[1])}</button>${c[0]==='name'?'<span class="sub1 show-s">price to target, Rp</span>':''}</th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="cv-more"></div>`;
  const body=host.querySelector('tbody'),more=host.querySelector('.cv-more');headHeight();
  const draw=()=>{
    const s=sortOf(o.sort),rows=sorted(o.rows(),s),n=rows.length-o.shown<=10?rows.length:o.shown;     // never a button for a handful of rows
    host.querySelectorAll('th').forEach(th=>{if(th.dataset.col===s.k)th.setAttribute('aria-sort',s.dir>0?'ascending':'descending');else th.removeAttribute('aria-sort');});
    body.innerHTML=rows.slice(0,n).map(r=>rowHtml(r,day0,cols)).join('')||`<tr><td colspan="${list1.length}"><div class="empty" style="padding-left:0">${esc(o.empty||'No company matches.')}</div></td></tr>`;
    more.style.display=rows.length>60?'':'none';more.innerHTML=n<rows.length?`<button type="button" class="rbtn" data-more="1">Show ${fmt0(Math.min(50,rows.length-n))} more</button><span>${fmt0(n)} of ${fmt0(rows.length)} shown</span>`:`<span>All ${fmt0(rows.length)} shown</span>`;
    return rows;
  };
  host.addEventListener('click',e=>{const b=e.target&&e.target.closest?e.target.closest('button'):null;if(!b)return;
    if(b.dataset.sort){const s=sortOf(o.sort),k=b.dataset.sort,dir=s.k===k?-s.dir:TEXTY.has(k)?1:-1;o.sort=(dir<0?'-':'')+k;draw();if(o.changed)o.changed();}
    else if(b.dataset.more){const at=o.shown;o.shown+=50;draw();if(o.changed)o.changed();const l=[...body.querySelectorAll('tr')].slice(at).flatMap(x=>[...x.querySelectorAll('a')]).find(x=>x.offsetParent)||more.firstElementChild;if(l){if(l.tagName==='SPAN')l.tabIndex=-1;l.focus({preventScroll:true});}}});
  return draw;
}

/* ---- screener ---- */
const shownAt=new Map();
function saveCsv(rows,name){
  const safe=v=>{let t=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(t))t="'"+t;return /[",\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;},n=v=>validNumber(v)?String(Number(v)):'';
  const head=['Code','Company','Sector','Industry','Rating','Rating at the latest price','Target, Rp','Price, Rp','Price date','Expected 12-month return, %','Market value, Rp','Average traded a day, Rp','Report date','Report version','Status','Within the fund’s reach'];
  const lines=rows.map(r=>[safe(r.code),safe(firm(r)),safe(sectorName(r.desk)),safe(indName(r.industry)),safe(r.rating?rateText(r.rating):''),safe(r.rating&&r.rating!=='NOT RATED'?rateText(r.band_now||r.rating):''),n(r.tp),n(r.price),safe(r.price_date),n(r.tr_pct),n(r.mcap_idr),n(r.adtv_idr),safe(r.last_update),r.published?n(r.version):'',safe(statusLabel(r.status)),r.investable==null?'':r.investable?'yes':'no'].join(','));
  const a=PAGE.createElement('a'),u=URL.createObjectURL(new Blob(['\ufeff'+[head.map(safe).join(','),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}));a.href=u;a.download=name;PAGE.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}
async function pageScreener(my,q){
  if(!await begin(my,'screener','Screener','Every company listed in Jakarta.'))return;
  const rows=allRows(),day0=usualDay(rows.filter(r=>r.published)),st=records(CV.index.status_counts),f={q:String(q.q||'').slice(0,60)};
  if(deskAt(q.desk))f.desk=q.desk;const i0=indAt(q.industry);if(i0&&(!f.desk||i0.desk===f.desk))f.industry=q.industry;
  if(RATES.includes(q.rating)||BOTH[q.rating])f.rating=q.rating;if(TESTS[q.status]||st.some(s=>s.status===q.status))f.status=q.status;if(/^(yes|no)$/.test(q.reach||''))f.reach=q.reach;if(q.sort&&sortOf(q.sort).k!=='mcap_idr'||q.sort==='mcap_idr')f.sort=q.sort;
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${v===(cur||'')?' selected':''}>${esc(l)}</option>`,byName=(a,b)=>a[1]<b[1]?-1:1;
  const indOptions=()=>opt('','All industries',f.industry)+allInds().filter(i=>Number(i.universe)&&(!f.desk||i.desk===f.desk)).map(i=>[i.code,i.name||words(i.code)]).sort(byName).map(([v,l])=>opt(v,l,f.industry)).join('');
  put(my,frame('screener','Screener',`All ${fmt0(rows.length)} companies listed in Jakarta, with the rating and target of those that have a report.`,`
    <form class="rfilters cv-filters" role="search" aria-label="Filter the companies">
      <label class="grow">Company or code<input type="search" class="cv-q" name="q" value="${esc(f.q)}" placeholder="PTBA, bank, cement" autocomplete="off" spellcheck="false"></label>
      <label>Sector<select name="desk">${opt('','All sectors',f.desk)}${allDesks().map(d=>[d.desk,d.name||words(d.desk)]).sort(byName).map(([v,l])=>opt(v,l,f.desk)).join('')}</select></label>
      <label>Industry<select name="industry" style="max-width:250px">${indOptions()}</select></label>
      <label>Rating<select name="rating">${opt('','Any rating',f.rating)}${opt('BUY_ADD','Buy or add',f.rating)}${opt('REDUCE_SELL','Reduce or sell',f.rating)}${RATES.map(k=>opt(k,rateText(k),f.rating)).join('')}${opt('NOT_RATED','Not rated',f.rating)}</select></label>
      <label>Status<select name="status" style="max-width:230px">${opt('','Any status',f.status)}<optgroup label="Report">${opt('has_report','Has a report',f.status)}${opt('no_report','No report yet',f.status)}${st.map(s=>opt(s.status,s.label||words(s.status),f.status)).join('')}</optgroup><optgroup label="Rating against the price">${opt('fits','Rating fits the price',f.status)}${[['review_due','Rating no longer fits, review due'],['suspended','Rating withdrawn']].filter(([k])=>!st.some(s=>s.status===k)).map(([k,l])=>opt(k,l,f.status)).join('')}</optgroup></select></label>
      <label>Can the fund buy it?<select name="reach">${opt('','Either',f.reach)}${opt('yes','Within the fund’s reach',f.reach)}${opt('no','Outside the fund’s reach',f.reach)}</select></label>
      <label class="cv-ph">Sort by<select name="sort">${[['-mcap_idr','Market value'],['-tr_pct','Highest expected return'],['tr_pct','Lowest expected return'],['-last_update','Newest report'],['-adtv_idr','Most traded'],['name','Name']].map(([v,l])=>opt(v,l,f.sort||'-mcap_idr')).join('')}</select></label>
    </form>
    <div class="cv-sum"><span role="status" aria-live="polite" class="cv-count"></span><span class="cv-act"><button type="button" class="rbtn" data-act="clear">Clear the filters</button><button type="button" class="rbtn" data-act="csv">Save the list as CSV</button></span></div>
    <div class="panel cv-host"></div>`));
  const form=inside('.rfilters'),count=inside('.cv-count'),clear=inside('[data-act=clear]');
  const texts=new Map(rows.map(r=>[r,`${r.code} ${firm(r)} ${sectorName(r.desk)} ${indName(r.industry)}`.toLowerCase()]));
  const pick=()=>{const w=f.q.trim().toLowerCase().split(/\s+/).filter(Boolean),rate=f.rating?BOTH[f.rating]||[f.rating]:null,test=f.status?TESTS[f.status]||(r=>r.status===f.status):null;
    return rows.filter(r=>(!f.desk||r.desk===f.desk)&&(!f.industry||r.industry===f.industry)&&(!rate||rate.includes(r.rating))&&(!test||test(r))&&(!f.reach||r.published&&(f.reach==='yes')===(r.investable===true))&&w.every(x=>texts.get(r).includes(x)));};
  const o={rows:pick,sort:f.sort||'-mcap_idr',shown:shownAt.get(CV.at)||50,empty:'No company matches all of these filters. Clear one of them to see more.',changed:()=>{f.sort=o.sort==='-mcap_idr'?'':o.sort;if([...form.elements.sort.options].some(x=>x.value===o.sort))form.elements.sort.value=o.sort;note1();}};
  const draw=companyTable(inside('.cv-host'),o);let now=[];
  const note1=()=>{address('screener',f);shownAt.set(CV.at,o.shown);};
  const redraw=()=>{now=draw();const any=['q','desk','industry','rating','status','reach'].some(k=>f[k]),due=now.filter(TESTS.review_due).length;clear.style.display=any?'':'none';
    count.textContent=`${any?`${fmt0(now.length)} of ${fmt0(rows.length)} companies`:`${fmt0(now.length)} companies`}.${day0&&now.length?` Prices are the close of ${dayShort(day0)}; an older one carries its own date.`:''}${due?` ${plural(due,'rating')} no longer ${due===1?'fits':'fit'} the price and ${due===1?'is':'are'} due for review.`:''}`;};
  redraw();
  const take=name=>{const el=form.elements[name];if(!el)return;if(name==='sort'){o.sort=el.value;o.shown=50;redraw();o.changed();return;}f[name]=el.value;if(name==='desk'){const i=indAt(f.industry);if(i&&f.desk&&i.desk!==f.desk)f.industry='';form.elements.industry.innerHTML=indOptions();}o.shown=50;redraw();note1();};
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('change',e=>{if(e.target&&e.target.name!=='q')take(e.target.name);});
  let timer=0;form.addEventListener('input',e=>{if(e.target&&e.target.name==='q'){clearTimeout(timer);timer=setTimeout(()=>{if(live(my))take('q');},140);}});
  inside('.cv-act').addEventListener('click',e=>{const a=e.target&&e.target.dataset&&e.target.dataset.act;if(a==='csv')saveCsv(sorted(pick(),sortOf(o.sort)),'six-south-idx-coverage.csv');
    if(a==='clear'){Object.keys(f).forEach(k=>{if(k!=='sort')f[k]='';});form.elements.industry.innerHTML=indOptions();['q','desk','industry','rating','status','reach'].forEach(k=>{form.elements[k].value='';});o.shown=50;redraw();note1();form.elements.q.focus();}});
}

/* ---- sectors ---- */
const shortInd=n=>String(n||'').replace(/\s*\(.*?\)/g,'');
const covers=d=>{const a=asArray(d.industries).map(indAt).filter(Boolean).map(i=>shortInd(i.name)).filter(Boolean);return a.map((x,i)=>i&&!/^[A-Z]{2}/.test(x)?x[0].toLowerCase()+x.slice(1):x).join('; ');};
async function pageSectors(my){
  if(!await begin(my,'sectors','Sectors','One desk for each sector of the Jakarta exchange.'))return;
  const rows=allRows(),by=new Map(allDesks().map(d=>[d.desk,rows.filter(r=>r.desk===d.desk)])),list0=allDesks().map(d=>{const m=by.get(d.desk),p=m.filter(r=>r.published),v=worth(m);return{d,m,p,v,part:v>0?worth(p)/v*100:null,c:countBy(p),n:p.filter(r=>validNumber(r.tr_pct)).length,mid:middle(p.filter(r=>validNumber(r.tr_pct)).map(r=>r.tr_pct))};}).sort((a,b)=>b.v-a.v);
  const rated=list0.filter(x=>x.mid!=null&&x.n>=5).sort((a,b)=>b.mid-a.mid),hi=rated[0],lo=rated[rated.length-1];
  const few=x=>x.n<20?`, though on only ${fmt0(x.n)} rated companies`:'',say=rated.length>1?`The desks expect the most from ${hi.d.name}${few(hi)}, and the least from ${lo.d.name}${few(lo)}.`:'';
  put(my,frame('sectors','Sectors',`One desk for each sector of the Jakarta exchange. Its lead signs every report before it is published. ${say}`,`
    <div class="panel"><div class="scroll"><table class="cv-t cv-desks"><thead><tr><th>Sector and lead</th><th class="hide-s cv-h4">What the desk covers</th><th>Reports</th><th class="num hide-s">Market value</th><th>Ratings</th><th class="num">Median expected return</th></tr></thead><tbody>${list0.map(x=>{const d=x.d,up=(x.c.BUY||0)+(x.c.ADD||0),dn=(x.c.REDUCE||0)+(x.c.SELL||0);
      return `<tr><td><span class="cv-who">${face(d.lead,40)}<span><span class="nm"><a href="#coverage/desk/${encodeURIComponent(d.desk)}">${esc(d.name||words(d.desk))}</a></span><span class="sub1">${esc(d.lead||'')}</span></span></span></td>
        <td class="hide-s cv-h4"><span class="cv-cover" style="display:block">${esc(covers(d))}</span></td>
        <td style="min-width:104px"><span class="num">${esc(fmt0(d.published))} of ${esc(fmt0(d.universe))}<span class="cv-in-s"> reports</span></span><span class="prog"><i style="width:${(d.universe?d.published/d.universe*100:0).toFixed(1)}%"></i></span></td>
        <td class="num hide-s">${x.v>0?esc(moneyC(x.v,'IDR')):'—'}<span class="sub1">${x.part==null?'':`${fmt0(x.part)}% with a report`}</span></td>
        <td style="min-width:130px">${x.p.length?`${mixBar(x.c,x.p.length,mixText(x.c))}<span class="sub1 hide-s"><span style="white-space:nowrap">${fmt0(up)} buy or add,</span> <span style="white-space:nowrap">${fmt0(dn)} reduce or sell</span></span>`:'<span class="muted">None yet</span>'}</td>
        <td class="num"><span class="${cls(x.mid)}">${x.mid==null?'—':esc(pct1(x.mid))}</span>${x.n?`<span class="cv-in-s"> expected</span><span class="sub1"><span class="cv-in-s">median </span>of ${fmt0(x.n)} rated</span>`:''}</td></tr>`;}).join('')||'<tr><td colspan="6" class="muted">The desks appear here with the next update.</td></tr>'}</tbody></table></div>
      <p class="pnote">Largest sector first. The bar of ratings runs from buy on the left to sell on the right${rows.some(r=>r.published&&r.rating==='NOT RATED')?', and a hollow end stands for reports without a rating':''}. The expected return is over 12 months with dividends; half of the rated companies in a sector stand above the median and half below.<span class="hide-s"> Market values use the latest price on file for each company.</span></p></div>`));
}

/* ---- valuation methods in words ---- */
const METHOD={dcf_fcff:['discounted cash flow','What the cash the business will earn, year by year, is worth today.'],dcf_life:['cash flow to the end of reserves','A discounted cash flow that stops when the reserves in the ground run out.'],
  ev_ebitda:['EV to EBITDA','The value of the whole business, debt included, as a multiple of its operating profit before depreciation. Set against its peers or its own past.'],pe:['price to earnings','The share price as a multiple of the profit for each share.'],
  pbv:['price to book','The share price as a multiple of the net assets for each share.'],div_yield:['dividend yield','The price at which the expected dividend pays what comparable shares pay.'],
  justified_pbv:['return-based price to book','The multiple of net assets a lender deserves for the return it earns on them.'],residual_income:['residual income','Net assets plus the profit the company earns beyond what its owners require.'],
  ddm:['discounted dividends','What all future dividends are worth today.'],rnav:['net asset value of the land','Land and buildings at market value less debt, with the discount at which such shares usually trade.'],
  sotp:['sum of the parts','Each business and each stake valued on its own, then added up.'],ev_sales:['EV to sales','The value of the whole business as a multiple of its sales, for companies that do not earn a profit yet.'],adjusted_book:['adjusted book value','Net assets restated at market values.']};
const methodName=k=>METHOD[k]?METHOD[k][0]:words(k).toLowerCase();
const methodWords=m=>{const a=Object.entries(asRecord(m)).filter(x=>Number(x[1])>0).sort((x,y)=>y[1]-x[1]);return a.length?upFirst(list(a.map(([k,v])=>`${fmt0(v*100)}%\u00a0${methodName(k)}`))):'Not set yet';};
const methodNote=a=>{const w=k=>sum(a,i=>Number(asRecord(i.methods)[k])||0),k=[...new Set(a.flatMap(i=>Object.keys(asRecord(i.methods))))].filter(x=>METHOD[x]&&w(x)>0).sort((x,y)=>w(y)-w(x));return k.length?`<details class="rsec" style="padding:9px 16px;border-bottom:0;border-top:1px solid var(--hair2)"><summary style="font-size:13px">What these methods mean</summary><dl class="cv-means">${k.map(x=>`<div><dt>${esc(upFirst(methodName(x)))}</dt><dd>${esc(METHOD[x][1])}</dd></div>`).join('')}</dl></details>`:'';};
const industryRows=(a,o)=>a.map(i=>`<tr><td><span class="nm"><a href="#coverage/screener?industry=${encodeURIComponent(i.code)}">${esc(i.name||words(i.code))}</a></span><span class="sub1 show-s cv-mw">${esc(methodWords(i.methods))}</span></td><td class="hide-s cv-mw">${esc(methodWords(i.methods))}</td><td class="num">${esc(fmt0(i.published))} of ${esc(fmt0(i.universe))}</td>${o&&o.decks?`<td class="hide-s cv-h2">${esc(upFirst(deckKeys(asArray(i.decks)).map(k=>(BRIEF[k]||deckName(k)).toLowerCase()).join('; ')))}</td>`:''}<td>${bookOf(i)?`<a href="${esc(bookOf(i))}" download aria-label="${esc(`Excel model, ${i.name||words(i.code)}`)}">Excel</a>`:'<span class="muted" style="white-space:nowrap">Not yet</span>'}</td></tr>`).join('');

/* ---- one sector ---- */
function extremes(p){                             // the desk's three strongest views each way, at today's price
  const a=p.filter(r=>RATES.includes(r.rating)&&!r.suspended&&validNumber(r.tr_pct)).sort((x,y)=>y.tr_pct-x.tr_pct);if(a.length<6)return'';
  const row=r=>`<a class="lrow" href="${reportOf(r.ticker)}"><span class="lt"><b style="color:var(--ink)">${esc(firm(r))}</b> <span class="muted">${esc(r.code)}</span></span>${rateTag(r.rating)}<span class="num ${cls(r.tr_pct)}" style="min-width:62px;text-align:right">${esc(pct1(r.tr_pct))}</span></a>`;
  return `<div class="panel"><div class="ptitle"><h2 style="font-size:15px">Where the desk differs most from the market</h2><span class="aux">expected 12-month return</span></div>${a.slice(0,3).map(row).join('')}<div class="cv-gapline" aria-hidden="true"></div>${a.slice(-3).map(row).join('')}</div>`;
}
async function pageDesk(my,key,q){
  key=String(key||'').toUpperCase();if(!await begin(my,'sectors','Sector'))return;
  const d=deskAt(key),crumb='<a href="#coverage/sectors">All sectors</a>';
  if(!d){put(my,frame('sectors','No such sector','This address does not match any of the desks.','<div class="empty">The desks are listed under <a href="#coverage/sectors">Sectors</a>.</div>','',crumb));return;}
  const m=allRows().filter(r=>r.desk===key),p=m.filter(r=>r.published),c=countBy(p),up=(c.BUY||0)+(c.ADD||0),dn=(c.REDUCE||0)+(c.SELL||0),nr=c['NOT RATED']||0,v=worth(m),part=v>0?worth(p)/v*100:null,mid=middle(p.filter(r=>validNumber(r.tr_pct)).map(r=>r.tr_pct));
  const own1=allInds().filter(i=>i.desk===key),keys=deckKeys(own1.flatMap(i=>asArray(i.decks))),day0=usualDay(p),cell=(k,x,s,cl)=>`<div class="cell"><div class="k">${esc(k)}</div><div class="v ${cl||''}">${esc(x)}</div><div class="s">${esc(s)||'&nbsp;'}</div></div>`;
  put(my,frame('sectors',d.name||words(key),`${d.lead?`${d.lead} runs this desk. It covers`:'This desk covers'} ${plural(m.length,'company','companies')}${own1.length?` in ${plural(own1.length,'industry','industries')}`:''}. ${p.length?`${fmt0(p.length)} ${p.length===1?'has':'have'} a report${part==null?'':`, and ${p.length===1?'it makes':'they make'} up ${about(part)} of the sector’s market value`}.`:'None has a report yet.'}`,`
    <div class="strip cv-five" style="margin-top:0">${cell('Reports',`${fmt0(p.length)} of ${fmt0(m.length)}`,nr?`${fmt0(nr)} of them ${nr===1?'carries':'carry'} no rating`:'companies with a published report')}${cell('Buy or add',fmt0(up),p.length?`${fmt0(up/p.length*100)}% of the reports`:'')}${cell('Hold',fmt0(c.HOLD||0),p.length?`${fmt0((c.HOLD||0)/p.length*100)}% of the reports`:'')}${cell('Reduce or sell',fmt0(dn),p.length?`${fmt0(dn/p.length*100)}% of the reports`:'')}${cell('Expected return',mid==null?'—':pct1(mid),'median, 12 months ahead',cls(mid))}</div>
    <div class="dgrid wide-l" style="margin-top:20px">
      <div class="panel"><div class="ptitle"><h2 style="font-size:15px">Its industries, and how each is valued</h2></div><div class="scroll"><table class="cv-t"><thead><tr><th>Industry</th><th class="hide-s">How a company is valued</th><th class="num">Reports</th><th>Model</th></tr></thead><tbody>${industryRows(own1)||'<tr><td colspan="4" class="muted">The industries appear here with the next update.</td></tr>'}</tbody></table></div>${methodNote(own1)}</div>
      <div class="col">${extremes(p)}<div class="panel"><div class="ptitle"><h2 style="font-size:15px">Note of the week</h2><span class="aux cv-week"></span></div><div class="cv-note pbody"><span class="muted">Loading…</span></div></div></div>
    </div>
    <section class="section"><div class="shead"><h2>Companies</h2><span class="seg" role="group" aria-label="Which companies"></span><p>${day0?`Prices are the close of ${esc(dayShort(day0))}; an older one carries its own date.`:''}</p></div><div class="panel cv-host"></div></section>
    <section class="section"><div class="shead"><h2>The inputs these models share</h2><a class="more" href="#coverage/drivers">All models and inputs</a><p>These figures are set once and read by every model that needs them. Change one, and each of those companies is valued again.</p></div><div class="cv-decks">${wait('Loading the inputs…')}</div></section>`,portraitOf(d.lead,`Sector lead, ${d.name||words(key)}`),crumb));
  let which=q&&q.show==='all'||!p.length?'all':'done';const seg=inside('.seg');
  const o={rows:()=>which==='all'?m:p,sort:q&&q.sort||'-mcap_idr',shown:shownAt.get(CV.at)||50,cols:['name','rating','tp','price','tr_pct','mcap_idr','adtv_idr','last_update','status'],changed:()=>keep()};
  const keep=()=>{address(`desk/${key}`,{show:which==='all'&&p.length?'all':'',sort:o.sort==='-mcap_idr'?'':o.sort});shownAt.set(CV.at,o.shown);},draw=companyTable(inside('.cv-host'),o);
  seg.innerHTML=[['done',`With a report, ${fmt0(p.length)}`],['all',`All ${fmt0(m.length)}`]].map(([k,l])=>`<button type="button" data-k="${k}">${esc(l)}</button>`).join('');
  const mark=()=>seg.querySelectorAll('button').forEach(b=>{const on=b.dataset.k===which;b.className=on?'on':'';b.setAttribute('aria-pressed',String(on));});mark();draw();
  seg.addEventListener('click',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.k;if(!k)return;which=k;o.shown=50;mark();draw();keep();});
  const [page,drv]=await Promise.all([loadDesk(key),loadDrivers()]);if(!live(my))return;
  const note1=inside('.cv-note'),week=inside('.cv-week'),dg=page&&typeof page.digest==='string'&&page.digest.trim();
  if(note1)note1.innerHTML=dg?`<div class="rbody voice">${md(dg)}</div>`:`<p class="muted">${page?`No public note yet. ${esc(d.lead||'The lead')} writes a short one at the weekend, on what has changed in the sector.`:'The note cannot be read right now.'}</p>`;
  if(week&&dg&&page.digest_week)week.textContent=`Week ${String(page.digest_week).replace(/^(\d{4})-W?0?(\d+)$/,'$2 of $1')}`;
  const host=inside('.cv-decks');if(host)host.innerHTML=drv?keys.map((k,i)=>deckHtml(k,asRecord(drv.decks)[k],false)).join('')||'<div class="empty">These models share no inputs.</div>':wait('The inputs cannot be read right now.');
}

/* ---- models and inputs ---- */
const BRIEF={macro:'rates and currency',coal:'coal',oil:'oil and gas',metals:'metals',agri:'palm oil and grains',konglo:'ownership'};
const deckKeys=a=>[...new Set(a)].sort((x,y)=>(x==='macro'?-1:y==='macro'?1:0)||(x<y?-1:x>y?1:0));
const DECK={macro:'Rates, currency and growth',coal:'Coal',oil:'Oil and gas',metals:'Metals',agri:'Palm oil, grains and soy',konglo:'Tightly held shares'};
// the words a newcomer meets in a list and cannot look up in it
const ABOUT={macro:'The BI-Rate is the policy rate of Indonesia’s central bank. An equity risk premium is the extra return investors ask for holding shares rather than government bonds, and the country risk premium is what they add for Indonesia. A default spread is what they ask for the risk that a state does not pay.',
  coal:'The heat in coal is given in kilocalories a kilo, either in full (GAR) or less what its moisture uses up (NAR). HBA is the government’s reference price, and the royalty a miner pays the state rises with it. An IUP is an ordinary mining licence, a PKP2B an older contract with the state, and an IUPK the special licence that replaces that contract. DMO is the coal a miner must sell at home.',
  konglo:'When a large business group or a few holders own most of a company, the price follows them as much as the profits. These inputs say how much of today’s gap between price and value closes within a year. HSC is the exchange’s list of shares with highly concentrated ownership. The free float is the part that outside investors can trade, and the exchange raises its minimum in steps. OJK is the regulator.'};
const deckName=k=>{const t=asRecord(asRecord(asRecord(CV.drivers).decks)[k]).title;return DECK[k]||String(t||words(k)).replace(/\s*deck$/i,'');};
const deckOwner=o=>{const s=String(o||''),m=/^SECTOR_LEAD_(.+)$/.exec(s);if(m){const d=deskAt(m[1]);return d?[d.lead,`leads ${d.name}`]:null;}
  if(s==='DIRECTOR_RESEARCH')return[role('director').persona,'director of research'];const p=own(()=>persona(s))||(records(asRecord(CV.people).roster).find(x=>x.role===s)||{}).persona;return p?[p,/^MACRO/.test(s)?'macro desk':'']:null;};
const DSTAT={reviewed:['Set by the desk',''],seed:['First estimate, not yet reviewed','cv-due'],needs_source:['Source missing','cv-due']};
const dstat=s=>{const x=DSTAT[s]||[s?words(s):'Status not stated','cv-due'];return s==='reviewed'?'':`<span class="sub1 ${x[1]}">${esc(x[0])}</span>`;};   // said once above the table, and in a row only when it differs
const UNIT={'USD/t':'dollars a tonne','USD/oz':'dollars an ounce','USD/bbl':'dollars a barrel','USD/MMBtu':'dollars per million BTU','IDR/USD':'rupiah',rate:'% a year',index:'points',fraction:'%',months:'months'};
const isPct=u=>u==='rate'||u==='fraction'||u==='pct';
// yearly rates arrive in percent (5.75), single rates as a fraction (0.0812): bring both to percent
const inPct=v=>Object.values(asRecord(v.values)).concat(asRecord(v.spot).value).filter(validNumber).some(x=>Math.abs(x)>=1)?1:100;
const amount=(x,pc,k,d)=>!validNumber(x)?'—':pc?fmt(x*k,2)+'%':fmt(x,d);
const places1=v=>{const m=Math.max(0,...Object.values(asRecord(v.values)).concat(v.lt,asRecord(v.spot).value).filter(validNumber).map(Math.abs));return m<20?2:m<1000?1:0;};   // one row, one number of decimals
const inputYear=dk=>{const a=ymd(CV.drivers&&CV.drivers.asof)||[wibNow().getUTCFullYear(),12];return a[0]+(a[1]>=7?1:0);};
const inputAt=(v,y)=>{const o=asRecord(v.values);return validNumber(o[`FY${y}E`])?Number(o[`FY${y}E`]):validNumber(v.lt)?Number(v.lt):null;};
function deckHtml(k,dk,open){
  dk=asRecord(dk);const vars=Object.entries(asRecord(dk.variables)).filter(x=>isRecord(x[1])),sca=Object.entries(asRecord(dk.scalars)).filter(x=>isRecord(x[1])),tabs1=Object.values(asRecord(dk.tables)).filter(isRecord);
  if(!vars.length&&!sca.length&&!tabs1.length)return'';
  const y0=inputYear(),yrs=[...new Set(vars.flatMap(([,v])=>Object.keys(asRecord(v.values))).map(k1=>+(/^FY(\d{4})[AE]$/.exec(k1)||[])[1]).filter(y=>y>=y0-3&&y<=y0+2))].sort((a,b)=>a-b),real=(v,y)=>validNumber(asRecord(v.values)[`FY${y}A`]),who1=deckOwner(dk.owner),src=Object.values(asRecord(dk.sources)).filter(isRecord);
  const used=allInds().filter(i=>asArray(i.decks).includes(k)).length,n=vars.length+sca.length+tabs1.length;
  const gap=v=>{const t=inputAt(v,y0),s=asRecord(v.spot).value;if(!validNumber(t)||!validNumber(s)||!t)return null;const pc=isPct(v.unit);return pc?{v:(s-t)*inPct(v),t:' points'}:{v:(s/t-1)*100,t:'%'};};
  const varTable=vars.length?`<div class="scroll"><table class="cv-vars"><thead><tr><th>Input</th>${yrs.map(y=>`<th class="num ${y===y0?'':'hide-s'}${y<y0-1?' cv-h3':''}">${y}${vars.some(([,v])=>real(v,y))?'':'<span class="cv-e"> est.</span>'}</th>`).join('')}<th class="num hide-s">Long run</th><th class="num">Latest level</th><th class="num hide-s">Against ${y0} input</th></tr></thead><tbody>${vars.map(([key,v])=>{const pc=isPct(v.unit),kk=pc?inPct(v):1,s=asRecord(v.spot),g=gap(v),dp=places1(v);
    return `<tr><td><span class="nm">${esc(inputLabel(v.label||words(key)))}</span><span class="sub1">${esc(UNIT[v.unit]||v.unit||'')}</span>${dstat(v.status)}</td>${yrs.map(y=>{const x=asRecord(v.values)[`FY${y}${real(v,y)?'A':'E'}`];return `<td class="num ${y===y0?'':'hide-s'}${y<y0-1?' cv-h3':''} ${!real(v,y)&&validNumber(x)?'cv-e':''}">${validNumber(x)?esc(amount(x,pc,kk,dp)):'<span class="muted">—</span>'}</td>`;}).join('')}
      <td class="num hide-s ${validNumber(v.lt)?'cv-e':''}">${validNumber(v.lt)?esc(amount(v.lt,pc,kk,dp)):'<span class="muted">—</span>'}</td><td class="num">${validNumber(s.value)?`${esc(amount(s.value,pc,kk,dp))}<span class="sub1">${esc(dayShort(s.asof))}</span>`:'<span class="muted">—</span>'}</td><td class="num hide-s">${g?esc(signed(g.v,1,g.t)):'<span class="muted">—</span>'}</td></tr>`;}).join('')}</tbody></table></div>`:'';
  const whole=sca.every(([,v])=>!isPct(v.unit)||!validNumber(v.value)||Number.isInteger(Math.round(v.value*1e6)/1e4));   // one list, one number of decimals
  const scaTable=sca.length?`<div class="cv-one1"${vars.length?'':' style="border-top:0;padding-top:0"'}>${sca.map(([key,v])=>{const pc=isPct(v.unit);
    return `<div><span>${esc(inputLabel(v.label||words(key)))}${dstat(v.status)}</span><span class="num">${validNumber(v.value)?esc(pc?fmt(v.value*100,whole?0:2)+'%':`${fmt(v.value,Number.isInteger(Number(v.value))?0:2)} ${UNIT[v.unit]||v.unit||''}`):'<span class="muted">—</span>'}<span class="sub1">${ymd(v.asof)?esc(day(v.asof)):''}</span></span></div>`;}).join('')}</div>`:'';
  const stepTable=tabs1.length?`<div class="scroll"><table style="border-top:1px solid var(--hair)"><thead><tr><th style="white-space:normal">Rates that rise with the price</th><th style="white-space:normal">Rate, by the reference price in dollars a tonne</th></tr></thead><tbody>${tabs1.map(t=>{const r=asArray(t.rows).filter(x=>Array.isArray(x)&&validNumber(x[0])&&validNumber(x[1]));
    return `<tr><td>${esc(inputLabel(t.label||'Rate'))}${dstat(t.status)}</td><td class="num" style="text-align:left;white-space:normal">${r.length?esc(r.map((x,i)=>i===0&&!Number(x[0])?`${fmt(x[1]*100,1)}%${r[1]?` below $${fmt0(r[1][0])}`:''}`:`${fmt(x[1]*100,1)}% from $${fmt0(x[0])}`).join(', ')):'<span class="muted">—</span>'}</td></tr>`;}).join('')}</tbody></table></div>`:'';
  const bad=[...vars,...sca].map(x=>x[1].status).concat(tabs1.map(x=>x.status)).filter(s=>s!=='reviewed'),miss=bad.filter(s=>s==='needs_source').length,first=bad.filter(s=>s==='seed').length;
  const stand1=!bad.length?`${plural(n,'input')}, all set by the desk`:`${plural(n,'input')}${miss?`, ${fmt0(miss)} with the source missing`:''}${first?`, ${fmt0(first)} still a first estimate`:''}`;
  return `<details class="panel cv-deck"${open?' open':''}><summary class="ptitle"><span>${esc(deckName(k))}</span><span class="muted cv-sm">${esc(stand1)}${used?`, used in ${esc(plural(used,'industry','industries'))}`:''}</span><span class="aux">${who1&&who1[0]?`<span style="display:inline-flex;gap:8px;align-items:center">${face(who1[0],24)}<span>${esc(who1[0])}${who1[1]?`<span class="hide-s">, ${esc(who1[1])}</span>`:''}</span></span>`:''}</span></summary>
    ${ABOUT[k]?`<p class="pnote" style="border-top:0;padding-top:2px;font-size:13.5px;color:var(--ink2);max-width:92ch">${esc(ABOUT[k])}</p>`:''}
    ${varTable}${scaTable}${stepTable}${src.length?`<details class="rsec" style="padding:9px 16px;border-bottom:0;border-top:1px solid var(--hair2)"><summary style="font-size:13px">${esc(plural(src.length,'source'))}</summary><ol class="cv-src">${src.map(s=>`<li>${/^https?:\/\//.test(s.url||'')?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(sourceName(s))}</a>`:esc(sourceName(s))}${ymd(s.published)?`, ${esc(day(s.published))}`:''}</li>`).join('')}</ol></details>`:''}</details>`;
}
// some pages answered the archive with a bot check or gave no title: name the publisher then
const sourceName=s=>{const n=String(s.title||'').trim();return n&&!/^(https?:|client challenge|just a moment|access denied|attention required|untitled|home$)/i.test(n)?n:String(s.publisher||'').replace(/^www\./,'')||'Source';};
const inputLabel=s=>upFirst(String(s||'').replace(/\s+—\s+/g,', ').replace(/\blog price\/value gap\b/,'gap between price and value').replace(/\(negative = re-expands\)/,'(negative: the gap widens)').replace(/^regime scenario probability, (\w+) case$/i,'Probability of the $1 case').replace(/^added to every scenario's closing share for an HSC-listed name$/i,'Added in every case when the company is on the HSC list').replace(/\bfalls inside the window\b/,'is near').replace(/(\w)'(\w)/g,'$1’$2').replace(/\bHBA band\b/g,'reference price').replace(/\bIDR per USD\b/,'Rupiah for one US dollar').replace(/^Harga Batubara Acuan \(government reference price\)/,'Government reference price for coal (HBA)').replace(/\((IDR|Damodaran)\)/g,'').replace(/\s{2,}/g,' ').replace(/^House pre-tax corporate debt spread over the risk-free$/,'Extra interest a company pays over government bonds, before tax').replace(/\bthe risk-free\b/,'government bonds').replace(/escalates USD prices and costs after the deck years/,'for dollar prices after the years above').replace(/escalates IDR prices and costs after the deck years/,'for rupiah prices after the years above').trim());
function driftFigure(drv){                        // how far the market stands from what the desks wrote down
  const y=inputYear(),all=[];Object.entries(asRecord(drv.decks)).forEach(([k,dk])=>Object.entries(asRecord(asRecord(dk).variables)).forEach(([key,v])=>{if(!isRecord(v)||isPct(v.unit)||v.unit==='index')return;const t=inputAt(v,y),s=asRecord(v.spot);if(validNumber(asRecord(v.values)[`FY${y}E`])&&t&&validNumber(s.value))all.push({l:inputLabel(v.label||words(key)),v:(s.value/t-1)*100,d:s.asof});}));
  return{y,all:all.sort((a,b)=>b.v-a.v)};
}
async function pageDrivers(my){
  const lead='Change one input and every model that reads it is valued again. These are the prices, rates and growth figures the desks share, and the Excel model behind each industry.';
  if(!await begin(my,'drivers','Models and inputs',lead))return;
  const mods=allInds().filter(i=>Number(i.universe)>0),n=mods.filter(bookOf).length,usedIn=k=>mods.filter(i=>Number(asRecord(i.methods)[k])>0).length;
  put(my,frame('drivers','Models and inputs',lead,`<div class="cv-in">${wait('Loading the inputs…')}</div>
    <section class="section"><div class="shead"><h2>One model for each industry</h2><p>Each industry is valued in the way that suits it, with two or more methods weighed against each other. ${fmt0(n)} of ${fmt0(mods.length)} industries have an Excel model to download, with the inputs, a comparison of the companies and a sheet for each. A model appears with the first report in its industry.</p></div>
      ${allDesks().map((d,i)=>{const a=mods.filter(x=>x.desk===d.desk),x=a.filter(bookOf).length;return a.length?`<details class="panel cv-deck"${i===0?' open':''}><summary class="ptitle"><span>${esc(d.name||words(d.desk))}</span><span class="muted cv-sm">${esc(plural(a.length,'industry','industries'))}, ${esc(plural(x,'Excel model'))}</span><span class="aux"><span style="display:inline-flex;gap:8px;align-items:center">${face(d.lead,24)}<span>${esc(d.lead||'')}</span></span></span></summary><div class="scroll"><table class="cv-t"><thead><tr><th>Industry</th><th class="hide-s">How a company is valued</th><th class="num">Reports</th><th class="hide-s cv-h2">Inputs it reads</th><th>Model</th></tr></thead><tbody>${industryRows(a,{decks:true})}</tbody></table></div></details>`:'';}).join('')}</section>
    <section class="section"><div class="shead"><h2>What the methods mean</h2></div><dl class="gloss">${[...new Set(mods.flatMap(i=>Object.keys(asRecord(i.methods))))].sort((a,b)=>usedIn(b)-usedIn(a)||sum(mods,i=>asRecord(i.methods)[b])-sum(mods,i=>asRecord(i.methods)[a])).map(k=>`<div><dt>${esc(upFirst(methodName(k)))}</dt><dd>${esc(METHOD[k]?METHOD[k][1]:'')} <span class="muted">Used in ${esc(plural(usedIn(k),'industry','industries'))}.</span></dd></div>`).join('')}</dl></section>`));
  const drv=await loadDrivers(),host=inside('.cv-in');if(!live(my)||!host)return;
  if(!drv){host.innerHTML=wait('The inputs cannot be read right now. The models below still open.');return;}
  const keys=Object.keys(asRecord(drv.decks)).sort((a,b)=>(a==='macro'?-1:b==='macro'?1:0)||sum(allInds(),i=>asArray(i.decks).includes(b))-sum(allInds(),i=>asArray(i.decks).includes(a))),f=driftFigure(drv),far=f.all.filter(x=>Math.abs(x.v)>10).length,z=dayMs(drv.asof),old=f.all.filter(x=>z!=null&&dayMs(x.d)!=null&&z-dayMs(x.d)>31*864e5);
  const m=Math.max(10,...f.all.map(x=>Math.abs(x.v))),step=niceStep(m/2),hi=Math.ceil(m/step-1e-9)*step,X=v=>((v+hi)/(2*hi)*100).toFixed(2),ticks=[];for(let x=-hi;x<=hi+1e-6;x+=step)ticks.push(Math.abs(x)<1e-6?0:x);
  host.innerHTML=`${f.all.length?`<section class="cv-one"><div class="shead"><h2>Where the inputs and the market differ</h2><p>${far?`${fmt0(far)} of ${fmt0(f.all.length)} prices ${far===1?'stands':'stand'} more than 10% away from what the desks assume for ${f.y}.`:`Every price stands within 10% of what the desks assume for ${f.y}.`} A target rests on the input, not on today’s price, until the desk reviews it.</p></div>
      <div class="panel"><div class="ptitle">Latest market price against the ${f.y} input, in percent<span class="aux cv-lg"><span><i style="width:2px;height:12px;background:var(--agent-mark);vertical-align:-2px"></i>The desk’s input</span><span><i style="width:10px;height:10px;border-radius:50%;background:var(--ink);vertical-align:-1px"></i>The market</span></span></div><div class="pbody"><div class="cv-mv">${f.all.map(x=>`<span>${esc(x.l)} <span class="muted" style="font-size:12.5px;white-space:nowrap">${esc(dayShort(x.d))}</span></span><span class="cv-ln" aria-hidden="true">${ticks.map(t=>t?`<u style="left:${X(t)}%"></u>`:'').join('')}<b style="left:50%"></b><s style="left:${X(Math.min(0,x.v))}%;width:${(Math.abs(x.v)/(2*hi)*100).toFixed(2)}%"></s><i style="left:${X(x.v)}%"></i></span><span class="num">${esc(signed(x.v,0,'%'))}</span>`).join('')}<span></span><span class="cv-ax">${ticks.map(t=>`<span style="left:${X(t)}%">${t?esc(signed(t,0,'%')):'input'}</span>`).join('')}</span><span></span></div></div><p class="pnote">The date beside each name is the date of its market price.${old.length?` ${old.length===1?'One of them is':`${fmt0(old.length)} of them are`} more than a month old, so the gap may be different by now.`:''}</p></div></section>`:''}
    <section class="section"><div class="shead"><h2>The inputs</h2><p>Pink marks the desk’s own estimate for a year still to come or not yet closed. Beside it stands the latest market price, with its date.</p></div>${keys.map(k=>deckHtml(k,asRecord(drv.decks)[k],k==='macro')).join('')||wait('The inputs appear here with the next update.')}</section>`;
}

/* ---- how it works ---- */
async function pageMethod(my){
  if(!await begin(my,'method','How it works'))return;
  const t=totals(),w=bands(),c=asRecord(CV.index.ratings),D=role('director').persona||'The director of research',R=role('red_team').persona||'A reviewer',Q=role('qc').persona||'A quality checker',N=role('news_desk').persona||'The news desk';
  const step=(who1,h,x)=>`<li>${who1?face(who1,40):'<span class="face" style="--fs:40px;background:none"></span>'}<div><b>${esc(h)}</b><p>${esc(x)}</p></div></li>`,leads=allDesks();
  put(my,frame('method','How it works',`The aim is a full report on every company listed in Jakarta. So far ${fmt0(t.published)} of ${fmt0(t.universe)} ${isAre(t.published)} published. One agent writes the report, another attacks it, a third checks it, and the lead of the desk signs it.`,`
    <div class="dgrid wide-l cv-one">
      <section><div class="shead"><h2>From filing to published report</h2></div><ol class="steps">
        ${step(D,'Pick the company',`${D} works through a queue, one industry at a time. Code collects the company’s accounts, filings and share prices into one file.`)}
        ${step('Analyst','Write the report','An analyst on the sector’s desk writes it. The analyst never types a financial figure: code works each one out from the reported accounts. Every fact about the business carries a quote that a script must find in the stored source.')}
        ${step(R,'Attack it',`${R} looks for the missing bull case, the missing bear case, weak evidence, the wrong valuation method, and caution without a reason. The analyst must answer every serious point in writing, and the report prints both sides.`)}
        ${step(Q,'Check it',`${Q} works out the key figures again from the filings and tests the view for bias in both directions. A failed check sends the report back, and a third failure puts it on hold.`)}
        ${step(leads[0]&&leads[0].lead,'Sign it off',`The lead of the desk${leads[0]&&leads[0].lead?`, ${leads[0].lead} for ${leads[0].name},`:''} signs the report or sends it back. Code then checks the evidence, the model and the record of the review one last time before anything is published.`)}
        ${step(N,'Keep it up to date',`${N} reads the news and sends a report back to its desk when something important happens. New results, a large move in the share price or a changed input do the same, and in time every report is written afresh.`)}
      </ol></section>
      <div class="col">
        <section><div class="shead"><h2>What the ratings mean</h2><p>The return the desk expects over 12 months, dividends included.</p></div><div class="panel"><table class="cv-t"><thead><tr><th>Rating</th><th>Expected return</th><th class="num">Companies now</th></tr></thead><tbody>${RATES.map(k=>`<tr><td>${rateTag(k)}</td><td class="num" style="text-align:left">${esc(w[k]||'—')}</td><td class="num"><a href="#coverage/screener?rating=${k}">${fmt0(c[k]||0)}</a></td></tr>`).join('')}<tr><td>${rateTag('')}</td><td class="muted">Suspended, or too little data</td><td class="num"><a href="#coverage/screener?rating=NOT_RATED">${fmt0(c['NOT RATED']||0)}</a></td></tr></tbody></table></div></section>
        <section style="margin-top:20px"><div class="shead"><h2>What the desks may not use</h2></div><ul class="rlist"><li>Ratings, target prices or forecasts from banks and brokers, at any step.</li><li>General knowledge as evidence. Where it helps the reader it is printed as unverified background.</li><li>The fund’s own positions. South Research never sees them, so no report can be written to suit what the fund already owns.</li></ul></section>
      </div>
    </div>
    <section class="section"><div class="shead"><h2>How a target is made</h2></div><dl class="gloss">
      <div><dt>The most likely outcome</dt><dd>The estimate is the most probable path on the evidence, above or below the market. It is never made cautious for safety’s sake.</dd></div>
      <div><dt>Three scenarios</dt><dd>The target is the 12-month value of a bad, a middle and a good case, each weighted by its probability.</dd></div>
      <div><dt>More than one method</dt><dd>Each industry has a main method that suits its business and at least one more as a cross-check, each with a fixed weight.</dd></div>
      <div><dt>The same inputs for everyone</dt><dd>Oil has one price in the whole division. Change it, and every company that depends on it is valued again. <a href="#coverage/drivers">Models and inputs</a> shows them all.</dd></div>
      <div><dt>Thin trading</dt><dd>A share that is hard to sell gets a lower target, because its holder may not get out at the quoted price.</dd></div>
      <div><dt>Tightly held shares</dt><dd>When a business group or a few holders own most of a company, the price can stay far from its value. The target then keeps the part of today’s gap that should last a year.</dd></div>
      <div><dt>The right industry</dt><dd>Industries follow the exchange’s own classification, except where a company’s business is heading elsewhere.</dd></div>
      <div><dt>The score</dt><dd>The <a href="#coverage">overview</a> sets every rating that still stands against the Jakarta index over the same days, the bad calls included.</dd></div>
      <div><dt>What the fund does with it</dt><dd>A buy on a share the fund could own becomes an idea for the trading desk. It still has to pass the <a href="#desk/how">fund’s own review</a> before any money moves.</dd></div></dl></section>
    ${leads.length?`<section class="section"><div class="shead"><h2>Who signs for each sector</h2></div><div class="cv-leads">${leads.map(d=>`<a href="#coverage/desk/${encodeURIComponent(d.desk)}">${face(d.lead,40)}<span><b>${esc(d.lead)}</b><span class="sub1">${esc(d.name||words(d.desk))}</span></span></a>`).join('')}</div></section>`:''}
    ${CV.index.disclaimer?`<p class="small muted" style="margin-top:28px;max-width:92ch">${esc(String(CV.index.disclaimer).replace(/(\w)'(\w)/g,'$1’$2'))}</p>`:''}`));
}
async function summaryPanel(){}

/* ================================================================== the report on one company
   One document, two views. Paper: A4 sheets laid out by a4.js, the default on a wide screen and what prints. Reading: a
   web page, the default on a small one. Both are built from the same pieces, so a figure cannot differ between them.
   Every top-level name starts with rp, every class with cr-, every id a footnote can lead to with cv-. */
const rpKEY='reportView';
const rpA4=()=>(typeof window!=='undefined'&&window.SixSouthA4)||null;
const rpRates={BUY:'Buy',ADD:'Add',HOLD:'Hold',REDUCE:'Reduce',SELL:'Sell'};
const rpRate=r=>rpRates[r]||'Not rated';
const rpTone=r=>({BUY:'up',ADD:'up',REDUCE:'down',SELL:'down'}[r]||'');
const rpRp=v=>money(v,'IDR');
const rpN=v=>validNumber(v)?Number(v):null;
const rpTry=(f,or)=>{try{return f();}catch(e){if(typeof console!=='undefined')console.error(e);return or;}};      // one broken part of the feed costs that part, not the report
const rpCap=s=>{const t=String(s||'').trim();return t?t[0].toUpperCase()+t.slice(1):'';};
const rpLow=s=>{const t=String(s||'').trim();return /^[A-Z][a-z]/.test(t)&&!/^(Newcastle|Brent|Indonesia|China|Jakarta|Java|Bank|Malaysia)/.test(t)?t[0].toLowerCase()+t.slice(1):t;};
const rpYear=p=>{const m=/^FY(\d{4})([AE]?)$/.exec(String(p));return m?m[1]+(m[2]==='E'?'E':''):String(p).replace(/^FY/,'');};
const rpEst=p=>/E$/.test(String(p));
/* The feeds hold 2026-11-30, 2026-11, 2026/11/30, "2 December 2026", "February 2027", 2026Q4, 2027-H1, mail dates and plain words.
   rpWhen finds the date in it: [last day it can mean, how it is written, the matched text]. */
function rpWhen(s){
  const t=String(s||'').replace(/[\u2010-\u2015]/g,'-').replace(/\s+/g,' ').trim(),z=n=>String(n).padStart(2,'0'),mon=w=>MONTHS.indexOf(w)+1,end=(y,n)=>new Date(Date.UTC(+y,n,0)).toISOString().slice(0,10);let m,k;
  if((m=/\b(20\d\d)[-\/](\d{1,2})[-\/](\d{1,2})(?!\d)/.exec(t))&&ymd(k=`${m[1]}-${z(m[2])}-${z(m[3])}`))return [k,day(k),m[0]];
  if((m=/\b(\d{1,2}) ([A-Z][a-z]{2})[a-z]* (20\d\d)\b/.exec(t))&&mon(m[2]))return [k=`${m[3]}-${z(mon(m[2]))}-${z(m[1])}`,day(k),m[0]];
  if((m=/\b([A-Z][a-z]{2})[a-z]*-([A-Z][a-z]{2})[a-z]* (20\d\d)\b/.exec(t))&&mon(m[1])&&mon(m[2]))return [end(m[3],mon(m[2])),`${m[1]} to ${m[2]} ${m[3]}`,m[0]];
  if((m=/\b([A-Z][a-z]{2})[a-z]* (20\d\d)\b/.exec(t))&&mon(m[1]))return [end(m[2],mon(m[1])),`${m[1]} ${m[2]}`,m[0]];
  if((m=/\b(20\d\d)-?([QH])([1-4])\b/.exec(t))||(m=/\b([QH])([1-4])[- ]?(20\d\d)\b/.exec(t))||(m=/\b([1-4])([QH])[- ]?(20\d\d)\b/.exec(t))){const p=m.slice(1).join(' '),q=/Q/.test(p),y=/20\d\d/.exec(p)[0],n=+/\b[1-4]\b/.exec(p)[0];if(q||n<3)return [end(y,n*(q?3:6)),q?`Q${n} ${y}`:`${n===1?'first':'second'} half of ${y}`,m[0]];}
  if((m=/\b(20\d\d)-(0[1-9]|1[0-2])\b/.exec(t)))return [end(m[1],+m[2]),`${MONTHS[+m[2]-1]} ${m[1]}`,m[0]];
  if((m=/\b(first|second) half (?:of )?(20\d\d)\b/i.exec(t)))return [end(m[2],/first/i.test(m[1])?6:12),`${m[1].toLowerCase()} half of ${m[2]}`,m[0]];
  if((m=/\b(?:FY)?(20\d\d)\b/.exec(t)))return [m[1]+'-12-31',m[1],m[0]];return null;
}
const rpDay=s=>{
  const t=String(s||'').replace(/[\u2010-\u2015]/g,'-').replace(/\s+/g,' ').trim(),w=rpWhen(t);if(/\d:\d/.test(t)&&/\d{4}/.test(t)&&/[A-Za-z]{3}/.test(t)&&Number.isFinite(Date.parse(t)))return longDate(Date.parse(t));
  if(!w)return /^[A-Z][a-z]{2},? (?:\d\d [A-Z][a-z]?|[A-Z][a-z]{2} \d\d)$/.test(t)?'':rpCap(t);      // a mail date the feed has cut off says nothing
  const a=t.indexOf(w[2]),x=t.slice(0,a),y=t.slice(a+w[2].length);return rpCap(/^(?:T[\d:.+Z-]*)?$/.test(y)?x+w[1]:x+w[1]+y).replace(/\b([Ee])nd-(?=[A-Z])/,'$1nd of ');
};
const rpIso=s=>{const w=rpWhen(s);return w?w[0]:null;};
const rpByDate=(a,b)=>(rpIso(a.date)||'9').localeCompare(rpIso(b.date)||'9');      // what has no date comes last
const rpToday=()=>wibNow().toISOString().slice(0,10);
const rpWeb=u=>/^https?:\/\//i.test(String(u||''));
const rpSite=u=>{const m=/^https?:\/\/(?:www\.)?([^\/?#]+)/i.exec(String(u||''));return m?m[1]:'';};
const rpSpan=y=>{const n=rpN(y);if(!(n>0))return'';return n<2?`${Math.round(n*12)} months`:`${fmt(n,n%1?1:0)} years`;};

/* ------------------------------------------------------------------ words: machine keys and house codes become English */
const rpGuides={VAL_BANKS:'bank valuation guide',VAL_COMMODITY_CYCLICAL:'commodity valuation guide',VAL_COMPOUNDER_QUALITY:'quality growth valuation guide',VAL_COMPOUNDER:'quality growth valuation guide',
  VAL_PROPERTY_DEVELOPER:'property valuation guide',VAL_INFRA_TOWERS_TELCO:'infrastructure valuation guide',VAL_HOLDCO_DISCOUNT:'holding company valuation guide',VAL_KONGLO_REGIME:'group premium guide',VAL_KONGLO:'group premium guide',
  EARNINGS_QUALITY_FLAGS:'earnings quality checks',MOST_LIKELY_BASE_CASE:'rule that a base case is the most likely one',PASS_REDUCED:'approval at a reduced size',MACRO_FX:'currency desk',MACRO_GLOBAL:'global macro desk',COVERAGE_QC:'quality check'};
const rpTopics={missing_bull_case:'The case for a higher value',missing_bear_case:'The case for a lower value',assumption_realism:'Realistic inputs',evidence_and_citations:'Evidence and sources',
  valuation_method_fit:'Choice of valuation method',bias_and_tone:'Bias and tone',consistency_with_sector_deck:'Agreement with the desk\u2019s inputs',conservatism_audit:'Undue caution',calibration:'Fit with the last reported year',
  bridge:'From company value to share value',scenarios:'Scenarios',unjustified_optimism:'Unjustified optimism',unjustified_conservatism:'Unjustified caution',text_vs_numbers:'Text against numbers',text_versus_numbers:'Text against numbers',
  text_numbers:'Text against numbers',text_vs_model:'Text against model',cross_check:'Cross-checks',restatement:'Restated figures',valuation_mechanics:'Valuation arithmetic',earnings_quality:'Earnings quality',
  prior_target_reconciliation:'Change from the earlier target',governance:'Governance',post_bs_review:'Events after the balance sheet',cost_of_capital:'Cost of capital',facts:'Facts',length:'Length',text:'Text',evidence:'Evidence and sources',assumptions:'Inputs'};
const rpTopic=k=>rpTopics[k]||(k?words(k):'General');
const rpKnown={'val.wacc':'cost of capital','val.coe':'cost of equity','val.g':'terminal growth','m.usd_idr':'rupiah rate','nwc_pct':'working capital','tp_final':'published target',dcf_life:'cash flow value to the end of life',
  dcf_fcff:'cash flow value',ev_ebitda:'EV/EBITDA',div_yield:'dividend yield',justified_pbv:'justified P/B',pbv:'P/B',pe:'P/E'};
function rpKeys(d){                               // every key the document itself puts a label to
  const o=Object.assign({},rpKnown),T=asRecord(d.tables),add=(k,l)=>{if(k&&l&&!o[k])o[k]=String(l);};
  records(d.assumptions).forEach(a=>add(a.key,a.label));
  [T.fin_summary,T.kpis,...Object.values(asRecord(asRecord(d.appendix).sections))].forEach(s=>records(s).forEach(r=>add(r.key,r.label)));
  records(T.valuation).forEach(v=>add(v.method,v.label));
  return o;
}
function rpCaps(m){
  if(rpGuides[m])return rpGuides[m];
  const i=records(CV.index&&CV.index.industries).find(x=>x.code===m);if(i&&i.name)return lower(i.name);
  if(/^SECTOR_LEAD/.test(m))return 'sector lead';
  return m.replace(/_/g,' ').toLowerCase();
}
const rpRoots='weights|valuation|calibration|drift|konglo|scenarios?|restatement|market|params|model|rev|mkt|val|coc|compress|coal|agri|oil|metals|macro|horizon|royalty|direction|investable|hsc|capex|inputs|lines|methods|coverage|bridge';
const rpWord={coe:'cost of equity',wacc:'cost of capital',cti:'cost to income',kd_pre_tax:'cost of debt before tax',bs_date:'balance sheet date',mcap_idr:'market value',mcap_rep:'market value',mcap:'market value',tp:'target',tp_final:'published target',tp_base:'base value',tp_weighted:'weighted value',
  tr_pct:'expected return',v0:'value today',post_bs_review:'review of events after the balance sheet',adtv_3m_value_idr:'value traded a day',qc_justifications:'answers to the alarms',qc_justification:'answer to the alarm',np_parent:'net profit to parent',da:'depreciation',konglo:'group',hsc:'concentrated ownership',ok:'accepted',
  nwc:'working capital',bs_nwc:'working capital on the balance sheet',nwc_pct:'working capital in % of sales',scale_basis:'planned size',coe_premium:'extra premium in the cost of equity',cost_of_debt:'cost of debt',nii:'net interest income',noii:'other income of the bank'};
function rpKeyWord(m,C){
  m=String(m==null?'':m);const p=m.replace(/^[adm]\./,'').split('.').filter(Boolean),look=x=>rpLow(C&&C.keys&&C.keys[x]||rpWord[x]||'')||x.replace(/^bs_/,'').replace(/_+/g,' '),l=C&&C.keys&&(C.keys[m]||C.keys[p.join('.')]);if(l)return rpLow(l);
  const v=rpDriver(m)||(p.length>1?rpDriver(`d.${p[0]}.${p[1]}`):null);if(v)return rpLow(v.label);
  if(p.length>1&&/^(?:val|mkt|rev|params|inputs|lines|model|coc|m)$/.test(p[0]))p.shift();
  if(p.length===2){if(p[0]==='drift')return `drift in ${look(p[1])}`;if(p[0]==='calibration'||p[0]==='restatement')return `${p[0]} of ${look(p[1])}`;if(p[0]==='weights')return `${look(p[1])} weights`;}
  return p.map(look).join(' ');
}
const rpDotted=new RegExp(`\\b(?:[adm]|${rpRoots})\\.[a-z][a-z0-9._]*[a-z0-9]\\b`,'g');
const rpMethods={pe:'price to earnings',pbv:'price to book',ddm:'dividend discount',rnav:'net asset value',sotp:'sum of the parts',ev_ebitda:'EV to EBITDA',ev_sales:'EV to sales',dcf_fcff:'cash flow value',dcf_life:'cash flow value to the end of life',div_yield:'dividend yield',justified_pbv:'justified price to book',residual_income:'residual income'};
const rpDict=t=>t.replace(/\{\s*((?:['"\u2018][^'"\u2018\u2019]+['"\u2019]\s*:\s*-?[\d.]+\s*,?\s*)+)\}/g,(m,x)=>[...x.matchAll(/['"\u2018]([^'"\u2018\u2019]+)['"\u2019]\s*:\s*(-?[\d.]+)/g)].map(q=>`${rpMethods[q[1]]||q[1]} ${Number(q[2])>0&&Number(q[2])<=1?fmt(Number(q[2])*100,Number(q[2])*100%1?1:0)+'%':q[2]}`).join(', '));
const rpStar=t=>t.replace(/\b(a|val|drift|restatement|d|m)\.\*(?!\*)/g,(_,k)=>({a:'desk',val:'valuation',d:'outside',m:'macro'})[k]||k);      // "a.* inputs" means every input of the desk
// what the desk's checks print, in words: "model_fresh=true, engine_qc_blocking=[], facts=PASS, owed=[]"
const rpStatus=t=>t.replace(/\bmodel_fresh is (true|false)\b/g,(_,x)=>`the model is ${x==='true'?'up to':'out of'} date`)
  .replace(/\bmodel_fresh\b\s*[:=]?\s*(true|false)?\b/g,(_,x)=>`model ${x==='false'?'out of':'up to'} date`)
  .replace(/\bengine_qc_blocking\s*(?:[:=]\s*(?:\[\]|0|none)|empty)/g,'no alarm that blocks publication').replace(/\bengine_qc\b/g,'engine QC').replace(/\bblocking\s*[:=]?\s*(?:\[\]|(?<=[:=]\s*)0\b)/g,'no blocking alarm')
  .replace(/\bowed\s*(?:[:=]\s*(?:\[\]|0\b)|\[\])/g,'nothing left to answer').replace(/\b(facts|lint|check|gate|judge|QC)\s*[:=]\s*(PASS|FAIL)\b/g,'$1 $2')
  .replace(/\s*\((?:\[\]|\{\})\)/g,'').replace(/\b(is|are) (?:\[\]|\{\})/g,'$1 empty').replace(/\b(empty \w+) \[\]/g,'$1').replace(/(\w)`?\s*[:=]\s*`?(?:\[\]|\{\})/g,'$1: none').replace(/(\w) (?:\[\]|\{\})/g,'$1: none')
  .replace(/\bexplain --line (\w+)/g,'the engine\u2019s own breakdown of $1').replace(/(\w) --(?:stage|section|ticker|run|rating)\b/g,'$1').replace(/\bv(\d{1,2})-([A-Z]\d{1,3})\b/g,'version-$1 $2');
function rpClean(s,C){
  return rpDict(rpStatus(rpStar(String(s==null?'':s)).replace(/\r/g,'')))
    .replace(/\bT-(?:INDO|GLOBAL)-([A-Z0-9]+)-\d+\b/g,'the fund\u2019s case on $1')
    .replace(/\b([A-Z][A-Z0-9]{1,5})\.(?:JK|HK)\b/g,'$1')
    .replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b(\s+(?:method\s+)?card\b)?/g,m=>rpCaps(m.replace(/\s+(?:method\s+)?card$/,'')))
    .replace(/(?:the valuation engine\s+)?(?<![\w\/])_[a-z]+(?:_[a-z]+)*\b(?:\s*\(the valuation engine\))?/g,'the valuation engine')
    .replace(/(?<![\w\/])[A-Z][a-z]+(?:_[a-z0-9]{2,})+\b/g,m=>rpCap(rpKeyWord(m.toLowerCase(),C)))         // "Capex_pct rebuilt at \u2026": a key that begins a sentence
    .replace(/\s(?=[\w-]*\d)(?=[\w-]*[a-z])(?=[\w-]*[A-Z])(?:1[\w-]{32}|(?=[\w-]*_)[\w-]{25,})(?![\w\/-])/g,'')          // the id or name of a stored file says nothing to a reader; "more-than-80-million-MT-per-annum" does
    .replace(/\b[a-z][a-z0-9]*(?:\.[a-z0-9_]+)*_[a-z0-9_.]*[a-z0-9]\b/g,m=>rpKeyWord(m,C))
    .replace(rpDotted,m=>rpKeyWord(m,C))
    .replace(/(^|[^\w\/-])(?:DATE )?(20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))\b(?![\w\/-])/g,(m,a,x)=>a+day(x))
    .replace(/\bfrontmatter\b/g,'front page').replace(/\bFrontmatter\b/g,'Front page').replace(/\basof\b/g,'date').replace(/\blint\b/g,'text check').replace(/\bLint\b/g,'Text check')
    .replace(/\bnull\b/g,'empty').replace(/\bundefined\b/g,'not defined').replace(/\bNaN\b/g,'no number').replace(/\bjudged KILL\b/g,'rejected by the Judge').replace(/\bKILL\b/g,'rejection').replace(/\bINDO\b/g,'Indonesian').replace(/\bGLOBAL\b/g,'global').replace(/\bBLOCK\b/g,'block').replace(/\bWARN(?:ING)?\b/g,'warning').replace(/\^JKSE\b/g,'the Jakarta index')
    .replace(/\b[Tt]he owner['\u2019]s V[45](?:\.\d+)? (?:directive|policy|rule)\b/g,'the house rule').replace(/\b[Oo]wner V[45](?:\.\d+)? (?:directive|policy|rule)\b/g,'House rule').replace(/\bV[45]\.\d,?\s*/g,'')
    .replace(/\bdeck\.([a-z]+)\.(\w+?)(?:\.(?:(FY\d{4}[AE]?)|spot))?\b(?!\.)/g,(m,a,b,y)=>{const v=rpDriver(`d.${a}.${b}`);return v?`${rpLow(v.label)}${y?' '+rpYear(y):''}`:m.replace(/[._]/g,' ');})
    .replace(/(^|[\s(=~\/*])-(?=\d)/g,'$1'+MINUS).replace(/\bpp\b/g,'points').replace(/(\d)pp\b/g,'$1 points')
    .replace(/\s*(?:\u2192|->)\s*/g,' to ').replace(/([^\s\-]) - (?=\S)/g,'$1 \u2013 ').replace(/\s+\u00b7\s+/g,', ')
    .replace(/(^|[\s(\[\u2014*])"(?=\S)/g,'$1\u201c').replace(/"/g,'\u201d').replace(/(^|[\s(\[\u2014\u201c*])'(?=\S)/g,'$1\u2018').replace(/'/g,'\u2019');
}
/* "[S3, S4 p.12]" becomes one small link per source, with a comma between them and between neighbours. A mark without a
   source of this report ("[model]", "[house coal deck]") names where in the house the figure comes from. */
function rpCite(x,C){
  const at=x.search(/S\d/),lead=x.slice(0,Math.max(0,at));
  if(/[a-z]{3}/i.test(lead))return rpMark(x);       // "[group register S3]" is a source of the register, not of this report
  const seen=new Set(),out=[];
  x.slice(at).replace(/S(\d{1,3})((?:(?!S\d)[\s\S])*)/g,(_,n,rest)=>{
    const id='S'+n,src=C.sources[id],r=rest.replace(/^[\s,;:\/]+|[\s,;:\/]+$/g,'').replace(/^(pp?)\.\s*/,'$1. ');
    const key=id+'|'+r;if(seen.has(key))return'';seen.add(key);
    if(isRecord(src)&&C.cited)C.cited.push(id);
    const t=isRecord(src)&&src.title?` title="${esc(src.title)}"`:'';
    out.push((isRecord(src)?`<a href="#${C.id('src-'+id)}"${t}>${id}</a>`:id)+(r?` ${esc(rpClean(r,C))}`:''));return'';});
  const h=out.join(', ');return h?`<sup class="cr-fn${h.replace(/<[^>]*>/g,'').length>34?' cr-long':''}">${h}</sup>`:'';
}
function rpMark(x){
  const t=String(x).trim();
  const w=/konglo|group reg|registry/i.test(t)?'group register':/^(model|engine)\b/i.test(t)?'model':/deck|macro|config|brief|library|industry table|^house/i.test(t)?'house inputs':/^VAL_|_FLAGS$/.test(t)?rpCaps(t):null;
  return w?`<sup class="cr-fn">${esc(w)}</sup>`:null;
}
function rpInline(t,C){
  const kept=[],hold=h=>{kept.push(h);return `\u0001${kept.length-1}\u0002`;};
  let s=String(t==null?'':t).replace(/[\u0001\u0002]/g,'').replace(/\s*\n\s*/g,' ');
  s=s.replace(/(?:\s*\[{1,2}[^\[\]]*\bS\d{1,3}\b[^\[\]]*\]{1,2})+/g,m=>hold(rpCite(m.replace(/^\s*\[+|\]+$/g,'').replace(/\]+\s*\[+/g,', '),C)));
  s=s.replace(/\s*\[([^\[\]]{1,70})\]/g,(all,x)=>{const h=rpMark(x);return h?hold(h):all;});
  s=s.replace(/\bS(\d{1,3})\b(?!\s*(?:20\d\d|FY|['\u2019]))/g,(m,n)=>isRecord(C.sources[m])?hold(`<a class="cr-s" href="#${C.id('src-'+m)}">${m}</a>`):m);
  s=esc(rpClean(s,C)).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[\s(\u201c\u2018\u2014])\*([^*\s][^*]*)\*(?=[\s).,;:\u201d\u2019!?\u2014]|$)/g,'$1<em>$2</em>').replace(/`([^`]*)`/g,'$1');
  return s.replace(/\u0001(\d+)\u0002/g,(_,i)=>kept[+i]);
}
const rpPlain=(t,C)=>rpClean(rpStar(String(t==null?'':t)).replace(/\s*\[{1,2}[^\[\]]+\]{1,2}/g,'').replace(/[*`]/g,'').replace(/\s*\n\s*/g,' '),C).trim();
const rpCut=(t,n)=>{if(t.length<=n)return t;const c=t.slice(0,n),i=c.lastIndexOf(' ');return c.slice(0,i>n*.6?i:n).replace(/[\s,;:.]+$/,'')+'\u2026';};

/* ------------------------------------------------------------------ numbers */
const rpDriver=k=>{const m=/^d\.([a-z]+)\.(\w+)$/.exec(k)||(/^m\.(\w+)$/.test(k)?[k,'macro',k.slice(2)]:null);if(!m)return null;
  const v=asRecord(asRecord(asRecord(asRecord(CV.drivers).decks)[m[1]]).variables)[m[2]];return isRecord(v)?v:null;};
function rpDec(unit,vals,C){                      // one number of decimals for a whole row
  const top=Math.max(0,...vals.filter(validNumber).map(v=>Math.abs(Number(v))));
  if(unit==='pct')return top*100>=1000?0:1;if(unit==='x')return top>=100?0:1;if(unit==='ratio')return top>=100?0:top>=20?1:2;if(unit==='count')return 0;
  if(!top)return 0;
  if(unit==='ps'&&C.ccy!=='IDR')return top>=10?2:top>=.1?3:top>=.01?4:5;
  return top>=100?0:top>=10?1:top>=1?2:3;
}
const rpOdds=p=>validNumber(p)&&Number(p)>0?`${fmt(Number(p)*100,0)}% likely`:'';
const rpFig=(v,unit,dec)=>!validNumber(v)?'\u2014':unit!=='pct'&&unit!=='x'&&Number(v)===0?'0':unit==='pct'?fmt(Number(v)*100,dec)+'%':fmt(v,dec)+(unit==='x'?'x':'');
function rpValue(v,unit,C){return rpFig(v,unit,rpDec(unit,[v],C));}
// What a unit of output is, proven from the model's own rows and never guessed: the benchmark row follows one outside price, which
// names the unit, and volume times selling price has to give the revenue, which tells thousands from millions.
const rpPerUnit=new Set(['benchmark','asp','unit_cost','ebitda_per_unit','cash_cost_money_per_unit']);
function rpMarket(C){
  if(C.mk)return C.mk;const out=C.mk={price:'',vol:''},S=asRecord(asRecord(C.d.appendix).sections),D=asRecord(C.T.drivers),row=(s,k)=>asRecord(asRecord(records(S[s]).find(r=>r.key===k)).values);
  const b=row('OPS','benchmark'),a=row('OPS','asp'),v=row('OPS','volume'),rev=row('IS','revenue'),ys=Object.keys(b).filter(y=>rpEst(y)&&validNumber(b[y])).sort();if(ys.length<2)return out;
  const key=Object.keys(D).find(k=>{const p=asRecord(D[k]);return ys.filter(y=>validNumber(p[y])).length>1&&ys.every(y=>!validNumber(p[y])||Math.abs(p[y]-b[y])<=Math.abs(b[y])*.002);}),u=key?String(asRecord(rpDriver(key)).unit||''):'',m=/^USD\/([A-Za-z]+)$/.exec(u),y=ys[1];
  if(!m||!validNumber(a[y])||Number(a[y])>Number(b[y])*1.6)return out;out.price=u;
  const fx=C.ccy==='USD'?1000:rpN(asRecord(D['m.usd_idr'])[y]),q=fx&&validNumber(v[y])&&Number(v[y])*Number(a[y])?Number(rev[y])/(Number(v[y])*Number(a[y])*fx/1000):0;
  out.vol=q>.97&&q<1.6?`million ${m[1]}`:q>.00097&&q<.0016?`thousand ${m[1]}`:'';return out;
}
const rpUnit=(unit,C,key)=>unit==='price'&&rpPerUnit.has(key)?rpMarket(C).price:unit==='vol'&&(key==='volume'||key==='reserves')?rpMarket(C).vol:unit==='ps'?`${C.ccy==='USD'?'US$':'Rp'} per share`:!unit||['pct','x','money','price','ratio','vol','count','path'].includes(unit)?'':String(unit);
// Older reports could move an input the company's model does not have. Such a step changed nothing, and the page says so.
function rpReads(target,C){
  const t=String(target||'').replace('d.macro.','m.'),k=t.replace(/^\w+\./,'');
  return /^val\./.test(t)?/^(wacc|coe|g)$/.test(k):/^a\./.test(t)?!!C.assume[k]:/^p\./.test(t)||t in asRecord(C.T.drivers)||t==='m.usd_idr'&&C.ccy!=='IDR';
}
// "add 0.02" on a rate means two points, "mult 0.8" means a fifth less, "set" names the value itself
function rpShock(s,C){
  const v=Number(s.value),key=String(s.target||''),a=C.assume[key.replace(/^a\./,'')],unit=a?a.unit:/^val\./.test(key)?'pct':'';
  const label=rpPlain(s.label||rpKeyWord(key,C),C);
  if(!validNumber(s.value))return {label,text:''};
  if(s.op==='mult'||s.op==='mul'){const p=Math.round((v-1)*1000)/10;return {label,text:p===0?'as planned':`${fmt(Math.abs(p),p%1?1:0)}% ${p<0?'lower':'higher'}`,up:p>0};}
  const u=unit==='vol'?rpMarket(C).vol:unit==='price'?rpMarket(C).price:'',n=x=>unit==='money'&&x?C.ccy==='USD'?`US$${fmt(x,x%1?1:0)}m`:`Rp${fmt(x,x%1?1:0)}bn`:(x%1?rpValue(x,unit,C):unit==='pct'?fmt0(x*100)+'%':fmt0(x))+(u?` ${u}`:'');
  if(s.op==='set')return {label,text:`set to ${n(v)}`};
  if(unit==='pct'||key==='a.realisation'){const p=Math.round(v*1e4)/100;return {label,text:`${fmt(Math.abs(p),p%1?(p*10%1?2:1):0)} point${Math.abs(p)===1?'':'s'} ${p<0?'lower':'higher'}`,up:p>0};}
  return {label,text:`${n(Math.abs(v))} ${v<0?'lower':'higher'}`,up:v>0};
}

/* ------------------------------------------------------------------ the facts of today and of the day of the report */
function rpContext(d,cases,o){
  o=o||{};const m=asRecord(d.meta),T=asRecord(d.tables),rep=asRecord(d.report),fm=asRecord(rep.frontmatter),r=rowOf(d.ticker)||{};
  const k=[r.split_since_report,m.split_since_report].map(rpN).find(x=>x>0)||1,ns=o.ns||'';
  const C={d,m,T,fm,row:r,k,cases,paper:!!o.paper,ns,sections:records(rep.sections),sources:asRecord(rep.sources),review:asRecord(d.review),key:asRecord(d.key_data),keys:rpKeys(d),assume:{}};
  records(d.assumptions).forEach(a=>{C.assume[a.key]=a;});
  C.id=x=>`cv-${ns}${String(x).replace(/[^\w-]/g,'')}`;
  C.name=((r.name?firm(r):'')||company(String(d.name||'').replace(/^PT\.\s*/i,'PT ').replace(/[,\s]+Tbk\.?$/i,''))||code(d.ticker)).replace(/[,\s]+$/,'');      // as the lists have it: a company can be renamed after its report
  C.code=code(d.ticker);C.ccy=m.reporting_ccy==='USD'?'USD':'IDR';C.moneyWord=C.ccy==='USD'?'US$ million':'Rp billion';
  C.date=m.published_at||fm.asof||'';C.sector=d.industry_name||'';
  const now=rpN(r.price),then=rpN(m.price);
  C.suspended=isRecord(m.suspended)?m.suspended:null;
  C.rating=C.suspended?null:(rpRates[r.rating]?r.rating:rpRates[m.rating]?m.rating:null);
  C.tp=C.rating==null?null:validNumber(r.tp)?Number(r.tp):validNumber(m.tp)?Number(m.tp)/k:null;
  C.price=now!=null?now:then!=null?then/k:null;C.priceDate=now!=null?r.price_date:m.price_date;
  C.priceThen=then==null?null:then/k;C.dateThen=m.price_date;
  C.ret=C.rating==null?null:validNumber(r.tr_pct)?Number(r.tr_pct):rpN(m.tr_pct);C.retThen=C.rating==null?null:validNumber(r.tr_at_publication)?Number(r.tr_at_publication):rpN(m.tr_pct);
  C.band=C.rating!=null&&rpRates[r.band_now]&&r.band_now!==C.rating?r.band_now:null;
  C.history=records(d.history).slice().sort((a,b)=>Number(a.version)-Number(b.version));
  // the headline is the title without the name in front of it
  const t=String(fm.title||'').trim(),h=/^(.{2,64}?)\s*(?:\u2014|\u2013|:|\s-\s)\s*(\S.*)$/.exec(t),w=x=>String(x).toLowerCase().replace(/^pt\.?\s+/,'').split(/[^a-z0-9]+/).filter(y=>y.length>2);
  const same=h&&(w(h[1]).some(x=>w(`${C.name} ${d.name||''}`).includes(x))||new RegExp('\\b'+C.code+'\\b').test(h[1]));
  C.headline=rpCap(rpPlain(same?h[2]:t,C));
  // bear and bull in today's shares; a share with a group premium has its own three cases
  const kg=asRecord(asRecord(T.konglo).scenarios),sc=isRecord(kg.bear)&&isRecord(kg.bull)?kg:asRecord(T.scenarios);
  C.range=['bear','bull'].map(x=>rpN(asRecord(sc[x]).tp)).map(x=>x==null?null:x/k);C.rangeProb=['bear','bull'].map(x=>rpN(asRecord(sc[x]).prob));
  C.rangeCut=sc===kg?0:Number(m.liquidity_discount)||0;              // the target is after this discount, the cases are before it
  const dv=asRecord(CV.index&&CV.index.division);
  C.people={red:m.reviewer||asRecord(dv.red_team).persona||'',qc:asRecord(dv.qc).persona||'',lead:m.sector_lead||'',leadTitle:m.sector_lead_title||'',director:m.director||asRecord(dv.director).persona||'',
    redTitle:asRecord(dv.red_team).title||'',qcTitle:asRecord(dv.qc).title||''};
  C.desk=records(CV.index&&CV.index.desks).find(x=>x.desk===d.desk)||{};
  C.industry=records(CV.index&&CV.index.industries).find(x=>x.code===d.industry)||{};
  C.book=/^models\/[A-Z0-9_]+\.xlsx$/.test(String(C.industry.workbook||''))?C.industry.workbook:'';
  return C;
}
const rpKinds={initiation:'first report',update:'update',results:'update after results',refresh:'full refresh'};
const rpTitle=(s,C)=>{                             // some sources are filed under their address: show the name of the file
  const t=String(s.title||'').trim(),m=/^https?:\/\/[^\s?#]*\/([^\/\s?#]+)/i.exec(t);if(!m)return rpPlain(t,C)||'Untitled';
  let f=m[1];try{f=decodeURIComponent(f);}catch(_){}return rpPlain(f.replace(/\.(pdf|html?|aspx|php)$/i,(x,e)=>/pdf/i.test(e)?' (PDF)':'').replace(/[-_+]+/g,' '),C)||'Untitled';
};
const rpPub=(s,C)=>rpPlain(s,C).replace(/^www\./i,'');
const rpKind=x=>rpKinds[x]||(x?lower(words(x)):'report');
function rpSince(C){                              // how long the present rating has stood
  const h=C.history;if(!C.rating||!h.length||h[h.length-1].rating!==C.rating)return'';
  let i=h.length-1;while(i>0&&h[i-1].rating===C.rating)i--;
  return i?`since ${day(h[i].date)}, before that ${rpRate(h[i-1].rating)}`:`since ${day(h[0].date)}`;
}
// [label, value, class, small line]
const rpIdle=C=>{const v=asRecord(C.d.key_data).adtv_3m_idr;return validNumber(v)&&Number(v)===0;};      // no trade in the three months before the report
function rpCells(C){
  const h=C.history,last=h.length>1?rpN(h[h.length-2].tp):null,out=[];
  out.push(['Rating',esc(rpRate(C.rating)),rpTone(C.rating),C.suspended?'the rating is withdrawn':C.rating?rpSince(C):rpIdle(C)?'the share does not trade':'the data do not support a rating']);
  out.push(['Target, 12 months',C.tp==null?'None':esc(rpRp(C.tp)),'',C.tp==null?'':last!=null?`${rpRp(last/C.k)} in the report before`:'the first target']);
  out.push([`Price, ${day(C.priceDate)}`,esc(rpRp(C.price)),'',C.priceThen!=null&&C.dateThen!==C.priceDate?`${rpRp(C.priceThen)} at the report`:'']);
  if(C.ret!=null)out.push(['Expected return',esc(pct1(C.ret)),cls(C.ret),C.retThen!=null&&Math.abs(C.retThen-C.ret)>=.05?`${pct1(C.retThen)} at the report, with dividends`:'dividends included']);
  if(C.rating&&C.range[0]!=null&&C.range[1]!=null){const p=C.rangeProb,q=C.rangeCut;
    out.push(['Bear and bull case',Math.round(C.range[0])===Math.round(C.range[1])?`${esc(rpRp(C.range[0]))} in both`:`${esc(rpRp(C.range[0]))} to ${esc(fmt0(C.range[1]))}`,'',(p[0]===0&&p[1]===0?'the desk gave these two no odds':p[0]!=null&&p[0]===p[1]?`each ${fmt(p[0]*100,0)}% likely`:p[0]!=null&&p[1]!=null?`${fmt(p[0]*100,0)}% and ${fmt(p[1]*100,0)}% likely`:'')+(q&&C.range[1]>0?`, before ${fmt(q*100,0)}% off for thin trading`:'')]);}
  return out;
}
function rpWhy(s){
  const t=rpCap(rpPlain(s&&s.reason,null).replace(/^(?:the )?rating (?:is |was )?withdrawn\s*[:;,.\u2013\u2014-]\s*/i,''));if(!t)return'';
  if(/engine|unsuspend|published target field/i.test(t))return'The published target did not match the target in the approved report. The rating returns once the desk has corrected and republished it.';
  return /[.!?]$/.test(t)?t:t+'.';
}
const rpMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
function rpNotices(C){
  const out=[],S0=C.suspended;
  if(S0){const p=rpRates[S0.prior_rating],mis=/engine|target field/i.test(String(S0.reason||''));
    out.push(`<p class="cr-flag"><b>The rating is withdrawn.</b> ${esc(rpWhy(S0))}${p?` The last rating was ${esc(p)}${!mis&&validNumber(S0.prior_tp)?` with a target of ${esc(rpRp(Number(S0.prior_tp)/C.k))}`:''}.`:''}</p>`);}
  else if(!C.rating)out.push('<p class="cr-flag"><b>This share is not rated.</b> '+(rpIdle(C)?'It had no trade in the three months before the report. ':'')+'The desk values the company below but gives no rating and no target. Where the text names a target for the share, it means the desk\u2019s estimate of value.</p>');
  if(C.band)out.push(`<p class="cr-flag"><b>At the price of ${esc(day(C.priceDate))} the rating would be ${esc(rpRate(C.band))}.</b> A review is due. The rating and the target are those of ${esc(day(C.date))}.</p>`);
  records(C.d.corrections).forEach(x=>{const d=ymd(x.date);if(d&&x.note)out.push(`<p class="cr-flag info"><b>Corrected on ${d[2]} ${rpMonths[d[1]-1]} ${d[0]}:</b> ${esc(rpPlain(x.note,C))}</p>`);});
  if(C.k!==1){const whole=C.k%1===0;
    out.push(`<p class="cr-flag info"><b>${whole?'The share was split after this report.</b> One old share is now ':'The number of shares changed after this report.</b> One old share counts as '}${esc(fmt(C.k,whole?0:4))} shares${whole?'':' today'}. The target and the prices ${C.paper?'on this page':'at the top'} are in today\u2019s shares. The text, tables and figures of the report still count in old shares, so divide their amounts per share by ${esc(fmt(C.k,whole?0:4))}.</p>`);}
  return out.length?`<div class="cr-flags">${out.join('')}</div>`:'';
}
function rpByline(C){
  const v=rpN(C.m.version),p=C.people,b=x=>`<b>${esc(x)}</b>`;
  const who=[`an analyst of the ${esc(C.desk.name||'coverage')} desk wrote it`,p.red?`${b(p.red)} attacked it`:'',p.qc&&isRecord(C.review.qc)&&C.review.qc.verdict?`${b(p.qc)} checked the numbers`:'',p.lead?`${b(p.lead)} signed it`:''].filter(Boolean);
  return `Report of ${esc(day(C.date))}${v?`, version ${esc(fmt0(v))}`:''}${C.m.report_type&&!(v===1&&C.m.report_type==='initiation')?`, ${/^[aeiou]/.test(rpKind(C.m.report_type))?'an':'a'} ${esc(rpKind(C.m.report_type))}`:', the first on this company'}. ${rpCap(list(who))}. All are AI agents.`;
}

/* ------------------------------------------------------------------ pieces: each returns {title, body, source, note, size, sheet} */
function rpTable(head,rows,o){                    // head: [text or {t, num, cls}], rows: arrays of html
  o=o||{};const h=head.map(x=>typeof x==='string'?{t:x}:x),c=(x,i)=>[x.num?'num':'',x.cls||'',i?'':'cr-l'].filter(Boolean).join(' ');
  return `<div class="scroll cr-t"><table class="${esc(o.cls||'')}"><thead><tr>${h.map((x,i)=>`<th class="${c(x,i)}">${esc(x.t)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr${r.cls?` class="${esc(r.cls)}"`:''}>${asArray(r.cells||r).map((v,i)=>`<td class="${c(h[i]||{},i)}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const rpTotals=new Set(['revenue','ebitda','np_parent','nii','toi','ppop','fcff','fcfe','equity','total_assets','net_debt']);
/* A rate on a loss says the opposite of what happened: a loss that doubled would read "92% growth". Such years show a dash, and the note says so. */
function rpVoid(C){
  if(C.rateVoid)return C.rateVoid;
  const a=asRecord(C.d.appendix),all=Object.values(asRecord(a.sections)).flatMap(x=>records(x)).concat(records(C.T.fin_summary)),ps=asArray(a.periods).length?asArray(a.periods):asArray(C.T.periods);
  const row=k=>asRecord((all.find(r=>r.key===k)||{}).values),eps=row('eps'),np=row('np_parent'),eb=row('ebitda'),low=v=>validNumber(v)&&Number(v)<=0;
  const plan=Object.entries(row('asp')).filter(([p,v])=>rpEst(p)&&Number(v)>0).map(([,v])=>Number(v)),hi=Math.max(...plan),lo=Math.min(...plan);
  return C.rateVoid=(k,p,v)=>!validNumber(v)?false:k==='asp'&&!rpEst(p)?plan.length>0&&(Number(v)>5*hi||Number(v)<lo/5):k==='eps_growth'?ps.indexOf(p)>0&&low(eps[ps[ps.indexOf(p)-1]]):k==='roe'?validNumber(np[p])&&Number(np[p])*Number(v)<0:k==='net_debt_ebitda'||k==='ev_ebitda'?low(eb[p]):k==='payout_ratio'?Number(v)<0:false;
}
function rpSane(rows,periods,C){                   // the rows without such years, and the labels of the rows that lost one
  const no=rpVoid(C),hit=[],out=records(rows).map(r=>{const v=asRecord(r.values),bad=periods.filter(p=>no(r.key,p,v[p]));if(!bad.length)return r;
    const left=Object.assign({},v);bad.forEach(p=>{left[p]=null;});if(periods.some(p=>validNumber(left[p]))&&r.key!=='asp')hit.push(rpPlain(r.label,C));return Object.assign({},r,{values:left});});
  return {rows:out,hit};
}
function rpDash(rows,periods,C){
  const h=[...new Set(rpSane(rows,periods,C).hit)];
  return h.length?` In the row${h.length>1?'s':''} ${list(h)} a dash marks a year in which a loss would make the figure misleading.`:'';
}
function rpYearSpan(ps,max){if(!(max>0)||ps.length<=max)return ps;const a=ps.filter(p=>!rpEst(p)).slice(-3);return a.concat(ps.filter(rpEst).slice(0,max-a.length));}
function rpYears(rows,periods,C,o){
  o=o||{};const has=rpSane(rows,periods,C).rows.filter(r=>periods.some(p=>validNumber(asRecord(r.values)[p])));if(!has.length)return'';
  let ps=periods.filter(p=>has.some(r=>validNumber(r.values[p])));if(o.max)ps=rpYearSpan(ps,o.max);
  const old=new Set(o.trim===false?[]:ps.slice(0,Math.max(0,ps.length-4)));
  const far=o.trim!==false&&ps.length>3?ps[ps.length-1]:null;      // a phone shows the last year reported and the next two
  const cl=p=>`${rpEst(p)?'est':''}${old.has(p)?' cr-old':p===far?' cr-far':''}`;
  const sold=asRecord((has.find(r=>r.key==='asp')||{}).values),home=r=>r.key==='unit_cost'&&periods.some(p=>Number(sold[p])>0&&Number(r.values[p])>50*Number(sold[p]));   // some desks plan the cash cost in rupiah beside a price in dollars
  return rpTable([o.head||''].concat(ps.map(p=>({t:rpYear(p),num:true,cls:cl(p)}))),has.map(r=>{const vals=ps.map(p=>r.values[p]),dec=rpDec(r.unit,vals,C),u=home(r)?(rpMarket(C).price||'USD').replace(/^USD/,'Rp'):rpUnit(r.unit,C,r.key);
    return {cls:o.trim===false&&rpTotals.has(r.key)?'cr-sum':'',cells:[`${esc(rpPlain(r.label,C).replace(/\s*\(price currency\)/,''))}${u?` <span class="cr-u">${esc(u)}</span>`:''}`].concat(vals.map(v=>rpFig(v,r.unit,dec)))};}),{cls:'cr-years'});
}
const rpPiece={
  'table:fin_summary':C=>({title:'Results and estimates',note:`Money in ${C.moneyWord} unless stated. E marks the desk\u2019s estimates.${rpDash(C.T.fin_summary,asArray(C.T.periods),C)}`,body:rpYears(C.T.fin_summary,asArray(C.T.periods),C),source:'company filings, Six South estimates',size:'side'}),
  'table:kpis':C=>({title:'Operating figures',note:'E marks the desk\u2019s estimates.',body:rpYears(C.T.kpis,asArray(C.T.periods),C),source:'company filings, Six South estimates',size:'side'}),
  'table:multiples':C=>{
    const t=asRecord(C.T.multiples),ps=Object.keys(t).sort(),def=[['pe','Price to earnings','x'],['ev_ebitda','EV to EBITDA','x'],['pbv','Price to book','x'],['div_yield','Dividend yield','pct'],['fcfe_yield','Free cash flow yield','pct']];
    const rows=def.map(([k,label,unit])=>({key:k,label,unit,values:Object.fromEntries(ps.map(p=>[p,asRecord(t[p])[k]]))}));
    return {title:'What the share cost at the report',note:`At ${rpRp(C.m.price)}, the price of ${day(C.m.price_date)}.${rpDash(rows,ps,C)}`,body:rpYears(rows,ps,C,{trim:false}),source:'Six South estimates',size:'side'};},
  'table:drivers':C=>{
    const t=asRecord(C.T.drivers),ps=asArray(C.T.periods),rows=Object.keys(t).map(k=>{const v=rpDriver(k);return {label:(v?v.label:rpCap(rpKeyWord(k,C)))+(v&&v.unit?`, ${v.unit}`:''),unit:'path',values:asRecord(t[k])};});
    return {title:'Prices and rates the model takes from outside',note:'The same path is used for every company South Research covers.',body:rpYears(rows,ps,C),source:'South Research inputs, frozen on the day of the report',size:'side'};},
  'table:wacc':C=>{
    const w=asRecord(C.T.wacc),p=(v,d)=>fmt(Number(v)*100,d==null?1:d)+'%',row=(l,v,s,c)=>validNumber(v)?{cells:[esc(l),s(v)],cls:c||''}:null,x=v=>fmt(v,2);
    if(!validNumber(w.coe)&&!validNumber(w.wacc))return null;
    const rows=[row('Risk-free rate',w.rf,p),Number(w.default_spread)?row('Less the state\u2019s default spread',w.default_spread,p):null,row('Premium for shares',w.erp_mature,p),row('Premium for Indonesia',w.crp,p),row('Beta without debt',w.beta_unlevered,x),
      row('Debt to equity',w.de,x),row('Beta with debt',w.beta_levered,x),Number(w.coe_premium)?row('Extra premium',w.coe_premium,p):null,row('Cost of equity',w.coe,p,'cr-sum'),row('Cost of debt before tax',w.kd_pre_tax,p),row('Tax rate',w.tax,p),
      validNumber(w.we)&&validNumber(w.wd)?{cells:['Weight of equity and debt',`${p(w.we,0)} and ${p(w.wd,0)}`]}:null,row('Cost of capital',w.wacc,p,'cr-sum'),validNumber(C.T.g)&&Number(C.T.g)?row('Growth after the forecast',C.T.g,p):null].filter(Boolean);
    return {title:'Cost of capital',body:rpTable(['',{t:'',num:true}],rows,{cls:'cr-kv'}),source:'South Research inputs'+(w.beta_source?`; beta: ${rpPlain(w.beta_source,C).replace(/\s*\((?:config|deck)\)/g,'')}`:'')+(w.kd_source?`; cost of debt: ${rpPlain(w.kd_source,C)}`:''),size:'side'};},
  'table:dcf':C=>{
    const t=C.T.dcf;if(!isRecord(t)||!records(t.rows).length)return null;
    const all=records(t.rows),lim=14,rows=all.length>lim?all.slice(0,lim-3):all,rest=all.slice(rows.length),sum=(a,k)=>a.reduce((n,r)=>n+(Number(r[k])||0),0),f=v=>fmt0(v);
    const left=r=>validNumber(r.nwc_to_come)&&Number(r.df)>0,body=rows.map(r=>[esc(rpYear(r.period)+(left(r)?', the rest of it':'')),f(left(r)?Number(r.pv)/Number(r.df):r.cf),fmt(r.df,3),f(r.pv)]);
    if(rest.length)body.push([esc(`${rpYear(rest[0].period)} to ${rpYear(rest[rest.length-1].period)}, sum`),f(sum(rest,'cf')),'',f(sum(rest,'pv'))]);
    const b=(l,v,c)=>validNumber(v)?{cells:[esc(l),f(v)],cls:c||''}:null,minus=(l,v)=>validNumber(v)&&Number(v)?{cells:[esc(l),fmt0(-Number(v))]}:null;
    const nd=Number(t.net_debt),br=[b('Forecast years, value today',t.pv_sum),Number(t.pv_tv)?b('Years after the forecast',t.pv_tv):null,b('Value of the business',t.ev,'cr-sum'),nd<0?{cells:['Plus net cash',f(-nd)]}:minus('Less net debt',nd),minus('Less the share of minorities',t.minority),
      Number(t.investments)?b('Plus investments',t.investments):null,Number(t.bridge)?b(Number(t.bridge)>0?'Plus other items':'Less other items',t.bridge):null,b('Value of the shares',t.equity_value,'cr-sum'),validNumber(t.value)?{cells:['Per share',esc(rpRp(t.value))],cls:'cr-sum'}:null].filter(Boolean);
    return {title:'Future cash flows and their value today',note:`In ${C.moneyWord}. The first year counts only the months that are left${validNumber(asRecord(rows[0]).nwc_to_come)?', and of the working capital only what changes after the balance sheet':''}. ${Number(t.pv_tv)?`Years after the forecast make up ${fmt(Number(t.tv_share)*100,0)}% of the value.`:'Nothing is counted after the last year.'}`,
      body:`<div class="cr-two">${rpTable(['Year',{t:'Cash flow',num:true},{t:'Discount',num:true},{t:'Value today',num:true}],body)}${rpTable(['From business to share',{t:C.moneyWord,num:true}],br,{cls:'cr-kv'})}</div>`,source:'Six South estimates',size:'full'};},
  'table:valuation':C=>{
    const v=records(C.T.valuation).filter(x=>x.available!==false&&validNumber(x.value));if(!v.length)return null;const rv=rpReverse(C);
    return {title:'What each method and case says the share is worth',note:`Rupiah per share${C.k!==1?', counted in the shares of the day of the report':''}. The methods give today\u2019s value, the cases the value in twelve months. The weight is a method\u2019s part in the result.${C.m.konglo?' '+rpAlone(C):''}`,
      body:`<div class="cbox cr-pic" data-pic="value"></div>${rv?`<p class="cr-note">${rv}</p>`:''}`,source:'Six South estimates',size:'side'};},
  'table:scenarios':C=>{const h=rpScenes(C);return h?{title:'Bear, base and bull case',note:[C.k!==1?'Amounts are in the shares of the day of the report.':'',rpWeighted(C),rpAlone(C)].filter(Boolean).join(' '),body:h,source:'Six South estimates',size:'full'}:null;},
  'table:sensitivity':C=>{
    const g=records(C.T.sensitivity).filter(x=>asArray(x.grid).length);if(!g.length)return null;
    const base=rpN(C.m.tp_base),plan=x=>{const i=a=>asArray(asRecord(a).steps).findIndex(v=>Number(v)===(a.op==='add'?0:1)),r=asArray(asArray(x.grid)[i(x.y)]);return rpN(r[i(x.x)]);};
    const off=base>0?g.map((x,i)=>({i,v:x.metric==='tp'?plan(x):null})).filter(o=>o.v!=null&&Math.abs(o.v-base)>Math.max(1,base*.01)):[];
    return {title:'How the value moves with the inputs',note:`Rupiah per share${C.k!==1?', in the shares of the day of the report':''}. Green is above ${rpRp(C.m.price)}, the price at the report, red below it. The framed cell is the plan.${off.length?` The ${g.length>1?`plan cell of ${off.length===g.length?'each grid':`the ${off[0].i?'second':'first'} grid`}`:'plan cell'} is ${rpRp(off[0].v)}, the base case ${rpRp(base)}: use ${g.length>1&&off.length<g.length?'that grid':'the grid'} for the size of a change, not for the level.`:''}`,body:`<div class="cr-two">${g.map(x=>rpGrid(x,C)).join('')}</div>`,source:'Six South estimates',size:'full'};},
  'table:peers':C=>rpPeers(C),
  'table:konglo':C=>rpGroup(C),
  'chart:price':C=>{const h=rpPrice(C);return h?{title:C.tp!=null?'Share price and target':'Share price',note:C.k!==1?'In today\u2019s shares.':'',body:h,source:'Yahoo Finance, month-end closes and the latest close',size:'side'}:null;},
};
rpPiece['chart:football']=rpPiece['table:valuation'];
function rpEarn(C){                               // the first line of the income statement and the profit that belongs to shareholders
  const a=asRecord(C.d.appendix),is=records(asRecord(a.sections).IS),get=k=>is.find(r=>r.key===k),top=get('revenue')||get('nii'),net=get('np_parent');if(!top||!net)return null;
  const all=asArray(a.periods).filter(p=>validNumber(asRecord(top.values)[p])||validNumber(asRecord(net.values)[p])),ps=all.filter(p=>!rpEst(p)).slice(-4).concat(all.filter(rpEst).slice(0,4));
  return ps.length>2?{rows:[top,net],ps}:null;
}
rpPiece['chart:revenue']=C=>{const e=rpEarn(C);return e?{title:`${rpPlain(e.rows[0].label,C)} and net profit by year`,note:`In ${C.moneyWord}. Outlined bars are the desk\u2019s estimates.`,body:'<div class="cbox cr-pic" data-pic="earn"></div>',source:'company filings, Six South estimates',size:'side'}:null;};
function rpEarnPic(W,C){
  const e=rpEarn(C);if(!e)return'';const n=e.ps.length,sw=W/n,lastA=Math.max(0,...e.ps.map((p,i)=>rpEst(p)?0:i)),bw=Math.min(46,sw*.62),bh=66,X=i=>sw*i+sw/2;let s='',y=0;
  e.rows.forEach((r,k)=>{const v=e.ps.map(p=>rpN(asRecord(r.values)[p])),ok=v.filter(x=>x!=null),hi=Math.max(0,...ok),lo=Math.min(0,...ok),u=bh/((hi-lo)||1),dec=rpDec('money',v,C),z=y+38+hi*u,tight=Math.max(...ok.map(x=>fmt(x,dec).length))*6.1>sw-3;      // no room for a figure on every bar: every second one, the last reported year among them
    s+=`<text x="0" y="${y+13}" class="en" style="font-weight:600">${esc(k?'Net profit':rpPlain(r.label,C))}</text>`;
    v.forEach((x,i)=>{if(x==null)return;const h=Math.max(1,Math.abs(x)*u),top=x<0?z:z-h,est=rpEst(e.ps[i]);
      s+=`<rect x="${(X(i)-bw/2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="${est?'var(--panel2)':x<0?'var(--down)':'var(--dim)'}" stroke="${x<0?'var(--down)':'var(--dim)'}" stroke-width="1.2"/>`;if(tight&&(i-lastA)%2)return;const lw=fmt(x,dec).length*3.1;s+=`<text x="${Math.max(lw,Math.min(W-lw,X(i))).toFixed(1)}" y="${(x<0?top+h+12:top-5).toFixed(1)}" text-anchor="middle" class="axl" style="fill:var(--ink)">${esc(fmt(x,dec))}</text>`;});
    s+=`<line x1="0" x2="${W}" y1="${z.toFixed(1)}" y2="${z.toFixed(1)}" stroke="var(--dim)"/>`;y=z-lo*u+(lo<0?20:10);});
  s+=e.ps.map((p,i)=>`<text x="${X(i).toFixed(1)}" y="${(y+8).toFixed(1)}" text-anchor="middle" class="axl">${esc(rpYear(p))}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${Math.ceil(y+14)}" class="chart" role="img" aria-label="${esc(`${C.name}: ${e.rows.map(r=>`${rpPlain(r.label,C)} ${e.ps.map(p=>`${rpYear(p)} ${rpValue(asRecord(r.values)[p],'money',C)}`).join(', ')}`).join('. ')}, in ${C.moneyWord}.`)}">${s}</svg>`;
}
const rpHome={summary:['chart:revenue'],s2:['table:drivers'],s3:['table:fin_summary','table:kpis'],s4:['table:wacc','table:valuation','table:dcf','table:sensitivity','table:peers','table:multiples'],s5:['table:scenarios'],s6:['table:konglo']};

function rpReverse(C){                            // what the price takes for granted
  const r=C.T.reverse_dcf;if(!isRecord(r)||!r.available||!validNumber(r.implied_value))return'';
  const key=String(r.target||''),own=/^p\./.test(key),a=C.assume[key.replace(/^a\./,'')],dv=rpDriver(key),v=Number(r.implied_value),unit=a?a.unit:own?'money':'price',f=Number(r.factor),mult=r.op==='mult';
  const shown=dv?`${fmt(v,v>=1000?0:1)}${dv.unit?` ${esc(dv.unit)}`:''}`:own?(C.ccy==='USD'?`US$${fmt0(v)} million`:`Rp${fmt0(v)} billion`):rpValue(v,unit,C)+(a&&rpUnit(unit,C,key.slice(2))?` ${esc(rpUnit(unit,C,key.slice(2)))}`:''),l=esc(rpLow(rpPlain(r.label,C)));
  const pts=!validNumber(r.factor)||unit!=='pct'?null:mult?f?v-v/f:null:f;                                     // a rate moves by points, whichever way it was shifted
  const off=!validNumber(r.factor)?'':pts!=null?(Math.abs(pts)<.00005?'':`, ${fmt(Math.abs(pts)*100,1)} points ${pts>0?'above':'below'} the desk\u2019s plan`):mult?(Math.abs(f-1)<.0005?'':`, ${fmt(Math.abs(f-1)*100,1)}% ${f>1?'above':'below'} the desk\u2019s ${own?'figure':'plan'}`):'';
  const odd=v<0&&!/growth|change|discount|margin|roe/i.test(key+r.label);
  return `What the price at the report takes for granted: ${l} of ${shown}${own?'':` in ${esc(rpYear(r.period).replace('E',''))}`}${off}.${odd?' That is not realistic, so this input alone cannot explain the price.':''}`;
}
const rpAlone=C=>!C.m.konglo?'':C.tp==null?'These cases value the business alone, without the premium or discount at which the market trades shares of large groups.':'These cases value the business alone. The target also counts the premium or discount at which the market trades shares of large groups, so it can lie outside them. The bear and bull case on the first page include it.';
function rpWeighted(C){
  const s=asRecord(C.T.scenarios),ks=['bear','base','bull'],tgt=C.m.konglo?rpN(C.m.tp_fundamental):rpN(C.m.tp);if(tgt==null||!ks.every(k=>isRecord(s[k])&&validNumber(s[k].tp)&&validNumber(s[k].prob)))return'';
  const cut=Number(C.m.liquidity_discount)||0,w=ks.reduce((n,k)=>n+Number(s[k].tp)*Number(s[k].prob),0),v=w*(1-cut);if(Math.abs(v-tgt)>Math.max(1,Math.abs(tgt)*.01))return'';
  return `Weighted by these odds the three values give ${rpRp(w)}${cut?`, and ${rpRp(tgt)} after taking off ${fmt(cut*100,0)}% because the share trades thinly`:''}${C.m.konglo?', before the group premium or discount':''}.`;
}
function rpStill(C){                              // the inputs along which a published table of this report does not move at all
  const flat=r=>r.length>1&&r.every(v=>validNumber(v)&&Math.abs(v-r[0])<=Math.abs(r[0])*1e-6),out=new Set(),moves=new Set();
  asArray(C.T.sensitivity).filter(g=>isRecord(g)&&g.metric==='tp').forEach(g=>{const G=asArray(g.grid).map(asArray);if(!G.length)return;[['x',G],['y',G[0].map((_,j)=>G.map(r=>r[j]))]].forEach(([k,L])=>(L.every(flat)?out:moves).add(asRecord(g[k]).target));});
  moves.forEach(t=>out.delete(t));return out;
}
function rpScenes(C){
  const still=rpStill(C);
  const s=asRecord(C.T.scenarios),now=C.price==null?null:C.price*C.k,defs=[['bear','Bear case'],['base','Base case'],['bull','Bull case']].filter(([k])=>isRecord(s[k]));if(!defs.length)return'';
  return `<div class="cr-scenes">${defs.map(([k,l])=>{const x=s[k],v=rpN(x.tp),g=now?(v/now-1)*100:null,sh=records(x.shocks).map(y=>({...rpShock(y,C),out:y.op==='mul'||!rpReads(y.target,C),idle:y.idle||still.has(y.target)})).filter(y=>y.text),n=String(x.narrative||'').trim();
    return `<div class="cr-sc${n.length+sh.length*70<700?' a4-keep':''}"><div class="cr-sch"><b>${l}</b><span class="cr-scv num">${esc(rpRp(v))}</span><span class="cr-u">${rpOdds(x.prob)}${g==null?'':`${rpOdds(x.prob)?'<br>':''}${Math.abs(g)<.5?'at':fmt(Math.abs(g),0)+'% '+(g<0?'below':'above')} the price of ${esc(dayShort(C.priceDate))}`}</span></div>`+
      `<div class="cr-sct">${sh.length?`<ul class="cr-shk">${sh.map(y=>`<li>${esc(y.label)}: <b>${esc(y.text)}</b>${y.out?'. The model did not take up this step, so the value of the case leaves it out.':y.idle?'. The value does not move with it.':''}</li>`).join('')}</ul>`:''}${n?`<p class="cr-p">${rpInline(n,C)}</p>`:!sh.length?'<p class="cr-p">The desk\u2019s own plan, with no change to its inputs.</p>':''}</div></div>`;}).join('')}</div>`;
}
function rpAxis(a,C){                             // "Benchmark price (x deck)" with 0.8, 0.9 ... reads "Benchmark price" with -20%, -10% ...
  const add=a.op==='add',label=rpPlain(a.label,C).replace(/\s*\((?:\+\/-|\+\/\u2212)?[^)]*\)\s*$/,'').replace('IDR per USD','Rupiah per dollar').replace('WACC','Cost of capital').replace(' / ',' or ');
  return {label,steps:asArray(a.steps).map(v=>{const n=add?Number(v)*100:(Number(v)-1)*100,r=Math.round(n*100)/100;return r===0?'plan':signed(r,r%1?1:0,add?'':'%');}),unit:add?'points':''};
}
function rpGrid(g,C){
  const x=rpAxis(asRecord(g.x),C),y=rpAxis(asRecord(g.y),C),px=Number(C.m.price),all=asArray(g.grid).flatMap(r=>asArray(r)).filter(validNumber).map(Number);
  if(all.length&&all.every(v=>v===all[0]))return `<div class="cr-grid"><h4>${esc(g.metric==='tp'?'Value in twelve months':'Cash flow value today')}</h4><p class="cr-p">${esc(`${rpRp(all[0])} at every step of ${rpLow(x.label)} and ${rpLow(y.label)} that was tried.`)}</p></div>`;
  const G=asArray(g.grid).map(asArray),near=t=>r=>r.length>1&&r.every(v=>validNumber(v)&&Math.abs(v-r[0])<=Math.max(.5,Math.abs(r[0])*t)),same=near(.008),col=j=>G.map(r=>r[j]),mids=[x,y].map(a=>Math.max(0,a.steps.indexOf('plan')));
  // a holding company's stakes are worth what they are worth: a dearer cost of equity only carries the value further into the year
  const parts=['x','y'].some(k=>asRecord(g[k]).target==='a.holdco_discount'),rises=r=>parts&&r.length>1&&r.every(validNumber)&&r[r.length-1]>r[0],coe=k=>asRecord(g[k]).target==='val.coe',carryX=coe('x')&&rises(asArray(G[mids[1]])),carryY=!carryX&&coe('y')&&rises(col(mids[0]));
  const idleX=carryX||!carryY&&G.length>1&&G.every(same),idleY=carryY||!idleX&&asArray(G[0]).length>1&&G[0].every((_,j)=>same(col(j)));
  if(idleX||idleY){                               // one of the two inputs moves nothing: show the other one alone
    const live=idleX?y:x,idle=idleX?x:y,cells=idleX?col(mids[0]):G[mids[1]],flat=(idleX?G:G[0].map((_,j)=>col(j))).every(r=>r.every(v=>Math.abs(v-r[0])<=Math.abs(r[0])*1e-6));
    return `<div class="cr-grid"><h4>${esc(g.metric==='tp'?'Value in twelve months':'Cash flow value today')}</h4><p class="cr-u">${esc(`${rpCap(live.label)}${live.unit?`, ${live.unit}`:''}. ${carryX||carryY?'The cost of equity does not enter this value, it only carries it a year forward, so it is left out.':`The value ${flat?'does not move':'hardly moves'} with ${rpLow(idle.label)}, so that input is left out.`}`)}</p>${rpTable([''].concat(live.steps.map(t=>({t,num:true}))),[['Value'].concat(cells.map((v,i)=>{const n=rpN(v);return `<span class="${n==null||!px?'':n>=px?'up':'down'}${live.steps[i]==='plan'?' cr-mid':''}">${fmt0(v)}</span>`;}))],{cls:'cr-gridt'})}</div>`;
  }
  return `<div class="cr-grid"><h4>${esc(g.metric==='tp'?'Value in twelve months':'Cash flow value today')}</h4><p class="cr-u">Across: ${esc(rpLow(x.label))}${x.unit?`, ${x.unit}`:''}. Down: ${esc(rpLow(y.label))}${y.unit?`, ${y.unit}`:''}.</p>${rpTable([''].concat(x.steps.map(t=>({t,num:true}))),asArray(g.grid).map((r,i)=>[esc(y.steps[i]||'')].concat(asArray(r).map((v,j)=>{const mid=x.steps[j]==='plan'&&y.steps[i]==='plan',n=Number(v);
    return `<span class="${!validNumber(v)||!px?'':n>=px?'up':'down'}${mid?' cr-mid':''}">${fmt0(v)}</span>`;}))),{cls:'cr-gridt'})}</div>`;
}
function rpPeers(C){
  const p=asRecord(C.T.peers),rows=asRecord(p.rows),med=asRecord(p.median),cols=[['pe','Price to earnings','x'],['ev_ebitda','EV to EBITDA','x'],['pbv','Price to book','x'],['ev_sales','EV to sales','x'],['div_yield','Dividend yield','pct']].filter(([k])=>isRecord(med[k])&&validNumber(med[k].median));
  if(!cols.length)return null;
  const names=Object.keys(rows).filter(t=>cols.filter(([k])=>validNumber(asRecord(rows[t])[k])).length>1),size=t=>Number(asRecord(rowOf(t)).mcap_idr)||0,top=names.sort((a,b)=>size(b)-size(a)).slice(0,10);
  const cell=(v,u)=>validNumber(v)?rpFig(v,u,1):'\u2014',mult=asRecord(C.T.multiples),y=Object.keys(mult).filter(rpEst).sort()[0];
  const link=t=>{const r=rowOf(t),n=r?nameOf(r):code(t);return r&&r.published&&r.doc?`<a href="#coverage/report/${esc(encodeURIComponent(t))}">${esc(n)}</a>`:esc(n);};
  const body=[{cells:['Median of all peers'].concat(cols.map(([k,,u])=>rpFig(med[k].median,u,1))),cls:'cr-sum'}].concat(y?[{cells:[`${esc(C.name)}, ${esc(rpYear(y))}`].concat(cols.map(([k,,u])=>cell(asRecord(mult[y])[k],u))),cls:'cr-sum'}]:[],top.map(t=>[link(t)].concat(cols.map(([k,,u])=>cell(rows[t][k],u)))));
  const all=Object.keys(rows).length;
  return {title:'What comparable companies cost',note:`${top.length<all?`The ${fmt0(top.length)} largest of ${fmt0(all)} peers; the median covers every peer with a positive figure.`:all===1?'There is one peer.':`All ${fmt0(all)} peers.`} Last twelve months, prices of the day of the report.`,body:rpTable(['Company'].concat(cols.map(([,l],i)=>({t:l,num:true,cls:i>2?'cr-wide':''}))),body,{cls:'cr-few'}),source:'Yahoo Finance, Six South calculations',size:'full'};
}
function rpGroup(C){
  const k=C.T.konglo;if(!isRecord(k))return null;
  const x=v=>validNumber(v)?fmt(v,2)+' times':'\u2014',ks=['bear','base','bull'],sc=asRecord(k.scenarios),out=[];
  if(validNumber(k.premium_ratio)&&validNumber(k.premium_kept)&&validNumber(k.tp))out.push(`<p class="cr-p">Shares of large family groups often trade far from what the business alone is worth. The market paid <b>${x(k.premium_ratio)}</b> the desk\u2019s value of this business at the report. The desk expects <b>${x(k.premium_kept)}</b> to be left in twelve months, so the ${C.tp==null?'value':'target'} is <b>${esc(rpRp(k.tp))}</b> where the business alone would give ${esc(rpRp(k.tp_fundamental))}.</p>`);
  const rows=ks.filter(z=>isRecord(sc[z])).map(z=>{const s=sc[z],c=Number(s.compress);return [`${rpCap(z)} case${validNumber(s.prob)?`<br><span class="cr-u">${fmt(Number(s.prob)*100,0)}% likely</span>`:''}`,!validNumber(s.compress)?'\u2014':c<0?`${fmt(-c*100,0)}% wider`:`${fmt(c*100,0)}% closed`,validNumber(s.premium_kept)?fmt(s.premium_kept,2)+'x':'\u2014',esc(rpRp(s.tp))];});
  if(rows.length)out.push(rpTable(['Group case',{t:'Gap to business value',num:true},{t:'Price to value',num:true},{t:'Worth',num:true}],rows,{cls:'cr-few'}));
  const li=[],own1=t=>rpPlain(String(t||'').replace(/\s*\(S\d{1,3}(?:, ?S\d{1,3})*\)/g,''),C),src=records(k.sources);      // the marks are those of the register, not of this report
  records(k.groups).forEach(g=>li.push(`<b>${esc(rpPlain(g.name,C))}</b>${g.role?`: ${esc(rpLow(rpPlain(g.role,C)))}`:''}${g.controller&&!String(g.name).includes(g.controller)?`, controlled by ${esc(rpPlain(g.controller,C))}`:''}.${g.note?` ${esc(rpCap(own1(g.note)))}.`:''}`));
  const h=asRecord(k.hsc);if(h.listed===true)li.push(`The exchange lists the share among those held by very few owners${h.asof?`, as of ${esc(rpDay(h.asof))}`:''}.`);
  const f=asRecord(k.free_float);if(validNumber(f.free_float_pct))li.push(`Free float ${esc(fmt(f.free_float_pct,1))}%${f.compliant===false?`, below the rule${validNumber(f.next_step_pct)?`: it must reach ${esc(fmt(f.next_step_pct,1))}%${f.next_step_by?` by ${esc(rpDay(f.next_step_by))}`:''}`:''}`:f.compliant===true?', within the rule':''}.`);
  records(k.adjustments).forEach(a=>{if(a.why)li.push(`${esc(rpCap(rpPlain(a.why,C)))}${validNumber(a.value)?`. The desk lets a further ${esc(fmt(Number(a.value)*100,0))}% of the gap close for it`:''}.`);});
  records(k.enforcement).forEach(e=>li.push(`${esc(rpDay(e.date))}, ${esc(e.body||'the regulator')}: ${esc(own1(e.note))}.`));
  records(k.events).concat(records(k.index_deletions)).forEach(e=>li.push(`${esc(rpDay(e.date))}: ${e.index?`${esc(e.index)}, `:''}${esc(own1(e.note))}.`));
  if(li.length)out.push(`<ul class="cr-list">${li.map(t=>`<li>${t}</li>`).join('')}</ul>`);
  if(src.length)out.push(`<p class="cr-u">The notices and articles behind this:</p><ul class="cr-list cr-u">${src.map(s=>{const t=esc(rpTitle(s,C));return `<li>${rpWeb(s.url)?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${t}</a>`:t}${s.publisher?`, ${esc(rpPub(s.publisher,C))}`:''}${s.date?`, ${esc(rpDay(s.date))}`:''}</li>`;}).join('')}</ul>`);
  return out.length?{title:'The group behind the share',body:out.join(''),source:`South Research register of groups${k.registry_asof?`, ${day(k.registry_asof)}`:''}`,size:'full'}:null;
}
function rpPrice(C){
  const p=asArray(asRecord(C.d.charts).price).filter(x=>Array.isArray(x)&&validNumber(x[1])&&/^\d{4}-\d{2}/.test(String(x[0])));if(p.length<3)return'';
  const end=ym=>{const [y,m]=ym.split('-').map(Number);return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);},then=String(C.m.price_date||'').slice(0,10);
  let ds=p.map(x=>{const e=end(String(x[0]).slice(0,7));return [then&&e>then?then:e,Number(x[1])/C.k];}).filter((x,i,a)=>!i||x[0]>a[i-1][0]);
  if(C.price!=null&&ymd(C.priceDate)&&C.priceDate>ds[ds.length-1][0])ds.push([C.priceDate,C.price]);
  const from=String(C.date||then).slice(0,10),sets=[{name:'Price',color:'var(--ink)',vals:ds.map(x=>x[1])}];
  if(C.tp!=null){const i=ds.findIndex(x=>x[0]>=then);const vals=ds.map((x,j)=>i>=0&&j>=i?C.tp:null);if(vals.filter(v=>v!=null).length>1)sets.push({name:'Target',color:'var(--agent-mark)',dash:true,vals});else sets.push({name:'Target',color:'var(--agent-mark)',dash:true,vals:ds.map((x,j)=>j>=ds.length-2?C.tp:null)});}
  return chart(ds.map(x=>x[0]),sets,{h:C.paper?190:230,w:C.paper?499:440,fmtY:v=>fmt0(v),fmtV:v=>rpRp(v),ends:'name',title:`${C.name}: share price${C.tp!=null?' and target':''}`,description:`Month-end closes from ${day(ds[0][0])} to ${day(ds[ds.length-1][0])}, in rupiah. The last close is ${rpRp(ds[ds.length-1][1])}${C.tp!=null?` and the target of ${day(from)} is ${rpRp(C.tp)}`:''}.`});
}
// every method and case on one scale, values in a column of their own; the price and the target are lines, named in rows above
const rpLines=(t,n,max)=>{const o=[];String(t).split(/\s+/).forEach(w=>{const i=o.length-1;if(i>=0&&(o[i]+' '+w).length<=n)o[i]+=' '+w;else o.push(w);});return o.length>max?o.slice(0,max-1).concat(rpCut(o.slice(max-1).join(' '),n)):o;};
function rpValuePic(W,C){
  const M=records(C.T.valuation).filter(x=>x.available!==false&&validNumber(x.value)).map(x=>({l:rpPlain(x.label,C),s:[validNumber(x.weight)?`weight ${fmt(Number(x.weight)*100,0)}%`:'',validNumber(x.multiple)&&Number(x.multiple)?`${x.method==='div_yield'?fmt(Number(x.multiple)*100,1)+'%':fmt(x.multiple,1)+'x'}${x.basis?' '+rpPlain(x.basis,C):''}`:''].filter(Boolean).join(', '),v:Number(x.value),m:1}));
  const sc=asRecord(C.T.scenarios),K=[['bear','Bear case'],['base','Base case'],['bull','Bull case']].filter(([k])=>isRecord(sc[k])&&validNumber(sc[k].tp)).map(([k,l])=>({l,s:rpOdds(sc[k].prob),v:Number(sc[k].tp)}));
  const rows=M.concat(K),tl=C.tp==null?null:{n:'Target',v:C.k!==1&&validNumber(C.m.tp)&&Math.abs(C.m.tp/C.k-C.tp)<=1?Number(C.m.tp):C.tp*C.k,c:'var(--agent)',d:1},pl=C.price==null?null:{n:`Price ${dayShort(C.priceDate)}`,v:C.price*C.k,c:'var(--ink)'};
  const all=rows.map(r=>r.v).concat([tl,pl].filter(Boolean).map(x=>x.v)),hi=Math.max(...all,1),lo=Math.min(0,...all),step=niceStep((hi-lo)/3.4),top=Math.ceil(hi/step-.02)*step,bot=Math.floor(lo/step)*step;
  const vw=Math.max(...rows.map(r=>rpRp(r.v).length))*7.2+12,lw=Math.min(190,Math.max(112,W*.34)),x0=lw+12,x1=W-vw-6,X=v=>x0+(Math.min(v,top)-bot)/(top-bot)*(x1-x0),wd=a=>`${a.n} ${rpRp(a.v)}`.length*6.6+10;
  let L0=[tl,pl].filter(Boolean);if(L0.length===2&&pl.v>=tl.v&&X(pl.v)+wd(pl)>W)L0=[pl,tl];
  const ls=rows.map(r=>[rpLines(r.l,Math.floor(lw/6.2),3),r.s?rpLines(r.s,Math.floor(lw/5.7),2):[]]),every=Math.max(1,Math.ceil((fmt0(top).length*6.3+10)/((x1-x0)/((top-bot)/step))));
  const y0=L0.length*18+10,hs=rows.map((r,i)=>(ls[i][0].length+ls[i][1].length)*14+7+(i===M.length&&M.length?8:0)),H=y0+hs.reduce((a,b)=>a+b,0)+24;
  let s='',y=y0;for(let v=bot;v<=top+step*.01;v+=step)s+=`<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="${y0}" y2="${H-20}" class="grid"/>${Math.round(v/step)%every?'':`<text x="${X(v).toFixed(1)}" y="${H-5}" text-anchor="middle" class="axl">${esc(fmt0(v))}</text>`}`;
  rows.forEach((r,i)=>{const gap=i===M.length&&M.length?8:0,m=y+gap+(hs[i]-gap)/2,x=X(r.v),[la,sm]=ls[i],ty=m-(la.length+sm.length)*7+11;
    if(gap)s+=`<line x1="0" x2="${W}" y1="${(y+4).toFixed(1)}" y2="${(y+4).toFixed(1)}" stroke="var(--hair)"/>`;
    s+=la.concat(sm).map((t,j)=>`<text x="0" y="${(ty+j*14).toFixed(1)}" class="${j<la.length?'en':'axl'}">${esc(t)}</text>`).join('')+
      `<line x1="${X(Math.max(0,bot)).toFixed(1)}" x2="${x.toFixed(1)}" y1="${m.toFixed(1)}" y2="${m.toFixed(1)}" stroke="var(--dim)" stroke-width="${r.m?5:2}" stroke-opacity=".5"/><circle cx="${x.toFixed(1)}" cy="${m.toFixed(1)}" r="5" fill="${r.m?'var(--ink)':'var(--panel)'}" stroke="var(--ink)" stroke-width="1.8"/>`+
      `<text x="${W}" y="${(m+4.5).toFixed(1)}" text-anchor="end" class="el">${esc(rpRp(r.v))}</text>`;y+=hs[i];});
  L0.forEach((a,i)=>{const x=X(a.v),t=`${a.n} ${rpRp(a.v)}`,left=i===0?x+wd(a)>W:x<X(L0[0].v)||x+wd(a)>W;
    s+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${i*18+3}" y2="${H-20}" stroke="${a.c}" stroke-width="1.6"${a.d?' stroke-dasharray="5 3"':''}/><text x="${(left?x-6:x+6).toFixed(1)}" y="${i*18+14}" text-anchor="${left?'end':'start'}" class="el" style="fill:${a.c}">${esc(t)}</text>`;});
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(`${C.name}: value per share by method and by case. ${rows.map(r=>`${r.l} ${rpRp(r.v)}`).join(', ')}. ${L0.map(a=>`${a.n} ${rpRp(a.v)}`).join(', ')}.`)}">${s}</svg>`;
}
function rpDraw(root,C){const f={value:rpValuePic,earn:rpEarnPic};root.querySelectorAll('[data-pic]').forEach(h=>{const d=f[h.dataset.pic];if(d)fitted(h,W=>{h.innerHTML=d(W,C);});});}

/* ------------------------------------------------------------------ what the fund itself did with the share */
async function rpCases(t){
  let ri=own(()=>RI);if(!isRecord(ri))ri=await feed('research_index');
  const cs=records(ri&&ri.theses).filter(x=>x.ticker===t).sort((a,b)=>String(b.judged||b.drafted||'').localeCompare(String(a.judged||a.drafted||'')));
  if(cs.length&&/^research_doc_[a-z0-9_-]+$/.test(String(cs[0].doc||''))){const x=await feed(cs[0].doc);cs[0]=Object.assign({},cs[0],{years:rpN(asRecord(x&&x.ev).horizon_years)});}
  return cs;
}
function rpFund(C){
  const cs=C.cases;if(!cs.length)return'';
  const x=cs[0],yes=/^PASS/.test(String(x.verdict||'')),no=x.verdict==='KILL',held=cs.some(y=>y.status==='live'),pos=C.rating==='BUY'||C.rating==='ADD',neg=C.rating==='REDUCE'||C.rating==='SELL'||C.rating==='HOLD';
  const td=v=>v||'\u2014',link=y=>`#research/thesis/${esc(encodeURIComponent(y.id))}`;
  const t=rpTable(['','South Research','The fund'],[
    ['Decision',`<span class="${rpTone(C.rating)}">${esc(rpRate(C.rating))}</span>`,`<a href="${link(x)}">${esc(verdictWord(x.verdict,x.size_multiplier))}</a>`],
    ['Date',esc(day(C.date)),esc(day(x.judged||x.drafted))],
    ['Target',C.tp==null?'None':esc(rpRp(C.tp)),td(validNumber(x.target)?esc(rpRp(x.target)):'')],
    ['Looks ahead','12 months',td(esc(rpSpan(x.years)))]],{cls:'cr-pair'});
  const why=no&&x.kill_reason?(REASON[x.kill_reason]||rpPlain(x.kill_reason,C)):yes?(held?'The South Book holds the share.':ENTRY[x.entry_state]?ENTRY[x.entry_state]+(x.entry_state==='waiting'&&validNumber(x.entry)?`: it would buy at about ${rpRp(x.entry)}`:'')+'.':''):'';
  const most=validNumber(x.entry)?Number(x.entry)*(1+(Number(x.max_chase_pct)||0)/100):null,last=validNumber(x.price)?Number(x.price):C.price,dear=yes&&!held&&most!=null&&last!=null&&last>most;
  const end=pos&&no||neg&&yes?' Here they disagree.':pos&&dear?` Both like the share, but the fund pays ${rpRp(most)} at most and the last price is ${rpRp(last)}.`:pos&&yes||neg&&no?' Here they agree.':'';
  const more=cs.length>1?` The fund looked at this share ${cs.length===2?'twice':fmt0(cs.length)+' times'}; the ${cs.length===2?'other case':'earlier cases'} ${cs.length===2?'was':'were'} ${list(cs.slice(1,4).map(y=>`<a href="${link(y)}">${esc(lower(verdictWord(y.verdict,y.size_multiplier)))} on ${esc(day(y.judged||y.drafted))}</a>`))}.`:'';
  return `${t}<p class="cr-note">${esc(why)}${more} Research does not see what the fund holds, and the fund\u2019s Judge weighs the same share over a different time, so the two can disagree.${end}</p>`;
}

/* ------------------------------------------------------------------ text blocks and sections */
function rpBlock(b,C){
  const t=b.text;
  if(b.type==='subhead')return `<h3>${rpInline(t,C)}</h3>`;
  if(b.type==='list'||(Array.isArray(b.items)&&!t))return asArray(b.items).length?`<ul class="cr-ul">${asArray(b.items).map(x=>`<li>${rpInline(isRecord(x)?x.text:x,C)}</li>`).join('')}</ul>`:'';
  if(b.type==='table'||Array.isArray(b.rows))return asArray(b.rows).length?rpTable(asArray(b.head).map(x=>rpPlain(x,C)),asArray(b.rows).map(r=>asArray(r).map(x=>rpInline(x,C))),{cls:'cr-own'}):'';
  if(b.type==='background')return t?`<p class="cr-p cr-bg"><b>Background, from general knowledge and without a source.</b> ${rpInline(t,C)}</p>`:'';
  return t?`<p class="cr-p">${rpInline(t,C)}</p>`:'';
}
function rpSections(C){
  const used=new Set(),drawn=new Set();C.sections.forEach(s=>records(s.blocks).forEach(b=>{if(b.ref)used.add(b.ref);}));
  const piece=ref=>{const f=rpPiece[ref];if(!f||drawn.has(f))return null;drawn.add(f);const x=rpTry(()=>f(C),null);return x&&x.body?x:null;};
  return C.sections.map(s=>{const items=[];
    records(s.blocks).forEach(b=>{if(b.type==='block'||b.ref){const x=piece(b.ref);if(x)items.push(x);}else{C.cited=[];const h=rpBlock(b,C);if(h)items.push({text:true,html:h,cites:C.cited});C.cited=null;}});
    (rpHome[s.key]||[]).forEach(ref=>{if(used.has(ref))return;const x=piece(ref);if(!x)return;const i=items.findIndex(y=>y.text);if(x.size==='side'&&i>=0)items.splice(C.paper?i+1:i,0,x);else items.push(x);});
    return {key:s.key,title:rpPlain(s.title,C),items};}).filter(s=>s.items.length);
}
function rpFigure(f,C){
  if(C.paper)return rpA4().fig(f.title,f.body+(f.note?`<p class="cr-note">${esc(f.note)}</p>`:''),f.source,{wide:f.sheet==='wide'});
  return `<figure class="cr-fig cr-${f.size||'full'}"><figcaption>${esc(f.title)}</figcaption>${f.body}<p class="cr-note">${f.note?esc(f.note)+' ':''}Source: ${esc(f.source)}.</p></figure>`;
}
// Reading view: text on the left, beside it the figure that belongs to it and below that the sources of the same passage.
const rpTall=x=>{                                 // about how many pixels a passage or a figure takes, before it is drawn
  if(x.text)return Math.ceil(x.html.replace(/<[^>]*>/g,'').length/76)*25.6+14;const b=x.body,per=/cr-years/.test(b)?24:/cr-dt/.test(b)?46:99;
  return (/data-pic="value"/.test(b)?390:/data-pic/.test(b)?290:0)+95+b.split('<tr').slice(1).reduce((n,r)=>n+12+20.5*Math.max(1,...r.split(/<\/t[dh]>/).map(c=>Math.ceil(c.replace(/^[^<]*?>/,'').replace(/<[^>]*>/g,'').length/per))),0);};
function rpBeside(run,C){                         // as many sources as fit beside the text of the run
  const ids=[...new Set(run.flatMap(x=>x.cites||[]))].filter(k=>isRecord(C.sources[k])),free=run.reduce((n,x)=>n+(x.text?1:-1)*rpTall(x),0),room=Math.min(12,Math.floor((free-30)/60));
  if(!ids.length||room<1)return'';
  const li=ids.slice(0,room).map(k=>{const s=asRecord(C.sources[k]),t=esc(rpCut(rpTitle(s,C),110)),by=[rpPub(s.publisher,C),s.date?rpDay(s.date):''].filter(Boolean).join(', ');
    return `<li><b class="num">${esc(k)}</b><span>${rpWeb(s.url)?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${t}</a>`:t}${by?`<span class="cr-u">${esc(by)}</span>`:''}</span></li>`;}).join('');
  return `<aside class="cr-beside" aria-label="Sources of this passage"><h3>Sources of this passage</h3><ol>${li}</ol>${ids.length>room?`<p class="cr-u">${plural(ids.length-room,'more source')} in the <a href="#${C.id('sources')}">full list</a></p>`:''}</aside>`;
}
// A figure stands where the text names it, or as many paragraphs earlier as it needs to have text beside it down to its last line.
// What finds no text at all stands below the passage, two figures in a row.
function rpItems(items,C){
  const out=[];let seg=[];const run=(figs,texts)=>{const all=figs.concat(texts);if(!all.length)return;const h=all.map(x=>x.text?x.html:rpFigure(x,C)),b=rpBeside(all,C);if(b)h.splice(figs.length,0,b);out.push(`<div class="cr-run">${h.join('')}</div>`);};
  const flush=last=>{
    const T=seg.filter(x=>x.text),F=[],rest=[],tall=(a,b)=>T.slice(a,b).reduce((n,x)=>n+rpTall(x),0);let n=0;seg.forEach(x=>{if(x.text)n++;else F.push({x,at:n,h:rpTall(x)+24});});seg=[];
    while(F.length&&F.reduce((a,f)=>a+f.h,0)>tall(0)+150)rest.unshift(F.pop().x);
    let end=T.length;for(let k=F.length-1;k>=0;k--){let i=Math.min(F[k].at,end);while(i>0&&tall(i,end)<F[k].h-50)i--;F[k].at=end=i;}
    const at=[...new Set([0].concat(F.map(f=>f.at)))].sort((a,b)=>a-b);at.forEach((a,j)=>run(F.filter(f=>f.at===a).map(f=>f.x),T.slice(a,j+1<at.length?at[j+1]:T.length)));
    if(rest.length===1&&!last){seg=rest;return;}      // a single one waits for the next passage
    if(rest.length>1)out.push(`<div class="cr-figs">${rest.map(x=>rpFigure(x,C)).join('')}</div>`);else if(rest.length)out.push(rpFigure(Object.assign({},rest[0],{size:'full'}),C));
  };
  items.forEach(x=>{if(!x.text&&x.size!=='side'){flush();out.push(rpFigure(x,C));}else seg.push(x);});flush(true);return out.join('');
}

/* ------------------------------------------------------------------ the parts after the text */
const rpBooks={OPS:'Operations',IS:'Income statement',CF:'Cash flow',BS:'Balance sheet',RATIO:'Ratios'};
function rpModel(C){                              // on a sheet only as many years as fit beside the longest figure
  const a=asRecord(C.d.appendix),ps=asArray(a.periods),s=asRecord(a.sections);let cut=false,dash='';
  const out=Object.keys(rpBooks).filter(k=>records(s[k]).length).map(k=>{
    const rows=records(s[k]).filter(r=>!(C.d.industry==='PLANTATIONS'&&/^(?:strip_ratio|strip_ratio_line|royalty_rate)$/.test(r.key))),has=ps.filter(p=>rows.some(r=>validNumber(asRecord(r.values)[p])));let max=0;
    if(C.paper){const w=Math.max(...rows.flatMap(r=>has.map(p=>rpValue(asRecord(r.values)[p],r.unit,C).length)),4);max=Math.max(5,Math.min(12,Math.floor(505/(w*6.2+8))));if(has.length>max)cut=true;}
    dash=dash||rpDash(rows,rpYearSpan(has,max),C);
    return {key:k,title:rpBooks[k],body:rpYears(rows,ps,C,{max,trim:false})};}).filter(x=>x.body);
  const n=ps.filter(p=>Object.values(s).some(q=>records(q).some(r=>validNumber(asRecord(r.values)[p]))));
  return {list:out,cut,dash,last:n[n.length-1]};
}
function rpBasis(a){                              // "engine default: average of FY2023A (div(tax, pbt))" becomes a sentence
  const t=String(a.basis||'').trim();if(!a.engine_default)return t;
  const r=t.replace(/^engine default(?:\s+constant)?\s*[:;,]?\s*/i,'').replace(/\s*\(\s*div\([^()]*\)\s*\)/g,'').replace(/[\s.]+$/,'');
  return `The engine\u2019s standard value${r?`: ${r}`:''}.`;
}
function rpInputs(C){
  const as=records(C.d.assumptions);if(!as.length)return null;
  const ks=[...new Set(as.flatMap(a=>Object.keys(asRecord(a.values))))].filter(rpEst).sort().slice(0,5),lt=as.some(a=>validNumber(a.lt)),n=ks.length+(lt?2:1);
  const rows=as.map(x=>{const nums=ks.map(k=>asRecord(x.values)[k]).concat([x.value,x.lt]).filter(validNumber),th=x.unit!=='money'&&nums.some(v=>Math.abs(v)>=1e6),sc=v=>th&&validNumber(v)?Number(v)/1000:v,a=Object.assign({},x,{value:sc(x.value),lt:sc(x.lt)}),vals=ks.map(k=>sc(asRecord(x.values)[k])),one=validNumber(a.value)?a.value:null,dec=rpDec(a.unit,vals.concat([one,a.lt]),C),u=th?'thousand':a.key==='volume'?rpUnit('vol',C,'volume'):['pct','x','ratio','count','vol','price',null,undefined].includes(a.unit)?'':a.unit==='money'?C.moneyWord:a.unit==='ps'?rpUnit('ps',C):a.unit;
    const cell=v=>`<span>${rpFig(v,a.unit,dec)}</span>`,said=(one!=null&&!vals.some(validNumber)?[`${rpFig(one,a.unit,dec)} in every year`]:vals.map((v,i)=>`${rpYear(ks[i])} ${rpFig(v,a.unit,dec)}`)).concat(lt?`long run ${rpFig(a.lt,a.unit,dec)}`:[]).join(', ');
    return {a,lead:`<b>${esc(rpPlain(a.label||rpKeyWord(a.key,C),C))}.</b>`,name:`<b>${esc(rpPlain(a.label||rpKeyWord(a.key,C),C))}</b>${u?` <span class="cr-u">${esc(u)}</span>`:''}`,vals:(one!=null&&!vals.some(validNumber)?`<span class="cr-all">${rpFig(one,a.unit,dec)}<span class="cr-u"> in every year</span></span>`:vals.map(cell).join(''))+(lt?cell(a.lt):''),said,cells:`<td class="cr-l"><b>${esc(rpPlain(a.label||rpKeyWord(a.key,C),C))}</b>${u?` <span class="cr-u">${esc(u)}</span>`:''}</td>`+(one!=null&&!vals.some(validNumber)?`<td class="num" colspan="${ks.length||1}">${rpFig(one,a.unit,dec)}<span class="cr-u"> in every year</span></td>`:vals.map(v=>`<td class="num">${rpFig(v,a.unit,dec)}</td>`).join(''))+(lt?`<td class="num">${rpFig(a.lt,a.unit,dec)}</td>`:''),
      why:rpInline(rpBasis(a),C)+(asArray(a.sources).length&&!/\[S\d/.test(String(a.basis||''))?rpCite(asArray(a.sources).filter(x=>/^S\d+$/.test(x)).join(', '),C):'')};});
  if(C.paper){const head=`<thead><tr><th class="cr-l">Input</th>${ks.map(k=>`<th class="num">${esc(rpYear(k))}</th>`).join('')}${lt?'<th class="num">Long run</th>':''}</tr></thead>`,why=rows.filter(r=>r.why);
    return {n:as.length,html:`<div class="scroll cr-t"><table class="cr-in" style="--n:${n-1}">${head}<tbody>${rows.map(r=>`<tr>${r.cells}</tr>`).join('')}</tbody></table></div>${why.length?`<h3>The reasons</h3>${why.map(r=>`<p class="cr-p">${r.lead} ${r.why}</p>`).join('')}`:''}`};}
  const grid=`style="--n:${n-1}"`,line=(t,v,said)=>`<span class="cr-il">${t}</span><span class="cr-iv num" ${grid}${said?` role="img" aria-label="${esc(said)}"`:''}>${v}</span>`;
  return {n:as.length,html:`<div class="cr-inp"><div class="cr-ih" aria-hidden="true">${line('Input',ks.map(k=>`<span>${esc(rpYear(k))}</span>`).join('')+(lt?'<span>Long run</span>':''))}</div>${rows.map(r=>`<details><summary>${line(r.name,r.vals,r.said)}</summary><p>${r.why||'No reason is on file.'}</p></details>`).join('')}</div>`};
}
const rpSev={FATAL:'fatal',MATERIAL:'material',MINOR:'minor'},rpAns={accepted:'accepted',rebutted:'rebutted'};
function rpCounts(ch){
  const n=k=>ch.filter(c=>c.severity===k).length,r=k=>ch.filter(c=>c.response===k).length,s=[[n('FATAL'),'fatal if left standing'],[n('MATERIAL'),'material'],[n('MINOR'),'minor']].filter(x=>x[0]).map(x=>`${fmt0(x[0])} ${x[1]}`);
  const a=[[r('accepted'),'accepted'],[r('rebutted'),'rebutted']].filter(x=>x[0]).map(x=>`${x[1]} ${fmt0(x[0])}`);
  return `${plural(ch.length,'point')}${s.length?`: ${list(s)}`:''}.${a.length?` The analyst ${list(a)}.`:''}`;
}
const rpSecond={passed:'A second reviewer, working alone, read the finished report and had no objection.','objected, answered by the desk':'A second reviewer objected to the finished report, and the desk answered the objection before it was published.','not run for this version':'A second review was not run for this version.'};
const rpLean={neutral:'no lean in either direction',too_bearish:'a lean towards caution',too_bullish:'a lean towards optimism'};
function rpGate(id,C){
  const t=String(id||''),k=t.split('.'),l=x=>rpLow(C.keys[x]||rpWord[x]||String(x||'').replace(/_/g,' '));
  if(k[0]==='weights')return'Weights of the methods were changed';if(k[0]==='extreme_call')return'Far from the market price';if(k[0]==='calibration')return'Fit with the last reported year';
  if(k[0]==='drift')return `Drift: ${l(k[1])}`;if(k[0]==='konglo')return'Group premium';if(k[0]==='scenario')return k[1]==='symmetry'?`Bear and bull are uneven: ${l(k[3]||k[2])}`:({idle:'A step that changes nothing',unread:'A step that changes nothing',count:'Many steps in one case',bounds:'A large step in a case',price_driver:'A case without the main price',probabilities:'Odds of the cases',order:'Order of the cases'})[k[2]||k[1]]||'Bear and bull are not mirrored';
  if(k[0]==='horizon')return'Reserves and forecast years';if(k[0]==='royalty')return'Royalty rate';if(t==='nwc.balance_sheet'||t==='bridge.nwc')return'Working capital in the first year';if(t==='bridge.date')return'Net debt and cash flow start on different days';if(k[0]==='scale')return'Size measured against a restart';if(k[0]==='cost_of_debt')return'What the debt costs';if(k[0]==='restatement')return `Restated: ${l(String(k[1]).replace(/^bs_/,''))}`;return words(t.replace(/\./g,' '));
}
const rpUp=h=>h.replace(/^[a-z]/,x=>x.toUpperCase());
function rpReview(C){                             // [{key, title, intro, html}] ready for either view
  const r=C.review,p=C.people,ch=records(r.challenges),out=[],F=C.paper;
  const led=ch.filter(c=>/^L\d/.test(String(c.id||''))),red=ch.filter(c=>!led.includes(c)),by=c=>led.includes(c)?p.lead||'The sector lead':p.red||'Reviewer',no=c=>/^[A-Z]\d{1,3}$/.test(String(c.id||''))?c.id:'';      // C points come from the red team, L points from the sector lead who sent the report back
  const line=c=>[no(c),c.section?`on ${rpLow(rpPlain(c.section,C)).replace(/^(\d)/,'section $1')}`:'',rpSev[c.severity]||'',rpAns[c.response]||''].filter(Boolean).join(', ');
  if(ch.length){
    const at=ymd(r.attacked_at),late=at&&dayMs(C.date)-dayMs(r.attacked_at)>14*864e5;
    const intro=[red.length?`<b>${esc(p.red||'The reviewer')}</b> attacked the draft${at?` on ${esc(day(r.attacked_at))}`:''} and raised ${esc(rpCounts(red))}${late?' The report was finished later; its newest changes have not been attacked yet.':''}`:'',led.length?`<b>${esc(p.lead||'The sector lead')}</b> sent the report back before signing it, with ${esc(rpCounts(led))}`:'',ch.some(no)?'Other notes name the points by their number.':''].filter(Boolean).join(' ');
    out.push({key:'attack',title:'The attack and the answers',face:p.red,intro,html:ch.map(c=>{const top=rpTopic(c.category),q=`<p class="cr-p"><b>${esc(by(c))}:</b> ${rpUp(rpInline(c.challenge,C))}</p>`,a=c.answer?`<p class="cr-p"><b>Analyst:</b> ${rpUp(rpInline(c.answer,C))}</p>`:'';
      return F?`<h4>${esc(top)} <span class="cr-u">${esc(line(c))}</span></h4>${q}${a}`:`<details class="rsec cr-ch"><summary><span class="cr-cht">${esc(top)}</span> <span class="cr-u">${esc(line(c))}</span><span class="cr-chx">${esc(rpCut(rpCap(rpPlain(c.challenge,C)),170))}</span></summary><div class="cr-duel"><div>${q}</div><div>${a}</div></div></details>`;}).join('')});
  }
  const ck=asRecord(r.checklist),cks=Object.keys(ck).filter(k=>isRecord(ck[k]));
  if(cks.length){const n=cks.filter(k=>ck[k].status==='issue').length;
    out.push({key:'checklist',title:'The checklist',intro:`Every draft is read against the same ${fmt0(cks.length)} questions. ${n?`On ${fmt0(n)} of them the reviewer found something to correct.`:'The reviewer found nothing to correct.'}`,
      html:F?cks.map(k=>`<p class="cr-p"><b>${esc(rpTopic(k))}, ${ck[k].status==='issue'?'to correct':'in order'}.</b> ${rpInline(ck[k].note,C)}</p>`).join(''):rpTable(['Question','Finding'],cks.map(k=>[`<b>${esc(rpTopic(k))}</b><br><span class="cr-u">${ck[k].status==='issue'?'to correct':'in order'}</span>`,rpInline(ck[k].note,C)]),{cls:'cr-ck'})});}
  const q=asRecord(r.qc);
  if(q.verdict){
    const b=asRecord(q.bias),re=records(q.recomputed),fi=records(q.findings),sm=v=>{const n=rpN(v);if(n==null)return `<span class="cr-wrap">${esc(rpPlain(v,C))||'\u2014'}</span>`;const a=Math.abs(n);return fmt(n,a>=1000?0:a>=10?1:a>=1?2:4);};
    let h='';
    if(re.length)h+=rpTable(['Recomputed from the filings',{t:'Model',num:true},{t:'Filing',num:true},''],re.map(x=>[`${rpInline(x.item,C)}${x.source?`<br><span class="cr-u">${rpInline(x.source,C)}</span>`:''}`,sm(x.model),sm(x.filing),x.ok===true?(rpN(x.model)!=null&&rpN(x.filing)&&Math.abs(rpN(x.model)/rpN(x.filing)-1)>.005?'accepted':'agrees'):x.ok===false?'<span class="warnc">differs</span>':'']),{cls:'cr-qc'});
    if(fi.length)h+=`<ul class="cr-ul">${fi.map(x=>`<li>${no(x)?`<b>${esc(x.id)}.</b> `:''}${rpUp(rpInline(x.finding,C))}${x.answer?` <b>Answer:</b> ${rpInline(x.answer,C)}`:''}</li>`).join('')}</ul>`;
    out.push({key:'qc',title:'The check of the numbers',face:p.qc,intro:`<b>${esc(p.qc||'Quality control')}</b> ${q.verdict==='PASS'?'passed':'did not pass'} the report${q.at?` on ${esc(day(q.at))}`:''}${rpLean[b.direction]?` and found ${rpLean[b.direction]}`:''}.`,html:(b.note?`<p class="cr-p">${rpInline(rpCap(b.note),C)}</p>`:'')+h});
  }
  const fl=records(asRecord(r.gates).flags);
  const nf=fl.length,nb=fl.filter(x=>x.severity==='BLOCK').length,open=fl.some(x=>x.severity==='BLOCK'&&!x.justification),hold=open?'blocks publication until the desk has answered':'blocked publication until the desk had answered';
  if(nf)out.push({key:'flags',title:'Automatic alarms',intro:`The engine compares every report with its own rules and raised ${plural(nf,'alarm')} here. ${!nb?(nf===1?'It is a warning and does not block publication.':'They are warnings and do not block publication.'):nb===nf?`${nf===1?'It':'Each'} ${hold}.`:`${fmt0(nb)} of them ${open&&nb>1?hold.replace('blocks','block'):hold}, ${nf-nb===1?'the other is a warning':'the others are warnings'}.`}`,
    html:F?fl.map(x=>`<h4>${esc(rpGate(x.id,C))}</h4><p class="cr-p"><b>Alarm:</b> ${rpUp(rpInline(x.message,C))}</p><p class="cr-p"><b>The desk:</b> ${rpUp(rpInline(x.justification,C))||'No answer is on file.'}</p>`).join(''):rpTable(['Alarm','The desk\u2019s answer'],fl.map(x=>[`<b>${esc(rpGate(x.id,C))}</b><br>${rpUp(rpInline(x.message,C))}`,rpUp(rpInline(x.justification,C))||'No answer is on file.']),{cls:'cr-ck'})});
  const so=asRecord(r.signoff),sec=rpSecond[r.second_review];
  if(so.verdict||sec){const nt=String(so.notes||'').replace(/^APPROVED\s*(?:\u2014|-|:)?\s*(?:leave at signoff[^.;:]*[.;:]?\s*)?/i,'');
    out.push({key:'sign',title:'The signature',face:p.lead,intro:`${so.verdict?`<b>${esc(p.lead||'The sector lead')}</b>${p.lead&&p.leadTitle?`, ${esc(p.leadTitle)},`:''} ${so.verdict==='APPROVED'?'signed':'did not sign'} the report${so.at?` on ${esc(day(so.at))}`:''}.`:''}${sec?` ${esc(sec)}`:''}`,html:nt?`<p class="cr-p">${rpInline(rpCap(nt),C)}</p>`:''});}
  return out;
}
function rpSources(C){
  const ks=Object.keys(C.sources).sort((a,b)=>Number(a.slice(1))-Number(b.slice(1)));if(!ks.length)return'';
  return ks.map(k=>{const s=asRecord(C.sources[k]),u=rpWeb(s.url),h=rpSite(s.url),by=rpPub(s.publisher,C);
    const who=by||h,dt=s.date?rpDay(s.date):'';return `<p class="cr-src" id="${C.id('src-'+k)}"><b>${esc(k)}</b><span>${esc(rpTitle(s,C))}${/[.!?]$/.test(String(s.title||''))?'':'.'} ${u?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(who||'link')}</a>`:esc(who)}${dt?`${who?', ':''}${esc(dt)}`:''}${who||dt?'.':''}${C.paper&&C.ns?'':` <a class="cr-back" href="#${C.id('top')}" data-back>Back to the text</a>`}</span></p>`;}).join('');
}
function rpNews(C){
  const n=records(C.d.news).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));if(!n.length)return'';
  return rpTable(['Date','News'],n.slice(0,C.paper?12:40).map(x=>[esc(rpDay(x.date)),`${rpWeb(x.url)?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(rpPlain(x.title,C))}</a>`:esc(rpPlain(x.title,C))}<br><span class="cr-u">${esc([rpPub(x.publisher,C),x.materiality==='material'?'matters for the value':'minor'].filter(Boolean).join(', '))}</span>${x.note?`<br>${rpInline(x.note,C)}`:''}`]),{cls:'cr-dt'});
}
function rpVersions(C){
  if(!C.history.length)return'';
  return rpTable(['Version',{t:'Date'},'Kind','Rating',{t:'Target',num:true}],C.history.slice().reverse().map(h=>[esc(fmt0(h.version)),esc(day(h.date)),esc(rpCap(rpKind(h.type))),`<span class="${rpTone(h.rating)}">${esc(rpRate(h.rating))}</span>`,rpRates[h.rating]&&validNumber(h.tp)?esc(rpRp(C.tp!=null&&C.k!==1&&Number(h.version)===Number(C.m.version)?C.tp:Number(h.tp)/C.k)):'None']));   // today's target is the exact one, not the rounded old one divided
}
// short forms and house words are explained once, at the end: only those this report really uses
const rpShort=[['ADTV','value of the shares traded on an average day'],['AFFO','cash flow from operations after the spending that keeps the assets going'],['ASP','average selling price'],['bcm','bank cubic metre, rock measured before it is dug'],
  ['BEI, IDX','the Indonesia Stock Exchange','\\b(?:BEI|IDX)\\b'],['BI','Bank Indonesia, the central bank'],['bp','a hundredth of a percentage point','\\d ?bps?\\b'],['CAR','a bank\u2019s capital set against its risks'],
  ['CASA','current and savings accounts, the cheapest deposits of a bank'],['Card','the desk\u2019s written method for valuing one kind of company','\\b(?:method|house|valuation) cards?\\b|\\bthe card\\b|\\bcard[\u2019\']s\\b'],['COE','cost of equity, the yearly return shareholders ask for','\\bC[oO]E\\b'],['COGS','cost of the goods sold'],['CPO','crude palm oil'],
  ['CRP','the extra return asked for investing in Indonesia'],['CTI','a bank\u2019s costs as a share of its income'],['D&A','depreciation and amortisation'],['Data pack','the file of past figures every report starts from','\\b[Dd]ata[ -]pack'],
  ['DCF','discounted cash flow, what future cash flows are worth today'],['DDM','dividend discount model, what future dividends are worth today'],['Deck','South Research\u2019s own path of prices and rates, the same for every company','\\b[Dd]ecks?\\b'],['DMO','the part of the coal that must be sold in Indonesia'],
  ['DPK','the deposits of a bank\u2019s customers'],['DPS','dividend per share'],['EBIT','profit before interest and tax'],['EBITDA','profit before interest, tax, depreciation and amortisation'],
  ['Engine','the program that computes every figure from the inputs','\\b[Ee]ngine\\b'],['EPS','profit per share'],['ERP','the extra return asked for holding shares'],['ESDM','the ministry of energy and mineral resources'],
  ['EV','value of the whole business, its shares plus its net debt'],['FCA','the exchange\u2019s special board, where a share trades only in fixed auctions'],['FCFE','cash flow that is left for shareholders'],['FCFF','cash flow of the whole business, before lenders are paid'],
  ['FFB','fresh fruit bunches, the harvest of an oil palm'],['FY','financial year; A marks a reported figure, E an estimate','\\bFY ?\\d'],['GAR, NAR','two ways to state the heat in a kilogram of coal','\\b(?:GAR|NAR)\\b'],['Gate','a rule the engine tests before a report may appear','\\b(?:engine|calibration|drift|extreme[- ]call|quality|QC|blocking|symmetry) gates?\\b'],['HBA','the state\u2019s reference price for coal'],
  ['HPM','the state\u2019s reference price for ore'],['HSC','the exchange\u2019s list of shares that very few owners hold'],['IUP','a mining licence','\\bIUPK?\\b'],['KAP','the audit firm'],
  ['Konglo','a listed company of a large Indonesian business group','\\b[Kk]onglo\\b'],['LAR','loans at risk'],['LDR','loans as a share of deposits'],['LK','the company\u2019s financial statements'],
  ['LTM','the last twelve months'],['NAV','net asset value'],['NCI','the part that belongs to minority shareholders'],['NII','interest a bank earns less the interest it pays'],
  ['NIM','net interest income as a share of the assets that earn it'],['NOPAT','operating profit after tax'],['NPL','loans that are no longer repaid on time'],['NWC','working capital'],
  ['OJK','the financial regulator'],['P/BV','share price against book value per share','\\bP/BV?\\b|\\bPBV\\b'],['P/E','share price against profit per share'],['PBT','profit before tax'],
  ['PKPU','a debt standstill under a court'],['PSAK','the Indonesian accounting standards'],['Red team','the agent who attacks every report before it is published','\\b[Rr]ed[ -]team'],['RKAB','the yearly production plan of a mine, which the state must approve'],
  ['RNAV','net asset value with land and buildings at today\u2019s worth'],['ROE','profit as a share of the shareholders\u2019 capital'],['ROIC','profit as a share of all the capital in the business'],['RUPS','the shareholders\u2019 meeting','\\bRUPS(?:T|LB)?\\b'],
  ['RWA','a bank\u2019s assets weighted by risk'],['SG&A','selling and office costs'],['SOTP','sum of the parts, each business valued on its own'],['Shock','a change to one input in the bear or the bull case','\\b[Ss]hocks?\\b'],['Strip ratio','cubic metres of rock moved for each tonne of coal or ore','\\b[Ss]trip(?:ping)? ratio'],
  ['TP','target price'],['TR','total return, dividends included'],['TV','value of the years after the forecast'],['WACC','cost of capital, the average return lenders and shareholders ask for'],
  ['YoY','against the same time a year before'],['YTD','since the start of the year'],['ARPU','average revenue per user'],['BPJS','the state health and social insurance'],['CAGR','average growth a year'],['COD','the day a plant starts commercial operation'],['DSI','the state company through which some commodity exports have to pass'],['FTTH','a fibre line into the home'],['FWA','home internet over a mobile network'],['GWM','the reserves banks must hold at the central bank'],['HGBT','the capped gas price for selected industries'],['ICI','the Indonesian coal price index'],['JORC','the Australian standard for stating reserves'],['LCGC','low-cost green car'],['MMSCFD','million cubic feet of gas a day'],['NOII','a bank\u2019s income other than interest'],['PLN','the state power company'],['PLTU','a coal-fired power plant'],
  ['9M','the first nine months of the year','\\b9M[ -]?\\d']];
function rpWordsList(C){
  const t=JSON.stringify([asRecord(C.d.report).sections,C.fm,asRecord(C.d.review).challenges,C.d.assumptions])||'',has=rpShort.concat(C.people.director?[['Director',`${C.people.director}, who runs South Research`]]:[]).filter(([w,,re])=>new RegExp(re||`(?:^|[^A-Za-z0-9&])${w}(?![A-Za-z0-9&])`).test(t)).sort((a,b)=>a[0].localeCompare(b[0],'en',{sensitivity:'base'}));
  if(!has.length)return'';
  return C.paper?`<p class="cr-gl">${has.map(([w,m])=>`<b>${esc(w)}</b> ${esc(m)}`).join('; ')}.</p>`:`<dl class="cr-gd">${has.map(([w,m])=>`<div><dt>${esc(w)}</dt><dd>${esc(m)}</dd></div>`).join('')}</dl>`;
}
const rpWithSource=x=>{const t=String(x.event||''),more=[...new Set(String(x.source||'').match(/\bS\d{1,3}\b/g)||[])].filter(k=>!new RegExp(`\\b${k}\\b`).test(t));return t+(more.length?` [${more.join(', ')}]`:'');};
function rpCatalysts(C){
  const t=rpToday(),c=records(C.fm.catalysts).slice().sort(rpByDate);if(!c.length)return'';
  return rpTable(['Date','What to watch'],c.map(x=>{const i=rpIso(x.date);return [`${esc(rpDay(x.date))}${i&&i<t&&!/^from\b/i.test(String(x.date))?'<br><span class="cr-u">date passed</span>':''}`,rpInline(rpWithSource(x),C)];}),{cls:'cr-dt'});
}
function rpKeyData(C){
  const k=C.key,m=C.row,o=[];const add=(l,v)=>{if(v)o.push([l,v]);},mc=validNumber(m.mcap_idr)?m.mcap_idr:k.mcap_idr,ad=validNumber(m.adtv_idr)?m.adtv_idr:k.adtv_3m_idr;
  add('Market value',validNumber(mc)?esc(moneyC(mc,'IDR')):'');add('Traded a day',validNumber(ad)?esc(moneyC(ad,'IDR')):'');add('Shares',validNumber(k.shares_m)?esc(fmt(Number(k.shares_m)*C.k/1000,2))+'bn':'');
  add('Free float',validNumber(k.free_float_pct)?esc(fmt(k.free_float_pct,1))+'%':'');
  add(`52 weeks to ${dayShort(C.dateThen||C.date)}`,validNumber(k.w52_low)&&validNumber(k.w52_high)?k.w52_low===k.w52_high?esc(rpRp(k.w52_low/C.k)):`${esc(rpRp(k.w52_low/C.k))}${C.paper?'<br class="cr-nl">':''} to ${esc(fmt0(k.w52_high/C.k))}`:'');add('Listed since',ymd(k.listing_date)?esc(day(k.listing_date)):'');
  add('Accounts in',C.ccy==='USD'?'US dollars':'rupiah');return o;
}
rpPiece['front:dates']=C=>{const h=rpCatalysts(C);return h?{title:'Dates to watch',body:h,source:'company calendar and Six South estimates',size:'side'}:null;};
rpHome.s7=['front:dates'];
const rpDates=C=>{                                // the next dates only; section 7 has them all
  const t=rpToday(),all=records(C.fm.catalysts).slice().sort(rpByDate),c=all.filter(x=>{const i=rpIso(x.date);return !i||i>=t;}).slice(0,3);
  return c.length?`<div class="a4-box cr-dates"><div class="a4-sect">Next dates</div>${c.map(x=>`<p><b>${esc(rpDay(x.date))}</b> ${esc(rpCut(rpPlain(x.event,C),110))}</p>`).join('')}</div>`:'';};

/* ------------------------------------------------------------------ the two views */
const rpParts=C=>{                                // what follows the text, the same in both views: [key, title, html]
  const M=rpTry(()=>rpModel(C),{list:[]}),I=rpTry(()=>rpInputs(C),null),R=rpTry(()=>rpReview(C),[]),A=rpA4(),out=[],P=C.paper;
  if(M.list.length)out.push(['model','The model in full',P?M.list.map(x=>A.fig(x.title,x.body,'company filings, Six South estimates',{wide:true})).join('')
    :M.list.map(x=>`<details class="rsec"${x.key==='IS'?' open':''}><summary>${esc(x.title)}</summary>${x.body}</details>`).join(''),
    `Money in ${C.moneyWord} unless stated. E marks an estimate.${M.dash||''}${M.cut&&M.last?` The model runs to ${rpYear(M.last).replace('E','')}${C.book?'; the Excel file has every year':'; the reading view has every year'}.`:''}`]);
  const facts=h=>/\bF\d{1,3}\b/.test(h)?' A mark such as F12 is an entry in the desk\u2019s own list of quoted facts, which is not published.':'';
  if(I)out.push(['inputs','Every input and its reason',I.html,`${plural(I.n,'input')}, ${I.n===1?'':'each '}with the path the desk chose and why.${facts(I.html)}`]);
  if(R.length)out.push(['review','How the report was tested',R.map(x=>P?`<h3>${esc(x.title)}</h3><p>${x.intro}</p>${x.html}`:
    `<div class="cr-part"><div class="cr-ph">${x.face?face(x.face,40):''}<div><h3>${esc(x.title)}</h3><p>${x.intro}</p></div></div>${x.html}</div>`).join(''),facts(R.map(x=>x.html).join('')).trim()]);
  const s=rpTry(()=>rpSources(C),'');if(s)out.push(['sources','Sources',s,`${plural(Object.keys(C.sources).length,'source')}. The marks in the text lead here. The date is the day of publication or, where that is not known, the day the desk stored the page.`]);
  const n=rpTry(()=>rpNews(C),'');if(n){const k=records(C.d.news).length,m=C.paper?12:40;out.push(['news','News on the company',n,`${k>m?`The ${fmt0(m)} latest of ${fmt0(k)} items the news desk collected.`:'Collected by the news desk.'} News can prompt an update of the report.`]);}
  const v=rpTry(()=>rpVersions(C),'');if(v)out.push(['versions','Versions of this report',v,[C.k!==1?'Targets are in today\u2019s shares.':'',C.suspended?'The rating and the target of the latest version are withdrawn.':''].filter(Boolean).join(' ')]);
  const g=rpTry(()=>rpWordsList(C),'');if(g)out.push(['words','Words and short forms',g,'']);
  out.push(['fine','The fine print',A?A.disclosures(own(()=>L)||CV.limits):'','']);
  return out;
};
const rpThesis=C=>{const t=asArray(C.fm.thesis).filter(x=>String(x||'').trim());return t.length?`<ul class="cr-ul cr-arg">${t.map(x=>`<li>${rpInline(x,C)}</li>`).join('')}</ul>`:'';};
const rpWideToc=C=>window.innerWidth>=(C.paper?1080:1280);
const rpToc=(toc,C)=>`<details class="cr-toc"${rpWideToc(C)?' open':''}><summary>Contents</summary><nav aria-label="Contents of the report">${toc.map(([k,t])=>`<a href="#${C.id(k)}" data-to="${esc(k)}"><span>${esc(t)}</span>${C.paper?'<span class="cr-pg num"></span>':''}</a>`).join('')}</nav></details>`;
function rpCrew(C){
  const p=C.people,qc=isRecord(C.review.qc)&&C.review.qc.verdict,row=(n,w,t)=>n?`<div class="cr-one">${face(n,32)}<span><b>${esc(n)}</b><span class="cr-u">${esc(w)}${t?`<br>${esc(t)}`:''}</span></span></div>`:'';
  return `<div class="cr-crew"><h3>Who made this report</h3><p class="cr-u">Written by an analyst of the ${esc(C.desk.name||'coverage')} desk.</p>${row(p.red,'attacked the draft',p.redTitle)}${qc?row(p.qc,'checked the numbers',p.qcTitle):''}${row(p.lead,'signed it',p.leadTitle)}${row(p.director,'runs South Research','')}</div>`;
}
function rpBar(C){
  const on=C.paper,desk=C.d.desk&&C.desk.name?`<a href="#coverage/desk/${esc(encodeURIComponent(C.d.desk))}">${esc(C.desk.name)} desk</a>`:'';
  return `<div class="cr-top" id="${C.id('top')}"><nav class="rcrumb" aria-label="Where this report belongs"><a href="#coverage/screener">All companies</a>${desk}</nav>`+
    `<div class="seg" role="group" aria-label="View of the report"><button type="button" data-cr="a4"${on?' class="on"':''} aria-pressed="${on}">Paper</button><button type="button" data-cr="web"${on?'':' class="on"'} aria-pressed="${!on}">Reading</button></div>`+
    `<button type="button" class="rbtn" data-cr="print">Print or save as PDF</button>${C.book?`<a class="rbtn" href="${esc(C.book)}" download>Excel model</a>`:''}</div>`;
}
function rpReading(C){
  const toc=[['s0','Overview']],sec=(k,t,h,note)=>{if(!h)return'';toc.push([k,t]);return `<section class="cr-sec" id="${C.id(k)}"><h2>${esc(t)}</h2>${note?`<p class="cr-in1">${esc(note)}</p>`:''}${h}</section>`;};
  const price=rpPiece['chart:price'](C),fund=rpFund(C),keys=rpKeyData(C);
  const body=rpSections(C).map(s=>sec(s.key,s.title,rpItems(s.items,C))).join('')+rpParts(C).map(x=>sec(x[0],x[1],x[2],x[3])).join('');
  const cells=rpCells(C).map(([k,v,c,s])=>`<div class="cell"><div class="k">${esc(k)}</div><div class="v${c?' '+esc(c):''}">${v}</div>${s?`<div class="s">${esc(s)}</div>`:''}</div>`).join('');
  return `<article class="cr-web">${rpBar(C)}<header class="cr-head"><h1>${esc(C.name)} <span>${esc(C.code)}</span></h1><p class="cr-line">${esc(C.headline)}</p></header>`+
    `<div class="strip cr-strip${rpCells(C).length===5?' cr-n5':''}">${cells}</div>${rpNotices(C)}<p class="cr-by">${rpByline(C)}</p>`+
    `<div class="cr-lay">${rpToc(toc,C)}<div class="cr-main"><section class="cr-sec cr-first" id="${C.id('s0')}">${price?rpFigure(price,C).replace('cr-fig cr-side','cr-fig cr-side cr-px'):''}${fund?rpFigure({title:'What the fund did',body:fund,source:'the fund\u2019s own case, South Research',size:'side'},C).replace(/ ?Source: [^<]*<\/p><\/figure>$/,'</p></figure>'):''}${keys.length?`<figure class="cr-fig cr-side"><figcaption>Key figures</figcaption><div class="cr-keys">${keys.map(([k,v])=>`<div><span class="k">${esc(k)}</span><span class="v num">${v}</span></div>`).join('')}</div></figure>`:''}`+
    `<p class="cr-p cr-open">${rpInline(C.fm.summary,C)}</p>${rpThesis(C)?`<h3>The argument in short</h3>${rpThesis(C)}`:''}</section>${body}</div></div></article>`;
}
function rpSheets(C){                             // the paper itself, without the controls around it
  const A=rpA4();A.inject();A.resetFigures();const toc=[['s0','Front page']];
  const h2=(k,t,note)=>{toc.push([k,t]);return `<h2 class="a4-h2" id="${C.id(k)}">${esc(t)}${note?`<small>${esc(note)}</small>`:''}</h2>`;};
  const price=rpPiece['chart:price'](C),fund=rpFund(C),keys=rpKeyData(C);
  const right=`<p class="cr-p cr-open">${rpInline(C.fm.summary,C)}</p>${price?rpFigure(price,C):''}${fund?A.fig('What the fund did',fund,''):''}${rpThesis(C)?`<h3>The argument in short</h3>${rpThesis(C)}`:''}`;
  const left=`${keys.length?`<div class="a4-box"><div class="a4-sect">Key figures</div>${A.kv(keys)}</div>`:''}${rpDates(C)}`;
  const full=rpSections(C).map(s=>h2(s.key,s.title)+A.flow(s.items.map(x=>({html:x.text?x.html:rpFigure(x,C),text:x.text})))).join('')+rpParts(C).map(x=>!x[2]?'':x[0]==='model'?`${h2(x[0],x[1])}<p>${esc(x[3])}</p>${x[2]}`:h2(x[0],x[1],x[3])+x[2]).join('');
  const hdr={division:'South Research',kind:'Company report',region:'Indonesia',sector:C.sector,ticker:C.d.ticker,name:C.name,date:C.date};
  const lead=`<span id="${C.id('s0')}"></span>${A.strip(rpCells(C))}${rpNotices(C)}<p class="a4-byline">${rpByline(C)}</p>`;
  return {toc,html:A.doc([A.page({hdr,n:1,total:1,title:'Front page',cover:{kicker:'',title:C.name,sub:C.code,headline:C.headline},lead,left,right,full})],'<span class="a4-pages-count"></span>')};
}
function rpPaper(C){
  const s=rpSheets(C),v=rpVersions(C);
  return `<div class="cr-page">${rpBar(C)}<div class="cr-paper"><div class="cr-rail">${rpToc(s.toc,C)}</div>${s.html}<aside class="cr-rail cr-rail2">${rpCrew(C)}${v&&C.history.length>1?`<div class="cr-crew"><h3>Versions</h3>${v}</div>`:''}</aside></div></div>`;
}

/* ------------------------------------------------------------------ page, controls, printing */
let rpNow=null;                                   // the report on screen: {my, d, cases}
const rpMode=()=>{const A=rpA4();return A?A.getView(rpKEY):'web';};
function rpPages(root){                           // page numbers in the contents
  root.querySelectorAll('.cr-toc a[data-to]').forEach(a=>{const t=PAGE.getElementById(a.getAttribute('href').slice(1)),p=t&&t.closest('section.a4'),s=a.querySelector('.cr-pg');if(s&&p)s.textContent=p.dataset.page||'';});
}
function rpSpy(my){                               // marks the section on screen in the contents
  const v=view(),links=[...v.querySelectorAll('.cr-toc a[data-to]')],at=links.map(a=>PAGE.getElementById(a.getAttribute('href').slice(1)));let queued=false;
  const mark=()=>{queued=false;if(!live(my)||!v.contains(links[0])){window.removeEventListener('scroll',on);return;}
    let k=0;at.forEach((e,i)=>{if(e&&e.getBoundingClientRect().top<190)k=i;});
    links.forEach((a,i)=>{if((i===k)!==a.classList.contains('on')){a.classList.toggle('on',i===k);if(i===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');}});
    if(rpNow&&rpNow.my===my)rpNow.at=k?links[k].dataset.to:null;};
  const on=()=>{if(!queued){queued=true;requestAnimationFrame(mark);}};
  if(links.length){window.addEventListener('scroll',on,{passive:true});mark();}
}
function rpFit(my,v){                             // a table by year drops the oldest years, then the last one, until it fits its place
  let q=false;const fit=()=>{q=false;if(!live(my)){window.removeEventListener('resize',on);return;}v.querySelectorAll('.cr-web .cr-years').forEach(t=>{const b=t.parentElement,over=()=>b.scrollWidth>b.clientWidth+1;if(!b.clientWidth)return;t.classList.remove('cr-n1','cr-n2','cr-n3');['cr-n1','cr-n2','cr-n3'].some(c=>{if(!over())return true;t.classList.add(c);return false;});});};
  const on=()=>{if(!q){q=true;requestAnimationFrame(fit);}};window.addEventListener('resize',on);v.querySelectorAll('.cr-web details.rsec').forEach(d=>d.addEventListener('toggle',on));fit();
}
function rpShow(my,d,cases,mode,focus){
  const A=rpA4(),paper=mode==='a4'&&!!A,C=rpContext(d,cases,{paper});rpStyle();
  if(!put(my,paper?rpPaper(C):rpReading(C)))return;
  const v=view(),keep=rpNow&&rpNow.d===d?rpNow.at:null;rpNow={my,d,cases,at:null};
  if(/^#coverage\//.test(location.hash)){PAGE.title=`${C.code}, ${C.name}, report of ${day(C.date)}, Six South Capital`;CV.named=[CV.at,PAGE.title];}
  v.querySelectorAll('[data-cr]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.cr;if(k==='print'){rpPrint();return;}if(A)A.setView(rpKEY,k);address('report/'+encodeURIComponent(d.ticker),{});rpShow(my,d,cases,k,k);}));
  v.querySelectorAll('.cr-toc a').forEach(a=>a.addEventListener('click',e=>{const t=a.closest('details'),s=PAGE.getElementById(a.getAttribute('href').slice(1));if(!s)return;e.preventDefault();e.stopPropagation();
    if(t&&!rpWideToc(C))t.open=false;if(!s.hasAttribute('tabindex'))s.setAttribute('tabindex','-1');s.scrollIntoView({block:'start'});s.focus({preventScroll:true});}));
  rpDraw(v,C);if(!paper)rpFit(my,v);
  const done=()=>{if(!live(my))return;rpPages(v);rpSpy(my);const t=keep&&PAGE.getElementById(C.id(keep));if(t)t.scrollIntoView({block:'start'});if(focus){const b=v.querySelector(`[data-cr="${focus}"]`);if(b)b.focus({preventScroll:true});}};
  const doc=paper?v.querySelector('.a4-doc'):null;if(doc)A.paginate(doc).then(done,done);else{done();if(A&&A.fonts)setTimeout(()=>{if(live(my))A.fonts();},1500);}      // the sheets for printing need every font at hand
}
// Printing always gives the paper view. When the sheets are not on screen they are built beside the page and removed again.
function rpHost(now){
  const A=rpA4();if(!A||!rpNow||!live(rpNow.my))return null;const v=view();if(!v||v.style.display==='none'||v.querySelector('.a4-doc .a4-fixed'))return null;
  rpDropHost();const C=rpContext(rpNow.d,rpNow.cases,{paper:true,ns:'print-'}),h=PAGE.createElement('div');h.className='cr-host';h.setAttribute('aria-hidden','true');h.innerHTML=rpSheets(C).html;v.append(h);rpDraw(h,C);
  return A.paginate(h.querySelector('.a4-doc'),{force:true,now:!!now});
}
function rpDropHost(){const v=view(),h=v&&v.querySelector('.cr-host');if(h)h.remove();}
function rpPrint(){const A=rpA4(),w=rpHost();if(!A){window.print();return;}if(w)w.then(()=>A.print());else A.print();}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){window.addEventListener('beforeprint',()=>{if(!inside('.cr-host')&&rpHost(true)){const A=rpA4();if(A.printOn)A.printOn();}},{capture:true});window.addEventListener('afterprint',()=>rpDropHost());}

async function pageReport(my,ticker,q){
  rpStyle();let t=String(ticker||'').toUpperCase().trim();if(t&&!t.includes('.'))t+='.JK';
  const back='<div class="cr-top"><nav class="rcrumb"><a href="#coverage/screener">All companies</a></nav></div>',head=x=>`${back}<div class="pagehead"><div><h1>${esc(x)}</h1></div></div>`;
  put(my,back+wait(`Opening the report on ${code(t)||'the company'}.`));jump(0);
  const [d,,,cases]=await Promise.all([t?loadDoc(t):null,loadIndex(),loadDrivers(),t?rpCases(t).catch(()=>[]):[],own(()=>L)||CV.limits?null:feed('limits').then(v=>{CV.limits=v;},()=>{})]);if(!live(my))return;
  if(!d||!isRecord(d.report)||!records(d.report.sections).length){
    const r=rowOf(t),n=r?nameOf(r):code(t)||'Company report',more=' <a href="#coverage/screener">See all companies</a>';
    put(my,head(n)+`<div class="empty">${!t?`Choose a company to read its report.${more}`:!CV.index?'The report cannot be read right now. Please try again later.':!r?`No company with the code ${esc(code(t))} is on the list.${more}`:r.published?`The report on ${esc(n)} cannot be read right now. Please try again later.${more}`:`South Research has not published a report on ${esc(n)} yet.${more}`}</div>`);return;
  }
  const want=q&&q.view,ok=rpTry(()=>{rpShow(my,d,cases||[],want==='paper'?'a4':want==='reading'?'web':rpMode());return true;},false);
  if(!ok){const r=rowOf(t),n=r?nameOf(r):code(t);put(my,head(n)+`<div class="empty">The report on ${esc(n)} cannot be shown right now. Please try again later. <a href="#coverage/screener">See all companies</a></div>`);}
}

function rpStyle(){
  if(PAGE.getElementById('cr-style'))return;const s=PAGE.createElement('style');s.id='cr-style';s.textContent=rpCSS;PAGE.head.insertBefore(s,PAGE.getElementById('a4-style'));
}
const rpTocTop=v=>`${v} .cr-toc{position:static;max-height:none;margin:0 0 18px}${v} .cr-toc>summary{border:1px solid var(--hair);border-radius:var(--r);padding:8px 14px;font-size:14px;margin:0}${v} .cr-toc[open]>summary{margin-bottom:8px}${v} .cr-toc>summary::after{content:'Show';float:right;font-weight:400;color:var(--muted)}${v} .cr-toc[open]>summary::after{content:'Hide'}`;
const rpCSS=`
.cr-top{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;margin:20px 0 14px;scroll-margin-top:120px}
.cr-top .rcrumb{margin:0 auto 0 0;display:flex;gap:4px 18px;flex-wrap:wrap}
.cr-top .rbtn,.cr-top .seg button{min-height:32px}.cr-top .rbtn{display:inline-flex;align-items:center}
.cr-u{font-weight:400;font-size:12.5px;color:var(--muted)}
.cr-flags{margin:16px 0 0;display:grid;gap:8px}
.cr-flag{border-left:3px solid var(--warn);padding:2px 0 2px 14px;color:var(--ink2);max-width:92ch}.cr-flag.info{border-left-color:var(--dim)}.cr-flag b{color:var(--ink);font-weight:600}
.cr-by{color:var(--muted);font-size:13.5px;margin:14px 0 0}.cr-by b{color:var(--ink2);font-weight:600}
.cr-fn{white-space:nowrap;font-size:12px;line-height:0;margin-left:2px;font-family:var(--cond);color:var(--muted)}.cr-fn.cr-long{white-space:normal}.cr-fn a{text-decoration:none}.cr-fn a:hover{text-decoration:underline}
.cr-s{text-decoration:none}.cr-s:hover{text-decoration:underline}
.cr-list,.cr-ul{margin:0 0 14px 20px;padding:0}.cr-list li,.cr-ul li{margin:6px 0}
/* reading view */
.cr-head h1{font-size:30px;letter-spacing:-.01em;line-height:1.2}.cr-head h1 span{font-weight:400;font-size:20px;color:var(--muted);letter-spacing:0;margin-left:6px}
.cr-line{font:400 20px/1.42 var(--voice);color:var(--ink2);margin:6px 0 0;max-width:68ch}
.cr-strip .v{white-space:normal}@media (min-width:761px){.cr-strip.cr-n5{grid-template-columns:repeat(4,minmax(0,1fr)) minmax(0,1.42fr)}}@media (min-width:761px) and (max-width:900px){.cr-strip.cr-n5{grid-template-columns:minmax(0,.8fr) repeat(3,minmax(0,1fr)) minmax(0,1.36fr)}.cr-strip.cr-n5 .cell{padding-left:10px;padding-right:6px}.cr-strip.cr-n5 .cell:first-child{padding-left:0}}
.cr-lay{display:grid;grid-template-columns:200px minmax(0,1fr);gap:0 40px;margin-top:30px;align-items:start}
.cr-toc>summary{font-weight:600;font-size:15px;cursor:pointer;list-style:none;margin-bottom:8px}.cr-toc>summary::-webkit-details-marker{display:none}
.cr-toc{position:sticky;top:112px;max-height:calc(100vh - 128px);overflow-y:auto;scrollbar-width:thin}
.cr-toc a{display:flex;justify-content:space-between;gap:10px;padding:5px 0 5px 12px;border-left:2px solid var(--hair);color:var(--muted);text-decoration:none;font-size:13.5px;line-height:1.35}
.cr-toc a:hover{color:var(--ink)}.cr-toc a.on{color:var(--ink);border-left-color:var(--ink);font-weight:600}
.cr-pg{font-size:13px;font-weight:400}
.cr-sec{margin:0 0 38px;scroll-margin-top:112px}.cr-page [id^="cv-"]:not(.cr-src){scroll-margin-top:136px}.cr-sec:focus,.a4-h2:focus{outline:none}.cr-sec::after{content:"";display:block;clear:both}
.cr-sec>h2{font-size:21px;letter-spacing:-.008em;border-top:1px solid var(--hair);padding-top:16px;margin:0 0 12px;clear:both}
.cr-sec h3{font-size:15px;margin:20px 0 6px}
.cr-in1{color:var(--ink2);max-width:78ch;margin:0 0 12px}
.cr-web .cr-p,.cr-web .cr-ul{font-family:var(--voice);font-size:16px;line-height:1.6;color:var(--ink2);overflow-wrap:break-word}
.cr-web .cr-p{margin:0 0 14px}.cr-web .cr-p strong,.cr-web .cr-ul strong,.cr-web .cr-p b{color:var(--ink)}
.cr-run{display:flow-root}.cr-web :is(.cr-run,.cr-first)>:is(.cr-p,.cr-ul,h3,.cr-t){max-width:620px}
.cr-beside{float:right;clear:right;width:calc(100% - 660px);position:sticky;top:118px;margin:2px 0 26px}.cr-beside h3{font-size:13px;margin:0 0 4px;color:var(--ink2)}.cr-beside ol{list-style:none;margin:0;padding:0}
.cr-beside li{display:grid;grid-template-columns:32px minmax(0,1fr);padding:6px 0;border-top:1px solid var(--hair2);font-size:13px;line-height:1.4;overflow-wrap:anywhere}.cr-beside li b{font-weight:600;color:var(--muted)}.cr-beside li a{color:var(--ink2);text-decoration:none}.cr-beside li a:hover{text-decoration:underline}.cr-beside .cr-u{display:block}
.cr-web .cr-open{font-size:18px;line-height:1.52;color:var(--ink)}
.cr-bg{border-left:2px solid var(--hair);padding-left:14px}.cr-bg>b{display:block;font:400 12.5px/1.5 var(--font);color:var(--muted)!important}
.cr-fig{background:var(--panel);border:1px solid var(--hair);border-radius:var(--r);margin:4px 0 24px;min-width:0;padding:12px 16px 12px}
.cr-fig>figcaption{font-size:15px;font-weight:600;line-height:1.35;margin-bottom:8px}
.cr-note{font-size:12.5px;line-height:1.5;color:var(--muted);margin:8px 0 0;max-width:none}
.cr-side{float:right;clear:right;width:calc(100% - 660px)}.cr-full{clear:both}.cr-figs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px;clear:both;align-items:start}.cr-figs>.cr-fig{float:none;width:auto}.cr-gd{margin:0;columns:2;column-gap:36px;font-size:14px}.cr-gd>div{break-inside:avoid;display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;padding:6px 0;border-bottom:1px solid var(--hair2)}.cr-gd dt{font-weight:600}.cr-gd dd{margin:0;color:var(--ink2)}.cr-gl b{font-weight:600}.cr-full .cr-kv{max-width:620px}.cr-two .cr-kv{max-width:none}.cr-figs>:last-child:nth-child(odd){grid-column:1/-1}
.cr-t table{font-size:13.5px}.cr-t th,.cr-t td{padding:5px 0 5px 10px}.cr-t :is(th,td).cr-l{padding-left:0;text-align:left}.cr-t :is(th,td):last-child{padding-right:0}
.cr-t tbody tr:hover td{background:transparent}.cr-t tr.cr-sum td{font-weight:600}.cr-t td .cr-u{white-space:normal}
.cr-web .rsec .cr-years :is(th,td).cr-l{position:sticky;left:0;background:var(--bg);white-space:normal;min-width:112px}.cr-years :is(th,td).num{padding-left:7px;padding-right:7px}.cr-years .est{background:var(--panel2)}
.cr-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px 36px;align-items:start}
.cr-grid h4{font-size:14px}.cr-grid .cr-u{margin:0 0 4px}.cr-gridt td.num{font-size:13.5px}.cr-mid{outline:1.5px solid var(--ink);outline-offset:2px;font-weight:600}
.cr-scenes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px}
.cr-sc{min-width:0}.cr-sch b{display:block}.cr-sch .cr-u{display:block;line-height:1.4}.cr-scv{display:block;font-size:23px;font-weight:600;line-height:1.25}
.cr-shk{list-style:none;margin:10px 0 8px;padding:8px 0;border-top:1px solid var(--hair2);border-bottom:1px solid var(--hair2);font-size:13.5px;color:var(--ink2)}.cr-shk b{color:var(--ink);font-weight:600}
.cr-web .cr-sct .cr-p{font-size:15px;line-height:1.55;margin:8px 0 0}
.cr-pic{margin:0 0 8px}
.cr-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:0 28px}
.cr-keys>div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--hair2);font-size:13.5px}.cr-keys .k{color:var(--muted)}.cr-keys .v{white-space:nowrap}
.cr-part{margin:0 0 30px}.cr-ph{display:flex;gap:14px;align-items:flex-start;margin:0 0 10px}.cr-ph h3{margin:0 0 2px}.cr-ph p{color:var(--ink2);max-width:86ch}
.cr-web .cr-ch>summary{font-weight:400;padding:10px 0}.cr-cht{font-weight:600}.cr-ch .cr-chx{display:block;font:400 15px/1.5 var(--voice);color:var(--ink2);max-width:100ch;padding-left:18px}.cr-ch[open] .cr-chx{display:none}
.cr-web .cr-part>.cr-p,.cr-web .cr-part>.cr-ul{max-width:78ch}.cr-web .cr-ck td:nth-child(2){font:400 15px/1.5 var(--voice)}
.cr-wrap{white-space:normal;overflow-wrap:anywhere}
.cr-inp details,.cr-ih{border-bottom:1px solid var(--hair2)}.cr-inp summary,.cr-ih{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,54%);gap:0 16px;padding:7px 0;font-size:13.5px;align-items:baseline}.cr-ih{color:var(--muted);font-size:12.5px}
.cr-inp summary{cursor:pointer;list-style:none}.cr-inp summary::-webkit-details-marker{display:none}.cr-inp summary:hover{background:var(--panel)}.cr-inp summary b{font-weight:500}.cr-inp summary b::before{content:"";display:inline-block;border:4px solid transparent;border-left:6px solid var(--muted);border-right:0;margin-right:8px}.cr-inp details[open] summary b::before{border:4px solid transparent;border-top:6px solid var(--muted);border-bottom:0;margin-right:6px;vertical-align:2px}.cr-ih .cr-il{padding-left:14px}
.cr-iv{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));text-align:right}.cr-iv .cr-all{grid-column:span 5}.cr-inp p{font:400 15px/1.55 var(--voice);color:var(--ink2);max-width:78ch;margin:2px 0 14px 14px;overflow-wrap:anywhere}
.cr-duel{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 36px;padding:10px 0 4px}.cr-web .cr-duel .cr-p{font-size:15px;line-height:1.55}
.cr-ck td{padding-top:9px;padding-bottom:9px}.cr-ck td:first-child{width:32%}.cr-ck td{color:var(--ink2)}.cr-ck td b{color:var(--ink);font-weight:600}
.cr-dt td:first-child{white-space:nowrap;width:96px}
.cr-why td{color:var(--ink2);padding-top:0!important}.cr-why summary{cursor:pointer;color:var(--link);font-size:12.5px;padding:2px 0 6px}.cr-why p{max-width:96ch;margin:2px 0 10px}
.cr-in tr.a4-keepnext td{border-bottom:none}
.cr-src{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 8px;padding:6px 0;border-bottom:1px solid var(--hair2);font-size:13.5px;color:var(--ink2);scroll-margin-top:130px;overflow-wrap:anywhere}.cr-src>b{font-family:var(--cond);font-weight:600;color:var(--ink)}
.cr-src:focus{outline:none;background:var(--panel2)}.cr-back{display:none;margin-left:8px;font-weight:600}.cr-src:focus .cr-back,.cr-src:focus-within .cr-back{display:inline}
.cr-web .a4-disc{max-width:78ch;color:var(--ink2);font-size:14px}.cr-web .a4-disc h3{font-size:14px;margin:14px 0 4px}
/* paper view: the sheets in the middle, contents and names beside them */
.cr-paper{display:grid;grid-template-columns:minmax(0,1fr);justify-content:center}
.cr-rail{min-width:0}.cr-rail2{display:none}
.cr-crew{margin:0 0 26px}.cr-crew h3{font-size:15px;margin:0 0 6px}.cr-crew>p{margin:0 0 9px}.cr-one{display:flex;gap:12px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--hair2)}.cr-one b{display:block;font-weight:600}.cr-one .cr-u{display:block}
.cr-rail2 .cr-t :is(th,td):nth-child(3){display:none}
.cr-paper .a4-toolbar{margin:0 0 8px;min-height:20px}
.cr-host{position:absolute;left:-12000px;top:0;width:210mm}
@media (min-width:1080px){.cr-paper{grid-template-columns:190px 210mm;gap:0 26px}.cr-paper .cr-toc{margin-top:28px}}
@media (min-width:1340px){.cr-paper{grid-template-columns:210px 210mm minmax(0,1fr);gap:0 32px}.cr-rail2{display:block;margin-top:28px}}
.cr-n1 :is(th,td).num{padding-left:4px;padding-right:4px}.cr-n2 .cr-old{display:none}.cr-n3 .cr-far{display:none}
@media (max-width:1279px){.cr-lay{grid-template-columns:minmax(0,1fr)}${rpTocTop('.cr-web')}}
@media (max-width:1079px){${rpTocTop('.cr-page')}}
@media (max-width:1023px){.cr-gd{columns:1}.cr-side{float:none;width:auto}.cr-figs{grid-template-columns:minmax(0,1fr)}.cr-first{display:flex;flex-direction:column}.cr-first>*{order:3}.cr-first>.cr-open{order:1}.cr-first>.cr-px{order:2}.cr-first>.cr-side:not(.cr-px){order:4}.cr-beside{display:none}.cr-web :is(.cr-run,.cr-first)>:is(.cr-p,.cr-ul,h3,.cr-t){max-width:70ch}.cr-scenes,.cr-duel{grid-template-columns:minmax(0,1fr);gap:22px}.cr-duel{gap:0}}
@media (max-width:859px){.cr-paper .a4-toolbar{display:none}}
.a4 .cr-own th{white-space:normal;vertical-align:bottom}
@media (max-width:760px){.cr-web .cr-fig .cr-years:not(.cr-n1) :is(th,td).num{padding-left:9px}.cr-qc td.cr-l{overflow-wrap:anywhere}.cr-own :is(th,td){padding-left:4px!important;padding-right:4px!important;overflow-wrap:anywhere}:is(.cr-few,.cr-qc) th{white-space:normal;vertical-align:bottom}.cr-web :is(.cr-wide,.cr-far,.cr-old){display:none}.cr-strip .cell:last-child:nth-child(odd){grid-column:1/-1}.cr-inp summary,.cr-ih{grid-template-columns:minmax(0,1fr);gap:3px}.cr-ih .cr-il{display:none}.cr-iv{padding-left:14px;font-size:13px}.cr-head h1{font-size:26px}.cr-line{font-size:18px}.cr-two{grid-template-columns:minmax(0,1fr)}.cr-fig{padding:12px 12px}.cr-toc a{padding-top:8px;padding-bottom:8px}.cr-top .rcrumb{flex-basis:100%}.cr-top .rcrumb a{padding:6px 0}}
/* the same pieces on a sheet */
.a4 .cr-p,.a4 .cr-ul{font-family:var(--voice);font-size:10pt;line-height:1.46;color:var(--ink);overflow-wrap:break-word}
.a4 .cr-open{font-size:11.4pt;line-height:1.42}
.a4 .cr-u,.a4 .cr-note{font-size:8.7pt;line-height:1.4;color:var(--muted)}
.a4 .cr-fn{font-size:8.6pt;vertical-align:.3em}
.a4 .cr-flags{margin:0 0 4mm;gap:1.6mm}.a4 .cr-flag{padding:.2mm 0 .2mm 3mm;border-left-width:.8mm;font-size:9.4pt;line-height:1.42;margin:0;max-width:none}
.a4 .cr-t table{font-size:8.8pt}.a4 .cr-t :is(th,td){padding:.75mm 0 .75mm 2mm}.a4 .cr-t :is(th,td).cr-l{padding-left:0}.a4 .cr-t td.num{font-size:9pt}
.a4 .cr-t+.cr-note,.a4 .cr-t+p,.a4 .cr-t+.cr-ul{margin-top:1.8mm}.a4 .cr-two{gap:3mm 6mm}.a4 .cr-grid h4{margin:0}.a4 .cr-gridt td.num{font-size:8.6pt}.a4 .cr-gridt :is(th,td){padding-left:1mm}
.a4 .cr-scenes{display:block}.a4 .cr-sc{display:grid;grid-template-columns:30mm minmax(0,1fr);gap:0 5mm;padding:1.6mm 0 1mm;border-bottom:.15mm solid var(--hair2)}.a4 .cr-sc:last-child{border-bottom:none}
.a4 .cr-sch{align-self:start}.a4 .cr-sct{grid-column:2}.a4 .cr-scv{font-size:13pt}.a4 .a4-inner .cr-shk{border:none;margin:0 0 1mm;padding:0;font-size:8.8pt}.a4 .a4-inner .cr-shk li{margin:0}.a4 .cr-sct .cr-p{font-size:9.4pt;margin:0 0 1mm}
@media (max-width:760px){.a4-doc:not(.a4-force) :is(.cr-wide,.cr-far){display:none}.a4-doc:not(.a4-force) .cr-t .cr-in :is(th,td).num{padding-left:3px;font-size:12px}}
@media (max-width:400px){.cr-web .cr-fig{padding:12px 9px}.cr-fig .cr-t :is(th,td).num{padding-left:3px;padding-right:2px}.cr-fig .cr-t table{font-size:13px}.cr-web .cr-gridt :is(th,td).num{font-size:12px;padding-left:1px;padding-right:0}.cr-gridt td.cr-l{white-space:nowrap}.a4-doc:not(.a4-force) .a4-fig:not(.wide) .cr-t :is(th,td).num{padding-left:3px}}
.a4 .cr-bg>b{font-size:8.7pt}
@media screen and (max-width:859px){.a4-doc:not(.a4-force) .cr-nl{display:none}.a4-doc:not(.a4-force) .a4-fig.wide .cr-years :is(th,td).cr-l{position:sticky;left:0;background:var(--panel);min-width:104px;max-width:140px}}
@media screen and (max-width:760px){.a4-doc:not(.a4-force) .cr-old{display:none}.a4-doc:not(.a4-force) .cr-sc{display:block}.a4-doc:not(.a4-force) .cr-sct{margin-top:6px}.a4-doc:not(.a4-force) :is(.cr-in,.cr-in thead,.cr-in tbody){display:block}.a4-doc:not(.a4-force) .cr-in tr{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:2px 0;padding:6px 0;border-bottom:1px solid var(--hair2)}.a4-doc:not(.a4-force) .cr-in :is(th,td){border:none!important;padding:0!important}.a4-doc:not(.a4-force) .cr-in th.cr-l{display:none}.a4-doc:not(.a4-force) .cr-in td.cr-l{grid-column:1/-1}.a4-doc:not(.a4-force) .cr-in td[colspan="5"]{grid-column:span 5}.a4-doc:not(.a4-force) .cr-in td[colspan="4"]{grid-column:span 4}.a4-doc:not(.a4-force) .cr-in td[colspan="3"]{grid-column:span 3}.a4-doc:not(.a4-force) .cr-in td[colspan="2"]{grid-column:span 2}}
.a4 .cr-src{display:block;font-size:8.8pt;line-height:1.42;padding:0;border:none;margin:0 0 1.1mm!important}.a4 .cr-src>b{display:inline-block;min-width:8mm}
.a4 .cr-why td{font-size:8.7pt;line-height:1.42;padding-bottom:1.6mm}.a4 .cr-dt td:first-child{width:22mm}
.a4 h4 .cr-u{font-weight:400}
:where(#view-coverage) .a4 .a4-strip .v.up{color:var(--up)}:where(#view-coverage) .a4 .a4-strip .v.down{color:var(--down)}:where(#view-coverage) .a4 .a4-left .a4-kv td:first-child{white-space:normal}:where(#view-coverage) .a4 .a4-left .a4-kv td:last-child{white-space:nowrap;padding-left:1.5mm}
:where(#view-coverage) .a4 .a4-strip:has(>:nth-child(5)){grid-template-columns:repeat(4,minmax(0,1fr)) minmax(0,1.3fr)}
.a4 .a4-left .cr-dates{margin-top:6mm}.a4 .cr-dates p{margin:0 0 2mm;font-size:8.7pt;line-height:1.4}.a4 .cr-dates b{display:block;font-weight:600}
@media print{.cr-host{position:static!important;width:auto}.cr-top,.cr-rail,.cr-toc{display:none!important}}
`;

window.SixSouthCoverage={render,summaryPanel};
})();
