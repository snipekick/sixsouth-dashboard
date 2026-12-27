/* Six South paper kit: A4 sheets for the fund's research (company reports and investment cases).
   A sheet is 210 x 297 mm: a head, a 40 mm margin column (section titles, figure captions, key data), a 132 mm text
   column that keeps lines near 78 characters, and a foot with the page number. `paginate` fills one sheet after the
   other. It moves what does not fit to the next sheet and never copies it, so no word is printed twice; only the head
   of a table and the caption of a figure are repeated, and those carry data-rep.
   Rules: dashboard/DESIGN.md. Paper is white in both themes, so the sheet carries the day colours itself.
   Depends on the shell helper `esc` at call time. No external fonts or scripts (strict content policy). */
"use strict";
(function(){
const CSS=`
.a4-doc{margin:0 0 24px}
.a4-toolbar{display:flex;gap:8px 10px;flex-wrap:wrap;align-items:center;max-width:210mm;margin:0 auto 14px;font-size:13px;color:var(--muted)}
.a4-toolbar .crumb{margin-right:auto}
.a4{color-scheme:light;--bg:#FFFFFF;--panel:#FFFFFF;--panel2:#F4F8F9;--panel3:#EEF4F6;--hair:#BFD0D8;--hair2:#DDE7EB;--ink:#08222D;--ink2:#24434F;--muted:#48636F;--dim:#566F7B;
  --north:#1565A8;--south:#8F5600;--agent:#A01F6B;--north-mark:#1565A8;--south-mark:#C27A0A;--agent-mark:#A01F6B;--up:#0A7345;--down:#B93224;--warn:#96480A;--link:#0F5C99;
  --mg:40mm;--gt:6mm;--out:calc(-1*(var(--mg) + var(--gt)));
  width:210mm;min-height:297mm;margin:0 auto 20px;position:relative;display:flex;flex-direction:column;overflow:hidden;background:var(--panel);color:var(--ink);
  border-radius:2px;box-shadow:0 0 0 1px var(--hair);font:9.4pt/1.5 var(--font)}
.a4.a4-fixed{height:297mm}
.a4 *{box-sizing:border-box}
.a4 a{color:var(--link)}
/* head and foot */
.a4-hd{display:flex;justify-content:space-between;align-items:flex-end;gap:8mm;margin:0 16mm;padding:9mm 0 2.8mm;border-bottom:.5mm solid var(--ink);font-size:8.8pt;line-height:1.42;color:var(--muted)}
.a4-hd b{color:var(--ink);font-weight:600}
.a4-brand{display:flex;align-items:center;gap:2.8mm}
.a4-brand b{display:block;font-size:10.8pt;line-height:1.25}
.a4-logo{flex:none;background:var(--brand);color:#fff;font:600 11pt/1 var(--font);padding:2.2mm 2.3mm;border-radius:.5mm}
.a4-hd-r{text-align:right}
.a4-hd.run{align-items:baseline;padding:7.5mm 0 1.8mm;border-bottom:.2mm solid var(--hair)}
.a4-ft{position:absolute;left:16mm;right:16mm;bottom:7mm;display:flex;justify-content:space-between;gap:8mm;font-size:8.6pt;line-height:1.35;color:var(--muted)}
.a4-ft .a4-pn{white-space:nowrap;flex:none}
/* body */
.a4-inner{padding:6mm 16mm 0;flex:1;min-width:0}
.a4-kicker{font-size:9.6pt;color:var(--muted)}
.a4-h1{font-size:23pt;line-height:1.14;letter-spacing:-.012em;font-weight:600;color:var(--ink);margin:.8mm 0 1.4mm;text-wrap:balance}
.a4-h1 span{font-weight:400;font-size:14pt;letter-spacing:0;color:var(--muted);margin-left:2.4mm}
.a4-headline{font-size:12.4pt;line-height:1.38;color:var(--ink2);margin:0 0 4.4mm;max-width:164mm}
.a4-grid{display:grid;grid-template-columns:var(--mg) minmax(0,1fr);gap:var(--gt);align-items:start;margin-top:5mm}
.a4-left{min-width:0;font-size:8.7pt;line-height:1.45;color:var(--ink2)}
.a4-right{min-width:0}
.a4-full{min-width:0;padding-left:calc(var(--mg) + var(--gt))}
.a4-full::after{content:"";display:block;clear:both}
.a4 :is(.a4-right,.a4-full) p{margin:0 0 2.5mm;max-width:none}
.a4 :is(.a4-right,.a4-full) :is(ul,ol){margin:0 0 2.6mm;padding-left:4.8mm;max-width:none}
.a4 :is(.a4-right,.a4-full) li{margin:0 0 1.4mm}
.a4 li.a4-cont{list-style:none}
.a4 :is(h3,.cv-h3){font-size:10.6pt;line-height:1.3;font-weight:600;color:var(--ink);margin:4.6mm 0 1.4mm}
.a4 :is(h4,h5,h6){font-size:9.4pt;line-height:1.35;font-weight:600;color:var(--ink);margin:3.4mm 0 1mm}
.a4 :is(.a4-right,.a4-full)>:first-child{margin-top:0}
.a4 blockquote{border-left:.5mm solid var(--hair);margin:0 0 2.6mm;padding:.4mm 0 .4mm 3.4mm;color:var(--ink2)}
.a4 pre{white-space:pre-wrap;overflow-wrap:anywhere;font:8.8pt/1.45 var(--cond);margin:0 0 2.6mm}
.a4 code{font-family:var(--cond);font-size:1em}
.a4 sup{line-height:0;font-size:.74em;vertical-align:.42em}
.a4 .rbody{max-width:none;color:inherit;line-height:inherit}
.a4 .voice{font-family:var(--voice);font-size:10pt;line-height:1.46}
/* a section title hangs in the margin, beside the first lines of its text */
.a4-h2{font-size:13pt;line-height:1.25;letter-spacing:-.006em;font-weight:600;color:var(--ink);border-top:.35mm solid var(--ink);margin:7mm 0 2.4mm var(--out);padding-top:2.4mm}
.a4-h2 small{display:block;font-size:8.7pt;font-weight:400;letter-spacing:0;color:var(--muted);margin-top:.8mm}
.a4-h2.hang{position:relative;height:0;padding-top:0;margin-bottom:2.9mm}
.a4-h2.hang>.a4-ht{position:absolute;left:0;top:2.3mm;width:var(--mg);font-size:12pt;line-height:1.26;text-wrap:balance}
/* figures: caption in the margin, body in the text column; .wide spans the sheet, two narrow ones share a row */
.a4-fig{display:grid;grid-template-columns:var(--mg) minmax(0,1fr);gap:0 var(--gt);align-items:start;margin:3.6mm 0 5mm var(--out)}
.a4-fig>figcaption{font-size:8.8pt;line-height:1.42;font-weight:600;color:var(--ink);border-top:.2mm solid var(--dim);padding-top:1.5mm}
.a4-fig>.a4-body{min-width:0;border-top:.2mm solid var(--dim);padding-top:1.5mm}
.a4-fn{display:block;font-weight:400;color:var(--muted)}
.a4-src{display:block;font-weight:400;color:var(--muted);margin-top:1mm}
.a4-fig.wide,.a4-right .a4-fig,.a4-figrow .a4-fig{display:block}
.a4-fig.wide>.a4-body,.a4-right .a4-fig>.a4-body,.a4-figrow .a4-fig>.a4-body{border-top:none}
.a4-right .a4-fig,.a4-figrow .a4-fig{margin-left:0}
.a4-figrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 7mm;align-items:start;margin:3.6mm 0 5mm var(--out)}
.a4-figrow .a4-fig{margin-top:0;margin-bottom:0}
.a4 :is(.a4-body,.cv-tbl,.a4-full,.a4-right) table{width:100%;border-collapse:collapse;font-size:8.8pt;line-height:1.36}
.a4 th{font-size:8.7pt;font-weight:400;color:var(--muted);padding:.5mm 1.3mm .9mm;border-bottom:.25mm solid var(--ink);vertical-align:bottom}
.a4 td{padding:.85mm 1.3mm;border-bottom:.15mm solid var(--hair2);vertical-align:top}
.a4 td.num{font-size:9pt}
.a4 :is(th,td):first-child{padding-left:0}.a4 :is(th,td):last-child{padding-right:0}
.a4 tbody tr:hover td{background:transparent}
.a4 .mdt td,.a4 .mdt th{border:none;border-bottom:.15mm solid var(--hair2)}
.a4 .scroll{overflow:visible}
.a4 .a4-tight.a4-tight :is(th,td,td.num){font-size:7.6pt;padding-left:0;padding-right:1.4mm}
.a4 .a4-break.a4-break :is(th,td,td.num){overflow-wrap:anywhere}
/* headline figures */
.a4-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(27mm,1fr));border-top:.2mm solid var(--dim);border-bottom:.2mm solid var(--dim);margin:0 0 4.5mm}
.a4-full>.a4-strip{margin-left:var(--out)}
.a4-strip>div{min-width:0;padding:1.8mm 3mm 2mm;border-left:.2mm solid var(--hair)}
.a4-strip>div:first-child{border-left:none;padding-left:0}
.a4-strip .k{font-size:8.7pt;line-height:1.35;color:var(--muted)}
.a4-strip .v{font:600 13pt/1.25 var(--cond);font-variant-numeric:tabular-nums;color:var(--ink);margin-top:.4mm}
.a4-strip .v.big{font-size:16pt;line-height:1.1}
.a4-strip .s{font:400 8.7pt/1.35 var(--font);color:var(--muted);margin-top:.4mm}
.a4-byline{font-size:8.8pt;color:var(--muted);margin:0 0 4mm}
.a4-full>.a4-byline{margin-left:var(--out)}
.a4-byline b{color:var(--ink);font-weight:600}
.a4 .a4-kv{font-size:8.8pt}
.a4 .a4-kv td{padding:.9mm 0;border-bottom:.15mm solid var(--hair2);color:var(--ink2)}
.a4 .a4-kv td:last-child{text-align:right;font-family:var(--cond);font-variant-numeric:tabular-nums;color:var(--ink);padding-left:2mm}
.a4-badge{font-weight:600;color:var(--ink)}
.a4-badge:is(.r-buy,.r-add){color:var(--up)}.a4-badge:is(.r-sell,.r-reduce){color:var(--down)}.a4-badge:is(.v-pass,.v-reduced,.v-revise){color:var(--agent)}
.a4 .a4-timeline{list-style:none;margin:0;padding:0;font-size:8.8pt}
.a4 .a4-timeline li{margin:0;padding:.7mm 0 .7mm 3mm;border-left:.5mm solid var(--hair)}
.a4-sect{font-weight:600;color:var(--ink);margin:0 0 1mm}
.a4-box{border-top:.2mm solid var(--dim);padding-top:1.6mm}
.a4-people div{margin-bottom:1.4mm}
.a4-disc{font-size:8.8pt;line-height:1.48;color:var(--ink2)}
.a4-cols2{column-count:2;column-gap:7mm}.a4-cols2 li{break-inside:avoid}
@media screen and (max-width:859px){
  .a4-doc:not(.a4-force) .a4{--mg:auto;--out:0px;width:auto;min-height:0;font-size:15px;line-height:1.55;overflow:visible;padding-bottom:18px}
  .a4-doc:not(.a4-force) .a4-hd{margin:0 16px;padding:16px 0 10px}
  .a4-doc:not(.a4-force) .a4-inner{padding:16px 16px 0}
  .a4-doc:not(.a4-force) .a4-grid{grid-template-columns:minmax(0,1fr);gap:20px}
  .a4-doc:not(.a4-force) .a4-full{padding-left:0}
  .a4-doc:not(.a4-force) .a4-left{font-size:14px}
  .a4-doc:not(.a4-force) :is(.a4-fig,.a4-figrow){display:block;margin-left:0}
  .a4-doc:not(.a4-force) .a4-figrow .a4-fig+.a4-fig{margin-top:20px}
  .a4-doc:not(.a4-force) .a4-fig>.a4-body{border-top:none}
  .a4-doc:not(.a4-force) :is(.a4-hd,.a4-ft,.a4-left,.a4-strip .k,.a4-strip .s,.a4-fig>figcaption,.a4-byline,.a4-disc,.a4-h2 small){font-size:13px}
  .a4-doc:not(.a4-force) .a4 :is(table,th,td,td.num,.a4-kv){font-size:13px}
  .a4-doc:not(.a4-force) .a4-ft{position:static;margin:20px 16px 0}
  .a4-doc:not(.a4-force) .a4-cols2{column-count:1}
  .a4-doc:not(.a4-force) .a4 :is(.a4-body,.scroll){overflow-x:auto}
}
@media screen and (min-width:641px) and (max-width:859px){
  .a4-doc:not(.a4-force) .a4-strip>div{padding-left:9px;padding-right:6px}
  .a4-doc:not(.a4-force) .a4-strip>div:first-child{padding-left:0}
}
@media screen and (max-width:640px){
  .a4-doc:not(.a4-force) .a4-hd{flex-direction:column;align-items:flex-start;gap:8px}
  .a4-doc:not(.a4-force) .a4-hd-r{text-align:left}
  .a4-doc:not(.a4-force) .a4-strip{grid-template-columns:1fr 1fr}
  .a4-doc:not(.a4-force) .a4-strip>div:nth-child(odd){border-left:none;padding-left:0}
}
@media print{
  body.a4-print{background:#fff!important}
  body.a4-print>:not(main){display:none!important}
  body.a4-print main{max-width:none!important;padding:0!important;margin:0!important}
  body.a4-print main>*{display:none!important}
  body.a4-print main>.a4-print-target{display:block!important}
  body.a4-print .a4-print-target>*{display:none!important}
  body.a4-print .a4-print-target>.a4-print-target{display:block!important}
  body.a4-print .a4-print-target .a4-doc{display:block!important;margin:0!important}
  body.a4-print .a4-doc>:not(.a4){display:none!important}
  body.a4-print .a4{height:296.8mm;min-height:0;margin:0;border-radius:0;box-shadow:none;break-after:page;break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body.a4-print .a4:last-child{break-after:auto}
  body.a4-print .a4.a4-tall{height:auto;break-inside:auto}
}
`;
function inject(){
  if(typeof document==='undefined'||document.getElementById('a4-style'))return;
  const st=document.createElement('style');st.id='a4-style';st.textContent=CSS;document.head.appendChild(st);
}
const longDate=d=>{const t=Date.parse(String(d||'').slice(0,10)+'T00:00:00Z');if(!Number.isFinite(t))return String(d||'');
  return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});};
const plainCode=t=>String(t||'').replace(/\.JK$/,'');

/* ---- the parts of a sheet ---- */
// h: {division, kind, region, sector, ticker, name, date}. The first sheet carries the full head, the others a running one.
function header(h,run,now){
  if(run)return `<div class="a4-hd run"><span><b>Six South Capital</b>, ${esc(h.name||plainCode(h.ticker)||h.division||'Research')}</span><span class="a4-hd-r a4-now">${esc(now||'')}</span></div>`;
  const what=[h.kind||'Company research',h.region||'Indonesia'].filter(Boolean).join(', '),line2=[h.sector,plainCode(h.ticker)].filter(Boolean).join(', ');
  return `<div class="a4-hd"><div class="a4-brand"><span class="a4-logo" aria-hidden="true">6S</span><span><b>Six South Capital</b>${esc(h.division||'South Research')}</span></div>`+
    `<div class="a4-hd-r"><b>${esc(what)}</b><br>${esc(line2?line2+(h.date?', ':''):'')}${esc(h.date?longDate(h.date):'')}</div></div>`;
}
function footer(h,n,total){
  return `<div class="a4-ft"><span>${esc(h.division||'South Research')}${h.date?`, ${esc(longDate(h.date))}`:''}. A paper fund run by AI agents. Not investment advice.</span><span class="a4-pn">Page ${esc(n)} of ${esc(total)}</span></div>`;
}
/* o: {hdr, n, total, cover:{kicker,title,sub,headline}|null, lead, h2, h2note, left, right, full}. lead: html under the cover
   headline, across the sheet. left goes to the margin column, right beside it, full below both. */
function page(o){
  const c=o.cover,h=o.hdr||{},run=!c&&Number(o.n)>1;
  const ds=['division','kind','region','sector','ticker','name','date'].map(k=>h[k]?` data-${k}="${esc(h[k])}"`:'').join('');
  return `<section class="a4 a4-page"${ds}${o.title?` data-title="${esc(o.title)}"`:''} aria-label="Page ${esc(o.n)} of ${esc(o.total)}">${header(h,run,o.title||o.h2)}<div class="a4-inner">`+
    (c?`${c.kicker?`<div class="a4-kicker">${esc(c.kicker)}</div>`:''}<h1 class="a4-h1">${esc(c.title||'')}${c.sub?`<span>${esc(plainCode(c.sub))}</span>`:''}</h1>${c.headline?`<div class="a4-headline">${esc(c.headline)}</div>`:''}`:'')+
    (o.lead||'')+
    (o.left||o.right?`<div class="a4-grid"${o.left?'':' style="grid-template-columns:minmax(0,1fr)"'}>${o.left?`<div class="a4-left">${o.left}</div>`:''}<div class="a4-right">${o.right||''}</div></div>`:'')+
    `<div class="a4-full">${o.h2?`<h2 class="a4-h2">${esc(o.h2)}${o.h2note?`<small>${esc(o.h2note)}</small>`:''}</h2>`:''}${o.full||''}</div></div>${footer(h,o.n,o.total)}</section>`;
}
let figN=0;
function resetFigures(){figN=0;}
// opts: {wide:true} spans the sheet, {id} names the figure for links
function fig(title,body,source,opts){
  if(!body)return'';figN+=1;const o=opts||{};
  return `<figure class="a4-fig${o.wide?' wide':''}"${o.id?` id="${esc(o.id)}"`:''}><figcaption><span class="a4-fn">Figure ${figN}</span>${esc(title)}${source===''?'':`<span class="a4-src">Source: ${esc(source||'Six South estimates')}</span>`}</figcaption><div class="a4-body">${body}</div></figure>`;
}
// cells: [label, html value, class, small line]
function strip(cells){return `<div class="a4-strip">${cells.filter(Boolean).map(([k,v,c,s])=>`<div><div class="k">${esc(k)}</div><div class="v ${esc(c||'')}">${v}</div>${s?`<div class="s">${esc(s)}</div>`:''}</div>`).join('')}</div>`;}
/* items: [{html, narrow, text}] in reading order. Two narrow figures in a row share a line, a single one takes the text column. */
function flow(items){
  let out='',buf=[];
  const flush=()=>{for(let i=0;i<buf.length;i+=2)out+=buf[i+1]?`<div class="a4-figrow">${buf[i]}${buf[i+1]}</div>`:buf[i];buf=[];};
  for(const it of items){if(!it||!it.html)continue;if(it.narrow)buf.push(it.html);else{flush();out+=it.html;}}
  flush();return out;
}
function kv(rows){return `<table class="a4-kv"><tbody>${rows.filter(Boolean).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</tbody></table>`;}
function doc(pages,toolbar){
  inject();
  return `<div class="cv-paper a4-doc"><div class="a4-toolbar">${toolbar||''}</div>${pages.join('')}</div>`;
}
// the reader's choice of view; without one, paper on a wide screen and the reading view on a small one
function getView(key){
  let v=null;try{v=localStorage.getItem(key);}catch(_){}
  if(v==='web'||v==='a4')return v;
  return typeof window!=='undefined'&&window.innerWidth<900?'web':'a4';
}
function setView(key,v){try{localStorage.setItem(key,v==='web'?'web':'a4');}catch(_){}}

/* ---- printing: the sheets on screen are the sheets on paper ---- */
// A sheet between ordinary print margins is as narrow as a phone, so the phone rules of the pages rest while a paper prints.
let resting=[];
function rest(on){
  if(!on){resting.forEach(([rule,text])=>{rule.media.mediaText=text;});resting=[];return;}
  if(resting.length)return;
  for(const sheet of document.styleSheets){
    let rules;try{rules=sheet.cssRules;}catch(_e){continue;}
    for(const rule of rules||[]){const text=rule.media&&rule.cssRules?rule.media.mediaText:'';if(/max-width/.test(text)&&!/screen|print/.test(text)){resting.push([rule,text]);rule.media.mediaText='not all';}}
  }
}
function printOn(){
  const d=[...document.querySelectorAll('.a4-doc')].find(x=>x.offsetParent!==null&&x.querySelector('.a4-fixed'));if(!d)return false;
  let view=d;while(view.parentElement&&view.parentElement.id!=='main')view=view.parentElement;
  rest(true);view.classList.add('a4-print-target');document.body.classList.add('a4-print');
  for(let x=d.parentElement;x&&x!==view.parentElement;x=x.parentElement)x.classList.add('a4-print-target');
  if(!document.getElementById('a4-sheet-rule')){const st=document.createElement('style');st.id='a4-sheet-rule';st.textContent='@page{size:A4;margin:0}';document.head.appendChild(st);}
  return true;
}
function printOff(){
  rest(false);
  document.body.classList.remove('a4-print');document.querySelectorAll('.a4-print-target').forEach(x=>x.classList.remove('a4-print-target'));
  const st=document.getElementById('a4-sheet-rule');if(st)st.remove();
}
function print(){if(typeof document==='undefined')return;printOn();window.print();}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){window.addEventListener('beforeprint',printOn);window.addEventListener('afterprint',printOff);}

function chunk(items,size,cap){
  const out=[];let cur=[],len=0;
  for(const it of items){const l=size(it);if(cur.length&&len+l>cap){out.push(cur);cur=[];len=0;}cur.push(it);len+=l;}
  if(cur.length)out.push(cur);return out;
}

/* ---- the fine print; the rating bands come from the published limits ---- */
function disclosures(limits,kind){                 // kind 'case' for a paper of the fund itself, else a report of South Research
  let l=limits;
  if(!l){try{l=typeof L!=='undefined'?L:null;}catch(_){l=null;}}
  const r=l&&l.limits&&l.limits.coverage&&l.limits.coverage.ratings,ok=r&&['buy_min_pct','add_min_pct','reduce_max_pct','sell_max_pct'].every(k=>Number.isFinite(Number(r[k])));
  const p=v=>`${Number(v)<0?'\u2212':'+'}${Math.abs(Number(v))}%`;
  const bands=ok?`Ratings describe the return the desk expects over twelve months, dividends included. Buy: ${p(r.buy_min_pct)} or more. Add: ${p(r.add_min_pct)} to ${p(r.buy_min_pct)}. Hold: ${p(r.reduce_max_pct)} to ${p(r.add_min_pct)}. Reduce: ${p(r.sell_max_pct)} to ${p(r.reduce_max_pct)}. Sell: ${p(r.sell_max_pct)} or less.`
    :'Ratings describe the return the desk expects over twelve months, dividends included.';
  const own=kind==='case';
  return `<div class="a4-disc"><h3>How this work is made</h3><p>${own?'The analyst writes the case from the sources it names and says what is an assumption. A second agent attacks it, the Judge rules on it and a risk officer checks it against the fund’s limits.':'Every figure is computed by the fund’s engine from filings and data that are named in the source list. A second agent attacks each report and a third checks its numbers before it is published.'} All authors are AI agents and their names are fictional.</p>`+
    (own?`<h3>What the rulings mean</h3><p>A case is approved, approved at a reduced size, sent back to the analyst, or rejected. An approved share is bought only at the price the case names or a few percent above it.</p>`
      :`<h3>What the ratings mean</h3><p>${bands} Not rated: trading is suspended, the rating was withdrawn, or the data do not support one. A case of the fund itself is approved, approved at a reduced size, or rejected.</p>`)+
    `<h3>Important</h3><p>Six South Capital is a paper fund. Its positions are simulated, and nothing here is investment advice, an offer or a solicitation. The estimates are the fund’s own and are never taken from brokers or from consensus. Prices come from public feeds and can be late.</p></div>`;
}

/* ---- pagination ---- */
let UNIT=3.78;                                                            // pixels in a millimetre, measured before each layout
const FOOT=17,HEADS='h2,h3,h4,h5,h6,figcaption,.a4-keepnext';          // FOOT: mm kept free for the foot of a sheet
const mm=()=>{const p=document.createElement('div');p.style.cssText='position:absolute;visibility:hidden;height:100mm;width:1px;left:-9999px';
  document.body.appendChild(p);const h=p.getBoundingClientRect().height/100;p.remove();return h;};
const whole=el=>el.matches('.a4-figrow,.a4-keep,.a4-strip,svg,.cbox,tr')||(!!el.querySelector('svg,canvas,.cv-draw')&&!el.querySelector('table'));
const isText=el=>!el.querySelector('p,ul,ol,table,div,figure,section,h2,h3,h4,h5,h6,blockquote,pre,li,svg');
const lineH=el=>{const l=parseFloat(getComputedStyle(el).lineHeight);return l>0?l:16;};

// The last place in a text block where a line ends above `limit`, at a gap between two words.
function cutText(el,limit){
  const lh=lineH(el),box=el.getBoundingClientRect(),lines=Math.round(box.height/lh);if(lines<4)return null;
  const nodes=[];let total=0;const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while(tw.nextNode()){const n=tw.currentNode;if(n.data.length){nodes.push({n,at:total,sup:!!n.parentElement.closest('sup,.a4-nb')});total+=n.data.length;}}
  if(total<40)return null;
  const find=i=>{let lo=0,hi=nodes.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(nodes[m].at<=i)lo=m;else hi=m-1;}return nodes[lo];};
  const r=document.createRange();
  const edge=(i,side)=>{                                   // top or bottom of the line that holds character i
    for(let k=i;k>=0&&k>i-400;k--){const q=find(k);if(q.sup){k=q.at;continue;}const o=k-q.at;if(/\s/.test(q.n.data[o]))continue;
      r.setStart(q.n,o);r.setEnd(q.n,o+1);const c=r.getClientRects();if(c.length&&c[0].height)return c[0][side];}
    return side==='top'?box.top:box.top;};
  for(let lim=limit;lim>box.top+2*lh-1;lim-=lh){
    if(edge(total-1,'bottom')<=lim)return null;
    let lo=0,hi=total-1;while(lo<hi){const m=(lo+hi)>>1;if(edge(m,'bottom')>lim)hi=m;else lo=m+1;}
    let i=lo;                                              // first character of the first line that does not fit
    while(i>0){const q=find(i-1),o=i-1-q.at;if(!q.sup&&/\s/.test(q.n.data[o]))break;i--;}
    if(i<=0)return null;
    const kept=Math.round((edge(i-1,'bottom')-box.top)/lh),left=Math.round((edge(total-1,'bottom')-edge(Math.min(total-1,i),'bottom'))/lh)+1;
    if(kept<2)return null;
    if(left>=2){const q=find(i);return {node:q.n,offset:i-q.at};}
  }
  return null;
}
// does all of it stand above the limit? The padding of a box may run a little into the foot
function fits(el,limit){
  const b=el.getBoundingClientRect().bottom;if(b<=limit+.5)return true;
  return b<=limit+3*UNIT&&!whole(el)&&!isText(el)&&!el.matches('table,tbody,tr')&&el.children.length>0&&[...el.children].every(x=>fits(x,limit));
}
const indexOf=el=>Array.prototype.indexOf.call(el.parentNode.childNodes,el);
const before=el=>({node:el.parentNode,offset:indexOf(el)});
function cutRows(rows,limit,min){
  const i=rows.findIndex(x=>x.getBoundingClientRect().bottom>limit+.5);if(i<0)return null;
  let k=Math.min(i,rows.length-min);                       // leave at least `min` rows for the next sheet
  while(k>0&&rows[k-1].matches('.a4-keepnext'))k--;
  return k>=min?before(rows[k]):null;
}
/* The attack and its answer stand side by side in one row. When such a row is long, both columns go on in a row of
   their own on the next sheet; a short one moves there as a whole. */
function cutRow(tr,limit){
  const q=tr.getBoundingClientRect(),room=limit-q.top;if(room<25*UNIT||(q.height<110*UNIT&&room<60*UNIT))return null;
  const cut=[...tr.cells].map(td=>[td,cutChildren(td,limit),[...td.children].every(x=>x.getBoundingClientRect().bottom<=limit+.5)]);
  if(cut.some(([,pos,all])=>!all&&!pos))return null;
  const next=tr.cloneNode(false);
  cut.forEach(([td,pos,all])=>{const to=td.cloneNode(false);next.append(to);if(!all)moveRest(td,pos,to);});
  next.classList.add('a4-more');tr.classList.add('a4-on');tr.after(next);return before(next);
}
function cutInside(el,limit){
  if(whole(el))return null;
  if(el.matches('table')||(el.matches('.a4-fig,.a4-body,.cv-tbl,.scroll')&&el.querySelectorAll('table').length===1&&!el.querySelector('svg'))){
    const t=el.matches('table')?el:el.querySelector('table'),rows=[...t.querySelectorAll('tbody>tr')];
    const last=rows[rows.length-1];if(last&&last.getBoundingClientRect().bottom<=limit+.5){const c=cutChildren(el.matches('table')?el:t.parentNode,limit);return c;}
    const over=t.matches('.rd-duel')&&rows.find(x=>x.getBoundingClientRect().bottom>limit+.5),part=over?cutRow(over,limit):null;if(part)return part;
    const h=t.getBoundingClientRect().height,tall=h/rows.length>14*UNIT;      // rows of text may stand alone, rows of figures go in pairs
    return rows.length<5&&h<60*UNIT?null:cutRows(rows,limit,tall||rows.length<5?1:2);
  }
  if(el.matches('ul,ol')){
    for(const li of el.children){const q=li.getBoundingClientRect();if(q.bottom<=limit+.5)continue;
      const c=q.top<limit&&isText(li)?cutText(li,limit):null;if(c)return c;return li.previousElementSibling?before(li):null;}
    return null;
  }
  if(isText(el))return cutText(el,limit);
  return cutChildren(el,limit);
}
function cutChildren(box,limit){
  for(const el of box.children){
    const q=el.getBoundingClientRect();if(!q.height&&!q.width)continue;
    if(fits(el,limit))continue;
    const c=q.top<limit?cutInside(el,limit):null;if(c)return c;
    return el.previousElementSibling?before(el):null;
  }
  return null;
}
const introduces=el=>el.matches(HEADS)||(el.matches('p')&&el.textContent.length<160&&/:\s*$/.test(el.textContent));
// never leave a heading, or a line that announces what follows, alone at the foot of a sheet
function backOff(pos,area){
  for(let guard=0;guard<12;guard++){
    if(!pos||pos.node.nodeType===3)return pos;
    const kids=pos.node.childNodes;let k=pos.offset-1;while(k>=0&&(kids[k].nodeType!==1||!kids[k].getBoundingClientRect().width&&!kids[k].matches('.hang')))k--;
    if(k<0){if(pos.node===area)return null;pos=before(pos.node);continue;}
    if(!introduces(kids[k]))return pos;
    pos={node:pos.node,offset:k};
  }
  return pos;
}
/* The place where the sheet ends. When a figure that cannot be split does not fit, the text after it moves up to
   fill the sheet and the figure opens the next one, as in any printed report. */
function cutArea(area,limit,unit){
  for(const el of [...area.children]){
    if(el.parentNode!==area)continue;
    const q=el.getBoundingClientRect();if(!q.height&&!el.matches('.hang'))continue;
    if(el.matches('.hang')&&el.firstChild.getBoundingClientRect().bottom>limit+2*unit)return backOff(before(el),area);
    if(fits(el,limit))continue;
    const cap=el.matches('.a4-fig')?el.querySelector(':scope>figcaption'):null;       // the caption in the margin has to fit as well
    if(q.top<limit&&!(cap&&cap.getBoundingClientRect().bottom>limit+.5)){const c=backOff(cutInside(el,limit),area);if(c&&!(c.node===area&&c.offset<=indexOf(el)))return c;}
    if(el.matches('.a4-fig,.a4-figrow')){
      let room=limit-q.top,s=el.nextElementSibling,guard=0;
      while(s&&room>16*unit&&guard++<12&&s.matches('p,ul,ol,blockquote,.a4-text')){
        area.insertBefore(s,el);const b=s.getBoundingClientRect();
        if(b.bottom<=limit+.5){room=limit-b.bottom;s=el.nextElementSibling;continue;}
        const c=cutInside(s,limit);if(c)return c;
        el.after(s);break;
      }
    }
    return backOff(before(el),area);
  }
  return null;
}
// everything after `pos` goes to the next sheet; elements that were split keep their class and lose their id
function moveRest(area,pos,to){
  const inText=pos.node.nodeType===3;
  if(inText&&!pos.node.data.slice(0,pos.offset).trim()){                  // a break before the first word of a link leaves no empty link behind
    let x=pos.node;while(x.parentNode!==area&&!x.previousSibling&&/^(A|B|STRONG|EM|I|SPAN|SUP|CODE)$/.test(x.parentNode.tagName))x=x.parentNode;
    if(x!==pos.node){const p=x.previousSibling;if(p&&p.nodeType===3)p.data=p.data.replace(/\s+$/,'');pos=before(x);}
  }
  const r=document.createRange();r.setStart(pos.node,pos.offset);r.setEnd(area,area.childNodes.length);
  const depth=[];for(let x=pos.node;x!==area;x=x.parentNode)if(x.nodeType===1)depth.unshift(x);
  const frag=r.extractContents();let c=frag;
  depth.forEach(orig=>{
    c=[...c.childNodes].find(x=>x.nodeType===1&&!x.dataset.rep);if(!c)return;
    c.removeAttribute('id');c.classList.add('a4-cont');
    if(orig.matches('table')){const h=orig.querySelector(':scope>thead'),g=orig.querySelector(':scope>colgroup');
      [h,g].forEach(y=>{if(y){const x=y.cloneNode(true);x.dataset.rep='1';c.prepend(x);}});}
    if(orig.matches('figure')){const h=orig.querySelector(':scope>figcaption');
      if(h){const x=h.cloneNode(true);x.dataset.rep='1';x.querySelectorAll('[id]').forEach(y=>y.removeAttribute('id'));const s=x.querySelector('.a4-src');if(s)s.textContent='Continued';else x.append(' (continued)');c.prepend(x);}}
  });
  if(pos.node.nodeType===3){
    pos.node.data=pos.node.data.replace(/\s+$/,'');
    const tw=document.createTreeWalker(frag,NodeFilter.SHOW_TEXT);if(tw.nextNode())tw.currentNode.data=tw.currentNode.data.replace(/^\s+/,'');
  }
  to.prepend(frag);
}
function nextSheet(pg){
  const d=pg.dataset,h={division:d.division,kind:d.kind,region:d.region,sector:d.sector,ticker:d.ticker,name:d.name,date:d.date};
  const host=document.createElement('div');host.innerHTML=`<section class="a4 a4-page">${header(h,true,'')}<div class="a4-inner"><div class="a4-full"></div></div>${footer(h,0,0)}</section>`;
  const s=host.firstChild;Object.keys(d).forEach(k=>{if(k!=='page')s.dataset[k]=d[k];});return s;
}
function prep(root,narrow){
  if(!narrow)root.querySelectorAll('.a4 .scroll').forEach(s=>{        // paper has no sideways scroll: smaller type first, broken words last
    for(const c of ['a4-tight','a4-break'])if(s.scrollWidth>s.clientWidth+1)s.classList.add(c);
  });
  root.querySelectorAll('.a4-full>.a4-h2').forEach(h=>{
    if(!h.querySelector(':scope>.a4-ht')){const s=document.createElement('span');s.className='a4-ht';s.append(...h.childNodes);h.append(s);}
    h.classList.toggle('hang',!narrow);
    if(narrow)return;
    // a title of many lines must not run into a figure whose caption also stands in the margin
    const need=h.firstChild.getBoundingClientRect().bottom;
    for(let x=h.nextElementSibling;x;x=x.nextElementSibling){
      if(!x.matches('.a4-fig,.a4-figrow,.a4-strip,.a4-byline,.a4-h2'))continue;
      const gap=need+8-x.getBoundingClientRect().top;if(gap>0)x.style.marginTop=`${(parseFloat(getComputedStyle(x).marginTop)||0)+gap}px`;break;}
  });
}
function number(root){
  const all=[...root.querySelectorAll('section.a4')];let now='';let fn=0;
  all.forEach((p,i)=>{
    p.dataset.page=String(i+1);p.setAttribute('aria-label',`Page ${i+1} of ${all.length}`);
    const pn=p.querySelector('.a4-pn');if(pn)pn.textContent=`Page ${i+1} of ${all.length}`;
    const hs=[...p.querySelectorAll('.a4-h2')].map(h=>{const t=h.querySelector('.a4-ht')||h;return t.firstChild?String(t.firstChild.textContent||'').trim():'';}),full=p.querySelector('.a4-full');
    const opens=full&&[...full.children].find(x=>x.getBoundingClientRect().height||x.matches('.hang'));
    const title=opens&&opens.matches('.a4-h2')&&hs[0]?hs[0]:(now||hs[0]||'');
    const run=p.querySelector('.a4-now');if(run)run.textContent=title;
    if(hs.length)now=hs[hs.length-1];
    p.querySelectorAll('.a4-fig').forEach(f=>{if(!f.classList.contains('a4-cont'))fn++;const s=f.querySelector('.a4-fn');if(s)s.textContent=`Figure ${fn}`;});
  });
  const c=root.querySelector('.a4-pages-count');if(c)c.textContent=root.classList.contains('a4-force')||!matchMedia('(max-width:859px)').matches?`${all.length} A4 page${all.length===1?'':'s'}`:'';      // on a phone the paper is one long sheet
  return all.length;
}
function fill(root){
  const unit=mm(),PH=297*unit;if(!(PH>0))return 0;
  UNIT=unit;
  prep(root,false);
  let made=0;
  [...root.querySelectorAll('section.a4')].forEach(first=>{
    let pg=first;
    for(let guard=0;guard<150;guard++){
      const limit=pg.getBoundingClientRect().top+PH-FOOT*unit,right=pg.querySelector('.a4-right'),full=pg.querySelector('.a4-full');
      let area=right&&right.children.length?right:full,pos=area?cutArea(area,limit,unit):null,next=null;
      if(!pos&&area===right&&full&&full.children.length){area=full;pos=cutArea(full,limit,unit);
        if(!pos&&!fits(full,limit))pos={node:full,offset:0};}
      if(!pos){                                            // all fits, or one block is taller than a sheet
        const over=area&&[...area.children].some(x=>!fits(x,limit));
        if(!over){pg.classList.add('a4-fixed');break;}
        if(area.children.length<2){pg.classList.add('a4-tall');break;}
        const at=[...area.children].findIndex(x=>!fits(x,limit));
        pg.classList.add('a4-tall');pos={node:area,offset:indexOf(area.children[at])+1};
      }else pg.classList.add('a4-fixed');
      next=nextSheet(pg);const to=next.querySelector('.a4-full');
      if(area===right&&full&&full.children.length)to.append(...full.childNodes);
      moveRest(area,pos,to);pg.after(next);pg=next;made++;
    }
  });
  return made;
}
const FACES=['400 12px "Six South Sans"','600 12px "Six South Sans"','italic 400 12px "Six South Sans"','400 12px "Six South Condensed"','600 12px "Six South Condensed"'];
const fonts=()=>document.fonts&&document.fonts.load?Promise.all(FACES.map(x=>document.fonts.load(x).catch(()=>null))):Promise.resolve([]);
/* Lays the sheets out. On a small screen the sheets stay one flowing page unless o.force is set (printing).
   Returns a promise: the fund's fonts have to be there before lines can be counted. */
function paginate(root,o){
  if(!root||typeof window==='undefined')return Promise.resolve(0);
  const force=!!(o&&o.force);
  if(window.__a4NoPaginate)return Promise.resolve(0);
  if(window.innerWidth<860&&!force){prep(root,true);number(root);return Promise.resolve(0);}
  if(force)root.classList.add('a4-force');
  const run=()=>{if(!root.isConnected||!root.offsetParent)return 0;const t0=performance.now(),made=fill(root),n=number(root);root.dataset.paginate=`${n} pages, ${made} added, ${Math.round(performance.now()-t0)} ms`;return n;};
  const f=document.fonts,ready=!f||!f.check||FACES.every(x=>{try{return f.check(x);}catch(_){return true;}});
  if(ready||o&&o.now)return Promise.resolve(run());                             // o.now: the browser is about to print and does not wait
  return Promise.race([fonts(),new Promise(r=>setTimeout(r,2500))]).then(run);
}
window.SixSouthA4=Object.freeze({paginate,fonts,strip,flow,inject,page,fig,kv,doc,getView,setView,print,printOn,chunk,resetFigures,longDate,disclosures,get DISCLOSURES(){return disclosures();}});
})();
