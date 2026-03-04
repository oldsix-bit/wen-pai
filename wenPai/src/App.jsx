import { useState, useEffect, useRef } from "react";

// ─────────────────────────────────────────────
// SUPABASE CONFIG  (replace with real values)
// ─────────────────────────────────────────────
const SUPABASE_URL = "https://YOUR_PROJECT.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_ANON_KEY";

async function supabase(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Prefer: options.prefer || "return=representation",
      ...options.headers,
    },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || res.statusText);
  }
  return res.status === 204 ? null : res.json();
}

// ─────────────────────────────────────────────
// DB helpers
// ─────────────────────────────────────────────
async function createOrder({ user_id, question, selected_numbers }) {
  const [row] = await supabase("/orders", {
    method: "POST",
    body: JSON.stringify({
      user_id,
      question,
      selected_numbers,
      status: "待起牌",
    }),
  });
  return row;
}

async function getOrder(id) {
  const rows = await supabase(`/orders?id=eq.${id}&limit=1`);
  return rows[0] || null;
}

async function getPendingOrders() {
  return supabase(`/orders?status=eq.待起牌&order=created_at.asc`);
}

async function fulfillOrder(id, { photo_url, interpretation }) {
  await supabase(`/orders?id=eq.${id}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: JSON.stringify({ photo_url, interpretation, status: "已完成" }),
  });
}

// ─────────────────────────────────────────────
// MOCK state for demo (no real Supabase needed)
// ─────────────────────────────────────────────
let mockOrders = [];

function useMock() {
  return true; // flip to false when Supabase is wired
}

// 匿名访客 ID - persisted in sessionStorage so same tab keeps identity
function getGuestId() {
  try {
    let id = sessionStorage.getItem("wenPai_guestId");
    if (!id) {
      id = "guest_" + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem("wenPai_guestId", id);
    }
    return id;
  } catch {
    return "guest_" + Math.random().toString(36).slice(2, 10);
  }
}

// ─────────────────────────────────────────────
// Styles (injected once)
// ─────────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Noto+Serif+SC:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --void:   #000000;
    --deep:   #0a0414;
    --plum:   #1a0a2e;
    --grape:  #2d1054;
    --gold:   #c9a84c;
    --gold2:  #f0d080;
    --mist:   rgba(201,168,76,0.12);
    --text:   #e8dcc8;
    --dim:    rgba(232,220,200,0.45);
    --radius: 6px;
  }

  html, body, #root { height: 100%; width: 100%; }

  body {
    background: var(--void);
    color: var(--text);
    font-family: 'Noto Serif SC', serif;
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
  }

  .app {
    min-height: 100vh;
    background: radial-gradient(ellipse 80% 60% at 50% 0%, #1a0a2e 0%, #000 70%);
  }

  /* ── NAV ── */
  .nav {
    position: fixed; top: 0; left: 0; right: 0; z-index: 100;
    display: flex; align-items: center; justify-content: space-between;
    padding: 18px 24px;
    background: linear-gradient(to bottom, rgba(0,0,0,0.9), transparent);
    backdrop-filter: blur(2px);
  }
  .nav-logo {
    font-family: 'Cinzel', serif;
    font-size: 20px;
    font-weight: 700;
    color: var(--gold);
    letter-spacing: 4px;
    cursor: pointer;
  }
  .nav-links { display: flex; gap: 20px; }
  .nav-btn {
    background: none; border: none; cursor: pointer;
    color: var(--dim); font-family: 'Noto Serif SC', serif;
    font-size: 13px; letter-spacing: 1px;
    transition: color .2s;
  }
  .nav-btn:hover, .nav-btn.active { color: var(--gold); }

  /* ── HOME ── */
  .home {
    min-height: 100vh;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 100px 24px 60px;
    text-align: center;
    position: relative;
  }
  .home::before {
    content: '';
    position: absolute; inset: 0;
    background: radial-gradient(ellipse 60% 40% at 50% 30%, rgba(45,16,84,0.5), transparent);
    pointer-events: none;
  }
  .home-title {
    font-family: 'Cinzel', serif;
    font-size: clamp(56px, 18vw, 96px);
    font-weight: 700;
    color: var(--gold);
    letter-spacing: 16px;
    line-height: 1;
    margin-bottom: 20px;
    text-shadow: 0 0 60px rgba(201,168,76,0.3);
  }
  .home-slogan {
    font-size: 15px;
    color: var(--dim);
    letter-spacing: 3px;
    margin-bottom: 64px;
    line-height: 1.8;
  }
  .auth-box {
    width: 100%; max-width: 360px;
    background: rgba(26,10,46,0.6);
    border: 1px solid rgba(201,168,76,0.2);
    border-radius: 2px;
    padding: 36px 28px;
    backdrop-filter: blur(12px);
  }
  .auth-tabs { display: flex; margin-bottom: 28px; gap: 0; }
  .auth-tab {
    flex: 1; padding: 10px;
    background: none; border: none;
    border-bottom: 1px solid rgba(201,168,76,0.15);
    color: var(--dim); font-family: 'Noto Serif SC', serif;
    font-size: 13px; letter-spacing: 2px;
    cursor: pointer; transition: all .2s;
  }
  .auth-tab.active {
    color: var(--gold);
    border-bottom-color: var(--gold);
  }
  .auth-field {
    width: 100%; margin-bottom: 16px;
    background: rgba(0,0,0,0.4);
    border: 1px solid rgba(201,168,76,0.15);
    border-radius: var(--radius);
    padding: 12px 16px;
    color: var(--text); font-family: 'Noto Serif SC', serif;
    font-size: 14px; outline: none;
    transition: border-color .2s;
  }
  .auth-field:focus { border-color: rgba(201,168,76,0.5); }
  .auth-field::placeholder { color: var(--dim); }
  .btn-gold {
    width: 100%; padding: 14px;
    background: linear-gradient(135deg, var(--gold) 0%, var(--gold2) 100%);
    border: none; border-radius: var(--radius);
    color: var(--void); font-family: 'Noto Serif SC', serif;
    font-size: 14px; letter-spacing: 3px;
    cursor: pointer; font-weight: 500;
    transition: opacity .2s, transform .1s;
  }
  .btn-gold:hover { opacity: .9; }
  .btn-gold:active { transform: scale(.98); }
  .btn-ghost {
    background: transparent;
    border: 1px solid rgba(201,168,76,0.3);
    color: var(--gold);
    border-radius: var(--radius);
    padding: 12px 28px;
    font-family: 'Noto Serif SC', serif;
    font-size: 13px; letter-spacing: 2px;
    cursor: pointer;
    transition: all .2s;
  }
  .btn-ghost:hover { background: var(--mist); }
  .error-msg { color: #e87060; font-size: 12px; text-align: center; margin-top: 10px; }
  .demo-hint { font-size: 11px; color: var(--dim); text-align: center; margin-top: 14px; letter-spacing: 1px; }

  /* ── ACTION ── */
  .action {
    min-height: 100vh;
    padding: 100px 20px 60px;
    display: flex; flex-direction: column;
    align-items: center;
  }
  .section-title {
    font-family: 'Cinzel', serif;
    font-size: 11px; letter-spacing: 5px;
    color: var(--gold); text-transform: uppercase;
    margin-bottom: 12px; opacity: .7;
  }
  .question-area {
    width: 100%; max-width: 560px;
    background: rgba(26,10,46,0.5);
    border: 1px solid rgba(201,168,76,0.2);
    border-radius: var(--radius);
    padding: 16px 20px;
    color: var(--text); font-family: 'Noto Serif SC', serif;
    font-size: 15px; line-height: 1.8;
    resize: none; outline: none; min-height: 100px;
    transition: border-color .2s;
  }
  .question-area:focus { border-color: rgba(201,168,76,0.45); }
  .question-area::placeholder { color: var(--dim); }
  .select-hint {
    font-size: 12px; color: var(--dim);
    letter-spacing: 1.5px; text-align: center; margin: 10px 0;
  }
  .select-count { color: var(--gold); font-weight: 500; }
  /* ── STEP FLOW ── */
  .step-indicator {
    display: flex; align-items: center; gap: 0;
    margin-bottom: 36px;
  }
  .step-dot {
    width: 28px; height: 28px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Cinzel', serif; font-size: 11px;
    border: 1px solid rgba(201,168,76,0.25);
    color: var(--dim); background: rgba(26,10,46,0.6);
    transition: all .3s;
  }
  .step-dot.active { border-color: var(--gold); color: var(--gold); background: rgba(201,168,76,0.1); box-shadow: 0 0 10px rgba(201,168,76,0.2); }
  .step-dot.done { border-color: rgba(201,168,76,0.5); color: rgba(201,168,76,0.5); }
  .step-line { flex: 1; height: 1px; background: rgba(201,168,76,0.15); margin: 0 6px; }

  /* ── SHUFFLE STAGE ── */
  .shuffle-box { text-align: center; padding: 20px 0 10px; width: 100%; max-width: 560px; }
  .shuffle-title {
    font-family: 'Cinzel', serif; font-size: 15px; letter-spacing: 5px;
    color: var(--gold); margin-bottom: 10px;
  }
  .shuffle-hint { font-size: 13px; color: var(--dim); letter-spacing: 2px; line-height: 2; margin-bottom: 28px; }
  .shuffle-counter {
    font-family: 'Cinzel', serif; font-size: 48px;
    color: var(--gold); margin: 8px 0 24px;
    text-shadow: 0 0 30px rgba(201,168,76,0.5);
    transition: transform .15s, opacity .15s;
  }
  .shuffle-counter.pop { transform: scale(1.35); }
  .btn-shuffle {
    width: 100%; max-width: 280px; padding: 16px;
    background: linear-gradient(135deg, rgba(45,16,84,0.9), rgba(26,10,46,0.9));
    border: 1px solid rgba(201,168,76,0.5);
    border-radius: var(--radius);
    color: var(--gold); font-family: 'Cinzel', serif;
    font-size: 15px; letter-spacing: 4px;
    cursor: pointer; transition: all .2s;
    box-shadow: 0 0 20px rgba(201,168,76,0.1);
    display: block; margin: 0 auto;
  }
  .btn-shuffle:hover { box-shadow: 0 0 30px rgba(201,168,76,0.25); border-color: var(--gold); }
  .btn-shuffle:active { transform: scale(.96); }
  .btn-shuffle:disabled { opacity: .3; cursor: default; pointer-events: none; }
  .shuffle-done-msg { font-size: 12px; color: var(--gold); letter-spacing: 2px; margin-top: 14px; opacity: .8; }

  /* ── CARD GRID ── */
  .grid-wrap {
    width: 100%; max-width: 560px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(52px, 1fr));
    gap: 7px;
    margin: 16px 0 28px;
  }
  .tarot-card {
    aspect-ratio: 2/3;
    position: relative;
    border-radius: 5px;
    cursor: pointer;
    user-select: none;
    overflow: hidden;
    transition: transform .15s, box-shadow .15s, border-color .15s;
    border: 1px solid rgba(201,168,76,0.12);
  }
  .tarot-card:hover:not(.disabled) {
    transform: translateY(-4px) scale(1.05);
    box-shadow: 0 8px 24px rgba(0,0,0,0.5), 0 0 14px rgba(201,168,76,0.15);
    border-color: rgba(201,168,76,0.45);
    z-index: 2;
  }
  .tarot-card.selected {
    border-color: var(--gold);
    box-shadow: 0 0 20px rgba(201,168,76,0.4), inset 0 0 12px rgba(201,168,76,0.1);
    transform: translateY(-5px) scale(1.07);
    z-index: 3;
  }
  .tarot-card.disabled { opacity: .38; cursor: not-allowed; pointer-events: none; }
  .card-back {
    position: absolute; inset: 0;
    background: linear-gradient(160deg, #1e0b35 0%, #0d051f 60%, #1a0a2e 100%);
  }
  .card-back::before {
    content: '';
    position: absolute; inset: 4px;
    border: 1px solid rgba(201,168,76,0.22);
    border-radius: 3px;
  }
  .card-back::after {
    content: '';
    position: absolute; inset: 8px;
    background-image:
      repeating-linear-gradient(45deg, rgba(201,168,76,0.055) 0px, rgba(201,168,76,0.055) 1px, transparent 1px, transparent 9px),
      repeating-linear-gradient(-45deg, rgba(201,168,76,0.055) 0px, rgba(201,168,76,0.055) 1px, transparent 1px, transparent 9px);
    border-radius: 2px;
  }
  .card-glyph {
    position: absolute; top: 50%; left: 50%;
    transform: translate(-50%, -62%);
    font-size: 13px;
    color: rgba(201,168,76,0.18);
    z-index: 1; pointer-events: none;
    transition: color .15s;
  }
  .tarot-card.selected .card-glyph { color: rgba(201,168,76,0.55); }
  .card-label {
    position: absolute; bottom: 0; left: 0; right: 0;
    padding: 5px 2px 4px;
    background: linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.4) 70%, transparent 100%);
    font-family: 'Cinzel', serif;
    font-size: 9px; text-align: center;
    color: rgba(201,168,76,0.6);
    letter-spacing: 1px; z-index: 1;
    pointer-events: none;
  }
  .tarot-card.selected .card-label { color: var(--gold); }
  .card-check {
    position: absolute; top: 3px; right: 4px;
    font-size: 8px; color: var(--gold); z-index: 2;
    pointer-events: none;
  }
  @keyframes cardShuffle {
    0%   { transform: translate(0,0) rotate(0deg) scale(1); }
    20%  { transform: translate(var(--sx), var(--sy)) rotate(var(--sr)) scale(.88); }
    50%  { transform: translate(calc(var(--sx)*-.6), calc(var(--sy)*-.6)) rotate(calc(var(--sr)*-1.2)) scale(.82); }
    80%  { transform: translate(calc(var(--sx)*.3), calc(var(--sy)*.3)) rotate(calc(var(--sr)*.4)) scale(.93); }
    100% { transform: translate(0,0) rotate(0deg) scale(1); }
  }
  .shuffling { animation: cardShuffle 0.6s ease-in-out; }

  /* ── VIEW BUTTON ── */
  .btn-view-result {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; max-width: 340px;
    padding: 18px 28px;
    background: linear-gradient(135deg, #1e0b35 0%, #0d051f 100%);
    border: 1px solid rgba(201,168,76,0.45);
    border-radius: var(--radius);
    color: var(--gold); font-family: 'Cinzel', serif;
    font-size: 14px; letter-spacing: 4px;
    cursor: pointer; transition: all .25s;
    box-shadow: 0 0 24px rgba(201,168,76,0.08);
    position: relative; overflow: hidden;
    margin: 0 auto;
  }
  .btn-view-result::before {
    content: '';
    position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(201,168,76,0.07), transparent);
    opacity: 0; transition: opacity .25s;
  }
  .btn-view-result:hover { border-color: var(--gold); box-shadow: 0 0 36px rgba(201,168,76,0.2); }
  .btn-view-result:hover::before { opacity: 1; }

  .waiting-card {
    width: 100%; max-width: 400px;
    background: rgba(26,10,46,0.55);
    border: 1px solid rgba(201,168,76,0.12);
    border-radius: 8px;
    padding: 40px 28px;
    text-align: center; margin: 0 auto;
  }
  .waiting-moon {
    font-size: 48px; margin-bottom: 20px; display: block;
    animation: floatMoon 4s ease-in-out infinite;
  }
  @keyframes floatMoon {
    0%,100% { transform: translateY(0); opacity: .7; }
    50% { transform: translateY(-8px); opacity: 1; }
  }
  .waiting-title {
    font-family: 'Cinzel', serif; font-size: 15px;
    letter-spacing: 4px; color: var(--gold); margin-bottom: 14px;
  }
  .waiting-sub { font-size: 13px; color: var(--dim); letter-spacing: 2px; line-height: 2.2; }

  .result-reveal { animation: revealUp .6s ease both; }
  @keyframes revealUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .card-name-badge {
    display: inline-block;
    border: 1px solid rgba(201,168,76,0.3);
    border-radius: 20px;
    padding: 4px 14px;
    font-family: 'Cinzel', serif; font-size: 11px;
    color: var(--gold); letter-spacing: 2px;
    background: rgba(201,168,76,0.06);
    margin: 4px;
  }

  /* ── ADMIN CARD NAME EDIT ── */
  .card-name-edit-row {
    display: flex; gap: 8px; align-items: center;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }
  .ai-section-label {
    font-family: 'Cinzel', serif; font-size: 10px;
    letter-spacing: 3px; color: var(--gold); opacity: .6;
    margin: 14px 0 8px; text-transform: uppercase;
  }

  /* ── RESULT ── */
  .result {
    min-height: 100vh;
    padding: 100px 24px 60px;
    display: flex; flex-direction: column;
    align-items: center;
  }
  .pending-box {
    text-align: center; padding: 60px 20px;
  }
  .orb {
    width: 80px; height: 80px; border-radius: 50%;
    background: radial-gradient(circle, rgba(201,168,76,0.3), transparent 70%);
    border: 1px solid rgba(201,168,76,0.3);
    margin: 0 auto 32px;
    animation: pulse 3s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { transform: scale(1); opacity: .7; }
    50% { transform: scale(1.1); opacity: 1; }
  }
  .pending-title {
    font-family: 'Cinzel', serif;
    font-size: 16px; letter-spacing: 4px;
    color: var(--gold); margin-bottom: 16px;
  }
  .pending-sub {
    color: var(--dim); font-size: 13px;
    letter-spacing: 1.5px; line-height: 2;
  }
  .result-photo {
    width: 100%; max-width: 480px;
    border-radius: 4px;
    border: 1px solid rgba(201,168,76,0.25);
    display: block;
    box-shadow: 0 0 40px rgba(201,168,76,0.1);
  }
  .result-numbers {
    display: flex; gap: 12px; margin: 24px 0 8px;
    flex-wrap: wrap; justify-content: center;
  }
  .result-num-badge {
    width: 40px; height: 40px;
    border: 1px solid var(--gold);
    border-radius: 4px;
    display: flex; align-items: center; justify-content: center;
    font-family: 'Cinzel', serif; font-size: 13px;
    color: var(--gold);
  }
  .result-question {
    font-size: 14px; color: var(--dim);
    letter-spacing: 1px; margin-bottom: 28px;
    max-width: 480px; text-align: center;
    line-height: 2;
  }
  .divider {
    width: 60px; height: 1px;
    background: linear-gradient(to right, transparent, var(--gold), transparent);
    margin: 24px auto;
  }
  .interp-box {
    max-width: 480px; width: 100%;
    background: rgba(26,10,46,0.5);
    border: 1px solid rgba(201,168,76,0.15);
    border-radius: var(--radius);
    padding: 28px 24px;
    line-height: 2.2;
    font-size: 15px; color: var(--text);
    letter-spacing: .5px;
  }

  /* ── ADMIN ── */
  .admin {
    min-height: 100vh;
    padding: 100px 20px 60px;
    max-width: 700px; margin: 0 auto;
  }
  .admin-header {
    font-family: 'Cinzel', serif;
    font-size: 22px; letter-spacing: 6px;
    color: var(--gold); margin-bottom: 8px;
  }
  .admin-sub { font-size: 12px; color: var(--dim); letter-spacing: 2px; margin-bottom: 36px; }
  .order-card {
    background: rgba(26,10,46,0.55);
    border: 1px solid rgba(201,168,76,0.15);
    border-radius: 4px;
    padding: 24px;
    margin-bottom: 20px;
  }
  .order-meta {
    display: flex; justify-content: space-between; align-items: flex-start;
    margin-bottom: 12px;
  }
  .order-id { font-family: 'Cinzel', serif; font-size: 10px; color: var(--dim); letter-spacing: 2px; }
  .status-badge {
    font-size: 10px; letter-spacing: 2px;
    padding: 3px 10px; border-radius: 20px;
    border: 1px solid rgba(201,168,76,0.3);
    color: var(--gold); background: rgba(201,168,76,0.08);
  }
  .order-q {
    font-size: 14px; line-height: 1.8; color: var(--text);
    margin-bottom: 12px;
  }
  .order-nums { display: flex; gap: 8px; margin-bottom: 18px; }
  .admin-input {
    width: 100%; margin-bottom: 10px;
    background: rgba(0,0,0,0.4);
    border: 1px solid rgba(201,168,76,0.15);
    border-radius: var(--radius);
    padding: 10px 14px;
    color: var(--text); font-family: 'Noto Serif SC', serif;
    font-size: 13px; outline: none;
    transition: border-color .2s;
  }
  .admin-input:focus { border-color: rgba(201,168,76,0.4); }
  .admin-input::placeholder { color: var(--dim); }
  .admin-textarea {
    width: 100%; min-height: 90px; resize: vertical;
    margin-bottom: 10px;
    background: rgba(0,0,0,0.4);
    border: 1px solid rgba(201,168,76,0.15);
    border-radius: var(--radius);
    padding: 10px 14px;
    color: var(--text); font-family: 'Noto Serif SC', serif;
    font-size: 13px; outline: none; line-height: 1.8;
    transition: border-color .2s;
  }
  .admin-textarea:focus { border-color: rgba(201,168,76,0.4); }
  .admin-textarea::placeholder { color: var(--dim); }
  .btn-send {
    padding: 11px 28px;
    background: linear-gradient(135deg, var(--gold), var(--gold2));
    border: none; border-radius: var(--radius);
    color: var(--void); font-family: 'Noto Serif SC', serif;
    font-size: 13px; letter-spacing: 2px;
    cursor: pointer; transition: opacity .2s;
  }
  .btn-send:hover { opacity: .88; }
  .btn-send:disabled { opacity: .35; cursor: not-allowed; }
  .empty-state { text-align: center; padding: 60px 20px; color: var(--dim); letter-spacing: 2px; }

  /* ── TOAST ── */
  .toast {
    position: fixed; bottom: 40px; left: 50%; transform: translateX(-50%);
    background: rgba(26,10,46,0.95);
    border: 1px solid rgba(201,168,76,0.3);
    color: var(--gold); font-size: 13px; letter-spacing: 2px;
    padding: 12px 28px; border-radius: 2px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.5);
    z-index: 999;
    animation: fadeInUp .3s ease;
  }
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateX(-50%) translateY(10px); }
    to   { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  .mt16 { margin-top: 16px; }
  .mt32 { margin-top: 32px; }
  .w100 { width: 100%; max-width: 560px; }
  .center { text-align: center; }
  .refresh-hint { font-size: 11px; color: var(--dim); margin-top: 20px; letter-spacing: 1.5px; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }

  /* ── UPLOAD ZONE ── */
  .upload-zone {
    width: 100%;
    border: 1px dashed rgba(201,168,76,0.3);
    border-radius: var(--radius);
    padding: 32px 20px;
    text-align: center;
    cursor: pointer;
    transition: all .2s;
    margin-bottom: 14px;
    background: rgba(26,10,46,0.3);
  }
  .upload-zone:hover {
    border-color: rgba(201,168,76,0.6);
    background: rgba(45,16,84,0.3);
  }
  .upload-icon { font-size: 28px; color: var(--gold); opacity: .6; margin-bottom: 10px; }
  .upload-label { font-size: 13px; color: var(--text); letter-spacing: 2px; margin-bottom: 6px; }
  .upload-hint { font-size: 11px; color: var(--dim); letter-spacing: 1px; }

  .photo-change-btn {
    position: absolute; top: 10px; right: 10px;
    background: rgba(0,0,0,0.7);
    border: 1px solid rgba(201,168,76,0.3);
    color: var(--gold); font-size: 11px; letter-spacing: 1px;
    padding: 5px 12px; border-radius: 20px;
    cursor: pointer; transition: all .2s;
    font-family: 'Noto Serif SC', serif;
  }
  .photo-change-btn:hover { background: rgba(26,10,46,0.9); }

  /* ── AI BUTTON ── */
  .btn-ai {
    width: 100%; padding: 13px;
    background: linear-gradient(135deg, rgba(45,16,84,0.9) 0%, rgba(26,10,46,0.9) 100%);
    border: 1px solid rgba(201,168,76,0.4);
    border-radius: var(--radius);
    color: var(--gold); font-family: 'Noto Serif SC', serif;
    font-size: 14px; letter-spacing: 3px;
    cursor: pointer;
    transition: all .2s;
    display: flex; align-items: center; justify-content: center; gap: 8px;
  }
  .btn-ai:hover:not(:disabled) {
    border-color: var(--gold);
    background: linear-gradient(135deg, rgba(45,16,84,1) 0%, rgba(26,10,46,1) 100%);
    box-shadow: 0 0 20px rgba(201,168,76,0.15);
  }
  .btn-ai:disabled { opacity: .45; cursor: not-allowed; }
  .ai-spin {
    display: inline-block;
    animation: spin 1.2s linear infinite;
    font-size: 16px;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
`;

// ─────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────
function Toast({ msg }) {
  if (!msg) return null;
  return <div className="toast">{msg}</div>;
}

// ─────────────────────────────────────────────
// HOME
// ─────────────────────────────────────────────
function Home({ onEnter, setPage }) {
  return (
    <div className="home">
      <div className="home-title">问牌</div>
      <div className="home-slogan">别问未来会怎样<br />问我该怎么做。</div>
      <button className="btn-gold" style={{ maxWidth: 240, letterSpacing: 5, fontSize: 15 }} onClick={onEnter}>
        开始问牌
      </button>
      <div style={{ marginTop: 32 }}>
        <button className="btn-ghost" style={{ fontSize: 11, letterSpacing: 2, padding: "8px 20px" }}
          onClick={() => setPage("admin")}>管理员入口</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ACTION  — 3-step flow: Question → Shuffle → Pick
// ─────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const GLYPHS = ["☽","✦","☿","♄","♃","♀","♂","⊕","⊗","✧"];
function cardGlyph(n) { return GLYPHS[n % GLYPHS.length]; }

function Action({ userId, setPage, setCurrentOrderId, showToast }) {
  // step: "question" | "shuffle" | "pick"
  const [step, setStep] = useState("question");
  const [question, setQuestion] = useState("");
  const [order_, setOrder_] = useState(shuffle(Array.from({ length: 78 }, (_, i) => i + 1)));
  const [shuffleCount, setShuffleCount] = useState(0);
  const [shuffling, setShuffling] = useState(false);
  const [popCount, setPopCount] = useState(false);
  const [chosen, setChosen] = useState([]);
  const [loading, setLoading] = useState(false);
  const gridRef = useRef();

  const confirmQuestion = () => {
    if (!question.trim()) return showToast("请先写下你的困扰");
    setStep("shuffle");
  };

  const doShuffle = () => {
    if (shuffleCount >= 3) return;
    setShuffling(true);
    // re-randomise order
    setOrder_(shuffle(Array.from({ length: 78 }, (_, i) => i + 1)));
    // trigger CSS animation on each card by toggling class
    if (gridRef.current) {
      const cards = gridRef.current.querySelectorAll(".tarot-card");
      cards.forEach(c => {
        c.classList.remove("shuffling");
        // random motion vars
        const sx = (Math.random() - 0.5) * 60 + "px";
        const sy = (Math.random() - 0.5) * 60 + "px";
        const sr = (Math.random() - 0.5) * 40 + "deg";
        c.style.setProperty("--sx", sx);
        c.style.setProperty("--sy", sy);
        c.style.setProperty("--sr", sr);
        void c.offsetWidth; // reflow
        c.classList.add("shuffling");
      });
    }
    const next = shuffleCount + 1;
    setShuffleCount(next);
    // pop counter animation
    setPopCount(true);
    setTimeout(() => setPopCount(false), 200);
    setTimeout(() => {
      setShuffling(false);
      if (next >= 3) setStep("pick");
    }, 650);
  };

  const toggle = (n) => {
    if (shuffleCount < 3) return;
    if (chosen.includes(n)) { setChosen(chosen.filter(x => x !== n)); return; }
    if (chosen.length >= 3) return;
    setChosen([...chosen, n]);
  };

  const submit = async () => {
    if (chosen.length < 3) return showToast("请选满 3 张牌");
    setLoading(true);
    try {
      let order;
      if (useMock()) {
        order = {
          id: "ord_" + Date.now(),
          user_id: userId,
          question,
          selected_numbers: chosen,
          status: "待起牌",
          photo_url: null,
          interpretation: null,
          created_at: new Date().toISOString(),
        };
        mockOrders.push(order);
      } else {
        order = await createOrder({ user_id: userId, question, selected_numbers: chosen });
      }
      setCurrentOrderId(order.id);
      setPage("result");
    } catch {
      showToast("提交失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const stepNum = step === "question" ? 1 : step === "shuffle" ? 2 : 3;

  return (
    <div className="action">
      {/* Step indicator */}
      <div className="step-indicator">
        <div className={`step-dot ${stepNum >= 1 ? (stepNum > 1 ? "done" : "active") : ""}`}>1</div>
        <div className="step-line" />
        <div className={`step-dot ${stepNum >= 2 ? (stepNum > 2 ? "done" : "active") : ""}`}>2</div>
        <div className="step-line" />
        <div className={`step-dot ${stepNum >= 3 ? "active" : ""}`}>3</div>
      </div>

      {/* ── STEP 1: Question ── */}
      {step === "question" && (
        <div style={{ width: "100%", maxWidth: 560 }}>
          <div className="section-title">写下你的困扰</div>
          <textarea className="question-area" rows={5} autoFocus
            placeholder="此刻让你感到迷茫或纠结的，是什么？&#10;&#10;问题越具体，牌越能说到点上。"
            value={question} onChange={e => setQuestion(e.target.value)} />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}>
            <button className="btn-gold" style={{ maxWidth: 300, letterSpacing: 4 }}
              onClick={confirmQuestion} disabled={!question.trim()}>
              确 认
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: Shuffle ── */}
      {step === "shuffle" && (
        <div className="shuffle-box">
          <div className="shuffle-title">洗牌</div>
          <div className="shuffle-hint">
            默念你的问题三遍<br />
            每念完一遍，点击一次洗牌
          </div>

          {/* Mini card stack preview */}
          <div style={{ position: "relative", width: 70, height: 100, margin: "0 auto 24px" }}>
            {[2,1,0].map(i => (
              <div key={i} style={{
                position: "absolute", width: 58, height: 84,
                background: "linear-gradient(160deg, #1e0b35, #0d051f)",
                border: "1px solid rgba(201,168,76,0.25)",
                borderRadius: 5,
                top: i * 4, left: i * 4,
                boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
              }} />
            ))}
          </div>

          <div className={`shuffle-counter ${popCount ? "pop" : ""}`}>
            {shuffleCount === 0 ? "—" : shuffleCount}
          </div>

          <button className="btn-shuffle" onClick={doShuffle} disabled={shuffling || shuffleCount >= 3}>
            {shuffleCount >= 3 ? "✦ 洗牌完成" : "洗  牌"}
          </button>

          {shuffleCount >= 3 && (
            <div className="shuffle-done-msg">牌已洗毕，请在下方选牌</div>
          )}

          {/* Show grid while in shuffle step after 3 shuffles, or go to pick */}
          {shuffleCount >= 3 && (
            <div style={{ marginTop: 20 }}>
              <button className="btn-gold" style={{ maxWidth: 300, letterSpacing: 4, margin: "0 auto" }}
                onClick={() => setStep("pick")}>
                开始选牌 →
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── STEP 3: Pick cards ── */}
      {step === "pick" && (
        <div className="w100">
          <div className="section-title">直觉选牌</div>
          <div className="select-hint">
            相信直觉，已选&nbsp;<span className="select-count">{chosen.length}</span>&nbsp;/&nbsp;3
          </div>
          <div className="grid-wrap" ref={gridRef}>
            {order_.map(n => (
              <div key={n}
                className={`tarot-card ${chosen.includes(n) ? "selected" : ""} ${chosen.length >= 3 && !chosen.includes(n) ? "disabled" : ""}`}
                onClick={() => toggle(n)}>
                <div className="card-back" />
                <div className="card-glyph">{cardGlyph(n)}</div>
                {chosen.includes(n) && <div className="card-check">✦</div>}
                <div className="card-label">{n}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button className="btn-gold" style={{ maxWidth: 320, letterSpacing: 4 }}
              onClick={submit} disabled={loading || chosen.length < 3}>
              {loading ? "提交中…" : "封印此刻，起牌"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// RESULT
// ─────────────────────────────────────────────
function Result({ orderId, setPage }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const intervalRef = useRef(null);

  const fetch_ = async () => {
    try {
      let o;
      if (useMock()) {
        o = mockOrders.find(x => x.id === orderId) || null;
      } else {
        o = await getOrder(orderId);
      }
      setOrder(o);
      if (o?.status === "已完成" && intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetch_();
    intervalRef.current = setInterval(fetch_, 10000);
    return () => clearInterval(intervalRef.current);
  }, [orderId]);

  // Parse card names from interpretation text (【牌名】... section)
  const parseCardNames = (text) => {
    if (!text) return [];
    const m = text.match(/【牌名】([^【]+)/);
    if (!m) return [];
    return m[1].trim().split(/[、，,\n]+/).map(s => s.trim()).filter(Boolean);
  };

  // Parse interpretation body (【解读】... section)
  const parseInterp = (text) => {
    if (!text) return text;
    const m = text.match(/【解读】([\s\S]+)/);
    return m ? m[1].trim() : text;
  };

  if (loading) return (
    <div className="result" style={{ justifyContent: "center" }}>
      <div className="orb" style={{ marginTop: 120 }} />
    </div>
  );

  if (!order) return (
    <div className="result center">
      <div style={{ marginTop: 80, color: "var(--dim)" }}>订单不存在</div>
      <div style={{ marginTop: 20 }}>
        <button className="btn-ghost" onClick={() => setPage("action")}>重新问牌</button>
      </div>
    </div>
  );

  const cardNames = parseCardNames(order.interpretation || "");
  const interpBody = parseInterp(order.interpretation || "");
  const isDone = order.status === "已完成";

  return (
    <div className="result">
      {/* Selected numbers + question summary */}
      <div style={{ width: "100%", maxWidth: 480, marginBottom: 32, textAlign: "center" }}>
        <div className="result-numbers">
          {order.selected_numbers.map(n => (
            <div key={n} className="result-num-badge">{n}</div>
          ))}
        </div>
        <div className="result-question">"{order.question}"</div>
      </div>

      {/* CTA button */}
      {!revealed && (
        <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <button className="btn-view-result" onClick={() => {
            if (!isDone) return;
            setRevealed(true);
          }}
            style={{ cursor: isDone ? "pointer" : "default",
                     opacity: isDone ? 1 : 0.7,
                     borderColor: isDone ? "rgba(201,168,76,0.45)" : "rgba(201,168,76,0.2)" }}>
            <span style={{ fontSize: 18 }}>☽</span>
            查看塔罗指引
          </button>

          {!isDone && (
            <div className="waiting-card">
              <span className="waiting-moon">☽</span>
              <div className="waiting-title">塔罗师解牌中</div>
              <div className="waiting-sub">
                请耐心等待<br />
                塔罗师正在为你亲手抽牌<br />
                解读完成后将自动通知
              </div>
              <div className="refresh-hint" style={{ marginTop: 24 }} onClick={fetch_}>
                点击刷新查看最新状态
              </div>
            </div>
          )}
        </div>
      )}

      {/* Revealed result */}
      {revealed && isDone && (
        <div className="result-reveal" style={{ width: "100%", maxWidth: 480 }}>
          {order.photo_url && (
            <img className="result-photo" src={order.photo_url} alt="tarot"
              style={{ marginBottom: 24 }} />
          )}

          {cardNames.length > 0 && (
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              {cardNames.map((name, i) => (
                <span key={i} className="card-name-badge">{name}</span>
              ))}
            </div>
          )}

          <div className="divider" />

          <div className="interp-box">
            {interpBody || order.interpretation}
          </div>

          <div style={{ marginTop: 40, textAlign: "center" }}>
            <button className="btn-ghost" onClick={() => setPage("action")}>再问一次</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// AI 解牌：调用 Claude vision API
// ─────────────────────────────────────────────
async function aiInterpret({ imageBase64, mediaType, question, numbers }) {
  const prompt = `你是一位经验深厚、言辞直白有力的塔罗师。风格：不用廉价修饰词，不说"宇宙能量"之类的空话，只说对来访者真正有用的判断和建议。

来访者的问题：「${question}」
来访者选择的三张牌号：${numbers.join("、")}

请根据我上传的这张塔罗实拍照片，识别牌名，然后围绕来访者的问题给出解读。

格式要求：
【牌名】直接写出识别到的塔罗牌名称（若多张则逐一列出）
【解读】200字以内，直击要害，告诉来访者现在处境的本质是什么、该怎么做。不要罗列牌义，只给结论和行动指引。`;

  // 调用本地代理 /api/ai（Vercel serverless function，避免 CORS + 保护 API Key）
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      imageBase64,
      mediaType,
      prompt,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`AI 服务异常 (${response.status})${errText ? ": " + errText.slice(0,100) : ""}`);
  }
  const data = await response.json();
  return data.result || "";
}

// ─────────────────────────────────────────────
// ADMIN ORDER CARD
// ─────────────────────────────────────────────
function AdminOrderCard({ order, onFulfilled, showToast }) {
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoBase64, setPhotoBase64] = useState(null);
  const [mediaType, setMediaType] = useState("image/jpeg");
  const [cardNames, setCardNames] = useState("");          // editable card name(s)
  const [interpretation, setInterpretation] = useState(""); // editable interp body
  const [aiLoading, setAiLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const fileRef = useRef();

  const onFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setMediaType(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setPhotoPreview(dataUrl);
      setPhotoBase64(dataUrl.split(",")[1]);
    };
    reader.readAsDataURL(file);
  };

  // Parse AI raw text into card name + interpretation body
  const parseAIResult = (raw) => {
    const nameM = raw.match(/【牌名】([^【]+)/);
    const interpM = raw.match(/【解读】([\s\S]+)/);
    return {
      names: nameM ? nameM[1].trim() : "",
      body: interpM ? interpM[1].trim() : raw,
    };
  };

  const doAI = async () => {
    if (!photoBase64) return showToast("请先上传照片");
    setAiLoading(true);
    setCardNames("");
    setInterpretation("");
    try {
      const raw = await aiInterpret({
        imageBase64: photoBase64,
        mediaType,
        question: order.question,
        numbers: order.selected_numbers,
      });
      const { names, body } = parseAIResult(raw);
      setCardNames(names);
      setInterpretation(body);
      showToast("✦ AI 解读完成，请校对后发布");
    } catch (e) {
      showToast("AI 解读失败：" + e.message);
    }
    setAiLoading(false);
  };

  // Build final interpretation string from fields
  const buildFinal = () => {
    const namePart = cardNames.trim() ? `【牌名】${cardNames.trim()}\n` : "";
    const bodyPart = interpretation.trim() ? `【解读】${interpretation.trim()}` : "";
    return (namePart + bodyPart).trim();
  };

  const send = async () => {
    if (!photoPreview) return showToast("请先上传照片");
    if (!interpretation.trim()) return showToast("请填写解读内容");
    setSending(true);
    try {
      const final_interp = buildFinal();
      const photo_url = photoPreview;
      if (useMock()) {
        const o = mockOrders.find(x => x.id === order.id);
        if (o) { o.photo_url = photo_url; o.interpretation = final_interp; o.status = "已完成"; }
      } else {
        await fulfillOrder(order.id, { photo_url, interpretation: final_interp });
      }
      showToast("✓ 已发布给用户");
      onFulfilled(order.id);
    } catch { showToast("发布失败，请重试"); }
    setSending(false);
  };

  return (
    <div className="order-card">
      {/* Header */}
      <div className="order-meta">
        <div className="order-id">#{order.id.slice(-8).toUpperCase()}</div>
        <div className="status-badge">待起牌</div>
      </div>

      {/* Question + numbers */}
      <div className="order-q">"{order.question}"</div>
      <div className="order-nums" style={{ marginBottom: 20 }}>
        {order.selected_numbers.map(n => (
          <div key={n} className="result-num-badge" style={{ width: 34, height: 34, fontSize: 11 }}>{n}</div>
        ))}
      </div>

      {/* ── Photo upload ── */}
      <div className="ai-section-label">① 上传照片</div>
      <input ref={fileRef} type="file" accept="image/*" capture="environment"
        style={{ display: "none" }} onChange={onFile} />

      {!photoPreview ? (
        <div className="upload-zone" onClick={() => fileRef.current.click()}>
          <div className="upload-icon">☁</div>
          <div className="upload-label">拍照 / 选择照片</div>
          <div className="upload-hint">支持 JPG · PNG · HEIC</div>
        </div>
      ) : (
        <div style={{ position: "relative", marginBottom: 16 }}>
          <img src={photoPreview} alt="tarot"
            style={{ width: "100%", borderRadius: 4, border: "1px solid rgba(201,168,76,0.2)", display: "block" }} />
          <button className="photo-change-btn"
            onClick={() => { setPhotoPreview(null); setPhotoBase64(null); setCardNames(""); setInterpretation(""); }}>
            重新上传
          </button>
        </div>
      )}

      {/* ── AI interpret ── */}
      <div className="ai-section-label">② AI 解牌</div>
      <button className="btn-ai" onClick={doAI} disabled={aiLoading || !photoBase64}>
        {aiLoading
          ? <><span className="ai-spin">◌</span>&nbsp;AI 识牌解读中…</>
          : "✦ AI 自动解牌"}
      </button>

      {/* ── Card name edit ── */}
      <div className="ai-section-label">③ 校对牌名（可修改）</div>
      <input className="admin-input"
        placeholder="例：圣杯王后、宝剑三逆位（AI 识别后自动填入）"
        value={cardNames}
        onChange={e => setCardNames(e.target.value)} />

      {/* ── Interpretation edit ── */}
      <div className="ai-section-label">④ 校对解读（可修改）</div>
      <textarea className="admin-textarea" style={{ minHeight: 120 }}
        placeholder="AI 解读将在此处显示，你可以直接编辑、润色后发布…"
        value={interpretation}
        onChange={e => setInterpretation(e.target.value)} />

      {/* Preview badge */}
      {cardNames && (
        <div style={{ marginBottom: 12 }}>
          {cardNames.split(/[、，,\n]+/).filter(Boolean).map((n,i) => (
            <span key={i} className="card-name-badge">{n.trim()}</span>
          ))}
        </div>
      )}

      {/* ── Publish ── */}
      <div className="ai-section-label">⑤ 审核完毕，发布</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 10, color: "var(--dim)", letterSpacing: 1 }}>
          {new Date(order.created_at).toLocaleString("zh-CN")}
        </div>
        <button className="btn-send" onClick={send} disabled={sending || !photoPreview || !interpretation.trim()}
          style={{ padding: "12px 32px", fontSize: 13, letterSpacing: 3,
                   opacity: (!photoPreview || !interpretation.trim()) ? .35 : 1 }}>
          {sending ? "发布中…" : "发 布"}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────────
function Admin({ showToast }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = useMock()
        ? mockOrders.filter(o => o.status === "待起牌")
        : await getPendingOrders();
      setOrders(data || []);
    } catch { showToast("加载失败"); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const onFulfilled = (id) => setOrders(os => os.filter(o => o.id !== id));

  return (
    <div className="admin">
      <div className="admin-header">管理后台</div>
      <div className="admin-sub">上传照片 · AI 自动识牌解读 · 一键发送</div>

      {loading && <div className="empty-state">加载中…</div>}

      {!loading && orders.length === 0 && (
        <div className="empty-state">
          <div style={{ fontSize: 32, marginBottom: 16 }}>☽</div>
          暂无待处理订单
          <div style={{ marginTop: 16 }}>
            <button className="btn-ghost" style={{ fontSize: 11 }} onClick={load}>刷新</button>
          </div>
        </div>
      )}

      {orders.map(o => (
        <AdminOrderCard key={o.id} order={o} onFulfilled={onFulfilled} showToast={showToast} />
      ))}

      {!loading && orders.length > 0 && (
        <button className="btn-ghost" style={{ fontSize: 11, display: "block", margin: "8px auto 0" }} onClick={load}>
          刷新列表
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// APP ROOT
// ─────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [orderId, setOrderId] = useState(null);
  const [toast, setToast] = useState("");

  const guestId = getGuestId();

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const navTo = (p) => {
    if (p === "result" && !orderId) return setPage("action");
    setPage(p);
  };

  return (
    <>
      <style>{STYLES}</style>
      <div className="app">
        <nav className="nav">
          <div className="nav-logo" onClick={() => setPage("home")}>问牌</div>
          <div className="nav-links">
            <button className={`nav-btn ${page === "action" ? "active" : ""}`} onClick={() => navTo("action")}>起牌</button>
            {orderId && (
              <button className={`nav-btn ${page === "result" ? "active" : ""}`} onClick={() => navTo("result")}>结果</button>
            )}
          </div>
        </nav>

        {page === "home"   && <Home onEnter={() => setPage("action")} setPage={setPage} />}
        {page === "action" && <Action userId={guestId} setPage={setPage} setCurrentOrderId={setOrderId} showToast={showToast} />}
        {page === "result" && <Result orderId={orderId} setPage={setPage} />}
        {page === "admin"  && <Admin showToast={showToast} />}

        <Toast msg={toast} />
      </div>
    </>
  );
}
