/* Six South: site search.
   Opens with the Search button, Command-K, Control-K or "/". Finds pages, holdings, cases, every
   company on the Jakarta exchange, the sector desks, the agents and the market reports.
   Uses the shell's globals at call time (api, esc, records, asRecord, validNumber, money, pct, cls,
   nameOf, code, company, verdictWord, rateTag, words, bookKey, face, S, H, RI, CI, MR, RO). Every
   dynamic string is escaped. */
"use strict";
(function(){
const CSS=`
.in-btn kbd{font:500 12px/1 var(--font);color:var(--dim)}
.in-back{position:fixed;inset:0;z-index:100;display:flex;align-items:flex-start;justify-content:center;padding:9vh 16px 16px;background:rgba(3,14,19,.72)}
.in-box{width:min(680px,100%);max-height:82vh;display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--hair);border-radius:var(--r);overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.45)}
.in-top{display:flex;align-items:center;border-bottom:1px solid var(--hair)}
.in-top input{flex:1;min-width:0;background:transparent;border:0;color:var(--ink);font:400 17px/1.4 var(--font);padding:15px 4px 15px 18px;outline:none}
.in-top input::placeholder{color:var(--dim);opacity:1}.in-top input::-webkit-search-cancel-button{display:none}
.in-box:focus-within{border-color:var(--link)}
.in-close{background:transparent;border:0;color:var(--link);font:400 14px/1 var(--font);padding:14px 18px;min-height:44px;cursor:pointer}
.in-list{overflow-y:auto;overscroll-behavior:contain;padding:4px 0 10px;flex:1}
.in-group{font-size:13px;color:var(--muted);padding:12px 18px 4px}
.in-item{display:flex;gap:12px;align-items:center;padding:8px 18px;min-height:40px;color:var(--ink2);text-decoration:none}
.in-item .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
.in-item .t b{color:var(--ink);font-weight:600}.in-item .t .c{color:var(--muted);margin-left:7px;font-size:13.5px}
.in-item .m{flex:none;font-size:13.5px;color:var(--muted);text-align:right}
.in-item.on{background:var(--panel3)}.in-item.on .t b{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.in-none{padding:22px 18px;color:var(--ink2);font-size:15px}
.in-foot{border-top:1px solid var(--hair);padding:9px 18px;font-size:13px;color:var(--muted)}
@media (max-width:760px){.in-back{padding:0}.in-box{width:100%;max-height:100%;height:100%;border:0;border-radius:0}.in-foot,.in-btn kbd,.in-btn .l{display:none}
  .in-item{min-height:46px}.in-item .m{max-width:42%}}
`;
function inject(){if(document.getElementById('insight-style'))return;const st=document.createElement('style');st.id='insight-style';st.textContent=CSS;document.head.appendChild(st);}

const PAGES=[
  ['Overview','#overview','','home start performance'],
  ['South Book','#south','Indonesian shares, in rupiah','indo idr positions gunawan'],
  ['North Book','#north','Global shares, in dollars','global usd positions harrison'],
  ['IDX coverage','#coverage','Research on every listed company','south research'],
  ['Company screener','#coverage/screener','Filter by rating, desk and return','screen table filter'],
  ['Sector desks','#coverage/sectors','The eleven research desks','industries sectors'],
  ['Models and inputs','#coverage/drivers','Rates, currency and commodity assumptions','driver decks macro commodity'],
  ['How coverage works','#coverage/method','From source to published rating','method process'],
  ['Research','#research','What the desk is working on','library'],
  ['Cases','#research/theses','Every buy case and its ruling','theses thesis verdict judge rejected approved sent back'],
  ['Ideas','#research/ideas','What the analysts noted down','idea cards'],
  ['Macro view','#research/macro','Rates, currency and commodities','regime'],
  ['Reports and memos','#research/reports','Daily reports and committee memos','memo digest'],
  ['Market reports','#market','Weekly and monthly reports','weekly monthly'],
  ['What the great investors hold','#market/superinvestors','From quarterly US filings','13f superinvestors dataroma'],
  ['Letters and memos','#market/memos','Digests of what investors write','buffett marks memo'],
  ['Track record','#learning','How good the forecasts are','learning curve scorecard brier'],
  ['House view','#learning/house','What each position should return','expected value'],
  ['All forecasts','#learning/ledger','Every forecast and its outcome','ledger'],
  ['By agent and book','#learning/seats','Who has been right','seats analyst judge'],
  ['Lessons','#learning/lessons','What the record has taught the agents','knowledge notes'],
  ['The desk','#desk','The agents at work','office floor team roster'],
  ['How it decides','#desk/how','From idea to position to lesson','process rules limits schedule'],
  ['Journal','#desk/journal','Daily notes, decisions and trades','log orders decisions trades'],
  ['Reading guide','#desk/guide','What the terms mean','glossary help about terms stop target buy price benchmark lead odds kelly brier sharpe drawdown paper simulated real money']];
const GROUPS=[['held','Held now',6],['pg','Pages',6],['co','Companies in Jakarta',8],['th','Cases',6],['dk','Sector desks',4],['ag','Agents',4],['rp','Market reports',4]];
let index=null,built=null,failed=false,box=null,sel=0,hits=[],opener=null;

const low=s=>String(s==null?'':s).toLowerCase();
const has=(name)=>{try{switch(name){case 'CI':return CI;case 'RI':return RI;case 'MR':return MR;case 'RO':return RO;case 'H':return H;}}catch(_){}return null;};
async function feed(name,file){return has(name)||await api(file);}
async function build(){
  const [ci,ri,mr,ro]=await Promise.all([feed('CI','coverage_index'),feed('RI','research_index'),feed('MR','market_reports'),feed('RO','roster')]);
  if(index&&built&&built[0]===ci&&built[1]===ri&&built[2]===mr)return;
  const out=PAGES.map(([t,h,m,more])=>({k:'pg',t,h,m,s:low(`${t} ${m} ${more}`)})),held=asRecord(has('H')),theses=records(asRecord(ri).theses);
  for(const b of ['INDO','GLOBAL'])for(const x of records(held[b])){
    const t=theses.find(y=>y.id===x.thesis_id)||theses.find(y=>y.ticker===x.ticker&&y.status==='live')||{},n=nameOf({name:t.name||x.name,ticker:x.ticker});
    out.push({k:'held',t:n,c:code(x.ticker),h:t.id?`#research/thesis/${encodeURIComponent(t.id)}`:b==='INDO'?'#south':'#north',book:b,
      html:`<span class="${cls(x.pnl_pct)}">${esc(pct(x.pnl_pct))}</span>`,s:low(`${n} ${x.ticker} held position holding ${bookName(b)}`)});}
  for(const t of theses){const n=nameOf(t);
    out.push({k:'th',t:n,c:code(t.ticker),h:`#research/thesis/${encodeURIComponent(t.id)}`,m:`${verdictWord(t.verdict,t.size_multiplier)}, ${dayShort(t.judged||t.drafted)}`,s:low(`${n} ${t.ticker} ${t.id} case thesis ${words(t.sector)}`)});}
  for(const r of records(asRecord(ci).rows)){const n=company(r.name)||r.code,pub=r.published&&!r.suspended;
    out.push({k:'co',t:n,c:r.code,pub,h:pub?`#coverage/report/${encodeURIComponent(r.ticker)}`:`#coverage/desk/${encodeURIComponent(r.desk||'')}`,
      html:pub?`${rateTag(r.rating)}${validNumber(r.tp)?` <span class="hide-s">target ${esc(money(r.tp,'IDR'))}</span>`:''}`:'<span class="muted">No report yet</span>',
      s:low(`${n} ${r.code} ${r.ticker} ${words(r.desk)} ${words(r.industry)} ${pub?r.rating:''}`)});}
  for(const d of records(asRecord(ci).desks)){const n=d.name||words(d.desk);
    out.push({k:'dk',t:n,h:`#coverage/desk/${encodeURIComponent(d.desk)}`,m:d.lead||d.persona?`Led by ${d.lead||d.persona}`:'',s:low(`${n} ${d.desk} ${d.lead||d.persona||''} sector desk`)});}
  const seen=new Set();
  for(const r of records(asRecord(ro).roster)){const mem=records(r.members).length?records(r.members):[r];
    for(const p of mem){const n=p.persona;if(!/^[A-Z][a-z]+$/.test(String(n||''))||seen.has(n))continue;seen.add(n);
      const job=p.title||p.name||r.title||r.name||words(r.role);out.push({k:'ag',t:n,h:'#desk',m:job,s:low(`${n} ${job} agent`)});}}
  for(const r of [...records(asRecord(mr).weekly),...records(asRecord(mr).monthly)]){
    const t=r.kind==='monthly'?`Month to ${day(r.period_end)}`:`Week to ${day(r.period_end)}`;
    out.push({k:'rp',t,h:`#market/report/${encodeURIComponent(r.id)}`,m:r.kind==='monthly'?'Monthly report':'Weekly report',s:low(`${t} ${r.title} ${r.label} ${r.kind} market report`)});}
  index=out;built=[ci,ri,mr];failed=!ci&&!ri;
}
function score(it,q){
  if(!q)return it.k==='held'||it.k==='pg'?1:0;
  const parts=q.split(/\s+/).filter(Boolean);if(!parts.every(p=>it.s.includes(p)))return 0;
  const c=low(it.c),t=low(it.t);let v=1;
  if(c&&c===q)v+=60;else if(c&&c.startsWith(parts[0]))v+=24;
  if(t===q)v+=50;else if(t.startsWith(q))v+=30;else if(new RegExp('(^|\\s)'+parts[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(t))v+=14;
  if(it.pub)v+=4;return v;
}
function find(q){
  const by={};for(const it of index||[]){const v=score(it,q);if(v)(by[it.k]=by[it.k]||[]).push([v,it]);}
  const out=GROUPS.filter(g=>by[g[0]]).map(([k,label,n])=>{const a=by[k].sort((x,y)=>y[0]-x[0]);return{k,label,top:a[0][0],items:a.slice(0,q?n:k==='pg'?25:n).map(x=>x[1])};});
  return q?out.sort((a,b)=>b.top-a.top):out;
}
function draw(){
  if(!box)return;const inp=box.querySelector('input'),q=low(inp.value.trim()),el=box.querySelector('.in-list'),groups=find(q);
  hits=groups.flatMap(g=>g.items);if(sel>=hits.length)sel=Math.max(0,hits.length-1);
  if(!hits.length){el.innerHTML=`<div class="in-none">${!index?'Loading the list…':failed?'The company list could not be loaded. Close this box and try again.':`No match for “${esc(inp.value.trim())}”. Try a share code such as PTBA, a company name, a sector or an agent.`}</div>`;
    inp.removeAttribute('aria-activedescendant');return;}
  let i=-1;
  el.innerHTML=groups.map(g=>`<div role="group" aria-label="${esc(g.label)}"><div class="in-group" aria-hidden="true">${esc(g.label)}</div>${g.items.map(it=>{i++;
    return `<a class="in-item${i===sel?' on':''}" id="in-opt-${i}" role="option" aria-selected="${i===sel}" tabindex="-1" data-i="${i}" href="${esc(it.h)}">${it.book?bookKey(it.book):it.k==='ag'?face(it.t,26):''}<span class="t"><b>${esc(it.t)}</b>${it.c?`<span class="c">${esc(it.c)}</span>`:''}</span><span class="m">${it.html||esc(it.m||'')}</span></a>`;}).join('')}</div>`).join('');
  mark(false);
}
function mark(scroll){
  if(!box)return;const inp=box.querySelector('input');
  box.querySelectorAll('.in-item').forEach(a=>{const on=Number(a.dataset.i)===sel;a.classList.toggle('on',on);a.setAttribute('aria-selected',String(on));
    if(on){inp.setAttribute('aria-activedescendant',a.id);if(scroll)a.scrollIntoView({block:'nearest'});}});
}
function close(back){
  if(!box)return;box.remove();box=null;document.documentElement.style.overflow='';
  if(back!==false&&opener&&opener.focus)opener.focus();opener=null;
}
function go(it){close(false);if(location.hash===it.h)window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=it.h.slice(1);
  const main=document.querySelector('main');if(main){main.setAttribute('tabindex','-1');main.focus({preventScroll:true});}}
async function open(){
  if(box)return;inject();sel=0;opener=document.activeElement;
  box=document.createElement('div');box.className='in-back';
  box.innerHTML=`<div class="in-box" role="dialog" aria-modal="true" aria-label="Search Six South">
    <div class="in-top"><input type="search" role="combobox" aria-expanded="true" aria-controls="in-list" aria-autocomplete="list" aria-label="Search companies, cases, agents and pages" placeholder="Company, share code, agent or page" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button type="button" class="in-close">Close</button></div>
    <div class="in-list" id="in-list" role="listbox" aria-label="Results"></div>
    <div class="in-foot">Arrow keys to move, Enter to open, Escape to close</div></div>`;
  document.body.appendChild(box);document.documentElement.style.overflow='hidden';
  const inp=box.querySelector('input'),me=box;inp.focus();
  box.addEventListener('mousedown',e=>{if(e.target===box)close();});
  box.querySelector('.in-close').addEventListener('click',()=>close());
  box.addEventListener('click',e=>{const a=e.target.closest('.in-item');if(a&&!(e.metaKey||e.ctrlKey||e.shiftKey)){e.preventDefault();go(hits[Number(a.dataset.i)]);}});
  box.addEventListener('mousemove',e=>{const a=e.target.closest('.in-item');if(a&&Number(a.dataset.i)!==sel){sel=Number(a.dataset.i);mark(false);}});
  inp.addEventListener('input',()=>{sel=0;box.querySelector('.in-list').scrollTop=0;draw();});
  box.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
    else if(e.key==='Tab'){e.preventDefault();const b=box.querySelector('.in-close');(document.activeElement===inp?b:inp).focus();}
    else if(e.target!==inp)return;
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(hits.length){sel=(sel+(e.key==='ArrowDown'?1:hits.length-1))%hits.length;mark(true);}}
    else if(e.key==='Enter'&&hits[sel]){e.preventDefault();go(hits[sel]);}});
  draw();try{await build();}catch(_){failed=true;index=index||[];}if(box===me)draw();
}
document.addEventListener('keydown',e=>{
  const typing=e.target&&e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]');
  if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey)){e.preventDefault();box?close():open();}
  else if(e.key==='/'&&!typing&&!box&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();open();}
});
function mountButton(){
  const host=document.querySelector('.mast .badges');if(!host||document.getElementById('searchBtn'))return;inject();
  const mac=/Mac|iPhone|iPad/.test(navigator.platform||''),b=document.createElement('button');
  b.id='searchBtn';b.type='button';b.className='iconbtn in-btn';b.setAttribute('aria-label','Search companies, cases, agents and pages');b.setAttribute('aria-haspopup','dialog');
  b.innerHTML=`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="m10.6 10.6 3.4 3.4"/></svg><span class="l">Search</span><kbd>${mac?'⌘K':'Ctrl K'}</kbd>`;
  b.addEventListener('click',open);host.insertBefore(b,host.firstChild);
}
window.SixSouthInsight=Object.freeze({open,mountButton});
if(document.readyState!=='loading')mountButton();else document.addEventListener('DOMContentLoaded',mountButton);
})();
