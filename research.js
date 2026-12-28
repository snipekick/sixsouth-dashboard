/* Six South: the Research section (#research/...).
   The fund's own reasoning: ideas, cases with the attack and the ruling, the macro view, reports, names studied.
   Feeds: research_index, research_prices and research_doc_<kind>_<id>, all written by scripts/research.py, plus the
   feeds the shell has already loaded. Every string is escaped before it is drawn. mdx is an escape-first markdown
   renderer that market.js uses too. Nothing is drawn at load time: the shell's helpers exist only after its script. */
"use strict";
(function(){
const RS={index:null,cov:null,fl:null,said:new WeakSet(),covMap:null,prices:null,docs:new Map(),busy:new Map(),nav:0,at:null,prep:null,y:new Map(),id:0};
const PAGE=typeof document==='undefined'?null:document;

/* ------------------------------------------------------------------ text: escape first, then a fixed tag set */
function inlineMd(s){
  let t=esc(s);
  t=t.replace(/`([^`]+)`/g,'<code>$1</code>');
  t=t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  t=t.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g,'$1<em>$2</em>');
  t=t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,a,b)=>`<a href="${b}" target="_blank" rel="noopener noreferrer nofollow">${a}</a>`);
  return t;
}
function mdx(text){                       // headings, paragraphs, lists, tables, quotes, rules, code
  if(!text)return'';
  const lines=String(text).replace(/\r/g,'').split('\n');
  let html='',para=[],list=null,i=0;
  const flushPara=()=>{if(para.length){html+=`<p>${inlineMd(para.join(' '))}</p>`;para=[];}};
  const closeList=()=>{if(list){html+=`</${list}>`;list=null;}};
  while(i<lines.length){
    const raw=lines[i],line=raw.trim();
    if(!line){flushPara();closeList();i++;continue;}
    if(line.startsWith('```')){flushPara();closeList();const buf=[];i++;
      while(i<lines.length&&!lines[i].trim().startsWith('```')){buf.push(lines[i]);i++;}
      html+=`<pre>${esc(buf.join('\n'))}</pre>`;i++;continue;}
    if(/^\|.*\|$/.test(line)){flushPara();closeList();const rows=[];
      while(i<lines.length&&/^\|.*\|$/.test(lines[i].trim())){rows.push(lines[i].trim());i++;}
      const cells=r=>r.slice(1,-1).split('|').map(c=>c.trim());
      const sep=rows.length>1&&/^\|[\s:|-]+\|$/.test(rows[1]);
      const head=sep?cells(rows[0]):null,body=sep?rows.slice(2):rows;
      html+='<div class="scroll"><table class="mdt">'+(head?`<thead><tr>${head.map(c=>`<th>${inlineMd(c)}</th>`).join('')}</tr></thead>`:'')+
        `<tbody>${body.map(r=>`<tr>${cells(r).map(c=>`<td>${inlineMd(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;}
    let m;
    if((m=line.match(/^(#{1,6})\s+(.*)$/))){flushPara();closeList();const lv=Math.min(6,Math.max(4,m[1].length+2));
      html+=`<h${lv}>${inlineMd(m[2])}</h${lv}>`;i++;continue;}
    if(/^(-{3,}|\*{3,})$/.test(line)){flushPara();closeList();html+='<hr>';i++;continue;}
    if((m=line.match(/^>\s?(.*)$/))){flushPara();closeList();html+=`<blockquote>${inlineMd(m[1])}</blockquote>`;i++;continue;}
    if((m=line.match(/^[-*•]\s+(.*)$/))){flushPara();if(list!=='ul'){closeList();html+='<ul>';list='ul';}
      html+=`<li>${inlineMd(m[1])}</li>`;i++;continue;}
    if((m=line.match(/^(\d+)[.)]\s+(.*)$/))){flushPara();if(list!=='ol'){closeList();html+=`<ol start="${Number(m[1])||0}">`;list='ol';}
      html+=`<li>${inlineMd(m[2])}</li>`;i++;continue;}
    if(list&&/^\s{2,}\S/.test(raw)){const last=html.lastIndexOf('</li>');
      if(last>=0){html=html.slice(0,last)+' '+inlineMd(line)+'</li>';i++;continue;}}
    closeList();para.push(line);i++;
  }
  flushPara();closeList();
  return html;
}

/* ------------------------------------------------------------------ plain words for the record's own keys */
const KIND={derated_compounder_rerating:'Good company at a marked-down price',commodity_capex_turnaround:'Commodity cycle about to turn',
  momentum_continuation:'Rising share that keeps rising',quality_bank_rerating:'Sound bank priced too low',holdco_discount_narrowing:'Holding company worth more in parts',
  infra_tower_compounder:'Infrastructure with steady growth',neglected_midcap_discovery:'Mid-sized company others overlook',dividend_income_anchor:'Held for its dividend',
  property_nav_discount_narrowing:'Property developer below its land value',turnaround_restructuring:'Company being turned around',washout_rebound:'Rebound after a sell-off'};
const kindOf=k=>KIND[k]||words(k)||'Not stated';
const SECTOR={SEMIS:'Chips',TECH:'Technology',TECH_CHINA:'Chinese technology',AUTOS_CONGLOMERATE:'Cars and holdings',MINING_SERVICES:'Mining services',PLANTATION:'Plantations',FINANCIALS:'Financials',CONSUMER:'Consumer',
  AUTOS:'Cars and parts',COAL:'Coal',METALS:'Metals'};
const sectorOf=s=>s?SECTOR[s]||words(s):'';
const FROM={COVERAGE:'South Research report',MOMENTUM:'Momentum screen',NEGLECTED:'Screen for overlooked companies',WASHOUT:'Sell-off screen',UNSCREENED:'Outside the screens'};
const IDEA={PROMOTED:'Became a case',ADVANCE:'Next in line for a case',WATCH:'On watch',DISCARD:'Dropped'};
const FIT={WITH:'Fits the macro view',AGAINST:'Goes against the macro view',NEUTRAL:'Neither for nor against the macro view',UNASSESSED:'Not yet checked against the macro view'};
const LEAN={FAVOR:'Favour',AVOID:'Avoid',NEUTRAL:'No lean'};
const MARKER={fed_path:'US interest rates',dxy:'US dollar index',brent:'Brent oil',china_impulse:'China’s demand',idx_foreign_flow_feed:'Foreign money in Jakarta shares'};
const KEYWORD={p_up:'odds of success',p_down:'odds of failure',up_pct:'gain at target',down_pct:'loss at stop',expected_pct:'expected return',net_div_yield_pct_pa:'net dividend yield',net_div:'net dividend yield',
  fee_tax_drag_pct:'costs',pm_pct:'size',script_pct:'model size',recommended_pct:'model size',needed_pct_a_year:'the yearly return needed',kill_criteria:'exit rules',estimates_committed_at:'forecast time stamp',stage_log:'stage log',reason_tag:'reason',
  ev_math:'expected value',max_chase_pct:'chase limit',base_up_pct:'usual gain',base_down_pct:'usual loss',earnings_quality_flags:'earnings quality check',sizing_ev_base_rates:'sizing method',tp_final:'final target'};
const LINE={revenue:'Revenue',ebit:'Operating profit',net_income:'Net income',eps:'Earnings per share',dps:'Dividend per share',bvps:'Book value per share',nii:'Net interest income',ppnr:'Profit before provisions'};
const MONEY={IDR:'rupiah',USD:'US dollars',CNY:'yuan',HKD:'Hong Kong dollars',JPY:'yen',TWD:'Taiwan dollars',EUR:'euros',DKK:'Danish kroner'};
const ROLE_WORD={ANALYST_GLOBAL:'analyst',ANALYST_INDO:'analyst',MACRO_FX:'macro desk',MACRO_GLOBAL:'macro desk',MACRO:'macro desk',BEAR:'Bear',JUDGE:'Judge',RISK_OFFICER:'risk officer',PM_GLOBAL:'portfolio manager',PM_INDO:'portfolio manager',
  POSTMORTEM:'post-mortem desk',OPS:'operations'};
const BOOK={INDO:'South Book',GLOBAL:'North Book'};
const SIZED={0.25:'approved at quarter size',0.5:'approved at half size',0.75:'approved at three-quarter size'};

/* A memo is quoted as the agent wrote it. Only the machine's own vocabulary is put into words: keys, ids, time
   stamps, share suffixes. "NAV" stays: in these texts it is mostly the value of a company, not of the fund. */
const jakarta=(y,m,d,h,i,z)=>{const off=!z?7:z==='Z'?0:Number(z.slice(0,3)),t=new Date(Date.UTC(+y,+m-1,+d,+h-off+7,+i)).toISOString();return `${day(t)}, ${t.slice(11,16)}`;};
function memo(s,fund){                    // fund: the text is about the book, so "of NAV" means the book
  const urls=[],keep=u=>{urls.push(u);return `\u0001${urls.length-1}\u0002`;};
  return String(s||'').replace(/\r|[\u0001\u0002]/g,'').replace(/https?:\/\/[^\s)<>\]"']+/g,keep)
    .replace(/^\s*\([^)\n]*appends verbatim[^)\n]*\)\s*$/gmi,'').replace(/^\s*(?:`?stage_log`?:\s*\{|(?:stamp|source_lessons|status|date|book)\s*:\s).*$/gm,'')
    .replace(/\s*\(\s*(?:dossier\s+)?lines?\s+\d+(?![\d.]*\d)(?:\s*(?:[-–,/&]|and)\s*\d+)*\s*\)/gi,'')   // line numbers of files that the reader never sees
    .replace(/((?:library|checker|universe|rules|dossier|report|[Rr]evision|default|cash-flow|ratios|thesis|\bT-[A-Z0-9-]+-\d+|\bF\d+)`?),?\s+lines?\s+\d+(?![\d.]*\d)(?:\s*(?:[-–,/&]|and)\s*\d+)*/g,'$1')
    .replace(/>\s*\{lim\[[^}\n]*\}\s*d stale/g,'older than the limit')
    .replace(/`([^`\n]*)`/g,'$1').replace(/\s*\(?ORD-\d{8,}[\w.\-]*\)?/g,'').replace(/\bvenv\/bin\/python3\s*/g,'').replace(/\{\{[^}\n]*\}\}/g,'an empty field')
    .replace(/(20\d\d)-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)?/g,(x,y,m,d,h,i,z)=>jakarta(y,m,d,h,i,z))
    .replace(/\b20\d\d-\d\d-\d\d\b/g,x=>day(x))
    .replace(/(?:\b[Tt]he\s+)?\bT-(?:INDO|GLOBAL)-([A-Z0-9]+)-0*(\d+)\b/g,'the $1 case no. $2')
    .replace(/[;,]?\s*size_multiplier:?\s*null\b/g,'')
    .replace(/\bcard (?:INDO|GLOBAL)-([A-Z0-9]{2,6})\b/g,'card for $1').replace(/\b(?:INDO|GLOBAL)-([A-Z0-9]{2,6})\b/g,'$1')
    .replace(/\bPASS_REDUCED\b[\s,;:(—–-]*(?:at\s+|×\s*|x\s*)?(?:size_multiplier\s*[:=]?\s*)?(0\.\d+)(?:\s*[x×])?/g,(x,m)=>SIZED[Number(m)]||`approved at ${fmt(m*100,0)}% of the size`)
    .replace(/\bPASS_REDUCED\b/g,'approved at reduced size')
    .replace(/\bVERDICT\b/g,'Verdict').replace(/\b(Verdict:?)\s*(\*\*)?\s*KILL\b/g,'$1$2 rejected').replace(/\bKILL_RECOMMENDED\b/g,'rejection recommended').replace(/\b(\d+)(\s+)KILLs?\b/g,'$1$2rejected')
    .replace(/\bKILLED\b|\bKILLed\b/g,'rejected').replace(/\bKILLs\b/g,'rejections').replace(/\bKILL\b/g,'rejection')
    .replace(/\bREVISE\b/g,'sent back').replace(/\[(FATAL|MATERIAL|MINOR)([^\]]*)\]/g,(x,a,b)=>`(${a.toLowerCase()}${b.toLowerCase()})`)
    .replace(/\bANALYST_\*/g,'the analysts').replace(/\b(ANALYST_GLOBAL|ANALYST_INDO|MACRO_FX|MACRO_GLOBAL|RISK_OFFICER|PM_GLOBAL|PM_INDO)\b/g,x=>personaOf(x)||ROLE_WORD[x])
    .replace(/\bVAL_([A-Z_]+)\b/g,(x,a)=>a.replace(/_/g,' ').toLowerCase()+' method card')
    .replace(/\bIDX_PREOPEN\b/g,'South pre-open review').replace(/\bUS_PREOPEN\b/g,'North pre-open review').replace(/\bIDX_CLOSE\b/g,'South close review').replace(/\bUS_CLOSE\b/g,'North close review')
    .replace(/\bWEEKLY_DEEP\b/g,'weekly deep research').replace(/\bMONTHLY_IC\b/g,'monthly review').replace(/\bIDEATION\b/g,'idea research').replace(/\bCONSTRUCT\b/g,'case building')
    .replace(/(?<!\w)_?[A-Za-z0-9]+(?:_[A-Za-z0-9]+)+\b/g,x=>{const k=x.toLowerCase().replace(/^_/,'');return KEYWORD[k]||(KIND[k]?`“${KIND[k].toLowerCase()}”`:x===x.toUpperCase()?k.replace(/_/g,' '):x.replace(/^_/,'').replace(/_/g,' '));})
    .replace(/\b([A-Z0-9]{2,6})\.(?:JK|HK)\b/g,'$1').replace(/(^|[\s(])\.JK\b/g,'$1Jakarta')
    .replace(/\bINDO (?=rate|names|equit|banks|consumer|shares|property|domestic|macro)/g,'Indonesian ')
    .replace(/(^|\n|[.!?]\s+|\n(?:\d+\.|[-*])\s+)(\*\*)?(?:The\s+)?\b(INDO|GLOBAL)\b(?:\s+[Bb]ook)?(?=[’']s|\s[a-z])/g,(x,a,b,k)=>`${a}${b||''}The ${BOOK[k]}`)
    .replace(/([a-z,;]\s+)(?:the\s+)?\b(INDO|GLOBAL)\b(?:\s+[Bb]ook)?(?=[’']s|\s[a-z]|[,.;)])/g,(x,a,k)=>`${a}the ${BOOK[k]}`).replace(/\b(INDO|GLOBAL)\b(?:\s+[Bb]ook)?/g,(x,k)=>BOOK[k])
    .replace(/(\b(?:a|weekly|recent|own-book|pending|waiting|open|live|new|existing|no|every|each|current|one|two|three|four|five|six|seven|eight|nine|ten|\d+)|%\/yr) the (South|North) Book\b/gi,'$1 $2 Book')
    .replace(fund?/%\s*(?:of\s+)?NAV\b/g:/%\s*NAV\b/g,'% of the book').replace(/\bfund record\b/gi,'fund’s own record').replace(/\bNo null valuation\b/g,'No valuation yet').replace(/\bnull (valuation|edge)\b/g,'missing $1').replace(/\bnull\b/g,'none').replace(/\bNaN\b|\bundefined\b/g,'not known')
    .replace(/\bn\s*=\s*(\d+)\b/g,'sample of $1').replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/\s*->\s*/g,' → ')
    .replace(/(^|[\s([{*“"~≈≤≥<>=/:|])-(?=[\d$]|Rp|US)/gm,'$1−')
    .replace(/(^|\n\n|\n\d+\.\s|\n[-*]\s)((?:\*\*)?)(approved|rejected|rejection|sent back|clear|odds of|expected|gain at|loss at)\b/g,(x,a,b,c)=>a+b+Cap(c))
    .replace(/\n{3,}/g,'\n\n').replace(/\u0001(\d+)\u0002/g,(x,i)=>urls[+i]||'').trim();
}
const mem=(s,fund)=>mdx(memo(s,fund));
const flat=(s,fund)=>memo(s,fund).replace(/^#+\s.*$/gm,' ').replace(/\*\*|__|^>\s?|^[-*•]\s+/gm,'').replace(/(^|\s)\*(\S[^*]*)\*/g,'$1$2').replace(/\s+/g,' ').trim();
const cut=(s,n)=>{const t=String(s||'').trim();if(t.length<=n)return t;const c=t.slice(0,n+1),i=c.lastIndexOf(' ');return c.slice(0,i>n*.6?i:n).replace(/[\s,;:(–—-]+$/,'')+'…';};
const caseWord=s=>String(s||'').replace(/\bThe thesis\b/g,'The case').replace(/\bthe thesis’?\b/g,'the case').replace(/\bthis thesis\b/g,'this case').replace(/\bthesis\b/g,'case').replace(/(^|[\s(:])-(?=\d)/g,'$1'+MINUS);

/* ------------------------------------------------------------------ feeds: ask once, keep what arrived */
const shell=f=>{try{return f();}catch(_e){return null;}};      // the shell's own feeds, once it has loaded them
const feed=name=>{
  if(!RS.busy.has(name))RS.busy.set(name,Promise.resolve(api(name)).then(v=>{if(v===null||v===undefined)RS.busy.delete(name);return v;},()=>{RS.busy.delete(name);return null;}));
  return RS.busy.get(name);
};
async function getIndex(){
  const own=shell(()=>RI);if(own&&records(own.theses).length)return RS.index=own;
  const v=await feed('research_index');return RS.index=isRecord(v)?v:null;
}
const ledger=()=>asRecord(shell(()=>FL)||RS.fl);          // the record of forecasts: horizons, and what cash earns
async function getLedger(){if(!records(ledger().forecasts).length){const v=await feed('forecast_ledger');RS.fl=isRecord(v)?v:null;}return ledger();}
const coverage=()=>shell(()=>CI)||RS.cov;
async function getCoverage(){if(coverage())return coverage();const v=await feed('coverage_index');RS.cov=isRecord(v)?v:null;return RS.cov;}
const covOf=t=>{const c=coverage();if(!c)return null;if(RS.covMap===null||RS.covMap.from!==c){const m=new Map(records(c.rows).map(r=>[r.ticker,r]));m.from=c;RS.covMap=m;}return RS.covMap.get(t)||null;};
const hasReport=t=>{const r=covOf(t);return r&&r.published&&!r.suspended?r:null;};
const docName=f=>String(f||'').replace(/\.json$/,'');
async function loadDoc(name){
  const n=docName(name);if(!/^research_doc_[a-z0-9_-]{1,120}$/.test(n))return null;
  const v=await feed(n);if(!isRecord(v))return null;
  if(!RS.said.has(v)){RS.said.add(v);records(v.sections).forEach(x=>{if(typeof x.markdown==='string')x.markdown=RD_CODE.reduce((t,[a,b])=>t.replace(a,b),x.markdown);});}
  return v;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ------------------------------------------------------------------ a case, in the reader's terms */
const nm=x=>{const n=company(x&&x.name);if(n&&!/^[A-Z0-9]{2,6}(\.[A-Z]{2})?$/.test(n))return n;const r=covOf(x&&x.ticker);return company(r&&r.name)||code(x&&x.ticker)||'Unnamed company';};
const actorOf=stage=>{const n=new Map();records(RS.index&&RS.index.theses).forEach(t=>asArray(t.stages).forEach(s=>{if(asArray(s)[0]===stage&&s[1])n.set(s[1],(n.get(s[1])||0)+1);}));return [...n].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||'';};
const personaOf=role=>shell(()=>persona(role))||(role==='JUDGE'?actorOf('judged'):role==='BEAR'?actorOf('attacked'):'');
const theJudge=()=>personaOf('JUDGE')||'the Judge',theBear=()=>personaOf('BEAR')||'the Bear';
const analystOf=b=>shell(()=>persona('ANALYST_'+b))||(records(RS.index&&RS.index.theses).filter(t=>t.book===b).map(t=>asArray(asArray(t.stages)[0])[1]).find(Boolean))||'The analyst';
const pmOf=b=>shell(()=>persona('PM_'+b))||'the portfolio manager';
const Cap=s=>{const t=String(s||'');return t?t[0].toUpperCase()+t.slice(1):'';};
const yes=t=>String(t&&t.verdict||'').startsWith('PASS');
const held=t=>!!t&&t.status==='live'&&yes(t)&&(shell(()=>H.INDO||H.GLOBAL)?heldSet().has(t.ticker):true);
const stateOf=t=>!yes(t)?'':held(t)?'held':t.status==='withdrawn'?'withdrawn':({staged:'ordered',waiting:'waiting',blocked:'blocked','taken back':'back'}[t.entry_state])||'none';
const stateWord=s=>s==='held'?'Held':s==='ordered'?ENTRY.staged:s==='waiting'?ENTRY.waiting:s==='blocked'?ENTRY.blocked:s==='back'?ENTRY['taken back']:s==='none'?ENTRY['not staged']:s==='withdrawn'?'Withdrawn before a purchase':'';
const RULING=/^(judged|killed|verdict_stamped|judge_restamp)$/;
const lastRuling=t=>{const s=asArray(t&&t.stages).map(asArray),j=personaOf('JUDGE');for(let i=s.length-1;i>=0;i--)if(RULING.test(s[i][0])||(j&&s[i][0]==='revision'&&s[i][1]===j))return s[i];return null;};
const ruledAt=t=>{const r=lastRuling(t);return String((r&&r[2])||(t&&(t.judged||t.drafted))||'');};
const ccyOf=t=>/\.HK$/.test(String(t&&t.ticker))?'HKD':bookCcy(t&&t.book);
const cash=(v,ccy)=>!validNumber(v)?'—':ccy==='HKD'?'HK$'+fmt(v,2):money(v,ccy);          // a share price with its currency
const px=(v,t)=>cash(v,ccyOf(t));
const stopFor=t=>{const s=stopOf(t);return s;};
const caseHref=id=>'#research/thesis/'+encodeURIComponent(id),stockHref=t=>'#research/stock/'+encodeURIComponent(t),reportHref=t=>'#coverage/report/'+encodeURIComponent(t),docHref=d=>'#research/doc/'+encodeURIComponent(docName(d).replace(/^research_doc_/,''));
const paysTo=t=>validNumber(t.entry)?t.entry*(1+(validNumber(t.max_chase_pct)&&Number(t.max_chase_pct)>0?t.max_chase_pct/100:0)):null;      // the most the fund pays: the buying price and what an order may go above it
const gapTo=t=>{const p=paysTo(t);return p!=null&&validNumber(t.price)&&t.price>0?(p/t.price-1)*100:null;};      // what the price must do before the fund can buy
const pts=(x,d=1)=>signed(x,d,' points');
const years=y=>!validNumber(y)?'':Number(y)<1?plural(Math.round(y*12),'month'):Number(y)===1?'1 year':`${String(Number(Number(y).toFixed(1)))} years`;
const pc0=x=>validNumber(x)?`${fmt(x*100,0)}%`:'—';
const why=t=>caseWord(t&&(REASON[t.kill_reason]||t.kill_reason)||'');
const daysSince=d=>{const ms=dayMs(d);return ms==null?null:Math.max(0,Math.round((Date.now()+7*36e5-ms)/864e5));};
const median=a=>{const s=a.slice().sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):null;};
const weekish=d=>d==null?'':d<14?plural(d,'day'):d<70?plural(Math.round(d/7),'week'):plural(Math.round(d/30.4),'month');

/* what the reader needs first: the ruling and its consequence in one sentence */
const moved=(x,d=1)=>{const r=Number(Number(x).toFixed(d));return r>0?`risen ${fmt(r,d)}%`:r<0?`fallen ${fmt(-r,d)}%`:'not moved';};
const sinceWords=k=>{if(!k||!validNumber(k.move_pct))return'';
  const b=validNumber(k.bench_pct),r=b?Number(Number(k.rel_pct).toFixed(1)):null;
  return `Since ${day(k.killed)} the share has ${moved(k.move_pct)}${b?` and its benchmark has ${moved(k.bench_pct)}`:''}`+(r==null?'.':r===0?', so the no has made no difference so far.':r<0?', so the no has been right so far.':', so the no has been wrong so far.');};

/* ------------------------------------------------------------------ the sections of a case, in a reader's order */
const GROUPS=[['attack',/bear attack|re-?attack/i],['ruling',/^judge|verdict/i],['answer',/^revis(ion|ed)/i],
  ['size',/^(risk|pm |pm$|sizing|entry re-test|ev rebase|currency)/i],
  ['idea',/variant perception|new evidence|revisit|idea-card|edge taxonomy$/i],
  ['worry',/disconfirming|pre-?mortem|earnings.quality/i],
  ['value',/bottom-up|valuation|base.rate|ev math|ev_math|\bev\b|levels|market state|phase 2 market|optionality|house coverage|symmetry|entry, ev|output contract/i],
  ['trade',/microstructure|liquidity|ownership|flow|macro|chase|market data|freshness/i],['other',/./]];
const groupOf=s=>/re-?attack/i.test(String(s.detail||''))&&!/^bear/i.test(s.heading)?'attack':(GROUPS.find(g=>g[1].test(String(s.heading||'').replace(/_/g,' ')))||['other'])[0];
const NAMES=[[/^bottom-up/i,'The forecast, built from the accounts'],[/^variant perception/i,'What the market may be missing'],[/^disconfirming/i,'Facts that speak against it'],[/^pre-?mortem/i,'How it could go wrong'],[/^priors/i,'What the analyst believed before the work'],
  [/^house coverage/i,'Compared with South Research'],[/^sizing (input|& liq)/i,'What it means for the size'],[/earnings.quality/i,'Are the profits real'],[/^new evidence/i,'What is new since the last case'],[/^idea-card/i,'Questions from the idea card'],
  [/^revisit/i,'What changed since the last case'],[/base.rate/i,'How often such ideas work'],[/^edge taxonomy/i,'Where the edge comes from'],[/^currency/i,'Currency and edge'],[/chase/i,'The risk of chasing the price'],[/^entry re-test|^entry, ev/i,'Does the buying price still work'],
  [/^ev rebase/i,'The sums at the Judge’s price'],[/^output contract/i,'What the case commits to'],[/^freshness/i,'Are the facts still current'],[/^optionality/i,'Extra upside not counted'],[/^(phase.2 )?market (data|confirmation|state)|^phase 2 market/i,'The market’s price'],[/^phase.2.*(level|valuation)|^valuation|ev math/i,'What it is worth, and the sums'],
  [/macro/i,'The macro view'],[/microstructure|liquidity|flow|ownership/i,'Who owns it and how it trades'],[/^risk/i,'The risk check'],[/^pm/i,'The portfolio manager’s decision'],[/^judge/i,'The ruling'],[/^bear attack/i,'The attack'],[/re-?attack/i,'The second attack'],[/^revis/i,'The answer']];
const headingOf=s=>{const h=String(s.heading||'').replace(/_/g,' '),f=NAMES.find(n=>n[0].test(h));return f?f[1]:Cap(memo(h).toLowerCase());};

/* the attack is a numbered list and the answer follows the same numbers: put the two side by side */
const POINT=/^(?:#{1,6}\s+)?(?:[-*•]\s+)?(?:\*\*)?\s*(?:Bear\s+)?(?:(?:Point|Pt\.?|#)\s*)?(\d{1,2})\s*(?:\*\*)?\s*(?:[.):]|[—–-]\s|(?=\s*\(?\[?\(?(?:FATAL|MATERIAL|MINOR)))\s*(.*)$/i;
const CLOSER=/^(?:#{1,6}\s|(?:\*\*)?(?:Verdict|VERDICT|Stop[- ]objecting|Price at which|Revision outcome|Process note|Net assessment|ANOMALY|Session close|BEAR RE-ATTACK|Re-attack|No coherent|ev_math|stage_log)\b)/;
function pointsOf(text){
  const out=[];let cur=null,gap=false;
  for(const raw of String(text||'').replace(/\r/g,'').replace(/`/g,'').split('\n')){
    const line=raw.trim();if(!line){gap=true;continue;}
    const m=/^\s{2,}/.test(raw)&&cur?null:POINT.exec(line);
    if(m&&(!cur||Number(m[1])>cur.n)&&Number(m[1])<=(cur?cur.n+4:3)){gap=false;cur={n:Number(m[1]),at:[],body:(/^(?:#{1,6}\s+)?(?:[-*•]\s+)?\*\*/.test(line)&&!/^\*\*/.test(m[2])?'**':'')+m[2]};out.push(cur);continue;}
    if(CLOSER.test(line)){cur=null;continue;}
    if(cur){                              // where a bullet or, after the bullets, a new paragraph starts
      const li=/^[-*•]\s+\S/.test(line);if(li||gap&&cur.at.length)cur.at.push([line.replace(/\s+/g,' ').slice(0,36),li]);
      cur.body+=' '+line;}
    gap=false;
  }
  return out.map(p=>{
    const sev=(/\b(FATAL|MATERIAL|MINOR)\b/.exec(p.body)||[])[1]||'';
    let b=p.body.replace(/\(?\[\s*(?:FATAL|MATERIAL|MINOR)[^\]]*\]\)?:?/g,' ').replace(/\s+/g,' ').trim(),title='';
    const t=/^\*\*\s*([^*]{3,140}?)\s*\*\*[:.]?\s*(.*)$/.exec(b)||/^\*([^*]{3,90}?)\*[:.]?\s*(.*)$/.exec(b);
    if(t){title=t[1];b=t[2];}else{b=b.replace(/^\*\*\s*/,'');const u=/^([^.:]{3,70})[.:]\s+(.{12,})$/.exec(b);if(u){title=u[1];b=u[2];}}
    title=title.replace(/[\s:.,;—–-]+$/,'').replace(/^[\s:.,;—–-]+/,'');
    return{n:p.n,at:p.at,sev:sev.toLowerCase(),title,body:b.replace(/^[\s:.—–-]+/,'')};
  });
}
const HOUSE=/^(?:\d+\.\s*)?(?:anti-?gaming|stop[- ]objecting|verdict|grad(?:e|ing)|fact-?check(?: clean)?|facts?$|process|pipeline|session)/i;
const ROUND=/^(?:#{1,6}\s*)?(?:\*\*)?\s*(?:BEAR\s+|Bear\s+)?[Rr][Ee]-?\s?[Aa][Tt][Tt][Aa][Cc][Kk]\b/;
function split(text){                    // one attack text can hold the later rounds under a heading of their own
  const out=[''];for(const l of String(text||'').split('\n')){if(ROUND.test(l.trim())&&out[out.length-1].trim().length>40)out.push('');out[out.length-1]+=l+'\n';}return out;
}
function howAnswered(p){
  const s=(p.title+' '+p.body).slice(0,170),no=s.search(/\b(?:held|holds?|rebut\w*|reject\w*|refut\w*|disput\w*|defend\w*|disagree\w*|not conceded|no change|stands?)\b/i),ok=s.search(/\b(?:conced\w*|accept\w*|agreed?|granted|correct(?:ed)?|fair)\b/i);
  if(/\b(?:part(?:ly|ially)|in part|half[- ]conced\w*)\b|\bpart-/i.test(s))return'part';
  if(ok>=0&&no>=0)return'part';
  return ok>=0?'yes':no>=0?'no':'';
}
function roundsOf(sections){
  const att=[],ans=[];
  records(sections).forEach(s=>{const g=groupOf(s);if(g==='attack')split(s.markdown).forEach(x=>att.push(x));else if(g==='answer')split(s.markdown).forEach((x,i)=>(i?att:ans).push(x));});
  return att.map((a,i)=>{const A=pointsOf(a),B=new Map(pointsOf(ans[i]||'').map(p=>[p.n,p]));
    return{points:A.filter(p=>!HOUSE.test(p.title)&&(p.title||p.body.length>20)).map(p=>{const r=B.get(p.n);return{...p,reply:r||null,how:r?howAnswered(r):''};}),answered:B.size};}).filter(r=>r.points.length>=2);
}

/* the expected value: older cases count the dividends in both outcomes, newer ones only when the case works */
function sums(ev){
  const n=k=>validNumber(ev[k])?Number(ev[k]):null,pu=n('p_up'),pd=n('p_down'),u=n('up_pct'),d=n('down_pct'),c=n('carry_pct')||0,f=n('fee_tax_drag_pct')||0,x=n('expected_pct');
  if(pu==null||u==null||d==null)return null;
  const q=pd==null?1-pu:pd,both=pu*u+q*d+c-f,once=pu*(u+c)+q*d-f,useBoth=x==null?false:Math.abs(both-x)<Math.abs(once-x);
  const calc=useBoth?both:once;return{pu,pd:q,u,d,c,f,x:x==null?calc:x,both:useBoth,calc,gap:x==null?0:x-calc,stated:x!=null};
}

/* ------------------------------------------------------------------ this section's own styles: tokens only */
const CSS=`
.rs-lead{font-size:16px;line-height:1.5;color:var(--ink);max-width:62ch}
.rs-act{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.rs-face{display:flex;gap:12px;align-items:flex-start}
.rs-more{margin:12px 16px 16px}
.rs-link{background:none;border:0;padding:0;color:var(--link);text-decoration:underline;text-underline-offset:2px;cursor:pointer;font-size:13px}
.rs-dim{color:var(--muted)}
.rs-nw{white-space:nowrap}
/* the funnel: three bars on one scale, each part a link */
.rs-fun{display:grid;grid-template-columns:148px minmax(0,1fr);gap:0 16px;align-items:center}
.rs-fun .fl b{display:block;font:600 23px/1.2 var(--cond)}.rs-fun .fl span{font-size:12.5px;color:var(--muted)}
.rs-bar{display:flex;gap:2px;height:44px}
.rs-bar a,.rs-key i{box-sizing:border-box;border:1px solid var(--dim)}
.rs-bar a{display:flex;align-items:center;gap:6px;min-width:4px;padding:0 10px;font-size:13px;color:var(--ink);text-decoration:none;white-space:nowrap;overflow:hidden}
.rs-bar a:hover{border-color:var(--ink)}.rs-bar a b{font:600 15px var(--cond)}
.rs-bar .go,.rs-key .go{background:color-mix(in srgb,var(--agent-mark) 34%,transparent);border-color:var(--agent-mark)}
.rs-bar .on,.rs-key .on{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--agent-mark) 34%,transparent) 0 4px,transparent 4px 8px);border-color:var(--agent-mark)}
.rs-bar .wt,.rs-key .wt{border-color:var(--agent-mark)}
.rs-key{display:flex;flex-wrap:wrap;gap:5px 18px;font-size:13px;margin:8px 0 0}
.rs-key a{color:var(--ink2);text-decoration:none;display:inline-flex;align-items:center;gap:7px;min-height:24px}.rs-key a:hover{text-decoration:underline}
.rs-key i{display:inline-block;width:16px;height:10px;border-radius:1px}
.rs-h{font-size:15px}
.rs-join{height:18px}.rs-join i{display:block;height:18px;background:color-mix(in srgb,var(--agent-mark) 13%,transparent)}
.rs-gapline{position:relative;min-height:26px}.rs-gapline .rs-join{height:26px}.rs-gapline .rs-join i{height:26px}
.rs-low{position:absolute;top:3px;font-size:12.5px;color:var(--ink2);text-decoration:none;white-space:nowrap;z-index:1}.rs-low:hover{text-decoration:underline}
.rs-fun .fl{text-decoration:none;color:inherit;align-self:start;padding-top:1px}.rs-fun .fl:hover span{text-decoration:underline}
.rs-kill{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(300px,1fr)}.rs-kill .rs-plot{padding:16px 18px 12px}.rs-kside{border-left:1px solid var(--hair2);padding:16px 20px 16px;display:grid;gap:14px;align-content:start}.rs-kside p{color:var(--ink2);max-width:62ch}
.rs-tight th,.rs-tight td{padding-top:5px;padding-bottom:5px}
.rs-pair{display:flex;gap:4px;flex:none}.rs-agent{color:var(--agent)}.rs-mac{display:grid;gap:11px}.rs-mac p{color:var(--ink2);max-width:62ch}.rs-mac .voice{color:var(--agent)}
.rs-quote{color:var(--ink2);margin-top:3px}
.rs-new .lt b{color:var(--ink)}.rs-why{display:block;font-size:13.5px;color:var(--ink2)}.rs-r{display:flex;flex-direction:column;align-items:flex-end;flex:none}
/* rejected shares against their benchmark */
.rs-plot{position:relative}
.rs-plot svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--cond)}
.rs-plot text{fill:var(--muted);font-size:12.5px}.rs-plot text.k{fill:var(--ink2);font-size:13px}.rs-plot text.s{fill:var(--ink);font-size:13px;font-weight:600}
.rs-plot a:focus-visible{outline:none}.rs-plot a:hover .d,.rs-plot a:focus-visible .d{stroke:var(--ink);stroke-width:2.5}
.rs-plot .d{stroke:var(--panel);stroke-width:1.5;cursor:pointer}
.rs-tip{white-space:normal;width:max-content;max-width:min(260px,80vw)}
.rs-score{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 14px;align-items:baseline}
.rs-score b{font:600 30px/1.15 var(--cond);text-align:right}.rs-score span{color:var(--ink2)}
/* how far a price has to fall */
.rs-gap{display:flex;align-items:center;gap:8px;min-width:120px}.rs-gap i{display:block;height:8px;background:var(--south-mark);min-width:1px}.rs-gap.n i{background:var(--north-mark)}
/* tables */
.rs-t th button{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer;white-space:nowrap}.rs-t th button:hover{color:var(--ink)}
.rs-t th[aria-sort=ascending] button,.rs-t th[aria-sort=descending] button{color:var(--ink);font-weight:600}
.rs-t th[aria-sort=ascending] button::after{content:"\\2009▴"}.rs-t th[aria-sort=descending] button::after{content:"\\2009▾"}
.rs-t .verdict{white-space:nowrap}
.rs-t td .nm a{color:inherit}
.rs-count{display:flex;gap:6px 16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:11px 16px;border-bottom:1px solid var(--hair2);color:var(--ink2);font-size:13.5px}
.rs-kinds{display:grid;grid-template-columns:minmax(200px,auto) minmax(0,1fr) auto;gap:9px 18px;align-items:center}
.rs-kinds a{color:inherit}.rs-dots{display:flex;flex-wrap:wrap;gap:4px}.rs-dots a{display:block;line-height:0;border-radius:50%}.rs-dots .mk{margin:0}
/* one case, reading view */
.rs-top{display:flex;justify-content:space-between;align-items:center;gap:10px 16px;flex-wrap:wrap;margin:20px 0 10px;font-size:13px}
.rs-hero{display:grid;grid-template-columns:72px minmax(0,1fr);gap:0 18px;margin:10px 0 6px;align-items:start}
.rs-hero h1{font-size:30px;letter-spacing:-.01em}.rs-hero h1 span{font-weight:400;color:var(--muted);font-size:18px;letter-spacing:0;margin-left:4px}
.rs-hero .r{font:italic 22px/1.35 var(--voice);color:var(--agent);margin-top:2px}.rs-hero .r.no{color:var(--ink)}
.rs-hero p{max-width:74ch;color:var(--ink2);margin-top:6px}.rs-hero p.w{color:var(--ink);font-size:16px;line-height:1.5}
.rs-lev{margin:16px 0 0;border-top:1px solid var(--hair);border-bottom:1px solid var(--hair);padding:12px 0 10px}
.rs-lev svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--cond)}
.rs-lev text{fill:var(--muted);font-size:12.5px}.rs-lev text.v{fill:var(--ink);font-size:15px;font-weight:600}
.rs-crew{display:flex;flex-wrap:wrap;gap:14px 0;margin:18px 0 0;padding:0;list-style:none}
.rs-crew li{display:flex;gap:9px;align-items:flex-start;padding-right:26px;position:relative;font-size:13px;line-height:1.4}
.rs-crew li:not(:last-child)::after{content:"";position:absolute;right:8px;top:18px;width:10px;height:1px;background:var(--dim)}
.rs-crew b{display:block;font-size:14px}.rs-crew .t{color:var(--muted);display:block}
.rs-read{display:grid;grid-template-columns:minmax(0,1fr) 336px;gap:40px;margin-top:28px;align-items:start}
.rs-side{display:grid;gap:20px;position:sticky;top:104px}
.rs-toc{list-style:none;margin:0;padding:0;font-size:13.5px}.rs-toc a{display:block;color:var(--ink2);text-decoration:none;padding:5px 0 5px 12px;border-left:2px solid var(--hair)}.rs-toc a:hover{color:var(--ink);border-left-color:var(--dim)}
.rs-sec{padding:0 0 30px;scroll-margin-top:110px}.rs-sec+.rs-sec{border-top:1px solid var(--hair);padding-top:24px}
.rs-sec>h2{font-size:21px;letter-spacing:-.008em;margin-bottom:4px}
.rs-by{display:flex;gap:10px;align-items:center;color:var(--muted);font-size:13px;margin:4px 0 10px}
.rs-say{font-family:var(--voice);font-size:16px;line-height:1.62;color:var(--ink2);max-width:74ch}
.rs-say.rbody h4,.rs-say.rbody h5,.rs-say.rbody h6{font-family:var(--font)}
.rs-say .mdt{font-family:var(--cond);font-size:13.5px}
.rs-d{border-top:1px solid var(--hair2)}.rs-d:last-child{border-bottom:1px solid var(--hair2)}
.rs-d>summary{cursor:pointer;padding:10px 0;list-style:none;display:grid;grid-template-columns:14px minmax(0,1fr);gap:0 8px;align-items:baseline}
.rs-d>summary::-webkit-details-marker{display:none}.rs-d>summary::before{content:"+";font:600 16px/1 var(--cond);color:var(--link)}.rs-d[open]>summary::before{content:"\\2212"}
.rs-d>summary b{font-weight:600}.rs-d>summary span{color:var(--muted);font-size:13px;display:block}.rs-d[open]>summary span{display:none}
.rs-d>summary:hover b{text-decoration:underline;text-underline-offset:2px}
.rs-d>div{padding:0 0 14px 22px}
.rs-pts td{padding-top:9px;padding-bottom:9px}.rs-pts .n{color:var(--muted);width:24px}.rs-pts p{max-width:62ch}
.rs-pts .h{white-space:nowrap}.rs-pts .h b{font-family:var(--voice);font-style:italic;font-weight:400;color:var(--agent);font-size:15px}
.rs-sum td:last-child{white-space:nowrap}.rs-sum tr.tot td{border-top:1px solid var(--dim);font-weight:600}
.rs-val svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--cond)}.rs-val text{fill:var(--muted);font-size:12.5px}.rs-val text.v{fill:var(--ink);font-size:14px;font-weight:600}
.rs-model td.f,.rs-model th.f{background:color-mix(in srgb,var(--panel2) 70%,transparent)}.rs-model .g td{color:var(--muted);font-size:13px;padding-top:0}.rs-model tr.b td{border-bottom:none;padding-bottom:1px}
.rs-exit{list-style:none;margin:0;padding:0}.rs-exit li{padding:8px 0;border-bottom:1px solid var(--hair2)}.rs-exit li:last-child{border-bottom:none}.rs-exit span{display:block;color:var(--muted);font-size:13px}
/* memos and lists */
.rs-doc{padding:18px 22px 24px}.rs-doc h1,.rs-doc h2.t{font-size:24px;letter-spacing:-.01em}.rs-doc .rbody .mdt{font-family:var(--cond)}
.rs-doc .rbody{max-width:76ch}.rs-doc .rbody h3{font-size:16px;margin-top:22px}
.rs-two{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:40px;align-items:start}
.rs-memo{display:grid;grid-template-columns:240px minmax(0,1fr);gap:40px;align-items:start}.rs-memo .rs-toc{position:sticky;top:110px}
.rs-reg{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 18px;align-items:start;margin:4px 0 0}
.rs-reg .f{display:flex;gap:6px}.rs-reg .q{font:italic 24px/1.35 var(--voice);color:var(--agent)}
.rs-wrap{overflow-wrap:anywhere}
/* the paper view: shared parts keep the light theme's values on white paper */
#view-research .a4{--ink:#08222D;--ink2:#24434F;--muted:#48636F;--dim:#566F7B;--panel:#FFFFFF;--panel2:#F1F6F8;--panel3:#F1F6F8;--hair:#BFD0D8;--hair2:#DDE7EB;--up:#0A7345;--down:#B93224;--agent:#A01F6B;--agent-mark:#A01F6B;--link:#0F5C99;--south-mark:#C27A0A;--north-mark:#1565A8;--south:#8F5600;--north:#1565A8;--warn:#96480A}
#view-research .a4 .rs-lev{margin:0 0 4mm;padding:2mm 0}
#view-research .a4 .rs-say{font:9.5pt/1.52 "Helvetica Neue",Arial,sans-serif;color:var(--ink);max-width:none}
#view-research .a4 .rbody{color:#14171C;max-width:none}
#view-research .a4 .rs-crew{margin:0 0 4mm;gap:2mm 0}#view-research .a4 .rs-crew li{font-size:7.8pt}#view-research .a4 .rs-crew b{font-size:8.4pt}
#view-research .a4 .rs-pts p{font-size:8.4pt;line-height:1.45;margin:0;text-align:left}
#view-research .a4 .rs-pts td{white-space:normal}#view-research .a4 .rs-pts .h{white-space:nowrap}
@media (max-width:1100px){.rs-kill{grid-template-columns:1fr}.rs-kside{border-left:0;border-top:1px solid var(--hair2)}.rs-read{grid-template-columns:1fr;gap:8px}.rs-side{position:static;grid-template-columns:1fr 1fr;order:2}.rs-side .toc{display:none}.rs-two,.rs-memo{grid-template-columns:1fr;gap:18px}.rs-memo .rs-toc{position:static}}
@media (max-width:760px){
  .rs-fun{grid-template-columns:1fr;gap:4px}.rs-fun .fl{display:flex;gap:8px;align-items:baseline;margin-top:14px}.rs-fun .fl span{font-size:14px}.rs-join{display:none}.rs-bar{height:26px}.rs-bar a{padding:0;font-size:0;gap:0}.rs-bar a b{display:none}.rs-key a{min-height:32px}
  .rs-hero{grid-template-columns:48px minmax(0,1fr);gap:0 12px}.rs-hero h1{font-size:26px}.rs-hero .r{font-size:19px}
  .rs-side{grid-template-columns:1fr}.rs-crew{flex-direction:column;gap:10px}.rs-crew li::after{display:none}
  .rs-kinds{grid-template-columns:minmax(0,1fr) auto;gap:4px 14px}.rs-kinds .rs-dots{grid-column:1/-1;margin-bottom:8px}
  .rs-doc{padding:14px 16px 18px}.rs-reg{grid-template-columns:1fr;gap:10px}.rs-reg .q{font-size:20px}
  .rs-pts,.rs-pts tbody,.rs-pts tr,.rs-pts td{display:block}.rs-pts thead{display:none}.rs-pts td{border:0;padding:0 0 4px!important}.rs-pts tr{padding:10px 0;border-bottom:1px solid var(--hair2)}.rs-pts .n{display:none}
  .rs-d>div{padding-left:0}.rs-t th button{min-height:32px}
}
`;
function styles(){if(!PAGE||PAGE.getElementById('rs-style'))return;const s=PAGE.createElement('style');s.id='rs-style';s.textContent=CSS+CSS_READ;PAGE.head.insertBefore(s,PAGE.getElementById('a4-style'));}   // the paper's own rules stay last, whatever was opened first   // CSS_READ: the reading pages, part5

/* ------------------------------------------------------------------ the frame every page of the section shares */
const view=()=>PAGE.getElementById('view-research');
const TABS=[['','Overview'],['theses','Cases'],['ideas','Ideas'],['macro','Macro view'],['reports','Reports and memos'],['coverage','Names studied']];
const tabs=on=>`<nav class="rnav" aria-label="Research pages">${TABS.map(([k,l])=>`<a href="#research${k?'/'+k:''}"${k===on?' class="on" aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
const frame=(on,title,lead,body)=>`<div class="pagehead"><div><h1>${esc(title)}</h1><p id="rsLead">${esc(lead)}</p></div></div>${tabs(on)}<div id="rsBody">${body}</div>`;
const wait=t=>`<div class="empty" role="status">${esc(t)}</div>`;
const NOFEED='The research records cannot be read right now. This page fills in once they load again, so please try later.';
const inside=q=>{const v=view();return v?v.querySelector(q):null;};
const panel=(title,body,aux,note)=>`<section class="panel"><div class="ptitle"><h2 class="rs-h">${esc(title)}</h2>${aux?`<span class="aux">${aux}</span>`:''}</div>${body}${note?`<p class="pnote">${note}</p>`:''}</section>`;

/* ------------------------------------------------------------------ overview */
function funnel(ix){
  const ideas=records(ix.ideas),th=records(ix.theses),ap=th.filter(yes),is=(a,k,v)=>a.filter(x=>x[k]===v).length,st=s=>ap.filter(t=>stateOf(t)===s).length;
  const rows=[[ideas.length,plural(ideas.length,'idea card').replace(/^\S+ /,''),'#research/ideas',[['go',IDEA.PROMOTED,is(ideas,'verdict','PROMOTED'),'PROMOTED'],['on','Next in line',is(ideas,'verdict','ADVANCE'),'ADVANCE'],['wt',IDEA.WATCH,is(ideas,'verdict','WATCH'),'WATCH'],['no',IDEA.DISCARD,is(ideas,'verdict','DISCARD'),'DISCARD']].map(p=>[p[0],p[1],p[2],'#research/ideas?state='+p[3]])],
    [th.length,th.length===1?'case written':'cases written','#research/theses',[['go','Approved',ap.length,'PASS'],['on','Sent back',is(th,'verdict','REVISE'),'REVISE'],['no','Rejected',is(th,'verdict','KILL'),'KILL'],['wt','Not ruled on yet',th.filter(t=>!t.verdict).length,'NONE']].map(p=>[p[0],p[1],p[2],'#research/theses?ruling='+p[3]])],
    [ap.length,'approved','#research/theses?ruling=PASS',[['go','Held',st('held'),'HELD'],['on','Order placed',st('ordered'),'ORDERED'],['wt','No order yet',st('waiting')+st('none')+st('blocked')+st('back'),'WAITING'],['no','Withdrawn',st('withdrawn'),'WITHDRAWN']].map(p=>[p[0],p[1],p[2],'#research/theses?ruling='+p[3]])]];
  const top=Math.max(1,...rows.map(r=>r[0]));
  return W=>{
    const wide=W>=700,unit=(wide?W-164:W)/top,w=n=>Math.max(3,n*unit-2).toFixed(1);
    return `<div class="rs-fun">${rows.map(([n,label,href,parts],k)=>{
      const real=parts.filter(p=>p[2]>0),fits=p=>wide&&p[2]*unit>p[1].length*6.6+52,low=real.filter(p=>!fits(p)),many=wide&&low.length>1,beside=many&&n*unit+real.reduce((t,p)=>t+p[1].length*7+58,20)<W-164;let x=0,below='';
      const bar=real.map(p=>{const at=x;x+=p[2]*unit;if(wide&&!many&&!fits(p))below+=`<a class="rs-low" style="left:${at.toFixed(1)}px" href="${p[3]}">${esc(p[1])} ${fmt0(p[2])}</a>`;const say=fits(p)&&!many;
        return `<a class="${p[0]}" style="width:${w(p[2])}px" href="${p[3]}" aria-label="${esc(p[1])}: ${fmt0(p[2])}"${say?'':' tabindex="-1"'}>${say?`<b>${fmt0(p[2])}</b>${esc(p[1])}`:''}</a>`;}).join('');
      const key=`<div class="rs-key">${real.map(p=>`<a href="${p[3]}"><i class="${p[0]}"></i>${esc(p[1])} ${fmt0(p[2])}</a>`).join('')}</div>`,next=rows[k+1]&&k===1?`<div class="rs-join"><i style="width:${w(rows[k+1][0])}px"></i></div>`:'<div class="rs-join"></div>';
      return `<a class="fl" href="${href}"><b>${fmt0(n)}</b><span>${esc(label)}</span></a><div>${beside?`<div class="rs-o-row"><div class="rs-bar">${bar}</div>${key}</div>`:`<div class="rs-bar">${bar}</div>${many?key:''}`}${wide?`<div class="rs-gapline">${below}${k<2?next:''}</div>`:key}</div>`;}).join('')}</div>`;
  };
}

/* one dot per rejected share: how it has done against its benchmark since the ruling */
const dotName=n=>cut(String(n||'').replace(/\s*\([^)]*\)\s*$/,''),24);
function swarm(rows,W){
  const narrow=W<560,r=narrow?4.6:6.6,gap=r*2+1.4,padL=narrow?6:96,padR=narrow?8:22,head=narrow?17:16,xs=rows.map(p=>p.v),lo0=Math.min(0,...xs),hi0=Math.max(0,...xs);
  const step=niceStep((hi0-lo0||10)/(narrow?4:7)),lo=Math.min(-step,Math.floor((lo0-.5)/step)*step),hi=Math.max(step,Math.ceil((hi0+.5)/step)*step),X=v=>padL+(v-lo)/(hi-lo)*(W-padL-padR);
  const lanes=['INDO','GLOBAL'].map(b=>{const pts=rows.filter(p=>p.book===b).sort((a,c)=>a.v-c.v),put=[];
    pts.forEach(p=>{const x=X(p.v);let y=0;for(let k=0;k<60;k++){y=(k%2?1:-1)*Math.ceil(k/2)*(gap*.52);if(put.every(q=>(q.x-x)**2+(q.y-y)**2>=gap*gap*.98))break;}put.push({x,y,p});});
    return{b,put,h:Math.max(narrow?34:56,...put.map(q=>Math.abs(q.y)+r+(narrow?8:10))),mean:pts.length>2?pts.reduce((s,p)=>s+p.v,0)/pts.length:null};}).filter(l=>l.put.length);
  const topY=narrow?22:26,hit=(a,b)=>a[0]<b[1]&&a[1]>b[0]&&a[2]<b[3]&&a[3]>b[2],busy=[];let y=topY,s='',dots='',names='';
  lanes.forEach((l,k)=>{l.top=y;l.c=y+head+l.h;l.bot=l.c+l.h;y=l.bot;
    s+=`<text x="0" y="${(l.top+(narrow?13:15)).toFixed(1)}" class="k">${esc(bookName(l.b))}</text>`;busy.push([0,74,l.top,l.top+19]);
    if(k<lanes.length-1)s+=`<line x1="${narrow?0:padL}" x2="${W-padR}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--hair2)"/>`;
    l.put.forEach(q=>{busy.push([q.x-r-1,q.x+r+1,l.c+q.y-r-1,l.c+q.y+r+1]);dots+=`<a href="${caseHref(q.p.id)}" data-i="${q.p.i}" aria-label="${esc(q.p.label)}"><circle class="d" cx="${q.x.toFixed(1)}" cy="${(l.c+q.y).toFixed(1)}" r="${r}" fill="var(--${l.b==='GLOBAL'?'north':'south'}-mark)"/></a>`;});
    if(l.mean!=null){const x=X(l.mean),t=`Average ${signed(l.mean,1)}`,wt=t.length*6.1,right=l.mean<0&&x-8-wt>78?false:x+8+wt<W-padR,z=X(0),tx=!right?x-6:z>x&&z<x+10+wt?z+6:x+6;busy.push([x-1,x+1,l.top,l.bot],right?[tx-3,tx+wt+2,l.top,l.top+18]:[x-8-wt,x-3,l.top,l.top+18]);
      s+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${(l.top+3).toFixed(1)}" y2="${(l.bot-4).toFixed(1)}" stroke="var(--ink2)" stroke-dasharray="3 3"/><text x="${tx.toFixed(1)}" y="${(l.top+14).toFixed(1)}"${right?'':' text-anchor="end"'} class="k">${esc(t)}</text>`;}});
  const bot=y+4;busy.push([X(0)-1,X(0)+1,topY,bot]);const dec=Math.min(3,(String(Number(step.toPrecision(3))).split('.')[1]||'').length);let ax='';for(let v=lo;v<=hi+step*.01;v+=step){const q=Math.abs(v)<step*.01?0:v;ax+=`<line x1="${X(q).toFixed(1)}" x2="${X(q).toFixed(1)}" y1="${topY}" y2="${bot}" stroke="var(--${q===0?'dim':'hair2'})"${q===0?' stroke-width="1.5"':''}/><text x="${X(q).toFixed(1)}" y="${bot+16}" text-anchor="middle">${esc(signed(q,dec))}</text>`;}
  if(!narrow){                           // the shares at both ends get their names, where a name fits and no other dot stands nearer to it
    const all=lanes.flatMap(l=>l.put.map(q=>({x:q.x,y:l.c+q.y,p:q.p,l}))).sort((a,b)=>a.p.v-b.p.v),n=all.length,ends=[];
    for(let k=0;k<3;k++){if(n-1-k>k&&all[n-1-k].p.v>0)ends.push(all[n-1-k]);if(k<n-1-k&&all[k].p.v<0)ends.push(all[k]);}
    const named=new Set();ends.forEach(q=>{const who=dotName(q.p.name);if(named.has(who))return;const up=q.y-r-5,dn=q.y+r+14,left=[q.x-r-5,q.y+4,2],right=[q.x+r+5,q.y+4,0],at=[...(q.p.v<0?[left]:[right,left]),...(q.p.v<0?[2,1,0]:[0,1,2]).flatMap(m=>[up,dn].map(yy=>[m===0?q.x-r:m===2?q.x+r:q.x,yy,m])),...[up,dn].map(yy=>q.p.v<0?[4,yy,0,1]:[W-4,yy,2,1])];   // the last two start at the edge of the drawing
      for(const t of [`${who} ${signed(q.p.v,1)}`,who]){const wt=t.length*6.2,spot=at.find(([x,yy,a,edge])=>{const x0=a===0?x:a===2?x-wt:x-wt/2,box=[x0-3,x0+wt+3,yy-11,yy+3.5];if(edge&&(x0>q.x-r||x0+wt<q.x+r))return false;
          if(x0<2||x0+wt>W-2||box[2]<q.l.top||box[3]>q.l.bot||busy.some(z=>hit(box,z)))return false;
          const side=yy===q.y+4?18:r+3;if(all.some(o=>o!==q&&o.x>x0-side&&o.x<x0+wt+side&&Math.abs(o.y-(yy-4))<r+15))return false;busy.push(box);return true;});
        if(spot){named.add(who);names+=`<text x="${spot[0].toFixed(1)}" y="${spot[1].toFixed(1)}"${spot[2]?` text-anchor="${spot[2]===2?'end':'middle'}"`:''} class="k">${esc(t)}</text>`;break;}}});}
  return `<svg viewBox="0 0 ${W} ${(bot+(narrow?36:38)).toFixed(0)}" role="group" aria-label="One dot per rejected share, placed by how far it is ahead of or behind its benchmark since the ruling">
    <text x="${(X(0)-8).toFixed(1)}" y="12" text-anchor="end" class="s">The no was right</text><text x="${(X(0)+8).toFixed(1)}" y="12" class="s">The no was wrong</text>
    ${ax}${s}${dots}${names}<text x="${((X(lo)+X(hi))/2).toFixed(1)}" y="${bot+34}" text-anchor="middle">Points behind or ahead of the benchmark since the ruling</text></svg>`;
}
function scoreRows(ix){
  const by=new Map(records(ix.theses).map(t=>[t.id,t]));
  return records(asRecord(ix.kill_scorecard).rows).filter(k=>validNumber(k.rel_pct)&&(k.book==='INDO'||k.book==='GLOBAL')).map((k,i)=>{const t=by.get(k.thesis_id)||k,name=nm(t),on=(t!==k&&ruledAt(t).slice(0,10))||k.killed;
    return{i,id:k.thesis_id,book:k.book,v:Number(k.rel_pct),name,k,on,label:`${name}, rejected ${day(on)}: share ${pct1(k.move_pct)}, benchmark ${pct1(k.bench_pct)} since. Open the case`};});
}
function tips(host,rows){                // the same read-out on hover, touch and keyboard focus
  const tip=PAGE.createElement('div');tip.className='ctip rs-tip';tip.hidden=true;host.appendChild(tip);
  const show=e=>{const a=e.target.closest&&e.target.closest('a[data-i]');if(!a){if(e.type!=='focusout')tip.hidden=true;return;}const p=rows[Number(a.dataset.i)];if(!p)return;
    tip.innerHTML=`<b>${esc(p.name)}</b><div class="muted">Rejected ${esc(day(p.on))}, ${esc(bookName(p.book))}</div><div class="r"><span>The share since</span><span>${esc(pct1(p.k.move_pct))}</span></div><div class="r"><span>Its benchmark</span><span>${esc(pct1(p.k.bench_pct))}</span></div><div class="r"><span>Difference</span><span>${esc(pts(p.v))}</span></div>`;
    tip.hidden=false;const h=host.getBoundingClientRect(),c=a.getBoundingClientRect(),w=tip.offsetWidth,x=c.left-h.left+c.width/2;
    tip.style.left=Math.max(0,Math.min(h.width-w,x-w/2))+'px';const above=c.top-h.top-tip.offsetHeight-8;tip.style.top=(above>-60?above:c.bottom-h.top+8)+'px';};
  const hide=()=>{tip.hidden=true;};
  host.addEventListener('pointerover',show);host.addEventListener('pointerleave',hide);host.addEventListener('focusin',show);host.addEventListener('focusout',hide);
}
function scoreWords(k){
  const n=Number(k.scored_rel)||0,r=Number(k.avoided_rel)||0,w=Number(k.missed_rel)||0,a=Number(k.avg_rel_pct),b=Number(k.avg_bench_pct);
  if(!n)return{head:'No rejected share can be scored yet. The first dots appear once a share and its benchmark both have a later price.',more:''};
  const head=n===1?`One rejected share can be scored so far. ${r?'It has done worse than its benchmark, so the no was right.':'It has done better than its benchmark, so the no was wrong.'}`
    :r===w?`Measured against the benchmark, saying no was right and wrong equally often: ${r===1?'once':`${r} times`} each.`
    :`Measured against the benchmark, saying no has been ${r>w?'right more often than wrong':'wrong more often than right'}: right ${plural(r,'time')} and wrong ${plural(w,'time')}.`;
  const s=Number(k.scored)||0,av=Number(k.avoided)||0,mi=Number(k.missed)||0;
  let more=s<2?'':av<=0?`In plain price terms none of the ${fmt0(s)} trades lower than on the day of the ruling.`:av>=s?`In plain price terms all ${fmt0(s)} trade lower than on the day of the ruling.`:`In plain price terms ${fmt0(av)} of ${fmt0(s)} ${av===1?'trades':'trade'} lower than on the day of the ruling and ${fmt0(mi)} ${mi===1?'does':'do'} not.`;
  if(validNumber(k.avg_bench_pct)&&s>1){const f=Number(b.toFixed(1));
    more+=f<0&&av>mi&&r<=w?` That flatters ${theJudge()}: the benchmarks fell too, by ${fmt(-f,1)}% on average over the same days.`:f===0?' The benchmarks hardly moved over the same days.':` Over the same days the benchmarks ${f<0?'fell':'rose'} ${fmt(Math.abs(f),1)}% on average.`;}
  return{head,more};
}
function scoreSide(ix,rows){
  const span={};records(ix.theses).forEach(t=>{const m=/\bover ([\d.]+) years\b/.exec(t.kill_reason||'');if(m)span[m[1]]=(span[m[1]]||0)+1;});
  const top=Object.entries(span).sort((a,b)=>b[1]-a[1])[0],far=top&&top[1]*2>rows.length?`, and most of the cases look ${years(Number(top[0]))} ahead`:'';
  const under=d=>d<14?plural(d,'day'):d<70?plural(Math.ceil(d/7),'week'):plural(Math.ceil(d/30.4),'month');   // rounded up, so that "less than" stays true
  const k=asRecord(ix.kill_scorecard),w=scoreWords(k),ages=rows.map(p=>daysSince(p.k.killed)).filter(d=>d!=null),mid=median(ages);
  const line=b=>{const a=rows.filter(p=>p.book===b);if(!a.length)return'';const r=a.filter(p=>p.v<0).length,m=a.reduce((s,p)=>s+p.v,0)/a.length;
    return `<tr><td>${bookKey(b)}${esc(bookName(b))}</td><td class="num">${fmt0(r)}</td><td class="num">${fmt0(a.length-r)}</td><td class="num">${esc(signed(m,1))}</td></tr>`;};
  return `<div class="rs-score"><b>${fmt0(k.avoided_rel)}</b><span>did worse than their benchmark, so the no was right</span><b>${fmt0(k.missed_rel)}</b><span>did as well or better, so the no was wrong</span></div>
    <table class="bare rs-tight"><thead><tr><th>Book</th><th class="num">Right</th><th class="num">Wrong</th><th class="num">Average gap, points</th></tr></thead><tbody>${line('INDO')}${line('GLOBAL')}</tbody></table>
    <p>${esc(w.more)}</p>${mid!=null&&mid<200&&rows.length>1?`<p class="rs-dim small">Half of these rulings are less than ${esc(under(Math.floor(mid)+1))} old${esc(far)}. The score can still change a lot.</p>`:''}`;
}
const newestFirst=a=>a.slice().sort((x,y)=>ruledAt(x)<ruledAt(y)?1:-1);
function waitingRows(ix){return records(ix.theses).filter(t=>yes(t)&&!held(t)&&/^(judged|live)$/.test(t.status)).map(t=>({t,g:gapTo(t)})).sort((a,b)=>(b.g==null?-1e3:b.g)-(a.g==null?-1e3:a.g));}
const inRange=g=>g!=null&&g>=-.05;
function waitingLine(w){                 // one sentence: who is at its price, how far the others are
  const back=w.filter(x=>stateOf(x.t)==='back'),rest=w.filter(x=>!back.includes(x)),near=rest.filter(x=>inRange(x.g)),far=rest.filter(x=>x.g!=null&&!inRange(x.g)),f=x=>`${fmt(-x.g,1)}%`;
  const anew=back.length?`${list(back.map(x=>nm(x.t)))} ${back.length===1?'waits':'wait'} for a new decision of the portfolio manager.`:'';
  if(!near.length&&!far.length)return anew||'No current price is on file for these shares, so the distance is not known.';
  const a=!near.length?'No share is cheap enough to buy today.':near.length>3?`${far.length?`${fmt0(near.length)} of them`:`All ${fmt0(near.length)}`} are cheap enough to buy today.`:`${list(near.map(x=>nm(x.t)))} ${near.length===1?'is':'are'} cheap enough to buy today.`;
  return a+(!far.length?'':far.length===1?` ${nm(far[0].t)} has to fall ${f(far[0])} first.`:` ${near.length?'The other':'All'} ${fmt0(far.length)} have to fall first, by ${f(far[0])}${f(far[0])===f(far[far.length-1])?' each':` to ${f(far[far.length-1])}`}.`)+(anew?' '+anew:'');
}
function waitingTable(ix){
  const w=waitingRows(ix),th=records(ix.theses);
  if(!w.length)return`<div class="empty">${th.some(yes)?'Every approved case has been bought.':'No case has been approved yet.'} The next ones appear here after a ruling.</div>`;
  const far=Math.max(1,...w.map(x=>Math.abs(Math.min(0,x.g||0)))),state=(t,small)=>(small&&stateOf(t)==='ordered'?'Order placed':stateWord(stateOf(t)))+(th.some(x=>x!==t&&x.ticker===t.ticker&&x.book===t.book&&held(x))?', already held':'');
  return `<p class="rs-l-line">${esc(waitingLine(w))} “Pays at most” is the buying price in the case plus the few percent an order may go above it.</p><table class="rs-o-wait"><thead><tr><th>Company</th><th class="num hide-s">Price now</th><th class="num">Pays at most</th><th>Must fall</th><th class="hide-s">State</th></tr></thead><tbody>${w.map(({t,g})=>
    `<tr><td><span class="nm">${bookKey(t.book)}<a href="${caseHref(t.id)}">${esc(nm(t))}</a> <span class="muted">${esc(code(t.ticker))}</span></span><span class="sub1 show-s">${esc(state(t,true))}</span></td><td class="num hide-s">${esc(px(t.price,t))}</td><td class="num">${esc(px(paysTo(t),t))}</td>
      <td><span class="rs-gap${t.book==='GLOBAL'?' n':''}">${g==null?'—':inRange(g)?'Already there':`<i style="width:${(Math.abs(g)/far*62).toFixed(1)}%"></i><span class="num">${esc(fmt(-g,1))}%</span>`}</span></td><td class="hide-s">${esc(state(t))}</td></tr>`).join('')}</tbody></table>`;
}
const caseLine=t=>`<a class="lrow rs-new" href="${caseHref(t.id)}"><span class="lt">${bookKey(t.book)}<b>${esc(nm(t))}</b> <span class="muted">${esc(code(t.ticker))}</span><span class="rs-why">${esc(yes(t)?`Buy at ${px(t.entry,t)}, target ${px(t.target,t)}. ${stateWord(stateOf(t))}.`:lsWhy(t))}</span></span><span class="rs-r">${verdictTag(t.verdict,t.size_multiplier)}<span class="lm">${esc(dayShort(ruledAt(t)))}</span></span></a>`;
const REGIME={balance_of_payments_pressure:'More money is leaving Indonesia than coming in, which weighs on the rupiah and on shares that depend on low interest rates.'};
const areaWords=s=>scopeWords(s).replace(/\bIndonesian rate-sensitive\b/i,'Indonesian shares that depend on interest rates').replace(/\bbanks NIM\b/,'bank margins').replace(/\bconsumer discretionary\b/,'consumer spending').replace(/\bIndonesian supply-discipline names\b/,'Indonesian companies that gain from limited supply').replace(/^Oil-import beneficiaries\b/,'Shares that gain from cheaper oil');
const leanScopes=(m,s)=>records(m.tilts).filter(t=>t.stance===s).map(t=>areaWords(t.scope));
const APPETITE={CAUTIOUS:'Stay cautious.',NEUTRAL:'Stay neutral.',RISK_ON:'There is room to take risk.',RISK_OFF:'Keep the risk low.'};
const macroCall=m=>[m.regime?`${words(m.regime)}.`:'',m.risk_appetite?APPETITE[m.risk_appetite]||`Stay ${words(m.risk_appetite).toLowerCase()}.`:''].filter(Boolean).join(' ');
const macroCrew=()=>[personaOf('MACRO_GLOBAL')||'Severin',personaOf('MACRO_FX')||'Ferrand'];
function macroShort(ix){
  const m=asRecord(ix.macro);if(!m.asof)return'<div class="empty">The macro memo is rebuilt every weekend and shows here.</div>';
  const [a,b]=macroCrew(),f=leanScopes(m,'FAVOR'),v=leanScopes(m,'AVOID'),n=leanScopes(m,'NEUTRAL'),row=(k,c,l)=>l.length?`<p><b class="${c}">${k}</b><br>${esc(l.join('. '))}.</p>`:'';
  return `<div class="pbody rs-mac"><div class="rs-face"><span class="rs-pair">${face(a,32)}${face(b,32)}</span><p class="voice rs-agent">${esc(macroCall(m)||'No call is on file.')}</p></div>${REGIME[m.regime]?`<p>${esc(REGIME[m.regime])}</p>`:''}${row('Favour','s-favor',f)}${row('Avoid','s-avoid',v)}${f.length&&v.length?'':row('No lean','s-neutral',n)}</div><p class="pnote">The view of ${esc(a)} and ${esc(b)}, last checked on ${esc(day(m.asof))}.${m.next_full_rebuild?` The next full review ${daysSince(m.next_full_rebuild)>0?'was':'is'} due on ${esc(day(m.next_full_rebuild))}.`:''}</p>`;
}
const monthName=m=>{const x=/^(\d{4})-(\d{2})$/.exec(String(m||''));return x?`${MONTHS_LONG[+x[2]-1]} ${x[1]}`:String(m||'');};
const MONTHS_LONG=['January','February','March','April','May','June','July','August','September','October','November','December'];
const written=d=>(/Session[^\n]*?(\d{4}-\d\d-\d\d)/.exec(String(asRecord(records(asRecord(d).sections)[0]).markdown||''))||[])[1]||'';      // the day of a monthly review
function startNote(d){                   // the reviews of 2026 took the first official closing value for the start of the fund
  const from=shell(()=>S.inception),first=(records(shell(()=>N.INDO)).find(r=>r.mark==='official')||{}).date;
  return from&&first&&from!==first&&records(d.sections).some(s=>String(s.markdown||'').includes(`fund start ${first}`))?` The fund started on ${day(from)}; ${dayShort(first)} is its first official closing value.`:'';
}
function monthSays(d){                   // what the review says about the returns: its first sentence and the one on the South Book, else the next one
  const p=records(d&&d.sections).filter(x=>/\breturns?\b/i.test(x.heading)).flatMap(x=>String(x.markdown||'').split(/\n\s*\n/)).map(x=>x.trim()).find(x=>x.length>120&&!/^[|#>]/.test(x)&&/\bbenchmarks?\b/i.test(x)&&!/not applicable/i.test(x));
  if(!p)return'';const a=lsSplit(flat(lsMemoText(p))),k=a.slice(1,4).findIndex(x=>x.includes(BOOK.INDO))+1,b=k?a[k]:a[1]||'',t=a[0]+(b&&a[0].length+b.length<430?' '+(k>1?b.replace(/ also(?= (?:remains?|is|was)\b)/,''):b):'');
  return t.replace(/\(\s*([+−-])([\d.]+)pp active\)/g,(x,a,n)=>`(${n} points ${a==='+'?'ahead':'behind'})`).replace(/\bcash-yield accrual on an uninvested book\b/g,'interest on cash that is not invested').replace(/\bcash-yield accrual\b/g,'interest on cash').replace(/\bcash carry\b/g,'interest on cash').replace(/\bthe equity sleeve is net negative\b/g,'the shares are down overall').replace(/\bequity selection\b/g,'the choice of shares').replace(/(\w)'(?=\w)/g,'$1’');
}
async function pageOverview(my){
  const lead0='The fund’s own reasoning: every idea, every case for a purchase, the attack on it and the ruling.';
  lsStyles();put(my,frame('','Research',lead0,wait('Loading the research records…')));
  const ix=await start(my);if(!ix)return;
  const th=records(ix.theses),ap=th.filter(yes),full=th.some(t=>t.verdict==='PASS'),rows=scoreRows(ix),k=asRecord(ix.kill_scorecard),oldest=records(ix.ideas).map(i=>String(i.asof||'').slice(0,10)).filter(Boolean).sort()[0],first=th.map(t=>String(t.drafted||'').slice(0,10)).filter(Boolean).sort()[0];
  const nHeld=ap.filter(held).length,ic=records(ix.ic)[0];
  put(my,frame('','Research',`The fund argues with itself before it buys. An analyst writes a case for one share, ${theBear()} attacks it and ${theJudge()} rules on it. The arguments can be read here, case by case.`,`
    <section><div class="shead"><h2>From idea to position</h2><a class="more" href="#research/theses">All cases</a><p>${esc(th.length?`${Cap(theJudge())} has ${th.length===1?`${ap.length?'':'not '}approved the one case written so far`:`approved ${ap.length?fmt0(ap.length):'none'} of ${plural(th.length,'case')}`}${ap.length&&!full?`, ${ap.length===1?'and not':'none of them'} at full size`:''}.${ap.length?` The fund holds ${nHeld?fmt0(nHeld):'none'} of them today.`:''}`:'The first cases appear here once an analyst has written one.')}</p></div>
      <div id="rsFunnel"></div>${oldest&&first&&oldest>first?`<p class="rs-dim small" style="margin-top:10px;max-width:92ch">A card is replaced when its company is looked at again. The oldest card here is from ${esc(day(oldest))} and the oldest case from ${esc(day(first))}, so the cards behind the early cases are no longer here.</p>`:''}</section>
    <section class="section"><div class="shead"><h2>What happened to the shares ${esc(theJudge())} turned down</h2><a class="more" href="#research/theses?ruling=KILL">All rejected cases</a><p>${esc(scoreWords(k).head)}</p></div>
      <div class="panel rs-kill"><div class="rs-plot" id="rsSwarm"></div><div class="rs-kside">${rows.length?scoreSide(ix,rows):''}</div></div></section>
    <section class="section"><div class="dgrid wide-l">${panel('Waiting for the right price',waitingTable(ix),'Approved, not bought')}
      <div class="col">${panel('The macro view in short',macroShort(ix),'<a href="#research/macro">Read the memo</a>')}
      <div id="rsMemo">${ic?panel('Newest monthly review',wait('Loading the review…')):''}</div></div></div></section>
    <section class="section"><div class="shead"><h2>Newest cases</h2><a class="more" href="#research/theses">All cases</a></div><div class="panel rs-o-new">${newestFirst(th).slice(0,6).map(caseLine).join('')||'<div class="empty">New cases appear here once an analyst has written one.</div>'}</div></section>`));
  fitted(inside('#rsFunnel'),w=>{const h=inside('#rsFunnel');if(h)h.innerHTML=funnel(ix)(w);});
  const sw=inside('#rsSwarm');if(sw&&rows.length){const box=PAGE.createElement('div');sw.appendChild(box);tips(sw,rows);fitted(box,w=>{box.innerHTML=swarm(rows,w);});}
  if(!ic)return;
  const d=await loadDoc(ic.doc),box=inside('#rsMemo');if(!live(my)||!box)return;
  const s=d&&(records(d.sections).find(x=>/\bnext\b/i.test(x.heading))||records(d.sections).find(x=>!/^overview$/i.test(x.heading)&&String(x.markdown).length>120)),j=theJudge(),ret=monthSays(d);
  const lead=s?[...String(s.markdown).matchAll(/^\s*(?:\d+[.)]|[-*•])\s+\*\*([^*]{12,160}?)\*\*/gm)].map(m=>Cap(flat(lsMemoText(m[1])).replace(/[.:;\s]+$/,''))+'.').slice(0,3):[];
  box.innerHTML=panel('Newest monthly review',d&&(s||ret)?`<div class="pbody"><div class="rs-face">${face(j,40)}<div><b>${esc(monthName(ic.month))}</b><p class="rs-dim small">${esc((ret?`${j} on the returns`:lead.length?`${j} on the month ahead`:`${j} on the month`)+(written(d)?`, written ${day(written(d))}`:''))}</p></div></div>${ret?`<p class="voice rs-quote rs-o-q">${esc(ret)}</p>`:lead.length?`<ul class="rs-o-say voice">${lead.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:`<p class="voice rs-quote rs-o-q">${esc(cut(flat(lsMemoText(s.markdown)),300))}</p>`}</div>`:wait('The review cannot be read right now.'),`<a href="#research/reports?kind=ic">Read the review</a>`);
}

/* ------------------------------------------------------------------ the reading pages: one case, one share, one document */
let rdLimits=null;                       // the rating thresholds, if their feed comes after the page
const CSS_READ=`
.rs-top .rcrumb{margin:0}.rd-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.rs-hero{grid-template-columns:72px minmax(0,1fr) auto}.rs-hero h1 span,.rd-stock h1 span,.rd-head h1 span{margin-left:9px}.rd-by{color:var(--muted);font-size:13.5px;margin-top:2px}
.rd-facts{display:grid;grid-template-columns:repeat(3,auto);gap:0;align-self:center;margin-left:22px}.rd-facts div{padding:2px 0 2px 20px;border-left:1px solid var(--hair);max-width:190px}.rd-facts div+div{margin-left:24px}.rd-facts span{display:block;color:var(--muted);font-size:13px;line-height:1.4}.rd-facts b{display:block;font:600 24px/1.25 var(--cond);white-space:nowrap}.rd-facts small{font:500 13.5px/1 var(--font);color:var(--muted)}
.rs-hero .rd-since{color:var(--ink)}
.rs-lev .bar{opacity:.55}.rs-lev tspan.v{fill:var(--ink);font-size:15px;font-weight:600}.rs-lev tspan.up{fill:var(--up)}.rs-lev tspan.down{fill:var(--down)}
.rs-crew{display:grid;grid-template-columns:repeat(auto-fit,minmax(166px,1fr));gap:14px 20px}.rs-crew li{padding-right:0}.rs-crew li:not(:last-child)::after{display:none}
.rd-grid+.rs-d,.rs-say+.rs-d{margin-top:16px}
.rs-by{margin:0 0 14px}.rd-who{color:var(--ink);font-weight:600}
.rd-lead{color:var(--ink);font-size:16px;line-height:1.5;max-width:74ch;margin:2px 0 14px}
.rd-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px 40px;align-items:start}
.rd-grid .w{grid-column:1/-1}
.rs-sec>h2{margin-bottom:12px}.rs-sec h3{font-size:15px;line-height:1.35;margin:0 0 6px}.rd-more,.rs-sec h3.rd-src{margin-top:20px}.rs-model+.rs-d,.scroll+.rs-d{margin-top:6px}
.rs-sec .rs-say>:first-child{margin-top:0}.rs-sec .rs-say>:last-child{margin-bottom:0}
.rd-cols{columns:2;column-gap:40px;max-width:none}.rd-cols :is(h4,h5,h6){break-after:avoid}.rd-cols p{orphans:3;widows:3}
.rs-say .mdt{display:table;width:100%}.rs-say .rd-wide{font-size:13.5px}.rs-say .rd-wide :is(td,th){white-space:normal;overflow-wrap:break-word}.rs-say .mdt :is(td,th){border:none;border-bottom:1px solid var(--hair2);padding:5px 10px 5px 0}.mdt :is(td,th).num{text-align:right;padding-right:0;padding-left:12px}
.rs-model{width:100%}.rs-model th{border-bottom:0}.rs-model thead tr:last-child th{border-bottom:1px solid var(--hair)}.rs-model thead tr:first-child th{padding-bottom:0}.rs-model :is(td,th).f:last-child{padding-right:10px}.rs-model :is(td,th):first-child{padding-left:0}
.rd-note{color:var(--muted);font-size:13px;margin-top:8px;max-width:78ch}
/* three values of the share on one scale */
.rd-val{display:grid;gap:14px}.rd-val>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;align-items:baseline}
.rd-val b{font-weight:600}.rd-val .n{font:600 17px/1.3 var(--cond);text-align:right;white-space:nowrap}.rd-val .n span{font-size:13.5px;font-weight:400;margin-left:8px}
.rd-val .l{grid-column:1/-1;position:relative;height:14px}.rd-val .l::before{content:"";position:absolute;left:0;right:0;top:6.5px;border-top:1px solid var(--hair)}
.rd-val .l i{position:absolute;display:block}.rd-val .l .s{top:5px;height:4px}.rd-val .l .s.up{background:var(--up)}.rd-val .l .s.down{background:var(--down)}
.rd-val .l .d{top:2px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--ink)}.rd-val .l .z{top:0;height:14px;border-left:1px dashed var(--ink2)}
.rd-val .b{grid-column:1/-1;color:var(--muted);font-size:13px;line-height:1.45}
.rd-bet td:first-child,.rd-bet th:first-child{padding-left:0}.rd-bet td:last-child,.rd-bet th:last-child{padding-right:0}
.rd-bet tr.tot td{border-top:1px solid var(--dim);font-weight:600;border-bottom:none}.rd-bet td small{display:block;color:var(--muted);font-size:12.5px}
/* the attack beside the answer */
.rd-duel td{width:50%;padding:12px 0}.rd-duel td.a{padding-right:20px}.rd-duel td.b{padding-left:20px;border-left:1px solid var(--hair2)}
.rd-duel th{padding:0 0 8px;white-space:normal}.rd-duel th.b{padding-left:20px}.rd-duel th .rs-face{align-items:center;gap:10px;font-size:14px;color:var(--ink)}
:is(.rd-duel,.rd-pt) h4{font-size:14.5px;line-height:1.4;margin:0 0 3px}:is(.rd-duel,.rd-pt) h4 span{font-weight:400;color:var(--muted);font-size:13px;margin-left:6px;white-space:nowrap}
:is(.rd-duel,.rd-pt) .h{display:block;font:italic 16px/1.35 var(--voice);color:var(--agent);margin:0 0 3px}:is(.rd-duel,.rd-pt) .h.no{color:var(--ink)}
.rd-duel tbody tr:hover td{background:transparent}:is(.rd-duel,.rd-pt) .rs-say{font-size:15px;line-height:1.55}:is(.rd-duel,.rd-pt) .rs-say p{margin:0}:is(.rd-duel,.rd-pt) .rs-say ul{margin:5px 0;padding-left:17px}:is(.rd-duel,.rd-pt) .rs-say li{margin:0 0 5px}
.rd-pts{columns:2;column-gap:40px}.rd-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px 40px;align-items:start}.rd-two .rd-pts{columns:1}.rd-pt{break-inside:avoid;padding:0 0 14px}.rd-side{border-bottom:1px solid var(--hair);padding:0 0 8px;margin:0 0 12px;align-items:center;gap:10px;font-size:14px;color:var(--ink)}
.rd-close{border-left:2px solid var(--hair);padding:2px 0 2px 16px;margin:16px 0 18px}
.rd-tally{display:flex;gap:3px;margin:0 0 16px;max-width:520px}.rd-tally i{flex:1;height:8px;border:1px solid var(--agent-mark);box-sizing:border-box}
.rd-tally .no{border-color:var(--ink)}.rd-tally [class=""]{border:1px dashed var(--muted)}.rd-tally .yes{background:var(--agent-mark)}.rd-tally .part{background:repeating-linear-gradient(135deg,var(--agent-mark) 0 3px,transparent 3px 6px)}
/* side column */
.rd-kv{font-size:13.5px}.rd-kv td{padding:6px 0;border-bottom:1px solid var(--hair2);color:var(--muted)}.rd-kv td:last-child{text-align:right;color:var(--ink);padding-left:12px}.rd-kv tr:hover td{background:transparent!important}
.rs-side h2{font-size:14px;margin:0 0 6px}.rd-links{list-style:none;margin:0;padding:0}.rd-links li{padding:7px 0;border-bottom:1px solid var(--hair2);font-size:13.5px}.rd-links li:last-child{border-bottom:none}.rd-links span{display:block;color:var(--muted);font-size:13px}
/* the share over the year */
.rd-plot{position:relative;min-height:120px}.rd-plot svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--cond)}
.rd-plot .grid{stroke:var(--hair2);stroke-width:1}.rd-plot text{fill:var(--muted);font-size:12.5px}.rd-plot text .v,.rd-plot text.v{fill:var(--ink);font-weight:600;font-size:13.5px}.rd-plot text.r{fill:var(--agent);font:italic 14px var(--voice)}.rd-plot text.r.no{fill:var(--ink)}
.rd-plot a{cursor:pointer}.rd-plot a:hover text.r{text-decoration:underline}
.rd-cases td{vertical-align:middle}.rd-cases .verdict{white-space:nowrap}
.rd-price{text-align:right;flex:none}.rd-price b{display:block;font:600 30px/1.15 var(--cond)}.rd-price span{color:var(--muted);font-size:13px;display:block}
.rd-stock{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 40px;align-items:start;margin:10px 0 18px}.rd-stock h1{font-size:30px;letter-spacing:-.01em}.rd-stock h1 span{font-weight:400;color:var(--muted);font-size:18px;letter-spacing:0;margin-left:9px}
.rd-stock .r{font:italic 21px/1.35 var(--voice);color:var(--agent);margin-top:2px}.rd-stock .r.no{color:var(--ink)}.rd-stock p{max-width:78ch;margin-top:6px;color:var(--ink)}
.rd-row{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(300px,1fr);gap:24px;align-items:start;margin-top:24px}.rd-stack{display:grid;gap:24px;align-content:start;min-width:0}
.rd-pad{padding:2px 16px 14px}.rd-row.one{grid-template-columns:minmax(0,1fr)}.rd-row.one .rd-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0 28px}.rd-row.one .rd-links li{border-bottom:0}.rd-why{max-width:46ch;white-space:normal}
/* a document */
.rd-head{margin:10px 0 22px;padding-bottom:16px;border-bottom:1px solid var(--hair)}.rd-head h1{font-size:30px;letter-spacing:-.01em}.rd-head .r{font:italic 20px/1.4 var(--voice);color:var(--agent);margin-top:4px;max-width:70ch}.rd-head p{color:var(--ink2);margin-top:6px;max-width:78ch}
.rd-text>section{scroll-margin-top:110px}.rd-text>section+section{margin-top:26px}.rd-text h2{font-size:19px;letter-spacing:-.005em;margin:0 0 6px}
.rd-text .rbody{max-width:80ch}.rd-text .rbody:has(.mdt){max-width:none}.rd-text .rbody:has(.mdt)>:is(p,ul,ol,h3,h4){max-width:80ch}.rd-text .mdt{width:100%;font-size:14px}.rd-text .mdt :is(td,th){border:none;border-bottom:1px solid var(--hair2);padding:7px 14px 7px 0}.rd-text .mdt :is(td,th).num{padding-right:0;font-family:var(--cond)}
.rd-rule{font:21px/1.45 var(--voice);color:var(--agent);max-width:64ch;margin:0 0 26px}.rd-text .rbody.rd-cols{max-width:none}.rd-text .rd-cols :is(p,ul,ol):first-child{margin-top:0}.rd-text .rd-even{table-layout:fixed}.rd-text .rd-even th:first-child{width:34%}
/* on paper */
#view-research .a4 .rd-lead{font-size:10.4pt;line-height:1.45;max-width:none;margin:0 0 2.6mm}
#view-research .a4 .rs-crew li,#view-research .a4 .rs-crew b{font-size:8.8pt}
#view-research .a4 .rs-say{font:9.4pt/1.5 var(--font);color:var(--ink)}#view-research .a4 .rs-say.vo{font:10pt/1.5 var(--voice)}
#view-research .a4 .rd-duel td{padding:2.2mm 0}#view-research .a4 .rd-duel td.a{padding-right:3.4mm}#view-research .a4 .rd-duel td.b{padding-left:3.4mm}
#view-research .a4 .rd-duel h4{font-size:9.2pt;margin:0 0 .6mm}#view-research .a4 .rd-duel h4 span{font-size:8.7pt}#view-research .a4 .rd-duel .rs-say{font-size:8.9pt;line-height:1.45}#view-research .a4 .rd-duel :is(ul,li,p){font-size:inherit;line-height:inherit}#view-research .a4 .rd-duel ul{margin:1mm 0;padding-left:3.4mm}#view-research .a4 .rd-duel li{margin:0 0 .9mm;padding:0}#view-research .a4 .rd-duel p{margin:0}#view-research .a4 .rd-duel tr.a4-more td{padding-top:0;border-top:0}#view-research .a4 .rd-duel tr.a4-on td{padding-bottom:0;border-bottom:0}#view-research .a4 .rd-duel tr.a4-on :is(ul,li,p):last-child{margin-bottom:0}#view-research .a4 .rd-duel tr.a4-more :is(ul,li,p).a4-cont:first-child{margin-top:0}#view-research .a4 .rd-duel .h{font-size:10pt;margin:0 0 .6mm}
#view-research .a4 .rd-duel th.b{padding-left:3.4mm}#view-research .a4 .rd-duel th{font-size:8.8pt;padding-bottom:1.2mm}
#view-research .a4 .rd-close{margin:3mm 0 1mm;padding:.4mm 0 .4mm 3.4mm;border-left:.5mm solid var(--hair)}
#view-research .a4 .rd-val{gap:3mm}#view-research .a4 .rd-val .b{font-size:8.7pt}#view-research .a4 .rd-val .n{font-size:11pt}#view-research .a4 .rd-val .n span{font-size:9pt}
#view-research .a4 .rd-note{font-size:8.7pt;margin:1.6mm 0 0;max-width:none}#view-research .a4 .rd-bet td small{font-size:8.7pt}
#view-research .a4 .rs-model .g td{font-size:8.7pt}#view-research .a4 .rs-model td.f,#view-research .a4 .rs-model th.f{padding-left:1.3mm;padding-right:1.3mm}
#view-research .a4 .rs-exit{padding:0;margin:0 0 2.6mm}#view-research .a4 .rs-exit li{padding:1.2mm 0;margin:0}#view-research .a4 .rs-exit span{font-size:8.7pt}
#view-research .a4 .rs-lev text{font-size:12px}#view-research .a4 .rs-lev{border:0;margin:0 0 3mm;padding:0}#view-research .a4 .rd-tally{max-width:none;margin:0 0 3mm}#view-research .a4 .mdt{font-size:8.7pt}#view-research .a4 .rd-wide :is(td,th){white-space:normal;padding-right:5px}#view-research .a4 .rd-wide :is(td,th).num{padding-left:5px;padding-right:0}
.rd-ruled{font-family:var(--voice);font-style:italic;font-size:17pt;line-height:1.25;color:var(--agent);margin:0 0 1.4mm}.rd-ruled.no{color:var(--ink)}
@media (max-width:1240px){.rs-hero{grid-template-columns:72px minmax(0,1fr)}.rd-facts{grid-column:1/-1;margin:16px 0 0;justify-content:start}.rd-facts div:first-child{border-left:0;padding-left:0}}
@media (max-width:1100px){.rd-row{grid-template-columns:minmax(0,1fr)}.rs-memo,.rs-two,.rs-read{grid-template-columns:minmax(0,1fr)}}
@media (max-width:860px){.rd-grid,.rd-two{grid-template-columns:1fr}.rd-cols,.rd-pts{columns:1}.rd-stock{grid-template-columns:1fr}.rd-price{text-align:left}.rd-price b{display:inline;margin-right:8px;font-size:24px}.rd-price span{display:inline}}
@media (max-width:760px){
  .rs-crew{grid-template-columns:1fr;gap:10px}
  .rs-hero{grid-template-columns:48px minmax(0,1fr)}.rs-hero>.face{--fs:48px!important}.rd-facts{grid-template-columns:repeat(3,minmax(0,1fr))}.rd-facts div+div{margin-left:10px}.rd-facts div{padding-left:10px;max-width:none}.rd-facts b{font-size:20px}.rs-hero h1 span{display:block;margin-left:0;font-size:15px}
  #view-research [data-year] .aux{margin-left:0}
  .rs-top{align-items:flex-start}.rd-tools .rbtn{min-height:36px}
  .rd-duel,.rd-duel tbody,.rd-duel tr,.rd-duel td{display:block;width:auto}.rd-duel thead{display:none}
  .rd-duel td.a,#view-research .a4 .rd-duel td.a{border:0;padding:14px 0 6px}.rd-duel td.b,#view-research .a4 .rd-duel td.b{border:0;border-left:2px solid var(--agent-mark);padding:0 0 2px 14px;margin:0 0 14px}.rd-duel tr{border-bottom:1px solid var(--hair2)}
  .rd-stock h1,.rd-head h1{font-size:26px}.rd-stock h1 span,.rd-head h1 span{display:block;margin-left:0!important;font-size:15px!important;line-height:1.4}.rd-why{display:none}.rd-cases :is(td,th){padding-left:7px;padding-right:7px}.rd-cases :is(td,th):first-child{padding-left:16px}.rd-cases :is(td,th):last-child{padding-right:16px}.rd-cases :is(.small,.muted,.verdict){white-space:normal}
  .rd-text .rd-even,.rd-text .rd-even :is(td,th).num{font-size:12px}.rd-text .rd-even :is(td,th){padding-right:0;padding-left:4px}.rd-text .rd-even :is(td,th):first-child{padding-left:0;width:24%}
  /* a table with many columns becomes a list: one block a row, each figure beside its own label */
  #view-research .rbody .rd-wide:not(.a4 *),#view-research .rbody .rd-wide:not(.a4 *) :is(tbody,tr){display:block;width:auto}#view-research .rbody .rd-wide:not(.a4 *) thead{display:none}
  #view-research .rbody .rd-wide:not(.a4 *) tr{padding:9px 0;border-bottom:1px solid var(--hair)}#view-research .rbody .rd-wide:not(.a4 *) td{display:flex;justify-content:space-between;gap:16px;border:0;padding:2px 0;text-align:right;white-space:normal}
  #view-research .rbody .rd-wide:not(.a4 *) td::before{content:attr(data-h);color:var(--muted);text-align:left;font-family:var(--font);flex:none;max-width:46%}#view-research .rbody .rd-wide:not(.a4 *) td:first-child{font-weight:600;text-align:left}#view-research .rbody .rd-wide:not(.a4 *) td:first-child::before{content:none}.rd-lead{font-size:15.5px}.rs-say,.rd-text .rbody,.rs-hero p,.rd-exit{overflow-wrap:anywhere}#rsBody>:not(.a4-doc) .rs-model{table-layout:fixed}.rs-model :is(td,th){padding-left:3px;padding-right:3px}#rsBody>:not(.a4-doc) .rs-model tr:first-child>:first-child{width:30%}#rsBody>:not(.a4-doc) .rs-model.p .old{display:none}#rsBody>:not(.a4-doc) .rs-model.p tr:first-child>:first-child{width:34%}.rs-model :is(td,th):first-child{padding-left:0}.rs-model :is(td,th).f:last-child{padding-right:5px}.rs-model :is(td,th).num{font-size:12.5px}
}
@media screen and (max-width:859px){#view-research .a4-pages-count{display:none}}
@media screen and (max-width:760px){#view-research .a4 .rs-model.p .old{display:none}#view-research .a4 .rs-model :is(td,th),#view-research .a4 .rs-model :is(td,th).f{padding-left:2px;padding-right:2px}#view-research .a4 .rs-model :is(td,th):first-child{padding-left:0}#view-research .rs-model thead th{vertical-align:bottom}#view-research .rs-model thead tr:last-child>:first-child{white-space:normal}#view-research .a4 .rs-model{table-layout:fixed}#view-research .a4 .rs-model tr:first-child>:first-child{width:30%}#view-research .a4 .rs-model.p tr:first-child>:first-child{width:34%}#view-research .a4 .rs-model :is(td,th).num{font-size:12.5px}
  /* on a small screen the paper is one long sheet, so its wide tables become lists there too; in print they stay tables */
  #view-research .a4 .rs-say .rd-wide,#view-research .a4 .rs-say .rd-wide :is(tbody,tr){display:block;width:auto}#view-research .a4 .rs-say .rd-wide thead{display:none}#view-research .a4 .rs-say .rd-wide tr{padding:9px 0;border-bottom:1px solid var(--hair)}
  #view-research .a4 .rs-say .rd-wide td{display:flex;justify-content:space-between;gap:16px;border:0;padding:2px 0;text-align:right;white-space:normal}#view-research .a4 .rs-say .rd-wide td::before{content:attr(data-h);color:var(--muted);text-align:left;font-family:var(--font);flex:none;max-width:46%}#view-research .a4 .rs-say .rd-wide td:first-child{font-weight:600;text-align:left}#view-research .a4 .rs-say .rd-wide td:first-child::before{content:none}}
@media (max-width:380px){.rd-cases :is(td,th){padding-left:4px;padding-right:4px}.rd-cases :is(td,th):first-child{padding-left:16px}.rd-cases :is(td,th):last-child{padding-right:16px}}
`;

/* ---- a case: the index row and the document joined, in one shape ---- */
function rdCase(row,d){
  rdSecs(d);
  const m=asRecord(d.meta),l=asRecord(d.levels),z=asRecord(d.sizing),r=asRecord(row),e=asRecord(d.entry_status),e0=asRecord(d.ev);
  const has=(a,b)=>a===undefined||a===null?b:a;
  return{...r,id:m.id||r.id,ticker:m.ticker||r.ticker,name:m.name||r.name,book:m.book||r.book,sector:has(m.sector,r.sector),archetype:has(m.archetype,r.archetype),horizon:has(m.horizon,r.horizon),status:has(r.status,m.status),
    verdict:has(m.verdict,r.verdict),size_multiplier:has(m.size_multiplier,r.size_multiplier),drafted:has(m.drafted,r.drafted),judged:has(m.judged,r.judged),entry:l.entry,target:l.target,kill:l.kill,price:has(l.price,r.price),price_asof:l.price_asof,price_intraday:l.price_intraday,
    max_chase_pct:l.max_chase_pct,pm_pct:has(z.pm_pct,r.pm_pct),script_pct:z.script_pct,kill_criteria:records(d.kill_criteria),kill_reason:d.kill_reason||r.kill_reason,entry_state:has(r.entry_state,e.state),es:e,horizon_years:e0.horizon_years,
    stages:asArray(r.stages).length?r.stages:records(d.stage_log).map(s=>[s.stage,s.actor,s.at])};
}
/* two things the shared cleaning cannot see: a name next to its own role key, and a key written with its parent */
const RD_KEYS=['ANALYST_GLOBAL','ANALYST_INDO','MACRO_FX','MACRO_GLOBAL','RISK_OFFICER','PM_GLOBAL','PM_INDO'];
const RD_NOTE=/^\s*\((?:[^()\n]*(?:appends verbatim|answers each numbered|also sets verdict|veto (?:is )?absolute|the sizing engine output)[^()\n]*|(?:pending )?[A-Z][a-z]+|(?:pm )?sizing|[A-Z][a-z]+ risk check)\)[ \t]*(?=\n|$)/i;
/* a section that holds nothing but the template's own note was never written */
const RD_DONE=new WeakSet();             // the signature is cut in the loaded text itself, once: the parts of a page tell the texts apart by identity
function rdSecs(d){
  const L=records(d&&d.sections).filter(s=>String(s.markdown||'').replace(RD_NOTE,'').trim());
  if(rdTeam())L.forEach(s=>{if(RD_DONE.has(s))return;RD_DONE.add(s);s.markdown=rdUnsigned(s.markdown,!/^(?:attack|answer|ruling)$/.test(rdGroup(s)));});return L;
}
/* The signature a text opens with. The page already says who wrote an attack, an answer or a ruling, and when; the other texts keep their date. */
const rdTeam=()=>RD_KEYS.concat('BEAR','JUDGE').map(personaOf).filter(Boolean).map(n=>n.replace(/[^\w ]/g,'')).filter((n,i,a)=>n&&a.indexOf(n)===i).join('|');
function rdUnsigned(md,dated){
  const team=rdTeam(),t=String(md||'');if(!team)return t;
  const re=new RegExp('^(\\s*(?:\\*\\*)?)(?:(?:BEAR|JUDGE|ANALYST|RISK|PM)(?: (?:ATTACK|VERDICT))?\\s*[—–-]\\s*)?(?:'+team+')\\b\\s*(?:\\((?:BEAR|JUDGE|ANALYST|RISK|PM)[A-Z_]*\\)|,\\s*(?:PM|RISK|ANALYST)_[A-Z]+)?\\s*[,—–-]?\\s*(\\d{4}-\\d\\d-\\d\\d(?:T[\\d:.]+(?:Z|[+-]\\d\\d:?\\d\\d)?)?)?\\s*(?:[.:—–-]+|(?=\\*\\*)|(?=\\n)|$)[ \\t]*','i'),m=re.exec(t);
  if(!m)return t;let rest=t.slice(m[0].length),open=m[1];if(/\*\*/.test(open)&&/^\*\*/.test(rest)){rest=rest.replace(/^\*\*\s*[.:—–-]*\s*/,'');open='';}
  rest=rest.replace(/^((?:\*\*)?)([a-z])(?=[a-z]* )/,(x,a,b)=>a+b.toUpperCase());return open+(dated&&m[2]?m[2]+(rest.trim()&&!/^\*\*\s*$/.test(rest.trim())?'. ':''):'')+rest;
}
// the agents quote their own programs here and there: said in words
const RD_CODE=[[/`?\{level:\s*([\d.]+),\s*max_chase_pct:\s*([\d.]+),\s*mode:\s*limit,\s*valid_until:\s*"?(\d{4}-\d\d-\d\d)"?\}`?/g,(x,a,b,c)=>`a limit order at ${fmt0(a)}, up to ${b}% above it, valid until ${c}`],
  [/,\s+but\s+`records`\s+is\s+an\s+empty\s+dict\s+`\{\}`\.\s+The\s+`market_cap\(\)`\s+function\s+returns\s+`None`\s+for\s+([A-Z]+)(?:\.JK)?\.\s+The\s+script\s+checks:[\s\S]{0,260}?All\s+fail\s+because\s+there\s+is\s+no\s+record\./g,' but holds no records, so there is no market value for $1.'],
  [/\b_?market_cap\(\) → rec is None/g,'no market value on record'],[/_?dossier_frozen\(\) → dp\.is_file\(\) = False/g,'the file is missing'],[/→ `?_?dossier_frozen\(\)`? returns True →/g,'→ the check treats it as out of date →'],
  [/\bticket\(\) returns zero/g,'the order comes out at zero'],[/\bticket\(\) applies SINGLE_TRADE_HEADROOM (0\.\d+)/g,'an order may use only $1 of the limit'],[/pending `?needed_tickers\(\)`?/g,'until the next refresh'],
  [/`?\bthe liquidity feed None`? (block|hold)\b/g,'liquidity $1'],[/`?\b([Tt])he (liquidity|foreign-flow) feed`?\s+`?None\b`?/g,'$1he empty $2 feed'],[/\{script_pct:\s*([\d.]+),\s*pm_pct:\s*([\d.]+)\}/g,'model size $1%, size $2%'],[/(?:reads|is) `\{script_pct: null, pm_pct: null(?:, deviation_reason: "")?\}`/g,'is empty'],[/`\{stage:\s*revised[^}\n]*\}`\s+(?:stage_log\s+)?(?:line|entry|stamp)/g,'entry for the revision'],[/`\{stage:\s*draft,\s*at:\s*"(\d{4}-\d\d-\d\d)[^}\n]*\}`/g,'the draft of $1'],
  [/`?\{script_pct:\s*([\d.]+),\s*pm_pct:\s*(<=\s*)?([\d.]+),\s*deviation_reason:[^}\n]*\}`?/g,(x,a,b,c)=>`a model size of ${+a}% and a size of ${b?'at most ':''}${+c}%`],
  [/(is still) `?\{script_pct: null, pm_pct: null\}`?/g,'$1 empty'],[/`the calibration report` `\{n: 0\}`/g,'no settled cases yet'],
  [/`\{metric:\s*adv_30d_idr,\s*op:\s*">=",\s*value:\s*(\d+)\}`/g,(x,v)=>`average trading of at least Rp${fmt0(v/1e9)}bn a day`],
  [/-\s*\{gate:\s*"[^"\n]*",\s*why:\s*"([^"\n]*)"\}/g,'- $1']];
function rdRaw(text){
  const whole=String(text||'').replace(/```[a-z]*\n[\s\S]*?```/g,'*A block of program output is left out here.*'),bare=whole.replace(RD_NOTE,'');
  let s=(bare.trim()?bare:whole).replace(/`?PASS_REDUCED`?\s*\(\s*`?(0\.\d+)x?\s*[–-]\s*(0\.\d+)x?`?\s*\)/g,(x,a,b)=>SIZED[+a]&&SIZED[+b]?`${SIZED[+a].replace(' size','')} to ${SIZED[+b].slice(12)}`:x).replace(/PASS_REDUCED(`?)\s*\(\s*`?(?:size_multiplier`?\s*[:=]?\s*`?)?(0\.\d+)(?:\s*[x×])?`?\s*\)/g,'PASS_REDUCED $2$1').replace(/PASS_REDUCED\s*\(\s*(size_multiplier\s*[:=]?\s*0\.\d+)\s*[,;]?\s*/g,'PASS_REDUCED $1 (')
    .replace(/\b(\d+) `?PASS`?(?=[,.;)])/g,'$1 approved in full').replace(/\(`?problems:\s*\[\]`?(?=\s*[;,][^()\n]*\))/g,'(no problems found').replace(/\b([\d,]+)w > ([\d,]+)w warning\b/g,'a length of $1 words, above the $2 at which the check warns').replace(/`?\(?`?problems:\s*\[\]`?\)?`?/g,'(no problems found)').replace(/\breturn(ed|s) `?\[\]`?/g,'return$1 nothing').replace(/\bwarnings:? `?\[\]`?/g,'no warnings')
    .replace(/`?(?: is|:| =)? ?`?\{\}`?(\s*(?:→|->|⇒)\s*)?/g,(x,a)=>' is empty'+(a?', so ':'')).replace(/(\bthe [a-z]+ (?:engine|checker|stager)|\w+\.py`?)(?: (?:size|ticket|check|show|brief))? --[a-z-]+[ =]/g,'$1 on ').replace(/ --[a-z-]+(?=`?:)/g,'').replace(/\b(?:ev_math|sizing|levels|meta|entry_plan|exit_plan)\.(?=[a-z]+_?[a-z_]*\b)/g,'').replace(/\bREVISE(`?) re-ruling\b/g,'second ruling$1 that sent it back').replace(/\b[Rr]ule ?6a `?REVISE`?(?!_)/g,'a return to the analyst under rule 6a').replace(/\bno `?REVISE`?(?!_)\b/g,'no return to the analyst').replace(/\ba (second|third|fourth|fifth) `?REVISE`?(?!_)\b/gi,'a $1 return to the analyst').replace(/\b(via|or|and|requires?|forces?|never|as|needs?) `?REVISE`?(?![_\w/])/g,(x,a)=>a==='via'?'by a return to the analyst':`${a} a return to the analyst`).replace(/\b`?REVISE`? then `?KILL`?\b/g,'a return to the analyst, then a rejection').replace(/\ba (?:\*\*)?REVISE(?:\*\*)?\b/g,'a reason to send the case back')
    .replace(/\b([a-z_]+)\.(GLOBAL|INDO)\b/g,'$1 for $2').replace(/\{\s*"n"\s*:\s*(\d+)\s*\}/g,'a sample of $1').replace(/`?\bBOND_FR_MATH\b`?/g,'the bond method').replace(/\bSIZING §/g,'the sizing method §');
  s=s.replace(/, book (?=(?:INDO|GLOBAL)\b)/g,', ').replace(/\(\s*[A-Z][a-z]+; stamps front-?matter[^()]*\)/g,'').replace(/;\s*`?status: ?(?:judged|attacked)`?(?=\s*[;.,)])/gi,'').replace(/\s*\(frontier tier\)/gi,'');
  const team=rdTeam();if(team)s=s.replace(new RegExp(`\\b(${team})\\s*\\((?:BEAR|JUDGE)\\)`,'gi'),'$1');
  RD_KEYS.concat('BEAR','JUDGE').forEach(k=>{const n=personaOf(k);if(n)s=s.replace(new RegExp(`\\b${n.toUpperCase()}\\b`,'g'),n);});
  s=s.replace(/\bJUDGE\b/g,'Judge').replace(/\bBEAR\b/g,'Bear').replace(/\bANALYST\b/g,'analyst');
  RD_KEYS.forEach(k=>{const n=personaOf(k);if(!n||!s.includes(k))return;s=s.replace(new RegExp(`\\b(${n})\\b([\\s,/(—–-]{1,4})${k}\\b`,'gi'),(x,a,b)=>a+b+ROLE_WORD[k]).replace(new RegExp(`\\b${k}\\b([\\s,/(—–-]{1,4})(?=${n}\\b)`,'gi'),(x,b)=>ROLE_WORD[k]+b);});
  return s;
}
const RD_ABBR=/(?:^|[\s(])(?:e\.g|i\.e|vs|no|nos|cf|pt|incl|excl|est|approx|c|p|pp|art)$/i;
const RD_SAY=[[/\b(?:the )?(?:thesis |case )?lint(?:er)?(?: script)?:? (?:is |was )?(?:pass(?:es|ed)?|clean)\b(?: clean(?:ly)?| ?[:=]? ?true)?/gi,'the format check passed'],[/\b(?:the )?(?:thesis )?lint(?:er)?(?=[’']s\b)/gi,'the format check'],[/\b(?:the )?(?:thesis )?lint(?:er)?\b(?![-’'])/gi,'the format check'],[/\bstage logs?\b(?:\.[a-z_]+)*/gi,'log of steps'],[/\bfront-?matter\b/gi,'file header'],[/\bmonotonic(?= (?:draft|stage|log|stamps?|time ?stamps?|chain|sequence|order))/gi,'orderly'],[/\bmonotonic(?:ally)?\b/gi,'in order'],
  [/\bdist(?:ance)? to kill\b/gi,'distance to the stop'],[/\bdist to target\b/gi,'distance to the target'],[/\bkill levels\b/gi,'stops'],[/\bkill level\b/gi,'stop'],[/\bkill price\b/gi,'stop price'],[/\bprice[- ]kill\b/gi,'price stop'],[/\bkill (?=~?(?:Rp|HK\$|US\$|\$)?\d)/gi,'stop '],
  [/\ba PASS\b/g,'an approval'],
  [/\bin-repo\b/gi,'in the fund’s files'],[/\bQC\b/g,'quality control'],[/\bmtime\b/gi,'file time'],[/\bdatapack\b/gi,'data pack']];
const RD_KILL=/^\\b(?:dist\(\?:ance\)\? to )?(?:kill|price\[- \]kill)\b/;                                       // where the writer tells the two apart ("not a stop"), his own word stays
const rdSaid=s=>(/\bnot an? (?:\w+ )?stop\b/i.test(s)?RD_SAY.filter(([a])=>!RD_KILL.test(a.source)):RD_SAY).reduce((t,[a,b])=>t.replace(a,(x,...r)=>{const at=r[r.length-2],all=r[r.length-1],pre=typeof all==='string'?all.slice(0,at):'';return b&&(/(?:^|\n|[.!?:]\s|\*\*|\n\s*(?:\d+[.)]|[-*])\s)$/.test(pre)||(/^[A-Z][a-z]/.test(x)&&/(?:^|[.!?]\s+|\n\s*)$/.test(pre)))?Cap(b):b;}),s);
/* bold marks whose partner was cut off with a heading, and single code marks */
function rdPairs(s){
  const join=x=>x.replace(/\*\*([^*\n]{1,240})\n[ \t]*(?![-*•#>|]|\d+[.)]\s)([^*\n]{1,240})\*\*/g,'**$1 $2**');   // bold words that run over the end of a line; three times, because a match may begin at a closing mark
  return join(join(join(String(s)))).split(/(\n[ \t]*\n)/).map(p=>{const at=[...p.matchAll(/\*\*/g)].map(m=>m.index),drop=new Set();let open=null;if(!at.length)return p;
    at.forEach(i=>{const b=p[i-1]||' ',a=p[i+2]||' ';if(open==null){if(/\S/.test(a)&&!/[\w.,;:!?)%\]]/.test(b))open=i;else drop.add(i);}else if(/\S/.test(b))open=null;else{drop.add(open);open=i;}});if(open!=null)drop.add(open);
    let o='',k=0;[...drop].sort((x,y)=>x-y).forEach(i=>{o+=p.slice(k,i);k=i+2;});return o+p.slice(k);}).join('').replace(/`/g,'');
}
const rdCalm=(x,i,all)=>{const w=x==='WARN'?'warning':x.toLowerCase();return/(?:(?:^|\n)[ \t]*(?:[-*][ \t]+|\d+[.)][ \t]+)?|[.!?]\s+)(?:\*\*)?$/.test(all.slice(0,i))?Cap(w):w;};   // the results of a check, without the capitals
const rdFix=s=>rdSaid(rdPairs(s)).replace(/\bNO (?=VETO\b)/g,'No ').replace(/ ?\(APPROVE\)/g,'').replace(/[ \t]*\(Aldrich; also sets verdict:[^()\n]*\)/g,'').replace(/\b(?:PASS|FAIL|WARN|NONE|STALE|VETO)\b/g,rdCalm)
  .replace(/((?:^|\n)[ \t]*(?:[-*][ \t]+|\d+[.)][ \t]+)?|[^\s.][.!?](?:\*\*)?[ \t]+)(\*\*)?(approved (?=at |…)|clear with notes\b|pass at a price\b|none on\b)/g,(m,a,b,c)=>/\b(?:vs|incl|approx|resp|no)\.(?:\*\*)?[ \t]+$/i.test(a)?m:a+(b||'')+Cap(c)).replace(/\bEdge tag:\s*(?:\*\*)?(?:\([a-z]\)\s*)?[a-z]+(?:\s*\([a-z]\))?(?:\*\*)?\s*(?:[.—–:-]+\s*)?([a-z]?)/gi,(x,c)=>c.toUpperCase()).replace(/\s*(?:→|->)\s*(?=[*_`]|$)/gm,' to ').replace(/\b([Tt]he) the\b/g,'$1').replace(/(\b(?:a|weekly|recent|own-book|pending|waiting|open|live|new|existing|no|every|each|current)|%\/yr|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)) the (South|North) Book\b/gi,'$1 $2 Book').replace(/(\S+)([.!?]["”’')*]{0,3}\s+)(the|odds of|gain at|loss at|expected|size)\b/g,(x,w,m,t)=>RD_ABBR.test(' '+w)?x:w+m+Cap(t)).replace(/([^\s#])([ \t]+)#{2,}[ \t]+(?=\S)/g,'$1$2').replace(/(["“'(\[])#{2,}[ \t]+/g,'$1').replace(/([’']s) approved at\b/g,'$1 approval at').replace(/(the format check passed)( \()the format check passed[,;:]? */gi,'$1$2').replace(/(^|\n[ \t]*\n|\n(?=[ \t]*(?:[-*]|\d+[.)])[ \t]))([ \t\n]*(?:[-*][ \t]+|\d+[.)][ \t]+)?(?:\*\*)?)([a-z])(?=[a-z]* )/g,(x,a,b,c)=>a+b+c.toUpperCase());
const rdMemo=(s,fund)=>rdFix(memo(rdRaw(s),fund)),rdFlat=(s,fund)=>rdFix(flat(rdRaw(s),fund));
const rdDate=at=>rdWhen(at,true).split(',')[0];
const rdN=(x,d=2)=>validNumber(x)?String(Number(Number(x).toFixed(Math.abs(x)<.1&&x!=0?3:d))).replace('-',MINUS):'—';
const rdWhen=(s,full)=>{const m=memo(String(s||'')),y=String(RS.index&&RS.index.asof||'').slice(0,4);return full||!y?m:m.replace(new RegExp(' '+y+'(?=,|$)'),'');};
const rdVerdict=t=>{const m=Number(t.size_multiplier);return yes(t)&&validNumber(t.size_multiplier)&&m>0&&m<1&&!SIZE_WORD[m]?`Approved at ${fmt(m*100,0)}% of the size`:verdictWord(t.verdict,t.size_multiplier);};
const rdHolding=t=>records(shell(()=>H[t.book])).find(h=>h.ticker===t.ticker)||null;
async function rdBooks(){for(let i=0;i<30&&!shell(()=>Array.isArray(H.INDO)&&Array.isArray(H.GLOBAL)&&!!S);i++)await sleep(80);}   // the shell loads the holdings; on a first visit they come a moment later
const rdPaid=t=>{const h=held(t)?rdHolding(t):null,p=h&&validNumber(h.price)&&validNumber(h.pnl_pct)&&Number(h.pnl_pct)>-100?h.price/(1+h.pnl_pct/100):null,c=h&&h.ccy==='IDR'?1:100;return p==null?null:Math.round(p*c)/c;};   // as exact as it is printed, so that the shares worked out from it agree with it
const rdRole={ANALYST_GLOBAL:'analyst for the North Book',ANALYST_INDO:'analyst for the South Book',BEAR:'the Bear',JUDGE:'the Judge',RISK_OFFICER:'risk officer',PM_GLOBAL:'portfolio manager, North Book',PM_INDO:'portfolio manager, South Book'};
const rdFell=(x,d=1)=>{const r=Number(Number(x).toFixed(d));return r>0?`up ${fmt(r,d)}%`:r<0?`down ${fmt(-r,d)}%`:'unchanged';};

/* what became of the case, in one or two sentences; every figure comes from the feeds */
function rdNoOrder(t,w){
  const s=String(w||''),m=/([\d.]+)%[^%]*minimum tranche/.exec(s),own=shell(()=>heldSet().has(t.ticker));
  if(m)return `${own?'The fund already owns the share, and what':'What'} is left to buy is smaller than ${own?'its':'the fund’s'} smallest order, ${m[1]}% of the book.`;
  if(/at or above target/.test(s))return'The position already has its full size.';
  if(/below one board lot/.test(s))return'What is left to buy is less than one board lot, the smallest amount the exchange trades.';
  return s?`There is no order yet: ${flat(s,true)}.`:'There is no order yet.';
}
function rdState(t){
  const s=stateOf(t),b=bookName(t.book),on=t.price_asof?`${t.price_intraday?' during trading':''} on ${dayShort(t.price_asof)}`:'';
  const away=ref=>{if(!validNumber(t.price)||!validNumber(ref)||!(t.price>0))return'';const fall=(1-ref/t.price)*100;return ` The share ${t.price_intraday?'stood':'closed'} at ${px(t.price,t)}${on}${fall<=0?', within that limit':fall>=.05?`, so it has to fall ${fmt(fall,1)}% first`:''}.`;};
  if(s==='held'){const h=rdHolding(t),nav=shell(()=>S.books[t.book].nav),w=h&&validNumber(h.mv)&&Number(nav)>0?h.mv/nav*100:null,paid=rdPaid(t);
    return `The fund owns the share${w!=null?`. It makes up ${fmt(w,1)}% of the ${b}`:''}${paid!=null?`${w!=null?' and was':'. It was'} bought at ${px(paid,t)}`:''}.`+(h&&validNumber(h.pnl_pct)?` At ${px(h.price,t)}${on} the position is ${rdFell(h.pnl_pct)}.`:'');}
  if(s==='ordered'){const lim=validNumber(t.es.limit)?t.es.limit:t.entry,most=validNumber(lim)&&validNumber(t.max_chase_pct)&&Number(t.max_chase_pct)>0?lim*(1+t.max_chase_pct/100):null;
    if(!validNumber(lim))return'An order to buy is in the market for the next open.';return `An order to buy at ${px(lim,t)}${most==null?' or less':''} is in the market for the next open.${most==null?'':` The fund pays ${px(most,t)} at most.`}${away(most==null?lim:most)}`;}
  if(s==='waiting'){if(!validNumber(t.entry))return'The fund waits for its price.';const more=validNumber(t.es.max_fill)&&Number(t.es.max_fill)>Number(t.entry);return `The fund waits for its price. It buys at ${px(t.entry,t)}${more?` and pays ${px(t.es.max_fill,t)} at most`:''}.${away(more?t.es.max_fill:t.entry)}${validNumber(t.price)&&validNumber(t.target)&&Number(t.price)>Number(t.target)?' The price is above the target of the case, so the case is out of date until an analyst writes it again.':''}`;}
  if(s==='blocked')return `A fund limit holds the purchase back${t.es.why?`: ${flat(t.es.why,true)}`:''}.`;
  if(s==='back')return `The fund took its order back${t.es.asof?` on ${rdDate(t.es.asof)}`:''}. The portfolio manager has to decide anew before another one goes out.`;
  if(s==='none')return rdNoOrder(t,t.es.why);
  if(s==='withdrawn'){const w=asArray(t.stages).map(asArray).filter(x=>x[0]==='withdrawn').pop();return `The fund withdrew the case${w&&w[2]?` on ${rdDate(w[2])}`:''} and bought nothing. The reason stands under the size.`;}
  if(t.verdict==='REVISE'){const next=records(RS.index&&RS.index.theses).filter(x=>x.ticker===t.ticker&&x.id!==t.id&&x.verdict&&ruledAt(x)>ruledAt(t)).sort((a,b)=>ruledAt(a)<ruledAt(b)?-1:1)[0];
    return next?`${theJudge()} sent the case back to ${analystOf(t.book)}. A new case on the share followed: ${lower(rdVerdict(next))} on ${rdDate(ruledAt(next))}.`:`${theJudge()} sent the case back to ${analystOf(t.book)}, who has to rebuild it before it can be ruled on.`;}
  if(t.verdict==='KILL')return why(t)||'No reason is on file.';
  return'The case is still being argued. There is no ruling yet.';
}
function rdSince(k){                     // two weeks are too short to say who was right
  const n=k?daysSince(k.killed):null;if(!k||n==null||n>=14||!validNumber(k.move_pct))return sinceWords(k);
  return `Since ${day(k.killed)} the share has ${moved(k.move_pct)}${validNumber(k.bench_pct)?` and its benchmark has ${moved(k.bench_pct)}`:''}. That is too short a time to tell whether the ruling was right.`;
}
const rdOutcome=(d,id)=>{const k=isRecord(d.kill_outcome)?d.kill_outcome:null,r=records(RS.index&&RS.index.kill_scorecard&&RS.index.kill_scorecard.rows).find(x=>x.thesis_id===id);return k&&validNumber(k.move_pct)?k:r||null;};
function rdHead(t,d){
  const r=lastRuling(t),bear=!!r&&r[0]==='killed'&&!t.judged,by=r?String(r[1]||''):t.verdict?theJudge():analystOf(t.book);
  const role=!t.verdict?'analyst':by===personaOf('BEAR')?'the Bear':by===personaOf('JUDGE')?'the Judge':'';
  const at=ruledAt(t),k=t.verdict==='KILL'?rdOutcome(d,t.id):null;
  return{by,role,bear,at,verdict:rdVerdict(t),ok:yes(t),state:rdState(t),since:k?rdSince(k):'',
    line:`${by}${role?`, ${role}`:''}${at?`, ${rdWhen(at,true)}`:''}${bear?', before the case reached the Judge':''}`};
}

/* ---- who did what: one portrait a person, in the order they came in ---- */
const RD_DID={draft:'wrote the case','draft-rescue':'wrote the case',phase2:'set it against the price',attacked:'attacked it',re_attacked:'attacked again',revision:'answered',revised:'answered',revise:'answered',judged:'ruled',killed:'stopped it',
  verdict_stamped:'confirmed the ruling',judge_restamp:'confirmed the ruling',risk_checked:'checked the risk',risk:'checked the risk',risk_restamp:'checked the risk again',vetoed:'blocked the purchase',withdrawn:'withdrew the case',sized:'set the size',pm_restamp:'confirmed the size'};
function rdPeople(t,d){
  const m=new Map(),log=records(d.stage_log),rules=s=>/^judged$/.test(s.stage)||(s.role==='JUDGE'&&/^revis/.test(s.stage)),last=log.map(rules).lastIndexOf(true);
  log.forEach((s,i)=>{const who=String(s.actor||personaOf(s.role)||'').trim();if(!who)return;
    if(!m.has(who))m.set(who,{who,role:s.role||'',acts:[]});
    let did=RD_DID[s.stage]||lower(words(s.stage));if(rules(s))did='ruled earlier';
    if(i===last)did=t.verdict==='KILL'?'rejected it':t.verdict==='REVISE'?'sent it back':yes(t)?`${lower(rdVerdict(t)).replace(/^approved/,'approved it')}`:'ruled';
    if(/^set the size$/.test(did)&&validNumber(t.pm_pct))did=`set the size: ${rdN(t.pm_pct)}% of the book`;
    const p=m.get(who),a=p.acts.find(x=>x.did===did);if(a){a.n++;a.at=s.at;}else p.acts.push({did,at:s.at,n:1});});
  return [...m.values()];
}
const rdAct=a=>`${a.n>1&&a.did==='ruled earlier'?'ruled':a.did}${a.n>1?` ${a.n===2?'twice':a.n+' times'}${a.did==='ruled earlier'?' earlier':''}, last`:','} ${rdWhen(a.at).replace(/ /g,'\u00a0')}`;
const rdCrew=(t,d)=>{const p=rdPeople(t,d);return p.length?`<ul class="rs-crew" aria-label="Who did what">${p.map(x=>`<li>${face(x.who,40)}<div><b>${esc(x.who)}</b>${x.acts.map(a=>`<span class="t">${esc(rdAct(a))}</span>`).join('')}</div></li>`).join('')}</ul>`:'';};

/* ---- the levels on one track ---- */
function rdPoints(t){
  const paid=rdPaid(t),ref=paid!=null?paid:validNumber(t.entry)?Number(t.entry):null,stop=stopFor(t),off=v=>ref?(v/ref-1)*100:null,out=[];
  if(stop!=null)out.push({k:'stop',name:'Stop',v:stop,off:off(stop)});
  if(ref!=null)out.push({k:'in',name:paid!=null?'Paid':yes(t)?'Buying price':'Price proposed',v:ref,off:null});
  if(validNumber(t.target))out.push({k:'goal',name:'Target',v:Number(t.target),off:off(Number(t.target))});
  if(validNumber(t.price))out.push({k:'now',name:t.price_asof?`Price on ${dayShort(t.price_asof)}`:'Last price',v:Number(t.price),off:off(Number(t.price))});
  return out;
}
function rdTrack(t,W){
  const P=rdPoints(t),ccy=ccyOf(t),val=v=>ccy==='HKD'?fmt(v,2):pxFmt(v,ccy);if(P.length<2)return'';
  const vs=P.map(p=>p.v),lo=Math.min(...vs),hi=Math.max(...vs);if(!(hi>lo))return'';
  const pad=7,X=v=>pad+(v-lo)/(hi-lo)*(W-2*pad),by=k=>P.find(p=>p.k===k),stop=by('stop'),ref=by('in'),goal=by('goal'),now=by('now'),y=40;
  const bar=(a,b,c)=>a&&b?`<rect class="bar" x="${Math.min(X(a.v),X(b.v)).toFixed(1)}" y="${y-3}" width="${Math.abs(X(b.v)-X(a.v)).toFixed(1)}" height="6" fill="var(--${c})"/>`:'';
  const sign=o=>o==null?'':signed(o,1,'%'),low=P.filter(p=>p.k!=='now').sort((a,b)=>a.v-b.v).map(p=>{const s=sign(p.off),w=Math.max(val(p.v).length*8,(p.name.length+(s?s.length+1:0))*6.3)+4;return{...p,s,w,x:Math.max(w/2,Math.min(W-w/2,X(p.v)))};});
  for(let r=0;r<4;r++){low.forEach((p,i)=>{if(i){const q=low[i-1],need=(p.w+q.w)/2+8;if(p.x-q.x<need)p.x=q.x+need;}});for(let i=low.length-1;i>=0;i--){const p=low[i];p.x=Math.min(p.x,W-p.w/2);if(i<low.length-1){const q=low[i+1],need=(p.w+q.w)/2+8;if(q.x-p.x<need)p.x=q.x-need;}}}
  let s=`<line x1="${pad}" x2="${W-pad}" y1="${y}" y2="${y}" stroke="var(--hair)"/>`+bar(stop,ref,'down')+bar(ref,goal,'up');
  low.forEach(p=>{const x=X(p.v);s+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y-9}" y2="${y+9}" stroke="var(--ink)" stroke-width="2"/>`+(Math.abs(p.x-x)>6?`<polyline points="${x.toFixed(1)},${y+9} ${p.x.toFixed(1)},${y+17}" fill="none" stroke="var(--dim)"/>`:'')+
    `<text class="v" x="${p.x.toFixed(1)}" y="${y+32}" text-anchor="middle">${esc(val(p.v))}</text><text x="${p.x.toFixed(1)}" y="${y+48}" text-anchor="middle">${esc(p.name)}${p.s?` <tspan class="${p.off<0?'down':'up'}">${esc(p.s)}</tspan>`:''}</text>`;});
  if(now){const x=X(now.v),lab=`${now.name} ${val(now.v)}`,w=lab.length*6.9,a=x<w/2?'start':x>W-w/2?'end':'middle';
    s+=`<text x="${(a==='start'?0:a==='end'?W:x).toFixed(1)}" y="16" text-anchor="${a}">${esc(now.name)} <tspan class="v">${esc(val(now.v))}</tspan></text><line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="22" y2="${y-7}" stroke="var(--ink)"/><circle cx="${x.toFixed(1)}" cy="${y}" r="6.5" fill="var(--ink)" stroke="var(--panel)" stroke-width="2"/>`;}
  return `<svg viewBox="0 0 ${W} 92" role="img" aria-label="${esc(P.map(p=>`${p.name} ${val(p.v)}`).join(', '))}">${s}</svg>`;
}

/* ---- the share over the year, with the rulings and the levels the case set ---- */
const rdWeek=(pts,d)=>{const at=dayMs(d);if(at==null)return-1;let i=-1;pts.forEach((p,k)=>{if(dayMs(p[0])<=at)i=k;});return i<0||at-dayMs(pts[i][0])>13*864e5?-1:i;};
function rdPlot(o,W){
  const pts=asArray(o.pts).filter(p=>dayMs(p[0])!=null&&validNumber(p[1]));if(pts.length<3)return'';
  const H=o.h||290,slim=W<460,ps=pts.map(p=>Number(p[1])),pl=Math.min(...ps),ph=Math.max(...ps),all=records(o.levels).filter(l=>validNumber(l.v)),room=(ph-pl||ph*.1)*1.6;
  const lv=all.filter(l=>l.v<=ph+room&&l.v>=pl-room),lo0=Math.min(pl,...lv.map(l=>l.v)),hi0=Math.max(ph,...lv.map(l=>l.v)),sp=(hi0-lo0)||hi0*.1||1,lo=lo0-sp*.05,hi=hi0+sp*.07;
  const marks=records(o.marks).map(m=>({...m,i:rdWeek(pts,m.date)})).filter(m=>m.i>=0);
  const step=niceStep((hi-lo)/4),ticks=[];for(let v=Math.ceil(lo/step)*step;v<=hi&&ticks.length<10;v+=step)ticks.push(v);
  const f=o.fmt,padL=Math.max(...ticks.map(v=>f(v).length))*6.6+10,labs=[...lv.map(l=>({t:l.name,v:l.v,c:l.color})),{t:o.live?'During trading':'Last close',v:ps[ps.length-1],c:'var(--ink)',now:true}];
  const padR=slim?46:Math.max(...labs.map(l=>l.t.length*6.3+f(l.v).length*7.4))+16,padB=28,iw=W-padL-padR,t0=dayMs(pts[0][0]),t1=dayMs(pts[pts.length-1][0]),X=ms=>padL+(ms-t0)/((t1-t0)||1)*iw;
  // every label takes the first place, counted from the latest mark, where it touches no other label and no other line
  const done=[];marks.sort((a,b)=>b.i-a.i).forEach(m=>{const x=X(dayMs(pts[m.i][0])),w=m.label.length*6.7,at=side=>side?x-w-6:x+6;let best=null;
    for(let r=0;r<4&&!best;r++)for(const side of [0,1]){const l=at(side);if(l<0||l+w>W-4)continue;if(done.some(q=>(q.r===r&&l<q.l+q.w+10&&q.l<l+w+10)||(r>=q.r&&l<q.x&&q.x<l+w)||(q.r>=r&&q.l<x&&x<q.l+q.w)))continue;best={r,side,l,w,x};break;}
    best=best||{r:Math.min(3,done.length),side:x+w+8>W-4?1:0,l:0,w:0,x};done.push(best);m.y=13+best.r*17;m.x=best.side?x-6:x+6;m.a=best.side?'end':'start';});
  const padT=marks.length?24+Math.max(...done.map(q=>q.r))*17:10,ih=H-padT-padB,Y=v=>padT+(1-(v-lo)/(hi-lo))*ih,px0=i=>X(dayMs(pts[i][0]));
  let s=ticks.map(v=>`<line x1="${padL}" x2="${(padL+iw).toFixed(1)}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="grid"/><text x="${padL-7}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${esc(f(v))}</text>`).join('')+graduated(timeUnits(t0,t1),X,padT+ih+4,6);
  const from=marks.length&&o.from?Math.min(px0(Math.max(0,rdWeek(pts,o.from))),padL+iw-40):padL;
  lv.forEach(l=>{s+=`<line x1="${from.toFixed(1)}" x2="${(padL+iw).toFixed(1)}" y1="${Y(l.v).toFixed(1)}" y2="${Y(l.v).toFixed(1)}" stroke="${l.color}" stroke-width="1.5" stroke-dasharray="6 4"/>`;});
  marks.forEach(m=>{const x=px0(m.i);s+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${m.y-10}" y2="${(Y(ps[m.i])-5).toFixed(1)}" stroke="var(--agent-mark)" stroke-width="1"/>`;});
  s+=`<polyline fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round" points="${pts.map((p,i)=>`${px0(i).toFixed(1)},${Y(ps[i]).toFixed(1)}`).join(' ')}"/>`;
  marks.forEach(m=>{const q=`<circle cx="${px0(m.i).toFixed(1)}" cy="${Y(ps[m.i]).toFixed(1)}" r="5" fill="var(--agent-mark)" stroke="var(--panel)" stroke-width="2"/><text class="r${m.ok?'':' no'}" x="${m.x.toFixed(1)}" y="${m.y}" text-anchor="${m.a}">${esc(m.label)}</text>`;s+=m.href?`<a href="${esc(m.href)}" aria-label="${esc(m.label)}">${q}</a>`:q;});
  const e=labs.map(l=>({...l,y:Y(l.v)})).sort((a,b)=>a.y-b.y);e.forEach((q,k)=>{q.py=Math.max(q.y,k?e[k-1].py+16:padT+4);});if(e.length&&e[e.length-1].py>padT+ih){e[e.length-1].py=padT+ih;for(let k=e.length-2;k>=0;k--)e[k].py=Math.min(e[k].py,e[k+1].py-16);}
  e.forEach(q=>{const x=padL+iw;s+=(q.now?`<circle cx="${x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4" fill="var(--ink)"/>`:'')+(Math.abs(q.py-q.y)>3?`<line x1="${(x+3).toFixed(1)}" x2="${(x+9).toFixed(1)}" y1="${q.y.toFixed(1)}" y2="${q.py.toFixed(1)}" stroke="var(--dim)"/>`:'')+
    `<text x="${(x+12).toFixed(1)}" y="${(q.py+4.5).toFixed(1)}">${slim?'':esc(q.t)+' '}<tspan class="v"${q.now?'':` style="fill:${q.c}"`}>${esc(f(q.v))}</tspan></text>`;});
  return `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${esc(o.title)}"><title>${esc(o.title)}</title>${s}<g class="hov"></g></svg><div class="ctip" hidden></div>`;
}
function rdDraw(host,o){                 // draws at the real width and answers the pointer and the arrow keys
  if(!host)return;const pts=asArray(o.pts);let at=null;
  const show=i=>{const svg=host.querySelector('svg'),g=host.querySelector('.hov'),tip=host.querySelector('.ctip');if(!svg||!g||!tip)return;if(i==null){g.innerHTML='';tip.hidden=true;at=null;return;}
    at=Math.max(0,Math.min(pts.length-1,i));const pl=svg.querySelector('polyline[stroke-width="2.2"]').getAttribute('points').split(' ')[at].split(','),x=+pl[0],W=svg.viewBox.baseVal.width,k=svg.clientWidth/W;
    g.innerHTML=`<line x1="${x}" x2="${x}" y1="22" y2="${svg.viewBox.baseVal.height-26}" stroke="var(--ink2)"/><circle cx="${x}" cy="${pl[1]}" r="4.5" fill="var(--ink)" stroke="var(--panel)" stroke-width="2"/>`;
    const m=records(o.marks).filter(z=>rdWeek(pts,z.date)===at).map(z=>z.label);tip.innerHTML=`<b>Week of ${esc(day(pts[at][0]))}</b><div class="r"><span>${o.live&&at===pts.length-1?'During trading':'Close'}</span><span>${esc(o.fmt(Number(pts[at][1])))}</span></div>${m.length?`<div class="muted">${esc(m.join('. '))}</div>`:''}`;
    tip.hidden=false;const right=x*k>host.clientWidth*.55;tip.style.left=right?'auto':`${x*k+12}px`;tip.style.right=right?`${host.clientWidth-x*k+12}px`:'auto';tip.style.top='26px';};
  host.onpointermove=e=>{const svg=host.querySelector('svg');if(!svg)return;const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*(svg.viewBox.baseVal.width/(r.width||1)),q=svg.querySelector('polyline[stroke-width="2.2"]').getAttribute('points').split(' ').map(z=>+z.split(',')[0]);let b=0;q.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(q[b]-x))b=i;});show(b);};
  host.onpointerleave=()=>show(null);
  host.onkeydown=e=>{if(e.key==='Escape')return show(null);if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();show(at==null?pts.length-1:at+(e.key==='ArrowRight'?1:-1));};
  fitted(host,W=>{host.innerHTML=rdPlot(o,W);});
}
const rdSeries=t=>{const p=RS.prices;return p&&isRecord(p.series)?asArray(p.series[t]).filter(x=>dayMs(asArray(x)[0])!=null&&validNumber(asArray(x)[1])):[];};
const rdLive=t=>asArray(RS.prices&&RS.prices.intraday).includes(t);          // the last bar was taken in the middle of trading
async function rdPrices(){const p=await feed('research_prices');if(isRecord(p))RS.prices=p;return RS.prices;}
const rdUnits=t=>{const c=ccyOf(t);return v=>c==='IDR'?fmt(v,0):fmt(v,Math.abs(v)>=100?0:2);};
function rdCasePlot(t){
  const pts=rdSeries(t.ticker);if(pts.length<3)return null;const stop=stopFor(t),at=ruledAt(t)||t.drafted,lv=[];
  if(validNumber(t.target))lv.push({name:'Target',v:Number(t.target),color:'var(--up)'});
  if(validNumber(t.entry))lv.push({name:yes(t)?'Buying price':'Price proposed',v:Number(t.entry),color:'var(--ink2)'});
  if(stop!=null)lv.push({name:'Stop',v:stop,color:'var(--down)'});
  return{pts,live:rdLive(t.ticker),levels:lv,from:at,fmt:rdUnits(t),marks:at?[{date:at,label:`${rdVerdict(t)}, ${dayShort(memoDay(at))}`,ok:yes(t)}]:[],title:`${nm(t)}, weekly closing price over the past year`};
}
const memoDay=at=>{const m=/^(\d{1,2}) (\w{3}) (\d{4})/.exec(rdWhen(at,true));if(!m)return String(at||'').slice(0,10);const k=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m[2])+1;return `${m[3]}-${String(k).padStart(2,'0')}-${m[1].padStart(2,'0')}`;};

/* ---- the argument ---- */
const rdSec=(d,re)=>records(d.sections).find(s=>re.test(String(s.heading||'').replace(/_/g,' ')));
function rdSay(text,o){const q=o||{},h=mdx(rdMemo(text,q.fund));return `<div class="rs-say rbody${q.voice?' vo':''}${!q.paper&&!q.slim&&h.length>1100&&!/<table/.test(h)?' rd-cols':''}">${h}</div>`;}
function rdFirst(md,fund){                // the first words of a long text, without its tables and its signature line
  const t=rdFlat(String(md||'').replace(/^\s*\|.*$/gm,'').trim(),fund).replace(/^\((?=[^)]*\b(?:absolute|deterministic)\b)[^)]*\)\s*/i,'').replace(/^[A-Z][A-Za-z]+ \([^)]{3,24}\), \d{1,2} \w{3} \d{4}(?:, \d\d:\d\d)?[.:]?\s*/,'').replace(/^[|\s]+/,'').replace(/^(?:[—–-]|\d{1,2}[.)])\s+/,'');
  return t?cut(Cap(t),130):'A table';
}
function rdFold(s,o){                    // one long text, folded, with its first words as the summary
  const q=o||{},fund=rdGroup(s)==='size';
  if(q.paper)return `<h3>${esc(q.name||headingOf(s))}</h3>${rdSay(s.markdown,{paper:true,fund})}`;
  return `<details class="rs-d"${q.open?' open':''}><summary><div><b>${esc(q.name||headingOf(s))}</b><span>${esc(rdFirst(s.markdown,fund))}</span></div></summary><div>${rdSay(s.markdown,{fund})}</div></details>`;
}
function rdNames(list){                  // the same heading twice gets a number
  const n=new Map();list.forEach(s=>n.set(headingOf(s),(n.get(headingOf(s))||0)+1));const at=new Map();
  return list.map(s=>{const h=headingOf(s);if(n.get(h)<2)return h;at.set(h,(at.get(h)||0)+1);return `${h}, ${at.get(h)} of ${n.get(h)}`;});
}
const rdFolds=(list,o)=>{const nmz=rdNames(list).map(n=>n.replace(/^What it is worth, and the sums/,'How the value was worked out').replace(/^Phase 2: market data, entry, ev$/i,'The case set against the price'));return list.map((s,i)=>rdFold(s,{...(o||{}),name:nmz[i]})).join('');};
function rdIdeaParts(text){
  const re=/\*\*\s*((?:Market believes|Why wrong|(?:What\s+)?proves us wrong|Edge (?:taxonomy|claim))[^*\n]{0,110}?)[\s:.]*\*\*[\s:]*/gi,t=String(text||''),out=[];let m,at=0,cur={label:'',body:''};out.push(cur);
  while((m=re.exec(t))){cur.body=t.slice(at,m.index);cur={label:m[1],body:''};out.push(cur);at=re.lastIndex;}
  cur.body=t.slice(at);return out.map(p=>({label:p.label,body:p.body.replace(/\n\s*(?:[-*]|\d+\.)\s*$/,'').trim()})).filter(p=>p.body);
}
const rdBy=(who,what)=>`<div class="rs-by">${face(who,32)}<span><b class="rd-who">${esc(who)}</b>${what?`, ${esc(what)}`:''}</span></div>`;
const rdDraft=t=>t.judged?'<p class="rd-note">Written before the attack and the ruling. Prices, odds and returns in this part can differ from the final ones.</p>':'';
const rdCash=b=>{const x=asRecord(asRecord(asRecord(ledger().house_view).books)[b]).rf_annual_pct;return validNumber(x)?Number(x):null;};      // what the book earns on its cash, a year
function rdIdea(t,d,paper){
  const s=rdSec(d,/^variant perception/i);if(!s)return'';const who=analystOf(t.book),P=rdIdeaParts(s.markdown),get=re=>P.filter(p=>re.test(p.label)).map(p=>p.body).join('\n\n');
  const by=paper?'':rdBy(who,`${rdRole['ANALYST_'+t.book]||'analyst'}${t.drafted?`, ${rdWhen(t.drafted,true)}`:''}`),cell=(h,b,w)=>b?`<div${w?' class="w"':''}><h3>${esc(h)}</h3>${rdSay(b,{paper,voice:true,slim:!w})}</div>`:'';
  const a=get(/^market/i),b=get(/^why/i),c=get(/proves us/i),e=get(/^edge/i),rest=P.filter(p=>!p.label).map(p=>p.body).join('\n\n');
  if(!a&&!b)return by+rdDraft(t)+rdSay(s.markdown,{paper,voice:true});
  return `${by}${rdDraft(t)}<div class="${paper?'':'rd-grid'}">${rest?cell('In short',rest,1):''}${cell('What the market believes',a)}${cell(`Why ${who} disagrees`,b)}${cell(`What would prove ${who} wrong`,c,1)}${cell('Where the edge comes from',e,1)}</div>`;
}
/* the financial model */
const rdUnit=m=>{const u=String(m.unit||''),k=/^bn\b/.test(u)?'billions':/^m\b/.test(u)?'millions':'',x=/\(([^)]+)\)/.exec(u);return{line:`${Cap(MONEY[m.currency]||m.currency||'')}${k?`, ${k}`:''}`,extra:x?memo(x[1]):''};};
function rdModel(m){
  if(!isRecord(m)||!asArray(m.years).length)return'';const Y=asArray(m.years).map(String),fc=Y.map(y=>/E$/i.test(y)),L=asRecord(m.lines),yr=y=>y.replace(/^FY/i,'').replace(/[AE]$/i,'');
  const keys=['revenue','nii','ppnr','ebit','net_income','eps','dps','bvps'].filter(k=>asArray(L[k]).some(validNumber)).concat(Object.keys(L).filter(k=>!LINE[k]&&asArray(L[k]).some(validNumber)));if(!keys.length)return'';
  const per=k=>/^(eps|dps|bvps)$/.test(k),dec=k=>{const v=asArray(L[k]).filter(validNumber).map(x=>Math.abs(x)).filter(x=>x>0),lo=Math.min(...v),hi=Math.max(...v);return hi>=1000||per(k)&&v.every(x=>Number.isInteger(x))?0:hi>=100?(per(k)?0:1):lo<1?Math.min(4,1-Math.floor(Math.log10(lo))):per(k)?2:1;};
  const na=fc.filter(x=>!x).length,ne=fc.length-na,past=i=>!fc[i]&&i<Y.length-4&&i<fc.lastIndexOf(false),old=Y.some((_,i)=>past(i)),cl=i=>`num${fc[i]?' f':''}${past(i)?' old':''}`;   // a phone shows the last four years, among them one reported year
  const row=(l,c,f)=>`<tr${c?` class="${c}"`:''}><td>${esc(l)}</td>${Y.map((_,i)=>`<td class="${cl(i)}">${f(i)}</td>`).join('')}</tr>`,val=(k,i)=>validNumber(asArray(L[k])[i])?Number(L[k][i]):null;
  const grow=(k,i)=>{const a=i?val(k,i-1):null,b=val(k,i);return a==null||b==null||a<=0?'':esc(signed((b/a-1)*100,0,'%'));},marg=i=>{const a=val('revenue',i),b=val('ebit',i);return a>0&&b!=null?esc(fmt(b/a*100,1)+'%'):'';};
  const sub=k=>(k==='revenue'||k==='nii'||k==='net_income')?row('Change','g',i=>grow(k,i)):k==='ebit'&&L.revenue?row('Share of revenue','g',marg):'';
  const kind=i=>i===fc.lastIndexOf(false)?'Reported':i===fc.lastIndexOf(true)?'Forecast':'';
  return `<div class="scroll"><table class="rs-model bare${old?' p':''}"><thead><tr><th></th>${Y.map((y,i)=>`<th class="${cl(i)}">${kind(i)}</th>`).join('')}</tr><tr><th>${esc(rdUnit(m).line)}</th>${Y.map((y,i)=>`<th class="${cl(i)}">${esc(yr(y))}</th>`).join('')}</tr></thead><tbody>${keys.map(k=>{const s=sub(k);return row((LINE[k]||Cap(words(k)))+(per(k)&&MONEY[m.currency]?`, ${MONEY[m.currency]}`:''),s?'b':'',i=>{const v=val(k,i);return v==null?'—':esc(fmt(v,dec(k)));})+s;}).join('')}</tbody></table></div>${rdUnit(m).extra?`<p class="rd-note">${esc(Cap(rdUnit(m).extra))}.</p>`:''}`;
}
/* what the share is worth if things go well, as expected, or badly */
function rdWorth(t,d){
  const M=asRecord(d.model),v=asRecord(M.valuation),P=[['bull','If it goes well'],['base','Most likely'],['bear','If it goes badly']].map(([k,n])=>({n,v:asRecord(v[k]).value,b:asRecord(v[k]).basis})).filter(p=>validNumber(p.v)&&Number(p.v)>0);if(P.length<2)return'';
  // a few models value the share in the currency of the accounts; such a value cannot be set against the price
  const ref=[t.target,t.entry,t.price].find(validNumber),mid=Number((P.find(p=>p.n==='Most likely')||P[0]).v),far=!!M.currency&&M.currency!==ccyOf(t)&&ref>0&&(mid/ref>6||mid/ref<1/6);
  const now=!far&&validNumber(t.price)?Number(t.price):null,all=P.map(p=>Number(p.v)).concat(now!=null?[now]:[]),hi=Math.max(...all),lo=Math.min(...all),pad=(hi-lo)*.04||1,X=x=>((x-lo+pad)/(hi-lo+2*pad)*100),unit=MONEY[M.currency]||M.currency,show=x=>far?fmt(x,Math.abs(x)>=1000?0:2):px(x,t);
  return `<div class="rd-val">${P.map(p=>{const x=Number(p.v),g=now?(x/now-1)*100:null;return `<div><b>${esc(p.n)}</b><div class="n">${esc(show(x))}${g!=null?`<span class="${cls(g)}">${esc(signed(g,0,'%'))}</span>`:''}</div><div class="l" aria-hidden="true">${now!=null?`<i class="s ${x>=now?'up':'down'}" style="left:${Math.min(X(x),X(now)).toFixed(2)}%;width:${Math.abs(X(x)-X(now)).toFixed(2)}%"></i><i class="z" style="left:${X(now).toFixed(2)}%"></i>`:''}<i class="d" style="left:${X(x).toFixed(2)}%"></i></div>${p.b?`<div class="b">${esc(Cap(flat(p.b)))}</div>`:''}</div>`;}).join('')}</div>`+
    (far?`<p class="rd-note">These three values are in ${esc(unit)}, the currency of the forecast. The price and the levels of the case are in ${esc(MONEY[ccyOf(t)]||ccyOf(t))}.</p>`:now!=null?`<p class="rd-note">The dashed line is the last price, ${esc(px(now,t))}${t.price_asof?` ${t.price_intraday?'during trading on':'at the close of'} ${esc(day(t.price_asof))}`:''}. The percentages compare with it.</p>`:'');
}
/* the bet: odds, gain, loss, dividends, costs */
function rdBet(t,d){
  const e=asRecord(d.ev),s=sums(e);if(!s)return null;const h=years(e.horizon_years),y=Number(e.horizon_years),stop=stopFor(t),low=validNumber(t.entry)?t.entry*(1+s.d/100):null,fail=low!=null&&stop!=null&&Math.abs(low/stop-1)<.006?stop:low;
  const r=(a,b,c,x,k)=>`<tr${k?` class="${k}"`:''}><td>${a}</td><td class="num">${b}</td><td class="num">${c}</td><td class="num">${x}</td></tr>`,p1=x=>esc(signed(x,1,'%')),x=Number(s.x.toFixed(1)),ann=y>=1.25&&s.x>-100?(Math.pow(1+s.x/100,1/y)-1)*100:null;
  const table=`<table class="rd-bet bare"><thead><tr><th></th><th class="num">Odds</th><th class="num">Result</th><th class="num">Counts for</th></tr></thead><tbody>`+
    r(validNumber(t.target)?`The share reaches ${esc(px(t.target,t))}`:'The case works',esc(pc0(s.pu)),p1(s.u),p1(s.pu*s.u))+r(fail!=null?`The share falls to ${esc(px(fail,t))}`:'The case fails',esc(pc0(s.pd)),p1(s.d),p1(s.pd*s.d))+
    (s.c?r(`Dividends after tax${h?` over ${esc(h)}`:''}`,s.both?'either way':esc(pc0(s.pu)),p1(s.c),p1(s.both?s.c:s.pu*s.c)):'')+(s.f?r('Costs of buying and selling','','',p1(-s.f)):'')+r(`Expected return${h?` over ${esc(h)}`:''}`,'','',p1(s.x),'tot')+`</tbody></table>`;
  const say=x===0?'Placed many times over, this bet would neither gain nor lose.':`Placed many times over, this bet would ${x>0?'gain':'lose'} about ${fmt(Math.abs(x),1)}% each time${h?` over ${h}`:''}${ann!=null?`, or ${fmt(Math.abs(ann),1)}% a year`:''}.${ann!=null&&rdCash(t.book)!=null?` Cash in the book earns ${fmt(rdCash(t.book),1)}% a year.`:''}`;
  const lib=asRecord(asRecord(d.base_rate).library).rate,ref=validNumber(lib)?` The fund expects ${pc0(lib)} of ideas of this kind to work${Math.abs(lib-s.pu)<.005?', and this case claims no more':s.pu>lib?`; this case claims ${pc0(s.pu)}`:`; this case claims only ${pc0(s.pu)}`}.`:'';
  const off=s.stated&&Math.abs(s.gap)>.6?` The case states ${signed(s.x,1,'%')}, but its own parts add up to ${signed(s.calc,1,'%')}.`:'';
  const far=fail!=null&&stop!=null&&fail!==stop?` The stop stands at ${px(stop,t)}, but the loss is counted down to ${px(fail,t)}.`:'';
  return{table,say,note:(ref+far+off).trim()};
}
/* the attack beside the answer */
const RD_SEV={fatal:'fatal if true',material:'serious',minor:'minor'},RD_HOW={yes:'Conceded',part:'Conceded in part',no:'Stood by it'};
/* Who wrote a section. A "Revision" is the analyst's, whatever its note says, unless the note itself is headed "Re-attack". */
const rdGroup=s=>/^revis(?:ion|ed)\b/i.test(String(s.heading||''))?(/^\W*re-?attack\b(?!\W*(?:response|answer|reply))/i.test(String(s.detail||''))?'attack':'answer'):groupOf(s);
/* The file keeps the texts as they were filed. Where the log lists exactly the same steps in another order, the log is right. */
const RD_STEP=x=>/^(?:attacked|re_attacked)$/.test(x.stage)?'attack':RULING.test(x.stage)?'ruling':/^revis/.test(String(x.stage))?(x.role==='JUDGE'?'ruling':'answer'):'';
function rdTexts(d){
  const S=rdSecs(d).filter(s=>/^(?:attack|answer|ruling)$/.test(rdGroup(s))),steps=records(d&&d.stage_log).map(RD_STEP).filter(Boolean),many=L=>['attack','answer','ruling'].map(g=>L.filter(x=>x===g).length).join();
  if(many(S.map(rdGroup))!==many(steps))return S;
  const Q={attack:[],answer:[],ruling:[]};S.forEach(s=>Q[rdGroup(s)].push(s));return steps.map(g=>Q[g].shift());
}
/* What an answer says about the point: the word of judgement in its heading, or else in its opening words. A word in the middle of a sentence
   says nothing ("the contradiction stands", "a feed that is off-held"); further on only a judgement of its own at the start of a sentence counts. */
const RD_IS={yes:/\b(?:conced\w*|concession|accept(?:ed|s)?|agreed?|granted|withdrawn|lands|confirmed$|no defen[cs]e|(?:drew|the bear) is (?:substantially |largely )?(?:right|correct)|(?:drew|bear)[’']s \w+ (?:stands|holds|is (?:right|correct)))\b|\bconfirmed$/i,
  no:/(?:^|[^-\w])(?:held|holds?|rebut\w*|refut\w*|reject(?:ed|s)?|disput\w*|defend\w*|disagree\w*|not conceded|kept)\b/i,part:/\bpart(?:ly|ially|ial)\b|\b(?:part|half)[- ](?:conced|accept|held|rebut|refut|defend)|\bin part\b/i};
const RD_LATER={yes:/(?:^|[.;:]\s+|\*\*)(?:[\w-]+ ){0,2}(?:[Cc]onceded?|CONCEDED?|[Aa]ccepted)\b\s*[:.—–]/,no:/(?:^|[.;:]\s+|\*\*)(?:(?:Held|Hold|HELD)\b\s*[:.—–-]|(?:Rebut(?:ted)?|REBUT(?:TED)?|Refuted?|REFUTED?|Defended)\b)/};
function rdHow(p){
  const plain=x=>flat(x).replace(/\b(?:not|nothing to|no longer|n[’']t)\s+(?:\w+\s+)?(?:disput|defend|reject|rebut|refut)\w*/gi,' ').trim(),T=plain(p.title),B=plain(p.body),open=(/^.*?[.;:](?=\s|$)/.exec(B.slice(0,150))||[B.slice(0,110)])[0].replace(/[.;:]$/,'');
  const read=x=>RD_IS.part.test(x)?'part':RD_IS.yes.test(x)&&RD_IS.no.test(x)?'part':RD_IS.yes.test(x)?'yes':RD_IS.no.test(x)?'no':'',lead=read(T)||read(open);
  if(lead==='yes'&&RD_LATER.no.test(B)||lead==='no'&&RD_LATER.yes.test(B))return'part';
  return lead||(/(?:^|[.;:]\s+)(?:drew|the bear) is (?:right|correct)\b/i.test(B.slice(0,260))?'yes':'');
}
/* One text can hold several numbered lists, one round after the other. */
function rdLists(text){
  const out=[''];
  for(const l of String(text||'').split('\n')){const x=l.trim();if(!/re-?\s?attack verdict/i.test(x)&&(ROUND.test(x)||/^(?:#{1,6}\s+|\*\*)[^.]{0,90}\bre-?\s?attack\b/i.test(x))&&pointsOf(out[out.length-1]).length)out.push('');out[out.length-1]+=l+'\n';}
  return out;
}
const RD_SUM=/^\*\*\s*(?:(?:honest )?conclusion|net|bottom line|summary|overall|outcome|result|recommendation|no trade|verdict)\b/i;
/* The answers by the number of the point they answer: "3-4." answers two points, "(Bear points 2, 7)" names them. */
function rdAnswers(text,A){
  const span=new Map(),m=new Map(),own=String(text||'').split(/\n(?=\s*(?:\[?["“]?point \d+: re-attack|(?:\*\*)?Drew\b\s*(?:\(|:|—)))/i)[0]
    .replace(/\[\s*(?:FATAL|MATERIAL|MINOR)\s*[—–:;,-]+\s*((?:\w+[- ])?(?:conced|accept|held|rebut|refut|reject|defend)\w*)\s*\]/gi,'— $1')
    .replace(/^(\s*(?:[-*•]\s+)?\*\*\s*\d{1,2})\s+\((.{3,90}?)\)\s*:?\s*\*\*/gm,'$1. $2.**')
    .replace(/^(\s*(?:#{1,6}\s+)?(?:[-*•]\s+)?(?:\*\*)?\s*(?:Bear\s+)?(?:(?:Points?|Pts?\.?|#)\s*)?)(\d{1,2})\s*(?:[-–—]|&|and|,|\+|\/)\s*#?(\d{1,2})(?=\s*(?:\*\*)?\s*(?:[.):]|[—–]\s))/gmi,(x,a,b,c)=>{if(Number(c)>Number(b))span.set(Number(b),Number(c));return a+b;});
  const nums=s=>{const o=[];String(s).split(/[,&]|and/).forEach(x=>{const r=/(\d+)\s*[-–]\s*(\d+)/.exec(x),k=/\d+/.exec(x);if(r)for(let i=+r[1];i<=+r[2]&&i<+r[1]+12;i++)o.push(i);else if(k)o.push(+k[0]);});return o;};
  const para=own.split(/\n\s*\n/),starts=x=>x.split('\n').some(l=>POINT.test(l.trim())),last=para.reduce((a,x,i)=>starts(x)?i:a,-1),from=last<0?-1:para.findIndex((x,i)=>i>last&&/^(?:\*\*(?!\s*\d)|#{1,6}\s|(?:ev_math|stage_log|levels|net)\b)/i.test(x.trim()));
  const body=from<0?own:para.slice(0,from).join('\n\n'),all=/\bconcede the (?:whole |entire )?attack\b/i.test(para.slice(0,Math.max(0,para.findIndex(starts))).join(' ')),L=pointsOf(body),how=r=>rdHow(r)||(all?'yes':'');
  L.forEach(r=>{
    const ref=/\(\s*(?:Drew[’']?s?|Bear)\s+(?:(?:points?|pts?\.?)\s*)?([\d,\s&–-]+)\)/i.exec(r.title)||/\(\s*(?:Drew[’']?s?|Bear)\s+(?:points?|pts?\.?)\s*([\d,\s&–-]+)\)/i.exec(r.body.slice(0,60)),to=ref?nums(ref[1]):span.has(r.n)?nums(`${r.n}-${span.get(r.n)}`):[r.n];
    const x=ref?{...r,title:r.title.replace(ref[0],' ').replace(/\s+/g,' ').trim(),body:r.body.replace(ref[0],' ').trim(),how:how(r)}:{...r,how:how(r)};
    to.forEach(n=>{if(!m.has(n)||n===r.n)m.set(n,x);});});
  m.list=L.map(r=>({...r,how:how(r)}));m.named=span.size>0;m.close=from<0?'':para.slice(from).filter(x=>RD_SUM.test(x.trim())).join('\n\n');
  return m;
}
/* Some answers are numbered in an order of their own. Then no answer is set beside a point: two lists, each in its own order. */
const RD_PLAIN=/^(?:that|this|with|from|conceded?|held|bear|point|thesis|case|than|into|have|been|were|they|which|against|their|only|also|does|not|material|fatal|minor|true|accept(?:ed)?|part)$/;
const rdWordsOf=s=>new Set((String(s||'').toLowerCase().replace(/[*_`~]/g,' ').match(/[a-z]{4,}|\d[\d.,]*\d/g)||[]).filter(w=>!RD_PLAIN.test(w)));
function rdLoose(A,B){
  if(B.named)return false;const T=A.map(p=>rdWordsOf(p.title+' '+p.body)),df=new Map();T.forEach(t=>t.forEach(w=>df.set(w,(df.get(w)||0)+1)));
  return A.some((p,k)=>{const b=B.get(p.n);if(!b)return false;const head=rdWordsOf(b.title+' '+b.body.slice(0,60));if([...rdWordsOf(p.title)].some(w=>head.has(w)))return false;
    const q=rdWordsOf(b.title+' '+b.body),score=T.map(t=>{let x=0;q.forEach(w=>{if(t.has(w))x+=1/df.get(w);});return x;}),best=Math.max(...score);return score.indexOf(best)!==k&&best>=6&&best>3*score[k]+2;});
}
/* The rounds in the order of the file. An answer belongs to the attack before it; after a ruling the analyst answers the Judge. */
function rdRounds(sections){
  const R=[];let open=[];
  const attack=x=>{const r={text:x,answer:'',next:''};R.push(r);open.push(r);};
  records(sections).forEach(s=>{const g=rdGroup(s);
    if(g==='attack')rdLists(s.markdown).forEach(attack);
    else if(g==='answer')rdLists(s.markdown).forEach((x,i)=>{if(i)attack(x);else if(open.length)open.shift().answer=x;});
    else if(g==='ruling'){open.forEach(r=>{r.next='ruling';});open=[];}});
  return R.map(r=>{const A=pointsOf(r.text).filter(p=>!HOUSE.test(p.title)&&(p.title||p.body.length>20)&&!/^(?:\d+ (?:FATAL|MATERIAL|MINOR)\b|I stop objecting)/i.test(p.title+p.body)),B=rdAnswers(r.answer,A);
    const seen=new Map();return{...r,loose:rdLoose(A,B),replies:B.list,close:B.close,points:A.map((p,i)=>{const b=B.get(p.n)||null,twin=b&&seen.has(b)?seen.get(b):null;if(b&&twin==null)seen.set(b,i);return{...p,reply:b,how:b?b.how:'',twin};})};});
}
function rdTally(p,who,r0){
  if(r0&&!r0.answer)return `There is no written answer${r0.next==='ruling'?`; ${theJudge()} ruled next`:' on file'}.`;
  if(r0&&r0.loose){const L=r0.replies,c=k=>L.filter(x=>(x.how||'')===k).length,b=[[c('yes'),'concedes','concede'],[c('part'),'gives way in part','give way in part'],[c('no'),'stands by the case','stand by the case'],[c(''),'does not say','do not say']].filter(x=>x[0]).map(x=>`${fmt0(x[0])} ${x[0]===1?x[1]:x[2]}`);
    return `${who} replied with ${plural(L.length,'answer')} in a different order: ${list(b)}.`;}
  const n=k=>p.filter(x=>x.how===k).length,y=n('yes'),h=n('part'),o=n('no'),r=p.length-y-h-o,bits=[];
  if(y)bits.push(`conceded ${y===p.length?(y===1?'it':'all of them'):fmt0(y)}`);if(h)bits.push(`gave way in part on ${h===p.length?(h===1?'it':'all of them'):fmt0(h)}`);if(o)bits.push(`stood by the case on ${o===p.length?(o===1?'it':'all of them'):fmt0(o)}`);
  if(!bits.length){const a=p.filter(x=>x.reply).length;return a?`${who} answered ${a===p.length?(a===1?'it':'every one'):`${fmt0(a)} of them`}, without saying who was right.`:'';}
  const none=p.filter(x=>!x.how&&!x.reply).length,vague=r-none;
  return `${who} ${list(bits)}.${vague>0?` On ${vague===1?'one other point':`${fmt0(vague)} other points`} the answer does not say whether ${vague===1?'it is':'they are'} accepted.`:''}${none>0?` ${none===1?'One point has':`${fmt0(none)} points have`} no separate answer.`:''}`;
}
function rdClosing(text){                // the attacker's verdict and the price at which the objection ends
  const out=[];let on=false;for(const raw of String(text||'').split('\n')){const l=raw.trim();if(!l)continue;if(/^(?:#{1,6}\s*)?(?:\*\*)?(?:(?:Re-?attack )?verdict|Stop[- ]objecting|Price at which)/i.test(l)){on=true;out.push(l.replace(/^#{1,6}\s*/,''));}else if(on&&!/^(?:#{1,6}\s|\d+[.)]\s|\*\*?(?:\d|ANOMALY))/.test(l))out.push(l);else on=false;}
  return out.join('\n\n');
}
function rdLastWords(text){
  const c=rdClosing(text)||pointsOf(text).filter(p=>/^(?:verdict|stop[- ]objecting)/i.test(p.title)).sort((a,b)=>/^verdict/i.test(b.title)-/^verdict/i.test(a.title)).map(p=>`**${p.title}.** ${p.body}`).join('\n\n');
  return c.replace(/\*\*\s*Stop[- ]objecting(?:\s+price)?\s*[.:]*\s*\*\*\s*:?/gi,'**Where the objection ends.** ');
}
const RD_YES='(?:partly |partially |part[- ]|half[- ])?(?:conceded?(?: in part)?|concession|held|holds|accept(?:ed)?|rebut(?:ted)?|refuted?|disputed?|reject(?:ed)?|defended|agreed?|partly|partially|partial|lands)';
function rdReply(p){                     // the answer without the word that already stands above it, and without the attack's own title
  if(!p.reply)return'';const same=x=>x.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),edge=/^[\s.,:;)\]—–-]+|[\s,:;(\[—–-]+$/g,T=flat(p.reply.title),m=new RegExp(`(?:^|[\\s,;:(—–-])(${RD_YES})\\b`,'i').exec(T),a=same(flat(p.title));
  const FIG=/^\s+[~≈≤≥<>=]*\s*(?:Rp|US\$|HK\$|\$)?\d/;       // "concede 1,640; test 1,400": the verb belongs to the figure
  let h='',b=String(p.reply.body||'').trim(),post='';
  if(m){const at=m.index+m[0].length;h=a?'':T.slice(0,m.index).replace(edge,'');post=FIG.test(T.slice(at))?m[1].toLowerCase()+T.slice(at):T.slice(at).replace(edge,'').replace(/^\(?[a-z]\)\s*/i,'');}
  else{h=T;const w=x=>new Set(same(x).split(' ').filter(y=>y.length>3).map(y=>y.slice(0,4))),A=w(p.title);if(a&&(same(h)===a||[...w(h)].some(y=>A.has(y))))h='';}
  if(!m)b=b.replace(new RegExp(`^(?:\\*\\*)?\\s*${RD_YES}\\b(?!\\s+[\`~≈≤≥<>=]*(?:Rp|US\\$|HK\\$|\\$)?\\d)[.:]?\\s*(?:\\*\\*)?\\s*`,'i'),'');
  b=b.replace(/^[\s.,:;)\]—–-]+/,'').replace(/^(?:\((?:fatal|material|minor)\)|\[Pts? ?[\d, &]+\])[\s.,:;—–-]*/i,'').replace(/^\*\*\s*\*\*/,'').replace(/^\*\*(?=[^*]*$)/,'').replace(/^\*\*\s+/,'');
  post=post.replace(/^\(([^()]*)\)?$/,'$1').replace(/^(?:\[?Pts? ?[\d, &]+\]?|fatal|material|minor|\(?partial(?:ly)?\)?)$/i,'');
  if(post)b=/[.!?]$/.test(post)||!b?`${Cap(post)} ${b}`:`${Cap(post)}. ${Cap(b)}`;
  b=b.replace(/\s*[[(](?:Bear |Drew )?(?:Pts?\.?|points?) (\d{1,2})[\])](?=\.?\s*$)/i,(x,n)=>Number(n)===p.n?'':x);
  return (h?`**${Cap(h.replace(/\.$/,''))}.** `:'')+Cap(b);
}
/* a point with bullets in it stays a list: the text before the first bullet, then the bullets and paragraphs as they were written */
function rdBullets(s,at){
  const cut=[],say=x=>inlineMd(rdMemo(x.trim()));let from=0;(at||[]).forEach(([a,li])=>{const i=s.indexOf(a,from);if(i>=0){cut.push([i,li]);from=i+a.length;}});
  if(cut.filter(x=>x[1]).length<2)return{lead:say(s),rest:''};
  let rest='',open=false;cut.forEach(([i,li],k)=>{const x=say(s.slice(i,k+1<cut.length?cut[k+1][0]:s.length).replace(li?/^[-*•]\s+/:/^/,''));if(!x)return;if(li!==open){rest+=li?'<ul>':'</ul>';open=li;}rest+=li?`<li>${x}</li>`:`<p>${x}</p>`;});
  return{lead:say(s.slice(0,cut[0][0])),rest:rest+(open?'</ul>':'')};
}
/* the points of one side in their own order */
function rdPoints1(points,o){
  return points.map((p,i)=>{
    const head=o.answers?'':Cap(rdFlat(p.title))||`Point ${p.n||i+1}`,sev=!o.answers&&p.sev?RD_SEV[p.sev]||p.sev:'',how=o.answers?RD_HOW[p.how]||'Answered':'',{lead,rest}=rdBullets(o.answers?rdReply({title:'',reply:p}):p.body,p.at),text=rest?(lead?`<p>${lead}</p>`:'')+rest:lead;
    if(o.paper)return `<p>${how?`<i>${esc(how)}.</i> `:`<b>${esc(head)}${sev?`, ${esc(sev)}`:''}.</b> `}${lead}</p>${rest}`;
    return `<div class="rd-pt">${how?`<span class="h${p.how==='no'?' no':''}">${esc(how)}</span>`:`<h4>${esc(head)}${sev?` <span>${esc(sev)}</span>`:''}</h4>`}<div class="rs-say">${text}</div></div>`;}).join('');
}
function rdDuel(round,t,o){
  if(round.points.length<2)return rdSay(round.text,{paper:o.paper,voice:true});
  if(!round.answer)return o.paper?rdPoints1(round.points,o):`<div class="rd-pts">${rdPoints1(round.points,o)}</div>`;
  if(round.loose){const side=(n,v,L,q)=>o.paper?`<h4>${esc(n)} ${v}</h4>${rdPoints1(L,q)}`:`<div><div class="rs-face rd-side">${face(n,28)}<span><b>${esc(n)}</b> ${v}</span></div><div class="rd-pts">${rdPoints1(L,q)}</div></div>`,a=side(theBear(),'attacks',round.points,o),b=side(analystOf(t.book),'answers',round.replies,{...o,answers:true});
    return o.paper?a+b:`<div class="rd-two">${a}${b}</div>`;}
  const bear=theBear(),who=analystOf(t.book),cell=(s,at)=>{const {lead,rest}=rdBullets(s,at);return `<div class="rs-say">${rest?(lead?`<p>${lead}</p>`:'')+rest:lead}</div>`;};
  return `<table class="rd-duel bare"><thead><tr><th class="a"><div class="rs-face">${o.paper?'':face(bear,28)}<span><b>${esc(bear)}</b> attacks</span></div></th><th class="b"><div class="rs-face">${o.paper?'':face(who,28)}<span><b>${esc(who)}</b> answers</span></div></th></tr></thead><tbody>${round.points.map((p,at)=>{
    const head=Cap(rdFlat(p.title));
    const first=p.twin!=null?round.points[p.twin]:null,named=first&&Cap(rdFlat(first.title)).replace(/\.$/,''),how=RD_HOW[p.how]||(p.reply?'Answered':'No separate answer'),body=first?`The answer ${named?`to “${named}”`:'above'} covers this point too.`:rdReply(p);
    return `<tr><td class="a">${head||p.sev?`<h4>${esc(head||`Point ${p.n||at+1}`)}${p.sev?` <span>${esc(RD_SEV[p.sev]||p.sev)}</span>`:''}</h4>`:''}${cell(p.body,p.at)}</td><td class="b"><span class="h${p.how==='no'?' no':''}">${esc(how)}</span>${body?cell(body,first?null:p.reply&&p.reply.at):''}</td></tr>`;}).join('')}</tbody></table>`;
}
function rdFight(t,d,paper){
  const all=[],names=[],n={attack:0,answer:0},bear=theBear(),who=analystOf(t.book),ORD=['','second ','third ','fourth ','fifth ','sixth ','seventh ','eighth '],texts=rdTexts(d);let judged=false;
  texts.forEach(s=>{const g=rdGroup(s);if(g==='ruling'){judged=true;return;}
    const back=g==='answer'&&judged&&!/\bre-?attack\b/i.test(String(s.detail||''));all.push(s);names.push(back?`${who} answers ${theJudge()}`:`The ${ORD[n[g]]??'next '}${g}`);if(!back)n[g]++;if(g==='attack')judged=false;});
  const R=rdRounds(texts),first=R[0];if(!first)return'';
  const fold=(s,i,o)=>rdFold(s,{...(o||{}),paper,name:names[i]});
  if(first.points.length<2)return paper?all.map((s,i)=>fold(s,i)).join(''):`<p class="rd-lead">${esc(bear)}’s job is to find what is wrong with a case before money is spent on it.</p>${all.map((s,i)=>fold(s,i,{open:i===0})).join('')}`;
  const lead=`${bear} raised ${plural(first.points.length,'point')} against the case. ${rdTally(first.points,who,first)}`,close=rdLastWords(first.text),marks=first.loose?first.replies:first.points;
  const bar=marks.some(p=>p.how)?`<div class="rd-tally" aria-hidden="true">${['yes','part','no',''].map(k=>marks.filter(p=>(p.how||'')===k).map(()=>`<i class="${k}"></i>`).join('')).join('')}</div>`:'';
  let h=`<p class="rd-lead">${esc(lead)}</p>${bar}${rdDuel(first,t,{paper})}${[[bear,close],[who,first.close]].filter(x=>x[1]).map(x=>`<div class="rd-close"><h3>${esc(x[0])}’s conclusion</h3>${rdSay(x[1],{paper,voice:true,slim:true})}</div>`).join('')}`;
  R.slice(1).forEach((r,i)=>{const name=['Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth'][i]||'Later',few=r.points.length<2,s=few?`${bear} attacks again. ${rdTally([],who,{answer:'',next:r.next})}`:`${plural(r.points.length,'point')}. ${rdTally(r.points,who,r)}`,sum=few&&r.answer?`${bear} attacks again, and ${who} answers.`:s;
    const end=few?'':rdLastWords(r.text),body=rdDuel(r,t,{paper})+(end?`<div class="rd-close"><h3>${esc(bear)}’s conclusion</h3>${rdSay(end,{paper,voice:true,slim:true})}</div>`:'')+(few&&r.answer?`<h4>${esc(who)} answers</h4>${rdSay(r.answer,{paper})}`:'');
    h+=paper?`<h3>${name} round</h3><p>${esc(sum)}</p>${body}`:`<details class="rs-d"><summary><div><b>${name} round</b><span>${esc(sum)}</span></div></summary><div>${body}</div></details>`;});
  if(!paper)h+=`<details class="rs-d"><summary><div><b>The exchange as it was written</b><span>${esc(`${bear} and ${who} in full, with the checks of figures and process`)}</span></div></summary><div>${all.map((s,i)=>`<h3>${esc(names[i])}</h3>${rdSay(s.markdown)}`).join('')}</div></details>`;
  return h;
}
function rdRuling(t,d,paper){
  const L0=rdSecs(d).filter(s=>rdGroup(s)==='ruling');if(!L0.length)return'';const last=L0[L0.length-1],early=L0.slice(0,-1);
  const r=lastRuling(t),who=r&&r[1]||theJudge(),by=paper?'':rdBy(who,`${who===personaOf('BEAR')?'the Bear':'the Judge'}${ruledAt(t)?`, ${rdWhen(ruledAt(t),true)}`:''}`);
  return `${by}${rdSay(last.markdown,{paper,voice:true})}${early.length?rdFolds(early,{paper}).replace(/The ruling(?=[,<])/g,'An earlier ruling'):''}`;
}
/* exit rules in words */
const RD_CAPS=/\b(ebitda|ebit|npl|nim|roe|rotce|cet1|dps|fcf|cfo|cpo|rkab|nco|arpu|casa|pln|pt dsi|ffb|oki|us|dcf|fy|q[1-4]|fy ?\d{2,4}[ae]?)\b/gi;
function rdKpi(k,bn,t){
  const n=String(k.name||'').trim(),v=k.value;if(!n||v===null||v===undefined)return'';if(/\b(?:below|above)\b/i.test(n))return Cap(flat(n));
  let s=n.replace(/_/g,' '),unit=x=>fmt(x,Math.abs(x)>=100||Number.isInteger(Number(x))?0:2);const N=Number(v);
  const take=(re,f)=>{if(re.test(s)){s=s.replace(re,' ');unit=f;return true;}return false;},a=x=>rdN(x).replace(/\B(?=(\d{3})+(?!\d))/g,Math.abs(x)>=1000?',':'');
  const done=take(/\b(?:idr|rp) ?bn\b|\(IDR bn\)/i,x=>`Rp${a(x)}bn`)||take(/\b(?:idr|rp) ?tn\b/i,x=>`Rp${a(x)}tn`)||take(/\bidr k\b/i,x=>`Rp${a(x)} thousand`)||take(/\bidr per share\b|\bidr\b/i,x=>`Rp${a(x)}`)||take(/\busd per t(?:on)?\b|\busd ?\/? ?m?t\b/i,x=>`$${a(x)} a tonne`)||take(/\busd m\b/i,x=>`$${a(x)}m`)||take(/\bmt\b/i,x=>`${a(x)}m tonnes`)||take(/\btons per mature ha\b/i,x=>`${a(x)} tonnes a hectare`)||take(/\bha\b/i,x=>`${a(x)} hectares`);
  if(!done){
    if(t&&/\bdps\b|\bdividend$/i.test(s.trim().replace(/\bFY ?\d+E?$/i,'').trim())&&!/payout|yield|cover|growth/i.test(s))unit=x=>px(x,t);
    else if(/\bbrent\b/i.test(s)&&N>=20&&N<=250)unit=x=>`$${a(x)} a barrel`;
    else if(/\bpct\b|%|margin|growth|rotce|\broe\b|\bcet1\b|credit cost|payout|\bcasa\b|\bnpl\b|\bnco\b|medical care|renewal|sssg|\byoy\b|same-store|\bust\s?10y\b/i.test(s))unit=x=>`${a(Math.abs(N)<1&&N!==0&&!/pct|%|growth|yoy/i.test(n)||/coverage/i.test(s)&&Math.abs(N)<10?x*100:x)}%`;
    else if(bn&&Math.abs(N)>=100&&/\b(?:income|ebit|ebitda|receivables|funding|deployment|revenue)\b/i.test(s)&&!/ratio| to |coverage/i.test(s))unit=x=>`Rp${a(x)}bn`;   // the model counts in billions of rupiah
    else unit=x=>a(x);
  }
  s=s.replace(/\bdps\b/i,'dividend per share').replace(/\bstore adds\b/i,'new stores').replace(/\bdoc\b/i,'day-old chick').replace(/\bsbc\b/i,'pay in shares').replace(/\bdc revenue\b/i,'data centre revenue').replace(/,?\s*\bcer\b/i,' at constant currency').replace(/\bcc growth\b/i,'growth at constant currency').replace(/\bop margin\b/i,'operating margin').replace(/\bust\s?10y\b/i,'the ten-year US yield').replace(/\bus canada\b/i,'in the US and Canada')
    .replace(/\b(?:jv)\b/i,'joint venture').replace(/\bcfo ?\/ ?ni\b/i,'of net income').replace(/\bcfo to np ratio\b/i,'operating cash flow to net profit').replace(/\bltm\b/i,'over twelve months').replace(/\b(\d)y\b/i,'over $1 years').replace(/\b9m\b/i,'after nine months').replace(/\b12m\b/i,'12-month').replace(/^ttm (.*)$/i,'$1 over twelve months').replace(/\bgr yoy\b|\by\/y\b/gi,x=>/y\/y/i.test(x)?'on the year':'growth on the year');
  s=s.replace(/\bpct\b|\(%\)|\blk\b/gi,' ').replace(/\bgr yoy\b/gi,'growth on the year').replace(/growth yoy|yoy growth|\byoy\b/gi,x=>/growth/i.test(x)?'growth on the year':'change on the year').replace(/\bttm\b/gi,'over twelve months').replace(/\bsssg\b/i,'same-store sales growth').replace(/(\d)q consecutive/i,'over $1 quarters').replace(/\s+/g,' ').trim();
  s=memo(s).toLowerCase().replace(RD_CAPS,x=>x.toUpperCase()).replace(/\bbrent\b/g,'Brent').replace(/\bcanada\b/g,'Canada').replace(/\bkomatsu\b/g,'Komatsu').replace(/\bazure\b/g,'Azure');
  const main=s.replace(/ (?:after|over|in|at|on|for)\b.*$/,''),many=/[a-z]s$/.test(main)&&!/(?:ss|us|is|months|quarters|years)$/.test(main);
  if(k.op==='==')return `${Cap(s)}: ${lower(words(v))}`;if(N===0&&/^>/.test(k.op))return Cap(s);if(N===0&&validNumber(v)&&/^</.test(k.op))return `${Cap(s)} ${many?'turn':'turns'} negative`;
  return validNumber(v)?`${Cap(s)} ${k.op==='>'||k.op==='>='?(many?'rise above':'rises above'):many?'fall below':'falls below'} ${unit(N)}`:'';
}
function rdExits(t,d){
  const K=records(d.kill_criteria),now=validNumber(t.price)?Number(t.price):null,small=k=>[k.condition,k.note,k.source&&`source: ${k.source}`].filter(Boolean).map(x=>flat(x,true)).join('; ').replace(/[,;(]?\s*(?:[-–—]+\s*)?\bnot a (?:[\d.]+%\s+)?stop\b\)?/gi,'').replace(/;?\s*Phase 2 traced to [\w. ]+/g,'');   // the analysts call only a fixed percentage a stop
  const word=k=>{if(k.metric==='price'){if(!validNumber(k.value))return null;const g=now?(k.value/now-1)*100:null;return{h:`The price ${/>/.test(k.op||'')?'rises above':'falls below'} ${px(k.value,t)}`,s:g!=null?`${fmt(Math.abs(g),1)}% ${g<0?'below':'above'} the last price${small(k)?`. ${Cap(small(k))}`:''}`:small(k),v:Number(k.value)};}
    if(k.metric==='date')return dayMs(k.value)==null?null:{h:`${/</.test(k.op||'')?'Before':'After'} ${day(k.value)}`,s:small(k)};
    if(k.metric==='corporate_action'||((k.value===null||k.value===undefined)&&k.name))return k.name||k.condition?{h:Cap(flat(k.name||k.condition)),s:k.source?`source: ${flat(k.source)}`:''}:null;
    const h=rdKpi(k,/^bn\b/.test(String(asRecord(d.model).unit||''))&&asRecord(d.model).currency==='IDR',t);return h?{h,s:small(k)}:null;};
  const pick=a=>K.filter(k=>(k.action==='exit_full')===a).map(word).filter(Boolean).sort((x,y)=>(y.v||0)-(x.v||0)),li=x=>`<li>${esc(x.h)}${x.s?`<span>${esc(Cap(cut(x.s,260)))}</span>`:''}</li>`,A=pick(true),B=pick(false);
  return{sell:A.length?`<ul class="rs-exit">${A.map(li).join('')}</ul>`:'',look:B.length?`<ul class="rs-exit">${B.map(li).join('')}</ul>`:'',n:A.length+B.length};
}
function rdSized(t){
  const sc=t.script_pct,m=t.size_multiplier,pm=t.pm_pct,who=pmOf(t.book),p=[];if(!validNumber(sc)&&!validNumber(pm))return'';
  if(validNumber(sc))p.push(`The sizing method allows ${rdN(sc)}% of the book.`);
  const cap=validNumber(sc)&&validNumber(m)?sc*m:null;if(cap!=null&&m<1&&yes(t))p.push(`The ruling cuts that to ${rdN(cap)}%.`);
  if(validNumber(pm))p.push(cap!=null&&Math.abs(cap-pm)<.006?`${who} took that size.`:cap!=null&&pm<cap?`${who} went lower and set ${rdN(pm)}%.`:`${who} set ${rdN(pm)}%.`);
  return p.join(' ');
}

/* a memo often repeats the model as a table; it is left out when every line of it already stands in the model above */
function rdNoTwin(md,m){
  const Y=asArray(asRecord(m).years).map(y=>(/\d{4}/.exec(String(y))||[''])[0]).filter(Boolean),cells=l=>l.replace(/^\s*\||\|\s*$/g,'').split('|').map(x=>x.replace(/[*_`]/g,'').trim());
  return String(md||'').replace(/(?:^[ \t]*\|.*(?:\n|$)){3,}/gm,b=>{const L=b.trim().split('\n'),h=cells(L[0]),hit=h.filter(c=>Y.some(y=>c.includes(y))).length,names=L.slice(2).map(l=>cells(l)[0]);
    return hit>=3&&hit>=h.length-1&&names.every(n=>/^(?:total )?(?:revenue|sales|ebit|operating (?:profit|income)|net (?:income|profit)|ni|npat|patmi|eps|dps|nii|ppnr|ppop|bvps)\b[^a-z]*(?:\((?:rp|lk|idr|usd|us\$|\$)[^)]*\))?$/i.test(n))?'\n':b;});
}

/* ---- the case as a list of sections, for the screen and for paper ---- */
function rdParts(t,d,paper){
  const all=rdSecs(d),used=new Set(),use=re=>{const s=rdSec(d,re);if(s)used.add(s);return s;},who=analystOf(t.book),P=[],add=(k,title,html,note)=>{if(html)P.push({k,title,html,note});};
  const grp=g=>all.filter(s=>rdGroup(s)===g&&!used.has(s)),mark=a=>{a.forEach(s=>used.add(s));return a;};
  use(/^variant perception/i);const fresh=mark(grp('idea'));
  add('idea','The idea',rdIdea(t,d,paper)+(fresh.length?rdFolds(fresh,{paper}):''));
  const model=rdModel(d.model),est=use(/^bottom-up/i),fund=mark(all.filter(s=>/earnings.quality/i.test(s.heading)));
  add('model','The forecast',model||est?(paper&&model?SixA4().fig('The financial model',model,'Reported years from the company’s accounts; forecasts by Six South'):model)+(est?(model?rdFold({...est,markdown:rdNoTwin(est.markdown,d.model)},{paper,name:`How ${who} built the forecast`}):rdSay(est.markdown,{paper})):'')+rdFolds(fund,{paper}):'');
  const worth=rdWorth(t,d),bet=rdBet(t,d),val=mark(grp('value')),meth=asRecord(asRecord(d.model).valuation).method,tr=asRecord(d.levels).target_rationale;
  const vNote=meth?`<p class="rd-note">${esc(Cap(flat(meth)))}${/[.!?]$/.test(flat(meth))?'':'.'}</p>`:'';
  const two=paper?(worth?SixA4().fig('Three outcomes for the share',worth+vNote):'')+(bet?SixA4().fig('Odds and expected return',bet.table+`<p class="rd-note">${esc(bet.say)} ${esc(bet.note)}</p>`):'')
    :worth||bet?`<div class="rd-grid">${worth?`<div${bet?'':' class="w"'}><h3>Three outcomes</h3>${worth}${vNote}</div>`:''}${bet?`<div${worth?'':' class="w"'}><h3>Odds and expected return</h3>${bet.table}<p class="rd-note">${esc(bet.say)} ${esc(bet.note)}</p></div>`:''}</div>`:'';
  add('worth','What it is worth',two+(val.length?`<div class="rd-more">${rdDraft(t)}${rdFolds(val,{paper})}</div>`:''));
  const f=use(/^disconfirming/i),g=use(/^pre-?mortem/i),wo=mark(grp('worry')),cell=(s,h)=>s?`<div${f&&g?'':' class="w"'}><h3>${esc(h)}</h3>${rdSay(s.markdown,{paper,voice:true,slim:!!(f&&g)})}</div>`:'';
  add('worry',`${who}’s own doubts`,f||g||wo.length?`<div class="${paper?'':'rd-grid'}">${cell(f,'Facts that speak against it')}${cell(g,'How it could go wrong')}</div>${rdFolds(wo,{paper})}`:'');
  mark(all.filter(s=>/^(attack|answer)$/.test(rdGroup(s))));add('fight','The attack and the answer',rdFight(t,d,paper));
  mark(all.filter(s=>rdGroup(s)==='ruling'));add('ruling','The ruling',rdRuling(t,d,paper));
  const x=rdExits(t,d),sized=rdSized(t),size=mark(grp('size')),col=(h,b)=>b?`<div><h3>${esc(h)}</h3>${b}</div>`:'';
  const dead=t.verdict==='KILL',W=yes(t)?['The fund sells everything if','The case is looked at again if']:dead?['The fund would have sold everything if','The case would have been looked at again if']:['The fund would sell everything if','The case would be looked at again if'];
  add('size',yes(t)?'Size and exit rules':dead?'The exit rules it came with':'The exit rules it proposes',x.n||sized||size.length?`${sized?`<p class="rd-lead">${esc(sized)}</p>`:''}${x.n?`<div class="${paper?'':'rd-grid'}">${col(W[0],x.sell)}${col(W[1],x.look)}</div>`:''}${size.length?`<div class="rd-more">${rdFolds(size,{paper})}</div>`:''}`:'');
  const rest=all.filter(s=>!used.has(s));
  add('rest','The rest of the file',(rest.length?rdFolds(rest,{paper}):'')+rdSources(t,d,paper));
  return P;
}
const SixA4=()=>window.SixSouthA4;
function rdSources(t,d,paper){
  const text=records(d.sections).map(s=>s.markdown).join(' '),refs=/\b[FS]\d{1,3}\b/.test(text),rep=hasReport(t.ticker),st=records(RS.index&&RS.index.stocks).find(x=>x.ticker===t.ticker),ds=st&&isRecord(st.dossier)?st.dossier:null,out=[];
  if(refs)out.push(`Numbers such as ${esc((/\b[FS]\d{1,3}\b/.exec(text)||[''])[0])} point to entries in South Research’s file on the company.${rep?` Its sources are listed in <a href="${esc(reportHref(t.ticker))}">the report on ${esc(nm(t))}</a>.`:''}`);
  else if(rep)out.push(`South Research has its own <a href="${esc(reportHref(t.ticker))}">report on ${esc(nm(t))}</a>, with its sources.`);
  const after=ds&&ds.asof&&t.judged&&String(ds.asof).slice(0,10)>String(t.judged).slice(0,10);
  if(ds&&ds.doc)out.push(after?`<a href="${esc(docHref(ds.doc))}">The company’s figures</a> on file were collected on ${esc(day(ds.asof))}, after this ruling.`:`The accounts behind the forecast are in <a href="${esc(docHref(ds.doc))}">the company’s figures</a>${ds.asof?`, collected on ${esc(day(ds.asof))}`:''}.`);
  return out.length?`${paper?'<h3>Sources</h3>':'<h3 class="rd-src">Sources</h3>'}<p>${out.join(' ')}</p>`:'';
}
/* ---- beside the text ---- */
function rdLead(t,d){                    // the two or three figures that sit beside the ruling
  const e=asRecord(d.ev),b=sums(e),h=years(e.horizon_years),k=t.verdict==='KILL'?rdOutcome(d,t.id):null,out=[];
  if(b)out.push([`Expected return${h?` over ${h}`:''}`,signed(b.x,1,'%')],['Odds of success',pc0(b.pu)]);
  if(k&&validNumber(k.rel_pct))out.push(['Lead over its benchmark',pts(k.rel_pct)]);
  else if(yes(t)&&validNumber(t.pm_pct))out.push(['Size approved',`${rdN(t.pm_pct)}%`]);
  return out.length>1?`<div class="rd-facts">${out.map(([n,v])=>`<div><b>${esc(v).replace(/ (points?)$/,' <small>$1</small>')}</b><span>${esc(n)}</span></div>`).join('')}</div>`:'';
}
function rdFacts(t,d,paper){
  const e=asRecord(d.ev),m=asRecord(d.meta),rows=[['Kind of idea',kindOf(t.archetype)],t.sector?['Sector',sectorOf(t.sector)]:null,validNumber(e.horizon_years)?['Horizon',years(e.horizon_years)]:null,paper&&validNumber(e.p_up)?['Odds of success',pc0(e.p_up)]:null,
    held(t)&&validNumber(t.entry)?['Buying price in the case',px(t.entry,t)]:null,m.catalyst_date?[dayMs(m.catalyst_date)<dayMs(String(RS.index&&RS.index.asof||'').slice(0,10))?'Event it waited for':'Event it waits for',day(m.catalyst_date)]:null,t.drafted?['Written',rdDate(t.drafted)]:null];
  return rows.filter(Boolean);
}
function rdKin(t){                       // where else the site speaks about this share
  const ix=RS.index,out=[],st=records(ix&&ix.stocks).find(x=>x.ticker===t.ticker),rep=hasReport(t.ticker),oth=records(ix&&ix.theses).filter(x=>x.ticker===t.ticker&&x.id!==t.id).sort((a,b)=>ruledAt(b)<ruledAt(a)?-1:1);
  oth.forEach(x=>out.push([caseHref(x.id),`${ruledAt(x)>ruledAt(t)?'The later case':'The earlier case'} on ${code(t.ticker)}`,`${rdVerdict(x)}, ${rdDate(ruledAt(x))}`]));
  if(st)out.push([stockHref(t.ticker),`Everything on ${nm(t)}`,'Price, cases and ideas on one page']);
  if(rep)out.push([reportHref(t.ticker),'South Research’s report',`${rep.rating?`Rated ${lower(rep.rating)}`:'Not rated'}${validNumber(rep.tp)?`, target ${px(rep.tp,t)}`:''}`]);
  if(st&&isRecord(st.dossier)&&st.dossier.doc)out.push([docHref(st.dossier.doc),'The company’s figures',st.dossier.asof?`Collected on ${day(st.dossier.asof)}`:'']);
  const id=st&&records(st.ideas).filter(x=>x.doc).sort((a,b)=>String(b.asof)<String(a.asof)?-1:1)[0];if(id)out.push([docHref(id.doc),'The idea card',`${IDEA[id.verdict]||'Idea'}${id.asof?`; card of ${day(id.asof)}`:''}`]);
  return out;
}
const rdLinks=a=>a.length?`<ul class="rd-links">${a.map(([h,n,s])=>`<li><a href="${esc(h)}">${esc(n)}</a>${s?`<span>${esc(s)}</span>`:''}</li>`).join('')}</ul>`:'';
function rdScreen(t,d){                  // the reading view
  const h=rdHead(t,d),P=rdParts(t,d,false),plot=rdPoints(t).length>1;
  return `<div class="rs-hero">${face(h.by,72)}<div><h1>${esc(nm(t))}<span>${esc(code(t.ticker))}, ${esc(bookName(t.book))}</span></h1><p class="r${h.ok?'':' no'}">${esc(h.verdict)}</p><p class="rd-by">${esc(h.line)}</p><p class="w">${esc(h.state)}</p>${h.since?`<p class="rd-since">${esc(h.since)}</p>`:''}</div>${rdLead(t,d)}</div>
  ${plot?'<div class="rs-lev" data-lev></div>':''}${rdCrew(t,d)}
  <div class="rs-read"><div><section class="rs-sec" data-sec="share" hidden><h2>The share over the past year</h2><div class="rd-plot" data-plot></div><p class="rd-note" data-plotnote></p></section>${P.map(s=>`<section class="rs-sec" data-sec="${s.k}"><h2>${esc(s.title)}</h2>${s.html}</section>`).join('')}</div>
  <aside class="rs-side"><nav class="toc" aria-label="On this page"><h2>On this page</h2><ul class="rs-toc">${P.map(s=>`<li><a href="#research/thesis/${esc(encodeURIComponent(t.id))}" data-to="${s.k}">${esc(s.title)}</a></li>`).join('')}</ul></nav><section><h2>Key facts</h2><table class="rd-kv bare"><tbody>${rdFacts(t,d).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section><section><h2>Also on this share</h2>${rdLinks(rdKin(t))}</section></aside></div>`;
}
function rdPaper(t,d){                   // the paper view: the same parts on A4 sheets
  const A=SixA4();A.resetFigures();const h=rdHead(t,d),bet=sums(asRecord(d.ev)),stop=stopFor(t),paid=rdPaid(t),plot=rdCasePlot(t),wide=window.innerWidth>=860?498:Math.max(260,Math.min(498,window.innerWidth-64));   // a small screen shows one long sheet as wide as itself
  const cells=[validNumber(t.price)?['Last price',esc(px(t.price,t)),'',t.price_asof?dayShort(t.price_asof):'']:null,paid!=null?['Paid',esc(px(paid,t)),'','']:validNumber(t.entry)?[yes(t)?'Buying price':'Price proposed',esc(px(t.entry,t)),'','']:null,validNumber(t.target)?['Target',esc(px(t.target,t)),'','']:null,stop!=null?['Stop',esc(px(stop,t)),'','']:null,bet?['Expected return',esc(signed(bet.x,1,'%')),'',years(asRecord(d.ev).horizon_years)?`over ${years(asRecord(d.ev).horizon_years)}`:'']:null,yes(t)&&validNumber(t.pm_pct)?['Size',esc(rdN(t.pm_pct)+'%'),'','of the book']:null].filter(Boolean);
  const P=rdParts(t,d,true),lev=rdPoints(t).length>1?`<div class="rs-lev">${rdTrack(t,wide)}</div>`:'',idea=P.find(p=>p.k==='idea'),rest=P.filter(p=>p.k!=='idea');
  const left=`<div class="a4-people"><p class="a4-sect">Who did what</p>${rdPeople(t,d).map(p=>`<div><b>${esc(p.who)}</b>${rdRole[p.role]?`, ${esc(rdRole[p.role])}`:''}<br>${p.acts.map(a=>esc(Cap(rdAct(a)))).join('<br>')}</div>`).join('')}</div><div style="margin-top:4mm"><p class="a4-sect">Key facts</p>${A.kv(rdFacts(t,d,true).map(([k,v])=>[k,esc(v)]))}</div>`;
  const right=`<p class="rd-ruled${h.ok?'':' no'}">${esc(h.verdict)}</p><p class="rd-by">${esc(h.line)}</p><p class="rd-lead">${esc(h.state)}${h.since?' '+esc(h.since):''}</p>${lev}`,
  fig=plot?A.fig('The share over the past year, with the ruling and the levels of the case',`<div class="rd-plot">${rdPlot({...plot,h:wide<498?240:184},wide)}</div>`,'weekly closing prices'):'';
  const full=rest.map(s=>`<h2 class="a4-h2">${esc(s.title)}</h2>${s.html}`).join('')+`<h2 class="a4-h2">About this paper</h2>${A.disclosures(shell(()=>L)||rdLimits,'case')}`;
  return A.doc([A.page({hdr:{division:'Investment research',kind:'Investment case',region:bookName(t.book),sector:sectorOf(t.sector),ticker:t.ticker,name:nm(t),date:memoDay(ruledAt(t)||t.drafted)},n:1,total:1,title:'The idea',cover:{title:nm(t),sub:code(t.ticker)},lead:cells.length?A.strip(cells):'',left,right:right+fig+(idea?idea.html:''),full})],'<span class="a4-pages-count"></span>');
}

/* ---- the CSV of the model ---- */
function rdCell(v){let s=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(s)&&!/^[+-]?\d+(\.\d+)?$/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}   // a cell that starts like a formula is quoted; numbers pass
function thesisCsv(doc){
  const d=asRecord(doc),t=rdCase(null,d),m=asRecord(d.meta),l=asRecord(d.levels),e=asRecord(d.ev),z=asRecord(d.sizing),b=asRecord(d.base_rate),lib=asRecord(b.library),M=isRecord(d.model)?d.model:null;
  const rows=[['Six South Capital, investment case'],['Case',m.id],['Company',m.name],['Ticker',m.ticker],['Book',BOOK[m.book]||m.book],['Ruling',rdVerdict(t)],['Share of the full size approved',m.size_multiplier],['Kind of idea',kindOf(m.archetype)],['Horizon in years',e.horizon_years],[],
    ['Levels'],['Buying price',l.entry],['Target',l.target],['Stop',stopFor(t)],['Last price',l.price],['Date of the last price',l.price_asof],[],
    ['The bet'],['Outcome','Odds','Return in %'],['The case works',e.p_up,e.up_pct],['The case fails',e.p_down,e.down_pct],['Net dividend yield in % a year','',e.net_div_yield_pct_pa],['Costs in %','',e.fee_tax_drag_pct],['Expected return in %','',e.expected_pct],['Full Kelly size in % of the book','',e.kelly_full_pct],[],
    ['Usual result of ideas of this kind'],['Odds of success',lib.rate],['Usual gain in %',lib.base_up_pct],['Usual loss in %',lib.base_down_pct],[],['Size'],['Allowed by the sizing method, % of the book',z.script_pct],['Set by the portfolio manager, % of the book',z.pm_pct]];
  if(M&&asArray(M.years).length){rows.push([],['Financial model',M.currency||'',M.unit||''],['Line',...M.years]);Object.entries(asRecord(M.lines)).forEach(([k,v])=>rows.push([LINE[k]||Cap(words(k)),...asArray(v)]));
    const v=asRecord(M.valuation);rows.push([],['Value of a share',v.method||'']);[['bear','If it goes badly'],['base','Most likely'],['bull','If it goes well']].forEach(([k,n])=>{if(isRecord(v[k]))rows.push([n,v[k].value,v[k].basis||'']);});}
  return rows.map(r=>r.map(rdCell).join(',')).join('\n')+'\n';
}
function rdSave(d){try{const a=PAGE.createElement('a');a.href=URL.createObjectURL(new Blob([thesisCsv(d)],{type:'text/csv;charset=utf-8'}));a.download=`${String(asRecord(d.meta).id||'case').toLowerCase()}-model.csv`;PAGE.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}catch(_e){}}

/* ---- numbers in the tables of a memo stand to the right ---- */
function rdAlign(root){if(root)root.querySelectorAll('ol').forEach(o=>{let n=o.start;[...o.children].forEach(li=>{li.value=n++;});});if(root)root.querySelectorAll('table.mdt').forEach(t=>{const rows=[...t.querySelectorAll('tbody tr')],n=Math.max(0,...rows.map(r=>r.children.length)),names=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());
  if(n>3&&!t.classList.contains('rd-even')){t.classList.add('rd-wide');rows.forEach(r=>[...r.children].forEach((c,i)=>{if(names[i])c.dataset.h=names[i];}));}
  for(let c=1;c<n;c++){const cells=rows.map(r=>r.children[c]).filter(Boolean),num=cells.filter(x=>/^[\s*~≈+\u2212-]*(?:Rp|US\$|\$)?[\d.,]+(?:\s?(?:%|x|m|bn|tn|pp))?\s*(?:\(.*\))?$/.test(x.textContent.trim())||/^[-–—\s]*$/.test(x.textContent)).length;if(cells.length&&num/cells.length>.6){cells.forEach(x=>x.classList.add('num'));const h=t.querySelector('thead tr');if(h&&h.children[c])h.children[c].classList.add('num');}}});}

function rdOrder(root){                  // the source lists the newest year first; time runs from left to right on this site
  root.querySelectorAll('table.mdt').forEach(t=>{const h=[...t.querySelectorAll('thead th')].slice(1).map(x=>x.textContent.trim());if(h.length<2||!h.every(x=>/^(?:FY ?)?\d{4}(?:-\d\d)?$/.test(x))||!h.every((x,i)=>!i||x<h[i-1]))return;
    t.querySelectorAll('tr').forEach(r=>[...r.children].slice(1).reverse().forEach(c=>r.appendChild(c)));t.classList.add('rd-even');});
}
function rdGo(s){const h=s.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}s.scrollIntoView({block:'start',behavior:'instant'});}   // from the contents list to a section
const rdPut=(my,html)=>{const ok=put(my,html),a=ok&&inside('.rnav a.on');if(a)a.parentNode.scrollLeft=Math.max(0,a.offsetLeft-a.parentNode.offsetLeft-56);return ok;};   // on a phone the open tab is in sight
const rdBar=(href,label,tools)=>`<div class="rs-top"><div class="rcrumb"><a href="${esc(href)}">${esc(label)}</a></div><div class="rd-tools">${tools||''}</div></div>`;
async function crewNames(){for(let i=0;i<50&&!shell(()=>persona('JUDGE'));i++)await sleep(50);}      // the agents' names come with the page's first records; 2.5 s at most
/* The same paper set once more, with the reader left at the line they were reading. */
async function rdAgain(body,set){
  const heads=()=>[...body.querySelectorAll('h1,h2,h3,h4')].filter(h=>h.getClientRects().length),at=heads(),n=at.filter(h=>h.getBoundingClientRect().top<=90).length-1,was=at[n],top=was&&was.getBoundingClientRect().top;
  await set();const now=heads()[n];if(was&&now&&now.textContent===was.textContent)window.scrollBy({top:now.getBoundingClientRect().top-top,behavior:'instant'});
}
async function pageCase(my,id){
  const want=String(id||'').toUpperCase();if(!rdPut(my,`${tabs('theses')}${rdBar('#research/theses','All cases')}<div id="rsBody">${wait('Loading the case…')}</div>`))return;
  const file=`research_doc_thesis_${want.toLowerCase()}`,text=loadDoc(file),record=getLedger();              // asked for together with the index, not after it
  const ix=await start(my);if(!ix)return;const row=records(ix.theses).find(x=>String(x.id).toUpperCase()===want),[d]=await Promise.all([row&&row.doc&&docName(row.doc)!==file?loadDoc(row.doc):text,record]);
  await crewNames();if(!live(my))return;
  const body=inside('#rsBody');if(!body)return;
  if(!d){titled(row?nm(row):'Case');body.innerHTML=`<div class="rd-head"><h1>${esc(row?`${nm(row)}`:'Case not found')}</h1>${row?`<p class="r">${esc(rdVerdict(row))}</p><p>The text of this case cannot be read right now. Please try again later.</p>`:'<p>There is no case under this address. The list of all cases shows every one the fund has argued.</p>'}</div>`;return;}
  if(row&&held(row)){await rdBooks();if(!live(my))return;}
  const t=rdCase(row,d),A=SixA4(),paper=!!A&&A.getView('reportView')==='a4';titled(`${nm(t)}, investment case`);
  const tools=inside('.rd-tools');tools.innerHTML=`${A?`<div class="seg" role="group" aria-label="How to show the case"><button type="button" data-view="a4" aria-pressed="${paper}"${paper?' class="on"':''}>Paper</button><button type="button" data-view="web" aria-pressed="${!paper}"${paper?'':' class="on"'}>Reading view</button></div>`:''}${isRecord(d.model)?'<button type="button" class="rbtn" data-do="csv">Download the model</button>':''}${paper?'<button type="button" class="rbtn" data-do="print">Print</button>':''}`;
  tools.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.view){A.setView('reportView',b.dataset.view);const n=++RS.nav;await pageCase(n,id);const f=inside(`.rd-tools [data-view="${b.dataset.view}"]`);if(f&&live(n))f.focus();return;}
    if(b.dataset.do==='csv')return rdSave(d);
    if(b.dataset.do==='print'){const r=body.querySelector('.a4-doc');if(r&&window.innerWidth<860)await A.paginate(r,{force:true});A.print();}};
  if(paper){
    const all=Promise.all([rdPrices(),Promise.resolve(shell(()=>L)||feed('limits')).then(x=>{rdLimits=x||rdLimits;})]).then(()=>!!RS.prices,()=>false);
    const set=async()=>{body.innerHTML=rdPaper(t,d);rdAlign(body);await A.paginate(body.querySelector('.a4-doc'));};
    const full=await Promise.race([all,sleep(900)]);if(!live(my))return;await set();
    if(full===undefined&&await all&&live(my))await rdAgain(body,set);       // on a slow line the year of prices comes after the paper
    return;
  }
  body.innerHTML=rdScreen(t,d);rdAlign(body);
  const lev=body.querySelector('[data-lev]');if(lev)fitted(lev,W=>{lev.innerHTML=rdTrack(t,W);});
  body.onclick=e=>{const a=e.target.closest('a[data-to]');if(!a)return;e.preventDefault();const s=body.querySelector(`[data-sec="${a.dataset.to}"]`);if(s)rdGo(s);};
  await rdPrices();if(!live(my))return;const o=rdCasePlot(t),sec=body.querySelector('[data-sec="share"]');
  if(o&&sec){sec.hidden=false;const note=sec.querySelector('[data-plotnote]');note.textContent=rdPlotNote(o);rdDraw(sec.querySelector('[data-plot]'),o);}
}
function rdPlotNote(o){
  const ps=o.pts.map(p=>Number(p[1])),pl=Math.min(...ps),ph=Math.max(...ps),room=(ph-pl||ph*.1)*1.6,out=o.levels.filter(l=>l.v>ph+room||l.v<pl-room);
  const seen=o.levels.filter(l=>!out.includes(l)).map(l=>`the ${lower(l.name)}`);
  return `Weekly closing prices${o.split?`, adjusted for ${o.split}`:''}.${seen.length?` ${seen.length===1?'The dashed line is':'The dashed lines are'} ${list(seen)}.`:''}${out.length?` ${list(out.map(l=>`${l.name} ${o.fmt(l.v)}`))} ${out.length===1?'lies':'lie'} outside the picture.`:''}`;
}

/* ---- one share ---- */
async function pageStock(my,ticker){
  const want=String(ticker||'').toUpperCase();if(!rdPut(my,`${tabs('coverage')}${rdBar('#research/coverage','All names studied')}<div id="rsBody">${wait('Loading the share…')}</div>`))return;
  const ix=await start(my);if(!ix)return;const body=inside('#rsBody'),s=records(ix.stocks).find(x=>String(x.ticker).toUpperCase()===want)||records(ix.stocks).find(x=>code(x.ticker)===code(want));if(!body)return;
  if(!s){const r=hasReport(want)||hasReport(want+'.JK');titled(r?nm(r):'Share');body.innerHTML=`<div class="rd-head"><h1>${esc(r?nm(r):code(want)||'Share not found')}</h1><p>${r?`The fund has not argued a case on this share. South Research covers it: <a href="${esc(reportHref(r.ticker))}">read the report</a>.`:'The fund has not studied a share under this name. The list of names shows every one it has.'}</p></div>`;return;}
  const T=records(ix.theses).filter(x=>x.ticker===s.ticker).sort((a,b)=>ruledAt(b)<ruledAt(a)?-1:1),last=T[0]||null,own=T.find(held)||null,lead=own||last,ld=lead&&!own&&yes(lead)?await loadDoc(lead.doc||'research_doc_thesis_'+String(lead.id).toLowerCase()):null;if(own)await rdBooks();if(!live(my))return;   // the state of an order is in the file of the case
  const rep=hasReport(s.ticker),x={...s,name:s.name},price=validNumber(s.price)?s.price:null;titled(nm(x));
  const kills=records(ix.kill_scorecard&&ix.kill_scorecard.rows),kOf=id=>kills.find(k=>k.thesis_id===id),say=lead?rdState(ld?rdCase(lead,ld):{...lead,es:rdRowStatus(lead),price_asof:s.price_asof,price_intraday:s.price_intraday}):s.ideas&&s.ideas.length?'The fund has looked at this share but has not written a case on it.':'The fund keeps the figures of this company but has not written a case on it.',k=lead&&lead.verdict==='KILL'?kOf(lead.id):null;
  const after=c=>{const q=kOf(c.id),h=c===own?rdHolding(c):null;                    // what came of each ruling
    if(q&&validNumber(q.rel_pct))return `<span class="${cls(-q.rel_pct)}">${esc(pts(q.rel_pct))}</span><div class="small muted">against its benchmark</div>`;
    if(h&&validNumber(h.pnl_pct))return `<span class="${cls(h.pnl_pct)}">${esc(signed(h.pnl_pct,1,'%'))}</span><div class="small muted">since it was bought</div>`;
    return yes(c)?`<span class="muted">${esc(own&&c!==own&&stateOf(c)==='none'?'Owned already':stateWord(stateOf(c)))}</span>`:'—';};
  const row=c=>{const w=c!==lead&&c.verdict==='KILL'?why(c):'';return `<tr class="clickable" data-href="${esc(caseHref(c.id))}"><td class="rs-nw"><a href="${esc(caseHref(c.id))}">${esc(rdDate(ruledAt(c)))}</a></td><td>${verdictTag(c.verdict,c.size_multiplier)}${w?`<div class="small muted rd-why">${esc(w)}</div>`:''}</td><td class="num hide-s">${esc(px(c.entry,c))}</td><td class="num">${esc(px(c.target,c))}</td><td class="num hide-s">${esc(px(stopFor(c),c))}</td><td class="num">${after(c)}</td></tr>`;};
  const ideas=records(s.ideas).slice().sort((a,b)=>String(b.asof)<String(a.asof)?-1:1),links=[];
  if(rep)links.push([reportHref(s.ticker),'South Research’s report',`${rep.rating?`Rated ${lower(rep.rating)}`:'Not rated'}${validNumber(rep.tp)?`, target ${px(rep.tp,s)}`:''}${rep.last_update?`, ${day(rep.last_update)}`:''}`]);
  ideas.forEach(i=>{if(i.doc)links.push([docHref(i.doc),'Idea card',`${IDEA[i.verdict]||'Idea'}${i.asof?`; card of ${day(i.asof)}`:''}`]);});
  if(isRecord(s.dossier)&&s.dossier.doc)links.push([docHref(s.dossier.doc),'The company’s figures',s.dossier.asof?`Collected on ${day(s.dossier.asof)}`:'']);
  const scored=T.some(c=>kOf(c.id)&&validNumber(kOf(c.id).rel_pct));
  body.innerHTML=`<div class="rd-stock"><div><h1>${esc(nm(x))}<span>${esc(code(s.ticker))}, ${esc(bookName(s.book))}${s.sector?`, ${esc(rdLow(sectorOf(s.sector)))}`:''}</span></h1>${lead?`<p class="r${yes(lead)?'':' no'}">${esc(rdVerdict(lead))}, ${esc(rdDate(ruledAt(lead)))}</p>`:''}<p>${esc(say)}${k&&rdSince(k)?' '+esc(rdSince(k)):''}</p></div><div class="rd-price" data-price>${price!=null?`<b>${esc(px(price,s))}</b><span>${s.price_asof?`${s.price_intraday?'During trading on':'Close of'} ${esc(day(s.price_asof))}`:'Last price'}</span>`:''}</div></div>
  <section class="panel" data-year hidden><div class="ptitle"><h2 class="rs-h">The share over the past year</h2><span class="aux" data-aux></span></div><div class="rd-pad"><div class="rd-plot" data-plot></div></div><p class="pnote" data-plotnote></p></section>
  <div class="rd-row${T.length&&links.length?'':' one'}">${T.length?`<div class="rd-stack">${panel(T.length===1?'The case':'The cases',`<div class="scroll"><table class="rd-cases"><thead><tr><th>Ruled</th><th>Ruling</th><th class="num hide-s">Buying price</th><th class="num">Target</th><th class="num hide-s">Stop</th><th class="num">Since then</th></tr></thead><tbody>${T.map(row).join('')}</tbody></table></div>`,'',scored?'After a rejection the last column shows how far the share has run ahead of its benchmark, or behind it. Behind means that the rejection was right.':'')}</div>`:''}${links.length?`<div class="rd-stack">${panel('What there is to read',`<div class="rd-pad">${rdLinks(links)}</div>`)}</div>`:''}</div>`;
  await rdPrices();if(!live(my))return;const pts0=rdSeries(s.ticker),sec=body.querySelector('[data-year]');if(pts0.length<3||!sec)return;
  const sp=records(asRecord(RS.prices&&RS.prices.splits)[s.ticker]).filter(z=>validNumber(z.ratio)&&Number(z.ratio)>0&&dayMs(z.date)!=null),adj=(v,at)=>validNumber(v)?sp.filter(z=>dayMs(z.date)>dayMs(memoDay(at))).reduce((a,z)=>a/z.ratio,Number(v)):null;
  const at=lead?ruledAt(lead):'',lv=[];if(lead&&yes(lead)){[['Target',lead.target,'var(--up)'],['Buying price',lead.entry,'var(--ink2)'],['Stop',stopFor(lead),'var(--down)']].forEach(([n,v,c])=>{const q=adj(v,at);if(q!=null)lv.push({name:n,v:q,color:c});});}
  const o={pts:pts0,live:rdLive(s.ticker),levels:lv,from:at,fmt:rdUnits(s),marks:T.map(c=>({date:memoDay(ruledAt(c)),label:`${verdictWord(c.verdict,c.size_multiplier)}, ${dayShort(memoDay(ruledAt(c)))}`,ok:yes(c),href:caseHref(c.id)})),title:`${nm(x)}, weekly closing price over the past year`,h:320,
    split:sp.length?list(sp.map(z=>`the split of ${day(z.date)} (${rdN(z.ratio)} new shares for each old one)`)):''};
  const a=Number(pts0[0][1]),b=Number(pts0[pts0.length-1][1]),mv=a>0?(b/a-1)*100:null;sec.hidden=false;sec.querySelector('[data-aux]').textContent=mv!=null?`${Cap(rdFell(mv))} since ${day(pts0[0][0])}`:'';
  if(price==null){const p=body.querySelector('[data-price]');p.innerHTML=`<b>${esc(px(b,s))}</b><span>Close in the week of ${esc(day(pts0[pts0.length-1][0]))}</span>`;}
  sec.querySelector('[data-plotnote]').textContent=rdPlotNote(o);rdDraw(sec.querySelector('[data-plot]'),o);
}
const rdLow=x=>/^(?:Chinese|Indonesian|Japanese|Asian|European|US|AI)\b/.test(x)?x:lower(x);
const rdRowStatus=t=>({limit:t.entry,max_fill:validNumber(t.entry)&&validNumber(t.max_chase_pct)?t.entry*(1+t.max_chase_pct/100):null,why:t.entry_why||''});

/* ---- one document ---- */
const RD_LESSON={context:'What prompted it',belief:'What the fund believed',outcome:'What happened',cause:'Why it happened',rule:'The rule',affected_agent:'Who it changes',evidence:'The evidence'};
const RD_PLACE={idea:['ideas','#research/ideas','All ideas'],dossier:['coverage','#research/coverage','All names studied'],digest:['reports','#research/reports','All reports and memos'],ic:['reports','#research/reports','All reports and memos'],lesson:['reports','#research/reports','All reports and memos'],postmortem:['reports','#research/reports','All reports and memos']};
function rdDocHead(kind,d,key){
  const m=asRecord(d.meta),n=nm(m),name=m.name||m.ticker?n:'',id=String(m.id||key);
  if(kind==='idea')return{title:name,sub:`${code(m.ticker)}, ${bookName(m.book)}`,voice:IDEA[m.verdict]||'',text:[`Idea card${m.asof?` of ${day(m.asof)}`:''}`,FROM[m.sleeve]?`Found by: ${lower(FROM[m.sleeve])}`:'',FIT[m.regime]||''].filter(Boolean).join('. ')+'.'};
  if(kind==='dossier')return{title:name,sub:`${code(m.ticker)}, the figures`,voice:'',text:`Collected${m.asof?` on ${day(m.asof)}`:''} from ${lower(String(m.source||'the company’s accounts').replace(/\s*\(.*\)\s*$/,'')).replace('yahoo finance','Yahoo Finance')}. It holds no prices, targets or estimates, so that a forecast can be made without them. The amounts are in the currency of the accounts; the file does not name the unit.`};
  if(kind==='ic'){const on=written(d),mo=shell(()=>monthName(m.month))||m.month||'';return{title:`Monthly review, ${mo}`,sub:'',voice:'',text:`${theJudge()} looks back over the month for both books: results, rulings, sizes and what to do next.${on?` Written on ${day(on)}; the returns run from the start of both books to that day.`:''}${startNote(d)}`};}
  if(kind==='digest'){const a=/^(.*?)_?(\d{4}-\d\d-\d\d)$/.exec(id)||[],k=lower(words(a[1]||'')).replace(/\bus\b/g,'US').replace(/\bidx\b/g,'Jakarta').replace(/ close$/,' close');return{title:`Notes at the ${k||'close'}${a[2]?`, ${day(a[2])}`:''}`,sub:'',voice:'',text:'What the fund’s books looked like at that moment, written down for the next session.'};}
  if(kind==='lesson'){const q=/(\d+)$/.exec(id);return{title:q?`Lesson ${Number(q[1])}`:'Lesson',sub:'',voice:'',text:'What the fund changed in its own method, and the results that led to it.'};}
  return{title:Cap(flat(d.title||'Document')),sub:'',voice:'',text:''};
}
async function pageDoc(my,key){
  const k=docName(key).replace(/^research_doc_/,'').toLowerCase(),kind=(/^([a-z]+)_/.exec(k)||[])[1]||'',place=RD_PLACE[kind]||RD_PLACE.digest;
  if(kind==='thesis'){location.replace(caseHref(k.slice(7).toUpperCase()));return;}if(kind==='macro'){location.replace('#research/macro');return;}
  if(!rdPut(my,`${tabs(place[0])}${rdBar(place[1],place[2])}<div id="rsBody">${wait('Loading the document…')}</div>`))return;
  const [,d]=await Promise.all([start(my),loadDoc(k?'research_doc_'+k:''),kind==='ic'?rdBooks():null]);if(!live(my))return;const body=inside('#rsBody');if(!body)return;
  if(!d){titled('Document');body.innerHTML=`<div class="rd-head"><h1>Document not found</h1><p>There is no document under this address, or it cannot be read right now.</p></div>`;return;}
  const h=rdDocHead(kind,d,k),fund=/^(ic|digest|lesson)$/.test(kind),m=asRecord(d.meta),sec=records(d.sections).filter(s=>!(kind==='dossier'&&/^overview$/i.test(s.heading))).map((s,i)=>({h:kind==='lesson'?RD_LESSON[s.heading]||Cap(lower(words(s.heading))):/^overview$/i.test(s.heading)&&i===0?'':headDoc(s.heading),t:String(s.markdown||'').replace(/^\s*#\s+.*$/m,'').replace(/^(?:stamp|source_lessons):.*$/gm,'').replace(kind==='ic'?/^\s*Session\b.*$/m:/^$/,'').replace(/ · /g,', ').replace(fund?/\bJUDGE\b/g:/^$/,'the Judge').replace(fund?/\bBEAR\b/g:/^$/,'the Bear').trim(),k:s.heading})).filter(s=>s.t);
  titled(h.title);const rule=kind==='lesson'?sec.find(s=>s.k==='rule'):null,main=sec.filter(s=>s!==rule),toc=main.filter(s=>s.h).length>=4;
  const text=main.map((s,i)=>`<section data-sec="d${i}">${s.h?`<h2>${esc(s.h)}</h2>`:''}<div class="rbody${toc?'':' rd-cols'}">${mdx(rdMemo(s.t,fund))}</div></section>`).join(''),ix=RS.index,links=[];
  if(m.ticker&&ix){const st=records(ix.stocks).find(x=>x.ticker===m.ticker);records(ix.theses).filter(x=>x.ticker===m.ticker).sort((a,b)=>ruledAt(b)<ruledAt(a)?-1:1).forEach(c=>links.push([caseHref(c.id),`The case of ${rdDate(ruledAt(c))}`,rdVerdict(c)]));
    if(st)links.push([stockHref(m.ticker),`Everything on ${nm(m)}`,'Price, cases and ideas on one page']);if(kind!=='dossier'&&st&&isRecord(st.dossier)&&st.dossier.doc)links.push([docHref(st.dossier.doc),'The company’s figures','']);
    const r=hasReport(m.ticker);if(r)links.push([reportHref(m.ticker),'South Research’s report',`${r.rating?`Rated ${lower(r.rating)}`:'Not rated'}${validNumber(r.tp)?`, target ${px(r.tp,{book:'INDO'})}`:''}`]);}
  const side=links.length?`<section><h2>Also on this share</h2>${rdLinks(links)}</section>`:'';
  body.innerHTML=`<div class="rd-head"><h1>${esc(h.title)}${h.sub?`<span class="rs-dim" style="font-weight:400;font-size:18px;letter-spacing:0;margin-left:8px">${esc(h.sub)}</span>`:''}</h1>${h.voice?`<p class="r">${esc(h.voice)}</p>`:''}${h.text?`<p>${esc(h.text)}</p>`:''}</div>${rule?`<p class="rd-rule">${esc(rdFlat(rule.t,fund))}</p>`:''}`+
    (toc?`<div class="rs-memo"><nav class="toc rs-side" style="grid-template-columns:1fr" aria-label="On this page"><div><h2>On this page</h2><ul class="rs-toc">${main.map((s,i)=>s.h?`<li><a href="${esc('#research/doc/'+encodeURIComponent(k))}" data-to="d${i}">${esc(s.h)}</a></li>`:'').join('')}</ul></div>${side}</nav><div class="rd-text">${text}</div></div>`:`<div class="rs-two"><div class="rd-text">${text}</div>${side?`<aside class="rs-side" style="grid-template-columns:1fr">${side}</aside>`:''}</div>`);
  if(kind==='dossier')rdOrder(body);
  rdAlign(body);body.onclick=e=>{const a=e.target.closest('a[data-to]');if(!a)return;e.preventDefault();const s=body.querySelector(`[data-sec="${a.dataset.to}"]`);if(s)rdGo(s);};
}
const headDoc=h=>Cap(memo(String(h||'').replace(/_/g,' ')).replace(/\bvs\b/g,'against').replace(/\s*[—–]\s*/g,', '));

/* ================================================================== the pages one browses: cases, ideas, macro view, reports, names */
const LSCSS=`
#view-research .rfilters select,#view-research .rfilters input{box-sizing:border-box;height:36px}
.rs-l-tools{display:flex;gap:8px 18px;flex-wrap:wrap;align-items:center}
.rs-l-tools .rbtn{padding:3px 11px}
.rs-l-more{padding:12px 16px 14px;border-top:1px solid var(--hair2)}
.rs-l-none{padding:26px 16px 30px;color:var(--ink2)}.rs-l-none p{margin-bottom:12px}
.rs-l-t td{padding-top:8px;padding-bottom:8px}
.rs-l-t .nm a{text-decoration:none}.rs-l-t .nm a:hover,.rs-l-t tr.clickable:hover .nm a{text-decoration:underline}
.rs-l-t .verdict{display:block;line-height:1.3}
.rs-l-t td .sub1.w{max-width:26ch}
.rs-l-t .q{font-family:var(--voice);font-size:15px;line-height:1.5;color:var(--ink2)}
.rs-l-day{white-space:nowrap}
.rs-l-line{padding:0 16px 13px;color:var(--ink2);font-size:13.5px;max-width:86ch}
/* the kinds of idea: one mark for each case */
.rs-l-kind{display:grid;grid-template-columns:minmax(250px,330px) minmax(0,1fr) 150px;align-items:center;padding:4px 16px 14px}
.rs-l-kind>div{display:contents}.rs-l-kind>div>*{padding:7px 0;min-height:36px;box-sizing:border-box;border-bottom:1px solid var(--hair2);align-self:stretch;display:flex;align-items:center}
.rs-l-kind>div:last-child>*{border-bottom:none}
.rs-l-kind .n{justify-content:flex-end;color:var(--ink2);font-size:13.5px;white-space:nowrap}
.rs-l-kind a.k{color:var(--ink);text-decoration:none}.rs-l-kind a.k:hover{text-decoration:underline}
.rs-l-marks{flex-wrap:wrap;gap:6px 7px}.rs-l-marks .mk{margin:0;display:block;width:14px;height:14px;box-sizing:border-box}.rs-l-marks a{display:block;border-radius:50%}.rs-l-marks a:hover .mk{border-color:var(--ink)}
.rs-l-key{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13px;color:var(--ink2)}
/* idea cards */
.rs-l-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--hair2);overflow:hidden}
.rs-l-card{padding:14px 18px 14px 16px;border-bottom:1px solid var(--hair2);border-right:1px solid var(--hair2);margin:0 -1px -1px 0;display:flex;flex-direction:column;gap:8px}
.rs-l-card h3{font-size:15px;line-height:1.3}.rs-l-card h3 a{color:inherit;text-decoration:none}.rs-l-card h3 a:hover{text-decoration:underline}.rs-l-card h3 span{color:var(--muted);font-weight:400;font-size:13px}
.rs-l-card .q{font-family:var(--voice);font-size:15.5px;line-height:1.48;color:var(--ink2);min-height:4.4em}
.rs-l-card .f{margin-top:auto;font-size:12.5px;line-height:1.45;color:var(--muted)}.rs-l-card .f a{color:var(--ink2)}
.rs-l-hold{color:var(--muted)}.rs-l-t .q.own,.rs-l-card .q.own{font-family:var(--font);font-size:14px}
.rs-l-wide td:first-child{min-width:200px}
.rs-l-from{display:grid;gap:12px;padding:2px 16px 16px}.rs-l-from>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:baseline}
.rs-l-from .b{grid-column:1/-1;height:12px;display:flex;gap:2px}
.rs-l-from .b i{display:block;box-sizing:border-box;border:1px solid var(--dim)}.rs-l-from .b i.go{background:color-mix(in srgb,var(--agent-mark) 34%,transparent);border-color:var(--agent-mark)}
.rs-l-from .n{color:var(--ink2);font-size:13.5px;white-space:nowrap;text-align:right}
@media (max-width:1100px){#view-research .rs-kill{grid-template-columns:minmax(0,1fr)}}
@media (max-width:760px){#view-research .rs-kside{padding:16px}#view-research .rs-kside th{white-space:normal;vertical-align:bottom}}
#view-research .rs-l-even{align-items:stretch}.rs-l-even>.panel{display:flex;flex-direction:column}.rs-l-even .pnote{margin-top:auto}.rs-l-even .rs-l-from{flex:1;align-content:space-evenly}
/* the macro view */
.rs-l-call{display:grid;grid-template-columns:auto minmax(0,1fr) 400px;gap:0 24px;align-items:start;margin:8px 0 0}
.rs-l-call .f{display:flex;gap:6px}.rs-l-call .q{font:italic 26px/1.3 var(--voice);color:var(--agent);max-width:34ch}
.rs-l-call p.w{color:var(--ink);font-size:16px;line-height:1.5;max-width:66ch;margin-top:8px}
.rs-l-call dl{margin:0;border-left:1px solid var(--hair);padding:2px 0 2px 22px;font-size:14px;display:grid;grid-template-columns:1fr 1.35fr;gap:12px 20px}.rs-l-call dt{color:var(--muted);font-size:12.5px}.rs-l-call dd{margin:0;color:var(--ink)}
.rs-l-lean td:first-child{width:25%}.rs-l-trip td:nth-child(2){width:36%}.rs-l-trip .num2{font-size:15px;font-family:var(--cond)}
.rs-l-band{display:block;position:relative;height:16px;max-width:380px;border-left:2px solid var(--dim);border-right:2px solid var(--dim);background:linear-gradient(var(--hair),var(--hair)) 0 50%/100% 2px no-repeat;margin-top:3px}.rs-l-band i{position:absolute;top:3px;width:2px;height:10px;margin-left:-1px;background:var(--ink2)}.rs-l-band b{position:absolute;top:3px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--ink)}
.rs-l-ends .now{position:absolute;transform:translateX(-50%);color:var(--ink);white-space:nowrap}.rs-l-ends{position:relative;display:flex;justify-content:space-between;max-width:384px;font:12.5px/1.5 var(--cond);color:var(--muted);margin-bottom:3px}.rs-l-lean .st{font-weight:600;white-space:nowrap}
.rs-l-memo{display:grid;grid-template-columns:200px minmax(0,1fr) 330px;gap:36px;align-items:start}
.rs-l-memo>*{min-width:0}
.rs-l-toc{list-style:none;margin:0;padding:0;position:sticky;top:110px}
.rs-l-toc button{display:block;width:100%;text-align:left;background:none;border:0;border-left:2px solid var(--hair);padding:5px 0 5px 12px;color:var(--ink2);font:inherit;font-size:13.5px;line-height:1.35;cursor:pointer}
.rs-l-toc button:hover{color:var(--ink);border-left-color:var(--dim)}.rs-l-toc .g button{font-weight:600;color:var(--ink)}
.rs-l-toc li+li.g{margin-top:10px}
.rs-l-text{max-width:74ch}.rs-l-text h3{font-size:19px;letter-spacing:-.005em;scroll-margin-top:110px}.rs-l-text section+section{border-top:1px solid var(--hair);margin-top:26px;padding-top:22px}
.rs-l-text h4{font-size:15px;margin:16px 0 0;scroll-margin-top:110px}
.rs-l-text .rs-say p{margin:5px 0 0}.rs-l-text .rs-by{margin-top:10px}
.rs-l-log details{border-bottom:1px solid var(--hair2);padding:9px 0}.rs-l-log details:first-of-type{border-top:1px solid var(--hair2)}
.rs-l-log summary{cursor:pointer;list-style:none}.rs-l-log summary::-webkit-details-marker{display:none}
.rs-l-log summary b{display:block;font-weight:600;font-size:13.5px}.rs-l-log summary span{color:var(--ink2);font-size:13.5px;line-height:1.45}.rs-l-log summary u{color:var(--link);font-size:12.5px;text-underline-offset:2px;white-space:nowrap}
.rs-l-log details[open] summary u{display:none}
.rs-l-log .rs-say{font-size:14.5px;line-height:1.55;margin-top:6px;overflow-wrap:anywhere}
/* the overview */
#view-research .rs-bar a{align-items:baseline;line-height:42px}.rs-o-row{display:flex;align-items:center;gap:20px}.rs-o-row .rs-bar{flex:none}.rs-o-row .rs-key{margin:0}
.rs-plot text.k{paint-order:stroke;stroke:var(--panel);stroke-width:3px;stroke-linejoin:round}
.rs-o-wait td{vertical-align:baseline}.rs-o-wait td:last-child{white-space:nowrap}.rs-kside td:first-child{white-space:nowrap}.rs-o-wait .nm a{text-decoration:none}.rs-o-wait .nm a:hover{text-decoration:underline}.rs-o-wait td .muted{font-size:13px;font-weight:400}
.rs-o-new{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:hidden}.rs-o-new .lrow{border-bottom:1px solid var(--hair2);margin-bottom:-1px}.rs-o-new .lrow:nth-child(odd){border-right:1px solid var(--hair2)}
.rs-o-say{margin:7px 0 0;padding:0 0 0 17px;color:var(--ink2)}.rs-o-say li{margin:3px 0}.rs-o-q{margin-top:9px}
/* reports */
.rs-l-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}
.rs-l-rep{display:grid;grid-template-columns:300px minmax(0,1fr);gap:20px;align-items:start}
.rs-l-rep .lst{position:sticky;top:104px;max-height:calc(100vh - 124px);overflow-y:auto}
.rs-l-rep .lst a{display:block;padding:10px 16px;border-top:1px solid var(--hair2);text-decoration:none;color:var(--ink2);line-height:1.4}
.rs-l-rep .lst a:hover{background:var(--panel2)}.rs-l-rep .lst a.on{background:var(--panel2);box-shadow:inset 3px 0 0 var(--ink);color:var(--ink)}
.rs-l-rep .lst b{display:block;font-weight:600}.rs-l-rep .lst span{font-size:13px;color:var(--muted)}
.rs-l-paper{padding:22px 28px 30px}.rs-l-paper>h2{font-size:24px;letter-spacing:-.01em}
.rs-l-paper .by{display:flex;gap:10px;align-items:center;color:var(--muted);font-size:13px;margin:8px 0 4px}
.rs-l-paper .in{display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:36px;align-items:start}
.rs-l-paper section{padding-top:20px}.rs-l-paper section>h3{font-size:18px;scroll-margin-top:110px;margin-bottom:2px}
.rs-l-paper .rs-say{max-width:78ch;overflow-wrap:anywhere}.rs-l-paper .scroll{margin:10px 0}
.rs-l-paper .rs-say .mdt td{white-space:normal}.rs-l-paper .mdt{width:100%}.rs-l-paper .mdt th,.rs-l-paper .mdt td{border-left:0;border-right:0}.rs-l-paper .mdt th:first-child,.rs-l-paper .mdt td:first-child{padding-left:0}.rs-l-paper .mdt th:last-child,.rs-l-paper .mdt td:last-child{padding-right:0}
.rs-l-back{display:none}.rs-l-t .rs-l-marks{min-width:48px}.rs-l-t .rs-l-marks a{margin-top:3px}
@media (max-width:1240px){.rs-l1{display:none!important}}
@media (min-width:761px) and (max-width:940px){.rs-l-f3 label.grow{flex:1 1 100%}.rs-l-f3 label:not(.grow){flex:1 1 0}.rs-l-f3 select{width:100%;min-width:0}}
@media (min-width:761px) and (max-width:1120px){.rs-l-fit th,.rs-l-fit td{padding-left:8px;padding-right:8px}.rs-l-fit th:first-child,.rs-l-fit td:first-child{padding-left:16px}.rs-l-fit th:last-child,.rs-l-fit td:last-child{padding-right:16px}}
@media (max-width:1180px){.rs-l-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.rs-l-memo{grid-template-columns:180px minmax(0,1fr);gap:28px}.rs-l-log{grid-column:1/-1;border-top:1px solid var(--hair);padding-top:20px}.rs-l-paper .in{grid-template-columns:minmax(0,1fr)}.rs-l-paper .in>.rs-l-toc{display:none}}
@media (max-width:980px){.rs-l2{display:none!important}.rs-l-call{grid-template-columns:auto minmax(0,1fr)}.rs-l-call dl{grid-column:1/-1;border-left:0;border-top:1px solid var(--hair);padding:12px 0 0;margin-top:16px;display:flex;flex-wrap:wrap;gap:8px 32px}}
@media (max-width:860px){.rs-l-rep{grid-template-columns:minmax(0,1fr)}.rs-l-rep .lst{position:static;max-height:none}.rs-l-rep.one>.lst{display:none}.rs-l-rep.one .rs-l-back{display:block;margin:0 0 12px}.rs-l-memo{grid-template-columns:minmax(0,1fr);gap:20px}.rs-l-toc{position:static;columns:2;column-gap:28px}.rs-l-toc li{break-inside:avoid}}
@media (max-width:760px){
  .rs-o-wait{table-layout:fixed}.rs-o-wait th:first-child{width:47%}.rs-o-wait th:nth-child(3){width:22%}.rs-o-wait th,.rs-o-wait td{padding-left:6px;padding-right:6px}#view-research .rs-o-wait th:first-child,#view-research .rs-o-wait td:first-child{padding-left:16px}.rs-o-wait td:nth-child(4){padding-right:12px}.rs-o-wait .rs-gap{min-width:0}
  .rs-o-new{grid-template-columns:minmax(0,1fr)}.rs-o-new .lrow:nth-child(odd){border-right:0}
  .rs-l-cards{grid-template-columns:1fr}.rs-l-card{padding-right:16px}.rs-l-card .q{min-height:0}
  .rs-l-kind{display:block;padding-bottom:6px}.rs-l-kind>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;padding:8px 0 11px;border-bottom:1px solid var(--hair2)}.rs-l-kind>div:last-child{border-bottom:0}.rs-l-kind>div>*{border-bottom:none;padding:0;min-height:0}.rs-l-kind .rs-l-marks{grid-column:1/-1;grid-row:2}.rs-l-kind .n{grid-column:2;grid-row:1}
  .rs-l-kind .k,.rs-l-from a{min-height:28px}
  .rs-l-call{grid-template-columns:1fr;gap:12px}.rs-l-call .q{font-size:21px}
  .rs-l-toc{columns:1}.rs-l-memo .rs-l-toc li:not(.g){display:none}.rs-l-toc li+li.g{margin-top:2px}.rs-l-toc button{padding-top:8px;padding-bottom:8px}.rs-l-paper{padding:16px 16px 22px}.rs-l-paper>h2{font-size:21px}
  .rs-l-tabs .rbtn{flex:1 1 40%;display:flex;align-items:center;justify-content:center;text-align:center}.rs-l-lean td:first-child,.rs-l-trip td:nth-child(2){width:auto}
  .rs-l-fit{table-layout:fixed}.rs-l-fit th,.rs-l-fit td{padding-left:6px;padding-right:6px;white-space:normal}.rs-l-fit th:first-child,.rs-l-fit td:first-child{padding-left:16px}.rs-l-fit th:last-child,.rs-l-fit td:last-child,.rs-l-fit .c3{padding-right:14px}.rs-l-fit th button{white-space:normal;text-align:inherit}.rs-l-fit .c1{width:43%}.rs-l-fit .c2{width:34%}.rs-l-fit .c3{width:23%}.rs-l-fit .nm{overflow-wrap:break-word}.rs-l-fit .verdict{white-space:normal}
  .rfilters label{flex:1 1 42%;min-width:0}.rfilters label.grow{flex:1 1 100%}.rfilters select{width:100%;min-width:0}
  .rs-l-stack,.rs-l-stack tbody,.rs-l-stack tr,.rs-l-stack td{display:block}.rs-l-stack thead{display:none}.rs-l-stack tr{padding:10px 16px 12px;border-bottom:1px solid var(--hair2)}.rs-l-stack tr:last-child{border-bottom:0}
  .rs-l-paper .mdt.rs-l-stack tr{padding:10px 0 12px}.rs-l-paper .mdt.rs-l-stack td{border:0;padding:1px 0}.rs-l-paper .mdt.rs-l-stack td:first-child{font-weight:600}.rs-l-paper .mdt.rs-l-stack td.num{display:block;margin:0}.rs-l-paper .mdt.rs-l-stack td[data-l]{align-items:baseline}
  .rs-l-stack .verdict{display:inline}.rs-l-stack td .sub1.rs-nw{display:inline;margin-left:8px}
  .rs-l-stack td,.rs-l-stack td:first-child,.rs-l-stack td:last-child{border:0;padding:2px 0;width:auto}.rs-l-stack td.num{text-align:left;display:inline-block;margin-right:20px}.rs-l-stack td[data-l]::before{content:attr(data-l) ": ";color:var(--muted);font:12.5px var(--font)}.rs-l-trip td[data-l]::before{display:block;margin-top:4px}
}
`;
const lsPut=(my,html)=>{const ok=put(my,html),a=ok&&inside('.rnav a.on');if(a&&a.parentNode)a.parentNode.scrollLeft=Math.max(0,a.offsetLeft-a.parentNode.offsetLeft-56);return ok;};   // on a phone the open tab stays in sight
function lsStyles(){if(!PAGE||PAGE.getElementById('rs-style-l'))return;const s=PAGE.createElement('style');s.id='rs-style-l';s.textContent=LSCSS;PAGE.head.insertBefore(s,PAGE.getElementById('a4-style'));}

/* ------------------------------------------------------------------ one frame for every list: filters, count, order, "show all", export */
const lsPick=(v,o)=>Object.prototype.hasOwnProperty.call(o,v||'')?v:'';
const lsSearch=(label,v,hint)=>`<label class="grow">${esc(label)}<input type="search" data-f="q" value="${esc(v||'')}" placeholder="${esc(hint||'')}" autocomplete="off" spellcheck="false"></label>`;
const lsSelect=(label,name,opts,v)=>`<label>${esc(label)}<select data-f="${name}">${opts.map(([k,l])=>`<option value="${esc(k)}"${k===(v||'')?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
const lsHas=(text,q)=>{const t=String(text).toLowerCase();return String(q||'').toLowerCase().split(/\s+/).filter(Boolean).every(w=>t.includes(w));};
const lsBooks=[['','Both books'],['INDO',BOOK.INDO],['GLOBAL',BOOK.GLOBAL]];
const lsLegend=`<span class="rs-l-key"><span>${'<span class="bk s" aria-hidden="true"></span>'}${BOOK.INDO}</span><span>${'<span class="bk n" aria-hidden="true"></span>'}${BOOK.GLOBAL}</span></span>`;
const lsCell=v=>{let s=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(s)&&!/^[+-]?\d+(\.\d+)?$/.test(s))s="'"+s;return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};   // a cell that looks like a formula stays text
const lsNum=(x,d=4)=>validNumber(x)?Number(Number(x).toFixed(d)):'';
function lsSave(name,rows){
  try{const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(lsCell).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'})),a=PAGE.createElement('a');
    a.href=url;a.download=name;PAGE.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},800);}catch(_e){}
}
const lsOrder=(rows,cols,sort)=>{const [k,dir]=String(sort||'').split('-'),c=cols.find(x=>x.k===k&&x.v);if(!c)return rows;const s=dir==='up'?1:-1,none=v=>v==null||v==='';
  return rows.slice().sort((a,b)=>{const x=c.v(a),y=c.v(b);if(none(x)||none(y))return none(x)&&none(y)?0:none(x)?1:-1;return (x<y?-1:x>y?1:0)*s;});};
const lsHead=c=>c.s?`<span class="hide-s">${esc(c.l)}</span><span class="show-s">${esc(c.s)}</span>`:esc(c.l);
function lsTable(rows,cols,sort,href,cls2){
  const [k,dir]=String(sort||'').split('-');
  return `<div class="scroll"><table class="rs-t rs-l-t ${cls2||'rs-l-fit'}"><thead><tr>${cols.map(c=>`<th scope="col" class="${[c.num?'num':'',c.h||''].filter(Boolean).join(' ')}"${c.v?` aria-sort="${c.k===k?(dir==='up'?'ascending':'descending'):'none'}"`:''}>${c.v?`<button type="button" data-sort="${c.k}">${lsHead(c)}</button>`:lsHead(c)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr${href?` class="clickable" data-href="${href(r)}"`:''}>${cols.map(c=>`<td class="${[c.num?'num':'',c.h||''].filter(Boolean).join(' ')}"${c.d?` data-l="${esc(c.d)}"`:''}>${c.c(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
/* the controls stay in the page while only the rows are drawn again, so typing never loses the focus */
function lsRun(host,o){
  const st=o.state,q=s=>host.querySelector(s);let wide=!!(RS.wide&&RS.wide.has(RS.entry));
  const pick=()=>lsOrder(o.rows.filter(r=>o.keep(r,st)),o.cols||[],st.sort);
  const draw=()=>{const rows=pick(),n=q('.rs-l-n'),b=q('.rs-l-b');if(!n||!b)return;
    n.innerHTML=o.count(rows,st);const lim=o.limit||30,short=!wide&&rows.length>lim+8;
    b.innerHTML=rows.length?o.body(short?rows.slice(0,lim):rows,st,rows,wide)+(short&&!o.own?`<div class="rs-l-more"><button type="button" class="rbtn" data-do="all">Show all ${fmt0(rows.length)}</button></div>`:''):`<div class="rs-l-none"><p>${esc(o.empty)}</p><button type="button" class="rbtn" data-do="clear">Clear the filters</button></div>`;
    const x=q('[data-do=csv]');if(x)x.disabled=!rows.length;if(o.after)o.after(b);address(o.path,st);};
  host.addEventListener('input',e=>{const f=e.target.dataset&&e.target.dataset.f;if(f!=='q')return;st.q=e.target.value.trim();draw();});
  host.addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.f;if(!f||f==='q')return;st[f]=e.target.value;draw();});
  host.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
    if(b.dataset.sort){const c=o.cols.find(x=>x.k===b.dataset.sort),[k,d]=String(st.sort||'').split('-'),first=c.up?'up':'down';st.sort=c.k+'-'+(k===c.k?(d==='up'?'down':'up'):first);draw();const again=host.querySelector(`[data-sort="${c.k}"]`);if(again)again.focus();}
    else if(b.dataset.do==='all'){wide=true;(RS.wide=RS.wide||new Set()).add(RS.entry);const from=host.querySelectorAll('.rs-l-b tbody tr').length;draw();const tr=host.querySelectorAll('.rs-l-b tbody tr')[from],l=tr&&(tr.querySelector('a[href]')||tr);if(l){if(l===tr)tr.setAttribute('tabindex','-1');l.focus({preventScroll:true});}}
    else if(b.dataset.do==='clear'){Object.keys(st).forEach(k=>{if(!(o.fixed||[]).includes(k))st[k]='';});host.querySelectorAll('[data-f]').forEach(x=>{x.value='';});draw();const s=host.querySelector('[data-f=q]');if(s)s.focus();}
    else if(b.dataset.do==='csv'&&o.csv)lsSave(o.csv.name,[o.csv.head,...pick().map(o.csv.row)]);});
  draw();
}

/* ------------------------------------------------------------------ cases */
const lsRuled={PASS:yes,HELD:t=>stateOf(t)==='held',ORDERED:t=>stateOf(t)==='ordered',WAITING:t=>/^(waiting|none|blocked|back)$/.test(stateOf(t)),WITHDRAWN:t=>stateOf(t)==='withdrawn',REVISE:t=>t.verdict==='REVISE',KILL:t=>t.verdict==='KILL',NONE:t=>!t.verdict};
const lsRuledWord={PASS:'Approved',HELD:'Approved and held',ORDERED:'Approved, order placed',WAITING:'Approved, no order yet',WITHDRAWN:'Approved, later withdrawn',REVISE:'Sent back',KILL:'Rejected',NONE:'Not ruled on yet'};
const lsBack=t=>records(RS.index&&RS.index.theses).some(x=>x.ticker===t.ticker&&x.id!==t.id&&x.verdict&&ruledAt(x)>ruledAt(t))?'A newer case on the share has been ruled on since.':`${analystOf(t.book)} has to rebuild the case before it can be ruled on.`;
const lsWhy=t=>t.verdict==='REVISE'&&!why(t)?lsBack(t):why(t).replace(/(\w)'(?=s\b)/g,'$1’').replace(/^The case broke the research rules, so its case\b/,'The case broke the research rules, so it');
// approved cases that promise less a year than cash earns, and rejected ones that promised more: the bar in plain sight
const lsCount=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][n]||fmt0(n);
function lsBar(th){
  const Y=new Map(records(ledger().forecasts).map(f=>[f.thesis_id,Number(f.horizon_years)])),B=asRecord(asRecord(ledger().house_view).books),rf=b=>Number(asRecord(B[b]).rf_annual_pct);
  const ann=t=>{const y=Y.get(t.id),e=Number(t.expected_pct);return y>0&&validNumber(t.expected_pct)&&e>-100?(Math.pow(1+e/100,1/y)-1)*100:null;};
  const low=th.filter(t=>yes(t)&&t.status!=='withdrawn'&&rf(t.book)>0&&ann(t)!=null&&ann(t)<rf(t.book)).sort((a,b)=>ann(a)-ann(b));if(!low.length)return'';
  const more=th.filter(t=>/expected return was only/i.test(t.kill_reason||'')&&ann(t)>ann(low[0])).length,k=[...new Set(low.map(t=>t.book))],one=low.length===1;
  return `${Cap(lsCount(low.length))} approved ${one?'case promises':'cases promise'} less a year than ${k.length===1?`the ${fmt(rf(k[0]),1)}% that cash earns in the ${BOOK[k[0]]}`:'cash earns in its book'}: ${list(low.map(nm))}.${more>1?` ${Cap(lsCount(more))} cases that promised more than the lowest of them were rejected because the return was too small, so the bar has not been the same each time.`:''}`;
}
const lsShort=t=>{const s=lsWhy(t).replace(/\.\s*$/,'');return /expected return was negative/i.test(s)?'Expected return below zero':/expected return was only/i.test(s)?'Expected return too small':s;};
const lsTally=th=>[[th.filter(yes).length,'approved'],[th.filter(lsRuled.REVISE).length,'sent back'],[th.filter(lsRuled.KILL).length,'rejected'],[th.filter(lsRuled.NONE).length,'not ruled on yet']].filter(x=>x[0]).map(([n,w])=>`${fmt0(n)} ${w}`);
const lsMark=(t,label,link)=>{const m=`<i class="mk${yes(t)?' yes':t.verdict==='REVISE'?' back':''}${held(t)?' held':''}"></i>`;return link?`<a href="${caseHref(t.id)}" title="${esc(label)}" aria-label="${esc(label)}">${m}</a>`:m;};
const lsMarkKey=th=>`<span class="rs-l-key">${[['mk yes held','Held',th.some(held)],['mk yes','Approved',th.some(t=>yes(t)&&!held(t))],['mk back','Sent back',th.some(lsRuled.REVISE)],['mk','Rejected',th.some(lsRuled.KILL)]].filter(x=>x[2]).map(([c,l])=>`<span><i class="${c}"></i>${l}</span>`).join('')}</span>`;
// the day most prices of a book have, the later one of two; a price of another day is printed with its own
const lsOn=s=>String(s&&s.price_asof||'').slice(0,10);
function lsPriceDay(ix,book){const n=new Map();records(ix.stocks).filter(s=>s.book===book&&lsOn(s)).forEach(s=>n.set(lsOn(s),(n.get(lsOn(s))||0)+1));return([...n].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?1:-1))[0]||[''])[0];}
const lsOwnDay=(ix,s,on)=>on&&on!==lsPriceDay(ix,s.book)?`<span class="sub1">${esc(dayShort(on))}${s.price_intraday&&on===lsOn(s)?', during trading':''}</span>`:'';
const lsCloses=ix=>{
  const P=records(ix.stocks).filter(lsOn),[a,b]=[['INDO','in Jakarta'],['GLOBAL','abroad']].map(([k,w])=>({w,d:lsPriceDay(ix,k),live:P.some(s=>s.book===k&&lsOn(s)===lsPriceDay(ix,k)&&s.price_intraday)})).filter(x=>x.d);if(!a)return'';
  const say=x=>`${x.live?'were taken during trading on':'are the closes of'} ${dayShort(x.d)}`;
  return `Prices ${!b||a.d===b.d&&a.live===b.live?say(a):a.live||b.live?`${a.w} ${say(a)}, those ${b.w} ${say(b)}`:`${say(a)} ${a.w} and ${dayShort(b.d)} ${b.w}`}.${P.some(s=>lsOn(s)!==lsPriceDay(ix,s.book))?' A price of another day carries its own date.':''}`;
};
function lsKinds(th){
  const by=new Map();th.forEach(t=>{const k=t.archetype||'';if(!by.has(k))by.set(k,[]);by.get(k).push(t);});
  const rank=t=>held(t)?0:yes(t)?1:t.verdict==='REVISE'?2:3;
  return [...by].map(([k,a])=>({k,name:kindOf(k),a:a.slice().sort((x,y)=>rank(x)-rank(y)||(ruledAt(x)<ruledAt(y)?1:-1)),ok:a.filter(yes).length})).sort((x,y)=>y.a.length-x.a.length||(x.name<y.name?-1:1));
}
async function pageCases(my,q){
  const lead0='A case is the full argument for buying one share: what the business is worth, what could go wrong, and the prices at which the fund would buy and sell.';
  lsStyles();lsPut(my,frame('theses','Cases',lead0,wait('Loading the cases…')));
  const [ix]=await Promise.all([start(my),getLedger()]);if(!ix||!live(my))return;
  const th=newestFirst(records(ix.theses)),score=new Map(records(asRecord(ix.kill_scorecard).rows).map(k=>[k.thesis_id,k]));
  if(!th.length){lsPut(my,frame('theses','Cases',lead0,wait('No case has been written yet. The first one appears here once an analyst has written it.')));return;}
  const rows=th.map(t=>{const k=t.verdict==='KILL'?score.get(t.id)||null:null,later=t.verdict==='REVISE'?th.find(x=>x!==t&&x.ticker===t.ticker&&x.book===t.book&&String(x.drafted||'')>String(t.drafted||'')):null;
    return{t,k,name:nm(t),kind:kindOf(t.archetype),at:ruledAt(t),stop:stopFor(t),note:yes(t)?stateWord(stateOf(t)):t.verdict==='KILL'?lsShort(t):later?'A newer case followed':t.verdict==='REVISE'?'The analyst has to rework it':''};});
  const order={PASS:0,PASS_REDUCED:1,REVISE:2,KILL:4};
  const cols=[
    {k:'company',l:'Company and kind of idea',s:'Company',h:'c1',up:true,v:r=>r.name.toLowerCase(),c:r=>`<span class="nm">${bookKey(r.t.book)}<a href="${caseHref(r.t.id)}">${esc(r.name)}</a></span><span class="sub1">${esc(code(r.t.ticker))}<span class="hide-s">, ${esc(r.kind[0].toLowerCase()+r.kind.slice(1))}</span></span><span class="sub1 show-s">${esc(day(r.at))}</span>`},
    {k:'ruling',l:'Ruling',h:'c2',up:true,v:r=>(order[r.t.verdict]??3)*10-(Number(r.t.size_multiplier)||0),c:r=>`${verdictTag(r.t.verdict,r.t.size_multiplier)}<span class="sub1 w">${esc(r.note)}</span>`},
    {k:'date',l:'Ruled on',h:'hide-s',v:r=>r.at,c:r=>`<span class="rs-l-day">${esc(day(r.at))}</span>`},
    {k:'entry',l:'Buy at',num:1,h:'hide-s',c:r=>esc(px(r.t.entry,r.t))},
    {k:'target',l:'Target',num:1,h:'rs-l2 hide-s',c:r=>esc(px(r.t.target,r.t))},
    {k:'stop',l:'Stop',num:1,h:'rs-l1 rs-l2 hide-s',c:r=>esc(px(r.stop,r.t))},
    {k:'odds',l:'Odds',num:1,h:'rs-l1 rs-l2 hide-s',v:r=>validNumber(r.t.p_up)?Number(r.t.p_up):null,c:r=>esc(pc0(r.t.p_up))},
    {k:'expected',l:'Expected return',num:1,h:'c3',v:r=>validNumber(r.t.expected_pct)?Number(r.t.expected_pct):null,c:r=>esc(pct1(r.t.expected_pct))},
    {k:'price',l:'Price now',num:1,h:'hide-s',c:r=>{const s=records(ix.stocks).find(x=>x.ticker===r.t.ticker);return esc(px(r.t.price,r.t))+(s&&validNumber(r.t.price)?lsOwnDay(ix,s,lsOn(s)):'');}},
    {k:'since',l:'Share since',num:1,h:'rs-l2 hide-s',v:r=>r.k&&validNumber(r.k.move_pct)?Number(r.k.move_pct):null,c:r=>r.k?esc(pct1(r.k.move_pct)):''},
    {k:'bench',l:'Benchmark since',num:1,h:'rs-l2 hide-s',v:r=>r.k&&validNumber(r.k.bench_pct)?Number(r.k.bench_pct):null,c:r=>r.k?esc(pct1(r.k.bench_pct)):''}];
  const kinds=lsKinds(th),n=k=>th.filter(lsRuled[k]).length,opts=Object.keys(lsRuled).filter(k=>n(k)).map(k=>[k,`${lsRuledWord[k]} (${fmt0(n(k))})`]);
  const st={book:lsPick(q.book,BOOK),ruling:lsPick(q.ruling,lsRuled),kind:kinds.some(k=>k.k===q.kind)?q.kind:'',q:q.q||'',sort:cols.some(c=>c.v&&c.k===String(q.sort||'').split('-')[0])?q.sort:''};
  const top=kinds[0],full=th.some(t=>t.verdict==='PASS'),ok=th.filter(yes).length;
  lsPut(my,frame('theses','Cases',lead0,`
    <div class="rfilters rs-l-f3">${lsSearch('Search',st.q,'Company, code or kind of idea')}${lsSelect('Book','book',lsBooks,st.book)}${lsSelect('Ruling','ruling',[['','All rulings'],...opts],st.ruling)}${lsSelect('Kind of idea','kind',[['','All kinds'],...kinds.map(k=>[k.k,`${k.name} (${fmt0(k.a.length)})`])],st.kind)}</div>
    <section class="panel"><h2 class="sr-only">The list of cases</h2><div class="rs-count"><span class="rs-l-n" role="status"></span><span class="rs-l-tools">${lsLegend}<button type="button" class="rbtn hide-s" data-do="csv">Save as a spreadsheet file</button></span></div><div class="rs-l-b"></div>
      <p class="pnote"><span class="rs-l1 hide-s">Odds are the chance the case gives itself of reaching the target before the stop. </span>The expected return weighs the gain at the target against the loss at the stop, over the whole period of the case. <span class="rs-l2 hide-s">The last two columns show what a rejected share and its benchmark have done since the ruling. </span>${esc(lsCloses(ix))}</p>${lsBar(th)?`<p class="pnote">${esc(lsBar(th))}</p>`:''}</section>
    <section class="section"><div class="shead"><h2>Which kinds of idea get through</h2><p>${esc(kinds.length>1&&top.a.length>kinds[1].a.length?`Every case names the kind of idea it rests on. The most common is “${top.name[0].toLowerCase()+top.name.slice(1)}”: ${plural(top.a.length,'case')}, ${top.ok?`${fmt0(top.ok)} approved`:'none approved'}.`:'Every case names the kind of idea it rests on.')}${ok&&!full?' No case has been approved at full size yet.':''}</p></div>
      <div class="panel"><div class="ptitle"><span class="rs-h">One mark for each case</span><span class="aux">${lsMarkKey(th)}</span></div><div class="rs-l-kind">${kinds.map(k=>`<div><span><a class="k" href="#research/theses?kind=${encodeURIComponent(k.k)}">${esc(k.name)}</a></span><span class="rs-l-marks">${k.a.map(t=>lsMark(t,`${nm(t)}: ${verdictWord(t.verdict,t.size_multiplier).toLowerCase()} ${day(ruledAt(t))}`,true)).join('')}</span><span class="n">${esc(k.ok?`${fmt0(k.ok)} of ${fmt0(k.a.length)} approved`:`None of ${fmt0(k.a.length)}`)}</span></div>`).join('')}</div></div></section>`));
  const host=inside('#rsBody');if(!live(my)||!host)return;
  lsRun(host,{path:'theses',state:st,rows,cols,limit:30,empty:'No case matches these filters.',
    keep:(r,s)=>(!s.book||r.t.book===s.book)&&(!s.ruling||lsRuled[s.ruling](r.t))&&(!s.kind||r.t.archetype===s.kind)&&lsHas(`${r.name} ${r.t.ticker} ${r.kind} ${sectorOf(r.t.sector)}`,s.q),
    count:a=>{const no=a.filter(r=>r.k&&validNumber(r.k.rel_pct)),w=no.filter(r=>r.k.rel_pct<0).length,all=a.length===rows.length,ap=a.filter(r=>yes(r.t)).length;
      const head=all?`${plural(a.length,'case')}: ${list(lsTally(th))}.`:`${plural(a.length,'case')} of ${fmt0(rows.length)}.`;
      const tail=!all&&no.length>1&&!ap?` Since the ruling, ${w?fmt0(w):'none'} of ${fmt0(no.length)} ${w===1?'has done worse than its':'have done worse than their'} benchmark.`:!all&&a.length&&ap===a.length&&ap>1?` ${Cap(list([[a.filter(r=>held(r.t)).length,'held'],[a.filter(r=>stateOf(r.t)==='ordered').length,'with an order placed'],[a.filter(r=>lsRuled.WAITING(r.t)).length,'without an order yet'],[a.filter(r=>lsRuled.WITHDRAWN(r.t)).length,'withdrawn']].filter(x=>x[0]).map(([m,x])=>`${fmt0(m)} ${x}`)))}.`:!all&&a.length>1&&ap?` ${Cap(list(lsTally(a.map(r=>r.t))))}.`:'';
      return esc(head+tail);},
    body:(a,s)=>lsTable(a,cols,s.sort||'date-down',r=>caseHref(r.t.id)),
    csv:{name:`six-south-cases-${String(ix.asof||'').slice(0,10)}.csv`,head:['Company','Code','Book','Ruling','State or reason','Ruled on','Kind of idea','Currency','Buy at','Target','Stop','Price now','Odds %','Expected return %','Share since the ruling %','Benchmark since the ruling %'],
      row:r=>[r.name,code(r.t.ticker),bookName(r.t.book),verdictWord(r.t.verdict,r.t.size_multiplier),yes(r.t)?r.note:t2(r),String(r.at).slice(0,10),r.kind,ccyOf(r.t),lsNum(r.t.entry),lsNum(r.t.target),lsNum(r.stop),lsNum(r.t.price),validNumber(r.t.p_up)?lsNum(r.t.p_up*100,1):'',lsNum(r.t.expected_pct,2),r.k?lsNum(r.k.move_pct,2):'',r.k?lsNum(r.k.bench_pct,2):'']}});
  function t2(r){return r.t.verdict==='KILL'?lsWhy(r.t):r.note;}
}

/* ------------------------------------------------------------------ ideas */
/* One sentence for a card. The feed has none, so it is taken from the card itself: its own headline, else the first
   sentence of "why now" that says something about the company and not about a screen or a rating. */
const lsNoise=/momentum|neglected|washout|\bsleeve|\bscreen|\bADV\b|\bADTV\b|52[- ]?w|52-week|\bcard(?:ed|s)?\b|South Research|house (?:coverage|also|BUY)|published|revisit|re-?affirm|re-?stamp|ideation|idea research|\bstance\b|\bregime\b|21-day|boundary|cooldown|T-(?:INDO|GLOBAL)|\bdossier\b|weekly deep|\bkill|reject|\bJudge\b|\bPROMOTED\b|\bRetained\b|aged out|\btilts?\b|\bdesk\b|\bNEUTRAL\b|\bAVOID|\bre-?advance|discard|downgraded|base rate|registry/i;
const lsCalm=s=>s.replace(/^\s*house BUY\b/i,'South Research rates it a buy').replace(/\bhouse BUY\b/gi,'house buy').replace(/\s*\(downgraded from ADVANCE\)/g,' (it was next in line before)').replace(/\bMOMENTUM or NEGLECTED sleeve\b/g,'momentum screen or on the screen for overlooked companies')
  .replace(/\bkills (it|this|them)\b(?!\s+(?:month|week|quarter|year|session|cycle|window))/g,'rules $1 out').replace(/\bkills the\b/g,'rules out the').replace(/\b(WITH|AGAINST|CAUTIOUS|NEUTRAL|NOT RATED|NOT|ONLY|NEVER|AVOID|AUTOS|CEMENT|NICKEL)\b(?!\s*=)/g,x=>x.toLowerCase())
  .replace(/\b(CONSUMER|ENERGY|INDUSTRIALS|COAL|CONGLOMERATES|FINANCIALS|TECHNOLOGY|INFRASTRUCTURES|HEALTHCARE|PROPERTIES|TRANSPORTATION|BUY|ADD|HOLD|REDUCE|SELL)(?=\s+\*{0,2}\d)/g,x=>x.toLowerCase());
const lsTidy=s=>lsCalm(s).replace(/\bS\d{1,2}(?=\s+(?:projects|states|says|shows|reports|implies|assumes)\b)/g,'the source').replace(/\b(20\d\d)-(0[1-9]|1[0-2])\b(?![-–\d])/g,(x,y,m)=>`${MONTHS[+m-1]} ${y}`).replace(/\s*\[(?:S\d|F\d)[^\]]*\]/g,'').replace(/\s*\((?:S\d+|F\d+)\b[^)]*\)/g,'').replace(/,?\s*\bS\d{1,2}(?:\/S\d{1,2})*(?=[),;])/g,'').replace(/\(\s*\)/g,'').replace(/\s+([,.;:)])/g,'$1').replace(/\ba odds\b/g,'odds')
  .replace(/\bre-kill(ed)?\b/gi,(x,a)=>a?'rejected again':'second rejection').replace(/\b([Kk])illed\b/g,(x,a)=>a==='K'?'Rejected':'rejected').replace(/\bkills\b/g,'rejections').replace(/\bkill(?=\s+(?:level|(?:Rp|\$|HK\$)?\d))/g,'stop').replace(/\bkill\b/g,'rejection').replace(/\bKill\b/g,'Rejection').replace(/\bDISCARDed\b/g,'dropped').replace(/\b(0[1-9]|1[0-2])-([0-2]\d|3[01])(?=\s+(?:record|rejection|stop|thesis|case|mark|tape|second|basis|stamp|disclosure|low|high)\b)/g,(x,m,d)=>`${+d} ${MONTHS[+m-1]}`);
const lsText=d=>records(d&&d.sections).map(s=>String(s.markdown||'')).join('\n\n');
const lsSplit=s=>s.split(/(?<=[.!?])(?<!\b(?:exp|vs|no|approx|est|incl|excl|e\.g|i\.e|cf|Inc|Corp|Ltd|Co|St)\.)\s+(?=[A-Z0-9“"(])/);
const lsFound={MOMENTUM:'Found by the screen for shares that have been rising.',NEGLECTED:'Found by the screen for companies that few others follow.',WASHOUT:'Found by the screen for shares after a sell-off.',COVERAGE:'South Research rated it a buy.'};
function lsIdea(d,i,long){
  const raw=lsText(d);if(!raw)return'';
  const h=/^#\s+\S+\s+[—–-]\s+(.+)$/m.exec(raw);let tag=h?h[1].trim():'';
  if(/house coverage|\bTbk\b|kill revisit|^PT\b|IDEATION|\(20\d\d/i.test(tag)||tag.split(/\s+/).length<4)tag='';
  if(tag){const c=/^([^:]{3,40}):\s+(.{12,})$/.exec(tag);if(c)tag=c[2];tag=Cap(lsTidy(flat(tag)).replace(/[.;,]\s*$/,''))+'.';}
  const why2=/(?:^|\n)(?:\*\*)?(?:Signal\s*\/\s*)?why now[.:]?(?:\*\*)?[.:]?\s*([\s\S]*?)(?:\n\s*\n|$)/i.exec(raw),body=why2?why2[1]:'',sent=lsSplit(flat(body)).map(x=>x.trim());
  const say=x=>lsTidy(x.replace(/^(?:Named )?variant:\s*/i,'')),good=sent.filter(x=>x.length>45&&!lsNoise.test(x)).map(say),tail=/(?:South Research|house)[^:]{0,170}\):\s+(.{40,})$/i.exec(sent[0]||''),now=good[0]||(tail?Cap(say(tail[1])):'');
  if(long&&now)return now;if(tag)return tag;if(now)return now;
  if(/^\s*\**kill revisit/i.test(body))return'Taken up again after a rejection, because the share had become cheaper.';
  const m=/target of `?(Rp|US\$|\$|HK\$)\s?([\d,.]+)`? (?:against|vs) `?(?:Rp|US\$|\$|HK\$)\s?([\d,.]+)/i.exec(raw);
  if(m){const v=x=>money(Number(String(x).replace(/,/g,'')),m[1]==='Rp'?'IDR':'USD',m[1]==='Rp'?0:2);return `South Research rated it a buy, with a target of ${v(m[2])} against a price of ${v(m[3])}.`;}
  if(lsFound[i.sleeve])return lsFound[i.sleeve];
  const rest=raw.replace(/^#.*$/gm,'').split(/\n\s*\n/).flatMap(p=>lsSplit(flat(p))).map(x=>x.trim()).filter(x=>x.length>45&&!lsNoise.test(x)&&!/^\W*(?:EV\b|Archetype|Fast|Primary|Method|Sources|Anchor|Valuation|Check|\d|Does|Do|Is|Are|Can|What|How|Why|Will)|\?$/i.test(x));
  return rest[0]?say(rest[0]):'';
}
function lsBackIf(d){                    // what would bring a dropped idea back, in the card's own words; else the question it leaves open
  const s=lsTidy(flat(lsText(d))),m=/\b(?:[Rr]evisit(?: trigger)?|[Rr]e-?open(?: condition)?|[Rr]e-?test|[Rr]e-?advance|[Rr]e-?card)(?: only)?\s*:?\s+(?:re-?(?:card|test|visit)\s+)?(?:only\s+)?((?:after|on|when|if|once|at|near|a|an|with|for|back|two|three|executed|FCF)\b[^.]*(?:\.\d[^.]*)*)\./.exec(s);
  if(m&&m[1].length>12)return Cap(m[1].trim())+'.';
  const k=/questions?(?: if ever re-?carded| if re-?carded)[^:]*:\s*(?:1\.\s*|\(1\)\s*)?([A-Z][^?]{20,}\?)/i.exec(s);if(k)return`Still open: ${k[1]}`;
  const line=lsText(d).split('\n').find(l=>/\bEV\b/.test(l)&&/FAIL|fails|negative|<\s?0/.test(l)&&!/\bif\b|split/i.test(l)),r=line&&/=\s*\**\s*([-−–]\d+(?:\.\d+)?)\s*%/.exec(line);
  return r?`The card names no condition. Its first rough sum gave an expected return of ${pct1(Number(r[1].replace(/[−–]/,'-')))}.`:'';
}
function lsWaits(d){                     // what a card on watch is waiting for
  const s=lsTidy(flat(lsText(d))),m=/\bADVANCE only (?:on|if|when|at|after|with)\s+([^.]+(?:\.\d[^.]*)*)\./.exec(s);return m?`Moves on only with ${m[1].trim()}.`:'';
}
const lsFillers=new WeakMap();
function lsLazy(host){                   // a card's text loads when the card comes into view
  if(!host)return;const todo=[...host.querySelectorAll('[data-idea]')];if(!todo.length)return;
  const fill=async el=>{const doc=el.dataset.idea,mode=el.dataset.as;el.removeAttribute('data-idea');const d=await loadDoc(doc);if(!el.isConnected)return;
    const i={sleeve:el.dataset.from},s=!d?'The card cannot be read right now.':mode==='back'?lsBackIf(d)||'The card names no condition.':(mode==='watch'?lsWaits(d):'')||lsIdea(d,i,mode!=='row')||'The card gives no reason in one sentence.';
    el.classList.remove('rs-l-hold');el.classList.toggle('own',/^(?:South Research rated it|Found by the screen|Taken up again|The card )/.test(s));el.textContent=cut(caseWord(s),240).replace(/\s*\([^)]*…$/,'…');};
  if(typeof IntersectionObserver!=='function'){todo.forEach(fill);return;}
  const old=lsFillers.get(host);if(old)old.disconnect();
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);fill(e.target);}}),{rootMargin:'300px 0px'});lsFillers.set(host,io);todo.forEach(x=>io.observe(x));
}
const LSAGAIN=6;
function lsAgain(ix,days){               // rejected shares that are cheaper today, the ones the fund may take up again
  const th=records(ix.theses),last=new Map();
  records(asRecord(ix.kill_scorecard).rows).forEach(k=>{const o=last.get(k.ticker);if(!o||String(k.killed)>String(o.killed))last.set(k.ticker,k);});
  const later=k=>th.some(t=>t.ticker===k.ticker&&t.book===k.book&&t.verdict==='KILL'&&ruledAt(t).slice(0,10)>String(k.killed).slice(0,10));   // turned down again, and the scorecard does not have it yet
  return [...last.values()].filter(k=>!later(k)&&validNumber(k.move_pct)&&k.move_pct<0&&!k.px_stale&&(days==null||(daysSince(k.killed)??0)>=days)&&!th.some(t=>t.ticker===k.ticker&&t.book===k.book&&t.verdict!=='KILL'&&/^(draft|attacked|judged|live)$/.test(t.status)&&String(ruledAt(t)).slice(0,10)>=String(k.killed)))
    .map(k=>({k,t:th.find(t=>t.id===k.thesis_id)||k})).sort((a,b)=>a.k.move_pct-b.k.move_pct);
}
async function pageIdeas(my,q){
  const lead0='An idea starts as a card: one page on why a share may be mispriced and what a full case would have to answer.';
  lsStyles();lsPut(my,frame('ideas','Ideas',lead0,wait('Loading the idea cards…')));
  const ix=await start(my);if(!ix)return;
  const th=newestFirst(records(ix.theses)),ideas=records(ix.ideas).map(i=>{
    const all=th.filter(t=>t.ticker===i.ticker&&t.book===i.book),on=String(i.asof||'').slice(0,10),after=all.filter(t=>String(t.drafted||t.judged||'').slice(0,10)>=on);
    return{i,name:nm(i),at:on,t:i.verdict==='PROMOTED'?(after[after.length-1]||all[0]||null):all[0]||null,from:FROM[i.sleeve]||words(i.sleeve)||'Not stated'};}).sort((a,b)=>a.at<b.at?1:a.at>b.at?-1:a.name<b.name?-1:1);
  if(!ideas.length){lsPut(my,frame('ideas','Ideas',lead0,wait('No idea card is on file. New ones are written on weekdays.')));return;}
  const LIM=await Promise.race([Promise.resolve(shell(()=>L)||feed('limits')),sleep(900)]);if(!live(my))return;
  const days=asRecord(asRecord(asRecord(LIM).limits||LIM).exits).judge_kill_cooldown_days,again=lsAgain(ix,validNumber(days)?Number(days):null);
  const nOf=v=>ideas.filter(x=>x.i.verdict===v).length,st={book:lsPick(q.book,BOOK),state:lsPick(q.state,IDEA),q:q.q||''};
  const caseNote=(x,plain)=>x.t?`<a href="${caseHref(x.t.id)}">${esc(verdictWord(x.t.verdict,x.t.size_multiplier))}</a>${esc(` on ${day(ruledAt(x.t))}`)}`:plain;
  const card=x=>`<article class="rs-l-card"><h3>${bookKey(x.i.book)}<a href="${stockHref(x.i.ticker)}">${esc(x.name)}</a> <span>${esc(code(x.i.ticker))}</span></h3><p class="q voice rs-l-hold" data-idea="${esc(docName(x.i.doc))}" data-from="${esc(x.i.sleeve)}" data-as="${x.i.verdict==='WATCH'?'watch':'card'}">Loading the card…</p>
    <p class="f">${esc(`${x.from}, ${day(x.at)}.`)}${FIT[x.i.regime]?` ${esc(FIT[x.i.regime])}.`:''}${x.t?` An earlier case: ${caseNote(x).replace(/^(<a [^>]*>)([A-Z])/,(m,a,b)=>a+b.toLowerCase())}.`:''} <a class="rs-nw" href="${docHref(x.i.doc)}">Read the card</a></p></article>`;
  const became=[{k:'c',l:'Company',c:x=>`<span class="nm">${bookKey(x.i.book)}<a href="${stockHref(x.i.ticker)}">${esc(x.name)}</a></span><span class="sub1">${esc(code(x.i.ticker))}, <a href="${docHref(x.i.doc)}">read the card</a></span>`},{k:'w',l:'The idea in one sentence',c:x=>`<span class="q voice rs-l-hold" data-idea="${esc(docName(x.i.doc))}" data-from="${esc(x.i.sleeve)}" data-as="row">Loading the card…</span>`},
    {k:'f',l:'Where it came from',h:'rs-l2',c:x=>esc(x.from)},{k:'d',l:'Card dated',d:'Card dated',c:x=>`<span class="rs-l-day">${esc(day(x.at))}</span>`},{k:'o',l:'The case',d:'The case',c:x=>x.t?`<a href="${caseHref(x.t.id)}">${verdictTag(x.t.verdict,x.t.size_multiplier)}</a><span class="sub1 rs-nw">${esc(day(ruledAt(x.t)))}</span>`:'<span class="muted">No case on file yet</span>'}];
  const dropped=[became[0],{k:'w',l:'What would bring it back',c:x=>`<span class="q voice rs-l-hold" data-idea="${esc(docName(x.i.doc))}" data-from="${esc(x.i.sleeve)}" data-as="back">Loading the card…</span>`},became[2],{k:'d',l:'Dropped on',d:'Dropped on',c:x=>`<span class="rs-l-day">${esc(day(x.at))}</span>`},{k:'o',l:'Earlier case',d:'Earlier case',c:x=>x.t?`<a href="${caseHref(x.t.id)}">${verdictTag(x.t.verdict,x.t.size_multiplier)}</a><span class="sub1 rs-nw">${esc(day(ruledAt(x.t)))}</span>`:'<span class="muted">None</span>'}];
  const late=ideas.filter(x=>x.i.verdict==='PROMOTED'&&x.t&&ruledAt(x.t).slice(0,10)<x.at).length;
  const groups=[['ADVANCE','Next in line for a case','An analyst picks from these when the next cases are written.'],['WATCH','On watch','Interesting, but something has to change first: a price, or a set of results.'],['PROMOTED','Became a case',`${ideas.some(x=>x.i.verdict==='PROMOTED'&&!x.t)?'An analyst has taken these up.':'Each of these shares got a full case.'}${late?` ${late} of the cards ${late===1?'was':'were'} renewed after the ruling.`:''}`],['DISCARD','Dropped','Turned down at the card. A dropped idea can come back if something changes.']];
  const max=Math.max(1,...Object.values(ideas.reduce((o,x)=>{o[x.from]=(o[x.from]||0)+1;return o;},{}))),src=Object.entries(ideas.reduce((o,x)=>{const s=o[x.from]=o[x.from]||{n:0,c:0};s.n++;if(x.i.verdict==='PROMOTED')s.c++;return o;},{})).sort((a,b)=>b[1].n-a[1].n);
  const side=`<div class="dgrid wide-l rs-l-even">${panel('Cheaper than when they were turned down',again.length?`<div class="scroll"><table><thead><tr><th>Company</th><th class="hide-s">Why it was rejected</th><th class="num hide-s">Price then</th><th class="num hide-s">Price now</th><th class="num">Since then</th></tr></thead><tbody>${again.slice(0,LSAGAIN).map(({k,t})=>`<tr><td><span class="nm">${bookKey(k.book)}<a href="${caseHref(k.thesis_id)}">${esc(nm(t))}</a></span><span class="sub1 rs-nw">${esc(`${code(k.ticker)}, rejected ${day(ruledAt(t)||k.killed)}`)}</span></td><td class="hide-s">${esc(t.verdict?lsShort(t):'')}</td><td class="num hide-s">${esc(px(k.px_at_kill,k))}</td><td class="num hide-s">${esc(px(k.px_now,k))}</td><td class="num">${esc(pct1(k.move_pct))}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${validNumber(days)&&days>0?`No share rejected at least ${plural(days,'day')} ago is cheaper today than on the day of its ruling.`:'No rejected share is cheaper today than on the day of its ruling.'}</div>`,again.length>LSAGAIN?`The ${fmt0(LSAGAIN)} largest falls of ${fmt0(again.length)}`:'',esc(`A rejected share may come back${validNumber(days)&&days>0?` after ${plural(days,'day')}`:''} with a new case that says what has changed. Listed here are those that have become cheaper.`))}
    ${panel('Where the ideas come from',`<div class="rs-l-from">${src.map(([k,s])=>`<div><span>${esc(k)}</span><span class="n">${esc(`${s.c?fmt0(s.c):'None'} of ${fmt0(s.n)} became a case`)}</span><span class="b">${s.c?`<i class="go" style="width:${(s.c/max*100).toFixed(1)}%"></i>`:''}${s.n>s.c?`<i style="width:${((s.n-s.c)/max*100).toFixed(1)}%"></i>`:''}</span></div>`).join('')}</div>`,'','A screen is a computer search over prices and trading. South Research covers Jakarta shares only.')}</div>`;
  lsPut(my,frame('ideas','Ideas',`${lead0} ${fmt0(ideas.length)} ${ideas.length===1?'card is':'cards are'} on file.`,`
    <div class="rfilters">${lsSearch('Search',st.q,'Company or code')}${lsSelect('Book','book',lsBooks,st.book)}${lsSelect('What became of it','state',[['','All ideas'],...groups.filter(g=>nOf(g[0])).map(g=>[g[0],`${g[1]} (${fmt0(nOf(g[0]))})`])],st.state)}</div>
    <p class="rs-l-n sr-only" role="status"></p><div class="rs-l-b"></div>`));
  const host=inside('#rsBody');if(!host)return;RS.open=RS.open||new Map();const open=RS.open.get(RS.entry)||new Set();RS.open.set(RS.entry,open);   // "back" finds the groups as they were left
  lsRun(host,{path:'ideas',state:st,rows:ideas,own:true,limit:1e6,empty:'No idea card matches these filters.',
    keep:(x,s)=>(!s.book||x.i.book===s.book)&&(!s.state||x.i.verdict===s.state)&&lsHas(`${x.name} ${x.i.ticker} ${x.from} ${sectorOf(x.i.sector)}`,s.q),
    count:a=>esc(`${plural(a.length,'idea card')} shown`),after:lsLazy,
    body:(a,s)=>{const few=shell(()=>matchMedia('(max-width:760px)').matches)?6:12,parts=groups.map(([k,title,line])=>{const g=a.filter(x=>x.i.verdict===k);if(!g.length)return'';
        const all=open.has(k)||s.state===k||g.length<=few+4,show=all?g:g.slice(0,few),rows=k==='ADVANCE'||k==='WATCH'?`<div class="rs-l-cards">${show.map(card).join('')}</div>`:lsTable(show,k==='PROMOTED'?became:dropped,'',null,'rs-l-stack rs-l-wide');
        return `<section class="panel" data-group="${k}" style="margin-bottom:20px"><div class="ptitle"><h2 class="rs-h">${esc(title)}</h2><span class="aux">${esc(plural(g.length,'card'))}</span></div><p class="rs-l-line">${esc(line)}</p>${rows}${all?'':`<div class="rs-l-more"><button type="button" class="rbtn" data-open="${k}">Show all ${fmt0(g.length)}</button></div>`}</section>`;});
      const plainView=!s.state&&!s.q;return parts.slice(0,2).join('')+(plainView?`<div style="margin-bottom:20px">${side}</div>`:'')+parts.slice(2).join('');}});
  host.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-open]');if(!b)return;const k=b.dataset.open,links=()=>host.querySelectorAll(`[data-group="${k}"] .rs-l-card h3 a,[data-group="${k}"] td:first-child .nm a`),from=links().length;open.add(k);const s=host.querySelector('[data-f=state]');if(s){st.state=st.state||'';s.dispatchEvent(new Event('change',{bubbles:true}));}const l=links()[from];if(l)l.focus({preventScroll:true});});
}

/* ------------------------------------------------------------------ macro view */
const lsMonth=(m,d)=>`${+d} ${MONTHS[+m-1]}`;
function lsMac(t){                       // raw markdown in, plainer markdown out; figures stay as they are
  return lsTidy(memo(String(t||'')
    .replace(/\b(0[1-9]|1[0-2])-([0-2]\d|3[01])\/(0[1-9]|1[0-2])-([0-2]\d|3[01])\b/g,(x,a,b,c,d)=>`${lsMonth(a,b)} and ${lsMonth(c,d)}`).replace(/\b(\d{1,2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(20\d\d)\b/g,'$1 $2 $3').replace(/\bUNCHECKABLE post-(?=\d)/g,'could not be checked after ').replace(/\bUNCHECKABLE\b/g,'could not be checked').replace(/\bIN BAND\b/g,'inside the band').replace(/\bAGREES\b/g,'agrees').replace(/\bNEUTRALs\b/g,'neutral leans').replace(/\bidx_foreign_flow_feed\b/g,'the Jakarta foreign-flow feed').replace(/\bdxy\b/g,'DXY').replace(/\busd_idr\b/g,'USD/IDR').replace(/\borderly `?HKD=X`?(?!\s*`?\d)/g,'an orderly Hong Kong dollar')
    .replace(/(20\d\d)-(\d\d)-(\d\d)\/(\d\d)\b/g,(x,y,m,a,b)=>`${+a} to ${+b} ${MONTHS[+m-1]} ${y}`).replace(/\b(0[1-9]|1[0-2])-(\d\d)\/(\d\d)\b/g,(x,m,a,b)=>`${+a} to ${lsMonth(m,b)}`)
    .replace(/`/g,'').replace(/\bINDO\b(?!\s+rate)/g,'Indonesia').replace(/\s*\(\d+-\d+,\s*federalreserve\.gov[^)]*\)/g,'').replace(/;\s*quote is [^;]*$/,'')
    .replace(/\s+(?:reachable\s+)?in\s+(?:the\s+)?brief, prices cache,? (?:(?:driver )?decks,? )?(?:and|or) (?:repo|driver decks|decks)\b/g,'').replace(/\(the house [a-z]+ deck,\s*/g,'(').replace(/\s*\(the house [a-z]+ deck\)|,\s*the house [a-z]+ deck\b/g,'').replace(/\b([Tt]he) house ([a-z]+) deck\b/g,'$1 fund’s own $2 assumptions').replace(/\bthe market-parameter file\b/g,'the fund’s rate table')
    .replace(/\((?:\^?[A-Z]{2,5}(?:[=-][A-Z](?:\.[A-Z]+)?)?)(?:,\s*|\))/g,x=>x.endsWith(')')&&!/[=^-]/.test(x)?x:x.endsWith(')')?'':/[=^-]/.test(x)?'(':x).replace(/\s*\^TNX\b/g,'').replace(/\bIDR=X\b/g,'the rupiah').replace(/\bHKD=X\b/g,'the Hong Kong dollar').replace(/\^JKSE\b/g,'the Jakarta index').replace(/\b(?:DX-Y\.NYB|BZ=F|CL=F|NG=F|TIO=F|GC=F|SI=F|HG=F|ALI=F|Z[A-Z]=F)\s*/g,'')
    .replace(/\(\s*(?:foreign-flow feed )?\{\},?\s*n=0\s*\)/g,'').replace(/\s*\(the foreign-flow feed \{\},\s*n=0\)/g,'')
    .replace(/(^|[\s(~,;])(0[1-9]|1[0-2])-([0-2]\d|3[01])\b(?!\s*(?:%|bp|pp|x\b|-|\.\d))/g,(x,a,m,d)=>a+lsMonth(m,d)).replace(/\b(\d{1,2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,'$1 $2').replace(/~?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d\d?)[-–](\d\d?)\b/g,'about $2 to $3 $1')
    .replace(/\b0(\d) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,'$1 $2').replace(/~?\babout (\d+ to \d+ [A-Z][a-z]{2}) FOMC\b/g,'the FOMC meeting of about $1').replace(/>\s?60d stale/g,'more than 60 days old').replace(/\(>\s?60d\)/g,'(more than 60 days old)').replace(/\basof\b/g,'as of').replace(/\bd\/d\b/g,'in a day').replace(/\bw\/w\b/g,'in a week').replace(/\bfeed refreshes\s*[—–-]+\s*un-quarantines flow narratives\b/i,'fresh data that let the desk judge the flows again').replace(/\bUNVERIFIED\b/g,'not verified').replace(/\bSTALE\b/g,'out of date').replace(/\bHELD\b/g,'held').replace(/\bCO-SIGN\b/g,'agrees with').replace(/\bCOMPLETE\b/g,'complete').replace(/\bPENDING\b/g,'pending').replace(/\bNOT\b/g,'not')
    .replace(/\bNEUTRAL\b/g,'neutral').replace(/\bFAVOR\b/g,'favour').replace(/\bAVOID\b/g,'avoid').replace(/\bCAUTIOUS\b/g,'cautious').replace(/^(?:DELTA|FULL rebuild)\s*[—–-]\s*/,'')))
    .replace(/(^|\n|[a-z)%\d][.!?]\s+|\n[-*]\s+)(\*\*)?([a-z])(?=[a-z’]*[\s,.;:])/g,(x,a,b,c)=>a+(b||'')+c.toUpperCase()).replace(/\bvs\.? /g,'against ').replace(/\s*[—–-]\s*no frontmatter change\b/gi,'').replace(/\bOn stamped the fund’s rate table inputs\b/,'On the fund’s own rate table').replace(/\b([Tt])he the\b/g,'$1he').replace(/\b([A-Z][a-z]+) \(\1\)/g,'$1');
}
const lsWho=s=>macroCrew().find(n=>String(s||'').includes(n))||'';
const lsMacroTitle=h=>/^global/i.test(h)?'The world':/^fx/i.test(h)?'Currencies and Indonesia':/^overview/i.test(h)?'The call':Cap(memo(h.replace(/\s*[—–-]\s*(?:Severin|Ferrand)[\s\S]*$/,'').replace(/,?\s*\d{4}-\d\d-\d\d/,'')).toLowerCase());
const LSRUN={'global rates path':'Interest rates','usd trend':'The dollar','china impulse':'China','commodity complex':'Commodities','global risk appetite':'Appetite for risk','rate differentials / policy divergence':'The gap between rates','indonesia block':'Indonesia','synthesis':'Taken together'};
const lsRunTitle=t=>{const k=t.toLowerCase().replace(/[.:]\s*$/,'').trim();return LSRUN[k]||(/^tilts/.test(k)?'The leans, one by one':/^transmission/.test(k)?'What it means for the shares held':Cap(memo(t).replace(/\s*[—–]\s*/g,', ').replace(/[.:]\s*$/,'').toLowerCase()));};
function lsParts(md){                    // "**Heading.** text" paragraphs become headed parts
  const out=[];String(md||'').replace(/^#\s.*$/gm,'').split(/\n\s*\n/).forEach(p=>{const t=p.trim();if(!t)return;const m=/^\*\*([^*\n]{3,70}?)\.?\*\*[.:]?\s+([\s\S]+)$/.exec(t);
    if(m)out.push({h:lsRunTitle(m[1]),body:m[2]});else if(out.length)out[out.length-1].body+='\n\n'+t;else out.push({h:'',body:t});});return out;
}
function lsLog(md){                      // the change notes: one bullet a review, newest first
  return String(md||'').split(/\n(?=- 20\d\d-\d\d-\d\d)/).map(l=>{const m=/^\s*-?\s*(20\d\d-\d\d-\d\d)(?:T[\d:.+Z-]*)?\s*(?:\(([^)]*)\))?\s*:?\s*([\s\S]+)$/.exec(l);if(!m)return null;
    const role=(/\b(MACRO_GLOBAL|MACRO_FX)\b/.exec(m[2]||'')||[])[1]||'',text=m[3].trim(),kind=/^FULL rebuild/i.test(text)?'Written anew':/no change/i.test(text.slice(0,60))?'No change':/no marker tripped|untripped/i.test(text.slice(0,90))?'No change':/^FX\/transmission/i.test(text)?'Currency part written anew':'Changed';
    return{at:m[1],who:role?personaOf(role):'',kind,text};}).filter(Boolean);
}
const lsJump=(host)=>host.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-to]');if(!b)return;const t=host.querySelector(`[data-at="${b.dataset.to}"]`);if(!t)return;t.setAttribute('tabindex','-1');t.scrollIntoView({behavior:shell(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)?'auto':'smooth',block:'start'});t.focus({preventScroll:true});});
function lsWeekly(log){                  // says "every week" only for as long as the log shows it
  const d=[...new Set(log.map(l=>String(l.at).slice(0,10)))].filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort().reverse();let i=0;while(i+1<d.length&&(Date.parse(d[i])-Date.parse(d[i+1]))/864e5<=8)i++;
  return 'The view should be checked against the readings above every week.'+(i>=2&&(daysSince(d[0])??99)<=8?` That has been done without a gap since ${day(d[i])}.`:d.length?` The last check was on ${day(d[0])}.`:'');
}
async function pageMacro(my){
  const lead='What the fund believes about interest rates, currencies and commodities, and which shares that speaks for or against.';
  lsStyles();lsPut(my,frame('macro','Macro view',lead,wait('Loading the macro memo…')));
  const ix=await start(my);if(!ix)return;const m=asRecord(ix.macro);
  if(!m.regime&&!records(m.tilts).length){lsPut(my,frame('macro','Macro view',lead,wait('No macro memo is on file. It is written on weekends and appears here.')));return;}
  const d=await loadDoc(m.doc||'research_doc_macro_regime');await crewNames();if(!live(my))return;
  const [a,b]=macroCrew(),tone={FAVOR:0,AVOID:1,NEUTRAL:2},tilts=records(m.tilts).slice().sort((x,y)=>(tone[x.stance]??3)-(tone[y.stance]??3)),marks=records(d&&d.markers),secs=records(d&&d.sections);
  const log=lsLog((secs.find(s=>/^changelog/i.test(s.heading))||{}).markdown),memos=secs.filter(s=>!/^(changelog|overview)/i.test(s.heading)).map((s,i)=>({i,title:lsMacroTitle(s.heading),who:lsWho(s.heading),at:(/20\d\d-\d\d-\d\d/.exec(s.heading)||[''])[0],parts:lsParts(s.markdown)}));
  const wrote=memos.map(x=>x.at).filter(Boolean).sort().pop(),say=s=>{const t=lsMac(s).replace(/\*\*/g,'').replace(/\s+/g,' ').trim();return esc(Cap(t)+(/[.!?]$/.test(t)?'':'.'));},last=log[0]||null;
  // a reading with a number gets a small scale: the two ends where the view is reviewed, the level when written, the level at the last check
  const band=x=>{const at=/^\s*\d+(?:\.\d+)?\s*$/.test(String(x.reference))?Number(x.reference):null,e=/below\s*~?\s*([\d.]+)[\s\S]*?above\s*~?\s*([\d.]+)/i.exec(String(x.trip||''));if(at==null||!e)return'';
    const lo=Number(e[1].replace(/\.$/,'')),hi=Number(e[2].replace(/\.$/,'')),n=last?new RegExp(`\\b${String(x.metric).replace(/[^\w]/g,'')}\\b`+'`?\\s+(\\d+(?:\\.\\d+)?)(?:\\s*\\([^)]*?(?:20\\d\\d-)?(0[1-9]|1[0-2])-([0-2]\\d|3[01])\\b)?').exec(last.text):null,now=n?Number(n[1]):null,on=n&&n[2]?` on ${lsMonth(n[2],n[3])}`:' at the check',w=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)).toFixed(1);if(!(hi>lo))return'';
    return `<span class="rs-l-band" role="img" aria-label="${esc(`Reviewed below ${fmt(lo,1)} or above ${fmt(hi,1)}. ${fmt(at,1)} when written${now!=null?`, ${fmt(now,1)}${on}`:''}.`)}"><i style="left:${w(at)}%"></i>${now!=null?`<b style="left:${w(now)}%"></b>`:''}</span><span class="rs-l-ends"><span>${fmt(lo,1)}</span>${now!=null?`<span class="now" style="left:${Math.max(24,Math.min(76,Number(w(now)))).toFixed(1)}%">${fmt(now,1)}${esc(on)}</span>`:''}<span>${fmt(hi,1)}</span></span>`;};
  lsPut(my,frame('macro','Macro view',lead,`
    <section class="rs-l-call"><span class="f">${face(a,64)}${face(b,64)}</span><div><p class="q">${esc(macroCall(m)||'No call is on file.')}</p>${REGIME[m.regime]?`<p class="w">${esc(REGIME[m.regime])}</p>`:''}</div>
      <dl><div><dt>The world economy</dt><dd>${esc(a)}</dd></div><div><dt>Currencies</dt><dd>${esc(b)}</dd></div><div><dt>${wrote?'Written':'Last checked'}</dt><dd>${esc(day(wrote||m.asof))}${wrote&&wrote!==String(m.asof).slice(0,10)?`, checked ${esc(dayShort(m.asof))}`:''}</dd></div>${m.next_full_rebuild?`<div><dt>${daysSince(m.next_full_rebuild)>0?'Was due':'Next written'}</dt><dd>${esc(day(m.next_full_rebuild))}</dd></div>`:''}</dl></section>
    ${tilts.length?`<section class="section"><div class="shead"><h2>What it speaks for and against</h2><p>An idea that goes against the macro view has to say why it would work all the same.</p></div><div class="panel"><table class="rs-l-lean rs-l-t rs-l-stack"><thead><tr><th>Area</th><th>Lean</th><th>Why, in the desk’s words</th></tr></thead><tbody>${tilts.map(t=>`<tr><td><b>${esc(areaWords(t.scope))}</b></td><td><span class="st s-${esc(String(t.stance||'').toLowerCase())}">${esc(LEAN[t.stance]||words(t.stance))}</span></td><td class="q voice">${say(t.why)}</td></tr>`).join('')}</tbody></table></div></section>`:''}
    ${marks.length?`<section class="section"><div class="shead"><h2>What would change this view</h2><p>${esc(`${marks.length===1?'One reading decides':`${Cap(['zero','one','two','three','four','five','six','seven','eight','nine'][marks.length]||fmt0(marks.length))} readings decide`} whether the memo is written anew before its date.`)}</p></div><div class="panel"><table class="rs-l-lean rs-l-t rs-l-stack rs-l-trip"><thead><tr><th>Reading</th><th>When the memo was written</th><th>The view is reviewed on</th></tr></thead><tbody>${marks.map(x=>{const k=band(x);return `<tr><td><b>${esc(MARKER[x.metric]||words(x.metric))}</b></td><td${k?' class="num2"':' class="q voice"'} data-l="When written">${k?esc(fmt(x.reference,1)):say(x.reference)}</td><td class="q voice" data-l="Reviewed on">${k||''}${say(x.trip)}</td></tr>`;}).join('')}</tbody></table>${marks.some(x=>band(x))?`<p class="pnote">On a scale the two ends are the levels at which the view is reviewed. The short mark is the level when the memo was written${last?`, the dot the last reading, used at the check on ${esc(day(last.at))}`:''}.</p>`:''}</div></section>`:''}
    ${memos.length?`<section class="section"><div class="shead"><h2>The memo</h2></div><div class="rs-l-memo"><ul class="rs-l-toc" aria-label="Contents of the memo">${memos.map(x=>`<li class="g"><button type="button" data-to="${x.i}">${esc(x.title)}</button></li>${x.parts.map((p,j)=>p.h?`<li><button type="button" data-to="${x.i}-${j}">${esc(p.h)}</button></li>`:'').join('')}`).join('')}</ul>
      <div class="rs-l-text">${memos.map(x=>`<section><h3 data-at="${x.i}">${esc(x.title)}</h3>${x.who||x.at?`<div class="rs-by">${x.who?face(x.who,28):''}<span>${esc([x.who,x.at?day(x.at):''].filter(Boolean).join(', '))}</span></div>`:''}${x.parts.map((p,j)=>`${p.h?`<h4 data-at="${x.i}-${j}">${esc(p.h)}</h4>`:''}<div class="rs-say rbody">${mdx(lsMac(p.body))}</div>`).join('')}</section>`).join('')}</div>
      ${log.length?`<aside class="rs-l-log"><h3 class="rs-h">Every review since ${esc(day(log[log.length-1].at))}</h3><p class="rs-dim small" style="margin:4px 0 10px">${esc(lsWeekly(log))}</p>${log.slice(0,8).map(l=>`<details><summary><b>${esc(day(l.at))}</b><span>${esc(l.kind)}${l.who?`, ${esc(l.who)}`:''}.</span> <u>Read the note</u></summary><div class="rs-say">${mdx(lsMac(l.text))}</div></details>`).join('')}${log.length>8?`<details><summary><b>Older reviews</b><span>${esc(plural(log.length-8,'more note'))}.</span> <u>Show them</u></summary>${log.slice(8).map(l=>`<div class="rs-say"><b>${esc(day(l.at))}</b> ${mdx(lsMac(l.text))}</div>`).join('')}</details>`:''}</aside>`:''}</div></section>`:`<p class="empty">${d?'':'The text of the memo cannot be read right now.'}</p>`}`));
  const host=inside('#rsBody');if(host)lsJump(host);
}

/* ------------------------------------------------------------------ reports and memos */
const LSREP={ic:['Monthly reviews','A monthly review is written in the first week of each month.'],lessons:['Lessons','No lesson has been written yet.'],daily:['Daily notes','No daily note is on file.'],digests:['US close notes','No note is on file.'],postmortems:['Looking back','A look back is written after a position has been sold. The fund has not written one yet.']};
const lsDigestDay=x=>(/20\d\d-\d\d-\d\d/.exec(String(x.id||x.title||''))||[''])[0];
const lsDocs={ic:x=>({key:String(x.month||''),doc:x.doc,title:monthName(x.month),sub:'',by:theJudge(),head:`Monthly review, ${monthName(x.month)}`}),
  lessons:x=>{const n=Number((/(\d+)\s*$/.exec(String(x.id||''))||[])[1]);return{key:String(x.id||'').toLowerCase(),doc:x.doc,title:n?`Lesson ${n}`:words(x.title),sub:'',by:personaOf('POSTMORTEM')||'Pecora',head:n?`Lesson ${n}`:words(x.title)};},
  digests:x=>{const at=lsDigestDay(x);return{key:at||String(x.id||''),doc:x.doc,title:at?day(at):words(x.id),sub:'',by:personaOf('OPS')||'Ledger',head:`Notes at the US close, ${at?day(at):''}`.replace(/,\s*$/,'')};},
  postmortems:x=>({key:String(x.id||'').toLowerCase(),doc:x.doc,title:words(x.title||x.id),sub:'',by:personaOf('POSTMORTEM')||'Pecora',head:words(x.title||x.id)})};
const LSSEC={posture:'Where the books stand','returns vs benchmark':'Return against the benchmark','calibration & kill ledger':'How the rulings have worked out','sizing-deviation review':'Where the size was changed','governor episodes':'Loss limits','next-month posture':'Next month',coverage:'South Research',overview:'About this review',
  context:'What prompted it',belief:'What the fund believed',outcome:'What happened',cause:'Why it happened',rule:'The rule','affected agent':'Who it changes',evidence:'The evidence'};
const lsSecTitle=h=>{const k=String(h||'').replace(/_/g,' ').trim().toLowerCase();return LSSEC[k]||(/^attribution/.test(k)?'What worked and what did not':Cap(memo(k)));};
const lsBig=s=>s.replace(/\b(Rp|\$)(\d{1,3}(?:,\d{3}){2,})(\.\d+)?/g,(x,c,n)=>{const v=Number(n.replace(/,/g,''));return moneyC(v,c==='Rp'?'IDR':'USD');});
const lsFirst=t=>t.replace(/(^|\n)(\s*(?:[-*•]|\d+[.)])\s+|#{1,6}\s+)?(\*\*)?([a-z])(?=[a-z’]*[\s,:.])/g,(x,a,b,c,d)=>a+(b||'')+(c||'')+d.toUpperCase());
function lsCaseNos(t){                   // "BBRI-001" is the only case on BBRI: the number is said only where it tells two cases apart
  const re=/(^|[^A-Za-z0-9-])([A-Z][A-Z0-9]{1,5})-0*(\d{1,2})\b(?![-\d])/g,seen={};
  for(const m of t.matchAll(re))if(/-0\d\d\b/.test(m[0]))(seen[m[2]]=seen[m[2]]||new Set()).add(m[3]);
  return t.replace(re,(x,a,k,n)=>!/-0\d\d\b/.test(x)?x:a+k+(n==='1'&&seen[k].size<2?'':` (case ${n})`));
}
function lsMemoText(s,stops){            // the fund's own shorthand in words, for memos, lessons and the notes at the close
  let t=String(s||'').replace(/^#\s.*$/gm,'').replace(/^(?:stamp|source_lessons):.*$/gm,'').replace(/^Session .*?\n/m,'').replace(/\n-{3,}\s*\n\*Figures traceable[\s\S]*$/,'').replace(/`/g,'')
    .replace(/\bremains?\s*\{\s*"n"\s*:\s*0\s*\}/g,'is still empty').replace(/\bREVISE then KILL\b/g,'a return to the analyst and then a rejection').replace(/\bpriced PASS_REDUCED 0?\.(25|50?|75)\b/g,(x,a)=>`gave a ${a==='25'?'quarter':a==='75'?'three-quarter':'half'}-size approval`).replace(/\bPASS_REDUCED hurdles\b/g,'the hurdles for approvals at reduced size').replace(/\bPASS_REDUCED sized\b/g,'approved but sized').replace(/\s*\(lines? \d[\d\s,–-]*\)/g,'').replace(/\s*\(reverify_due:?\s*(?:true|false)\)/g,'').replace(/\bcarry-in-kill-state EV\b/g,'EV with dividends counted at the stop too').replace(/\bafter (0[1-9]|1[0-2])-([0-2]\d|3[01]) REVISE\b/g,(x,m,d)=>`after it was sent back on ${lsMonth(m,d)}`)
    .replace(/\{\s*"n"\s*:\s*0\s*\}\s*/g,'').replace(/\b(Ratify |the )?PROPOSAL-(?=20\d\d-\d\d-\d\d)/g,(x,a)=>(a==='Ratify '?a:'')+'the proposal of ').replace(/(?:the )?\bADVANCE\/WATCH queue\b/g,'the ideas next in line or on watch').replace(/\bCONSOLIDATION-\w+-(20\d\d-\d\d)\b/g,'the clean-up of $1').replace(/\bpost-(0[1-9]|1[0-2])-(\d\d)\/(\d\d) hike\b/g,(x,m,a,b)=>`after the rate rise of ${+a} to ${lsMonth(m,b)}`).replace(/(\d) qc\b/g,'$1 in the quality check').replace(/\bKills (?=avoided|left)/g,'Rejections ').replace(/\bRe-killing\b/g,'Rejecting').replace(/\bre-killing\b/g,'rejecting again').replace(/\((?:SIZING(?:_EV_BASE_RATES)?|BOND_FR_MATH)\s*§\s*\d+(?:\([a-z]\))?(?:,\s*)?([^)]*)\)/g,(x,a)=>a?`(${a})`:'').replace(/\b(?:SIZING(?:_EV_BASE_RATES)?|BOND_FR_MATH)\s*§\s*\d+(?:\([a-z]\))?/g,'the method’s')
    .replace(/\[?\bLESSON-0*(\d+)\b\]?/g,'lesson $1').replace(/\bJUDGE\b/g,'the Judge').replace(/\bBEAR\b/g,'the Bear').replace(/(20\d\d-\d\d-\d\d)\s*(?:\.\.|→|->)\s*(20\d\d-\d\d-\d\d)/g,'$1 to $2').replace(/\bREVISE re-ruling/g,'re-ruling')
    .replace(/(?:,?\s*and\s+)?\bgovernor\s+(?:remained\s+)?(\*\*)?NONE(?:\*\*)?/gi,m=>/^,?\s*and/i.test(m)?' and no loss limit reached':'no loss limit reached').replace(/, PASS\)/g,', cleared)').replace(/\(all risk PASS\)/g,'(all cleared by the risk check)').replace(/\brisk PASS\b/g,'cleared by the risk check').replace(/\bPASS(?=\s+at a price\b)/g,'Approval').replace(/(\b0|\b[2-9]|\d\d) PASS\b(?!_)/g,'$1 approvals').replace(/\bPASS lane\b/g,'approval lane')
    .replace(/\|\s*(?:0[1-9]|1[0-2])-(?:[0-2]\d|3[01])(?:\s*\/\s*(?:0[1-9]|1[0-2])-(?:[0-2]\d|3[01]))*\s*(?=\|)/g,x=>x.replace(/(\d\d)-(\d\d)/g,(y,m,d)=>lsMonth(m,d)))
    .replace(/(\b(?:on|after|from|since|of|the|The|by|first|again|(?:re-)?killed|rejected|[A-Z]{2,5})\s|\()(0[1-9]|1[0-2])-([0-2]\d|3[01])\b(?!\s*(?:%|bp|pp|x\b|-|\.\d|(?:trading )?(?:day|week|month|year|session)))/g,(x,a,m,d)=>a+lsMonth(m,d)).replace(/([,;]\s)(0[1-9]|1[0-2])-([0-2]\d|3[01])(?=\s[−+-]\d)/g,(x,a,m,d)=>a+lsMonth(m,d)).replace(/\bSTALE\b/g,'out of date').replace(/\*\*QC:\*\*\s*WARN\b/g,'**Data checks:** warnings');
  if(stops)t=t.replace(/\bkill_(?=[a-z])/g,'stop_').replace(/\bkill(?=\s+(?:or|actions?|monitoring|triggers?|\d))/gi,'stop').replace(/\bdist_to_(?:target|kill)\s+([\d.]+%)/g,'$1 away').replace(/(\d)\.0(?=[\s;,)@])/g,'$1').replace(/\(IDR\): NAV ([\d,.]+\d)/g,(x,n)=>`: value ${moneyC(Number(n.replace(/,/g,'')),'IDR')}`).replace(/\(USD\): NAV ([\d,.]+\d)/g,(x,n)=>`: value ${money(Number(n.replace(/,/g,'')),'USD',0)}`).replace(/\s+: value/g,': value')
    .replace(/the market-parameter file\s+cash_yield_proxy_annual_pct\.(INDO|GLOBAL)/g,(x,k)=>`the cash rate used for the ${BOOK[k]}`).replace(/\basof\b/g,'as of').replace(/>\s?60d\b/g,'more than 60 days old').replace(/\bweek_trades (\d+)\/(\d+)/g,'$1 of $2 trades used this week').replace(/;\s*mark official, not stale/g,'');
  t=lsBig(lsTidy(memo(t,true))).replace(/\b(Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|two|three|four|five|six|seven|eight|nine|ten|\d+|Pending|Waiting|Live|pending|waiting|live) the (South|North) Book\b/g,'$1 $2 Book')
    .replace(/\b(Two|two|three|four|No|no|the|The|a|any|each|this|these|legitimate|valid) (?:the )(desk playbook|South Book|North Book)\b/g,'$1 $2').replace(/\b(legitimate|valid) the method’s /g,'$1 ').replace(/\bjudged-unticketed\b/g,'approved but not yet ordered').replace(/\btheses\b/g,'cases').replace(/\bthesis\b/g,'case').replace(/\bITD reason mix\b/g,'Reasons since the start').replace(/\b(Worst|Best) ITD (misses|avoids)\b/g,'$1 $2 since the start').replace(/(^|[.!?]\s+)ITD\b/g,'$1Since the start').replace(/\bITD\b/g,'since the start').replace(/(^|[^\d.,])[+−-](0(?:\.0+)?%)/g,'$1$2').replace(/\bvs\.? /g,'against ').replace(/\bRejection ledger\b/g,'Record of rejections').replace(/\brejection ledger\b/g,'record of rejections').replace(/(^|[.!?]\s+)the (?=\w)/g,'$1The ');
  t=t.replace(/\*\*Governor episodes:\*\*\s*none\.\s*no loss limit reached/gi,'**Loss limits:** none reached').replace(/(^|[.!?]\s+)no loss limit reached/g,'$1No loss limit reached').replace(/((?:none|loss limit) reached)(?: in)? both(?: books)?\b/gi,'$1 in either book').replace(/\bgovernor machinery has\b/g,'machinery behind the loss limits has').replace(/\blint arithmetic\b/g,'the arithmetic check').replace(/\bdied in lint\b/g,'failed the rule check').replace(/\b([Nn]o) REVIEW\b/g,'$1 review').replace(/\bREVIEW threshold\b/g,'review threshold').replace(/\bDEGROSS\b/g,'forced reduction').replace(/\bthe method’s(?: and the method’s)+/g,'the method').replace(/\bthe method’s(?= (?:carried|directly))/g,'the method');
  return lsFirst(lsCaseNos(t)).trim();
}
function lsPaper(d,x,kind){
  if(!d)return`<div class="panel"><div class="empty">This document cannot be read right now. Please try later.</div></div>`;
  const secs=records(d.sections).map((s,i)=>({i,h:lsSecTitle(s.heading),md:lsMemoText(s.markdown,kind==='digests')})).filter(s=>s.md.replace(/[#*\s-]/g,'').length>2&&!(kind==='lessons'&&s.i===0));
  const lead=kind==='lessons'?secs.find(s=>s.h===LSSEC.rule):null,rest=lead?[lead,...secs.filter(s=>s!==lead)]:secs,toc=rest.length>3;
  return `<article class="panel rs-l-paper"><h2>${esc(x.head)}</h2><div class="by">${face(x.by,30)}<span>${esc(kind==='ic'?`Signed by ${x.by} for the investment committee${written(d)?` on ${day(written(d))}. The returns run from the start of both books to that day.`:''}${startNote(d)}`:`Written by ${x.by}`)}</span></div><div class="${toc?'in':''}"><div>${rest.map(s=>`<section>${rest.length>1?`<h3 data-at="${s.i}">${esc(s.h)}</h3>`:''}<div class="rs-say rbody">${mdx(s.md)}</div></section>`).join('')}${lsRoles(rest.map(s=>s.md).join('\n'))}</div>${toc?`<ul class="rs-l-toc" aria-label="Contents">${rest.map(s=>`<li><button type="button" data-to="${s.i}">${esc(s.h)}</button></li>`).join('')}</ul>`:''}</div></article>`;
}
function lsRoles(t){                     // the documents call people by their role: one line under the text gives the names
  const w=[[/\bJudge\b/,'JUDGE',n=>`the Judge is ${n}, who rules on each case`],[/\bBear\b/,'BEAR',n=>`the Bear is ${n}, who attacks each case`],[/\bRisk Officer\b/,'RISK_OFFICER',n=>`the Risk Officer is ${n}`]].filter(([re,k])=>re.test(t)&&personaOf(k)).map(([,k,f])=>f(personaOf(k)));
  const s=personaOf('PM_INDO'),n=personaOf('PM_GLOBAL');if(/\bPMs?\b/.test(t)&&s&&n)w.push(`the PM is the portfolio manager, ${s} for the South Book and ${n} for the North Book`);
  return w.length?`<p class="rs-dim small" style="margin-top:22px;max-width:78ch">${esc(`Who is who: ${w.join('; ')}.`)}</p>`:'';
}
const lsLabels=host=>host.querySelectorAll('.rs-l-paper table.mdt').forEach(t=>{      // on a phone a wide table in a document becomes one block a row
  const h=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());if(h.length<4)return;t.classList.add('rs-l-stack');t.querySelectorAll('tbody tr').forEach(r=>[...r.children].forEach((c,i)=>{if(i&&h[i])c.dataset.l=h[i];}));});
const lsPlainDay=s=>s.replace(/\^?\bJKSE\b/g,'Jakarta index').replace(/,?\s*\bno stubs created\b/g,'').replace(/\s*\(\s*\)/g,'').replace(/\bQuiet session\s*[—–-]+\s*deterministic report;\s*both\b/gi,'A quiet day. Both').replace(/\bflagged by (?:the )?scripts\b/g,'flagged by the automatic checks').replace(/\bjudged-PASS\b/g,'approved')
  .replace(/\bto unticketed\b/g,'to the list without an order').replace(/\bstay unticketed\b/g,'still have no order').replace(/\bremains unticketed\b/g,'still has no order').replace(/\bstay(s|ed) blocked behind an? (?:uncured|pending) research-dossier gate\b/g,'stay$1 blocked until its research file is complete').replace(/\bADVANCE cards\b/g,'cards to take further').replace(/\bfor Weekly deep research triage\b/gi,'for the weekly deep research').replace(/\bthe club\b/g,'the fund').replace(/\bQC flag\b/g,'data flag').replace(/\bawaits OPS resolution\b/g,'awaits a fix by operations').replace(/\bIHSG\b/g,'the Jakarta index');
function lsNote(x){                      // one line of the daily log: both books, both benchmarks, what happened
  const raw=String(x.text||'').replace(/^#.*$/gm,' ').replace(/\*\*/g,'').replace(/\s+/g,' ').trim(),n=s=>s==null?null:Number(String(s).replace(/[−–]/,'-'));
  const get=re=>{const m=re.exec(raw);return m?{v:n(m[1]),b:n(m[2])}:{v:null,b:null};},num='([+\\-−]?\\d+(?:\\.\\d+)?)%\\s*(?:\\(\\s*(?:bmk|benchmark)?\\s*([+\\-−]?\\d+(?:\\.\\d+)?)%)?';
  const north=get(new RegExp(`\\b(?:North(?:\\s*\\(?GLOBAL\\)?)?|GLOBAL(?:\\s*\\(North\\))?)\\s*:?\\s*${num}`)),south=get(new RegExp(`\\b(?:South(?:\\s*\\(?INDO\\)?)?|INDO(?:\\s*\\(South\\))?)\\s*:?\\s*${num}`));
  const cutAt=raw.lastIndexOf('|'),text=lsMemoText(lsPlainDay((cutAt>0?raw.slice(cutAt+1):raw).replace(/\s*—\s*Ledger[\s\S]*$/,'')).trim(),true).replace(/\((?:indicative|unofficial)\)\s*/gi,'').replace(/\bBUY ([A-Z0-9]{2,6}) ([\d,]+) @ IDR ([\d,]+)/g,'Bought $2 shares of $1 at Rp$3').replace(/\s+/g,' ').replace(/([.!?] )([a-z])/g,(x,a,b)=>a+b.toUpperCase());
  const say=lsSplit(text),scan=say.findIndex(t=>/^(?:Disclosures?\b|The disclosures?\b|IDX (?:feed|disclosures)|SEC\b)/i.test(t)),main=scan>0?say.slice(0,scan):say;
  return{at:String(x.date||''),north,south,text,first:main[0]||'',rest:main.slice(1).join(' '),scan:scan>0?say.slice(scan).join(' '):''};
}
async function pageReports(my,q){
  const lead='What the fund writes down as it goes: a review each month, a note each day, and the lessons it draws from its own mistakes.';
  lsStyles();lsPut(my,frame('reports','Reports and memos',lead,wait('Loading the reports…')));
  const ix=await start(my);if(!ix)return;
  const kind=lsPick(q.kind,LSREP)||(records(ix.ic).length?'ic':Object.keys(LSREP).find(k=>records(ix[k]).length)||'ic'),n=k=>records(ix[k]).length;
  const nav2=`<nav class="rs-l-tabs" aria-label="Kinds of document">${Object.keys(LSREP).filter(k=>n(k)||k===kind).map(k=>`<a class="rbtn${k===kind?' on':''}" href="#research/reports?kind=${k}"${k===kind?' aria-current="true"':''}>${esc(LSREP[k][0])} (${fmt0(n(k))})</a>`).join('')}</nav>`;
  const items=records(ix[kind]);
  if(!items.length){lsPut(my,frame('reports','Reports and memos',lead,nav2+`<div class="panel"><div class="empty">${esc(LSREP[kind][1])}</div></div>`));return;}
  if(kind==='daily'){
    const rows=items.map(lsNote).sort((a,b)=>a.at<b.at?1:-1),val=x=>validNumber(x)?esc(pct(x)):'—',st={kind:'daily',q:q.q||''};
    const cols=[{k:'date',l:'Date',c:r=>`<b class="rs-l-day">${esc(day(r.at))}</b>`},{k:'s',l:'South Book',num:1,d:'South Book',c:r=>`<span class="${cls(r.south.v)}">${val(r.south.v)}</span>`},{k:'sb',l:'Its benchmark',num:1,h:'rs-l2 hide-s',c:r=>val(r.south.b)},{k:'n',l:'North Book',num:1,d:'North Book',c:r=>`<span class="${cls(r.north.v)}">${val(r.north.v)}</span>`},{k:'nb',l:'Its benchmark',num:1,h:'rs-l2 hide-s',c:r=>val(r.north.b)},{k:'t',l:'What happened, in the words of the day',c:r=>`<b>${esc(r.first)}</b> <span class="q voice">${esc(r.rest)}</span>${r.scan?`<span class="sub1">${esc(r.scan)}</span>`:''}`}];
    lsPut(my,frame('reports','Reports and memos',lead,`${nav2}<div class="rfilters">${lsSearch('Search the notes',st.q,'A company, a date, a word')}</div><section class="panel"><h2 class="sr-only">Daily notes</h2><div class="rs-count"><span class="rs-l-n" role="status"></span></div><div class="rs-l-b"></div><p class="pnote">Written by ${esc(personaOf('OPS')||'Ledger')} at 16:00, when Jakarta closes. The figures are first readings. The official values follow the next morning and are on the pages of the <a href="#south">South Book</a> and the <a href="#north">North Book</a>.</p></section>`));
    const host=inside('#rsBody');if(host)lsRun(host,{path:'reports',fixed:['kind'],state:st,rows,cols,limit:20,empty:'No note matches this search.',keep:(r,s)=>lsHas(`${r.text} ${day(r.at)} ${r.at}`,s.q),count:a=>esc(a.length===rows.length?`${plural(a.length,'note')}, the first from ${day(rows[rows.length-1].at)}.`:`${plural(a.length,'note')} of ${fmt0(rows.length)}.`),body:a=>lsTable(a,cols,'',null,'rs-l-stack')});
    return;
  }
  const docs=items.map(lsDocs[kind]),at=docs.find(x=>x.key===String(q.doc||'').toLowerCase())||docs[0],one=!!q.doc,href=x=>`#research/reports?kind=${kind}&doc=${encodeURIComponent(x.key)}`;
  const page=body=>frame('reports','Reports and memos',lead,`${nav2}<div class="rs-l-rep ${one?'one':'all'}"><nav class="panel lst" aria-label="${esc(LSREP[kind][0])}"><div class="ptitle"><h2 class="rs-h">${esc(LSREP[kind][0])}</h2></div>${docs.map(x=>`<a href="${href(x)}"${x===at?' class="on" aria-current="true"':''}><b>${esc(x.title)}</b>${kind==='lessons'?`<span data-line="${esc(docName(x.doc))}"></span>`:''}</a>`).join('')}</nav><div class="doc"><p class="rs-l-back"><a href="#research/reports?kind=${kind}">All ${esc(LSREP[kind][0].toLowerCase())}</a></p>${body}</div></div>`);
  lsPut(my,page(wait('Loading the document…')));
  const [d]=await Promise.all([loadDoc(at.doc),kind==='ic'?rdBooks():null]);if(!live(my))return;
  lsPut(my,page(lsPaper(d,at,kind)));const host=inside('#rsBody');if(!host)return;lsJump(host);lsLabels(host);if(typeof rdAlign==='function')rdAlign(host);
  if(kind==='lessons')for(const el of [...host.querySelectorAll('[data-line]')]){const x=await loadDoc(el.dataset.line);if(!live(my))return;const s=records(x&&x.sections).find(y=>/^rule$/i.test(y.heading));if(s)el.textContent=cut(lsMemoText(s.markdown),120);}
}

/* ------------------------------------------------------------------ names studied */
async function pageNames(my,q){
  const lead0='Every share the fund has looked at, and what it decided.';
  lsStyles();lsPut(my,frame('coverage','Names studied',lead0,wait('Loading the names…')));
  const ix=await start(my);if(!ix)return;
  const th=new Map(records(ix.theses).map(t=>[t.id,t]));
  const desks=new Map(records(asRecord(coverage()).desks).map(d=>[d.desk,d.name])),areaOf=s=>{const c=covOf(s.ticker);return sectorOf(s.sector)||(c&&(desks.get(c.desk)||words(c.desk)))||'';};
  const rows=records(ix.stocks).map(s=>{const cs=newestFirst(records(s.theses).map(x=>th.get(x.id)||{...x,ticker:s.ticker,book:s.book})),i=records(s.ideas).slice().sort((a,b)=>String(a.asof)<String(b.asof)?1:-1)[0]||null,t=cs[0]||null;
    const own=cs.find(held)||null,cov=covOf(s.ticker),price=validNumber(s.price)?s.price:cov&&validNumber(cov.price)?cov.price:null,on=String((validNumber(s.price)?s.price_asof:cov&&cov.price_date)||'').slice(0,10);
    const at=[t?ruledAt(t).slice(0,10):'',i?String(i.asof||'').slice(0,10):'',cs.length||i?'':String(asRecord(s.dossier).asof||'').slice(0,10)].sort().pop()||'';
    return{s,name:nm(s),cs,t,i,at,own,price,on,r:hasReport(s.ticker),sus:cov&&cov.published&&cov.suspended?cov:null,state:t?(own?'HELD':yes(t)?'PASS':t.verdict==='KILL'?'KILL':'OPEN'):i?'IDEA':'FILE'};}).sort((a,b)=>a.at<b.at?1:a.at>b.at?-1:a.name<b.name?-1:1);
  if(!rows.length){lsPut(my,frame('coverage','Names studied',lead0,wait('No share has been studied yet.')));return;}
  const WORD={HELD:'Held',PASS:'Approved, not held',KILL:'Rejected',OPEN:'Case not settled',IDEA:'An idea, no case',FILE:'Facts collected only'},n=k=>rows.filter(r=>r.state===k).length,rank={HELD:0,PASS:1,OPEN:2,KILL:3,IDEA:4,FILE:5};
  const cols=[{k:'company',l:'Company',h:'c1',up:true,v:r=>r.name.toLowerCase(),c:r=>`<span class="nm">${bookKey(r.s.book)}<a href="${stockHref(r.s.ticker)}">${esc(r.name)}</a></span><span class="sub1">${esc([code(r.s.ticker),areaOf(r.s).toLowerCase()].filter(Boolean).join(', '))}</span><span class="sub1 show-s">${esc(day(r.at))}</span>`},
    {k:'decision',l:'What the fund decided',s:'Decision',h:'c2',up:true,v:r=>rank[r.state],c:r=>r.t?`<a class="rs-l-v" href="${caseHref(r.t.id)}">${verdictTag(r.t.verdict,r.t.size_multiplier)}</a><span class="sub1 w">${esc(r.own&&r.own!==r.t?'Held on an earlier case':yes(r.t)?stateWord(stateOf(r.t)):r.t.verdict==='KILL'?lsShort(r.t):'')}</span>`:`<span class="rs-l-v">${esc(r.i?IDEA[r.i.verdict]||words(r.i.verdict):WORD.FILE)}</span>`},
    {k:'cases',l:'Cases',h:'hide-s',v:r=>r.cs.length,c:r=>`<span class="rs-l-marks" style="display:flex">${r.cs.slice().reverse().map(t=>lsMark(t,`${r.name}: ${verdictWord(t.verdict,t.size_multiplier).toLowerCase()} ${day(ruledAt(t))}`,true)).join('')||'<span class="muted">None</span>'}</span>`},
    {k:'date',l:'Last looked at',h:'hide-s',v:r=>r.at,c:r=>`<span class="rs-l-day">${esc(day(r.at))}</span>`},
    {k:'price',l:'Price now',num:1,h:'hide-s',c:r=>r.price==null?'<span class="muted">—</span>':esc(px(r.price,r.s))+lsOwnDay(ix,r.s,r.on)},
    {k:'research',l:'South Research',h:'c3',v:r=>r.r&&validNumber(r.r.tr_pct)?Number(r.r.tr_pct):null,c:r=>r.r?`<a href="${reportHref(r.s.ticker)}">${rateTag(r.r.rating)}</a>${validNumber(r.r.tp)?`<span class="sub1">${esc(`Target ${px(r.r.tp,r.s)}`)}</span>`:''}${r.r.band_now&&r.r.band_now!==r.r.rating?`<span class="sub1">now ${esc(String(r.r.band_now)[0]+String(r.r.band_now).slice(1).toLowerCase())}, review due</span>`:''}`:r.sus?`<a href="${reportHref(r.s.ticker)}">${r.sus.rating&&r.sus.rating!=='NOT RATED'?'Read the report':'Not rated'}</a><span class="sub1">Rating withdrawn</span>`:`<span class="muted">${r.s.book==='GLOBAL'?'Not covered':coverage()?'No report yet':'—'}</span>`}];
  const st={book:lsPick(q.book,BOOK),decided:lsPick(q.decided,WORD),q:q.q||'',sort:cols.some(c=>c.v&&c.k===String(q.sort||'').split('-')[0])?q.sort:''},multi=rows.filter(r=>r.cs.length>1).length,withCase=rows.filter(r=>r.cs.length).length,rep=rows.filter(r=>r.r||r.sus).length;
  lsPut(my,frame('coverage','Names studied',`${lead0} ${fmt0(withCase)} of ${plural(rows.length,'share')} got a full case, and ${multi?`${fmt0(multi)} got more than one`:'none got more than one'}.`,`
    <div class="rfilters">${lsSearch('Search',st.q,'Company, code or sector')}${lsSelect('Book','book',lsBooks,st.book)}${lsSelect('Decision','decided',[['','All decisions'],...Object.keys(WORD).filter(n).map(k=>[k,`${WORD[k]} (${fmt0(n(k))})`])],st.decided)}</div>
    <section class="panel"><h2 class="sr-only">The list of shares</h2><div class="rs-count"><span class="rs-l-n" role="status"></span><span class="rs-l-tools"><span class="hide-s">${lsMarkKey(records(ix.theses))}</span>${lsLegend}</span></div><div class="rs-l-b"></div>
      <p class="pnote"><span class="hide-s">Each mark is one case, the oldest first. </span>South Research rates Jakarta shares on its own, without knowing what the fund decided. ${coverage()?`It has a report on ${fmt0(rep)} of these shares.`:'Its ratings cannot be read right now.'} ${rows.some(r=>r.r&&r.r.band_now&&r.r.band_now!==r.r.rating)?'A second rating that starts with “now” means that the price has moved: the printed rating no longer fits and the report is due for a review. ':''}${esc(lsCloses(ix))}</p></section>`));
  const host=inside('#rsBody');if(!host)return;
  lsRun(host,{path:'coverage',state:st,rows,cols,limit:30,empty:'No share matches these filters.',
    keep:(r,s)=>(!s.book||r.s.book===s.book)&&(!s.decided||r.state===s.decided)&&lsHas(`${r.name} ${r.s.ticker} ${areaOf(r.s)}`,s.q),
    count:a=>esc(a.length===rows.length?`${plural(a.length,'share')}: ${list(Object.keys(WORD).filter(n).map(k=>`${fmt0(n(k))} ${{HELD:'held',PASS:'approved but not held',KILL:'rejected',OPEN:'not settled',IDEA:'looked at as an idea only',FILE:'with facts collected only'}[k]}`))}.`:`${plural(a.length,'share')} of ${fmt0(rows.length)}.`),
    body:(a,s)=>lsTable(a,cols,s.sort||'date-down',r=>stockHref(r.s.ticker))});
}

/* ------------------------------------------------------------------ navigation: numbered, so a late answer never overwrites a newer page */
const live=my=>my===RS.nav;
function put(my,html){if(!live(my))return false;const v=view();if(!v)return false;v.innerHTML=html;return true;}
async function start(my){                // the index, then the company names if they come soon
  const names=coverage()?null:getCoverage(),ix=await getIndex();if(!live(my))return null;
  if(!ix){const b=inside('#rsBody');if(b)b.innerHTML=wait(NOFEED);return null;}
  if(!coverage())await Promise.race([names||getCoverage(),sleep(900)]);
  return live(my)?ix:null;
}
const jump=y=>{try{window.scrollTo({top:y,behavior:'instant'});}catch(_e){window.scrollTo(0,y);}};
function titled(t){if(t&&/^#research/.test(location.hash)){PAGE.title=`${t}, Six South Capital`;RS.named=[RS.at,PAGE.title];}}
const query=q=>{const o={};new URLSearchParams(q||'').forEach((v,k)=>{o[k]=v;});return o;};
function address(path,o){                // filters live in the address, so a filtered list can be shared
  const p=new URLSearchParams();Object.keys(o).forEach(k=>{if(o[k])p.set(k,o[k]);});const s=p.toString(),sub=path+(s?'?'+s:'');
  RS.at=sub;try{history.replaceState(history.state,'','#research/'+sub);}catch(_e){}return '#research/'+sub;
}
async function render(sub){
  if(!PAGE||!view())return;styles();sub=String(sub||'');
  const own=shell(()=>RI),fresh=!own||!RS.index||own===RS.index||own.asof===RS.index.asof,busy=view().contains(PAGE.activeElement)&&/^(INPUT|SELECT)$/.test(PAGE.activeElement.tagName);
  if(RS.at===sub&&view().childElementCount&&(fresh||busy)){if(RS.named&&RS.named[0]===sub)PAGE.title=RS.named[1];return;}                  // the five-minute refresh leaves the reader alone
  const my=++RS.nav,st=history.state,known=st&&st.rs;RS.entry=known||`${Date.now()}-${++RS.id}`;RS.at=sub;
  if(!known)try{history.replaceState({...(isRecord(st)?st:{}),rs:RS.entry},'');}catch(_e){}
  const [path,qs]=sub.split('?'),seg=path.split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x);}catch(_e){return x;}}),q=query(qs),top=seg[0]||'overview';
  if(top==='learn'){location.replace('#desk/how');return;}
  const back=known?RS.y.get(RS.entry)||0:0;if(RS.seen)jump(0);RS.seen=true;
  const page={overview:()=>pageOverview(my),theses:()=>pageCases(my,q),cases:()=>pageCases(my,q),ideas:()=>pageIdeas(my,q),macro:()=>pageMacro(my),reports:()=>pageReports(my,q),coverage:()=>pageNames(my,q),
    thesis:()=>pageCase(my,seg[1]||''),case:()=>pageCase(my,seg[1]||''),stock:()=>pageStock(my,seg[1]||''),doc:()=>pageDoc(my,seg.slice(1).join('_'))}[top];
  try{
    if(page)await page();else put(my,frame('','Research','This address does not lead anywhere.',`<div class="empty">Nothing is filed under this address. <a href="#research/theses">All cases</a></div>`));
  }catch(e){if(live(my)&&!view().querySelector('.panel,.rs-hero'))put(my,frame('','Research','','<div class="empty">This page could not be drawn. Reload it to try again.</div>'));if(typeof console!=='undefined')console.warn('research page',e&&e.message);}
  if(live(my)&&back)jump(back);
}

if(PAGE&&typeof PAGE.addEventListener==='function'){
  // a whole table row opens its page; the track record uses this too
  PAGE.addEventListener('click',evt=>{
    const row=evt.target&&evt.target.closest?evt.target.closest('tr.clickable[data-href]'):null;
    if(row&&!evt.target.closest('a,button')&&!String(window.getSelection&&window.getSelection()||''))location.hash=row.dataset.href.slice(1);
  });
  window.addEventListener('scroll',()=>{if(RS.entry&&location.hash.startsWith('#research'))RS.y.set(RS.entry,window.scrollY);},{passive:true});
}
window.SixSouthResearch={render,mdx,thesisCsv,refresh:()=>{RS.index=null;RS.cov=null;RS.covMap=null;RS.prices=null;RS.busy.clear();RS.at=null;}};
})();
