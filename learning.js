/* Six South: track record.
   Six pages: the scorecard, the house view, every forecast, results by agent and book, lessons, and
   how the scoring works. Feeds: forecast_ledger, research_index (the Judge's rejections and the
   numbered lessons), knowledge_bus (notes between desks) and roster (who is who).
   Uses the shell's globals at call time. Every string from a feed is escaped before it reaches
   innerHTML. Own CSS prefix: lr-. Exports window.SixSouthLearning = {render, plain, refresh}. */
"use strict";
(function(){
const CSS=`
.lr-verdict{margin:4px 0 20px}.lr-verdict h2{font-size:24px;letter-spacing:-.01em}
.lr-verdict p{font-size:16px;color:var(--ink2);max-width:80ch;margin-top:6px}
.lr-asof{font-size:12.5px;color:var(--muted);margin-top:10px}
.lr-text{color:var(--ink2);max-width:74ch}.lr-text+.lr-text{margin-top:8px}
.lr-big{color:var(--ink2);font-size:15px}.lr-big b{white-space:nowrap;font:600 28px/1.15 var(--cond);color:var(--ink);margin-right:8px;font-variant-numeric:tabular-nums}
/* one mark for each forecast */
.lr-marks{display:flex;flex-wrap:wrap;gap:5px 4px;margin:14px 0 10px}
.lr-m{display:inline-block;width:11px;height:11px;border-radius:50%;flex:none}
.lr-m.open{background:var(--mk,var(--ink2))}
.lr-m.wait{border:1.5px solid var(--dim)}
.lr-m.hit{border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%);background:var(--mk,var(--up))}
.lr-m.stop{border-radius:0;clip-path:polygon(0 0,100% 0,50% 100%);background:var(--mk,var(--down))}
.lr-m.time{border-radius:1px;background:var(--mk,var(--ink2))}
.lr-m.never{border-radius:1px;border:1.5px solid var(--dim)}
.lr-key{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:3px 18px;font-size:13px;color:var(--ink2);margin:0 0 16px}
.lr-key li{display:flex;align-items:baseline}.lr-key .lr-m{margin-right:7px;transform:translateY(1px)}
/* share that reached the target on a 0 to 100% line: dot, likely range, tick for the odds stated */
.lr-rng{position:relative;display:block;height:14px;min-width:96px}
.lr-rng::before{content:"";position:absolute;left:0;right:0;top:6px;height:2px;background:var(--hair)}
.lr-rng .bd{position:absolute;top:3px;height:8px;background:color-mix(in srgb,var(--ink2) 30%,transparent);border-radius:1px}
.lr-rng .at{position:absolute;top:1px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--ink);box-shadow:0 0 0 2px var(--panel)}
.lr-rng .sd{position:absolute;top:-1px;width:2px;height:16px;margin-left:-1px;background:var(--agent-mark)}
.lr-rngb{position:relative;padding:24px 0 22px;margin:0 7px 12px;font:13px/1.3 var(--cond)}
.lr-rngb .l{position:absolute;white-space:nowrap}
.lr-rngb .top{top:0;color:var(--ink);font-weight:600}.lr-rngb .bot{bottom:0;color:var(--agent)}
.lr-rngb .e{position:absolute;bottom:0;color:var(--muted)}
/* bars from zero */
.lr-bars{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px 14px;align-items:center}
.lr-bars .bt{position:relative;height:16px;background:linear-gradient(var(--hair2),var(--hair2)) 0 50%/100% 1px no-repeat}
.lr-bars .bt i{position:absolute;top:0;bottom:0;left:0;background:var(--mk,var(--dim));border-radius:0 2px 2px 0;min-width:2px}
.lr-bars .bt i.neg{border-radius:2px 0 0 2px}
.lr-bars .bt u{position:absolute;top:-5px;bottom:-5px;width:1px;background:var(--dim)}
.lr-bars .num{font-weight:600;font-size:15px;text-align:right}
/* open forecasts between stop and target */
.lr-plot{position:relative}.lr-plot svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--cond)}
.lr-plot .axl{fill:var(--muted);font-size:12.5px}.lr-plot .lane{fill:var(--ink);font-size:13.5px;font-weight:600}
.lr-plot .nl{fill:var(--ink2);font-size:13px}.lr-plot .g{stroke:var(--hair2)}
.lr-plot .from{stroke:var(--dim);stroke-width:2}.lr-plot .way{stroke:var(--dim);stroke-width:1.2}
.lr-plot .d{stroke-width:2.2;stroke:var(--mk);fill:var(--mk)}.lr-plot .d.no{fill:var(--panel)}
.lr-plot a{cursor:pointer;outline:none}.lr-plot a:hover .d,.lr-plot a:focus-visible .d,.lr-plot a.at .d{stroke:var(--ink);stroke-width:3}
.lr-plot a:hover .nl,.lr-plot a:focus-visible .nl{fill:var(--ink);text-decoration:underline}
.lr-tip{white-space:normal;width:max-content;max-width:290px}
.lr-legend{display:flex;flex-wrap:wrap;gap:4px 20px;font-size:13px;color:var(--ink2);padding:0 0 10px}
.lr-legend svg{width:14px;height:14px;margin-right:6px;vertical-align:-2px;overflow:visible}
/* tables */
.lr-th{background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;cursor:pointer;text-align:inherit}
.lr-th:hover{color:var(--ink)}th[aria-sort] .lr-th{color:var(--ink)}
th[aria-sort="descending"] .lr-th::after{content:" \\25BC";font-size:.8em;margin-left:2px}th[aria-sort="ascending"] .lr-th::after{content:" \\25B2";font-size:.8em;margin-left:2px}
.lr-late{color:var(--warn)}.lr-nw,.lr-res{white-space:nowrap}.lr-il{display:none}
.lr-list td{vertical-align:top}.lr-list .track{min-width:120px}
.lr-more{padding:12px 16px;border-top:1px solid var(--hair2)}
.lr-ev{position:relative;display:block;height:12px;min-width:110px}
.lr-ev i{position:absolute;top:1px;height:10px;min-width:2px;background:var(--mk,var(--dim))}
.lr-ev u{position:absolute;top:-6px;bottom:-6px;width:0;border-left:1px dashed var(--ink2)}
.lr-ev b{position:absolute;top:-6px;bottom:-6px;width:1px;background:var(--dim)}
.lr-evc{display:grid;grid-template-columns:minmax(120px,1fr) 58px;gap:10px;align-items:center}
.lr-hold{grid-template-columns:auto minmax(0,1fr) auto auto;gap:9px 16px}.lr-hr{display:contents}
.lr-cash{position:absolute;bottom:0;white-space:nowrap;font:12.5px/1.2 var(--cond);color:var(--ink2);transform:translateX(-50%)}
.lr-who{display:flex;gap:12px;align-items:center}.lr-fs{display:flex;gap:4px;flex:none}
.lr-even{align-items:stretch}.lr-even>.col{align-content:stretch}#lr-f input,#lr-f select,#lr-f .rbtn{height:36px;margin:0}[hidden].rbtn{display:none}
.lr-duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 36px}
.lr-duo>div{padding:11px 0}.lr-duo dt{font-weight:600}.lr-duo dd{color:var(--ink2);margin-top:2px}
.lr-blend{display:flex;height:22px;gap:2px;margin:10px 0 6px}.lr-blend i{display:block}
.lr-lesson{display:grid;grid-template-columns:84px minmax(0,1fr) minmax(300px,440px);grid-template-rows:auto 1fr;gap:0 20px;padding:18px 16px;border-bottom:1px solid var(--hair2)}
.lr-lesson:last-child{border-bottom:none}.lr-lesson .fc{display:flex;gap:4px;align-items:flex-start;grid-row:1/3}.lr-lesson .tx{grid-column:2}.lr-lesson .voice{color:var(--agent);max-width:66ch;margin:8px 0 10px}
.lr-cases{padding-left:20px;border-left:1px solid var(--hair2);align-self:start;grid-column:3;grid-row:1/3}.lr-cases .hd{font-size:12.5px;color:var(--muted);margin-bottom:9px}
.lr-cases .lr-bars{grid-template-columns:minmax(0,max-content) minmax(70px,1fr) 50px;gap:6px 12px;font-size:13.5px}.lr-cases .lr-bars .num{font-size:13.5px}.lr-cases .lr-bars .bt{height:12px}
.lr-note{display:grid;grid-template-columns:62px minmax(0,1fr);gap:2px 14px;padding:13px 16px;border-bottom:1px solid var(--hair2)}
.lr-note:last-child{border-bottom:none}.lr-note .w{color:var(--muted);font-size:12.5px;padding-top:2px}
.lr-src{margin-left:6px;white-space:nowrap}.lr-note .m{font-size:12.5px;color:var(--muted);display:block;margin-top:4px}
.lr-note dl{display:grid;grid-template-columns:186px minmax(0,1fr);gap:6px 16px;margin-top:7px}.lr-note dt{color:var(--muted);font-size:13.5px;padding-top:1px}.lr-note dd{color:var(--ink2);max-width:86ch}
/* the worked example */
.lr-ex{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:0 36px;padding:6px 16px 18px}.lr-ex .lr-bars{margin:8px 0 18px}.lr-ex h3{font-size:14.5px;margin:0}
.lr-ex .rsteps li{max-width:70ch;color:var(--ink2);margin:10px 0}
.lr-wk{display:inline-flex;align-items:center;gap:3px;height:34px;vertical-align:middle}
.lr-wk i{display:block;width:9px;background:var(--mk,var(--dim))}
@media (max-width:1100px){.lr-hl{display:none!important}.lr-list .lr-endt{padding-right:16px}.lr-lesson{grid-template-columns:84px minmax(0,1fr) 330px}}
@media (max-width:920px){.lr-lesson{grid-template-columns:84px minmax(0,1fr);grid-template-rows:none}.lr-lesson .fc{grid-row:1/4}.lr-cases{grid-column:2;grid-row:auto;border-left:none;padding:0;margin-top:14px;width:100%;max-width:440px}}
@media (max-width:860px){th.lr-hw{white-space:normal;vertical-align:bottom}.lr-duo,.lr-ex{grid-template-columns:minmax(0,1fr)}.lr-hm{display:none!important}.lr-list th,.lr-list td{padding-left:8px;padding-right:8px}.lr-list th:first-child,.lr-list td:first-child{padding-left:16px}.lr-list th:last-child,.lr-list td:last-child{padding-right:16px}.lr-ex>div+div{margin-top:16px}.lr-evc{display:block}}
@media (max-width:760px){.lr-il{display:inline}.lr-res{white-space:normal}dl.lr-defs{grid-template-columns:minmax(0,1fr)}.lr-list .lr-endp{padding-right:14px!important}.lr-verdict h2{font-size:22px}.lr-verdict p{font-size:15.5px}
  .lr-list th,.lr-list td{padding-left:7px;padding-right:7px}.lr-list th:first-child,.lr-list td:first-child{padding-left:14px}.lr-list th:last-child,.lr-list td:last-child{padding-right:14px}.lr-list th{white-space:normal;vertical-align:bottom}
  .lr-hold{display:block}.lr-hr.lr-lab{display:none}.lr-hr{display:grid;grid-template-columns:minmax(0,1fr) auto 38px;gap:5px 12px;align-items:baseline;margin-bottom:13px}.lr-hr>.lr-ev,.lr-hr>.bt{grid-column:1/-1;order:9}
  .lr-lesson{grid-template-columns:auto minmax(0,1fr);gap:0 12px}.lr-lesson .fc{grid-row:auto}.lr-lesson .hd2{align-self:center}.lr-lesson .tx,.lr-cases{grid-column:1/-1}
  .lr-note dl{grid-template-columns:minmax(0,1fr);gap:1px}.lr-note dd{margin-bottom:7px}
  .lr-fs.two>*{width:38px!important;height:38px!important}.lr-th{min-height:28px}.lr-note{grid-template-columns:minmax(0,1fr)}.lr-src{display:block;margin:2px 0 0;width:max-content}:where(#view-learning) .rfilters label{flex:1 1 44%}:where(#view-learning) .rfilters label.grow{flex:1 1 100%}
  .lr-bars{gap:9px 10px}}
`;
const ENOUGH=20,FEW=5;                    // results needed before a share says something, and before a row is not marked
const $=id=>document.getElementById(id);
const num=x=>validNumber(x)?Number(x):null;
const n0=x=>num(x)||0;
const cap=s=>{const t=String(s||'');return t?t[0].toUpperCase()+t.slice(1):'';};
const odds=x=>num(x)==null?'—':`${fmt0(Number(x)*100)}%`;                 // 0.42 is printed as 42%
const pts=(x,d=1)=>num(x)==null?'—':signed(x,d,' pts');
const score=x=>fmt(x,3);
const has=(n,one,many)=>Number(n)===1?one:many;
const median=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y),m=s.length>>1;return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):null;};
const mean=a=>{const s=a.filter(x=>x!=null);return s.length?s.reduce((x,y)=>x+y,0)/s.length:null;};
const link=(h,t)=>`<a href="${esc(h)}">${esc(t)}</a>`;
const col=(k,v)=>`style="${k}:${v}"`;
const hue=b=>b==='GLOBAL'?'var(--north-mark)':'var(--south-mark)';

/* ---------- feeds: the shell's copy when it has one, else our own ---------- */
const FILE={fl:'forecast_ledger',ri:'research_index',kb:'knowledge_bus',ro:'roster',si:'superinvestors'};
const own={},stamp={},docs=new Map();
function shell(k){try{const v=k==='fl'?FL:k==='ri'?RI:k==='ro'?RO:k==='ci'?CI:null;return v&&(k!=='ro'||records(v.roster).length)?v:null;}catch(_){return null;}}
const D=k=>shell(k)||own[k]||null;
async function need(keys){
  await Promise.all(keys.map(async k=>{
    if(shell(k)||(own[k]&&Date.now()-stamp[k]<3e5))return;
    const v=await api(FILE[k]);if(isRecord(v)){own[k]=v;stamp[k]=Date.now();}
  }));
}
const forecasts=()=>records(asRecord(D('fl')).forecasts);

/* ---------- names and words ---------- */
const RAW=/^[A-Z0-9]{2,6}(\.[A-Z]{2})?$/;
function nm(x){                           // a few cases carry only a share code: ask the case index, then the company list
  const tidy=s=>company(s).replace(/^PT\.\s*/i,''),n=tidy(x&&x.name);if(n&&!RAW.test(n))return n;
  const t=records(asRecord(D('ri')).theses).find(y=>y.ticker===(x&&x.ticker)&&!RAW.test(company(y.name)));
  return tidy(nameOf({ticker:x&&x.ticker,name:t?t.name:''}));
}
const nameText=x=>{const n=nm(x);return `<span${RAW.test(n)?` data-tk="${esc(x.ticker)}"`:''}>${esc(n)}</span>`;};
const caseHref=id=>`#research/thesis/${encodeURIComponent(id||'')}`;
const caseLink=x=>x.thesis_id?`<a href="${esc(caseHref(x.thesis_id))}">${nameText(x)}</a>`:nameText(x);
function lateNames(){                     // the company list is the last feed to arrive
  const q='#view-learning [data-tk]';if(shell('ci')||!document.querySelector(q))return;
  let i=0;const t=setInterval(()=>{if(!shell('ci')&&++i<60)return;clearInterval(t);document.querySelectorAll(q).forEach(e=>{e.textContent=nm({ticker:e.dataset.tk});});},500);
}
const isNo=f=>f.verdict==='KILL',isYes=f=>/^PASS/.test(f.verdict||''),isBack=f=>f.verdict==='REVISE';
const ruling=f=>isYes(f)?'Approved':isNo(f)?'Rejected':isBack(f)?'Sent back':'Under review';
const rulingTag=f=>`<span class="verdict${isNo(f)?' reject':isYes(f)?'':' none'}">${esc(ruling(f))}</span>`;
const KIND={derated_compounder_rerating:'Good company at a marked-down price',commodity_capex_turnaround:'Commodity cycle about to turn',
  momentum_continuation:'Rising share that keeps rising',quality_bank_rerating:'Sound bank priced too low',neglected_midcap_discovery:'Mid-sized company others overlook',
  infra_tower_compounder:'Infrastructure with steady growth',holdco_discount_narrowing:'Holding company worth more in parts',dividend_income_anchor:'Held for its dividend',
  property_nav_discount_narrowing:'Property developer below its land value',washout_rebound:'Rebound after a sell-off',turnaround_restructuring:'Company being turned around',
  catalyst_event:'Dated event',digital_bank_path_to_profit:'Digital bank on the way to profit',fr_duration_carry:'Government bonds',fx_carry_regime:'Currency'};
const kind=k=>KIND[k]||words(k)||'Other';
const areaOf=s=>scopeWords(s).replace(/\bIndonesian rate-sensitive\b/i,'Indonesian shares that depend on interest rates').replace(/\bbanks NIM\b/i,'bank margins').replace(/\bconsumer discretionary\b/i,'consumer spending')
  .replace(/\bIndonesian supply-discipline names\b/i,'Indonesian companies that gain from limited supply').replace(/^Oil-import beneficiaries\b/i,'Shares that gain from cheaper oil');   // the same words as on Research's macro page
const areaIn=s=>{const a=areaOf(s);return /^(?:Indonesian\b|[A-Z]{2})/.test(a)?a:a.charAt(0).toLowerCase()+a.slice(1);};   // inside a sentence
const benchOf=b=>{try{return BENCH_WORDS[b]||'its benchmark';}catch(_){return'its benchmark';}};
const personOf=role=>{const e=records(asRecord(D('ro')).roster).find(x=>x.role===role);return e&&e.persona?String(e.persona):'';};
const roleOf=name=>{const e=records(asRecord(D('ro')).roster).find(x=>x.persona===name);return e?String(e.role):'';};
const jobOf=role=>{try{if(TITLE[role])return TITLE[role];}catch(_){}const e=records(asRecord(D('ro')).roster).find(x=>x.role===role);return e?String(e.title||''):'';};

/* ---------- counting ---------- */
function tally(rows){
  const c={n:rows.length,hit:0,stop:0,above:0,below:0,open:0,wait:0,never:0};
  rows.forEach(f=>{const s=f.status;if(s==='TARGET_HIT')c.hit++;else if(s==='KILL_HIT')c.stop++;else if(s==='EXPIRED')c[Number(f.outcome)===1?'above':'below']++;
    else if(s==='AWAITING_ENTRY')c.wait++;else if(s==='NOT_TRIGGERED')c.never++;else c.open++;});
  c.settled=c.hit+c.stop+c.above+c.below;return c;
}
const settledF=f=>['TARGET_HIT','KILL_HIT','EXPIRED'].includes(f.status);
// what became of a forecast, in words. A rejected idea that reached its target is a mistake, never a success.
function result(f){
  const no=isNo(f),good=no?'down':'up',bad=no?'up':'down',one=t=>String(t).replace(/ /g,'\u00A0'),wk=f.resolved_on?`week of ${one(dayShort(f.resolved_on))}`:'';
  switch(f.status){
    case'TARGET_HIT':return{t:'Reached the target',c:good,s:wk,o:1};
    case'KILL_HIT':return{t:'Fell to the stop',c:bad,s:wk,o:2};
    case'EXPIRED':return Number(f.outcome)===1?{t:'Time ran out above the starting price',c:good,s:day(f.resolved_on),o:3}:{t:'Time ran out below the starting price',c:bad,s:day(f.resolved_on),o:4};
    case'NOT_TRIGGERED':return{t:'Never started',c:'muted',s:'its price never came, not scored',o:7};
    case'AWAITING_ENTRY':return{t:'Not started',c:'muted',s:num(f.to_entry_pct)?`needs a ${f.to_entry_pct<0?'fall':'rise'} of ${fmt(Math.abs(f.to_entry_pct),1)}%`:'its price has not come',o:6};
    default:return{t:'Running',c:'',s:f.expires_on?`until ${one(day(f.expires_on))}`:'',o:5};
  }
}
const place=(f,v)=>{const lo=num(f.kill),hi=num(f.target),x=num(v);return lo==null||hi==null||x==null||!(hi>lo)?null:Math.max(0,Math.min(100,(x-lo)/(hi-lo)*100));};
const pxDate=F=>{const d=F.map(f=>f.px_date).filter(Boolean).sort();return d.length?d[d.length-1]:'';};

/* ---------- small drawings ---------- */
const mark=(k,no)=>{const c=k==='hit'?(no?'var(--down)':'var(--up)'):k==='stop'?(no?'var(--up)':'var(--down)'):'';return `<i class="lr-m ${k}"${c?` ${col('--mk',c)}`:''}></i>`;};
function range(g){
  const hit=num(g.hit_rate),r=asArray(g.hit_range_95),lo=num(r[0]),hi=num(r[1]),said=hit==null?num(g.mean_p_up):num(g.mean_p_up_resolved),x=v=>`${(Math.max(0,Math.min(1,v))*100).toFixed(1)}%`;
  if(hit==null&&said==null)return'';
  const label=`${hit==null?'no result yet':`${odds(hit)} reached the target`}${lo!=null&&hi!=null?`, likely range ${odds(lo)} to ${odds(hi)}`:''}${said!=null?`, stated odds ${odds(said)}`:''}`;
  return `<span class="lr-rng" role="img" aria-label="${esc(label)}">${lo!=null&&hi!=null?`<span class="bd" style="left:${x(lo)};width:${((hi-lo)*100).toFixed(1)}%"></span>`:''}${said!=null?`<span class="sd" style="left:${x(said)}"></span>`:''}${hit==null?'':`<span class="at" style="left:${x(hit)}"></span>`}</span>`;
}
function bigRange(g){                     // the same with its labels written out
  const hit=num(g.hit_rate),said=hit==null?num(g.mean_p_up):num(g.mean_p_up_resolved);if(hit==null&&said==null)return'';
  const at=v=>{const p=Math.max(0,Math.min(1,v))*100;return p>72?`right:${(100-p).toFixed(1)}%;margin-right:-6px`:p<28?`left:${p.toFixed(1)}%;margin-left:-6px`:`left:${p.toFixed(1)}%;transform:translateX(-50%)`;};
  return `<div class="lr-rngb">${hit==null?'<span class="l top" style="left:-7px;color:var(--muted);font-weight:400">No result yet</span>':`<span class="l top" style="${at(hit)}">${odds(hit)} reached the target</span>`}${range(g)}${said!=null?`<span class="l bot" style="${at(said)}">${odds(said)} stated</span>`:''}${said==null||said>.2?'<span class="e" style="left:-7px">0%</span>':''}${said==null||said<.8?'<span class="e" style="right:-7px">100%</span>':''}</div>`;
}

/* ================================================================ scorecard */
function verdictText(o,F){
  const a=asRecord(o.approved),k=asRecord(o.killed),A=n0(a.n),K=n0(k.n),nA=n0(a.n_resolved),nK=n0(k.n_resolved),cA=tally(F.filter(isYes)),cK=tally(F.filter(isNo));
  const r=asArray(a.hit_range_95),said=num(a.mean_p_up_resolved);
  const h=!nA?'Too early to say whether the agents are any good':nA<ENOUGH?(nA===1?'The first approved idea has settled, too little to judge the agents by':'The first approved ideas have settled, too few to judge the agents by')
    :said==null||num(r[0])==null?'What the settled forecasts say':said<r[0]?'So far the agents have been too cautious':said>r[1]?'So far the agents have been too confident':'So far the stated odds hold up';
  let p=!A?'No idea has been approved yet.':!nA?(A===1?'The one approved idea has not settled yet.':`None of the ${plural(A,'approved idea')} has settled yet.`)
    :nA===1?`One of the ${plural(A,'approved idea')} has settled, and it ${cA.hit?'reached':'did not reach'} the target.`:`Of the ${plural(A,'approved idea')} ${fmt0(nA)} have settled, and ${cA.hit===0?'none':fmt0(cA.hit)} of those reached the target.`;
  if(K)p+=!nK?(K===1?' The one rejected idea has not settled either.':` None of the ${plural(K,'rejected idea')} has settled${nA?'':' either'}.`):nK===1?` One of the ${plural(K,'rejected idea')} has settled${nA?' too':''}, and it ${cK.hit?'reached the analyst’s target: a winner the Judge turned down':'did not reach the analyst’s target'}.`
    :` Of the ${fmt0(K)} rejected ones ${fmt0(nK)} have, and ${cK.hit===0?'none reached the analyst’s target.':`${cK.hit===nK?'every one':fmt0(cK.hit)+' of those'} reached the analyst’s target: ${cK.hit===1?'a winner':'winners'} the Judge turned down.`}`;
  return{h,p};
}
function payoff(rows,said){               // odds below one half can still be a good bet: say so only while the levels bear it out
  const L=rows.map(f=>[num(f.target),num(f.kill),num(f.entry)]).filter(x=>x.every(v=>v>0)),up=median(L.map(x=>x[0]/x[2]-1)),dn=median(L.map(x=>1-x[1]/x[2]));
  return said==null||said>=.5||up==null||dn==null||up<=dn*1.2?'':`<p class="lr-text">${esc(`Less than an even chance can still be worth taking: ${L.length===1?'here':'in the middle case'} the target lies ${odds(up)} above the entry price and the stop ${odds(dn)} below it.`)}</p>`;
}
function groupPanel(no,g,rows){
  const c=tally(rows),n=n0(g.n)||c.n,s=c.settled,said=num(g.mean_p_up),run=rows.filter(f=>f.status==='OPEN'),end=run.map(f=>f.expires_on).filter(Boolean).sort()[0];
  const marks=[['hit',c.hit],['stop',c.stop],['time',c.above+c.below],['open',c.open],['wait',c.wait],['never',c.never]];
  const key=[['hit',c.hit,no?'reached the target, the Judge was wrong':'reached the target'],['stop',c.stop,no?'fell to the stop, the Judge was right':'fell to the stop'],['time',c.above+c.below,'ran out of time'],
    ['open',c.open,'running'],['wait',c.wait,'not started, the share has not come down to the price in the case'],['never',c.never,'never started']].filter(x=>x[1]);
  if(!n)return `<div class="panel"><div class="ptitle">${no?'Rejected ideas':'Approved ideas'}</div><div class="pbody"><p class="lr-text">${no?'No idea with a target and a stop has been rejected yet.':'No idea has been approved yet.'}</p></div></div>`;
  let t;
  if(!s)t=bigRange(g)+`<p class="lr-text">There is nothing to score yet.${said!=null?` The ${n===1?`analyst gave this idea a ${odds(said)} chance`:`analysts gave these ideas a ${odds(said)} chance on average`}.`:''} A forecast settles when a week closes at the target or at the stop, or when its time is up.${end?` Of the running ones the first runs out of time on ${esc(day(end))}.`:''}</p>${payoff(rows,said)}`;
  else{
    const r=asArray(g.hit_range_95),lo=num(r[0]),hi=num(r[1]),ms=num(g.mean_p_up_resolved);
    t=bigRange(g)+`<p class="lr-text">${c.hit===0?`None of the ${fmt0(s)} reached the target.`:`${c.hit===s&&s>1?`All ${fmt0(s)}`:s===1?'The only one':`${fmt0(c.hit)} of the ${fmt0(s)}`} reached the target${no?`: ${c.hit===1?'a winner':'winners'} the Judge turned down`:''}.`}${ms!=null?` The analysts had given ${s===1?'it':`these ${fmt0(s)}`} a ${odds(ms)} chance${s===1?'':' on average'}.`:''}</p>`+
      (lo!=null&&hi!=null?`<p class="lr-text">${s<ENOUGH?`With so few results the true share could be anywhere from ${odds(lo)} to ${odds(hi)}.`:`The true share is likely to lie between ${odds(lo)} and ${odds(hi)}.`}${s<n/2?' The fastest movers settle first, so this share is likely to change.':''}</p>`:'');
  }
  return `<div class="panel"><div class="ptitle">${no?'Rejected ideas':'Approved ideas'}<span class="aux">${esc(plural(n,'forecast'))}</span></div><div class="pbody">
    <p class="lr-big"><b>${esc(fmt0(s))} of ${esc(fmt0(n))}</b>settled so far</p>
    <div class="lr-marks" role="img" aria-label="${esc(key.map(k=>`${k[1]} ${k[2]}`).join(', '))}">${marks.map(([k,m])=>mark(k,no).repeat(Math.min(m,400))).join('')}</div>
    <ul class="lr-key" aria-hidden="true">${key.map(k=>`<li>${mark(k[0],no)}${esc(fmt0(k[1]))} ${esc(k[2])}</li>`).join('')}</ul>${t}</div></div>`;
}
function openText(run){
  const mY=median(run.filter(isYes).map(f=>num(f.path_pct))),mN=median(run.filter(isNo).map(f=>num(f.path_pct))),d=run.map(f=>num(f.drift)).filter(v=>v!=null),up=d.filter(v=>v>=.005).length,dn=d.filter(v=>v<=-.005).length,same=d.length-up-dn;
  let t=`Each dot is a running forecast, placed between its stop and its target at the latest price. `;
  if(mY!=null&&mN!=null)t+=`The middle approved idea stands ${fmt0(mY)}% of the way up, the middle rejected one ${fmt0(mN)}%. `;
  if(d.length)t+=`Since the start ${up?fmt0(up):'none'} of the ${fmt0(d.length)} ${has(up,'has','have')} moved towards the target and ${dn?fmt0(dn):'none'} towards the stop${same?`, while ${fmt0(same)} ${has(same,'stands about where it began','stand about where they began')}`:''}.`;
  return t;
}
function dotPlot(host,run){
  const by=(a,b)=>num(b.path_pct)-num(a.path_pct),yes=run.filter(isYes).sort(by),no=run.filter(f=>!isYes(f)).sort((a,b)=>-by(a,b)),order=yes.concat(no);let at=-1;
  fitted(host,W=>{
    const x0=13,x1=W-13,X=v=>x0+(x1-x0)*v/100,R=6.2,rowH=23,wide=s=>s.length*5.9;let y=16,s='';
    const dot=(f,cx,cy,extra)=>`<a href="${esc(caseHref(f.thesis_id))}" data-i="${order.indexOf(f)}" tabindex="${order[0]===f?0:-1}" aria-label="${esc(`${nm(f)}, ${ruling(f).toLowerCase()}, ${bookName(f.book)}: ${fmt0(f.path_pct)}% of the way from stop to target`)}" ${col('--mk',hue(f.book))}><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="13" fill="transparent"/>${extra||''}<circle class="d${isYes(f)?'':' no'}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${R}"/></a>`;
    if(yes.length){
      s+=`<text class="lane" x="${x0+10}" y="${y}">Approved, ${esc(fmt0(yes.length))} running</text>`;y+=22;
      yes.forEach(f=>{const p=X(num(f.path_pct)),st=place(f,f.trigger_px),q=st==null?p:X(st),r=Math.max(p,q),l=Math.min(p,q),fitR=t=>r+12+wide(t)<x1-6,fitL=t=>l-12-wide(t)>x0+4,w=nm(f).split(' ');
        while(w.length&&!fitR(w.join(' '))&&!fitL(w.join(' ')))w.pop();      // no room on a phone: "Medco Energi", at worst the code
        const n=w.length?w.join(' '):code(f.ticker),right=fitR(n)||!fitL(n);
        s+=dot(f,p,y,`${Math.abs(q-p)>R?`<line class="way" x1="${q.toFixed(1)}" x2="${(q>p?p+R:p-R).toFixed(1)}" y1="${y}" y2="${y}"/>`:''}${st==null?'':`<line class="from" x1="${q.toFixed(1)}" x2="${q.toFixed(1)}" y1="${y-5}" y2="${y+5}"/>`}<text class="nl" x="${(right?r+12:l-12).toFixed(1)}" y="${y+4.5}" text-anchor="${right?'start':'end'}">${esc(n)}</text>`);y+=rowH;});
      y+=14;
    }
    if(no.length){
      s+=`<text class="lane" x="${x0+10}" y="${y}">${run.some(isBack)?'Rejected or sent back':'Rejected'}, ${esc(fmt0(no.length))} running</text>`;
      const put=[],gap=2*R+2.6;no.forEach(f=>{const p=X(num(f.path_pct));let o=0;for(let k=0;k<400;k++){o=(k%2?1:-1)*Math.ceil(k/2)*1.5;if(put.every(z=>(z[0]-p)**2+(z[1]-o)**2>=gap*gap))break;}put.push([p,o,f]);});
      const hi=Math.max(...put.map(z=>Math.abs(z[1])));y+=14+hi+R;put.forEach(z=>{s+=dot(z[2],z[0],y+z[1]);});y+=hi+R+14;
    }
    const H=y+22,line=(v,c,w)=>`<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="2" y2="${y}" stroke="${c}" stroke-width="${w}"/>`;
    const ax=line(0,'var(--down)',2)+line(25,'var(--hair2)',1)+line(50,'var(--hair)',1)+line(75,'var(--hair2)',1)+line(100,'var(--up)',2)+
      `<text class="axl" x="${X(0)-1}" y="${y+17}">Stop</text><text class="axl" x="${X(50)}" y="${y+17}" text-anchor="middle">Halfway</text><text class="axl" x="${X(100)+1}" y="${y+17}" text-anchor="end">Target</text>`;
    host.innerHTML=`<svg viewBox="0 0 ${W} ${H.toFixed(0)}" role="group" aria-label="Running forecasts between stop and target. Arrow keys move from one to the next.">${ax}${s}</svg><div class="ctip lr-tip" hidden></div>`;at=-1;
  });
  const tip=()=>host.querySelector('.lr-tip');
  const show=i=>{
    const a=host.querySelector(`a[data-i="${i}"]`),t=tip(),f=order[i];host.querySelectorAll('a.at').forEach(x=>x.classList.remove('at'));at=a&&f?i:-1;
    if(!a||!f||!t){if(t)t.hidden=true;return;}
    a.classList.add('at');const ccy=bookCcy(f.book),st=place(f,f.trigger_px),row=(k,v)=>`<div class="r"><span>${esc(k)}</span><span>${esc(v)}</span></div>`;
    t.innerHTML=`<b>${esc(nm(f))}</b><div class="muted">${esc(ruling(f))}, ${esc(bookName(f.book))}</div>${row('On the way from stop to target',`${fmt0(f.path_pct)}%`)}${st==null?'':row('When it started',`${fmt0(st)}%`)}${row('Price',money(f.px,ccy))}${row('Stop and target',`${pxFmt(f.kill,ccy)} and ${pxFmt(f.target,ccy)}`)}${row('Odds the analyst stated',odds(f.p_up))}`;
    t.hidden=false;const c=a.querySelector('.d'),svg=host.querySelector('svg'),k=svg.clientWidth/(svg.viewBox.baseVal.width||1),cx=c.cx.baseVal.value*k,cy=c.cy.baseVal.value*k,w=t.offsetWidth,h=t.offsetHeight,W=host.clientWidth;
    t.style.left=`${Math.max(0,Math.min(W-w,cx+16+w>W?cx-16-w:cx+16))}px`;t.style.top=`${cy+14+h>host.clientHeight&&cy-14-h>-60?cy-14-h:cy+14}px`;
  };
  const near=e=>{const svg=host.querySelector('svg');if(!svg)return-1;let b=-1,bd=26*26;host.querySelectorAll('a[data-i] .d').forEach(c=>{const r=c.getBoundingClientRect(),d=(r.left+r.width/2-e.clientX)**2+(r.top+r.height/2-e.clientY)**2;if(d<bd){bd=d;b=Number(c.parentNode.dataset.i);}});return b;};
  let touch=null;
  host.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const i=near(e);if(i!==at)show(i);});
  host.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')show(-1);});
  host.addEventListener('pointerdown',e=>{touch=null;if(e.pointerType!=='touch')return;const i=near(e);touch=i>=0&&i===at?'again':'first';show(i);});
  host.addEventListener('click',e=>{if(touch==='first'){e.preventDefault();return;}if(touch==='again'&&at>=0&&!e.target.closest('a')){location.hash=caseHref(order[at].thesis_id);}});
  host.addEventListener('focusin',e=>{const a=e.target.closest('a[data-i]');if(a)show(Number(a.dataset.i));});
  host.addEventListener('focusout',e=>{if(!host.contains(e.relatedTarget))show(-1);});
  host.addEventListener('keydown',e=>{const a=e.target.closest&&e.target.closest('a[data-i]');if(!a)return;if(e.key==='Escape'){show(-1);return;}
    const i=Number(a.dataset.i),n={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:order.length-1}[e.key];if(n===undefined)return;e.preventDefault();
    const b=host.querySelector(`a[data-i="${Math.max(0,Math.min(order.length-1,n))}"]`);if(b){a.setAttribute('tabindex','-1');b.setAttribute('tabindex','0');b.focus();}});
}
function errorBars(b,base){
  const rows=[['The analysts’ odds',b,'var(--agent-mark)'],['Past averages',base,'var(--dim)'],['Always saying 50%',.25,'var(--dim)']].filter(r=>num(r[1])!=null),hi=Math.max(...rows.map(r=>r[1]))*1.04;
  return `<div class="lr-bars" role="img" aria-label="${esc('Error of the odds, lower is better: '+rows.map(r=>`${r[0]} ${score(r[1])}`).join(', '))}">${rows.map(r=>`<span>${esc(r[0])}</span><span class="bt"><i style="width:${(r[1]/hi*100).toFixed(1)}%;--mk:${r[2]}"></i></span><span class="num">${esc(score(r[1]))}</span>`).join('')}</div>`;
}
const binName=b=>{const m=/([\d.]+)\D+([\d.]+)/.exec(String(b.bin||''));return m?`${odds(m[1])} to ${odds(m[2])}`:'';};
function calibration(bins){               // a picture only when at least two ranges of odds hold enough results
  const full=bins.filter(b=>n0(b.n_resolved)>=FEW&&num(b.realized)!=null);
  if(full.length>=2)return{draw:full,text:`Each dot is a range of stated odds with at least ${FEW} results. On the line the odds were right, above it they were too low.`};
  const b=bins.filter(x=>n0(x.n_resolved)&&num(x.realized)!=null).sort((x,y)=>y.n_resolved-x.n_resolved)[0];if(!b||!binName(b))return{text:''};
  return{text:`Most results so far carry odds of ${binName(b)}: of ${has(b.n_resolved,'that one','those '+fmt0(b.n_resolved))}, ${fmt0(Math.round(b.realized*b.n_resolved))} reached the target. A chart of stated odds against results needs more of them.`};
}
function calibPlot(host,bins){
  fitted(host,W=>{const H=Math.min(280,W*.62),l=44,b=34,X=v=>l+(W-l-12)*v,Y=v=>8+(H-b-8)*(1-v),g=[0,.25,.5,.75,1];
    host.innerHTML=`<svg viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="${esc('Stated odds against results: '+bins.map(x=>`${binName(x)}, ${odds(x.realized)} reached the target`).join('; '))}">${g.map(v=>`<line class="g" x1="${l}" x2="${W-12}" y1="${Y(v)}" y2="${Y(v)}"/><text class="axl" x="${l-8}" y="${Y(v)+4}" text-anchor="end">${odds(v)}</text><text class="axl" x="${X(v)}" y="${H-b+18}" text-anchor="middle">${odds(v)}</text>`).join('')}<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--dim)" stroke-dasharray="5 4"/>
      ${bins.map(x=>`<circle cx="${X(x.mean_p_up)}" cy="${Y(x.realized)}" r="${Math.min(12,4+Math.sqrt(x.n_resolved)).toFixed(1)}" fill="var(--agent-mark)"/><text class="nl" x="${X(x.mean_p_up)+15}" y="${Y(x.realized)+4}">${esc(fmt0(x.n_resolved))}</text>`).join('')}<text class="axl" x="${W-12}" y="${H-2}" text-anchor="end">odds stated</text></svg>`;});
}
function settledTable(F,limit){
  const rows=F.filter(settledF).sort((a,b)=>String(b.resolved_on).localeCompare(String(a.resolved_on)));
  if(!rows.length)return empty('No forecast has settled yet.');
  return `<table class="lr-list"><thead><tr><th>Company</th><th class="num">Odds stated</th><th>Result</th></tr></thead><tbody>${rows.slice(0,limit).map(f=>{const r=result(f);
    return `<tr><td><span class="nm">${bookKey(f.book)}${caseLink(f)}</span><span class="sub1">${esc(ruling(f))}, <span style="white-space:nowrap">case of ${esc(dayShort(f.made_at))}</span></span></td><td class="num">${odds(f.p_up)}</td><td class="${r.o<3?'lr-nw':''}"><span class="${r.c}">${esc(r.t)}</span><span class="sub1">${esc(r.s)}</span>${f.known_when_recorded?'<span class="sub1 lr-late">known when entered</span>':''}</td></tr>`;}).join('')}</tbody></table>`;
}
function oddsFrom(F){                     // how often the analyst only repeated the past average
  const all=F.filter(f=>num(f.p_up)!=null&&num(f.base_rate)!=null),d=f=>Math.abs(f.p_up-f.base_rate)<.005?0:f.p_up-f.base_rate,lo=all.filter(f=>d(f)<0).length,hi=all.filter(f=>d(f)>0).length,eq=all.length-lo-hi,done=all.filter(settledF),own=done.filter(d).length,seen=new Map();
  if(all.length<2)return'';all.forEach(f=>{const k=f.archetype||'';(seen.get(k)||seen.set(k,new Set()).get(k)).add(Math.round(f.base_rate*1e3));});
  const mixed=[...seen.values()].filter(x=>x.size>1).length;                 // types of idea whose past average is not the same in every case
  const bits=[[lo,'below the past average','var(--agent-mark)'],[eq,lo?'equal to it':'equal to the past average','var(--dim)'],[hi,lo||eq?'above it':'above the past average','var(--agent-mark)']].filter(b=>b[0]);
  return `<div class="panel"><div class="ptitle">Where the stated odds come from<span class="aux">${esc(`all ${fmt0(all.length)} forecasts`)}</span></div><div class="pbody"><div class="lr-blend" style="margin-top:4px" role="img" aria-label="${esc(bits.map(b=>`${fmt0(b[0])} ${b[1]}`).join(', '))}">${bits.map(b=>`<i style="flex:${b[0]};background:${b[2]}"></i>`).join('')}</div>
    <div class="lr-legend" style="justify-content:space-between">${bits.map(b=>`<span><b>${esc(fmt0(b[0]))}</b> ${esc(b[1])}</span>`).join('')}</div>
    <p class="lr-text">${esc(eq>all.length/2?`Most of the time the analyst wrote down the past average for that type of idea.${lo&&!hi?' No forecast was more hopeful than that.':''} Only where the two differ can the score tell them apart${done.length?`: ${own?fmt0(own):'none'} of the ${plural(done.length,'settled forecast')}`:''}.`:'Most stated odds differ from the past average for that type of idea, so the score tests the judgment of the analysts.')}</p>${mixed?`<p class="lr-text">${esc(`The past average can be adjusted for a case too, with a written reason. In ${plural(mixed,'type')} of idea it is not the same in every case.`)}</p>`:''}</div></div>`;
}
// the Judge's two averages: rejected shares from the full list of rejections, as in the Research section
function judgeFacts(d){
  const j=asRecord(d.judge),k=asRecord(asRecord(D('ri')).kill_scorecard),full=num(k.avg_rel_pct)!=null&&n0(k.scored_rel)>0;
  return{yes:{n:n0(j.passes),rel:num(j.passes_avg_rel_since_pct),ret:num(j.passes_avg_ret_since_pct)},
    no:full?{n:n0(k.scored_rel),rel:num(k.avg_rel_pct),ret:num(k.avg_move_pct),bench:num(k.avg_bench_pct),right:num(k.avoided_rel),wrong:num(k.missed_rel),fell:num(k.avoided),rose:num(k.missed)}
      :{n:n0(j.kills),rel:num(j.kills_avg_rel_since_pct),ret:num(j.kills_avg_ret_since_pct)},full,scored:n0(j.kills),unscored:n0(j.kills_unscored)};
}
function judgeBars(x){
  const rows=[['Approved',x.yes,'var(--agent-mark)'],['Rejected',x.no,'var(--dim)']].filter(r=>r[1].n&&r[1].rel!=null);if(!rows.length)return'';
  const v=rows.map(r=>r[1].rel),lo=Math.min(0,...v)*1.02,hi=Math.max(0,...v)*1.02,span=(hi-lo)||1,z=-lo/span*100;
  return `<div class="lr-bars" role="img" aria-label="${esc('Average move against the benchmark: '+rows.map(r=>`${r[0].toLowerCase()} ${pts(r[1].rel)}`).join(', '))}">${rows.map(r=>{const w=Math.abs(r[1].rel)/span*100;
    return `<span>${esc(r[0])}<span class="sub1">${esc(plural(r[1].n,'case'))}</span></span><span class="bt"><i class="${r[1].rel<0?'neg':''}" style="left:${(r[1].rel<0?z-w:z).toFixed(1)}%;width:${w.toFixed(1)}%;--mk:${r[2]}"></i><u style="left:${z.toFixed(1)}%"></u></span><span class="num">${esc(pts(r[1].rel))}</span>`;}).join('')}</div>`;
}
function judgeText(x){
  const y=x.yes,n=x.no;if(y.rel==null||n.rel==null)return'The averages appear once both groups have a price history.';
  const gap=Math.abs(n.rel-y.rel);
  return gap<.5?'So far there is no difference between the shares the Judge approved and the ones the Judge turned down.'
    :n.rel>y.rel?'So far the rulings have not helped. Measured against their benchmark, the shares the Judge turned down have done better than the ones the Judge approved.'
    :'So far the rulings have helped. Measured against their benchmark, the approved shares have done better than the ones the Judge turned down.';
}
const moved=v=>num(v)==null?'':Math.abs(v)<.05?'have not moved':`have ${v>0?'gained':'lost'} ${fmt(Math.abs(v),1)}%`;
const groupMove=(n,word,v)=>n===1?`The share in the one ${word} case ${moved(v).replace(/^have/,'has')}`:`The shares in the ${fmt0(n)} ${word} cases ${moved(v)} on average`;   // cases, not shares: one share can have several
function judgeDetail(x,F){
  const y=x.yes,n=x.no,W=F.filter(f=>isYes(f)&&f.status==='AWAITING_ENTRY'&&f.thesis_status!=='withdrawn'),wait=W.length,out=[],B=asRecord(asRecord(asRecord(D('fl')).house_view).books),held=new Set(['INDO','GLOBAL'].flatMap(b=>records(asRecord(B[b]).lines).map(l=>l.thesis_id)));
  if(y.n&&y.ret!=null)out.push(`${groupMove(y.n,'approved',y.ret)} since the ${has(y.n,'case was','cases were')} written.${wait?` ${cap(fmt0(wait))} of the cases still ${has(wait,'waits','wait')} for a lower price${W.some(f=>held.has(f.thesis_id))?'':`, so nothing has been bought on ${has(wait,'it','them')}`}.`:''}`);
  if(n.n&&n.ret!=null)out.push(`${groupMove(n.n,'rejected',n.ret)} since the ruling${n.bench!=null?`, while their benchmark ${n.bench<0?'lost':'gained'} ${fmt(Math.abs(n.bench),1)}%`:''}.${n.right!=null?` Measured against the benchmark, saying no was right ${plural(n.right,'time')} and wrong ${plural(n.wrong,'time')}. Going by the price alone, ${fmt0(n.fell)} fell and ${fmt0(n.rose)} did not.`:''}`);
  return out.map(t=>`<p class="lr-text">${esc(t)}</p>`).join('');
}
function voidText(v){                     // "KILL_HIT was read from an unfinished week; the finished close of the week of … is … and did not reach the kill level …"
  const f=forecasts().find(x=>x.id===v.forecast_id||x.forecast_id===v.forecast_id),m=/^(TARGET_HIT|KILL_HIT).*?week of (\d{4}-\d\d-\d\d) is ([\d.]+).*?level ([\d.]+)/.exec(String(v.reason||''));
  const n=f?nm(f):'One forecast',ccy=f?bookCcy(f.book):'',lv=m&&(m[1]==='TARGET_HIT'?'target':'stop');
  if(!m)return `${n}: ${deskText(String(v.reason||'the first reading was wrong')).replace(/\bKILL_HIT\b/g,'a fall to the stop').replace(/\bTARGET_HIT\b/g,'a rise to the target').replace(/\bkill level\b/g,'stop')}.`;
  return `${n} was first entered as having reached its ${lv}. That was read before the week had ended. The week of ${dayShort(m[2])} closed at ${money(m[3],ccy)}, ${lv==='stop'?'above':'below'} the ${lv} of ${money(m[4],ccy)}.${f&&f.status==='OPEN'?' The forecast is running again.':''}`;
}
function weakPoints(d,F){
  const l=asRecord(d.ledger),n=F.length,late=n0(l.back_filled),known=n0(l.known_when_recorded),set=F.filter(settledF).length,v=records(l.voided),x=judgeFacts(d),out=[];
  const first=F.map(f=>f.recorded_at).filter(Boolean).sort()[0],yrs=Math.max(0,...F.map(f=>n0(f.horizon_years))),done=F.filter(settledF),
    twice=done.map(f=>done.filter(g=>g.ticker===f.ticker)).filter(g=>g.length>1).sort((a,b)=>b.length-a.length)[0];
  if(late)out.push([`${fmt0(late)} of the ${fmt0(n)} forecasts were entered late`,`The record was opened on ${day(first)}. Older forecasts were added from the written cases.${known?` For ${fmt0(known)} of the ${plural(set,'result')} the outcome was already known by then, which makes ${has(known,'it','them')} weaker evidence.`:''}`]);
  if(set&&set<n/2)out.push(['Only the fast movers have settled',`A forecast may run for up to ${fmt(yrs,yrs%1?1:0)} years. The first to settle are the shares that moved most, and they do not speak for the other ${fmt0(n-set)}.${twice?` Besides, ${fmt0(twice.length)} of the ${plural(set,'result')} are on the same share, ${nm(twice[0])}.`:''}`]);
  if(v.length)out.push([v.length===1?'One result was withdrawn':`${fmt0(v.length)} results were withdrawn`,v.slice(0,3).map(voidText).join(' ')]);
  if(x.unscored)out.push([`${fmt0(x.unscored)} rejected ${has(x.unscored,'idea has','ideas have')} no forecast`,`${has(x.unscored,'Its case','Their cases')} never got as far as a target and a stop, so there is nothing to score.${x.full?' They still count in the Judge’s average above.':''}`]);
  return out;
}
function scorecard(el){
  const d=asRecord(D('fl')),F=forecasts(),o=asRecord(d.overall),a=asRecord(o.approved),k=asRecord(o.killed),run=F.filter(f=>f.status==='OPEN'&&num(f.path_pct)!=null),v=verdictText(o,F);
  const nr=n0(o.n_resolved),b=num(o.brier),base=num(o.brier_base_rate),worse=b!=null&&base!=null&&b>base,cal=calibration(records(d.calibration)),x=judgeFacts(d),J=personOf('JUDGE');
  const weak=weakPoints(d,F),px=pxDate(F);
  el.innerHTML=`<div class="lr-verdict"><h2>${esc(v.h)}</h2><p>${esc(v.p)}</p><div class="lr-asof">These pages score forecasts. What the fund has earned is on the pages of the ${link('#south',bookName('INDO'))} and the ${link('#north',bookName('GLOBAL'))}.</div></div>
    <div class="dgrid two lr-even">${groupPanel(false,a,F.filter(isYes))}${groupPanel(true,k,F.filter(isNo))}</div>
    <section class="section"><div class="shead"><h2>Where the open forecasts stand</h2>${run.length?`<a class="more" href="#learning/ledger?result=running">See them in a list</a><p>${esc(openText(run))}</p>`:''}</div>
      ${run.length?`<div class="panel"><div class="pbody" style="padding-top:16px"><div class="lr-legend"><span>${bookKey('INDO')}${esc(bookName('INDO'))}</span><span>${bookKey('GLOBAL')}${esc(bookName('GLOBAL'))}</span><span><svg viewBox="0 0 14 14" aria-hidden="true"><line x1="7" x2="7" y1="2" y2="12" stroke="var(--dim)" stroke-width="2"/></svg>where it stood at the start</span></div><div class="lr-plot" id="lr-dots"></div></div>
      <p class="pnote">${px?`Prices are the latest closes in the week of ${esc(day(px))}. `:''}Point at a dot or tap it for its name and figures, then select it to read the case.</p></div>`:`<div class="panel">${empty('No forecast is running at the moment.')}</div>`}</section>
    <section class="section"><div class="shead"><h2>Do the stated odds hold up?</h2><a class="more" href="#learning/method">How it is scored</a><p>${nr&&b!=null?esc(`${base==null?'':worse?'Not so far. ':b<base?'So far, yes. ':''}The Brier score measures how far stated odds were from what happened: zero is perfect, and saying 50% every time scores 0.25. On the ${plural(nr,'forecast')} settled so far the analysts’ odds score ${score(b)}${base!=null?`, and the past averages used in the same cases would have scored ${score(base)}`:''}.${nr<ENOUGH?` That is too few to rank anyone.`:''}`):'Nothing has settled yet, so there is nothing to compare the odds with.'}</p></div>
      <div class="dgrid two lr-even"><div class="col"><div class="panel"><div class="ptitle">Error of the odds<span class="aux">lower is better</span></div><div class="pbody">${nr&&b!=null?errorBars(b,base):'<span class="muted">Appears with the first result.</span>'}${cal.draw?'<div class="lr-plot" id="lr-cal" style="margin-top:18px"></div>':''}</div>
          ${nr&&cal.text?`<p class="pnote">${esc(cal.text)}</p>`:''}</div>${oddsFrom(F)}</div>
        <div class="panel"><div class="ptitle">${esc(!nr?'Settled forecasts':nr===1?'The settled forecast':`The ${nr>8?'latest':fmt0(nr)} settled forecasts`)}${nr>8?'<span class="aux"><a href="#learning/ledger?result=settled">All of them</a></span>':''}</div><div class="scroll">${settledTable(F,8)}</div></div></div></section>
    <section class="section"><div class="shead"><h2>The Judge’s yes and no</h2><a class="more" href="#research/theses?ruling=KILL">All rejected cases</a><p>${esc(judgeText(x))}</p></div>
      <div class="dgrid two lr-even"><div class="panel"><div class="ptitle">Average move against the benchmark</div><div class="pbody">${judgeBars(x)||'<span class="muted">Not enough prices yet.</span>'}</div><p class="pnote">Percentage points. The upright line is the benchmark. For the ${esc(bookName('INDO'))} that is ${esc(benchOf('INDO'))}, for the ${esc(bookName('GLOBAL'))} it is ${esc(benchOf('GLOBAL'))}.</p></div>
        <div class="panel"><div class="pbody" style="padding-top:16px"><div class="lr-who" style="margin-bottom:12px">${J?`${face(J,40)}<span><b>${esc(J)}</b><span class="sub1">${esc(jobOf('JUDGE')||'The Judge')}</span></span>`:''}</div>${judgeDetail(x,F)}</div></div></div></section>
    ${weak.length?`<section class="section"><div class="shead"><h2>What weakens this record</h2></div><div class="panel"><div class="pbody"><dl class="lr-duo">${weak.map(w=>`<div><dt>${esc(w[0])}</dt><dd>${esc(w[1])}</dd></div>`).join('')}</dl></div></div></section>`:''}`;
  if(run.length)dotPlot($('lr-dots'),run);
  if(cal.draw)calibPlot($('lr-cal'),cal.draw);
}

/* ================================================================ sorting, shared by two tables */
// cols: [{k,l,v,d,num,c}] with v the value to sort by, d the direction a first click gives, c extra classes
const headRow=(cols,s)=>`<thead><tr>${cols.map(c=>`<th class="${[c.num?'num':'',c.c||''].join(' ').trim()}"${s.k===c.k?` aria-sort="${s.d>0?'ascending':'descending'}"`:''}><button type="button" class="lr-th" data-sort="${c.k}">${esc(c.l)}</button></th>`).join('')}</tr></thead>`;
function sorted(rows,cols,s){
  const c=cols.find(x=>x.k===s.k)||cols[0],blank=v=>v==null||v==='';
  return rows.map((r,i)=>[c.v(r),i,r]).sort((a,b)=>blank(a[0])||blank(b[0])?blank(a[0])-blank(b[0])||a[1]-b[1]:(a[0]<b[0]?-1:a[0]>b[0]?1:0)*s.d||a[1]-b[1]).map(x=>x[2]);
}
function onSort(host,cols,s,redraw){      // one listener on the host; focus stays on the header that was used
  host.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.lr-th');if(!b||!host.contains(b))return;const c=cols.find(x=>x.k===b.dataset.sort);if(!c)return;
    s.d=s.k===c.k?-s.d:c.d||1;s.k=c.k;redraw();const n=host.querySelector(`.lr-th[data-sort="${c.k}"]`);if(n)n.focus({preventScroll:true});});
}

/* ================================================================ house view */
const HS={k:'ev',d:-1};
function evBar(v,lo,hi,rf){
  const span=(hi-lo)||1,X=x=>((x-lo)/span*100).toFixed(1),w=Math.abs(v)/span*100;
  return `<span class="lr-ev" aria-hidden="true"><i style="left:${v<0?X(v):X(0)}%;width:${w.toFixed(1)}%;--mk:${v<0?'var(--down)':rf!=null&&v<rf?'var(--dim)':'var(--up)'}"></i><b style="left:${X(0)}%"></b>${rf!=null?`<u style="left:${X(rf)}%"></u>`:''}</span>`;
}
function stanceOf(x,held,rf){
  if(held)return{t:words(x.stance),c:`stance-${String(x.stance||'').replace(/[^A-Z]/g,'')}`};
  const v=num(x.ev_house_ann_pct);return v==null?{t:'—',c:''}:v<0?{t:'Expected loss',c:'down'}:rf!=null&&v<=rf?{t:'Below cash',c:'muted'}:{t:'Beats cash',c:''};
}
function bookPanel(b,bk,names){
  const rf=num(bk.rf_annual_pct),exp=num(bk.exp_12m_return_pct),cash=num(bk.cash_weight_pct),cov=num(bk.coverage_pct),lines=records(bk.lines).map(l=>({...(names.find(n=>n.thesis_id===l.thesis_id)||{ticker:l.ticker}),...l})).sort((x,y)=>(num(y.ev_house_ann_pct)??-1e9)-(num(x.ev_house_ann_pct)??-1e9));
  const head=`<div class="ptitle"><span>${bookKey(b)}${esc(bookName(b))}</span>${lines.length?`<span class="aux">expected return a year, in percent</span>`:''}</div>`;
  if(!lines.length)return `<div class="panel">${head}<div class="pbody"><p class="lr-big"><b>${esc(exp==null?'—':fmt(exp)+'%')}</b>expected over 12 months</p><p class="lr-text" style="margin-top:8px">${esc(cash!=null&&cash>=99.5?`The book is entirely in cash, so all it expects is the interest${rf!=null?` of ${fmt(rf)}% a year`:''}. A share has to promise clearly more than that to be worth buying.`:'No holding of this book has a house view yet.')}</p></div></div>`;
  const vals=lines.map(l=>num(l.ev_house_ann_pct)).filter(v=>v!=null),lo=Math.min(0,...vals),hi=Math.max(rf||0,...vals)*1.04,gap=exp!=null&&rf!=null?exp-rf:null;
  const by=k=>lines.filter(l=>l.stance===k).length,say=[['ADD','add to'],['HOLD','keep'],['TRIM','trim'],['EXIT','sell']].map(([k,w])=>by(k)?`${w} ${fmt0(by(k))}`:'').filter(Boolean);
  return `<div class="panel">${head}<div class="pbody"><p class="lr-big"><b>${esc(exp==null?'—':fmt(exp)+'%')}</b>expected over 12 months${gap==null?'':`, ${esc(Math.abs(gap)<.005?'the same as cash alone':`${fmt(Math.abs(gap))} points ${gap>0?'more':'less'} than cash alone`)}`}</p>
      <p class="lr-text" style="margin:8px 0 18px">${esc(`${say.length?`Of the ${plural(lines.length,'holding')} it would ${list(say)}. `:''}${cash!=null&&cash>1?`Cash makes up ${fmt0(cash)}% of the book${rf!=null?` and earns ${fmt(rf)}% a year`:''}${rf!=null&&exp!=null&&exp>rf?', which holds the total down':''}.`:''}${cov!=null&&cov<99.5?` An estimate exists for ${fmt0(cov)}% of the book, and the rest counts as zero.`:''}`)}</p>
      ${rf!=null?`<p class="lr-key show-s">The dashed line is the interest on cash, ${esc(fmt(rf,1))}%.</p>`:''}<div class="lr-bars lr-hold">${rf!=null?`<div class="lr-hr lr-lab"><span></span><span class="bt" style="background:none;height:18px"><span class="lr-cash" style="${rf/(hi-lo)>.7?`right:${(100-(rf-lo)/(hi-lo)*100).toFixed(1)}%`:`left:${((rf-lo)/(hi-lo)*100).toFixed(1)}%`}">cash ${esc(fmt(rf,1))}%</span></span><span></span><span></span></div>`:''}
      ${lines.map(l=>{const v=num(l.ev_house_ann_pct),st=stanceOf(l,true,rf);return `<div class="lr-hr"><span class="bl"><span class="nm">${caseLink(l)}</span><span class="sub1">${esc(fmt(l.weight_pct,1))}% of the book</span></span>${v==null?'<span class="muted">no estimate</span>':evBar(v,lo,hi,rf)}<span class="num">${v==null?'—':esc(fmt(v,1))}</span><span class="${st.c}">${esc(st.t)}</span></div>`;}).join('')}</div></div></div>`;
}
function houseTable(names,heldBy,books){
  const F=forecasts(),which=x=>{if(names.filter(y=>y.ticker===x.ticker).length<2)return'';const f=F.find(y=>y.thesis_id===x.thesis_id);return f&&f.made_at?`, case of ${dayShort(f.made_at)}`:'';};   // two cases on one share
  const rfOf=x=>num(asRecord(books[x.book]).rf_annual_pct),vals=names.map(x=>num(x.ev_house_ann_pct)).filter(v=>v!=null),lo=Math.min(0,...vals),hi=Math.max(0,...names.map(x=>rfOf(x)||0),...vals)*1.04;
  const cols=[{k:'name',l:'Company',v:x=>nm(x).toLowerCase(),d:1},{k:'held',l:'Held',num:1,v:x=>heldBy.get(x.thesis_id)??null,d:-1,c:'hide-s'},{k:'view',l:'View',v:x=>stanceOf(x,heldBy.has(x.thesis_id),rfOf(x)).t,d:1},
    {k:'ev',l:'Expected a year',num:1,v:x=>num(x.ev_house_ann_pct),d:-1,c:'lr-endp'},{k:'an',l:'Analyst’s odds',num:1,v:x=>num(x.p_analyst),d:-1,c:'hide-s lr-hw'},{k:'base',l:'Past average',num:1,v:x=>num(x.p_base),d:-1,c:'lr-hl'},{k:'mix',l:'Blend',num:1,v:x=>num(x.p_house),d:-1,c:'hide-s'},
    {k:'up',l:'Gain at target',num:1,v:x=>num(x.up_pct),d:-1,c:'hide-s lr-hw'},{k:'down',l:'Loss at stop',num:1,v:x=>num(x.down_pct),d:1,c:'hide-s lr-endt lr-hw'},{k:'yrs',l:'Years left',num:1,v:x=>num(x.years_left),d:-1,c:'lr-hl'}];
  return{cols,html:()=>`<table class="lr-list">${headRow(cols,HS)}<tbody>${sorted(names,cols,HS).map(x=>{const held=heldBy.has(x.thesis_id),rf=rfOf(x),st=stanceOf(x,held,rf),v=num(x.ev_house_ann_pct);
    return `<tr><td><span class="nm">${bookKey(x.book)}${caseLink(x)}</span><span class="sub1">${esc(code(x.ticker)+which(x))}<span class="lr-il">${held?esc(`, ${fmt(heldBy.get(x.thesis_id),1)}% held`):', not held'}</span></span></td><td class="num hide-s">${held?esc(fmt(heldBy.get(x.thesis_id),1))+'%':'<span class="muted">—</span>'}</td><td class="lr-nw ${st.c}">${esc(st.t)}</td>
      <td class="num lr-endp"><span class="lr-evc"><span class="lr-hm">${v==null?'':evBar(v,lo,hi,rf)}</span><span>${v==null?'—':esc(signed(v,1,'%'))}</span></span></td><td class="num hide-s">${odds(x.p_analyst)}</td><td class="num lr-hl">${odds(x.p_base)}</td><td class="num hide-s">${odds(x.p_house)}</td><td class="num hide-s">${esc(pct1(x.up_pct))}</td><td class="num hide-s lr-endt">${esc(pct1(x.down_pct))}</td><td class="num lr-hl">${esc(fmt(x.years_left,1))}</td></tr>`;}).join('')}</tbody></table>`};
}
const spentWords=r=>{const t=String(r||'');return /at or above the target/.test(t)?'The price has already passed the target, so the case no longer says what the share is worth.':/at or below the kill/.test(t)?'The price has fallen to the stop or below it.'
  :/horizon has ended/.test(t)?'The time the case allowed has run out.':/^reached target/.test(t)?'The share has reached the target of the case.':/^fell to kill/.test(t)?'The share has fallen to the stop of the case.':cap(deskText(t))+'.';};
function house(el){
  const h=asRecord(asRecord(D('fl')).house_view),names=records(h.names),spent=records(h.needs_reunderwriting),books=asRecord(h.books),lam=num(h.lambda_analyst),n=n0(h.n_resolved_basis);
  if(!names.length&&!Object.keys(books).length){el.innerHTML=empty('There is no house view yet. It appears once a case has been approved.');return;}
  const heldBy=new Map();['INDO','GLOBAL'].forEach(b=>records(asRecord(books[b]).lines).forEach(l=>{if(l.thesis_id)heldBy.set(l.thesis_id,num(l.weight_pct));}));
  const gone=forecasts().filter(f=>isYes(f)&&f.thesis_status==='withdrawn');
  const t=houseTable(names,heldBy,books),free=names.filter(x=>!heldBy.has(x.thesis_id)),beat=free.filter(x=>{const rf=num(asRecord(books[x.book]).rf_annual_pct);return num(x.ev_house_ann_pct)!=null&&rf!=null&&x.ev_house_ann_pct>rf;}).length;
  el.innerHTML=`<div class="dgrid wide-l lr-even">${bookPanel('INDO',asRecord(books.INDO),names)}<div class="col">${bookPanel('GLOBAL',asRecord(books.GLOBAL),names)}
      <div class="panel"><div class="ptitle">How the odds are blended</div><div class="pbody">${lam==null?'':`<div class="lr-blend" role="img" aria-label="${esc(`${odds(lam)} analysts, ${odds(1-lam)} past averages`)}"><i style="flex:${lam};background:var(--agent-mark)"></i><i style="flex:${1-lam};background:var(--dim)"></i></div><div class="lr-legend" style="justify-content:space-between"><span style="color:var(--agent)">${odds(lam)} the analyst</span><span>${odds(1-lam)} past averages</span></div>`}
        <p class="lr-text">${esc(`It began as an even split. The analysts gain weight when their settled forecasts beat past averages and lose it when they do not. ${n?`So far ${plural(n,'result')} ${has(n,'has','have')} moved it.`:'No result has moved it yet.'}`)}</p></div></div></div></div>
    <section class="section"><div class="shead"><h2>Every approved case, at today’s price</h2><p>${esc(`The expected return is the gain to the target, dividends included, set against the loss down to the stop at the blended odds, spread over the years the case has left.${free.length?` Nothing has been bought on ${free.length===names.length?'any':fmt0(free.length)} of these cases. ${free.length===1?`At today’s price it would ${beat?'beat cash':'return less than cash'}.`:`At today’s price ${beat===0?'none':beat===free.length?'all':fmt0(beat)} of them would beat cash.${beat&&beat<free.length?` The other${free.length-beat===1?' needs':'s need'} a lower price first.`:''}`}`:''}`)}</p></div>
      <div class="panel"><div class="scroll" id="lr-house">${names.length?t.html():empty('No approved case has a live estimate right now.')}</div><p class="pnote"><span class="lr-hm">The dashed line in each bar is the interest on cash. </span><span class="hide-s">Gain at target counts the price alone, the expected return counts dividends as well. </span>Holdings get a word on what to do. Cases nothing was bought on are only compared with cash. ${gone.length?esc(`${cap(fmt0(gone.length))} approved ${has(gone.length,'case was','cases were')} withdrawn before a purchase and ${has(gone.length,'is','are')} left out: ${list(gone.map(nm))}. `):''}${pxDate(forecasts())?`Prices are the latest closes in the week of ${esc(day(pxDate(forecasts())))}.`:''}</p></div></section>
    ${spent.length?`<section class="section"><div class="shead"><h2>${esc(has(spent.length,'One approved case is out of date',`${fmt0(spent.length)} approved cases are out of date`))}</h2><p>The house view leaves ${has(spent.length,'this share','these shares')} out until an analyst writes the case again.</p></div><div class="panel"><div class="scroll"><table class="lr-list"><thead><tr><th>Company</th><th class="num">Price</th><th class="num lr-endp">Target</th><th class="num hide-s">Stop</th><th class="hide-s">Why</th></tr></thead><tbody>${spent.map(x=>{const c=bookCcy(x.book);
      return `<tr><td><span class="nm">${bookKey(x.book)}${caseLink(x)}</span><span class="sub1">${esc(code(x.ticker))}<span class="show-s">${esc(spentWords(x.reason))}</span></span></td><td class="num">${esc(pxFmt(x.px,c))}</td><td class="num lr-endp">${esc(pxFmt(x.target,c))}</td><td class="num hide-s">${esc(pxFmt(x.kill,c))}</td><td class="hide-s">${esc(spentWords(x.reason))}</td></tr>`;}).join('')}</tbody></table></div></div></section>`:''}`;
  const hostT=$('lr-house');onSort(hostT,t.cols,HS,()=>{hostT.innerHTML=t.html();});
}

/* ================================================================ all forecasts */
const Q={};
const BOOKS={south:'INDO',north:'GLOBAL'},RULES={approved:isYes,rejected:isNo,'sent-back':isBack};
const RESULTS={running:['Running',f=>f.status==='OPEN'],waiting:['Not started',f=>f.status==='AWAITING_ENTRY'],settled:['Settled',settledF],target:['Reached the target',f=>f.status==='TARGET_HIT'],stop:['Fell to the stop',f=>f.status==='KILL_HIT'],time:['Ran out of time',f=>f.status==='EXPIRED'],never:['Never started',f=>f.status==='NOT_TRIGGERED']};
const COLS=[{k:'name',l:'Company',v:f=>nm(f).toLowerCase(),d:1},{k:'ruling',l:'Ruling',v:ruling,d:1,c:'hide-s'},{k:'date',l:'Written',v:f=>f.made_at,d:-1,c:'hide-s'},{k:'said',l:'Odds stated',num:1,v:f=>num(f.p_up),d:-1,c:'lr-hw'},
  {k:'now',l:'Odds now',num:1,v:f=>f.status==='OPEN'?num(f.p_now):null,d:-1,c:'lr-hw'},{k:'rel',l:'Against benchmark',num:1,v:f=>num(f.rel_since_pct),d:-1,c:'hide-s lr-hw'},{k:'result',l:'Result',v:f=>result(f).o+String(f.resolved_on||''),d:1,c:'lr-endt lr-endp'},
  {k:'place',l:'Stop to target',v:f=>settledF(f)?null:num(f.path_pct),d:-1,c:'lr-hl'}];
function readQuery(s){
  const p=new URLSearchParams(s||''),low=k=>String(p.get(k)||'').toLowerCase().trim(),old={indo:'south',global:'north',kill:'rejected',pass:'approved',pass_reduced:'approved',revise:'sent-back',open:'running',awaiting_entry:'waiting',target_hit:'target',kill_hit:'stop',expired:'time'};
  const pick=(k,set)=>{const v=low(k),w=set[v]?v:old[v];return w&&set[w]?w:'';},so=low('sort'),k=so.replace(/^-/,'');
  Q.q=String(p.get('q')||'').slice(0,60);Q.book=pick('book',BOOKS);Q.ruling=pick('ruling',RULES);Q.result=pick('result',RESULTS);
  const c=COLS.find(x=>x.k===k);Q.sort=c?{k,d:so[0]==='-'?-1:1}:{k:'date',d:-1};Q.all=false;
}
function writeQuery(){
  const p=new URLSearchParams();for(const k of ['q','book','ruling','result'])if(Q[k])p.set(k,Q[k]);
  if(!(Q.sort.k==='date'&&Q.sort.d<0))p.set('sort',(Q.sort.d<0?'-':'')+Q.sort.k);
  return p.toString();
}
const PAGE_ROWS=30;
function ledgerRows(){
  const q=Q.q.toLowerCase().split(/\s+/).filter(Boolean),F=forecasts().filter(f=>(!Q.book||f.book===BOOKS[Q.book])&&(!Q.ruling||RULES[Q.ruling](f))&&(!Q.result||RESULTS[Q.result][1](f))&&
    (!q.length||(s=>q.every(w=>s.includes(w)))(`${nm(f)} ${f.ticker} ${f.analyst} ${kind(f.archetype)} ${ruling(f)}`.toLowerCase())));
  return sorted(F,COLS,Q.sort);
}
function ledgerRow(f){
  const r=result(f),ccy=bookCcy(f.book),run=f.status==='OPEN',d=num(f.drift);
  return `<tr><td><span class="nm">${bookKey(f.book)}${caseLink(f)}</span><span class="sub1"><span class="hide-s">${esc(code(f.ticker))}<span class="lr-hm">${esc(`, ${kind(f.archetype).toLowerCase()}`)}</span></span><span class="show-s">${esc(`${ruling(f)}, ${dayShort(f.made_at)}`)}</span>${f.back_filled?`<span class="show-s lr-late">entered later${f.known_when_recorded?', result known':''}</span>`:''}</span></td>
    <td class="hide-s">${rulingTag(f)}</td><td class="hide-s" style="white-space:nowrap">${esc(day(f.made_at))}${f.back_filled?`<span class="sub1 lr-late">entered later${f.known_when_recorded?',<br>result known':''}</span>`:''}</td><td class="num">${odds(f.p_up)}</td>
    <td class="num">${run?`${odds(f.p_now)}${d==null||Math.abs(d)<.005?'':`<span class="sub1 hide-s">${esc(signed(d*100,0,' pts'))} since start</span>`}`:'<span class="muted">—</span>'}</td><td class="num hide-s">${esc(pts(f.rel_since_pct))}</td>
    <td class="lr-endt lr-endp${r.o<3?' lr-res':r.o===5||r.o===6?' lr-nw':''}"><span class="${r.c}">${esc(r.t)}</span><span class="sub1${settledF(f)?'':' hide-s'}">${esc(r.s)}</span></td><td class="lr-hl">${settledF(f)?'<span class="muted">Settled</span>':track(f.kill,f.px,f.target,f.trigger_px,ccy)}</td></tr>`;
}
function drawLedger(focusRow){
  const host=$('lr-rows');if(!host)return;const rows=ledgerRows(),all=forecasts().length,show=Q.all?rows:rows.slice(0,PAGE_ROWS),filtered=Q.q||Q.book||Q.ruling||Q.result;
  const c=$('lr-count');if(c)c.textContent=!rows.length?'No forecast matches.':filtered?`${fmt0(rows.length)} of ${plural(all,'forecast')} ${has(rows.length,'matches','match')}.`:`${plural(all,'forecast')} on ${plural(new Set(forecasts().map(f=>f.ticker)).size,'share')}.`;
  const cl=$('lr-clear');if(cl)cl.hidden=!filtered;
  host.innerHTML=rows.length?`<div class="scroll"><table class="lr-list">${headRow(COLS,Q.sort)}<tbody>${show.map(ledgerRow).join('')}</tbody></table></div>${rows.length>show.length?`<div class="lr-more"><button type="button" class="rbtn" id="lr-all">Show all ${esc(fmt0(rows.length))}</button></div>`:''}`
    :`<div class="empty">No forecast matches these filters. Try a company name, a share code such as ${esc(code((forecasts()[0]||{}).ticker||'PTBA'))}, or fewer filters.</div>`;
  if(focusRow!=null){const a=host.querySelectorAll('tbody tr')[focusRow];const l=a&&a.querySelector('a');if(l)l.focus({preventScroll:true});}
  lateNames();
}
function saveQuery(){const s=writeQuery(),h='#learning/ledger'+(s?'?'+s:'');if(location.hash!==h){try{history.replaceState(history.state,'',h);}catch(_){}}CUR.query=s;}
const option=(v,t,on)=>`<option value="${esc(v)}"${on?' selected':''}>${esc(t)}</option>`;
function macroCalls(){
  const all=records(asRecord(D('fl')).macro_calls);if(!all.length)return'';
  const by=new Map();all.forEach(m=>{const k=`${m.stance}|${m.scope}`;(by.get(k)||by.set(k,[]).get(k)).push(m);});
  const scored=all.filter(m=>num(m.outcome)!=null).length,next=all.filter(m=>m.status==='OPEN').map(m=>m.expires_on).filter(Boolean).sort()[0],weeks=(()=>{const m=all.find(x=>x.made_at&&x.expires_on);return m?Math.round((dayMs(m.expires_on)-dayMs(m.made_at))/6048e5):null;})();
  const hi=Math.max(.01,...all.map(m=>Math.abs(n0(m.rel_pct)))),verb={FAVOR:'Favour',AVOID:'Avoid'},right=m=>num(m.rel_pct)==null?null:m.stance==='FAVOR'?m.rel_pct>0:m.rel_pct<0;
  return `<section class="section"><div class="shead"><h2>Calls by the macro desk</h2><p>${esc(`Each weekend the macro desk says which areas to favour and which to avoid.${weeks?` A call stands for a basket of shares and is scored after ${fmt0(weeks)} weeks against ${benchOf(all[0].book||'INDO')}.`:''} ${scored?`${plural(scored,'call')} ${has(scored,'has','have')} been scored.`:`None has been scored yet${next?`, the first will be on ${day(next)}`:''}.`}`)}</p></div>
    <div class="panel"><div class="scroll"><table class="lr-list"><thead><tr><th>Call</th><th class="hide-s">Shares in the basket</th><th class="lr-hm">Each weekly call so far</th><th class="num lr-endp">Average so far</th><th class="hide-s">Next score</th></tr></thead><tbody>${[...by.values()].map(v=>{
      const rows=v.slice().sort((a,b)=>String(a.made_at).localeCompare(String(b.made_at))),z=rows[rows.length-1],av=mean(rows.map(m=>num(m.rel_pct))),good=rows.filter(m=>right(m)===true).length,known=rows.filter(m=>right(m)!=null).length,exp=rows.filter(m=>m.status==='OPEN').map(m=>m.expires_on).filter(Boolean).sort()[0],basket=asArray(z.basket).map(code);
      return `<tr><td><b>${esc(verb[z.stance]||words(z.stance))}</b><span class="sub1" style="white-space:normal">${esc(areaOf(z.scope))}</span></td><td class="hide-s" style="max-width:300px">${basket.length?esc(basket.join(', ')):'<span class="muted">No basket, so it is not scored</span>'}</td>
        <td class="lr-hm"><span class="lr-wk" role="img" aria-label="${esc(rows.map(m=>`${dayShort(m.made_at)} ${pts(m.rel_pct)}`).join(', '))}">${rows.map(m=>{const r=num(m.rel_pct),ht=r==null?0:Math.max(1,Math.abs(r)/hi*15);return `<span style="display:block;position:relative;width:10px;height:32px;background:linear-gradient(var(--dim),var(--dim)) 0 50%/100% 1px no-repeat" title="${esc(`${day(m.made_at)}: ${pts(r)}`)}"><i style="position:absolute;left:1px;width:8px;height:${ht.toFixed(1)}px;${r<0?'top:16px':`bottom:16px`};--mk:${right(m)?'var(--up)':'var(--down)'}"></i></span>`;}).join('')}</span></td>
        <td class="num lr-endp"><b>${esc(pts(av))}</b><span class="sub1">${known?`${esc(good===known?'going the desk’s way':good===0?'going against the desk':`${fmt0(good)} of ${fmt0(known)} going its way`)}`:''}</span></td><td class="hide-s" style="white-space:nowrap">${exp?esc(day(exp)):'—'}</td></tr>`;}).join('')}</tbody></table></div><p class="pnote">Points against the benchmark since each call. A call to avoid is right when its basket falls behind.${by.size<all.length?` The same ${by.size===1?'call was':`${esc(fmt0(by.size))} calls were`} made in several weeks, so the ${esc(fmt0(all.length))} entries are not independent of each other.`:''}</p></div></section>`;
}
function ledger(el){                     // the list follows every keystroke: a delayed answer would pull back a reader who has left
  if(!forecasts().length){el.innerHTML=empty('No forecast has been recorded yet.')+macroCalls();return;}
  const F=forecasts(),d=asRecord(D('fl')),t=tally(F),l=asRecord(d.ledger);
  const opts=Object.entries(RESULTS).filter(([k,v])=>F.some(v[1])||Q.result===k);
  el.innerHTML=`<form class="rfilters" id="lr-f" role="search" aria-label="Filter the forecasts">
      <label class="grow">Search<input type="search" name="q" value="${esc(Q.q)}" placeholder="Company, share code or analyst" autocomplete="off" spellcheck="false"></label>
      <label>Book<select name="book">${option('','Both books',!Q.book)}${option('south',bookName('INDO'),Q.book==='south')}${option('north',bookName('GLOBAL'),Q.book==='north')}</select></label>
      <label>Ruling<select name="ruling">${option('','All rulings',!Q.ruling)}${option('approved','Approved',Q.ruling==='approved')}${option('rejected','Rejected',Q.ruling==='rejected')}${F.some(isBack)?option('sent-back','Sent back',Q.ruling==='sent-back'):''}</select></label>
      <label>Result<select name="result">${option('','All results',!Q.result)}${opts.map(([k,v])=>option(k,v[0],Q.result===k)).join('')}</select></label>
      <button type="button" class="rbtn" id="lr-clear" hidden>Clear filters</button></form>
    <p class="lr-asof" style="margin:0 0 8px" id="lr-count" role="status" aria-live="polite"></p>
    <div class="panel" id="lr-rows"></div>
    <p class="lr-asof">A forecast starts once the share is at or below the price the case would pay. The ruling is the latest one. Odds now come from the price alone: how near the share is to its target rather than its stop.<span class="hide-s"> Return is measured against the book’s benchmark, for rejected ideas since the ruling, for the others since the case was written.</span><span class="lr-hl"> The levels are the ones written down on the first day, so a stop that was tightened later still shows its first value here.</span>${pxDate(F)?` Prices are the latest closes in the week of ${esc(day(pxDate(F)))}.`:''}</p>
    ${macroCalls()}`;
  drawLedger();
  const f=$('lr-f');f.addEventListener('submit',e=>e.preventDefault());
  const take=()=>{Q.q=f.elements.q.value.trim();Q.book=f.elements.book.value;Q.ruling=f.elements.ruling.value;Q.result=f.elements.result.value;Q.all=false;drawLedger();saveQuery();};
  f.addEventListener('input',e=>{if(e.target.name==='q')take();});f.addEventListener('change',e=>{if(e.target.name!=='q')take();});   // leaving the search box must not rebuild the list under a click
  $('lr-clear').addEventListener('click',()=>{f.elements.q.value='';['book','ruling','result'].forEach(k=>{f.elements[k].value='';});take();f.elements.q.focus();});
  const host=$('lr-rows');onSort(host,COLS,Q.sort,()=>{drawLedger();saveQuery();});
  host.addEventListener('click',e=>{if(e.target.id==='lr-all'){Q.all=true;drawLedger(PAGE_ROWS);}});
}

/* ================================================================ by agent and book */
const few=g=>n0(g.n_resolved)>0&&n0(g.n_resolved)<FEW;
function statTable(first,rows){            // rows: [{t: first cell as html, g: the feed's numbers, f: the forecasts behind them}]
  const enough=g=>n0(g.n_resolved)>=FEW,err=rows.some(r=>enough(r.g)&&num(r.g.brier)!=null);   // an error score from a handful of results is noise
  return `<table class="lr-list"><thead><tr><th>${esc(first)}</th><th class="num hide-s">Forecasts</th><th class="num hide-s">Settled</th><th>Reached the target</th><th class="num lr-hm">Odds stated</th><th class="num lr-hm">Past average</th>${err?'<th class="num hide-s">Error of the odds</th>':''}<th class="num">Against benchmark</th></tr></thead><tbody>${rows.map(({t,g,f,rel})=>{
    const s=n0(g.n_resolved),c=tally(f),r=asArray(g.hit_range_95),b=num(g.brier),q=num(g.brier_base_rate);
    return `<tr><td>${t}<span class="sub1 show-s" style="white-space:nowrap">${esc(plural(n0(g.n)||f.length,'forecast'))}</span></td><td class="num hide-s">${esc(fmt0(n0(g.n)||f.length))}</td><td class="num hide-s">${esc(fmt0(s))}</td>
      <td>${!s?'<span class="muted">none settled</span>':few(g)?`${esc(`${fmt0(c.hit)} of ${fmt0(s)}`)}<span class="sub1">too few to judge</span>`:`${esc(`${fmt0(c.hit)} of ${fmt0(s)}`)}<span class="hide-s" style="display:block;max-width:220px;margin:3px 6px 0">${range(g)}</span>${r.length>1?`<span class="sub1">likely ${odds(r[0])} to ${odds(r[1])}</span>`:''}`}</td>
      <td class="num lr-hm">${odds(g.mean_p_up)}</td><td class="num lr-hm">${odds(mean(f.map(x=>num(x.base_rate))))}</td>${err?`<td class="num hide-s">${b==null||!enough(g)?'<span class="muted">—</span>':`${esc(score(b))}${q==null?'':`<span class="sub1">past averages ${esc(score(q))}</span>`}`}</td>`:''}<td class="num">${esc(pts(rel?rel.v:g.mean_rel_since_pct))}${rel&&rel.n!==n0(g.n)?`<span class="sub1">${esc(`all ${plural(rel.n,'case')}`)}</span>`:''}</td></tr>`;}).join('')}</tbody></table>`;
}
function analystCard(name,g,f,b){
  const s=n0(g.n_resolved),c=tally(f),said=num(g.mean_p_up_resolved),e=num(g.brier),q=num(g.brier_base_rate),rel=num(g.mean_rel_since_pct),r=asArray(g.hit_range_95),no=f.filter(x=>settledF(x)&&isNo(x)).length;
  const t=[];if(s){t.push(`${s===1?(c.hit?'The one settled forecast reached the target':'The one settled forecast did not reach the target'):`${c.hit===s?(s===2?'Both':`All ${fmt0(s)}`):c.hit===0?(s===2?'Neither of the 2':`None of the ${fmt0(s)}`):`${fmt0(c.hit)} of the ${fmt0(s)}`} settled forecasts reached the target`}${said==null?'':`, against stated odds of ${odds(said)}`}.${!no?'':no<s?` ${cap(fmt0(no))} of the ${fmt0(s)} ${has(no,'was an idea','were ideas')} the Judge rejected.`:s===1?' It was an idea the Judge rejected.':` ${s===2?'Both':`All ${fmt0(s)}`} were ideas the Judge rejected.`}${r.length>1&&s<ENOUGH?` With so few, the true share could be anywhere from ${odds(r[0])} to ${odds(r[1])}.`:''}`);
    if(e!=null&&q!=null)t.push(`The error of the odds is ${score(e)}, ${Math.abs(e-q)<5e-4?'the same as':e>q?'worse than':'better than'} the ${score(q)} of past averages.`);}
  else t.push('None of these forecasts has settled yet, so there is no score.');
  if(rel!=null)t.push(`On average the shares ${Math.abs(rel)<.05?'stand level with':`are ${fmt(Math.abs(rel),1)} points ${rel>0?'ahead of':'behind'}`} their benchmark.`);
  return card([name],jobOf(roleOf(name))||'Analyst',`${fmt0(s)} of ${fmt0(n0(g.n))}`,'forecasts settled',s?bigRange(g):'',t,`<a href="#learning/ledger?q=${encodeURIComponent(name)}">All ${esc(plural(n0(g.n),'forecast'))} by ${esc(name)}</a>`);
}
const card=(names,job,big,unit,pic,texts,foot)=>`<div class="panel"><div class="pbody" style="padding-top:16px"><div class="lr-who">${names.filter(Boolean).length?`<span class="lr-fs${names.filter(Boolean).length>1?' two':''}">${names.filter(Boolean).map(n=>face(n,48)).join('')}</span>`:''}<span><b>${esc(list(names.filter(Boolean)))}</b><span class="sub1">${esc(job)}</span></span><span class="lr-big" style="margin-left:auto;text-align:right"><b style="margin:0">${esc(big)}</b><span class="sub1">${esc(unit)}</span></span></div>
    <div style="margin-top:16px">${pic}${texts.map(t=>`<p class="lr-text">${esc(t)}</p>`).join('')}</div>${foot?`<p style="margin-top:10px;font-size:13.5px">${foot}</p>`:''}</div></div>`;
function twoPart(a,b,la,lb){               // one bar in two parts, for right against wrong
  const s=a+b;if(!s)return'';
  return `<div class="lr-blend" style="margin-top:4px" role="img" aria-label="${esc(`${fmt0(a)} ${la}, ${fmt0(b)} ${lb}`)}"><i style="flex:${a};background:var(--up)"></i><i style="flex:${b};background:var(--down)"></i></div><div class="lr-legend" style="justify-content:space-between"><span><b>${esc(fmt0(a))}</b> ${esc(la)}</span><span><b>${esc(fmt0(b))}</b> ${esc(lb)}</span></div>`;
}
function seats(el){
  if(!forecasts().length){el.innerHTML=empty('Nobody has made a forecast yet. The scores appear here with the first ones.');return;}
  const d=asRecord(D('fl')),F=forecasts(),o=asRecord(d.overall),A=Object.entries(asRecord(d.by_analyst)).filter(x=>isRecord(x[1])).sort((a,b)=>b[1].n-a[1].n),B=asRecord(d.by_book),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const bookOf=g=>['INDO','GLOBAL'].find(b=>same(B[b],g)),paired=A.length&&A.every(x=>bookOf(x[1])),x=judgeFacts(d),cK=tally(F.filter(isNo)),J=personOf('JUDGE'),M=records(d.macro_calls);
  const mOk=M.filter(m=>num(m.rel_pct)!=null),good=mOk.filter(m=>m.stance==='FAVOR'?m.rel_pct>0:m.rel_pct<0).length,scored=M.filter(m=>num(m.outcome)!=null),hits=scored.filter(m=>Number(m.outcome)===1).length,nextM=M.filter(m=>m.status==='OPEN').map(m=>m.expires_on).filter(Boolean).sort()[0];
  const calls=[...new Map(M.map(m=>[`${m.stance}|${m.scope}`,m])).values()];
  const jt=[];if(x.no.right!=null)jt.push(`A no is right when the share then does worse than its benchmark. Of ${fmt0(x.no.n)} rejections that holds for ${fmt0(x.no.right)} today.`);
  if(cK.settled)jt.push(`Among the ${fmt0(cK.settled)} rejected ideas that have settled, ${fmt0(cK.stop+cK.below)} ${has(cK.stop+cK.below,'shows','show')} the no was right and ${fmt0(cK.hit+cK.above)} ${has(cK.hit+cK.above,'shows','show')} it was wrong.`);
  if(x.yes.n)jt.push(`None of this says anything yet about the ${fmt0(x.yes.n)} approvals: ${n0(asRecord(o.approved).n_resolved)?`only ${fmt0(asRecord(o.approved).n_resolved)} ${has(asRecord(o.approved).n_resolved,'has','have')} settled`:'none has settled'}.`);
  const cards=A.map(([n,g])=>analystCard(n,g,F.filter(f=>f.analyst===n),bookOf(g)));
  if(x.no.n)cards.push(card([J||''],jobOf('JUDGE')||'The Judge',`${fmt0(x.no.n)} of ${fmt0(x.yes.n+x.no.n)}`,'cases turned down',x.no.right!=null?twoPart(x.no.right,x.no.wrong,'rejections right so far','wrong so far'):'',jt,'<a href="#learning">The Judge’s yes and no</a>'));
  if(M.length)cards.push(card([personOf('MACRO_GLOBAL'),personOf('MACRO_FX')],'The macro desk',`${fmt0(scored.length)} of ${fmt0(M.length)}`,'weekly calls scored',mOk.length?twoPart(good,mOk.length-good,'going the desk’s way','going against it'):'',
    [scored.length?`${scored.length===1?`The one scored call was ${hits?'right':'wrong'}`:`${hits?fmt0(hits):'None'} of the ${fmt0(scored.length)} scored calls ${hits>1?'were':'was'} right`}.${scored.length<M.length?' For the others the bar only shows which way they lean today.':''}`:`No call has been scored yet.${nextM?` The first will be on ${day(nextM)}.`:''} Until then the bar only shows which way they lean today.`,
     calls.length&&calls.length<=3?`${calls.length<M.length?`${calls.length===1?'It is one call':`They are ${fmt0(calls.length)} calls`}, made again week after week. `:''}${calls.map(m=>`${m.stance==='FAVOR'?'Favour':m.stance==='AVOID'?'Avoid':words(m.stance)}: ${areaIn(m.scope)}`).join('. ')}.`:''].filter(Boolean),'<a href="#learning/ledger">The calls, under the forecasts</a>'));
  const V=[[false,'Approved',asRecord(o.approved),F.filter(isYes),x.yes.rel==null?null:{v:x.yes.rel,n:x.yes.n}],[true,'Rejected',asRecord(o.killed),F.filter(isNo),x.no.rel==null?null:{v:x.no.rel,n:x.no.n}],[false,'Sent back',asRecord(asRecord(d.by_verdict).REVISE),F.filter(isBack)]].filter(v=>n0(v[2].n));
  const K=Object.entries(asRecord(d.by_archetype)).filter(z=>isRecord(z[1])).sort((a,b)=>n0(b[1].n)-n0(a[1].n)),most=Math.max(0,...K.map(z=>n0(z[1].n_resolved)));
  el.innerHTML=`<div class="dgrid two lr-even">${cards.join('')||empty('No scores yet.')}</div>${paired?'<p class="lr-asof">Each book has one analyst, so the two results above are also the results by book.</p>':''}
    ${paired?'':`<section class="section"><div class="shead"><h2>By book</h2></div><div class="panel"><div class="scroll">${statTable('Book',['INDO','GLOBAL'].filter(b=>isRecord(B[b])).map(b=>({t:`<span class="nm">${bookKey(b)}${esc(bookName(b))}</span>`,g:B[b],f:F.filter(f=>f.book===b)})))}</div></div></section>`}
    <section class="section"><div class="shead"><h2>By ruling</h2><p>Approved and rejected ideas are never added together. A rejected idea that reaches its target is a mistake of the Judge, not a success of the fund.</p></div><div class="panel"><div class="scroll">${V.length?statTable('Ruling',V.map(v=>({t:rulingTag({verdict:v[0]?'KILL':v[1]==='Approved'?'PASS':'REVISE'}),g:v[2],f:v[3],rel:v[4]}))):empty('No ruling yet.')}</div>
      <p class="pnote"><span class="hide-s">The dot is the share that reached the target, the band is where the true share is likely to lie, and the pink tick is the odds stated for the settled ones. Error is the Brier score, lower is better.</span>${x.full&&x.no.n>n0(asRecord(o.killed).n)?` The return of the rejected ideas counts all ${esc(plural(x.no.n,'case'))} the Judge turned down, also those without a forecast.`:''}</p></div></section>
    <section class="section"><div class="shead"><h2>By type of idea</h2><p>${esc(most<FEW?`No type has ${FEW} settled forecasts yet. This shows where the analysts look, not what they do well.`:`A type with fewer than ${FEW} settled forecasts is marked. Its numbers say more about luck than about skill.`)}</p></div><div class="panel"><div class="scroll">${K.length?statTable('Type of idea',K.map(([k,g])=>({t:`<span class="nm">${link(`#learning/ledger?q=${encodeURIComponent(kind(k).toLowerCase())}`,kind(k))}</span>`,g,f:F.filter(f=>f.archetype===k)}))):empty('No forecast yet.')}</div></div></section>`;
}

/* ================================================================ lessons */
const CAUSE={thesis_wrong:'the reasoning was wrong',timing:'the timing was wrong',sizing:'the position had the wrong size',process_violation:'a house rule was not followed',data_error:'the data were wrong',bad_luck:'bad luck'};
// an agent's own sentence with the house shorthand written out
const GLOSS=[[/\(`?[A-Z_]{3,}\s*§[^,)]*`?,\s*/g,'('],[/\s*\(`?[A-Z_]{3,}\s*§[^,)]*`?\)/g,''],[/`/g,''],[/\bSIZING(?:_[A-Z_]+)?\s*§\s*[\d()a-z]+/g,'the sizing rules'],[/\b[A-Z]{3,}(?:_[A-Z]+)+\s*§\s*\d+/g,'the house rules'],
  [/\bdividend carry on the up leg only\b/g,'dividends in the upside case only'],[/\bnever both legs\b/g,'never in both cases'],[/\bduration-matched sovereign hurdle\b/g,'return required over a government bond of similar length'],
  [/\ba sub-hurdle result\b/g,'a return below the one required'],[/\bsub-hurdle\b/g,'too low'],[/\ba stated KPI has fired\b/g,'a warning figure named in the case has been hit'],[/\ba fired KPI\b/g,'a warning figure that was hit'],[/\bfired KPI\b/g,'warning figure that was hit'],
  [/\bprinted number\b/g,'reported number'],[/\bprinted impairment\b/g,'reported damage to earnings'],[/\bthesis failure\b/g,'failure of the case'],[/\btheses\b/g,'cases'],[/\bthesis\b/g,'case'],[/\bBase-rate (?:kills|rejections)\b/g,'Rejections based on past averages'],
  [/\bAI-hardware\/semi names\b/g,'AI hardware and chip names'],[/\bagri\/CPO\b/g,'farm and palm oil'],[/\bcommodity-complex\b/g,'commodity cycle'],[/\b(AI-cap[eE]x|commodity|energy) complex\b/g,'$1 cycle'],[/\bthe complex\b(?=[.,;)]| (?:is|has|moves|moved)\b)/g,'the cycle'],
  [/\bp_up\s*=\s*1(?:\.0)?\b/g,'odds of 100%'],[/\bp_up\b/g,'stated odds'],[/\bKILL\b/g,'reject'],[/\bREVISE\b/g,'send back'],[/\bPASS\b/g,'approve'],
  [/\bre-kills\b/gi,'second rejections'],[/\bre-kill\b/gi,'second rejection'],[/\bkills\b/g,'rejections'],[/\bkill\b/g,'rejection'],[/\bkilled\b/g,'rejected'],[/\bKilled\b/g,'Rejected'],
  [/\bEV\b/g,'expected value'],[/\bgross FR\b/g,'the gross yield'],[/\bFR\b/g,'government bond'],[/\bCPO\b/g,'palm oil'],[/\bIDX\b/g,'Jakarta'],[/\bcapEx\b/g,'capex'],
  [/\bIG\b/g,'investment-grade'],[/\bHY\b/g,'high-yield'],[/\bFCF\b/g,'free cash flow'],[/\bUST\b/g,'US Treasury'],[/\bILS\b/g,'insurance-linked securities'],[/\bOCF\b(?=.{0,30}Total Cost)/g,'ongoing charges'],[/(\d) ?bps\b/g,'$1 basis points']];
const caseOf=id=>records(asRecord(D('ri')).theses).find(t=>t.id===id)||null;
const byCode=c=>{const t=records(asRecord(D('ri')).theses).find(x=>code(x.ticker)===c);return t?nm(t):c;};
function plain(s){
  let t=String(s||'').replace(/\b([A-Z0-9]{2,6})-style (\w+)/g,(m,c,w)=>`${w} like ${byCode(c)}`);GLOSS.forEach(([a,b])=>{t=t.replace(a,b);});
  t=deskText(t).replace(/\bT-(?:INDO|GLOBAL)-([A-Z0-9]+)-\d{3}\b/g,(m,c)=>byCode(c)).replace(/([a-z])_([a-z])/g,'$1 $2').replace(/"([^"]*)"/g,'“$1”').replace(/([a-z])'([a-z])/g,'$1’$2').replace(/(^|[\s(])'([^'\n]{1,80})'(?=[\s.,;:)!?]|$)/g,'$1‘$2’');
  t=t.replace(/(\S+?)([.!?]\s+)([a-z])/g,(m,w,p,c)=>/(?:^|[.(])[A-Z]$|^(?:vs|e\.g|i\.e|etc|mr|mrs|dr|no)$/i.test(w)?m:w+p+c.toUpperCase()).trim();return cap(t);   // not after U.S. and the like
}
const FROM={memos:'Letters and memos',superinvestors:'Fund managers’ filings',monthly_report:'Market reports',weekly_report:'Market reports',learning_curve:'The forecast record'};
const fromOf=x=>FROM[String(x.division||'').split(':').pop()]||cap(words(String(x.division||'').split(':').pop()));
const WHOM={risk:'the risk officer',north:'the North Book’s analyst',south:'the South Book’s analyst',macro:'the macro desk',pm:'the portfolio managers',judge:'the Judge','seat:JUDGE':'the Judge',desk:'the whole desk'};
const whomOf=s=>{const t=String(s||'');return WHOM[t]||(/^ticker:/.test(t)?code(t.slice(7)):/^archetype:/.test(t)?kind(t.slice(10)).toLowerCase():lower(words(t))||'the whole desk');};
function candidate(c){                    // the four sentences the ledger can raise, in plain words; anything else is cleaned and printed
  const t=String(c.text||'');let m;
  if((m=/^Open (\w+) forecasts have lost ([\d.]+) of target probability.*?\((\d+) open\)/.exec(t)))return{h:kind(m[1]),p:`The ${m[3]} running forecasts of this type have lost ${fmt0(Number(m[2])*100)} points of odds since they started, over and above what the market’s own move explains. The analysts may be stating odds that are too high for such ideas.`};
  if((m=/^Analyst Brier on (\w+) is worse than the base rate \(skill \S+, n=(\d+)\)/.exec(t)))return{h:kind(m[1]),p:`On ${m[2]} settled forecasts of this type the analysts’ odds did worse than the past average. Until that changes, the past average is the better guide.`};
  if((m=/^Killed ideas are ([+\-\u2212]?[\d.]+) points against the benchmark.*?\(n=(\d+)\)/.exec(t)))return{h:'The Judge',p:`The shares in the ${m[2]} rejected cases have done ${fmt(Math.abs(parseFloat(m[1])),1)} points ${/^[-\u2212]/.test(m[1])?'worse':'better'} than their benchmark on average. The bar for an approval may be too high.`};
  if(/^Committed probabilities are low/.test(t))return{h:'The whole desk',p:'The stated odds are low, yet the running forecasts have moved towards their targets by more than the market did. The analysts may be too cautious.'};
  return{h:cap(whomOf(c.scope)),p:plain(t)};
}
const web=u=>/^https?:\/\//.test(String(u||''))?String(u):'';
function sourceName(u){                   // a readable title from the address of a letter
  let s='';try{s=decodeURIComponent(new URL(u).pathname.split('/').filter(Boolean).pop()||'');}catch(_){return'';}
  const y=/^(\d{4})ltr/.exec(s);if(y)return`Letter for ${y[1]}`;
  s=s.replace(/\.\w{2,4}$/,'').replace(/[-_]+/g,' ').trim();return s.split(' ').length<2?'':cap(s).replace(/\bai\b/gi,'AI').replace(/\bfef\b/gi,'FEF').replace(/\bmr market\b/i,'Mr. Market');
}
// a note that only says a letter has nothing for a desk is not worth a line
const hollow=t=>/^(?:No|Do not|The (?:memo|document|letter) (?:makes|contains|does|has) (?:no|not))\b/i.test(t)&&/\b(?:Indonesia|IDR|South|trade or valuation signal)\b/.test(t);
function noteGroups(items,shown){         // one entry for each letter, and one for all the filings of fund managers together
  const seen=new Set(shown||[]),by=new Map(),out={groups:[],hollow:0};let fund=null;
  items.slice().sort((a,b)=>String(b.recorded_at||'').localeCompare(String(a.recorded_at||''))).forEach(x=>{
    const t=String(x.text||'').trim();if(!t||seen.has(t))return;seen.add(t);
    const d=String(x.recorded_at||'').slice(0,10),f=/^(\d+) (?:tracked )?superinvestors (cut|added) ([A-Z0-9.]+)/.exec(t),rep=/^MR-[\w-]+$/.test(String(x.evidence||''))?String(x.evidence):'',u=web(x.evidence);
    if(f){
      if(!fund){fund={d,from:FROM.superinvestors,u:'',reps:new Map(),who:'',tk:new Map(),lines:[]};out.groups.push(fund);}
      fund.d0=d;if(rep&&!fund.reps.has(rep))fund.reps.set(rep,d);if(!fund.tk.has(f[3]))fund.tk.set(f[3],[f[2],Number(f[1])]);return;   // the newest word on a share counts
    }
    const m=u&&/^([^:]{3,60}): ([\s\S]+)$/.exec(t),body=m?m[2]:t;if(hollow(body)){out.hollow++;return;}
    const k=u?`u|${u}`:rep?`r|${rep}`:`x|${x.id||t}`;let g=by.get(k);
    if(!g){g={d,from:fromOf(x),u,reps:new Map(rep?[[rep,d]]:[]),who:'',tk:new Map(),lines:[]};by.set(k,g);out.groups.push(g);}
    if(m)g.who=m[1].replace(/\s*\(.*\)$/,'').replace(/,.*$/,'').trim();
    if(g.from===FROM.learning_curve){const c=candidate(x);g.lines.push([c.h,c.p,'desk']);}else g.lines.push([whomOf(x.scope),plain(body),String(x.scope||'desk')]);});
  return out;
}
const NS={from:'',to:'',n:5},firstNotes=()=>window.innerWidth<760?3:5;
function nameByCode(c){                   // our own cases first, then the names in the fund managers' filings
  const n=byCode(c);if(n!==c)return n;const d=asRecord(D('si')),x=records(d.moves).find(m=>m.ticker===c)||records(d.managers).flatMap(m=>records(m.top)).find(m=>m.ticker===c);
  return x&&x.company?company(x.company).replace(/\s+(?:CL [A-Z]|Inc|Corp|Co|Ltd|PLC|S\.A)\.?$/i,''):c;
}
function notesHtml(groups){
  const rows=groups.map(g=>NS.to?{...g,tk:new Map(),lines:g.lines.filter(l=>l[2]===NS.to)}:g).filter(g=>(!NS.from||g.from===NS.from)&&(g.lines.length||g.tk.size));
  if(!rows.length)return empty('No note matches. Try another kind or another desk.');
  const say=(g,w)=>[...g.tk].filter(x=>x[1][0]===w).sort((a,b)=>b[1][1]-a[1][1]).map(([c,v])=>`${nameByCode(c)} (${fmt0(v[1])})`);
  return rows.slice(0,NS.n).map(g=>{const s=sourceName(g.u);let h,b;
    if(g.tk.size){const cut=say(g,'cut'),add=say(g,'added');h='What well-known fund managers changed';
      b=`<dl>${cut.length?`<dt>Sold some or all</dt><dd>${esc(list(cut))}</dd>`:''}${add.length?`<dt>Bought more</dt><dd>${esc(list(add))}</dd>`:''}</dl><span class="m">${esc(`In brackets the number of managers who did so in their latest filings, as noted between ${dayShort(g.d0)} and ${dayShort(g.d)}.`)} <a href="#market/superinvestors">See the filings</a></span>`;}
    else{h=g.u?`${g.who||'A letter'}${s?`: ${s}`:''}`:g.from;b=`<dl>${g.lines.map(l=>`<dt>${esc(cap(l[0]))}</dt><dd>${esc(l[1])}</dd>`).join('')}</dl>`;}
    return `<div class="lr-note"><span class="w">${esc(dayShort(g.d))}</span><div><b>${esc(h)}</b>${g.u?` <a class="rlink lr-src" href="${esc(g.u)}" target="_blank" rel="noopener noreferrer">Read the original</a>`:''}${b}</div></div>`;}).join('')+(rows.length>NS.n?`<div class="lr-more"><button type="button" class="rbtn" id="lr-notes-more">${esc(rows.length-NS.n>12?`Show 12 more of ${fmt0(rows.length-NS.n)}`:rows.length-NS.n===1?'Show the last one':`Show the other ${fmt0(rows.length-NS.n)}`)}</button></div>`:'');
}
const part=(doc,h)=>{const s=records(asRecord(doc).sections).find(x=>String(x.heading||'').toLowerCase()===h);return s?String(s.markdown||''):'';};
const docKey=l=>{const k=String(l.doc||'').replace(/\.json$/,'');return /^research_doc_[a-z0-9_-]{1,120}$/.test(k)?k:'';};
// the cases behind a lesson; the move after the no is taken only where the review states it as such
function lessonCases(doc){
  const t=part(doc,'evidence'),re=/\bT-(?:INDO|GLOBAL)-[A-Z0-9]+-\d{3}\b/g,at=[],out=new Map();let m;
  while((m=re.exec(t)))at.push([m[0],m.index+m[0].length]);
  at.forEach(([id,from],i)=>{const tail=t.slice(from,i+1<at.length?at[i+1][1]-at[i+1][0].length:undefined).split('\n')[0],
    v=(/counterfactual ([+\-\u2212]\d+(?:\.\d+)?)%/.exec(tail)||/([+\-\u2212]\d+(?:\.\d+)?)% (?:avoided loss|missed)/.exec(tail)||/^\s*\((?:\d{4}-)?\d\d-\d\d,? [a-z_]+, ([+\-\u2212]\d+(?:\.\d+)?)%\)/.exec(tail)||[])[1],
    x=v==null?null:Number(v.replace('\u2212','-'));if(!out.has(id)||out.get(id)==null)out.set(id,x);});
  const all=[...out].map(([id,x])=>{const c=caseOf(id);return c?{id,x,n:nm(c),no:Number(id.slice(-3))}:null;}).filter(Boolean),told=all.filter(c=>c.x!=null);
  return told.length>=2?told.sort((a,b)=>b.x-a.x):all.map(c=>({...c,x:null}));
}
function casesHtml(doc,when){
  const C=lessonCases(doc);if(!C.length)return'';
  const again=c=>C.filter(y=>y.n===c.n).length>1&&c.no>1?`, case ${fmt0(c.no)}`:'',a=c=>`<a href="${esc(caseHref(c.id))}">${esc(c.n)}</a>${esc(again(c))}`;
  if(C[0].x==null)return `<div class="lr-cases"><p class="hd">${C.length===1?'The case behind it':'The cases behind it'}</p><p>${C.map(a).join('<br>')}</p></div>`;
  const v=C.map(c=>c.x),lo=Math.min(0,...v),hi=Math.max(0,...v),span=(hi-lo)||1,z=-lo/span*100;
  return `<div class="lr-cases"><p class="hd">${esc(`What the shares did after the no${when?`, up to ${dayShort(when)}`:''}`)}</p><div class="lr-bars">${C.map(c=>{const w=Math.abs(c.x)/span*100;
    return `<span>${a(c)}</span><span class="bt" aria-hidden="true"><i class="${c.x<0?'neg':''}" style="left:${(c.x<0?z-w:z).toFixed(1)}%;width:${w.toFixed(1)}%"></i><u style="left:${z.toFixed(1)}%"></u></span><span class="num">${esc(signed(c.x,1,'%'))}</span>`;}).join('')}</div></div>`;
}
function lessonItem(l){
  const doc=docs.get(docKey(l)),no=n0((/(\d+)\s*$/.exec(String(l.id||l.title||''))||[])[1]),roles=(part(doc,'affected_agent').split(/[(—]/)[0].match(/\b[A-Z]+(?:_[A-Z]+)*\b/g)||[]).filter(r=>personOf(r)),names=roles.map(personOf),when=(/(\d{4}-\d\d-\d\d)/.exec(part(doc,'context'))||[])[1],why=CAUSE[(/`([a-z_]+)`/.exec(part(doc,'cause'))||[])[1]],rule=part(doc,'rule');
  const meta=[when?`From the monthly review of ${day(when)}.`:'',why?`The mistake: ${why}.`:''].filter(Boolean).join(' ');
  return `<div class="lr-lesson"><span class="fc">${names.map(n=>face(n,40)).join('')}</span><div class="hd2"><b>${esc(`Lesson ${no||''}`.trim())}${names.length?esc(`, for ${list(names)}`):''}</b><span class="sub1">${esc(meta||(doc?'':'Loading the text…'))}</span></div>
    <div class="tx">${rule?`<p class="voice">${esc(plain(rule))}</p>`:doc?'<p class="lr-text">The text of this lesson is not available right now.</p>':''}${docKey(l)?`<a class="rlink" href="#research/doc/${esc(docKey(l))}">Read the whole lesson</a>`:''}</div>${doc?casesHtml(doc,when):''}</div>`;
}
function lessons(el,q,alive){
  const L=records(asRecord(D('ri')).lessons).slice().sort((a,b)=>String(b.id).localeCompare(String(a.id))),d=asRecord(D('fl')),C=records(d.candidate_lessons),kb=D('kb'),items=records(asRecord(kb).items),N0=noteGroups(items,C.map(c=>String(c.text||'').trim())),G=N0.groups,P=personOf('POSTMORTEM');
  const froms=[...new Set(G.map(g=>g.from))],tos=[...new Set(G.flatMap(g=>g.lines.map(l=>l[2])))].filter(t=>WHOM[t]&&t!=='desk').sort((a,b)=>WHOM[a].localeCompare(WHOM[b]));
  if(NS.from&&!froms.includes(NS.from))NS.from='';if(NS.to&&!tos.includes(NS.to))NS.to='';NS.n=firstNotes();
  el.innerHTML=`<div class="panel"><div class="ptitle">Written lessons<span class="aux">${L.length?esc(`${plural(L.length,'lesson')}, newest first`):''}</span></div><div id="lr-lessons">${L.length?L.map(lessonItem).join(''):empty(D('ri')?'No lesson has been written yet.':'The lessons are not available right now. Try again in a few minutes.')}</div></div>
    <div class="dgrid two lr-even" style="margin-top:22px"><div class="panel"><div class="ptitle">Where the lessons come from</div><div class="pbody"><div class="lr-who" style="margin-bottom:10px">${P?`${face(P,40)}<span><b>${esc(P)}</b><span class="sub1">${esc(jobOf('POSTMORTEM'))}</span></span>`:''}</div><p class="lr-text">${esc(P||'The post-mortem desk')} goes through closed positions and rejected ideas once a month and looks for a mistake that was made more than once. The rule that follows is written into the instructions of the agents it names.</p>${L.length?'<p class="lr-text">The rules above are quoted with the house shorthand written out. The whole lesson has the original words.</p>':''}</div></div>
      <div class="panel"><div class="ptitle">What the record hints at today</div><div class="pbody">${!D('fl')?'<p class="lr-text">The forecast record is not available right now.</p>':C.length?C.map(c=>{const x=candidate(c);return`<p class="lr-text"><b style="color:var(--ink)">${esc(x.h)}.</b> ${esc(x.p)}</p>`;}).join(''):'<p class="lr-text">Nothing stands out right now. A hint appears here when a type of idea, an analyst or the Judge drifts well away from what was expected.</p>'}${C.length?'<p class="lr-text">This is worked out by code from the forecasts. It is a hint, not a rule, and it goes away when the numbers no longer support it.</p>':''}</div></div></div>
    <section class="section"><div class="shead"><h2>Notes between desks</h2><p>What one desk reads, the others should know. Each note is put in front of the agents it concerns the next time they work. Notes are context: nobody accepts or rejects them, and they change no rule.</p></div>
      ${kb&&G.length?`<div class="rfilters">${froms.length>1?`<label>Kind<select id="lr-from">${option('','All kinds',!NS.from)}${froms.map(f=>option(f,f,f===NS.from)).join('')}</select></label>`:''}<label>Written for<select id="lr-to">${option('','Any desk',!NS.to)}${tos.map(t=>option(t,cap(WHOM[t]),t===NS.to)).join('')}</select></label></div><div class="panel" id="lr-notes">${notesHtml(G)}</div><p class="lr-asof">${esc(`${n0(kb.n)>items.length?`Drawn from the newest ${fmt0(items.length)} of ${fmt0(kb.n)} notes. `:''}The summaries of letters are written by AI.${N0.hollow?` ${cap(fmt0(N0.hollow))} ${has(N0.hollow,'note that only says','notes that only say')} a letter has nothing for a desk ${has(N0.hollow,'is','are')} left out.`:''}`)}</p>`:`<div class="panel">${empty(kb?'No desk has left a note yet.':'The notes are not available right now. Try again in a few minutes.')}</div>`}</section>`;
  const N=$('lr-notes');if(N){const draw=()=>{N.innerHTML=notesHtml(G);};need(['si']).then(()=>{if(alive()&&N.isConnected&&!N.contains(document.activeElement))draw();}).catch(()=>{});const on=(id,k)=>{const e=$(id);if(e)e.addEventListener('change',()=>{NS[k]=e.value;NS.n=firstNotes();draw();});};
    on('lr-from','from');on('lr-to','to');
    N.addEventListener('click',e=>{if(e.target.id!=='lr-notes-more')return;const k=NS.n;NS.n+=12;draw();const r=N.querySelectorAll('.lr-note')[k];if(r){r.setAttribute('tabindex','-1');r.focus({preventScroll:true});}});}
  const miss=L.filter(l=>docKey(l)&&(!docs.has(docKey(l))||docs.get(docKey(l)).gone));
  if(miss.length)Promise.all(miss.map(async l=>{const v=await api(docKey(l));docs.set(docKey(l),isRecord(v)?v:{gone:1});})).then(()=>{if(alive()&&$('lr-lessons'))$('lr-lessons').innerHTML=L.map(lessonItem).join('');});
}

/* ================================================================ how it is scored */
function example(){                       // a running approved forecast whose stated odds differ from the past average, if there is one
  const F=forecasts().filter(f=>f.status==='OPEN'&&[f.p_up,f.base_rate,f.trigger_px,f.px,f.target,f.kill,f.p_now,f.p_trigger].every(x=>num(x)!=null)),own=F.filter(isYes),dif=a=>a.filter(f=>Math.abs(f.p_up-f.base_rate)>.005);
  return[dif(own),own,dif(F),F].find(a=>a.length)?.slice().sort((a,b)=>String(b.triggered_on).localeCompare(String(a.triggered_on)))[0]||null;
}
function exampleHtml(f){
  const c=bookCcy(f.book),m=v=>money(v,c),err=(p,o)=>(Number(p)-o)**2,d=num(f.p_now)-num(f.p_trigger),who_=f.analyst||'The analyst',gap=num(f.p_up)-num(f.p_trigger),same=Math.abs(f.p_up-f.base_rate)<.005,still=Math.abs(place(f,f.px)-place(f,f.trigger_px))<3;
  const top=Math.max(...[1,0].flatMap(o=>[err(f.p_up,o),err(f.base_rate,o)]))||1,bar=(t,e,k)=>`<span>${esc(t)}</span><span class="bt"><i style="width:${(e/top*100).toFixed(1)}%;--mk:${k}"></i></span><span class="num">${esc(score(e))}</span>`;
  const duel=(t,o)=>`<h3>${esc(t)}</h3><div class="lr-bars">${bar(`${who_}, who said ${odds(f.p_up)}`,err(f.p_up,o),'var(--agent-mark)')}${bar(`The past average, ${odds(f.base_rate)}`,err(f.base_rate,o),'var(--dim)')}</div>`;
  return `<div class="panel"><div class="ptitle"><span>${bookKey(f.book)}${esc(nm(f))}</span><span class="aux">${link(caseHref(f.thesis_id),'Read the case')}</span></div>
    <div class="lr-ex"><div><div style="margin:4px 6px 14px">${track(f.kill,f.px,f.target,f.trigger_px,c)}</div>
    <ol class="rsteps"><li>${esc(`${who_} wrote on ${day(f.made_at)} that the share had a ${odds(f.p_up)} chance of reaching ${m(f.target)} before it fell to ${m(f.kill)}. The past average the case uses for this type of idea is ${odds(f.base_rate)}.`)}</li>
      <li>${esc(`The forecast started at ${m(f.trigger_px)}${still?'':', the tick on the line'}. Seen from the price alone, the odds were ${odds(f.p_trigger)} at that point.${Math.abs(gap)<.005?` ${who_} said the same.`:` ${who_} claimed to know ${fmt0(Math.abs(gap)*100)} points ${gap>0?'more':'less'} than the price.`}`)}</li>
      <li>${esc(`Today the share stands at ${m(f.px)}, the dot on the line${still?', almost where it started':''}. The odds from the price are now ${odds(f.p_now)}${Math.abs(d)<.005?'':`, ${fmt0(Math.abs(d)*100)} points ${d>0?'higher':'lower'} than at the start`}. This shows the direction and is never a score.`)}</li>
      <li>${esc(`The forecast settles when a week closes at the target or at the stop, or on ${day(f.expires_on)} at the latest. The error is then the distance between the stated odds and what happened, 100% or 0%, multiplied by itself.`)}</li></ol></div>
    <div>${duel('Error if the share reaches the target',1)}${duel('Error if it falls to the stop',0)}<p class="lr-text">Lower is better. ${esc(same?`Here ${who_} used the past average, so the two always score the same.`:`${who_} said ${f.p_up<f.base_rate?'less':'more'} than the past average, so ${who_} does better than it if the share ${f.p_up<f.base_rate?'falls to the stop':'reaches the target'} and worse if it ${f.p_up<f.base_rate?'reaches the target':'falls to the stop'}.`)} The average of all these errors is the Brier score.</p></div></div></div>`;
}
const DEFS=[['Reaching the target','Only the last price of a finished week counts. A forecast comes true when a week closes at or above the target before one closes at or below the stop.'],
  ['When the clock starts','A forecast starts once the share is at or below the price the case would pay. If that price never comes within the time the case allows, it is never scored.'],
  ['When time runs out','If neither level is reached in time, the forecast counts as right when the share is above the price at which it started, and as wrong when it is not.'],
  ['Past average','For each type of idea the fund keeps one figure: how often such ideas have worked. It rests on published studies where there are some, otherwise on the fund’s own reading of market history. An analyst may adjust it for a case and has to say why. The figure in the case is the one the odds are compared with.'],
  ['Brier score','The average error of the stated odds. Zero is perfect. Saying 50% every time scores 0.25, so anything above that is worse than a coin.'],
  ['Odds from the price','How likely the target is if the price moved at random from here. It depends only on where the price stands between stop and target.'],
  ['Likely range','With few results the true share can lie far from the one observed. The range is where it lies in 95 of 100 cases, if the results do not depend on each other.'],
  ['Return against the benchmark','The share’s move minus that of its book’s benchmark. It runs from the ruling for a rejected idea and from the day the case was written for any other.'],
  ['Rejected ideas','They are followed exactly like approved ones. When a rejected idea reaches its target, the Judge was wrong. When it falls to the stop, the Judge was right.'],
  ['Sent back','The Judge returns a case that is not finished to its analyst. It is neither a yes nor a no, and its forecast is followed all the same.'],
  ['Entered later','The odds stood in the written case, but were copied into this record only afterwards. If the result was already known by then, the page says so.'],
  ['Calls by the macro desk','A call to favour or avoid an area is turned into a basket of shares, all with the same weight. It is right when the basket ends up ahead of the benchmark, or behind it for a call to avoid.']];
function method(el){
  const d=D('fl'),l=asRecord(asRecord(d).ledger),I=records(l.integrity),f=d?example():null,bad=I.filter(x=>x.ok===false),name={forecasts:'forecasts',forecast_resolutions:'results and corrections'},when=asRecord(d).generated_at||asRecord(d).asof,nF=forecasts().length,nM=records(asRecord(d).macro_calls).length;
  const count=I.map(x=>x.stream==='forecasts'&&nM&&nF+nM===Number(x.records)?`${plural(nF,'forecast')} on shares, ${plural(nM,'call')} by the macro desk`:`${fmt0(x.records)} ${name[x.stream]||lower(words(x.stream))}`),partly=I.some(x=>/newer records|rewrite/.test(String(x.proof||''))),hash=I.filter(x=>/^[0-9a-f]{16,}$/.test(String(x.last_hash||'')));
  el.innerHTML=`${f?`<section><div class="shead"><h2>One forecast, step by step</h2></div>${exampleHtml(f)}</section>`:`<div class="panel">${empty(d?'An example appears here as soon as a forecast is running.':'The forecast record is not available right now, so there is no example to show.')}</div>`}
    <section class="section"><div class="shead"><h2>What the words mean</h2></div><dl class="gloss lr-defs">${DEFS.map(([t,x])=>`<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl></section>
    <section class="section"><div class="shead"><h2>Can the record be changed afterwards?</h2></div><div class="panel"><div class="pbody"><dl class="lr-duo">
      <div><dt>Entries are only ever added</dt><dd>Each one carries a fingerprint worked out from its own content and from the fingerprint of the entry before it, so changing or removing an old entry breaks every link after it.</dd></div>
      <div><dt${bad.length?' class="down"':''}>${esc(!I.length?'The last check':bad.length?'The last check found a problem':'The last check found nothing changed')}</dt><dd>${esc(!I.length?'Its result is not available right now.':bad.length?`On ${day(when)} it failed for the ${list(bad.map(x=>name[x.stream]||lower(words(x.stream))))}. Treat the scores with care until this is explained.`:`On ${day(when)} it went through ${list(count.join(', ').split(', '))}. No saved entry has been changed or removed.`)}</dd></div>
      ${partly?`<div><dt>The check has limits</dt><dd>It would not notice a rewrite of entries added since the last save, or of the whole history at once.</dd></div>`:''}
      ${hash.length?`<div><dt>The newest fingerprints</dt><dd>${esc(cap(hash.map(x=>`${name[x.stream]||lower(words(x.stream))} ${String(x.last_hash).slice(0,16)}`).join(', ')))}. Whoever notes them down today can prove a later rewrite.</dd></div>`:''}</dl></div></div></section>`;
}

/* ================================================================ frame and router */
const PAGES=[
  {k:'',t:'Scorecard',h:'Track record',p:()=>'Every case states the odds that its share reaches the target before it falls to the stop. This page keeps score, the misses included.',need:['fl','ri','ro'],must:1,draw:scorecard},
  {k:'house',t:'House view',h:'House view',p:()=>'The fund’s second opinion on its own cases. For each approved share it blends the analyst’s odds with past averages and works out what the share should return from today’s price. It places no orders.',need:['fl'],must:1,draw:house},
  {k:'ledger',t:'All forecasts',h:'All forecasts',p:()=>'One forecast for each case that names a target and a stop. It is written down once and never changed. What you see here is what was said at the time, next to what has happened since.',need:['fl'],must:1,draw:ledger},
  {k:'seats',t:'By agent and book',h:'By agent and book',p:()=>'Who has been right so far. With results this young, luck counts for more than skill, and the page says so where it applies.',need:['fl','ri','ro'],must:1,draw:seats},
  {k:'lessons',t:'Lessons',h:'Lessons',p:()=>'What the fund has written down after its mistakes, what its own record hints at, and what the desks pass on to each other.',need:['ri','kb','fl','ro'],draw:lessons},
  {k:'method',t:'How it is scored',h:'How it is scored',p:()=>'A forecast is a price target, a stop and the odds of reaching the first before the second. Here is a real one, step by step, and what the words on these pages mean.',need:['fl'],draw:method}];
const CUR={page:null,query:'',fl:null};    // fl: which edition of the record is on the page
const stampOf=()=>{const d=D('fl');return d?`${d.generated_at||d.asof||''}|${records(d.forecasts).length}`:null;};
let nav=0,back=false;const places=new Map();
const keepPlace=()=>{if(CUR.page!=null&&location.hash==='#learning'+(CUR.page?'/'+CUR.page:'')+(CUR.query?'?'+CUR.query:''))places.set(location.hash,window.scrollY);};
window.addEventListener('scroll',keepPlace,{passive:true});
if(window.navigation&&window.navigation.addEventListener)window.navigation.addEventListener('navigate',e=>{keepPlace();back=e.navigationType==='traverse';});
function inject(){if($('learning-style'))return;const s=document.createElement('style');s.id='learning-style';s.textContent=CSS;document.head.insertBefore(s,document.getElementById('a4-style'));}
function frame(el,p){
  if(!$('lr-body'))el.innerHTML=`<div class="pagehead"><div><h1 id="lr-h"></h1><p id="lr-p"></p></div></div><nav class="rnav" id="lr-nav" aria-label="Track record pages">${PAGES.map(x=>`<a href="#learning${x.k?'/'+x.k:''}" data-k="${x.k}">${esc(x.t)}</a>`).join('')}</nav><div id="lr-body"></div>`;
  $('lr-h').textContent=p.h;$('lr-p').textContent=p.p();
  $('lr-nav').querySelectorAll('a').forEach(a=>{const on=a.dataset.k===p.k;a.className=on?'on':'';if(on){a.setAttribute('aria-current','page');const n=$('lr-nav');if(n.scrollWidth>n.clientWidth&&n.scrollTo)n.scrollTo({left:Math.max(0,a.offsetLeft-n.offsetLeft-40)});}else a.removeAttribute('aria-current');});
}
async function render(sub){
  const el=$('view-learning');if(!el)return;inject();
  const [path,query='']=String(sub||'').split('?'),p=PAGES.find(x=>x.k===path)||PAGES[0],fresh=$('lr-body'),samePage=fresh&&CUR.page===p.k,sameView=samePage&&CUR.query===query,from=CUR.page,returning=back;back=false;
  const scrollTo=(y,ok)=>{let done=false;const go=()=>{if(!done&&ok()){done=true;window.scrollTo({top:y,behavior:'instant'});}};requestAnimationFrame(go);setTimeout(go,80);},was=returning?places.get(location.hash)||0:0;
  // called again with the same address and the same data, or while the reader is busy in the page: keep place, focus, filters and opened rows
  if(sameView&&CUR.fl&&p.need.every(D)&&(CUR.fl===stampOf()||fresh.contains(document.activeElement))){if(returning){const n=nav;scrollTo(was,()=>n===nav);}return;}
  const my=++nav,alive=()=>my===nav;
  if(p.k==='ledger'){const all=sameView&&Q.all;readQuery(query);Q.all=!!all;}
  frame(el,p);const body=$('lr-body');CUR.page=p.k;CUR.query=query;
  if(!samePage){if(!p.need.every(D))body.innerHTML=empty('Loading the record…');
    if(from!=null||returning)scrollTo(was,alive);}
  try{await need(p.need);}catch(_){}
  if(!alive())return;CUR.fl=stampOf();
  if(p.must&&!CUR.fl){body.innerHTML=empty('The forecast record is not available right now. Try again in a few minutes.');return;}
  try{p.draw(body,query,alive);lateNames();}catch(_){body.innerHTML=empty('This page could not be drawn. Reload it to try again.');}
}
// a filter typed on the list changes the address without the shell; a click on the tab after that has to clear it
window.addEventListener('hashchange',()=>{const m=/^#learning\/(ledger(?:\?(.*))?)$/.exec(location.hash);if(m&&CUR.page==='ledger'&&$('lr-f')&&(m[2]||'')!==CUR.query)render(m[1]);});
window.SixSouthLearning=Object.freeze({render,plain,candidate,refresh(){for(const k in stamp)stamp[k]=0;CUR.fl=null;}});
})();
