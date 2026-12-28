/* Six South: the Market section (#market). The fund's weekly and monthly reports, what well-known
   fund managers hold, and digests of public letters.
   Feeds: market_reports, superinvestors, superinvestor_memos, and research_index for company names and
   the fund's own rulings. Text from a feed is escaped before it is drawn, a link from a feed must be
   http(s). Depends on the shell's helpers (index.html) and draws only inside #view-market. */
"use strict";
(function(){
const BOOKS=['INDO','GLOBAL'];                           // the South Book leads
const HUE={INDO:'var(--south-mark)',GLOBAL:'var(--north-mark)'};
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY=864e5,FRESH=6e5;                               // the published snapshot is renewed in ten-minute steps
const M={feeds:new Map(),turn:0,key:null,at:0,place:new Map(),byLink:false,left:false,shut:null};

/* ---------------------------------------------------------------- style */
const CSS=`
.mk-by{display:flex;gap:10px;align-items:center}
.mk-lead{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:auto 1fr;grid-template-areas:"h b" "a b"}
.mk-lead>.h{grid-area:h;padding:18px 20px 0}.mk-lead>.a{grid-area:a;padding:0 20px 20px}.mk-lead>.b{grid-area:b;border-left:1px solid var(--hair2);display:grid}
.mk-lead h2{font-size:24px;letter-spacing:-.01em;max-width:42ch}
.mk-lead .t{color:var(--ink2);max-width:68ch;margin-top:12px}.mk-lead .go{margin-top:14px}
.mk-bar{display:flex;justify-content:space-between;align-items:center;gap:8px 16px;flex-wrap:wrap;min-height:32px}
.mk-flat .nm{line-height:inherit}.mk-even{align-items:stretch}
#view-market .panel{overflow-wrap:break-word}.mk-let .lst b,.mk-let .lst .m,.mk-let .lst .o,.mk-read,.mk-men summary,.mk-desk,.mk-dl{overflow-wrap:anywhere}
.mk-sub{color:var(--muted);font-size:13.5px;margin-top:5px}
.mk-fix{color:var(--ink2);max-width:72ch;margin-top:12px;padding-left:12px;border-left:3px solid var(--warn)}
.mk-fix b{color:var(--warn);font-weight:600}
.mk-book{padding:14px 20px 15px;min-width:0}
.mk-lead .mk-book+.mk-book{border-top:1px solid var(--hair2)}
.mk-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.mk-pair .mk-book+.mk-book{border-left:1px solid var(--hair2)}
.mk-book .h{display:flex;justify-content:space-between;align-items:baseline;gap:4px 12px;flex-wrap:wrap;font-weight:600}
.mk-book .h .sub1{font-weight:400}
.mk-figs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:5px}
.mk-figs b{display:block;font:600 24px/1.25 var(--cond);font-variant-numeric:tabular-nums;white-space:nowrap}
.mk-figs span{display:block;font-size:12.5px;color:var(--muted);line-height:1.35}
.mk-book .c{color:var(--ink2);font-size:13.5px;margin-top:9px}.mk-book .c .muted{display:block;font-size:12.5px}
.mk-wk{position:relative;margin:0 14px 8px 8px}
.mk-wk .slot{fill:var(--panel2)}.mk-wk .can{cursor:pointer}
.mk-box{display:inline-block;width:10px;height:10px;margin-right:7px;border:1.5px solid var(--kc);vertical-align:-1px}.mk-box.f{background:var(--kc)}
.mk-arch th[colspan]{text-align:center;border-bottom-color:var(--hair2);color:var(--ink2)}
.mk-arch .g{border-left:1px solid var(--hair2)}.mk-arch td{white-space:nowrap}
.mk-more{padding:10px 16px 14px}
.mk-text{max-width:none}.mk-text p,.mk-text ul{max-width:78ch}.mk-text>:first-child{margin-top:4px}
.mk-text .scroll{margin:8px -16px}.mk-text table{overflow-wrap:break-word}.mk-text .mk-foot{margin:8px -16px -16px;max-width:none}.mk-foot{font-size:12.5px;color:var(--muted);padding:10px 16px 13px;border-top:1px solid var(--hair2)}#view-market .pnote p{max-width:92ch}.pnote p+p{margin-top:6px}
.mk-tab+.mk-text{border-top:1px solid var(--hair2);padding-top:10px}
.mk-grp td{background:var(--panel2);color:var(--muted);font-size:12.5px;padding-top:4px;padding-bottom:4px}
.mk-step,.mk-hop{display:flex;gap:10px;flex-wrap:wrap}.mk-step{margin-top:28px;padding-top:14px;border-top:1px solid var(--hair)}
.mk-men .hd,.mk-men summary{display:grid;grid-template-columns:minmax(0,230px) minmax(0,1fr) 72px 84px 10px;gap:3px 20px;align-items:center;padding:8px 16px}
.mk-men .hd{color:var(--muted);font-size:12.5px;border-bottom:1px solid var(--hair);padding-top:10px}
.mk-men .hd span:nth-child(n+3),.mk-men summary .n{text-align:right}
.mk-men details{border-bottom:1px solid var(--hair2)}.mk-men details:last-of-type{border-bottom:none}.mk-men.all .mk-more{display:none!important}
.mk-men summary{cursor:pointer;list-style:none}.mk-men summary::-webkit-details-marker{display:none}
.mk-men summary:hover{background:var(--panel2)}
.mk-men summary::after{content:"";width:7px;height:7px;border-right:1.6px solid var(--muted);border-bottom:1.6px solid var(--muted);transform:rotate(45deg) translate(-2px,-2px)}
.mk-men details[open]>summary::after{transform:rotate(225deg) translate(-2px,-2px)}
.mk-men .n{font-family:var(--cond);font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.mk-mix{display:flex;gap:1px;height:11px;border:1px solid var(--hair);margin:2px 0 4px}
.mk-mix i{display:block;background:color-mix(in srgb,var(--ink2) 34%,transparent)}.mk-mix i:nth-child(-n+3){background:var(--ink2)}
.mk-men .names{display:block;font-size:13px;color:var(--ink2);line-height:1.4}
.mk-in{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 32px;padding:4px 16px 16px}
.mk-in>div{min-width:0}.mk-in h3{font-size:14px;margin:8px 0 2px}
.mk-dumb{position:relative;display:block;height:12px;min-width:110px;margin:4px 6px 1px}
.mk-dumb::before{content:"";position:absolute;left:0;right:0;top:5px;height:1px;background:var(--hair)}
.mk-dumb i{position:absolute;top:4.5px;height:3px;background:currentColor}
.mk-dumb b,.mk-dumb u{position:absolute;top:1px;width:10px;height:10px;margin-left:-5px;border-radius:50%;border:2px solid currentColor;background:var(--panel)}
.mk-dumb u{background:currentColor}
.mk-dot{display:inline-block;width:9px;height:9px;border-radius:50%;border:2px solid var(--ink2);margin:0 4px 0 2px;vertical-align:-1px}.mk-dot.f{background:var(--ink2)}
.mk-lists{white-space:nowrap}.mk-lists .num{margin-left:4px}.mk-ticks{display:inline-flex;gap:2px;vertical-align:-1px}.mk-ticks i{width:5px;height:12px;background:var(--hair)}.mk-ticks i.y{background:var(--ink2)}
.mk-why{color:var(--ink2);max-width:62ch}.mk-m{display:none}
.mk-pick{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}.mk-pick .rbtn span{color:var(--muted);font-weight:400;margin-left:4px}
.mk-years{position:relative}
.mk-years .cau{fill:var(--agent-mark);stroke:var(--agent-mark);stroke-width:1.5}.mk-years .con{fill:var(--panel);stroke:var(--agent-mark);stroke-width:1.8}.mk-years .neu{fill:var(--panel);stroke:var(--dim);stroke-width:1.5}.mk-years .on{stroke:var(--ink);stroke-width:2.6}.mk-years .off{opacity:.22}
.mk-keys{display:flex;flex-wrap:wrap;gap:0 14px}.mk-keys>span{white-space:nowrap}
.mk-key{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1.8px solid var(--dim)}.mk-key.cau{background:var(--agent-mark);border-color:var(--agent-mark)}.mk-key.con{border-color:var(--agent-mark)}
.mk-let{display:grid;grid-template-columns:minmax(300px,390px) minmax(0,1fr);gap:20px;align-items:start;margin-top:20px}
.mk-let .side{position:sticky;top:70px}.mk-let .lst{max-height:calc(100vh - 90px);overflow-y:auto}
.mk-let .lst a{display:block;padding:10px 16px 11px;border-bottom:1px solid var(--hair2);text-decoration:none;color:var(--ink2)}
.mk-let .lst a:last-child{border-bottom:none}
.mk-let .lst a:hover{background:var(--panel2)}.mk-let .lst a.on{background:var(--panel2);box-shadow:inset 3px 0 0 var(--ink)}
.mk-let .lst b{display:block;color:var(--ink);font-weight:600;line-height:1.35}
.mk-let .lst .m{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--muted);margin-top:1px}
.mk-let .lst .o{display:block;font-size:13px;margin-top:3px;line-height:1.45}
.mk-st{font-family:var(--voice);font-style:italic;color:var(--agent);white-space:nowrap}
.mk-dl{padding:0 16px 14px}.mk-dl dt{font-weight:600;font-size:13.5px;margin-top:10px}.mk-dl>div:first-child dt{margin-top:0}.mk-dl dd{color:var(--ink2);font-size:14px;max-width:70ch}
.mk-back{display:none;margin-bottom:8px}.mk-mood{color:var(--ink2);max-width:86ch;margin-bottom:10px}
.mk-read{padding:18px 20px 20px}.mk-read h2{font-size:24px;letter-spacing:-.01em;max-width:34ch}
.mk-read .cols{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:8px 36px;margin-top:14px}
.mk-read h3{font-size:15px;margin:0 0 6px}.mk-read ul+h3,.mk-read p+h3{margin-top:18px}
.mk-read .voice{color:var(--ink2);max-width:72ch}.mk-read ul{margin:0 0 0 20px;padding:0}.mk-read li{margin:6px 0}
.mk-desk{display:grid;grid-template-columns:32px minmax(0,1fr);gap:0 12px;padding:9px 0 10px;border-bottom:1px solid var(--hair2)}.mk-desk:last-child{border-bottom:none}
.mk-desk .face+.face{margin-top:4px}.mk-desk b{font-weight:600;font-size:13.5px}.mk-desk .voice{font-size:14.5px}
@media (max-width:1240px){.mk-read .cols{grid-template-columns:minmax(0,1fr)}.mk-read .cols>div+div{margin-top:10px}}
@media (max-width:1100px){.mk-let{grid-template-columns:minmax(250px,320px) minmax(0,1fr)}.mk-two{row-gap:44px}.mk-w{display:none!important}.mk-m{display:block}}
@media (min-width:761px) and (max-width:1100px){.mk-dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 32px}.mk-dl>div:nth-child(2) dt{margin-top:0}}
@media (max-width:900px){.mk-lead{grid-template-columns:minmax(0,1fr);grid-template-rows:none;grid-template-areas:"h" "b" "a"}.mk-lead>.b{border-left:none;border-top:1px solid var(--hair2);border-bottom:1px solid var(--hair2);margin-top:14px;grid-template-columns:repeat(2,minmax(0,1fr))}.mk-lead .mk-book+.mk-book{border-top:none;border-left:1px solid var(--hair2)}.mk-book .h .sub1{flex-basis:100%}.mk-arch th,.mk-arch td{padding-left:9px;padding-right:9px}.mk-arch th:first-child,.mk-arch td:first-child{padding-left:16px}.mk-men .hd,.mk-men summary{grid-template-columns:minmax(0,186px) minmax(0,1fr) 58px 74px 10px;gap:3px 14px}}
@media (max-width:860px){.mk-let:not(.open) .lst a.on:not(:hover){background:none}.mk-let:not(.open) .lst a.on{box-shadow:none}.mk-let{grid-template-columns:minmax(0,1fr)}.mk-let .side{position:static}.mk-let .lst{max-height:none}.mk-let.open .side,.mk-let:not(.open) .read,.mk-letters.open .mk-find{display:none}.mk-letters.open .mk-back{display:block}.mk-in{grid-template-columns:minmax(0,1fr)}}
@media (max-width:760px){
  .mk-pair{grid-template-columns:minmax(0,1fr)}.mk-pair .mk-book+.mk-book{border-left:none;border-top:1px solid var(--hair2)}
  .mk-lead>.h,.mk-lead>.a,.mk-book,.mk-read{padding-left:16px;padding-right:16px}.mk-figs b{font-size:22px}#view-market .ptitle .mk-keys{margin-left:0}
  .mk-lead>.b{grid-template-columns:minmax(0,1fr)}.mk-lead .mk-book+.mk-book{border-left:none;border-top:1px solid var(--hair2)}
  .mk-tab th,.mk-flat th{white-space:normal;vertical-align:bottom}.mk-z{padding-right:16px!important}.mk-lists .mk-ticks{gap:1px}.mk-lists .mk-ticks i{width:3px}
  .mk-men:not(.all) details:nth-of-type(n+9){display:none}.mk-men details:nth-of-type(8){border-bottom:none}.mk-men.all details:nth-of-type(8){border-bottom:1px solid var(--hair2)}
  .mk-in th,.mk-in td{padding-left:5px;padding-right:5px}.mk-in th{white-space:normal;vertical-align:bottom}
  .mk-men .hd{display:none}.mk-men summary{grid-template-columns:minmax(0,1fr) auto 10px}.mk-men summary .mid{grid-column:1/-1;order:5}.mk-men summary .cnt{display:none}
}
@media (max-width:350px){#view-market .panel{overflow-x:auto}.mk-kinds button{padding-left:9px;padding-right:9px}}
@media (max-width:480px){.mk-xs{display:none}}
@media (max-width:400px){.mk-tab th,.mk-tab td,.mk-flat th,.mk-flat td{padding-left:7px;padding-right:7px}.mk-tab th:first-child,.mk-tab td:first-child,.mk-flat th:first-child,.mk-flat td:first-child{padding-left:16px}.mk-tab th:last-child,.mk-tab td:last-child,.mk-flat th:last-child,.mk-flat td:last-child{padding-right:16px}}
@media print{
  .mk-np,#view-market .mk-more{display:none!important}.mk-let,.mk-lead{display:block}.mk-fix{border-left-color:currentColor}.mk-fix b{color:inherit}
  #view-market .hide-s:not(.sub1):not(.mk-w):not(.mk-np){display:revert!important}#view-market .show-s{display:none!important}#view-market .mk-m,#view-market .sub1.hide-s:not(.mk-w){display:block!important}#view-market .mk-men details{display:block!important}
  .mk-cols .panel,.mk-pair{break-inside:avoid}.ptitle,.shead{break-after:avoid;break-inside:avoid}.mk-men details,#view-market tr{break-inside:avoid}.mk-pair{grid-template-columns:repeat(2,minmax(0,1fr))}.mk-pair .mk-book+.mk-book{border-top:none;border-left:1px solid var(--hair2)}
}
`;
function addStyle(){if(document.getElementById('mk-style'))return;const s=document.createElement('style');s.id='mk-style';s.textContent=CSS;document.head.insertBefore(s,document.getElementById('a4-style'));}

/* ---------------------------------------------------------------- small parts */
const num=v=>validNumber(v)?Number(v):null;
const minus=s=>String(s).replace(/(^|[\s(])-(?=\d)/g,'$1'+MINUS);
const realDay=s=>{const d=ymd(s);return d&&d[1]>0&&d[1]<13&&d[2]>0&&d[2]<32?d:null;};   // a date that cannot exist counts as no date
const longDay=s=>{const d=realDay(s);return d?`${d[2]} ${MONTH[d[1]-1]} ${d[0]}`:'';};
const longDayNoYear=s=>longDay(s).replace(/ \d{4}$/,'');
const tied=s=>String(s).replace(/(\d) (?=[A-Z][a-z]{2}|(?:year|month|week|point)s?\b)/g,'$1\u00a0'); // a day and its month, a number and its unit stay on one line
const jump=y=>{try{window.scrollTo({top:y,behavior:'instant'});}catch(_){window.scrollTo(0,y);}};
const wibDay=s=>{const ms=Date.parse(String(s||''));return Number.isFinite(ms)?new Date(ms+7*36e5).toISOString().slice(0,10):'';};
const webLink=u=>/^https?:\/\//i.test(String(u||''))?String(u):'';
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'');}catch(_){return'the publisher';}};
const cap=s=>{const t=String(s||'');return t?t[0].toUpperCase()+t.slice(1):'';};
const cut=(s,n)=>{const t=String(s||'').trim();if(t.length<=n)return t;const k=t.lastIndexOf(' ',n);return t.slice(0,k>n*.6?k:n).replace(/[\s,;:.]+$/,'')+'…';};
const tick=t=>String(t||'').toUpperCase().replace(/-/g,'.');
const byKey=e=>{try{return e.target.matches(':focus-visible');}catch(_){return false;}};
const share=(v,d)=>`${fmt(validNumber(v)?Number(v)+Math.sign(v)*1e-9:v,d==null?1:d)}%`;                  // 24.95 is stored a hair below itself and must still round to 25.0

function feed(name){                                     // one request for each feed; a failed one is asked for again
  const have=M.feeds.get(name);if(have&&Date.now()-have.at<FRESH)return have.data;
  const data=Promise.resolve(api(name)).then(d=>{if(isRecord(d))return d;M.feeds.delete(name);return null;},()=>{M.feeds.delete(name);return null;});
  M.feeds.set(name,{at:Date.now(),data});return data;
}
const soon=(p,ms)=>Promise.race([p,new Promise(ok=>setTimeout(()=>ok(null),ms||700))]);   // what only decorates a page never holds it up
async function northShares(){                            // the codes of the shares the North Book holds, or null when that is not known
  const d=Array.isArray(H&&H.GLOBAL)?H.GLOBAL:await Promise.resolve(api('holdings_GLOBAL')).catch(()=>null);return Array.isArray(d)?records(d).map(h=>tick(h.ticker)):null;
}

/* ---------------------------------------------------------------- frame and addresses */
const TABS=[['','Reports'],['superinvestors','What the great investors hold'],['memos','Letters and memos'],['method','About']];
const tabs=cur=>`<nav class="rnav mk-np" aria-label="Market pages">${TABS.map(([k,v])=>
  `<a href="#market${k?'/'+k:''}"${k===cur?' class="on" aria-current="page"':''}>${esc(v)}</a>`).join('')}</nav>`;
const head=(cur,title,intro,side)=>`<div class="pagehead"><div><h1>${esc(title)}</h1><p id="mk-intro">${intro}</p></div>${side||''}</div>${tabs(cur)}`;
const missing=what=>{M.at=0;return empty(`${what} cannot be read right now. Please come back in a few minutes.`);};
const startDay=async()=>{const s=isRecord(S)&&S.inception?S:await feed('summary');return s&&realDay(s.inception)?String(s.inception).slice(0,10):'';};
const shutDays=async()=>isRecord(ST)&&isRecord(ST.closures)?ST:feed('structure');
const crew=async()=>isRecord(RO)&&records(RO.roster).length?RO:feed('roster');
const nameIn=(ro,role)=>(records(ro&&ro.roster).find(x=>x.role===role)||{}).persona||'';
const person=(name,job)=>name?`<div class="mk-by">${face(name,48)}<span><b>${esc(name)}</b><span class="sub1">${esc(job)}</span></span></div>`:'';
function showTab(el){                                    // on a phone the row of tabs scrolls: bring the current one into sight
  const n=el.querySelector('.rnav'),a=n&&n.querySelector('.on');if(a&&n.scrollWidth>n.clientWidth)n.scrollLeft+=a.getBoundingClientRect().left-n.getBoundingClientRect().left-(n.clientWidth-a.offsetWidth)/2;
}
function setAddress(sub){                                // a filter belongs to the address, without a new step in the history
  try{history.replaceState(history.state,'','#market'+(sub?'/'+sub:''));}catch(_){}M.key=sub;
}

function render(sub){
  const el=$('view-market');if(!el)return;addStyle();sub=String(sub||'');
  const link=M.byLink,back=M.left,late=back&&Date.now()-M.at>=FRESH;M.byLink=M.left=false;
  if(M.key===sub&&el.firstElementChild&&M.at&&!late){        // a page that stays open is not redrawn, and the way back from another section ends where the reader was
    if(back){const y=link?0:M.place.get(sub)||0;setTimeout(()=>{if(M.key===sub&&!M.left)jump(y);},0);}return;
  }
  if(late)M.letters=null;
  const [path,query]=sub.split('?'),part=path.split('/').map(x=>{try{return decodeURIComponent(x);}catch(_){return x;}}),q=new URLSearchParams(query||'');
  const moved=M.key!=null&&(M.key!==sub||back),to=link?0:(M.place.get(sub)||0),turn=++M.turn;
  M.key=sub;M.at=Date.now();if(part[0]!=='memos')M.letters=null;
  const live=()=>turn===M.turn&&el.isConnected;          // a late answer never overwrites a newer page
  const view={report:()=>reportPage(el,part.slice(1).join('/'),live),superinvestors:()=>investorsPage(el,q,live),
    memos:()=>lettersPage(el,part[1]||'',q,live,link),method:()=>aboutPage(el,live)}[part[0]]||(()=>reportsPage(el,part[0],live));
  if(moved&&link&&part[0]!=='memos')jump(0);        // a link opens the top of a page, the back button the place that was left
  const drawn=view();showTab(el);
  Promise.resolve(drawn).then(own=>{if(moved&&!link&&live()&&own!=='own')jump(to);});
}

/* ---------------------------------------------------------------- reports: reading the feed */
const reportRows=mr=>[...records(mr&&mr.weekly),...records(mr&&mr.monthly)].filter(r=>r.id&&realDay(r.period_end))
  .sort((a,b)=>String(b.period_end).localeCompare(String(a.period_end))||(a.kind==='monthly'?-1:1));
const monthly=r=>r.kind==='monthly';
const titleOf=(r,short)=>{const d=realDay(r.period_end);return monthly(r)?`${MONTH[d[1]-1]} ${d[0]}`:`Week to ${short?day(r.period_end):longDay(r.period_end)}`;};
const figure=(r,b)=>{const h=asRecord(asRecord(r.headline)[b]);return{fund:num(h.fund_pct),bench:num(h.bench_pct),lead:num(h.active_pp),from:h.from,to:h.to};};
const side=v=>v==null?null:Math.abs(v)<.005?0:Math.sign(v);
const gapWords=v=>side(v)===0?'level with the benchmark':`${fmt(Math.abs(v))} points ${v>0?'ahead':'behind'}`;
const reportLink=r=>`#market/report/${encodeURIComponent(r.id)}`;
// who won, in one sentence that follows the signs
function outcome(r){
  const s=BOOKS.map(b=>({b,v:side(figure(r,b).lead)})).filter(x=>x.v!=null),did={1:'beat its benchmark','-1':'fell behind its benchmark',0:'matched its benchmark'};
  if(!s.length)return'';
  if(s.length===2&&s[0].v===s[1].v)return{1:'Both books beat their benchmarks','-1':'Both books fell behind their benchmarks',0:'Both books matched their benchmarks'}[s[0].v];
  return s.map(x=>`the ${bookName(x.b)} ${did[x.v]}`).join(' and ').replace(/^t/,'T');
}
// a period can start or end on a holiday: name the last day each exchange traded
const closeOf=(d,say=dayShort)=>{const [j,n]=BOOKS.map(b=>say(tradeDay(d,b,M.shut)));return j===n?`the close of ${j}`:`the close of ${j} in Jakarta and ${n} in New York`;};
const span=r=>{const f=BOOKS.map(b=>figure(r,b)).find(x=>realDay(x.from)&&realDay(x.to));return f?tied(`from ${closeOf(f.from)} to ${closeOf(f.to)}`):'';};
const isTable=l=>/^\|.*\|$/.test(l.trim());
const cells=l=>l.trim().slice(1,-1).split('|').map(c=>c.trim());
function blocksOf(text){                                 // markdown into headings, tables, lists and paragraphs
  const out=[],lines=String(text||'').replace(/\r/g,'').split('\n');let para=[];
  const flush=()=>{if(para.length)out.push({p:para.join(' ')});para=[];};
  for(let i=0;i<lines.length;i++){
    const l=lines[i].trim();let m;
    if(!l){flush();continue;}
    if(isTable(l)){flush();const rows=[];while(i<lines.length&&isTable(lines[i]))rows.push(lines[i++]);i--;
      const sep=rows.length>1&&/^\|[\s:|-]+\|$/.test(rows[1].trim());out.push({table:{head:sep?cells(rows[0]):[],rows:(sep?rows.slice(2):rows).map(cells)}});continue;}
    if((m=/^#{1,6}\s+(.*)$/.exec(l))){flush();out.push({h:m[1]});continue;}
    if((m=/^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l))){flush();const last=out[out.length-1];if(last&&last.items&&lines[i-1].trim())last.items.push(m[1]);else out.push({items:[m[1]]});continue;}
    para.push(l);
  }
  flush();return out;
}
// A corrected report opens with a note, a table and what else was wrong. The comment follows after that.
function narrativeOf(r){
  const all=blocksOf(r.narrative),out={why:'',also:'',comment:all};
  if(!isRecord(r.correction))return out;
  const start=all.findIndex(x=>x.p&&/^\*\*Corrected on/i.test(x.p));if(start<0)return out;
  let i=start+1;out.why=all[start].p.replace(/^\*\*[^*]*\*\*\s*/,'');
  if(all[i]&&all[i].table)i++;
  if(all[i]&&all[i].p&&/first version|comment below/i.test(all[i].p))out.also=all[i++].p;
  out.comment=all.slice(i);return out;
}
const wrongDays=r=>/wrong days/i.test(String(r.narrative||'').slice(0,600));
function firstVersion(r){                                // what the first version had said and what is right, in two sentences
  const c=asRecord(asRecord(r.correction).books),lead=(b,k)=>num(asRecord(asRecord(c[b])[k]).active_pp),said=BOOKS.filter(b=>lead(b,'first_version')!=null),now=said.map(b=>lead(b,'corrected'));
  if(!said.length)return wrongDays(r)?'The first version measured the wrong days.':'';
  const why=narrativeOf(r).why;if(why&&said.every((b,i)=>now[i]===lead(b,'first_version')))return why;      // corrected for its words, not its figures
  const two=now.length===2&&side(now[0])&&side(now[0])===side(now[1]),same=now.every((v,i)=>v!=null&&Math.abs(v-lead(said[i],'first_version'))<.005);
  return`The first version${wrongDays(r)?' measured the wrong days and':''} put ${list(said.map(b=>`the ${bookName(b)} ${gapWords(lead(b,'first_version'))}`))}.${now.includes(null)?'':same?' That did not change.':` In fact ${now.length===1?'it was':'they were'} ${two?`${fmt(Math.abs(now[0]))} and ${gapWords(now[1])}`:list(now.map(gapWords))}.`}`;
}
const fixNote=r=>isRecord(r.correction)?`<p class="mk-fix"><b>Corrected${realDay(r.correction.corrected_on)?` on ${esc(longDay(r.correction.corrected_on))}`:''}.</b> ${esc(firstVersion(r))}</p>`:'';
// what the report's own table says about each book at the end of the period
function booksTable(r){
  const t=blocksOf(r.body).map(x=>x.table).find(x=>x&&x.head[0]==='Book'&&x.head.includes('Value'));if(!t)return{};
  const out={};BOOKS.forEach(b=>{const row=t.rows.find(x=>x[0]===bookName(b));if(row)out[b]=Object.fromEntries(t.head.map((h,i)=>[h,row[i]]));});return out;
}
function invested(row){                                  // "20%, 6 names" becomes a sentence
  const s=String(row&&row['In stocks']||''),m=/^([\d.]+)%, (\d+) names?$/.exec(s);
  return m?`${m[1]}% in ${plural(m[2],'share')} at the end, the rest in cash`:s==='none'?'all in cash at the end':'';
}

/* ---------------------------------------------------------------- reports: the page */
// why a book was ahead or behind, in the report's own words
function causeOf(r,n,b){
  if(r.model)return'';const p=n.comment.map(x=>x.p||'').find(t=>t.startsWith(`The ${bookName(b)} `)),m=/((?:mostly )?because [^.]+)\./.exec(p||''),v=figure(r,b).lead;
  return m&&v!=null?`${cap(gapWords(v))}, ${m[1]}.`:'';
}
const startWords=(row,to)=>{const g=k=>{const v=parseFloat(String(row&&row[k]||''));return Number.isFinite(v)?v:null;},f=g('Return since inception'),m=g('Benchmark since inception');
  return f==null||m==null?'':tied(`${realDay(to)?`From ${M.start?dayShort(M.start):'the start'} to ${dayShort(to)}`:'Since the start'}: ${pct(f)}, its benchmark\u00a0${pct(m)}`);};
function bookBlock(r,b,row,more){
  const f=figure(r,b),v=(x,t)=>`<b class="${t}">${x}</b>`;
  if(f.fund==null&&f.bench==null)return`<div class="mk-book"><div class="h"><span>${bookKey(b)}${esc(bookName(b))}</span></div><p class="small muted">Not measured: an official close of the ${monthly(r)?'month':'week'} is missing.</p></div>`;
  return`<div class="mk-book"><div class="h"><span>${bookKey(b)}${esc(bookName(b))}</span><span class="sub1">${esc(invested(row))}</span></div>
    <div class="mk-figs"><div>${v(esc(pct(f.fund)),cls(f.fund))}<span>return</span></div><div>${v(esc(pct(f.bench)),'')}<span>its benchmark</span></div>
    <div>${v(esc(signed(f.lead,2)),cls(f.lead))}<span>lead, in points</span></div></div>${more||''}</div>`;
}
async function reportsPage(el,kind,live){
  kind=kind==='weekly'||kind==='monthly'?kind:'';
  el.innerHTML=head('','Market reports','The fund writes a report for each week, usually out at the weekend, and one for each month once it has ended. Each sets both books against their benchmarks, on the fund’s own closing values.',
    '<div id="mk-who"></div>')+'<div id="mk-main"><div class="empty">Loading the reports…</div></div>';
  crew().then(ro=>{const w=$('mk-who');if(live()&&w)w.innerHTML=person(nameIn(ro,'OPS'),'Operations, files the reports');});
  const start=startDay(),shut=shutDays(),mr=await feed('market_reports');M.start=await soon(start)||'';M.shut=await soon(shut);if(!live())return;
  const main=$('mk-main'),all=reportRows(mr);
  if(!all.length){main.innerHTML=mr?empty('No report has been written yet. The first one appears here after the first full week.'):missing('The reports');return;}
  const r=all[0],n=narrativeOf(r),first=n.comment.find(x=>x.p),won=outcome(r),per=monthly(r)?`in ${titleOf(r)}`:`in the week to ${longDayNoYear(r.period_end)}`,bt=booksTable(r);
  const weeks=all.filter(x=>!monthly(x)&&realDay(x.period_start)&&BOOKS.some(b=>figure(x,b).fund!=null)).reverse();
  main.innerHTML=`<article class="panel mk-lead"><div class="h">
      <h2>${esc(won?`${won} ${per}`:titleOf(r))}</h2><p class="mk-sub">${esc(tied(cap([titleOf(r),span(r)].filter(Boolean).join(', '))))}</p></div>
    <div class="a">${fixNote(r)}${first?`<p class="t${r.model?' voice':''}">${prose(first.p)}</p>`:''}
      <p class="go"><a href="${esc(reportLink(r))}">Read the full report</a></p></div>
    <div class="b">${BOOKS.map(b=>{const why=causeOf(r,n,b),since=startWords(bt[b],figure(r,b).to);return bookBlock(r,b,bt[b],why||since?`<p class="c">${esc(why)}${since?`<span class="muted">${esc(since)}</span>`:''}</p>`:'');}).join('')}</div></article>
    ${weeks.length>1?`<section class="section"><div class="shead"><h2>Week by week</h2><p>${esc(weekWords(weeks))}</p></div>
      <div class="dgrid two">${BOOKS.map(b=>`<div class="panel"><div class="ptitle"><span>${esc(bookName(b))}</span><span class="aux"><span class="mk-box f" style="--kc:${HUE[b]}"></span>Book <span class="mk-box" style="--kc:${HUE[b]};margin-left:12px"></span>Benchmark</span></div><div class="mk-wk" data-b="${b}"></div></div>`).join('')}</div>
      <p class="small muted" style="margin-top:10px">${esc(gapNote(weeks))}</p></section>`:''}
    <section class="section"><div class="shead"><h2>All reports</h2><p>${esc(fixedWords(all))}</p></div>
      <div class="panel" id="mk-arch"></div></section>`;
  if(weeks.length>1)weekCharts(main,weeks);
  archive($('mk-arch'),all,kind);nameCodes(main,live);
}
function weekWords(weeks){                               // how often each book was ahead
  const s=BOOKS.map(b=>{const k=weeks.map(r=>side(figure(r,b).lead)).filter(x=>x!=null);return{b,n:k.length,won:k.filter(x=>x>0).length};}).filter(x=>x.n);if(!s.length)return'';
  const many=(x,full)=>{const w=x.won===0?'none':x.won===x.n?'all':fmt0(x.won);return full?`${w==='all'?'all':`${w} of the`} ${plural(x.n,'week')} ${x.n===weeks.length?'with a report':'measured'}`:w;};
  return`${s.map((x,i)=>`${i?'the':'The'} ${bookName(x.b)} ${i?'in':'beat its benchmark in'} ${many(x,!i||x.n!==s[0].n)}`).join(', ')}.${weeks.length<20?' That is too few weeks to judge either book by.':''}`;
}
function emptyWeeks(weeks){
  const out=[];for(let i=1;i<weeks.length;i++)for(let e=dayMs(weeks[i-1].period_end)+7*DAY;e<dayMs(weeks[i].period_start);e+=7*DAY)out.push(e);return out;
}
function gapNote(weeks){
  const e=emptyWeeks(weeks).map(shortDate);
  const idle=BOOKS.filter(b=>weeks.every(r=>(booksTable(r)[b]||{})['In stocks']==='none'));       // a book in cash has bars too small to see
  return tied(`Each pair of bars is one week, marked by the Friday it ends on. Both pictures use the same scale.${idle.length?` ${idle.length===1?`The ${bookName(idle[0])}`:'Both books'} ended every one of these weeks in cash, so ${idle.length===1?'its':'their'} own bars hardly show.`:''}${e.length?` No report was written for the ${e.length===1?'week':'weeks'} to ${list(e)}.`:''}`);
}
function fixedWords(all){
  const f=all.filter(r=>isRecord(r.correction)),on=[...new Set(f.map(r=>r.correction.corrected_on).filter(realDay))];if(!f.length)return'Newest first.';
  const solo=f.length===1,days=f.filter(wrongDays).length,why=`the first version${days===1?'':'s'} had measured the wrong days: the value that the fund writes down in the morning holds the closes of the day before`;
  return`${f.length===all.length?(all.length===1?'The report was':`All ${all.length} reports were`):`${f.length} of the ${plural(all.length,'report')} ${f.length===1?'was':'were'}`} corrected${on.length===1?` on ${longDay(on[0])}`:''}${days===f.length?`, because ${why}`:days?`, ${days===1?'one':fmt0(days)} of them because ${why}`:''}. ${days===f.length?`${solo?'It':'Each one'} shows both sets of figures`:`${solo?'It':'Each one'} says at the top what was wrong`}.`;
}
const fixedOn=r=>{const d=r.correction.corrected_on,a=realDay(d),b=realDay(r.period_end);return!a?'Yes':b&&a[0]===b[0]?dayShort(d):day(d);};       // the year only when it is another one
function archive(host,all,kind){
  const LIMIT=20,state={kind,open:false};
  const draw=()=>{
    const rows=all.filter(r=>!state.kind||r.kind===state.kind),shown=state.open?rows:rows.slice(0,LIMIT),c=(v,t,x)=>`<td class="num ${x||''} ${t}">${v}</td>`;
    host.innerHTML=`<div class="ptitle"><span>${esc(plural(rows.length,'report'))}</span><span class="aux"><span class="seg mk-np" role="group" aria-label="Which reports">${[['','All'],['weekly','Weeks'],['monthly','Months']].map(([k,v])=>`<button type="button" data-k="${k}" class="${k===state.kind?'on':''}" aria-pressed="${k===state.kind}">${v}</button>`).join('')}</span></span></div>
      ${rows.length?`<table class="mk-arch"><thead><tr class="hide-s"><td></td>${BOOKS.map(b=>`<th colspan="3" class="g">${bookKey(b)}${esc(bookName(b))}</th>`).join('')}<td class="g"></td></tr>
        <tr><th>Period</th>${BOOKS.map(b=>`<th class="num g hide-s">Return</th><th class="num hide-s">Benchmark</th><th class="num${b==='GLOBAL'?' mk-z':''}"><span class="hide-s">Lead, points</span><span class="show-s">${esc(bookName(b).replace(/ Book$/,''))} lead</span></th>`).join('')}<th class="g hide-s">Corrected</th></tr></thead>
        <tbody>${shown.map(r=>`<tr><td><a href="${esc(reportLink(r))}">${esc(titleOf(r,true))}</a></td>${BOOKS.map(b=>{const f=figure(r,b);return c(esc(pct(f.fund)),cls(f.fund),'g hide-s')+c(esc(pct(f.bench)),'','hide-s')+c(esc(signed(f.lead,2)),cls(f.lead),b==='GLOBAL'?'mk-z':'');}).join('')}<td class="g hide-s muted">${isRecord(r.correction)?esc(fixedOn(r)):'No'}</td></tr>`).join('')}</tbody></table>`:empty('No report of this kind yet.')}
      ${rows.length>shown.length?`<div class="mk-more"><button type="button" class="rbtn" data-more="1">Show ${esc(plural(rows.length-shown.length,'older report'))}</button></div>`:''}`;
  };
  host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!host.contains(b))return;
    if(b.dataset.more){state.open=true;draw();const a=host.querySelectorAll('tbody a')[LIMIT];if(a)a.focus();return;}
    state.kind=b.dataset.k;state.open=false;setAddress(state.kind);draw();const again=host.querySelector(`button[data-k="${state.kind}"]`);if(again)again.focus();});
  draw();
}

/* ---------------------------------------------------------------- week by week: two pictures, one scale */
function weekCharts(root,weeks){
  const vals=[0];weeks.forEach(r=>BOOKS.forEach(b=>{const f=figure(r,b);[f.fund,f.bench].forEach(v=>{if(v!=null)vals.push(v);});}));
  let lo=Math.min(...vals),hi=Math.max(...vals);const room=(hi-lo||1)*.06;if(lo<0)lo-=room;if(hi>0)hi+=room;if(!(hi>lo)){lo=-1;hi=1;}
  root.querySelectorAll('.mk-wk').forEach(host=>weekChart(host,host.dataset.b,weeks,lo,hi));
}
function gapLabel(x,room,zero,top){                       // a week without a report says so, on one line, on two, or upright when the weeks are narrow
  const up=zero-top>=56,t=(y,s,more)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${more?up?'start':'end':'middle'}" class="axl"${more||''}>${s}</text>`;
  if(room>=52)return t(up?zero-6:zero+15,'no report');
  if(room>=35)return up?t(zero-20,'no')+t(zero-6,'report'):t(zero+15,'no')+t(zero+29,'report');
  return room>=13?t(up?zero-6:zero+6,'no report',` dy="4" transform="rotate(-90 ${x.toFixed(1)} ${(up?zero-6:zero+6).toFixed(1)})"`):'';
}
function weekChart(host,b,weeks,lo,hi){
  const slots=[];let at=dayMs(weeks[0].period_start);const start=at;
  weeks.forEach(r=>{const s=dayMs(r.period_start),e=dayMs(r.period_end)+DAY;while(s-at>=6*DAY){slots.push({from:at,to:at+7*DAY});at+=7*DAY;}const f=figure(r,b);slots.push({from:Math.max(s,at),to:e,r,fund:f.fund,bench:f.bench,lead:f.lead});at=e;});
  const units=slots.length<=14?slots.map((s,i)=>({from:s.from,to:s.to,odd:i%2===1,label:shortDate(s.to-DAY)})):timeUnits(start,at);
  const st={i:null,W:0},name=bookName(b),hue=HUE[b];let X=null;
  const show=i=>{
    st.i=i;const mark=host.querySelector('.slot'),tip=host.querySelector('.ctip');if(!mark||!tip)return;
    if(i==null){mark.setAttribute('width',0);tip.hidden=true;return;}
    const s=slots[i],x0=X(s.from),x1=X(s.to);mark.setAttribute('x',x0.toFixed(1));mark.setAttribute('width',(x1-x0).toFixed(1));
    const row=(k,v)=>`<div class="r"><span>${k}</span><span>${esc(v)}</span></div>`;
    tip.innerHTML=`<b>Week to ${esc(longDate(s.to-DAY))}</b>${s.r?row(`<span class="mk-box f" style="--kc:${hue}"></span>${esc(name)}`,pct(s.fund))+row(`<span class="mk-box" style="--kc:${hue}"></span>Benchmark`,pct(s.bench))+row('Lead',pp(s.lead)):'<div class="muted">No report was written</div>'}`;
    tip.hidden=false;const right=(x0+x1)/2>st.W*.55;tip.style.left=right?'auto':`${x1+6}px`;tip.style.right=right?`${st.W-x0+6}px`:'auto';tip.style.top='6px';
  };
  const spot=e=>{const r=host.getBoundingClientRect(),x=e.clientX-r.left;let i=slots.findIndex(s=>x>=X(s.from)&&x<X(s.to));return i;};
  const open=i=>{const s=slots[i];if(s&&s.r){M.byLink=true;location.hash=reportLink(s.r);}};
  fitted(host,W=>{
    if(W<90)return;                    // the page is not on screen yet
    const H=W<480?210:236,L=40,R=2,T=8,B=30,iw=W-L-R,ih=H-T-B;st.W=W;st.i=null;
    X=ms=>L+(ms-start)/(at-start)*iw;const Y=v=>T+(hi-v)/(hi-lo)*ih,step=niceStep((hi-lo)/6),ticks=[];
    for(let v=Math.ceil(lo/step)*step;v<=hi+step*1e-6&&ticks.length<14;v+=step)ticks.push(Math.abs(v)<step*1e-6?0:v);
    const grid=ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="${v===0?'refline':'grid'}"/><text x="${L-7}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" class="axl">${esc(signed(v,step<1?1:0,'%'))}</text>`).join('');
    const bars=slots.map(s=>{const mid=(X(s.from)+X(s.to))/2,sw=X(s.to)-X(s.from),w=Math.max(3,Math.min(18,sw*.27)),z=Y(0);
      if(!s.r)return gapLabel(mid,sw,z,T);
      const bar=(x,v,solid)=>{if(v==null)return'';const y=Math.min(z,Y(v)),h=Math.max(solid?1.6:1.4,Math.abs(Y(v)-z)),k=solid?0:.7;
        return`<rect x="${(x+k).toFixed(1)}" y="${(y+(h>2*k+.5?k:0)).toFixed(1)}" width="${(w-2*k).toFixed(1)}" height="${Math.max(1,h-2*k).toFixed(1)}" ${solid?`fill="${hue}"`:`fill="var(--panel)" stroke="${hue}" stroke-width="1.4"`}/>`;};
      return bar(mid-w-1.5,s.fund,true)+bar(mid+1.5,s.bench,false);}).join('');
    const id=`mk-w-${b}`,last=slots[slots.length-1];
    host.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="chart can" tabindex="0" role="img" aria-labelledby="${id}-t ${id}-d"><title id="${id}-t">${esc(name)}: return of each week beside its benchmark</title><desc id="${id}-d">${esc(`One pair of bars for each week from ${longDate(slots[0].to-DAY)} to ${longDate(last.to-DAY)}: the book, then its benchmark. Use the arrow keys to read each week and Enter to open its report.`)}</desc>
      <rect class="slot" x="0" y="${T}" width="0" height="${ih}"/>${grid}${bars}${graduated(units,X,T+ih+4,6)}<rect class="hit" x="${L}" y="${T}" width="${iw}" height="${ih+12}" fill="transparent"/></svg><div class="ctip" role="status" hidden></div>`;
  });
  host.addEventListener('pointermove',e=>{const i=spot(e);if(i<0){show(null);return;}if(i!==st.i)show(i);});
  host.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')show(null);});
  host.addEventListener('pointerdown',e=>{st.touch=e.pointerType==='touch';st.was=st.i;});
  host.addEventListener('click',e=>{const i=spot(e);if(i<0)return;if(st.touch&&st.was!==i){show(i);return;}open(i);});
  host.addEventListener('focusin',e=>{if(st.i==null&&byKey(e))show(slots.length-1);});
  host.addEventListener('focusout',()=>show(null));
  host.addEventListener('keydown',e=>{
    if(e.key==='Escape'){show(null);return;}if(e.key==='Enter'&&st.i!=null){open(st.i);return;}
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();
    show(st.i==null?slots.length-1:Math.max(0,Math.min(slots.length-1,st.i+(e.key==='ArrowRight'?1:-1))));});
}

/* ---------------------------------------------------------------- one report */
// share codes are drawn at once and get their company names as soon as the index is there
const CODE=/\b\d{4}\.HK\b|\b[A-Z]{1,5}(?:\.(?:[AB]|JK))?\b/g;
const coded=(html,us)=>html.replace(CODE,(x,i,all)=>{const c=x.replace(/\.(?:HK|JK)$/,''),
  among=c.length===1&&/[A-Z]{2,5}(?:\.[AB])?, $/.test(all.slice(0,i))&&/^(?:,| and\b)/.test(all.slice(i+1)),      // "MSFT, V, BRK.B": a letter between codes is a code
  u=us||among||/\.[AB]$/.test(c);return c.length>1||u?`<span data-c="${c}"${u?' data-us="1"':''}>${c}</span>`:c;});
function prose(s){
  const us=/investors we follow|superinvestors/i.test(s);
  return esc(s).replace(/(\w)&#39;/g,'$1\u2019').replace(/\bSince inception\b/g,'Since the start').replace(/\b20\d\d-\d\d-\d\d\b(?!T)/g,x=>day(x)).split(/(\*[^*\s][^*]*\*(?!\*))/).map((x,i)=>i%2&&!/^\*\*/.test(x)?x:coded(minus(tied(x)),us)).join('')
    .replace(/simply using the base rate/g,'simply quoting past averages').replace(/\bHouse View\b/g,'<a href="#learning/house">house view</a>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g,'$1<em>$2</em>').replace(/`([^`]+)`/g,'$1');
}
const ccyOf=(c,ri)=>{const x=riRows(ri).find(y=>code(y.ticker).replace(/\.HK$/,'')===c);return!x?'':/\.JK$/.test(x.ticker)?'IDR':/\.HK$/.test(x.ticker)?'HKD':'USD';};
function currencies(root,ri){                            // the report's tables print bare prices: the index knows where a share is quoted
  if(!isRecord(ri))return;
  root.querySelectorAll('section.panel').forEach(box=>{
    const px=[...box.querySelectorAll('[data-px]')];if(!px.length)return;const seen=new Set();
    px.forEach(e=>{const y=ccyOf(e.dataset.px,ri);seen.add(y);const v=e.textContent.replace(/,/g,'');if(y&&y!=='IDR'&&validNumber(v))e.textContent=money(v,y);e.removeAttribute('data-px');});
    const u=box.querySelector('[data-unit]'),other=['USD','HKD'].filter(y=>seen.has(y)).map(y=>({USD:'dollars',HKD:'Hong Kong dollars'}[y]));
    if(u&&!seen.has(''))u.textContent=seen.has('IDR')?`Prices in rupiah${other.length?`, ${list(other)} where marked`:''}`:`Prices in ${list(other)}`;
  });
}
async function nameCodes(root,live){
  const open=()=>[...root.querySelectorAll('[data-c]')];if(!open().length)return;
  const put=(ri,si)=>open().forEach(e=>{const c=e.dataset.c,n=e.dataset.us?usName(c,'',ri,si):ownName(c,ri);if(!n)return;
    if(e.dataset.row){e.innerHTML=`${esc(n)} <span class="muted${e.dataset.row==='2'?' hide-s':''}" style="font-weight:400">${esc(c)}</span>`;}else{e.textContent=n;e.title=c;}
    e.removeAttribute('data-c');});
  const ri=(isRecord(RI)&&RI)||await feed('research_index');if(!live())return;put(ri,null);currencies(root,ri);
  if(open().some(e=>e.dataset.us)){const si=await feed('superinvestors');if(!live())return;put(ri,si);}
  for(let k=0;k<6&&!isRecord(CI)&&open().some(e=>known(e.dataset.c,ri));k++){await new Promise(ok=>setTimeout(ok,1000));if(!live())return;}
  put(ri,null);
}
const riRows=ri=>['theses','ideas','stocks','dossiers'].flatMap(k=>records(ri&&ri[k]));
const known=(c,ri)=>riRows(ri).find(x=>code(x.ticker).replace(/\.HK$/,'')===c);
const isName=(n,c)=>n&&n!==c&&!/^[A-Z0-9]{1,6}(\.[A-Z]{1,2})?$/.test(n);
function ownName(c,ri){                                  // a share the fund has studied
  const hits=riRows(ri).filter(x=>code(x.ticker).replace(/\.HK$/,'')===c);
  for(const x of hits){const n=nameOf(x).replace(/\s*\(ADR\)$/,'');if(isName(n,c))return n;}return'';
}
const issuer=n=>{                                        // "Alphabet Inc. CL C" becomes "Alphabet class C"
  let t=String(n||'').replace(/\s+/g,' ').trim().replace(/^Jsc\s+/i,'').replace(/\s+ADR$/,'').replace(/,?\s+S\.?\s?A\.?\s?B?\.?(?:\s+de)?\s+C\.?\s?V\.?$/i,''),c=/^(.*?),?\s+(?:CL|Class)\s+([A-C])$/i.exec(t);if(c)t=c[1];
  for(let k=0;k<2;k++)t=t.replace(/^(.*[^&\s])\s+(?:Inc|Corp|Corporation|Co|Cos|Ltd|Limited|PLC|N\.?V|S\.?A|L\.?P|Spa)\.?$/i,'$1');return c?`${t} class ${c[2].toUpperCase()}`:t;};
function issuers(si){
  if(si.__names)return si.__names;const m=new Map(),add=h=>{if(h.ticker&&h.company&&!m.has(tick(h.ticker)))m.set(tick(h.ticker),String(h.company));};
  records(si.managers).forEach(x=>{records(x.top).forEach(add);records(x.moves).forEach(add);});records(si.moves).forEach(add);
  m.lettered=new Set([...m.values()].filter(n=>/\s+(?:CL|Class)\s+[BC]$/i.test(n)).map(n=>issuer(n).replace(/ class [BC]$/,'').toLowerCase()));
  Object.defineProperty(si,'__names',{value:m});return m;
}
const usName=(...a)=>rawName(...a).replace(/ class ([A-C])$/,' class\u00a0$1');
function rawName(t,company_,ri,si){                       // the fund's own name for a US share, else the filing's issuer
  const k=tick(t),raw=company_||(si?issuers(si).get(k):'')||'';
  if(/\s+(?:CL|Class)\s+[A-C]$/i.test(raw))return issuer(raw);
  const twin=si&&raw&&issuers(si).lettered.has(issuer(raw).toLowerCase())?' class A':'';    // two lines of one company, one without its letter
  const x=riRows(ri).find(y=>y.book!=='INDO'&&!/\.JK$/.test(String(y.ticker))&&tick(y.ticker)===k&&isName(company(y.name),k));
  const short=issuer(raw),other=si&&short!==k&&issuers(si).has(short);                       // "NOW Inc." is not ServiceNow, whose code is NOW
  return(x?company(x.name).replace(/\s*\(ADR\)$/,''):other?raw.replace(/\.$/,''):short)+twin;
}

const MARKET=/^(.+?): ([\d.,]+) on (\d{1,2} [A-Z][a-z]+)(?:, ([+-]?[\d.]+%) over the (?:week|month)(?: \(([+-]?[\d.]+%) with dividends\))?)?(?:; its last session alone: ([+-]?[\d.]+%))?\.$/;
const tone=s=>{const v=parseFloat(String(s||'').replace(/,/g,''));return/^[+-]?[\d.,]+%$/.test(s||'')?cls(v):'';};
const cell=s=>s?esc(minus(s)):'—';
function marketsTable(items,word){                       // the report's list of markets as a table
  const rows=items.map(x=>MARKET.exec(x)).filter(Boolean);if(rows.length<2)return{html:'',rest:items};
  const days=rows.map(m=>m[3]),main=[...days].sort((a,b)=>days.filter(x=>x===b).length-days.filter(x=>x===a).length)[0],div=rows.some(m=>m[5]);
  return{day:main,rest:items.filter(x=>!MARKET.test(x)),html:`<table class="mk-tab"><thead><tr><th>Market</th><th class="num hide-s">Close</th><th class="num">Over the ${word}</th>${div?'<th class="num hide-s">With dividends</th>':''}<th class="num">Last session</th></tr></thead><tbody>${rows.map(m=>{const p=/^(.*?)\s*\((.*)\)$/.exec(m[1]),about=[p&&p[2],m[3]!==main&&`close of ${m[3]}`].filter(Boolean).join(', ');
    const t=/ per /.test(m[1])?()=>'':tone;              // an exchange rate has no good side, so it stays plain
    return`<tr><td>${esc(p?p[1]:m[1])}${about?`<span class="sub1 hide-s">${esc(tied(about))}</span>`:''}<span class="sub1 show-s">${esc(tied([m[2],about].filter(Boolean).join(', ')))}</span></td><td class="num hide-s">${esc(m[2])}</td><td class="num ${t(m[4])}">${cell(m[4])}</td>${div?`<td class="num hide-s ${t(m[5])}">${cell(m[5])}</td>`:''}<td class="num ${t(m[6])}">${cell(m[6])}</td></tr>`;}).join('')}</tbody></table>`};
}
const priceOf=(c,v)=>`<span data-px="${esc(c)}">${cell(v)}</span>`,UNIT='<span data-unit="1"></span>';
const codeSpan=(c,under)=>`<span class="nm" data-c="${esc(c)}" data-row="2">${esc(c)}</span>${under?`<span class="sub1 show-s">${esc(c)}, ${under}</span>`:''}`;      // on phones the code moves to the line below
const numeric=s=>/^(?:[+-]?(?:Rp|\$)?[\d.,]+(?:%| billion)?|none|not measured|above it already|—)$/.test(s);
function plainTable(t){                                  // any table of the report's text; phones keep the four columns that matter
  const stock=t.head[0]==='Stock',keep=stock?['Stock','Price above exit','Gain to target']:t.head.slice(0,4),at=t.head.indexOf('Price'),st=stock?t.head.indexOf('Status'):-1;
  const cols=t.head.map((h,i)=>({h,i,num:t.rows.length>0&&t.rows.every(r=>numeric(r[i]||'—')),hide:!keep.includes(h)})).filter(c=>c.i!==st);let group=null;const end=cols.filter(c=>!c.hide).pop(),k=c=>`${c.num?'num ':''}${c.hide?'hide-s':c===end?'mk-z':''}`;
  return`<div class="scroll"><table class="mk-flat"><thead><tr>${cols.map(c=>`<th class="${k(c)}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>{
    const g=st>=0&&r[st]!==group?`<tr class="mk-grp"><td colspan="${cols.length}">${esc(cap(group=r[st]))}</td></tr>`:'';
    return`${g}<tr>${cols.map(c=>`<td class="${k(c)}">${stock&&c.i===0?`${codeSpan(r[0],at>0?`price\u00a0${priceOf(r[0],r[at])}`:'')}`:stock&&/^(Price|Exit price|Target)$/.test(c.h)?priceOf(r[0],r[c.i]):c.num?cell(r[c.i]):prose(r[c.i]||'')}</td>`).join('')}</tr>`;}).join('')}</tbody></table></div>`;
}
function bullets(items){                                 // a remark that ends several points in the same words is said once, below them
  if(!items.length)return'';if(items.length===1)return`<p>${prose(items[0])}</p>`;
  const two=items.map(x=>/^(.*?(?:[^.\d]\.|\)\.)) ([A-Z].*)$/.exec(x)),tail=two[0]&&two[0][2],same=items.length>1&&tail&&two.every(m=>m&&m[2]===tail);
  return`<ul class="rlist">${(same?two.map(m=>m[1]):items).map(x=>`<li>${prose(x)}</li>`).join('')}</ul>${same?`<p>${prose(tail)}</p>`:''}`;
}
const textOf=blocks=>blocks.map((x,i)=>i&&i===blocks.length-1&&blocks[i-1].table&&(x.p||(x.items||[]).length===1)?`<p class="mk-foot">${prose(x.p||x.items[0])}</p>`:x.p?`<p>${prose(x.p)}</p>`:x.items?bullets(x.items):x.table?plainTable(x.table):x.h?`<h3>${prose(x.h)}</h3>`:'').join('');
function partsOf(body){                                  // the text under each heading
  const out=[];blocksOf(body).forEach(x=>{if(x.h||!out.length)out.push({title:x.h||'',blocks:[]});if(!x.h)out[out.length-1].blocks.push(x);});return out.filter(p=>p.blocks.length);
}
const sheet=(title,body,aux)=>`<section class="panel"><div class="ptitle"><h2 style="font-size:inherit">${esc(title)}</h2>${aux?`<span class="aux">${aux}</span>`:''}</div>${body}</section>`;
function correctionSheet(r,n){
  const c=asRecord(r.correction),bs=asRecord(c.books),K=[['fund_pct','Return',pct],['bench_pct','Benchmark',pct],['active_pp','Lead, points',v=>signed(v,2)],['ahead_since_inception_pp','Lead since the start, points',v=>signed(v,2)]];
  const rows=BOOKS.map(b=>{const a=asRecord(asRecord(bs[b]).first_version),z=asRecord(asRecord(bs[b]).corrected),k=K.some(([f])=>num(a[f])!==num(z[f]))?K.filter(([f])=>num(a[f])!=null||num(z[f])!=null):[];
    return k.length?`<tr class="mk-grp"><td colspan="3">${bookKey(b)}${esc(bookName(b))}</td></tr>${k.map(([f,l,show])=>`<tr><td>${l}</td><td class="num muted">${esc(show(a[f]))}</td><td class="num"><b>${esc(show(z[f]))}</b></td></tr>`).join('')}`:'';}).join('');
  if(!rows&&!n.why)return'';
  return sheet('What was corrected',`${rows?`<table><thead><tr><th><span class="sr-only">Figure</span></th><th class="num">First version</th><th class="num">Corrected</th></tr></thead><tbody>${rows}</tbody></table>`:''}
    <div class="pnote">${[n.why,n.also.replace('The comment below is new','The comment in this report is new')].filter(Boolean).map(x=>`<p>${prose(x)}</p>`).join('')}</div>`);
}
function booksSheet(r,bt){
  const since=BOOKS.map(b=>{const x=bt[b];if(!x)return'';const p=k=>{const v=parseFloat(String(x[k]||''));return Number.isFinite(v)?v:null;},f=p('Return since inception'),m=p('Benchmark since inception'),d=f!=null&&m!=null?Math.round((f-m)*100)/100:null;
    return`<tr><td style="white-space:nowrap">${bookKey(b)}${esc(bookName(b))}</td><td class="num hide-s">${esc(String(x.Value||'—').replace(/ billion$/,'bn'))}</td><td class="num ${cls(f)}">${esc(pct(f))}</td><td class="num">${esc(pct(m))}</td><td class="num ${cls(d)}">${esc(signed(d,2))}</td></tr>`;}).join('');
  return since?`<table class="mk-tab"><thead><tr><th>Book</th><th class="num hide-s">Value</th><th class="num">Return</th><th class="num">Benchmark</th><th class="num">Lead, points</th></tr></thead><tbody>${since}</tbody></table>`:'';
}
const TRADE=/^(Bought|Sold|Exchanged) ([\d,.]+) (\S+) at ([\d,.]+) on (\d{1,2} [A-Z][a-z]+)\.$/;
function tradesSheet(items,word){
  const t=items.map(x=>TRADE.exec(x)).filter(Boolean);
  return t.length?sheet(`Trades of the ${word}`,`<table><thead><tr><th>Share</th><th class="num">Number</th><th class="num">Price</th></tr></thead><tbody>${t.map(m=>`<tr><td>${codeSpan(m[3],`${m[1].toLowerCase()} on ${esc(tied(m[5]))}`)}<span class="sub1 hide-s">${m[1]} on ${esc(m[5])}</span></td><td class="num">${esc(m[2])}</td><td class="num">${priceOf(m[3],m[4])}</td></tr>`).join('')}</tbody></table>`,UNIT):'';
}
const LESSON=/^(\d+) (?:tracked )?superinvestors (added|cut) (\S+?)(?: last filing \((\d+) hold it\)|, which is in Six South coverage)\. (.+)$/;
const OWN=/^(?:Open \w+ forecasts have lost|Analyst Brier on \w+|Killed ideas are|Committed probabilities are low)\b/;
function lessonsSheet(title,all){                         // what the investors we follow did, one line for each share; the fund's own forecasts apart, in the words of the Learning page
  const say=(window.SixSouthLearning||{}).candidate,own=say?all.filter(x=>OWN.test(x)).map(x=>say({text:x})):[],items=all.filter(x=>!OWN.test(x));
  return(items.length?investorSheet(title,items):'')+(own.length?sheet('What the fund’s own forecasts show',`<div class="pbody rbody mk-text">${own.map(x=>`<p><b>${esc(x.h)}.</b> ${esc(x.p)}</p>`).join('')}</div>`):'');
}
function investorSheet(title,items){
  const hit=items.map(x=>LESSON.exec(x)),rows=hit.filter(Boolean),other=items.filter((_,i)=>!hit[i]);if(!rows.length)return sheet(title,`<div class="pbody rbody mk-text">${bullets(items)}</div>`);
  const say=did=>{const a=rows.filter(m=>m[2]===did),t=[...new Set(a.map(m=>m[5]))].map(x=>prose(x.replace(/\s+—\s+/g,': '))).join(' ');const mixed=a.length<rows.length;return!a.length?'':did==='cut'?`<p>${list(a.map(m=>`<span data-c="${esc(m[3])}" data-us="1">${esc(m[3])}</span>`))}: the fund has studied ${a.length===1?'it':'them'} too. ${t}</p>`:`<p>${!mixed?t:/^Not a signal by itself/.test(t)?`The buying is n${t.slice(1)}`:`On those that were added: ${t}`}</p>`;};
  const kinds=['added','cut'].filter(k=>rows.some(m=>m[2]===k)),count=rows.some(m=>m[4]);
  return sheet(title,`<table class="mk-flat mk-tab"><thead><tr><th>Share</th>${kinds.map(k=>`<th class="num">${k==='added'?'Added by':'Cut by'}</th>`).join('')}${count?'<th class="num">Held by</th>':''}</tr></thead><tbody>${[...new Set(rows.map(m=>m[3]))].map(c=>{const mine=rows.filter(m=>m[3]===c),h=mine.find(m=>m[4]);
    return`<tr><td><span class="nm" data-c="${esc(c)}" data-us="1">${esc(c)}</span></td>${kinds.map(k=>`<td class="num">${esc((mine.find(m=>m[2]===k)||[])[1]||'—')}</td>`).join('')}${count?`<td class="num">${h?esc(h[4]):'—'}</td>`:''}</tr>`;}).join('')}</tbody></table>
    ${other.length?`<div class="pbody rbody mk-text">${bullets(other)}</div>`:''}<div class="pnote">${say('added')}${say('cut')}${kinds.length>1?'<p>A dash means that the report gives no number.</p>':''}</div>`);
}
function balance(row){                                   // two columns of about the same length: a later sheet of the right one may change sides
  const [a,b]=row?row.children:[];if(!a||!b||a.offsetTop!==b.offsetTop)return;
  for(let k=0;k<2;k++){
    const gap=b.offsetHeight-a.offsetHeight,left=x=>Math.abs(gap-2*(x.offsetHeight+20)),best=[...b.children].slice(2).sort((x,y)=>left(x)-left(y))[0];
    if(!best||left(best)>Math.abs(gap)-40)return;a.appendChild(best);
  }
}
async function reportPage(el,id,live){
  el.innerHTML=`<div class="rcrumb mk-bar mk-np"><a href="#market">All market reports</a><nav class="mk-hop hide-s" id="mk-hop" aria-label="Neighbouring reports"></nav></div><div id="mk-main"><div class="empty">Loading the report…</div></div>`;
  const start=startDay(),shut=shutDays(),mr=await feed('market_reports');M.start=await soon(start)||'';M.shut=await soon(shut);if(!live())return;
  const main=$('mk-main'),all=reportRows(mr),r=all.find(x=>x.id===id);
  if(!r){main.innerHTML=`<h1 class="sr-only">Market report</h1>${mr?empty('There is no report at this address. The list of all reports has the ones that exist.'):missing('The report')}`;return;}
  const n=narrativeOf(r),bt=booksTable(r),word=monthly(r)?'month':'week',kin=all.filter(x=>x.kind===r.kind),k=kin.indexOf(r),won=outcome(r),later=kin[k-1],earlier=kin[k+1];
  const written=asRecord(r.correction).first_published||wibDay(r.recorded_at),parts=partsOf(r.body),left=[],right=[];
  const comment=textOf(n.comment);
  if(comment)left.push(sheet('What happened',`<div class="pbody rbody mk-text${r.model?' voice':''}">${comment}</div><div class="pnote">${r.model?'An AI wrote this comment from the figures in this report. A program then checked that every percentage in it is one of them.':'Put together by a program from the figures in this report. No AI wrote it.'}</div>`));
  parts.forEach(p=>{
    if(/^market/i.test(p.title)){const items=p.blocks.flatMap(x=>x.items||[]),t=marketsTable(items,word),other=p.blocks.filter(x=>!x.items);
      left.push(sheet('Markets',`${t.html}<div class="pbody rbody mk-text">${bullets(t.rest)}${textOf(other)}</div>`,t.day?esc(tied(`Closes of ${t.day}`)):''));return;}
    if(/^the fund/i.test(p.title)){
      const t=booksSheet(r,bt),items=p.blocks.flatMap(x=>x.items||[]),other=p.blocks.filter(x=>!x.items&&!(t&&x.table)),small=/^(The returns run from|Benchmarks:)/,say=items.filter(x=>!TRADE.test(x)&&!small.test(x));
      // the days of the period stand at the top of the page; here they would seem to belong to the returns since the start
      const foot=items.filter(x=>small.test(x)).map(x=>x.replace(/^The returns run from [^.]*\.\s*/,'')).filter(Boolean).reverse(),body=bullets(say)+textOf(other);
      const to=BOOKS.map(b=>figure(r,b).to).find(realDay);
      right.push(sheet(`The books since ${M.start?day(M.start):'the start'}`,`${t}${body?`<div class="pbody rbody mk-text">${body}</div>`:''}${foot.length?`<div class="pnote">${foot.map(prose).join(' ')}</div>`:''}`,to?esc(tied(`To ${closeOf(to)}`)):''),tradesSheet(items,word));return;}
    if(/^lessons/i.test(p.title)&&p.blocks.every(x=>x.items)){right.push(lessonsSheet('What the great investors did',p.blocks.flatMap(x=>x.items)));return;}
    const wide=p.blocks.some(x=>x.table),priced=p.blocks.some(x=>x.table&&x.table.head[0]==='Stock');(wide?left:right).push(sheet(p.title,`<div class="pbody rbody mk-text">${textOf(p.blocks)}</div>`,priced?UNIT:''));});
  if(isRecord(r.correction))right.splice(1,0,correctionSheet(r,n));
  const step=(x,label)=>x?`<a class="rbtn" href="${esc(reportLink(x))}">${label}: ${esc(titleOf(x,true))}</a>`:'';
  $('mk-hop').innerHTML=step(earlier,'Earlier')+step(later,'Later');
  if(/^#market/.test(location.hash))document.title=`${titleOf(r)}, Six South Capital`;
  main.innerHTML=`<article><div class="pagehead" style="margin-top:0"><div><h1>${esc(titleOf(r))}</h1>
      <p>${esc(won?`${won}, measured ${span(r)}.`:'')} ${written?esc(tied(`Written on ${longDay(written)}.`)):''}</p>${fixNote(r)}</div></div>
    <div class="panel mk-pair">${BOOKS.map(b=>bookBlock(r,b,bt[b])).join('')}</div>
    <div class="dgrid wide-l mk-cols" style="margin-top:20px"><div class="col">${left.join('')}</div><div class="col">${right.join('')}</div></div>
    <nav class="mk-step mk-np" aria-label="Other reports">${step(earlier,'Earlier')}${step(later,'Later')}</nav></article>`;
  balance(main.querySelector('.mk-cols'));nameCodes(main,live);
}

/* ---------------------------------------------------------------- what the great investors hold */
const who2=m=>{const [a,...b]=String(m||'').split(/\s+-\s+/);return{name:a.trim(),firm:b.join(' - ').trim()};};
const quarterWords=p=>{const m=/^Q([1-4]) (\d{4})$/.exec(String(p||''));return m?`the ${['first','second','third','fourth'][m[1]-1]} quarter of ${m[2]}`:String(p||'the latest quarter');};
const DID={new:'Bought',buy:'Bought',add:'Added',reduce:'Cut',exit:'Sold'},KINDS=[['','All'],['bought','Bought'],['added','Added'],['cut','Cut'],['sold','Sold']];
const didOf=x=>x.move==='new'&&!x.activity?'New':DID[x.move]||'';
// a count that several managers share at the very top is the limit of the source, not a count
const capOf=men=>{const n=men.map(m=>num(m.n_holdings)||0),top=Math.max(...n);return n.filter(x=>x===top).length>1?top:Infinity;};
const held=(m,limit,short)=>num(m.n_holdings)==null?'—':Number(m.n_holdings)>=limit?`${fmt0(m.n_holdings)}${short?'+':' or more'}`:fmt0(m.n_holdings);
function latestQuarter(men){                             // the quarter most lists belong to, and the lists that are older
  const by=new Map();men.forEach(m=>{const k=String(m.period||'');by.set(k,(by.get(k)||[]).concat(m));});
  const [key,most]=[...by].sort((a,b)=>b[1].length-a[1].length)[0];return{key,date:most[0].portfolio_date||'the last day of the quarter',words:quarterWords(key),others:men.filter(m=>String(m.period||'')!==key)};
}
async function investorsPage(el,q,live){
  el.innerHTML=head('superinvestors','What the great investors hold','Large managers must list their US shares every quarter, up to 45 days after it ends.')+'<div id="mk-main"><div class="empty">Loading the holdings…</div></div>';
  const wait=Promise.all([feed('research_index'),northShares()]),si=await feed('superinvestors');if(!live())return;
  const main=$('mk-main'),men=records(si&&si.managers).filter(m=>m.manager&&records(m.top).length).sort((a,b)=>Number(b.portfolio_value||0)-Number(a.portfolio_value||0));
  if(!men.length){main.innerHTML=si?empty('No holdings are on file yet. They appear here after the next quarterly lists.'):missing('The holdings');return;}
  const got=await soon(wait,1200),[index,north]=got||[null,null],ri=isRecord(RI)?RI:index;if(!live())return;
  const {key:mainQ,date,words:quarter,others}=latestQuarter(men);M.limit=capOf(men);
  $('mk-intro').innerHTML=esc(`Large managers must list their US shares every quarter, up to 45 days after it ends. ${men.length===1?`Here is the list of one well-known manager for ${quarter}. It shows`:`Here are the lists of ${fmt0(men.length)} well-known ones for ${quarter}. They show`} what was owned on ${date}, not what is owned today.${others.length?` ${others.length===1?`The list of ${who2(others[0].manager).firm||who2(others[0].manager).name} is`:`${others.length} lists are`} from an older quarter.`:''}`);
  main.innerHTML=`${menSheet(men,ri,mainQ,si)}
    <div class="dgrid wide-l section mk-two"><section><div class="shead"><h2>Biggest moves of the quarter</h2><p>${esc(movesWords(si,men))}</p></div><div class="panel" id="mk-moves"></div></section>
      <section><div class="shead"><h2>Most widely held</h2><p>${esc(wideWords(si,men,ri))}</p></div><div class="panel" id="mk-wide"></div></section></div>
    ${ourBooks(si,men,ri,north)}`;
  moves($('mk-moves'),si,ri,q.get('moves')||'');widely($('mk-wide'),si,men,ri);
  if(!got)wait.then(([late,held_])=>{const x=isRecord(RI)?RI:late;if(!live()||!x)return;const old=main.querySelector('.mk-ours');if(old)old.remove();main.insertAdjacentHTML('beforeend',ourBooks(si,men,x,held_));});
  const more=main.querySelector('[data-men]');if(more)more.addEventListener('click',()=>{const box=more.closest('.mk-men');box.classList.add('all');const nx=box.querySelectorAll('summary')[8];if(nx)nx.focus();});
}
function menSheet(men,ri,mainQ,si){
  const top3=m=>records(m.top).slice(0,3).reduce((a,h)=>a+(num(h.weight_pct)||0),0),s=men.filter(m=>records(m.top).length>2).sort((a,b)=>top3(b)-top3(a)),hi=s[0],lo=s[s.length-1],nm=m=>who2(m.manager).name;
  const words=s.length>1?`Three shares make up ${share(top3(hi),0)} of ${nm(hi)}’s list and ${share(top3(lo),0)} of ${nm(lo)}’s. Open a manager to see the ten largest holdings and what changed.`:`Open ${men.length>1?'a':'the'} manager to see the ten largest holdings and what changed.`;
  return`<section><div class="shead"><h2>Where each of them has the money</h2><p>${esc(words)}</p></div><div class="panel mk-men"><div class="hd"><span>Manager</span><span>The three largest holdings, then the next seven in a paler shade</span><span>Holdings</span><span>Value</span><span></span></div>${men.map(m=>{
    const w=who2(m.manager),top=records(m.top),old=String(m.period||'')!==mainQ;
    return`<details><summary><span><b class="nm">${esc(w.name)}</b><span class="sub1">${esc([w.firm,old?`holdings of ${m.portfolio_date}`:''].filter(Boolean).join(', '))}</span></span>
      <span class="mid"><span class="mk-mix" aria-hidden="true">${top.map(h=>`<i style="width:${Math.max(0,num(h.weight_pct)||0)}%"></i>`).join('')}</span><span class="names">${esc(top.slice(0,3).map(h=>`${usName(h.ticker,h.company,ri,si)}\u00a0${share(h.weight_pct,0)}`).join(', '))}</span></span>
      <span class="n cnt">${esc(held(m,M.limit,true))}</span><span class="n">${esc(moneyC(m.portfolio_value,'USD'))}</span></summary>${manDetail(m,ri,si)}</details>`;}).join('')}${men.length>8?`<div class="mk-more show-s"><button type="button" class="rbtn" data-men="1">Show all ${men.length} managers</button></div>`:''}</div></section>`;
}
function manDetail(m,ri,si){
  // the feed gives a manager's largest positions that changed and, for all managers together, the largest changes: both belong here
  const mv=[...new Map([...records(si.moves).filter(x=>x.manager_code===m.code&&x.period===m.period),...records(m.moves)].map(x=>[x.ticker,x])).values()].filter(x=>didOf(x))
    .sort((a,b)=>Math.abs(delta(b)||0)-Math.abs(delta(a)||0)||(num(b.weight_pct)||0)-(num(a.weight_pct)||0));
  const fresh=new Set(mv.filter(x=>didOf(x)==='New').map(x=>x.ticker)),ch=h=>h.activity?esc(shares(h.activity)):`<span class="muted">${fresh.has(h.ticker)?'new in the list':'unchanged'}</span>`;
  return`<div class="mk-in"><div><h3>Ten largest holdings</h3><table class="bare"><thead><tr><th>Company</th><th class="num">Weight</th><th class="num">Change in shares</th></tr></thead><tbody>${records(m.top).map(h=>`<tr><td>${esc(usName(h.ticker,h.company,ri,si))} <span class="muted">${esc(h.ticker)}</span></td><td class="num">${esc(share(h.weight_pct))}</td><td class="num">${ch(h)}</td></tr>`).join('')}</tbody></table></div>
    <div><h3>What changed in the quarter</h3>${mv.length?`<table class="bare"><thead><tr><th>Company</th><th><span class="sr-only">What was done</span></th><th class="num">Weight before</th><th class="num">After</th></tr></thead><tbody>${mv.slice(0,10).map(x=>`<tr><td>${esc(usName(x.ticker,x.company,ri,si))}</td><td>${didTag(x)}</td><td class="num">${esc(before(x))}</td><td class="num">${esc(num(x.weight_pct)?small(x.weight_pct):'none')}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted">No change on file.</p>'}
    <p class="small muted" style="margin-top:8px">${esc(held(m,M.limit))} holdings, ${esc(moneyC(m.portfolio_value,'USD'))}, on ${esc(m.portfolio_date||'the last day of the quarter')}.${webLink(m.source_url)?` <a href="${esc(webLink(m.source_url))}" target="_blank" rel="noopener noreferrer nofollow" style="white-space:nowrap">See the whole list</a>`:''}</p></div></div>`;
}
const shares=a=>{const m=/^(Add|Reduce)\s+([\d.]+)%$/i.exec(String(a||''));if(!m)return/^buy$/i.test(a)?'new':/^sold out$/i.test(a)?'all sold':String(a||'');
  const v=Number(m[2]),up=/^add/i.test(m[1]);return up&&v>=1000?`×${fmt0(v/100+1)}`:v<.05?`${up?'up':'down'} under 0.1%`:signed(up?v:-v,v<1?1:0,'%');};
const small=v=>Number(v)<.05?'under 0.1%':share(v),part=v=>v?small(v):'nothing';
const before=x=>num(x.prev_weight_pct)!=null?small(x.prev_weight_pct):/^(new|buy)$/.test(x.move)?'none':'not on file';
const didTag=x=>{const d=didOf(x);return`<span class="rate ${{Bought:'buy',Added:'add',Cut:'reduce',Sold:'sell'}[d]||'nr'}">${d==='New'?'New<span class="mk-xs"> in the list</span>':esc(d)}</span>`;};
const delta=x=>{const p=num(x.prev_weight_pct),w=num(x.weight_pct);return w==null?null:p!=null?w-p:/^(new|buy)$/.test(x.move)?w:null;};
function movesWords(si,men){
  const no=men.filter(m=>Number(m.snapshots)<2).length;
  return`Ranked by the change in the share’s weight in the manager’s list. Share prices move a weight too, so the change in shares shows what was really bought or sold.${no?` For ${no} of the managers only one quarter is on file, so most of their moves cannot be ranked yet.`:''}`;
}
function moves(host,si,ri,kind){
  const all=records(si.moves).map(x=>({x,d:delta(x),k:{Bought:'bought',New:'bought',Added:'added',Cut:'cut',Sold:'sold'}[didOf(x)]})).filter(m=>m.d!=null&&m.k).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
  const st={kind:KINDS.some(k=>k[0]===kind)?kind:'',n:12},max=Math.max(1,...all.map(m=>Math.max(num(m.x.weight_pct)||0,num(m.x.prev_weight_pct)||0)));
  const draw=()=>{
    const rows=all.filter(m=>!st.kind||m.k===st.kind),shown=rows.slice(0,st.n),X=v=>(Math.max(0,v)/max*100).toFixed(2)+'%';
    host.innerHTML=`<div class="ptitle"><span class="seg mk-np mk-kinds" role="group" aria-label="Kind of move">${KINDS.map(([k,v])=>`<button type="button" data-k="${k}" class="${k===st.kind?'on':''}" aria-pressed="${k===st.kind}">${v}</button>`).join('')}</span></div>
      ${rows.length?`<table><thead><tr><th>Share and manager</th><th><span class="show-s">Shares</span></th><th class="hide-s">Weight, <span class="mk-dot"></span>before <span class="mk-dot f"></span>after</th><th class="num mk-z"><span class="hide-s">Change, points</span><span class="show-s">Weight, points</span></th><th class="num hide-s">Change in shares</th></tr></thead><tbody>${shown.map(({x,d})=>{const a=num(x.prev_weight_pct)||0,z=num(x.weight_pct)||0,w=who2(x.manager);
        return`<tr><td><span class="nm">${esc(usName(x.ticker,x.company,ri,si))}</span><span class="sub1">${esc(w.name)}</span></td><td>${didTag(x)}<span class="sub1 show-s">${/^(new|all sold|)$/.test(shares(x.activity))?'':esc(shares(x.activity))}</span></td>
          <td class="hide-s"><span class="mk-dumb ${d>0?'up':'down'}" title="${esc(`${share(a)} before, ${share(z)} after`)}"><i style="left:${X(Math.min(a,z))};width:${X(Math.abs(z-a))}"></i><b style="left:${X(a)}"></b><u style="left:${X(z)}"></u></span><span class="sub1 num">${esc(`${part(a)} to ${part(z)}`)}</span></td>
          <td class="num mk-z">${esc(signed(d,1))}</td><td class="num hide-s">${x.activity?esc(shares(x.activity)):'<span class="muted">not given</span>'}</td></tr>`;}).join('')}</tbody></table>`:empty('No move of this kind on file.')}
      ${rows.length>shown.length?`<div class="mk-more"><button type="button" class="rbtn" data-more="1">Show ${Math.min(20,rows.length-shown.length)} more</button></div>`:''}`;
  };
  host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.more){const at=st.n;st.n+=20;draw();const nx=host.querySelector('[data-more]')||host.querySelector('tbody tr:nth-child('+(at+1)+')');if(nx&&nx.focus)nx.focus();return;}
    st.kind=b.dataset.k;st.n=12;setAddress('superinvestors'+(st.kind?`?moves=${st.kind}`:''));draw();const again=host.querySelector(`button[data-k="${st.kind}"]`);if(again)again.focus();});
  draw();
}
const wideRows=si=>records(si.consensus).filter(c=>num(c.holders)!=null).sort((a,b)=>b.holders-a.holders||(b.net||0)-(a.net||0));
function wideWords(si,men,ri){
  const c=wideRows(si);if(!c.length)return'';const max=c[0].holders,top=c.filter(x=>x.holders===max).map(x=>usName(x.ticker,'',ri,si)||x.ticker);
  return`${top.length>4?`${top.length} shares`:list(top)} ${top.length===1?'is':'are'} on ${max} of the ${men.length} lists${top.length===1?'':' each'}.`;
}
function widely(host,si,men,ri){
  const all=wideRows(si),st={n:18};
  const draw=()=>{host.innerHTML=all.length?`<table class="mk-flat"><thead><tr><th>Share</th><th><span class="hide-s">On how many of the ${men.length} lists</span><span class="show-s">Of ${men.length} lists</span></th><th class="num">Added</th><th class="num">Cut</th></tr></thead><tbody>${all.slice(0,st.n).map(c=>`<tr><td><span class="nm">${esc(usName(c.ticker,'',ri,si)||c.ticker)}</span></td>
      <td class="mk-lists" title="${esc(list(asArray(c.managers).map(x=>who2(x).name)))}"><span class="mk-ticks" aria-hidden="true">${men.map((_,i)=>`<i class="${i<c.holders?'y':''}"></i>`).join('')}</span> <span class="num">${esc(fmt0(c.holders))}</span></td><td class="num">${esc(fmt0(c.buyers))}</td><td class="num">${esc(fmt0(c.sellers))}</td></tr>`).join('')}</tbody></table>
      ${all.length>st.n?`<div class="mk-more"><button type="button" class="rbtn" data-more="1">Show ${Math.min(20,all.length-st.n)} more</button></div>`:''}
      <div class="pnote">Added counts the managers who bought or added in the quarter, cut those who sold some or all. A change of up to 2% in the number of shares is not counted${men.some(m=>Number(m.snapshots)<2)?', except where only one quarter is on file':''}.</div>`:empty('Nothing is held by more than one of them.');};
  host.addEventListener('click',e=>{if(!e.target.closest('[data-more]'))return;st.n+=20;draw();const b=host.querySelector('[data-more]');if(b)b.focus();});draw();
}
// the fund's own last word on a US share
function rulingOf(t,ri,north){
  const same=x=>x.book!=='INDO'&&tick(x.ticker)===tick(t),lost=id=>(records(asRecord(ri&&ri.kill_scorecard).rows).find(r=>r.thesis_id===id)||{}).killed;
  const cases=records(ri&&ri.theses).filter(same).map(c=>({c,on:String(c.judged||lost(c.id)||c.drafted||'').slice(0,10)})).sort((a,b)=>b.on.localeCompare(a.on));
  const card=records(ri&&ri.ideas).filter(same).sort((a,b)=>String(b.asof).localeCompare(String(a.asof)))[0],own=!!north&&north.includes(tick(t));
  if(cases.length){const {c,on}=cases[0],v=String(c.verdict||''),stock=records(ri.stocks).find(same)||{},yes=v.startsWith('PASS');
    const why=yes&&num(c.entry)!=null&&num(c.price)!=null?`The case buys at ${money(c.entry,'USD')} or less. The share ${stock.price_intraday?'stood':'closed'} at ${money(c.price,'USD')}${realDay(stock.price_asof)?`${stock.price_intraday?' during trading':''} on ${dayShort(stock.price_asof)}`:''}.`:tied(deskText(REASON[c.kill_reason]||c.kill_reason||'').replace(/^The thesis\b/,'The case').replace(', so its case could',', so it could'));
    return{kind:own?'held':yes?'yes':v==='KILL'?'no':v==='REVISE'?'back':'open',tag:own?'<span class="verdict pass">Held</span>':verdictTag(c.verdict,c.size_multiplier),on,why,link:`#research/thesis/${encodeURIComponent(c.id)}`,text:'Read the case'};}
  if(card)return{kind:'card',watch:/^(WATCH|PROMOTED)$/.test(card.verdict||'')?'yes':'no',link:`#research/stock/${encodeURIComponent(card.ticker)}`};
  return null;
}
function ourBooks(si,men,ri,north){
  const rows=records(si.overlap_with_6s).map(c=>({c,o:rulingOf(c.ticker,ri,north)})).filter(x=>x.o).sort((a,b)=>b.c.holders-a.c.holders);
  if(!rows.length)return'';const n=k=>rows.filter(x=>x.o.kind===k).length,own=n('held'),was=(k,t,v='was',w='were')=>k?`${rows.length===1?'it':k} ${k===1?v:w} ${t}`:'',
    fate=[was(n('yes')+own,'approved at a price'),was(n('no'),'rejected'),was(n('back'),'sent back for revision'),was(n('open'),'not judged yet','is','are'),was(n('card'),'a case','never became','never became')].filter(Boolean);
  const words=`${rows.length===1?'One share on these lists has':`${rows.length} of the shares on these lists have`} also been studied by the North Book’s desk: ${list(fate)}.${north?` The North Book ${rows.length===1?own?'holds it':'does not hold it':`holds ${own||'none'} of them`} today.`:''} A place on these lists is never a reason to buy: each share needs a case of its own.`;
  const rank={held:0,yes:1,back:2,open:2,no:3},cases=rows.filter(x=>x.o.kind!=='card').sort((a,b)=>rank[a.o.kind]-rank[b.o.kind]||b.c.holders-a.c.holders),cards=rows.filter(x=>x.o.kind==='card');
  const name=c=>usName(c.ticker,'',ri,si)||c.ticker,cardList=(watch,lead)=>{const a=cards.filter(x=>x.o.watch===watch);return a.length?`${a.length===1?lead.replace('For these','For this one').replace('they are','it is'):lead} ${list(a.map(({c,o})=>`<a href="${esc(o.link)}">${esc(name(c))}</a> (${esc(fmt0(c.holders))})`))}.`:'';};
  return`<section class="section mk-ours"><div class="shead"><h2>What this means for our books</h2><p>${esc(words)}</p></div><div class="panel">${cases.length?`<table class="mk-flat"><thead><tr><th>Share</th><th class="hide-s mk-w">On how many lists</th><th class="hide-s mk-w">In the quarter</th><th class="mk-z">Ruling</th><th class="hide-s mk-w">Date</th><th class="hide-s">Why</th><th class="hide-s"><span class="sr-only">Link</span></th></tr></thead><tbody>${cases.map(({c,o})=>`<tr><td><span class="nm">${esc(name(c))} <span class="muted hide-s" style="font-weight:400;display:inline">${esc(c.ticker)}</span></span><span class="sub1 show-s">${esc(c.ticker)}, on ${esc(plural(c.holders,'list'))}</span><span class="sub1 mk-m hide-s">on ${esc(plural(c.holders,'list'))}, ${esc(theyDid(c))}</span></td>
    <td class="hide-s mk-w mk-lists"><span class="mk-ticks" aria-hidden="true">${men.map((_,i)=>`<i class="${i<c.holders?'y':''}"></i>`).join('')}</span> <span class="num">${esc(fmt0(c.holders))}</span></td><td class="hide-s mk-w" style="white-space:nowrap">${esc(theyDid(c))}</td>
    <td class="mk-z">${o.tag}<span class="sub1 mk-m hide-s">${esc(day(o.on))}</span><span class="show-s small">${esc(day(o.on))}. ${esc(o.why)} <a href="${esc(o.link)}" style="white-space:nowrap">${o.text}</a></span></td><td class="hide-s mk-w muted" style="white-space:nowrap">${esc(day(o.on))}</td><td class="hide-s mk-why">${esc(o.why)}</td><td class="hide-s" style="white-space:nowrap"><a href="${esc(o.link)}">${o.text}</a></td></tr>`).join('')}</tbody></table>`:''}
    ${cards.length?`<div class="pnote">${[cardList('no','For these an analyst wrote a short idea card and went no further. In brackets, the number of lists they are on:'),cardList('yes','Still followed on such a card:')].filter(Boolean).map(x=>`<p>${x}</p>`).join('')}</div>`:''}</div></section>`;
}
const theyDid=c=>{const a=Number(c.buyers)||0,z=Number(c.sellers)||0;return a||z?[a&&`${a} added`,z&&`${z} cut`].filter(Boolean).join(', '):'no change';};

/* ---------------------------------------------------------------- letters and memos */
const STANCE={cautious:'Cautious',constructive:'Constructive',neutral:'Neutral'};
const sourceName=s=>String(s&&s.author||'').replace(/\s*\(.*\)\s*$/,'').replace(/\s+[—–]\s+/,', ').trim()||words(s&&s.key);
const yearIn=d=>{const m=/(?:19|20)\d{2}/.exec(`${d.title||''} ${String(d.url||'').split('?')[0]}`);return m?Number(m[0]):null;};
const unread=d=>asArray(d.themes).some(t=>/incomplete source/i.test(t));
const pointsOf=d=>asArray(d.key_points).filter(p=>typeof p==='string'&&p.trim());
const slugOf=d=>{const end=String(d.url||'').split('?')[0].replace(/\/+$/,'').split('/').pop().replace(/\.(pdf|html?)$/i,'');
  return`${String(d.source||'').split('_')[0]}-${end||d.title}`.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90);};
const DESKS={macro:['MACRO_GLOBAL','the macro desk'],north:['ANALYST_GLOBAL','the North Book’s analyst'],south:['ANALYST_INDO','the South Book’s analyst'],risk:['RISK_OFFICER','the risk officer'],judge:['JUDGE','the Judge'],pm:['PM_INDO','the portfolio managers','PM_GLOBAL']};
function letterRows(mm){                                 // newest first. Without a date, a yearly letter came out early in the next year and a half-yearly one in July, never after it was read
  const names=new Map(records(mm&&mm.sources).map(s=>[s.key,sourceName(s)])),seen=new Map();
  return records(mm&&mm.digests).map(d=>{
    const y=yearIn(d),by=names.get(d.source)||cap(String(d.source||'').split('_')[0])||'Unknown author',t=String(d.title||'').replace(/\s+[—–]\s+/g,', ').trim();
    let slug=slugOf(d);const k=(seen.get(slug)||0)+1;seen.set(slug,k);if(k>1)slug+='-'+k;
    const dated=realDay(d.date),got=realDay(d.recorded_at)?String(d.recorded_at).slice(0,10):'9999',guess=y?/half[- ]?year|semi[- ]?annual|interim/i.test(`${d.title||''} ${d.url||''}`)?`${y}-07-15`:`${y+1}-02-20`:'',order=dated?String(d.date).slice(0,10):guess>got?got:guess;
    return{d,slug,by,order,year:order?Number(order.slice(0,4)):null,when:dated?day(d.date):y?`for ${y}`:'undated',stance:unread(d)?'':STANCE[String(d.market_stance||'').toLowerCase()]||'',
      title:!t?'Untitled letter':/annual letter$/i.test(t)&&!/\d{4}/.test(t)&&y?`${by}, annual letter for ${y}`:t};
  }).sort((a,b)=>b.order.localeCompare(a.order));
}
async function lettersPage(el,slug,q,live,link){
  if(M.letters&&M.letters.box.isConnected){M.letters.go(slug,q.get('by')||'',link);return'own';}
  el.innerHTML=`<div class="mk-letters">${head('memos','Letters and memos','Public letters by well-known investors, read and summed up by an AI.')}<div id="mk-main"><div class="empty">Loading the letters…</div></div></div>`;
  const people=crew(),mm=await feed('superinvestor_memos');let ro=await soon(people);if(!live())return;
  const main=$('mk-main'),box=main.parentNode,all=letterRows(mm);
  if(!all.length){main.innerHTML=mm?empty('No letter has been read yet. The first summaries appear here once the desk has read one.'):missing('The letters');return;}
  $('mk-intro').textContent=lettersWords(all,mm);
  const groups=[...new Map(all.map(x=>[x.d.source,x.by]))].map(([k,v])=>[k,v,all.filter(x=>x.d.source===k).length]).sort((a,b)=>b[2]-a[2]);
  const FIRST=window.innerWidth<=860?10:20,st={by:'',n:FIRST,open:null},address=x=>`memos${x?'/'+encodeURIComponent(x.slug):''}${st.by?`?by=${encodeURIComponent(st.by)}`:''}`;
  main.innerHTML=`<div class="mk-find mk-np"><div class="mk-pick" role="group" aria-label="Written by">${[['','All',all.length],...groups].map(([k,v,n])=>`<button type="button" class="rbtn" data-by="${esc(k)}">${esc(v)} <span>${n}</span></button>`).join('')}</div>
      <div class="panel" style="margin-top:14px"><div class="ptitle"><h2 style="font-size:inherit">How the letters saw the market</h2><span class="aux mk-keys"><span><span class="mk-key cau"></span>Cautious</span><span><span class="mk-key con"></span>Constructive</span><span><span class="mk-key"></span>Neutral, or no view</span></span></div><div class="pbody"><p class="mk-mood"></p><div class="mk-years"></div></div></div></div>
    <div class="mk-let"><div class="side mk-np"><nav class="panel lst" aria-label="Letters, newest first"></nav></div><article class="panel read"></article></div>`;
  const nav=main.querySelector('.lst'),read=main.querySelector('.read'),strip=main.querySelector('.mk-years'),rows=()=>all.filter(x=>!st.by||x.d.source===st.by),now=()=>st.open||rows()[0];
  const drawList=()=>{const a=rows(),at=a.indexOf(now());if(at>=st.n)st.n=at+5;
    nav.innerHTML=a.slice(0,st.n).map(x=>`<a href="#market/${esc(address(x))}"><b>${esc(x.title)}</b><span class="m"><span>${esc(x.by)}, ${esc(x.when)}</span><span class="mk-st">${esc(x.stance)}</span></span><span class="o">${esc(minus(cut(pointsOf(x.d)[0]||x.d.summary,140)))}</span></a>`).join('')
      +(a.length>st.n?`<div class="mk-more"><button type="button" class="rbtn" data-more="1">Show ${Math.min(20,a.length-st.n)} more</button></div>`:'');};
  const mark=()=>{const a=rows(),k=a.indexOf(now());nav.querySelectorAll('a').forEach((e,i)=>{e.classList.toggle('on',i===k);if(i===k)e.setAttribute('aria-current','true');else e.removeAttribute('aria-current');});
    main.querySelectorAll('[data-by]').forEach(b=>{const on=b.dataset.by===st.by;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
    main.querySelector('.mk-mood').textContent=moodWords(a);read.innerHTML=letterText(now(),ro,address(null));box.classList.toggle('open',!!st.open);main.querySelector('.mk-let').classList.toggle('open',!!st.open);if(strip.__fit&&strip.__w)strip.__fit(strip.__w);};
  const go=(slug_,by,byLink)=>{
    const before=st.by;st.by=groups.some(g=>g[0]===by)?by:'';st.open=all.find(x=>x.slug===slug_)||null;if(st.open&&st.by&&st.open.d.source!==st.by)st.by='';
    const long=nav.querySelectorAll('a').length;if(before!==st.by||!long||rows().indexOf(now())>=long){if(before!==st.by)st.n=FIRST;drawList();}
    mark();const on=nav.querySelector('a.on');if(on&&(on.offsetTop<nav.scrollTop||on.offsetTop+on.offsetHeight>nav.scrollTop+nav.clientHeight))nav.scrollTop=Math.max(0,on.offsetTop-40);
    if(window.innerWidth<=860){jump(st.open?read.getBoundingClientRect().top+window.scrollY-12:(M.place.get(M.key)||0));}
    else if(byLink&&read.getBoundingClientRect().top<64)jump(read.getBoundingClientRect().top+window.scrollY-72);
  };
  main.querySelector('.mk-pick').addEventListener('click',e=>{const b=e.target.closest('[data-by]');if(!b)return;st.by=b.dataset.by;st.open=null;st.n=FIRST;setAddress(address(null));drawList();mark();nav.scrollTop=0;});
  nav.addEventListener('click',e=>{if(!e.target.closest('[data-more]'))return;const at=st.n;st.n+=20;drawList();mark();const a=nav.querySelectorAll('a')[at];if(a)a.focus();});
  yearStrip(strip,all,()=>({by:st.by,now:st.open||(window.innerWidth>860?rows()[0]:null)}),x=>{M.byLink=true;location.hash=`#market/${address(x)}`;});
  if(!ro)people.then(x=>{ro=x;if(x&&live())mark();});
  M.letters={box,go};M.key=null;go(slug,q.get('by')||'',false);M.key=address(st.open)+'';return'own';
}
function lettersWords(all,mm){
  const wait=records(mm.pending),mute=wait.filter(p=>p.needs_text).length,one=wait.length===1;
  return`${all.length===1?'An AI has read this public letter by a well-known investor and summed it up. The summary can be wrong, so the original counts, and the summary links to it.':`An AI has read these ${all.length} public letters by well-known investors and summed each one up. A summary can be wrong, so the original counts, and every summary links to it.`}${wait.length?` ${plural(wait.length,'more letter')} ${one?'is':'are'} waiting${mute===wait.length?`, because no text could be taken from ${one?'the file':'the files'}`:' to be read'}.`:''}`;
}
function moodWords(rows){                                // the last two years, counted
  const last=rows.map(x=>x.year).filter(Boolean)[0];if(!last)return'';const a=rows.filter(x=>x.year>=last-1),n=k=>a.filter(x=>x.stance===k).length,c=n('Cautious'),o=n('Constructive');
  return`${a.length===1?`The one letter here from ${last} ${c?'reads as cautious':o?'reads as constructive':'takes no side'}`:`Of the ${a.length} letters here from ${a[a.length-1].year<last?`${last-1} and `:''}${last}, the AI reads ${c||'none'} as cautious and ${o||'none'} as constructive`}. The mood is the AI’s reading of the text, not a statement by the author.`;
}
// every letter as one mark, stacked by the year it came out
function yearStrip(host,all,state,choose){
  const rows=all.filter(x=>x.year).sort((a,b)=>a.order.localeCompare(b.order));if(rows.length<2)return;
  const y0=rows[0].year,y1=rows[rows.length-1].year+1,per=new Map(),level=rows.map(x=>{const k=per.get(x.year)||0;per.set(x.year,k+1);return k;}),tall=Math.max(...per.values()),pos=[];let at=null,W0=0;
  const show=i=>{
    at=i;const tip=host.querySelector('.ctip'),ring=host.querySelector('.ring');if(!tip||!ring)return;
    if(i==null){tip.hidden=true;ring.setAttribute('r',0);return;}
    const p=pos[i],x=rows[i];ring.setAttribute('cx',p.x);ring.setAttribute('cy',p.y);ring.setAttribute('r',p.r+3);
    tip.innerHTML=`<b>${esc(cut(x.title,60))}</b><div>${esc(x.by)}, ${esc(x.when)}</div>${x.stance?`<div class="muted">Reads as ${esc(x.stance.toLowerCase())}</div>`:''}`;tip.hidden=false;
    const right=p.x>W0*.55;tip.style.left=right?'auto':`${p.x+14}px`;tip.style.right=right?`${W0-p.x+14}px`:'auto';tip.style.top='0px';
  };
  fitted(host,W=>{
    W0=W;const s=state(),L=2,R=2,iw=W-L-R,col=iw/(y1-y0),r=Math.max(2.8,Math.min(5.5,col*.36)),step=2*r+3,T=5,ih=tall*step,H=T+ih+30,a=Date.UTC(y0,0,1),z=Date.UTC(y1,0,1),X=ms=>L+(ms-a)/(z-a)*iw;
    const marks=rows.map((x,i)=>{const p=pos[i]={x:L+(x.year-y0+.5)*col,y:T+ih-(level[i]+.5)*step,r};
      return`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" class="${{Cautious:'cau',Constructive:'con'}[x.stance]||'neu'}${s.by&&x.d.source!==s.by?' off':''}${x===s.now?' on':''}"/>`;}).join('');
    host.innerHTML=`<svg viewBox="0 0 ${W} ${H.toFixed(0)}" class="chart" style="cursor:pointer" tabindex="0" role="img" aria-labelledby="mk-y-t mk-y-d"><title id="mk-y-t">The letters by the year they came out</title><desc id="mk-y-d">${esc(`${rows.length} letters from ${y0} to ${y1-1}, one mark each, filled when the AI reads the letter as cautious. Use the arrow keys to go through them and Enter to open one.`)}</desc>${marks}<circle class="ring" r="0" fill="none" stroke="var(--ink)" stroke-width="1.5"/>${graduated(timeUnits(a,z),X,T+ih+4,6)}</svg><div class="ctip" role="status" hidden></div>`;at=null;
  });
  const near=e=>{const b=host.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let k=-1,d=16*16;pos.forEach((p,i)=>{const s=state();if(s.by&&rows[i].d.source!==s.by)return;const q=(p.x-x)**2+(p.y-y)**2;if(q<d){d=q;k=i;}});return k;};
  let touch=false,was=null;
  host.addEventListener('pointermove',e=>{const i=near(e);if(i<0)show(null);else if(i!==at)show(i);});
  host.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')show(null);});
  host.addEventListener('pointerdown',e=>{touch=e.pointerType==='touch';was=at;});
  host.addEventListener('click',e=>{const i=near(e);if(i<0)return;if(touch&&was!==i){show(i);return;}choose(rows[i]);});
  host.addEventListener('focusin',e=>{if(at==null&&byKey(e)){const s=state(),k=rows.indexOf(s.now);show(k>=0?k:rows.length-1);}});
  host.addEventListener('focusout',()=>show(null));
  host.addEventListener('keydown',e=>{const s=state(),ok=rows.map((x,i)=>i).filter(i=>!s.by||rows[i].d.source===s.by);
    if(e.key==='Escape'){show(null);return;}if(e.key==='Enter'&&at!=null){choose(rows[at]);return;}
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const k=ok.indexOf(at);show(ok[k<0?ok.length-1:Math.max(0,Math.min(ok.length-1,k+(e.key==='ArrowRight'?1:-1)))]);});
}
function letterText(x,ro,back){
  if(!x)return'';const d=x.d,u=webLink(d.url),points=pointsOf(d),imp=records(d.implications).filter(i=>i.text);
  const kind=/memo/i.test(d.kind)?'Memo':/annual/i.test(d.kind)?'Annual letter':'Letter';
  return`<div class="mk-read"><p class="mk-back mk-np small"><a href="#market/${esc(back)}">All letters</a></p><h2>${esc(x.title)}</h2>
    <p class="mk-sub">${esc(`${kind} by ${x.by}, ${x.when}.`)}${x.stance?` The AI reads it as <span class="mk-st">${esc(x.stance.toLowerCase())}</span>.`:''} ${u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">Read the original at ${esc(hostOf(u))}</a>`:d.url?esc(d.url):''}</p>
    ${unread(d)?'<p class="mk-fix"><b>Hardly readable.</b> The file held almost no text, so this summary says little about the letter itself.</p>':''}
    <div class="cols"><div>${points.length?`<h3>Key points</h3><ul class="voice">${points.map(p=>`<li>${esc(minus(p))}</li>`).join('')}</ul>`:''}${d.summary?`<h3>In short</h3><p class="voice">${esc(minus(d.summary))}</p>`:''}</div>
    ${imp.length?`<div><h3>What it could mean for the fund</h3>${imp.map(k=>{const [role,desk,role2]=DESKS[k.desk]||['',k.desk?`the ${words(k.desk).toLowerCase()} desk`:'the desk'],p=[role,role2].map(x=>x?nameIn(ro,x):'').filter(Boolean);
      return`<div class="mk-desk"><span>${p.map(n=>face(n,32)).join('')}</span><div><b>${esc(p.length?`For ${list(p)}, ${desk}`:`For ${desk}`)}</b><p class="voice">${esc(minus(k.text))}</p></div></div>`;}).join('')}</div>`:''}</div></div>`;
}

/* ---------------------------------------------------------------- about */
async function aboutPage(el,live){
  const facts=(title,rows)=>sheet(title,`<dl class="mk-dl">${rows.map(([k,v,id])=>`<div><dt>${k}</dt><dd${id?` id="${id}"`:''}>${v}</dd></div>`).join('')}</dl>`);
  el.innerHTML=head('method','About this section','Where each part comes from, how often it is renewed and what to keep in mind.')+`<div id="mk-main"><div class="rgrid mk-even" style="margin-top:0">
    ${facts('Reports',[['Where it comes from','The fund’s official closing values, its record of trades and the closing prices of the markets. A program works out the returns and fills in the tables. The comment is written from the same figures, by a program or by an AI, and each report says which.'],
      ['How often','One for each week, from Saturday to Friday, and one for each calendar month. A report waits for the last closing values of its period, for up to three days. On the third day it is written with what there is. If that day passes too, the period gets no report.'],
      ['Keep in mind','The benchmarks count dividends. Interest on cash is counted before tax. A few weeks say little about how good a fund is.'],['On file','…','mk-f1']])}
    ${facts('What the great investors hold',[['Where it comes from','<span id="mk-src">The lists of US shares that large managers must file with the US regulator every quarter, on form 13F.</span>'],
      ['How often','Looked at every morning. The lists themselves change once a quarter, up to 45 days after it ends.'],
      ['Keep in mind','They show shares owned in US-listed companies and nothing else: no cash, no bets against a share, nothing that is listed only abroad. They show the last day of the quarter, not today.'],['On file','…','mk-f2']])}
    ${facts('Letters and memos',[['Where it comes from','Letters that the investors publish on their own websites. An AI sums each one up, lists its key points and notes what they could mean for the fund.'],
      ['How often','The websites are looked through every morning. At most three new letters from each of them are read in a day.'],
      ['Keep in mind','The summary and the mood are the AI’s reading and can be wrong, so the original counts. A very long letter is read only in part, and a file that holds no text cannot be read at all.'],['On file','…','mk-f3']])}</div>
    <div class="dgrid two" id="mk-more"></div></div>`;
  const shut=shutDays(),[mr,si,mm]=await Promise.all([feed('market_reports'),feed('superinvestors'),feed('superinvestor_memos')]);M.shut=await soon(shut);if(!live())return;
  const all=reportRows(mr),men=records(si&&si.managers),let_=letterRows(mm),put=(id,t)=>{const e=$(id);if(e)e.innerHTML=t||'Not available right now.';},fixed=all.filter(r=>isRecord(r.correction)).length;
  const newest=(x,t)=>x?tied(`${t} Last renewed on ${day(wibDay(x.generated_at))}.`):'';
  put('mk-f1',all.length?newest(mr,`${esc(plural(all.length,'report'))}, the newest for ${esc(monthly(all[0])?titleOf(all[0]):titleOf(all[0]).replace('Week','the week'))}.${fixed?` ${fixed===all.length?'All':fixed} of them ${fixed===1&&all.length>1?'was':'were'} corrected.`:''}`):'');
  put('mk-f2',men.length?newest(si,`${esc(plural(men.length,'manager'))}, ${esc(latestQuarter(men).words)}.`):'');
  put('mk-f3',let_.length?newest(mm,`${esc(plural(let_.length,'letter'))} shown here, the newest of ${esc(let_[0].when)}.`):'');
  const site=/^([\w-]+(?:\.[\w-]+)+)/.exec(String(si&&si.source||''));if(site)$('mk-src').textContent=`The lists of US shares that large managers must file with the US regulator every quarter, on form 13F. The fund reads them at ${site[1]}.`;
  const src=records(mm&&mm.sources),wait=records(mm&&mm.pending),f=all.length?figure(all[0],BOOKS.find(b=>realDay(figure(all[0],b).to))||BOOKS[0]):{},next=realDay(f.to)?shortDate(dayMs(f.to)+DAY):'';
  $('mk-more').innerHTML=`${src.length?sheet('Whose letters are read',`<table class="mk-tab"><thead><tr><th>Author</th><th class="num">Shown here</th><th class="num">Waiting</th><th class="hide-s">Came out</th><th><span class="sr-only">Website</span></th></tr></thead><tbody>${src.map(s=>{const mine=let_.filter(x=>x.d.source===s.key),ys=mine.map(x=>x.year).filter(Boolean),a=Math.min(...ys),z=Math.max(...ys),u=webLink(s.index);
      return`<tr><td>${esc(sourceName(s))}</td><td class="num">${mine.length||'none'}</td><td class="num">${wait.filter(p=>p.source===s.key||(!p.source&&p.author===s.author)).length||'none'}</td><td class="hide-s muted" style="white-space:nowrap">${ys.length?a===z?a:`${a} to ${z}`:''}</td><td>${u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">Website</a>`:''}</td></tr>`;}).join('')}</tbody></table>`):''}
    ${realDay(f.from)&&realDay(f.to)?sheet('How a period is measured',`<div class="pbody rbody mk-text"><p>Every return runs from the last close before the period to its last close. ${esc(monthly(all[0])?titleOf(all[0]):titleOf(all[0]).replace('Week','The week'))} runs from ${esc(tied(closeOf(f.from,day)))} to ${esc(tied(closeOf(f.to,day)))}.</p>
      <p>The fund writes down its official value in the morning, from Tuesday to Saturday, and that value holds the closes of the day before, or older ones when an exchange was shut that day. The value written on ${esc(tied(next))} therefore belongs to ${esc(tied(dayShort(f.to)))}.${fixed&&all.some(wrongDays)?' The first versions of the reports missed this and measured one day too early, which is why they were corrected.':''}</p>
      <p>A corrected report keeps its address. It opens with what the first version had said, and shows both sets of figures side by side.</p></div>`):''}`;
}

const HERE=/^#market(\/|\?|$)/,keep=()=>{if(M.key!=null&&HERE.test(location.hash||''))M.place.set(M.key,window.scrollY);};
document.addEventListener('click',e=>{                     // a plain click on a link opens the top of a page; a new tab or the open page itself changes nothing here
  const a=e.target&&e.target.closest?e.target.closest('a[href^="#"]'):null;if(!a)return;const h=a.getAttribute('href');keep();
  M.byLink=HERE.test(h)&&h!==location.hash&&!e.button&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey;},true);
if(typeof window.addEventListener==='function'){
  window.addEventListener('scroll',keep,{passive:true});
  window.addEventListener('hashchange',()=>{if(!HERE.test(location.hash||''))M.left=true;});
}
window.SixSouthMarket={render,refresh:()=>{M.feeds.clear();M.at=0;}};
})();
