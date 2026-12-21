import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { WORDS } from "./data";

const ALL_WORDS = WORDS.map(w => ({ ...w, episode: w.episodeId, fibAnswer: w.cloze }));

const EPISODES = [...new Set(ALL_WORDS.map(w => w.episode))].sort((a, b) => {
  const p = s => { const [se, ep] = s.replace("S","").replace("E","-").split("-").map(Number); return se*100+ep; };
  return p(a)-p(b);
});

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
}

// SRS algorithm
const SRS_DEFAULT = { status:'new', interval:0, easeFactor:2.5, dueDate:null, reps:0 };

function srsNext(card, rating) {
  let { interval, easeFactor, reps } = { ...SRS_DEFAULT, ...card };
  let status;
  if (rating === 'hard') {
    interval = Math.max(1, Math.floor(interval * 0.5));
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    status = 'learning'; reps = 0;
  } else if (rating === 'medium') {
    if (reps === 0) interval = 3; else if (reps === 1) interval = 7; else interval = Math.round(interval * easeFactor);
    easeFactor = Math.max(1.3, easeFactor + 0.05);
    status = interval >= 21 ? 'mastered' : 'review'; reps++;
  } else { // easy
    interval = 30; status = 'mastered';
    easeFactor = Math.min(3.0, easeFactor + 0.15); reps++;
  }
  const due = new Date(); due.setDate(due.getDate() + interval);
  return { status, interval, easeFactor, dueDate: due.toISOString(), reps };
}

// localStorage
const LS_SRS='fv4_srs', LS_THEME='fv4_theme';
const loadSRS   = () => { try { return JSON.parse(localStorage.getItem(LS_SRS)||'{}'); } catch { return {}; } };
const saveSRS   = d  => { try { localStorage.setItem(LS_SRS, JSON.stringify(d)); } catch {} };
const loadTheme = () => { try { return localStorage.getItem(LS_THEME)||'light'; } catch { return 'light'; } };
const saveTheme = t  => { try { localStorage.setItem(LS_THEME, t); } catch {} };


const wordStatus  = (srs, term, ep) => { const d = srs[`${ep}::${term}`]; return d ? (d.status||'new') : 'new'; };
const statusColor = (s, dark) => ({
  mastered: dark?'#4ade80':'#1a6b3a',
  review:   dark?'#fbbf24':'#b45309',
  learning: dark?'#f87171':'#b91c1c',
  new:      dark?'#64748b':'#78523a',
}[s]||'#78523a');
const statusBg = (s, dark) => ({
  mastered: dark?'rgba(74,222,128,.15)' :'rgba(26,107,58,.12)',
  review:   dark?'rgba(251,191,36,.15)' :'rgba(180,83,9,.13)',
  learning: dark?'rgba(248,113,113,.15)':'rgba(185,28,28,.11)',
  new:      dark?'rgba(100,116,139,.15)':'rgba(120,82,58,.10)',
}[s]||'rgba(120,82,58,.10)');
const statusLabel = s => ({mastered:'Easy',review:'Medium',learning:'Hard',new:'New'}[s]||'New');

// builds the full stylesheet — called once per theme change
function buildCSS(dark) {
  const c = dark ? {
    bg:'#0f172a',bg2:'#1e293b',bg3:'#334155',surface:'#1e293b',
    border:'rgba(255,255,255,.07)',border2:'rgba(255,255,255,.14)',
    text:'#f1f5f9',text2:'#94a3b8',text3:'#475569',
    accent:'#38bdf8',accentD:'#0284c7',accentBg:'rgba(56,189,248,.12)',
    teal:'#2dd4bf',tealBg:'rgba(45,212,191,.10)',
    green:'#4ade80',greenBg:'rgba(74,222,128,.12)',
    amber:'#fbbf24',amberBg:'rgba(251,191,36,.12)',
    red:'#f87171',redBg:'rgba(248,113,113,.12)',
    shadow:'0 2px 12px rgba(0,0,0,.35)',shadowLg:'0 8px 36px rgba(0,0,0,.50)',
    overlay:'rgba(0,0,0,.65)',cardBack:'#162032',
  } : {
    bg:'#fdf0e0',
    bg2:'#f5e0c8',
    bg3:'#dfc5a0',
    surface:'#fff8ef',
    border:'rgba(120,60,20,.13)',
    border2:'rgba(120,60,20,.25)',
    text:'#1e0e05',
    text2:'#5c3010',
    text3:'#9b6540',
    accent:'#c0392b',
    accentD:'#8e1b10',
    accentBg:'rgba(192,57,43,.10)',
    teal:'#1d7a64',
    tealBg:'rgba(29,122,100,.10)',
    green:'#1a6b3a',
    greenBg:'rgba(26,107,58,.10)',
    amber:'#b45309',
    amberBg:'rgba(180,83,9,.11)',
    red:'#b91c1c',
    redBg:'rgba(185,28,28,.10)',
    shadow:'0 2px 14px rgba(100,50,10,.12)',
    shadowLg:'0 8px 32px rgba(100,50,10,.18)',
    overlay:'rgba(30,14,5,.52)',
    cardBack:'#1e0e05',
  };
  return `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,wght@0,700;0,900;1,700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html{font-size:16px;}
body{font-family:'Plus Jakarta Sans',sans-serif;background:${c.bg};color:${c.text};min-height:100vh;transition:background .3s,color .3s;-webkit-font-smoothing:antialiased;}
.app{min-height:100vh;}
.wrap{max-width:860px;margin:0 auto;padding:0 20px 80px;}
.header{padding:24px 20px 0;max-width:860px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;margin-bottom:24px;}
.hbrand{display:flex;align-items:center;gap:11px;}
.hdots{display:flex;gap:5px;}
.hd{width:11px;height:11px;border-radius:50%;}
.hd-r{background:#ef4444;animation:dp 2s infinite;}
.hd-y{background:#f59e0b;animation:dp 2s .2s infinite;}
.hd-g{background:#22c55e;animation:dp 2s .4s infinite;}
@keyframes dp{0%,80%,100%{transform:scale(1);}40%{transform:scale(1.4);}}
.htitle{font-family:'Fraunces',serif;font-size:clamp(1.3rem,3vw,1.75rem);font-weight:900;color:${c.text};letter-spacing:-.02em;line-height:1;}
.htitle span{color:${c.accent};}
.theme-btn{background:${c.surface};border:1.5px solid ${c.border2};border-radius:999px;padding:8px 16px;font-size:.82rem;font-weight:700;color:${c.text2};cursor:pointer;transition:all .18s;display:flex;align-items:center;gap:6px;box-shadow:${c.shadow};}
.theme-btn:hover{border-color:${c.accent};color:${c.accent};}

/* Global summary bar */
.gsummary{background:${c.surface};border:1.5px solid ${c.border};border-radius:14px;padding:11px 18px;margin-bottom:20px;display:flex;align-items:center;gap:13px;flex-wrap:wrap;box-shadow:${c.shadow};}
.gsi{display:flex;align-items:center;gap:6px;}
.gsdot{width:9px;height:9px;border-radius:50%;flex-shrink:0;}
.gsdot-n{background:${c.text3};}
.gsdot-l{background:${c.red};}
.gsdot-r{background:${c.amber};}
.gsdot-m{background:${c.green};}
.gslabel{font-size:.75rem;font-weight:600;color:${c.text2};}
.gsval{font-size:.75rem;font-weight:800;color:${c.text};}
.gssep{width:1px;height:18px;background:${c.border2};flex-shrink:0;}

/* Episode stats bar (shown while studying) */
.epstats{background:${c.surface};border:1.5px solid ${c.border};border-radius:12px;padding:10px 16px;margin-bottom:14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;box-shadow:${c.shadow};}
.epsi{display:flex;align-items:center;gap:5px;}
.epsval{font-size:.78rem;font-weight:800;color:${c.text};}
.epslabel{font-size:.72rem;font-weight:600;color:${c.text3};}

.tabs{display:inline-flex;background:${c.surface};border:1.5px solid ${c.border};border-radius:999px;padding:4px;gap:3px;margin-bottom:20px;box-shadow:${c.shadow};}
.tab{border:none;background:transparent;border-radius:999px;padding:8px 20px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.875rem;font-weight:700;color:${c.text2};cursor:pointer;transition:all .18s;display:flex;align-items:center;gap:6px;}
.tab:hover{color:${c.text};background:${c.bg2};}
.tab.active{background:${c.accent};color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.18);}
.shead{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:12px;gap:10px;flex-wrap:wrap;}
.stitle{font-family:'Fraunces',serif;font-size:1.3rem;font-weight:700;color:${c.text};letter-spacing:-.01em;}
.smeta{font-size:.75rem;font-weight:600;color:${c.text3};}
.epgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;margin-bottom:24px;}
.epc{background:${c.surface};border:1.5px solid ${c.border};border-radius:13px;padding:13px 11px 11px;cursor:pointer;transition:all .2s;position:relative;overflow:hidden;box-shadow:${c.shadow};}
.epc::after{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:${c.accent};transform:scaleX(0);transform-origin:left;transition:transform .22s;}
.epc:hover{border-color:${c.accent};transform:translateY(-2px);box-shadow:${c.shadowLg};}
.epc:hover::after{transform:scaleX(1);}
.epc.act{background:${c.accent};border-color:${c.accentD};transform:translateY(-3px);box-shadow:${c.shadowLg};}
.epc.act::after{transform:scaleX(1);background:rgba(255,255,255,.35);}
.epstar{position:absolute;top:5px;right:7px;font-size:.72rem;}
.epname{font-family:'Fraunces',serif;font-size:1rem;font-weight:700;color:${c.text};display:block;margin-bottom:3px;}
.epc.act .epname{color:#fff;}
.epcount{font-size:.67rem;font-weight:700;color:${c.text3};}
.epc.act .epcount{color:rgba(255,255,255,.65);}
.epbar{height:3px;background:${c.bg3};border-radius:2px;margin-top:8px;overflow:hidden;}
.epbarfill{height:100%;background:${c.green};border-radius:2px;transition:width .4s;}
.epc.act .epbar{background:rgba(255,255,255,.25);}
.epc.act .epbarfill{background:#fff;}

/* Modal */
.moverlay{position:fixed;inset:0;background:${c.overlay};backdrop-filter:blur(6px);z-index:100;display:flex;align-items:center;justify-content:center;padding:16px;animation:moin .18s ease;}
@keyframes moin{from{opacity:0;}to{opacity:1;}}
.modal{background:${c.surface};border:1.5px solid ${c.border2};border-radius:22px;padding:28px 24px 24px;width:100%;max-width:520px;box-shadow:${c.shadowLg};animation:mpop .28s cubic-bezier(.34,1.56,.64,1);}
@keyframes mpop{from{opacity:0;transform:scale(.92) translateY(14px);}to{opacity:1;transform:scale(1) translateY(0);}}
.mep{display:inline-flex;align-items:center;gap:7px;background:${c.accentBg};color:${c.accent};border-radius:999px;padding:5px 14px;font-size:.78rem;font-weight:700;margin-bottom:12px;border:1px solid ${c.accent}44;}
.mtitle{font-family:'Fraunces',serif;font-size:1.5rem;font-weight:700;color:${c.text};margin-bottom:5px;letter-spacing:-.02em;}
.msub{font-size:.82rem;font-weight:500;color:${c.text2};margin-bottom:20px;line-height:1.5;}
.mmodes{display:flex;flex-direction:column;gap:9px;margin-bottom:16px;}
.mmode{display:flex;align-items:center;gap:13px;background:${c.bg2};border:1.5px solid ${c.border};border-radius:13px;padding:14px 16px;cursor:pointer;transition:all .18s;text-align:left;width:100%;}
.mmode:hover{border-color:${c.accent};background:${c.accentBg};transform:translateX(3px);}
.micon{width:42px;height:42px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:1.25rem;flex-shrink:0;}
.mname{font-size:.92rem;font-weight:700;color:${c.text};margin-bottom:2px;}
.mdesc{font-size:.72rem;font-weight:500;color:${c.text2};line-height:1.4;}
.mclose{width:100%;background:transparent;border:1.5px solid ${c.border2};border-radius:999px;padding:10px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.83rem;font-weight:700;color:${c.text2};cursor:pointer;transition:all .18s;}
.mclose:hover{border-color:${c.text3};color:${c.text};}

/* Study nav */
.snav{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;}
.backbtn{display:inline-flex;align-items:center;gap:6px;background:${c.surface};border:1.5px solid ${c.border2};border-radius:999px;padding:8px 17px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.83rem;font-weight:700;color:${c.text2};cursor:pointer;transition:all .18s;box-shadow:${c.shadow};}
.backbtn:hover{border-color:${c.accent};color:${c.accent};}
.sbadge{display:inline-flex;align-items:center;gap:8px;background:${c.accentBg};border:1px solid ${c.accent}44;border-radius:999px;padding:7px 16px;}
.sbep{font-family:'Fraunces',serif;font-size:.92rem;font-weight:700;color:${c.accent};}
.sbsep{width:1px;height:13px;background:${c.border2};}
.sbmode{font-size:.73rem;font-weight:600;color:${c.text2};}

/* Progress bar */
.progrow{display:flex;align-items:center;gap:12px;margin-bottom:16px;}
.progtrack{flex:1;height:7px;background:${c.bg3};border-radius:4px;overflow:hidden;}
.progfill{height:100%;background:linear-gradient(90deg,${c.accent} 0%,${c.teal} 100%);border-radius:4px;transition:width .5s cubic-bezier(.4,0,.2,1);}
.proglabel{font-size:.76rem;font-weight:700;color:${c.text3};white-space:nowrap;}

/* Flashcard */
.fcwrap{margin-bottom:14px;}
.fcscene{perspective:1400px;cursor:pointer;user-select:none;margin-bottom:14px;}
.fc3d{position:relative;width:100%;height:310px;transform-style:preserve-3d;transition:transform .56s cubic-bezier(.4,0,.2,1);}
.fc3d.fl{transform:rotateY(180deg);}
@media(max-width:520px){.fc3d{height:270px;}}
.fcface{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:20px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:32px 28px;}
@media(max-width:480px){.fcface{padding:24px 18px;}}
.fcfront{background:${c.surface};border:1.5px solid ${c.border2};box-shadow:${c.shadowLg};}
.fctag{font-size:.66rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${c.accent};background:${c.accentBg};border:1px solid ${c.accent}44;border-radius:999px;padding:4px 11px;margin-bottom:18px;}
.fcterm{font-family:'Fraunces',serif;font-size:clamp(2rem,5vw,3rem);font-weight:700;color:${c.text};line-height:1.1;letter-spacing:-.02em;margin-bottom:8px;}
.fchint{font-size:.75rem;font-weight:600;color:${c.text3};margin-top:10px;}
.fcback{background:${c.cardBack};transform:rotateY(180deg);border:1.5px solid rgba(255,255,255,.08);box-shadow:${c.shadowLg};}
.fcbtag{font-size:.66rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.35);margin-bottom:14px;}
.fcdef{font-size:clamp(1.05rem,2.6vw,1.22rem);font-weight:600;color:rgba(255,255,255,.93);line-height:1.55;margin-bottom:14px;}
.fcex-btn{background:rgba(255,191,36,.15);border:1px solid rgba(251,191,36,.3);border-radius:999px;padding:6px 16px;font-size:.74rem;font-weight:700;color:#fbbf24;cursor:pointer;transition:all .18s;margin-top:2px;}
.fcex-btn:hover{background:rgba(251,191,36,.25);}
.fcex{font-size:.82rem;font-weight:500;font-style:italic;color:#fbbf24;line-height:1.5;background:rgba(251,191,36,.1);border-radius:9px;border-left:2.5px solid #fbbf24;padding:8px 13px;text-align:left;width:100%;margin-top:8px;animation:fup .2s ease;}

/* SRS buttons — Easy / Medium / Hard in a row, no subtitle */
.srsbtns{display:flex;justify-content:center;gap:10px;flex-wrap:nowrap;}
.srsbtn{display:flex;align-items:center;justify-content:center;border:none;border-radius:13px;padding:13px 0;font-family:'Plus Jakarta Sans',sans-serif;cursor:pointer;transition:all .18s;flex:1;max-width:160px;font-size:.9rem;font-weight:800;}
.srsbtn:hover{transform:translateY(-2px);filter:brightness(1.08);}
.srsbtn-e{background:${c.greenBg};border:2px solid ${c.green}66;color:${c.green};}
.srsbtn-m{background:${c.amberBg};border:2px solid ${c.amber}66;color:${c.amber};}
.srsbtn-h{background:${c.redBg};border:2px solid ${c.red}66;color:${c.red};}

/* Word list panel toggle */
.wltoggle{display:flex;align-items:center;justify-content:center;gap:7px;background:${c.surface};border:1.5px solid ${c.border2};border-radius:999px;padding:8px 18px;font-size:.8rem;font-weight:700;color:${c.text2};cursor:pointer;transition:all .18s;margin:0 auto 14px;box-shadow:${c.shadow};}
.wltoggle:hover{border-color:${c.accent};color:${c.accent};}
.wlpanel{background:${c.surface};border:1.5px solid ${c.border};border-radius:16px;padding:14px;margin-bottom:14px;max-height:260px;overflow-y:auto;box-shadow:${c.shadow};animation:fup .22s ease;}
.wlitem{display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:8px;transition:background .14s;margin-bottom:1px;}
.wlitem:hover{background:${c.bg2};}
.wldot{width:8px;height:8px;border-radius:50%;flex-shrink:0;}
.wlterm{font-size:.83rem;font-weight:700;flex:1;color:${c.text};}
.wlbadge{font-size:.63rem;font-weight:700;padding:2px 8px;border-radius:999px;}

/* Quiz */
.qcard{background:${c.surface};border:1.5px solid ${c.border};border-radius:19px;padding:24px 24px 20px;margin-bottom:13px;box-shadow:${c.shadow};}
.qlabel{font-size:.66rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${c.accent};display:flex;align-items:center;gap:6px;margin-bottom:8px;}
.qq{font-family:'Fraunces',serif;font-size:clamp(1.2rem,3vw,1.6rem);font-weight:700;color:${c.text};line-height:1.25;letter-spacing:-.01em;}
.qctx{display:block;margin-top:10px;font-size:.82rem;font-weight:500;font-style:italic;color:${c.teal};background:${c.tealBg};border-left:2.5px solid ${c.teal};border-radius:0 8px 8px 0;padding:7px 12px;line-height:1.5;}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:13px;}
@media(max-width:460px){.opts{grid-template-columns:1fr;}}
.opt{background:${c.surface};border:2px solid ${c.border2};border-radius:12px;padding:14px 16px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.88rem;font-weight:600;color:${c.text};cursor:pointer;transition:all .18s;text-align:left;line-height:1.4;box-shadow:${c.shadow};}
.opt:hover:not(:disabled){border-color:${c.accent};background:${c.accentBg};transform:translateY(-2px);box-shadow:${c.shadowLg};}
.opt.correct{background:${c.greenBg};border-color:${c.green};color:${c.green};font-weight:700;}
.opt.wrong{background:${c.redBg};border-color:${c.red};color:${c.red};}
.opt:disabled{cursor:default;transform:none;}
.qstreak{display:flex;align-items:center;gap:6px;background:${c.amberBg};border:1.5px solid ${c.amber}55;border-radius:999px;padding:5px 14px;font-size:.78rem;font-weight:800;color:${c.amber};margin-bottom:12px;width:fit-content;}
.qscore{display:flex;align-items:center;gap:6px;background:${c.accentBg};border:1.5px solid ${c.accent}44;border-radius:999px;padding:5px 14px;font-size:.78rem;font-weight:800;color:${c.accent};margin-bottom:12px;width:fit-content;}
.qfeedback{padding:12px 16px;border-radius:12px;font-weight:700;font-size:.88rem;margin-bottom:12px;animation:fup .2s ease;}
.qfeedback.ok{background:${c.greenBg};color:${c.green};border:1.5px solid ${c.green}44;}
.qfeedback.no{background:${c.redBg};color:${c.red};border:1.5px solid ${c.red}44;}

/* Fill in blank */
.fibcard{background:${c.surface};border:1.5px solid ${c.border};border-radius:19px;padding:24px 24px 20px;margin-bottom:13px;box-shadow:${c.shadow};}
.fiblabel{font-size:.66rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${c.teal};margin-bottom:6px;}
.fibdef{font-family:'Fraunces',serif;font-size:clamp(1.08rem,2.5vw,1.38rem);font-weight:700;color:${c.text};line-height:1.35;margin-bottom:18px;}
.fibsent{font-size:.98rem;font-weight:600;color:${c.text2};line-height:2.4;font-style:italic;}
.fibinput{display:inline-block;background:${c.accentBg};border:none;border-bottom:2.5px solid ${c.accent};border-radius:5px 5px 0 0;padding:3px 9px 4px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.95rem;font-weight:700;color:${c.accent};outline:none;width:170px;text-align:center;font-style:normal;transition:all .2s;}
.fibinput:focus{border-bottom-color:${c.text};}
.fibinput.correct{border-bottom-color:${c.green};color:${c.green};background:${c.greenBg};}
.fibinput.wrong{border-bottom-color:${c.red};color:${c.red};background:${c.redBg};}
.fibfeedback{margin-top:11px;font-size:.83rem;font-weight:700;color:${c.red};display:flex;align-items:center;gap:6px;}
.fibfeedback strong{color:${c.text};}

/* Matching */
.matchgrid{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:13px;}
@media(max-width:460px){.matchgrid{grid-template-columns:1fr;}}
.matchcollabel{font-size:.66rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${c.text3};margin-bottom:7px;}
.matchitem{background:${c.surface};border:2px solid ${c.border2};border-radius:10px;padding:11px 13px;font-size:.81rem;font-weight:600;color:${c.text};cursor:pointer;transition:all .18s;line-height:1.4;min-height:48px;display:flex;align-items:center;margin-bottom:6px;box-shadow:${c.shadow};user-select:none;}
.matchitem:hover:not(.matched):not(.shake){border-color:${c.accent};background:${c.accentBg};transform:translateX(2px);}
.matchitem.sel{border-color:${c.accent};background:${c.accent};color:#fff;}
.matchitem.matched{border-color:${c.green};background:${c.greenBg};color:${c.green};cursor:default;font-weight:700;}
.matchitem.shake{border-color:${c.red};background:${c.redBg};animation:shake .38s ease;}
@keyframes shake{0%,100%{transform:translateX(0);}25%{transform:translateX(-7px);}75%{transform:translateX(7px);}}

/* Word list */
.wordlist{display:flex;flex-direction:column;gap:6px;}
.wordrow{background:${c.surface};border:1.5px solid ${c.border};border-radius:11px;padding:12px 16px;display:grid;grid-template-columns:185px 1fr auto;gap:12px;align-items:start;transition:all .18s;box-shadow:${c.shadow};}
@media(max-width:560px){.wordrow{grid-template-columns:1fr auto;}}
.wordrow:hover{border-color:${c.border2};box-shadow:${c.shadowLg};}
.wordterm{font-family:'Fraunces',serif;font-size:.96rem;font-weight:700;color:${c.accent};}
.worddef{font-size:.8rem;font-weight:500;color:${c.text2};line-height:1.5;}
@media(max-width:560px){.worddef{grid-column:1/-1;margin-top:-4px;}}
.wordex{font-size:.71rem;font-style:italic;color:${c.teal};margin-top:3px;}
.wsbadge{font-size:.63rem;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap;margin-top:1px;}
.legend{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;}
.legenditem{display:flex;align-items:center;gap:5px;border-radius:999px;padding:4px 12px;font-size:.73rem;font-weight:700;}

/* Results */
.results{background:${c.surface};border:1.5px solid ${c.border2};border-radius:22px;padding:44px 28px 36px;text-align:center;box-shadow:${c.shadowLg};animation:pop .4s cubic-bezier(.34,1.56,.64,1);}
@keyframes pop{from{opacity:0;transform:scale(.9) translateY(16px);}to{opacity:1;transform:scale(1) translateY(0);}}
.rmedal{font-size:3.6rem;display:block;margin-bottom:14px;line-height:1;}
.rscorebox{display:inline-flex;flex-direction:column;align-items:center;background:${c.cardBack};border-radius:18px;padding:14px 44px;margin-bottom:14px;box-shadow:${c.shadowLg};}
.rpct{font-family:'Fraunces',serif;font-size:3.6rem;font-weight:900;color:#fbbf24;line-height:1;letter-spacing:-.03em;}
.rfrac{font-size:.76rem;font-weight:700;color:rgba(255,255,255,.4);margin-top:3px;}
.rquote{font-family:'Fraunces',serif;font-style:italic;font-size:1.08rem;color:${c.text};margin-bottom:22px;line-height:1.4;}
.rrow{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;}
.btn{display:inline-flex;align-items:center;gap:7px;border:none;border-radius:999px;padding:11px 24px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.875rem;font-weight:700;cursor:pointer;transition:all .18s;white-space:nowrap;}
.btn:hover{transform:translateY(-1px);}
.btn-primary{background:${c.accent};color:#fff;box-shadow:0 3px 12px ${c.accent}44;}
.btn-primary:hover{filter:brightness(1.1);}
.btn-ghost{background:${c.surface};color:${c.text2};border:1.5px solid ${c.border2};box-shadow:${c.shadow};}
.btn-ghost:hover{border-color:${c.accent};color:${c.accent};}

/* Toast */
.toastroot{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:999;pointer-events:none;}
.toast{background:${dark?'#1e293b':'#1e0e05'};color:#f1f5f9;font-size:.83rem;font-weight:700;padding:9px 22px;border-radius:999px;box-shadow:${c.shadowLg};white-space:nowrap;display:flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.12);animation:tup .26s cubic-bezier(.34,1.56,.64,1);}
@keyframes tup{from{opacity:0;transform:translateY(10px) scale(.93);}to{opacity:1;transform:translateY(0) scale(1);}}
.fup{animation:fup .3s ease both;}
@keyframes fup{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);}}
.tc{text-align:center;}
@media(max-width:440px){.epgrid{grid-template-columns:repeat(3,1fr);}}
/* Quiz */
.qcard{background:${c.surface};border:1.5px solid ${c.border};border-radius:19px;padding:24px 24px 20px;margin-bottom:13px;box-shadow:${c.shadow};}
.qlabel{font-size:.66rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${c.accent};display:flex;align-items:center;gap:6px;margin-bottom:8px;}
.qq{font-family:'Fraunces',serif;font-size:clamp(1.2rem,3vw,1.6rem);font-weight:700;color:${c.text};line-height:1.25;letter-spacing:-.01em;}
.qctx{display:block;margin-top:10px;font-size:.82rem;font-weight:500;font-style:italic;color:${c.teal};background:${c.tealBg};border-left:2.5px solid ${c.teal};border-radius:0 8px 8px 0;padding:7px 12px;line-height:1.5;}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:13px;}
@media(max-width:460px){.opts{grid-template-columns:1fr;}}
.opt{background:${c.surface};border:2px solid ${c.border2};border-radius:12px;padding:14px 16px;font-family:'Plus Jakarta Sans',sans-serif;font-size:.88rem;font-weight:600;color:${c.text};cursor:pointer;transition:all .18s;text-align:left;line-height:1.4;box-shadow:${c.shadow};}
.opt:hover:not(:disabled){border-color:${c.accent};background:${c.accentBg};transform:translateY(-2px);box-shadow:${c.shadowLg};}
.opt.correct{background:${c.greenBg};border-color:${c.green};color:${c.green};font-weight:700;}
.opt.wrong{background:${c.redBg};border-color:${c.red};color:${c.red};}
.opt:disabled{cursor:default;transform:none;}
.qstreak{display:flex;align-items:center;gap:6px;background:${c.amberBg};border:1.5px solid ${c.amber}55;border-radius:999px;padding:5px 14px;font-size:.78rem;font-weight:800;color:${c.amber};margin-bottom:12px;width:fit-content;}
.qscore{display:flex;align-items:center;gap:6px;background:${c.accentBg};border:1.5px solid ${c.accent}44;border-radius:999px;padding:5px 14px;font-size:.78rem;font-weight:800;color:${c.accent};margin-bottom:12px;width:fit-content;}
.qfeedback{padding:12px 16px;border-radius:12px;font-weight:700;font-size:.88rem;margin-bottom:12px;animation:fup .2s ease;}
.qfeedback.ok{background:${c.greenBg};color:${c.green};border:1.5px solid ${c.green}44;}
.qfeedback.no{background:${c.redBg};color:${c.red};border:1.5px solid ${c.red}44;}
`;}


export default function App() {
  const [dark, setDark] = useState(() => loadTheme() === 'dark');
  const [srsData, setSrsData] = useState(loadSRS);
  const [screen, setScreen] = useState('home');
  const [activeTab, setActiveTab] = useState('episodes');
  const [modalEp, setModalEp] = useState(null);
  const [selectedEp, setSelectedEp] = useState(null);
  const [studyMode, setStudyMode] = useState(null);
  const [toast, setToast] = useState(null);
  const toastRef = useRef();

  useEffect(() => { saveTheme(dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => { saveSRS(srsData); }, [srsData]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 2000);
  }, []);

  const updateSRS = useCallback((term, episode, rating) => {
    setSrsData(prev => {
      const key = `${episode}::${term}`;
      return { ...prev, [key]: srsNext(prev[key] || SRS_DEFAULT, rating) };
    });
  }, []);

  const epWords = useMemo(() => selectedEp ? ALL_WORDS.filter(w => w.episode === selectedEp) : [], [selectedEp]);

  const globalCounts = useMemo(() => {
    const c = { new:0, learning:0, review:0, mastered:0 };
    ALL_WORDS.forEach(w => { const s = wordStatus(srsData, w.term, w.episode); c[s] = (c[s]||0)+1; });
    return c;
  }, [srsData]);

  const epMastered = useCallback((ep) =>
    ALL_WORDS.filter(w => w.episode === ep && wordStatus(srsData, w.term, ep) === 'mastered').length, [srsData]);

  const epStats = useMemo(() => {
    if (!selectedEp) return null;
    const words = ALL_WORDS.filter(w => w.episode === selectedEp);
    const counts = { new:0, learning:0, review:0, mastered:0 };
    words.forEach(w => { const s = wordStatus(srsData, w.term, selectedEp); counts[s]++; });
    return { ...counts, total: words.length };
  }, [srsData, selectedEp]);

  const launchMode = (mode) => { setStudyMode(mode); setScreen('study'); setModalEp(null); };
  const goHome     = () => { setScreen('home'); setStudyMode(null); setSelectedEp(null); };
  const css = useMemo(() => buildCSS(dark), [dark]);

  const MODES = [
    { id:'flashcards', icon:'🃏', name:'Flashcards', desc:'Flip cards and rate: Easy, Medium, or Hard', bg:'rgba(99,102,241,.13)', color:'#6366f1' },
    { id:'quiz',       icon:'🎮', name:'Quiz Game',  desc:'Multiple choice — 4 options per question',  bg:'rgba(8,145,178,.13)',  color:'#0891b2' },
  ];

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <div className="header">
          <div className="hbrand">
            <div className="hdots"><div className="hd hd-r"/><div className="hd hd-y"/><div className="hd hd-g"/></div>
            <div className="htitle">The One With <span>The Vocab</span></div>
          </div>
          <button className="theme-btn" onClick={() => setDark(d => !d)}>{dark ? '☀️ Light' : '🌙 Dark'}</button>
        </div>

        <div className="wrap">
          {/* Global summary — shown on home only */}
          {screen === 'home' && (
            <div className="gsummary fup">
              <div className="gsi"><div className="gsdot gsdot-n"/><span className="gslabel">New</span><span className="gsval">{globalCounts.new}</span></div>
              <div className="gssep"/>
              <div className="gsi"><div className="gsdot gsdot-l"/><span className="gslabel">Hard</span><span className="gsval">{globalCounts.learning}</span></div>
              <div className="gssep"/>
              <div className="gsi"><div className="gsdot gsdot-r"/><span className="gslabel">Medium</span><span className="gsval">{globalCounts.review}</span></div>
              <div className="gssep"/>
              <div className="gsi"><div className="gsdot gsdot-m"/><span className="gslabel">Easy</span><span className="gsval">{globalCounts.mastered}</span></div>
              <div className="gssep"/>
              <div className="gsi"><span className="gslabel">Total</span><span className="gsval">{ALL_WORDS.length}</span></div>
            </div>
          )}

          {/* Episode stats — shown while studying */}
          {screen === 'study' && epStats && (
            <div className="epstats fup">
              <div className="epsi"><div className="gsdot gsdot-m"/><span className="epsval">{epStats.mastered}</span><span className="epslabel">Easy</span></div>
              <div className="gssep"/>
              <div className="epsi"><div className="gsdot gsdot-r"/><span className="epsval">{epStats.review}</span><span className="epslabel">Medium</span></div>
              <div className="gssep"/>
              <div className="epsi"><div className="gsdot gsdot-l"/><span className="epsval">{epStats.learning}</span><span className="epslabel">Hard</span></div>
              <div className="gssep"/>
              <div className="epsi"><div className="gsdot gsdot-n"/><span className="epsval">{epStats.new}</span><span className="epslabel">New</span></div>
              <div className="gssep"/>
              <div className="epsi"><span className="epsval">{epStats.mastered}</span><span className="epslabel">/ {epStats.total} learned</span></div>
            </div>
          )}

          {screen === 'home' && (
            <>
              <div className="tabs fup">
                <button className={`tab${activeTab==='episodes'?' active':''}`} onClick={()=>setActiveTab('episodes')}>📺 Episodes</button>
                <button className={`tab${activeTab==='all'?' active':''}`} onClick={()=>setActiveTab('all')}>📚 All Words</button>
              </div>

              {activeTab === 'episodes' && (
                <div className="fup">
                  <div className="shead">
                    <span className="stitle">Choose an episode</span>
                    <span className="smeta">{EPISODES.length} episodes · click to study</span>
                  </div>
                  <div className="epgrid">
                    {EPISODES.map(ep => {
                      const total = ALL_WORDS.filter(w=>w.episode===ep).length;
                      const mc    = epMastered(ep);
                      const done  = mc===total && total>0;
                      return (
                        <div key={ep} className={`epc${selectedEp===ep?' act':''}${done?' done':''}`}
                          onClick={() => { setSelectedEp(ep); setModalEp(ep); }}>
                          {done && <span className="epstar">⭐</span>}
                          <span className="epname">{ep}</span>
                          <span className="epcount">{mc}/{total}</span>
                          <div className="epbar"><div className="epbarfill" style={{width:`${total>0?(mc/total)*100:0}%`}}/></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'all' && (
                <div className="fup">
                  <div className="shead">
                    <span className="stitle">All vocabulary</span>
                    <span className="smeta">{ALL_WORDS.length} words total</span>
                  </div>
                  <div className="wordlist">
                    {ALL_WORDS.map(w => {
                      const st  = wordStatus(srsData, w.term, w.episode);
                      const col = statusColor(st, dark);
                      const bg  = statusBg(st, dark);
                      return (
                        <div key={`${w.episode}::${w.term}`} className="wordrow" style={{borderLeftColor:col,borderLeftWidth:'3px'}}>
                          <div><div className="wordterm">{w.term}</div><div style={{fontSize:'.66rem',color:'#94a3b8',marginTop:2}}>{w.episode}</div></div>
                          <div><div className="worddef">{w.definition}</div><div className="wordex">"{w.example}"</div></div>
                          <div className="wsbadge" style={{background:bg,color:col}}>{statusLabel(st)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {screen === 'study' && selectedEp && studyMode && (
            <div className="fup">
              <div className="snav">
                <button className="backbtn" onClick={goHome}>← Back</button>
                <div className="sbadge">
                  <span className="sbep">{selectedEp}</span>
                  <div className="sbsep"/>
                  <span className="sbmode">{MODES.find(m=>m.id===studyMode)?.name}</span>
                </div>
              </div>
              {studyMode==='flashcards' && <FlashcardMode words={epWords} episode={selectedEp} srsData={srsData} onSRS={updateSRS} showToast={showToast} dark={dark}/>}
              {studyMode==='quiz'       && <QuizMode      words={epWords} episode={selectedEp} srsData={srsData} onSRS={updateSRS} showToast={showToast} dark={dark}/>}
            </div>
          )}
        </div>

        {modalEp && (
          <div className="moverlay" onClick={()=>setModalEp(null)}>
            <div className="modal" onClick={e=>e.stopPropagation()}>
              <div className="mep">📺 {modalEp}</div>
              <div className="mtitle">How do you want to study?</div>
              <div className="msub">{ALL_WORDS.filter(w=>w.episode===modalEp).length} words · {epMastered(modalEp)} easy</div>
              <div className="mmodes">
                {MODES.map(m => (
                  <button key={m.id} className="mmode" onClick={()=>{setSelectedEp(modalEp);launchMode(m.id);}}>
                    <div className="micon" style={{background:m.bg,color:m.color}}>{m.icon}</div>
                    <div><div className="mname">{m.name}</div><div className="mdesc">{m.desc}</div></div>
                  </button>
                ))}
              </div>
              <button className="mclose" onClick={()=>setModalEp(null)}>✕ Cancel</button>
            </div>
          </div>
        )}

        {toast && <div className="toastroot"><div className="toast">{toast}</div></div>}
      </div>
    </>
  );
}


function ProgressBar({current, total}) {
  return (
    <div className="progrow">
      <div className="progtrack"><div className="progfill" style={{width:`${total>0?(current/total)*100:0}%`}}/></div>
      <div className="proglabel">{current}/{total}</div>
    </div>
  );
}


function Results({score, total, correct, onRetry}) {
  const medal = score>=90?'🏆':score>=70?'🥇':score>=50?'🥈':'📚';
  const quote = score>=90?"Could I BE any more impressive?!"
    :score>=70?"We were on a break… from mistakes!"
    :score>=50?"How you doin'? Keep practicing!"
    :"Oh. My. God. Time to hit the books!";
  return (
    <div className="results">
      <span className="rmedal">{medal}</span>
      <div className="rscorebox">
        <div className="rpct">{score}%</div>
        <div className="rfrac">{correct} / {total} correct</div>
      </div>
      <div className="rquote">"{quote}"</div>
      <div className="rrow"><button className="btn btn-primary" onClick={onRetry}>↩ Try again</button></div>
    </div>
  );
}

// Flashcard mode
function FlashcardMode({words, episode, srsData, onSRS, showToast, dark}) {
  const [deck, setDeck]       = useState(()=>shuffle(words));
  const [idx, setIdx]         = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showEx, setShowEx]   = useState(false);
  const [correct, setCorrect] = useState(0);
  const [done, setDone]       = useState(false);
  const [showList, setShowList] = useState(false);

  if (done) return <Results
    score={Math.round((correct/deck.length)*100)} total={deck.length} correct={correct}
    onRetry={()=>{setDeck(shuffle(words));setIdx(0);setFlipped(false);setShowEx(false);setCorrect(0);setDone(false);setShowList(false);}}/>;

  const w = deck[idx];
  const rate = (rating) => {
    onSRS(w.term, episode, rating);
    if (rating !== 'hard') setCorrect(c=>c+1);
    showToast({hard:'🔴 Hard', medium:'🟡 Medium', easy:'🟢 Easy'}[rating]);
    setFlipped(false); setShowEx(false);
    setTimeout(()=>{ if(idx===deck.length-1) setDone(true); else setIdx(i=>i+1); }, 220);
  };

  return (
    <div className="fcwrap">
      <ProgressBar current={idx} total={deck.length}/>
      <button className="wltoggle" onClick={()=>setShowList(s=>!s)}>
        {showList ? '▲ Hide word list' : '▼ Show episode words'}
      </button>
      {showList && (
        <div className="wlpanel fup">
          {words.map(word => {
            const st  = wordStatus(srsData, word.term, episode);
            const col = statusColor(st, dark);
            const bg  = statusBg(st, dark);
            return (
              <div key={word.term} className="wlitem">
                <div className="wldot" style={{background:col}}/>
                <div className="wlterm">{word.term}</div>
                <div className="wlbadge" style={{background:bg,color:col}}>{statusLabel(st)}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="fcscene" onClick={()=>{ setFlipped(f=>!f); setShowEx(false); }}>
        <div className={`fc3d${flipped?' fl':''}`}>
          <div className="fcface fcfront">
            <span className="fctag">📺 {episode} · tap to flip</span>
            <div className="fcterm">{w.term}</div>
            <div className="fchint">↕ tap to see definition</div>
          </div>
          <div className="fcface fcback">
            <span className="fcbtag">Definition</span>
            <div className="fcdef">{w.definition}</div>
            {!showEx
              ? <button className="fcex-btn" onClick={e=>{e.stopPropagation();setShowEx(true);}}>👁 Show example</button>
              : <div className="fcex">"{w.example}"</div>
            }
          </div>
        </div>
      </div>

      {flipped && (
        <div className="srsbtns fup">
          <button className="srsbtn srsbtn-e" onClick={e=>{e.stopPropagation();rate('easy');}}>🟢 Easy</button>
          <button className="srsbtn srsbtn-m" onClick={e=>{e.stopPropagation();rate('medium');}}>🟡 Medium</button>
          <button className="srsbtn srsbtn-h" onClick={e=>{e.stopPropagation();rate('hard');}}>🔴 Hard</button>
        </div>
      )}
    </div>
  );
}

// Quiz mode
function QuizMode({words, episode, srsData, onSRS, showToast, dark}) {
  const [questions] = useState(()=>shuffle(words).map(w=>({
    w, opts: shuffle([w.definition,...shuffle(ALL_WORDS.filter(x=>x.term!==w.term)).slice(0,3).map(x=>x.definition)])
  })));
  const [idx, setIdx]         = useState(0);
  const [sel, setSel]         = useState(null);
  const [score, setScore]     = useState(0);
  const [streak, setStreak]   = useState(0);
  const [bestStreak, setBest] = useState(0);
  const [feedback, setFeedback] = useState(null); // {ok, msg}
  const [done, setDone]       = useState(false);

  if (done) return <Results
    score={Math.round((score/questions.length)*100)} total={questions.length} correct={score}
    onRetry={()=>{setIdx(0);setSel(null);setScore(0);setStreak(0);setBest(0);setFeedback(null);setDone(false);}}/>;

  const q = questions[idx];
  const answered = sel !== null;

  const pick = opt => {
    if (answered) return;
    setSel(opt);
    const ok = opt===q.w.definition;
    if (ok) {
      const ns = streak+1;
      setStreak(ns); if(ns>bestStreak) setBest(ns);
      setScore(s=>s+1);
      onSRS(q.w.term,episode,'easy');
      const streakMsg = ns>=5?` — ${ns} in a row`:'';
      setFeedback({ok:true, msg:`✓ Correct${streakMsg}`});
    } else {
      setStreak(0);
      onSRS(q.w.term,episode,'hard');
      setFeedback({ok:false, msg:`✗ The answer was: "${q.w.definition}"`});
    }
  };

  const next = () => {
    setFeedback(null); setSel(null);
    if(idx===questions.length-1) setDone(true); else setIdx(i=>i+1);
  };

  return (
    <>
      <ProgressBar current={idx} total={questions.length}/>
      <div style={{display:'flex',gap:9,marginBottom:12,flexWrap:'wrap'}}>
        <div className="qscore">🏅 Score: {score}/{idx+(answered?1:0)}</div>
        {streak>=2 && <div className="qstreak">🔥 Streak: {streak}</div>}
        {bestStreak>=3 && streak<bestStreak && <div className="qstreak" style={{opacity:.6}}>Best: {bestStreak}</div>}
      </div>
      <div className="qcard">
        <div className="qlabel"><span>💬</span> What does this mean?</div>
        <div className="qq">{q.w.term}</div>
        {q.w.example && <span className="qctx">"{q.w.example.replace(new RegExp(q.w.fibAnswer||q.w.term.split(' ')[0],'i'),'___')}"</span>}
      </div>
      {feedback && (
        <div className={`qfeedback ${feedback.ok?'ok':'no'} fup`}>{feedback.msg}</div>
      )}
      <div className="opts">
        {q.opts.map((opt,i)=>(
          <button key={i}
            className={`opt${sel===opt?(opt===q.w.definition?' correct':' wrong'):''}${answered&&opt===q.w.definition?' correct':''}`}
            disabled={answered} onClick={()=>pick(opt)}>{opt}</button>
        ))}
      </div>
      {answered && <div className="tc fup"><button className="btn btn-primary" onClick={next}>{idx===questions.length-1?'See results →':'Next →'}</button></div>}
    </>
  );
}
