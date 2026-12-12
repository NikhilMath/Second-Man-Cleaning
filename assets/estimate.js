/* ==========================================================================
   PRICING — edit the numbers in this object to change every price on the
   /estimate page. Nothing below the "END OF PRICING" line needs to change.
   All dollar amounts are in US dollars.
   ========================================================================== */
const PRICING = {
  // HOW A PRICE IS BUILT
  //   hours per visit = floor-area time + toilets + kitchens + drive & setup
  //   price per visit = hours × hourlyRate, minus the frequency discount
  //   monthly         = price per visit × visits per month
  // Every number below is something you can check on a real job: time a visit,
  // and if it took longer than the estimate, lower `sqftPerHour` for that type.

  // What one labor hour is billed at: wages, payroll taxes, supplies, insurance,
  // gas and profit, all in. This is the single biggest dial.
  hourlyRate: 45,

  // Drive time and setup/packing up, added once to every visit.
  travelMinutesPerVisit: 20,

  // Square feet one person cleans per hour in a typical (low-traffic, carpeted)
  // space of each type. Lower = slower = more expensive.
  facilityTypes: {
    office:     { label: 'Office',                      hint: 'Desks, conference rooms',     sqftPerHour: 3000 },
    retail:     { label: 'Retail / Storefront',         hint: 'Sales floor, fitting rooms',  sqftPerHour: 2850 },
    medical:    { label: 'Medical / Dental office',     hint: 'Exam rooms, waiting area',    sqftPerHour: 2200 },
    gym:        { label: 'Gym / Fitness studio',        hint: 'Equipment, locker rooms',     sqftPerHour: 2600 },
    church:     { label: 'Church / Event space',        hint: 'Halls, classrooms',           sqftPerHour: 3300 },
    restaurant: { label: 'Restaurant (front of house)', hint: 'Dining room, entry',          sqftPerHour: 2300 },
    warehouse:  { label: 'Warehouse / Light industrial',hint: 'Open floor, office area',     sqftPerHour: 4300 },
    other:      { label: 'Other',                       hint: 'Tell us in the notes',        sqftPerHour: 3000 },
  },

  // Big spaces go faster per square foot (long open runs, bigger equipment).
  // Tiered, like tax brackets: the first 5,000 sq ft clean at the type's normal
  // speed, the next 15,000 at `speed` × that, and so on.
  speedTiers: [
    { upTo: 5000,     speed: 1.0 },  // first 5,000 sq ft
    { upTo: 20000,    speed: 1.45 }, // 5,001 – 20,000 sq ft
    { upTo: Infinity, speed: 2.0 },  // everything over 20,000 sq ft
  ],

  // Floor type. `timeMultiplier` scales the floor-area time (1.03 = 3% longer).
  // `carpetShare` is the share of floor treated as carpet when pricing carpet
  // extraction / strip & wax add-ons.
  // `none` is for clients who only want trash and restrooms: its multiplier is
  // the share of the floor-area time left once floor care is taken out.
  floorTypes: {
    carpet: { label: 'Mostly carpet',     timeMultiplier: 1.0,  carpetShare: 0.8 },
    mixed:  { label: 'Mixed',             timeMultiplier: 1.02, carpetShare: 0.5 },
    hard:   { label: 'Mostly hard floor', timeMultiplier: 1.03, carpetShare: 0.1 },
    none:   { label: 'No floor cleaning', hint: 'Just trash &amp; restrooms', timeMultiplier: 0.5, carpetShare: 0, noFloors: true },
  },

  // Traffic level, from employees + daily visitors. First match wins.
  // `timeMultiplier` scales the floor-area time: busier spaces are dirtier.
  traffic: [
    { key: 'low',    label: 'Low',    maxPeople: 24,       timeMultiplier: 1.0  },
    { key: 'medium', label: 'Medium', maxPeople: 75,       timeMultiplier: 1.05 },
    { key: 'high',   label: 'High',   maxPeople: Infinity, timeMultiplier: 1.1  },
  ],

  minutesPerToilet: 10,   // each toilet (and its stall/sink area), each visit
  minutesPerKitchen: 7,   // each kitchen / breakroom, each visit

  weeksPerMonth: 4.33,    // visits per week × this = visits per month

  // Frequency options and their volume discount off the per-visit price.
  frequencies: {
    '1x':   { label: '1x / week',                   visitsPerWeek: 1, discount: 0    },
    '2x':   { label: '2x / week',                   visitsPerWeek: 2, discount: 0.05 },
    '3x':   { label: '3x / week',                   visitsPerWeek: 3, discount: 0.10 },
    '5x':   { label: '5x / week',                   visitsPerWeek: 5, discount: 0.15 },
    '6x':   { label: '6x / week',                   visitsPerWeek: 6, discount: 0.18 },
    '7x':   { label: '7x / week (every night)',     visitsPerWeek: 7, discount: 0.20 },
    // We don't do one-time cleans right now. To bring them back, add:
    // 'once': { label: 'One-time', visitsPerWeek: 0, discount: 0 },
  },

  // A one-time job is a deep clean: standard visit price × this multiplier.
  oneTimeMultiplier: 3,

  // No add-on services are offered in the estimate right now.
  addOns: {},

  minimumMonthly: 250,  // smallest monthly contract
  minimumPerVisit: 45,  // smallest price for one visit, after the volume discount
  minimumOneTime: 250,  // smallest one-time job

  rangePercent: 0.12,   // show the estimate as ± this percentage
  roundTo: 5,           // round range ends to the nearest $5
};
/* ============================== END OF PRICING ============================= */


/* ---------- Pricing math (pure functions, no page code) ---------- */

// Hours to clean `sqft` at `sqftPerHour`, with big spaces going faster per the speed tiers.
function floorAreaHours(sqft, sqftPerHour, tiers) {
  let hours = 0, prev = 0;
  for (const t of tiers) {
    if (sqft <= prev) break;
    hours += (Math.min(sqft, t.upTo) - prev) / (sqftPerHour * t.speed);
    prev = t.upTo;
  }
  return hours;
}

function trafficFor(people, P) {
  const n = people == null ? 0 : people;
  return P.traffic.find(t => n <= t.maxPeople) || P.traffic[P.traffic.length - 1];
}

function priceRange(value, minimum, P) {
  const r = P.roundTo;
  const low = Math.max(minimum, Math.round(value * (1 - P.rangePercent) / r) * r);
  const high = Math.max(minimum, Math.round(value * (1 + P.rangePercent) / r) * r);
  return [low, high];
}

// s = { type, sqft, toilets, kitchens, floor, people, freq, addons: [] }
// Returns null until there is enough to price (facility type + square footage).
function calcEstimate(s, P) {
  P = P || PRICING;
  const type = P.facilityTypes[s.type];
  const sqft = Number(s.sqft);
  if (!type || !(sqft > 0)) return null;

  const floor = P.floorTypes[s.floor] || P.floorTypes.mixed;
  const traffic = trafficFor(s.people, P);
  const freqAssumed = !P.frequencies[s.freq];
  const freqKey = freqAssumed ? '1x' : s.freq;
  const freq = P.frequencies[freqKey];
  const toilets = Math.max(0, Math.round(s.toilets || 0));
  const kit = Math.max(0, Math.round(s.kitchens || 0));

  // Labor time for one visit, in hours; each part is billed at the hourly rate.
  const areaHours = floorAreaHours(sqft, type.sqftPerHour, P.speedTiers) * floor.timeMultiplier * traffic.timeMultiplier;
  const toiletHours = toilets * P.minutesPerToilet / 60;
  const kitchenHours = kit * P.minutesPerKitchen / 60;
  const travelHours = P.travelMinutesPerVisit / 60;
  const hoursPerVisit = areaHours + toiletHours + kitchenHours + travelHours;
  const hrs = h => `${+h.toFixed(2)} hr`;

  const cleaning = areaHours * P.hourlyRate;
  const toiletCost = toiletHours * P.hourlyRate;
  const kitchenCost = kitchenHours * P.hourlyRate;
  const travelCost = travelHours * P.hourlyRate;

  const carpetSqft = sqft * floor.carpetShare;
  const qty = { 'visit': 1, 'sqft-visit': sqft, 'restroom-month': toilets, 'sqft': sqft,
                'carpet-sqft': carpetSqft, 'hard-sqft': sqft - carpetSqft, 'flat': 1 };
  const addons = (s.addons || []).filter(k => P.addOns[k]).map(k => {
    const a = P.addOns[k];
    return { key: k, label: a.label, recurring: a.recurring, per: a.per, amount: a.price * (qty[a.per] || 0) };
  });
  const sum = arr => arr.reduce((t, a) => t + a.amount, 0);
  const perVisitAddons = addons.filter(a => a.per === 'visit' || a.per === 'sqft-visit');
  const monthlyAddons = addons.filter(a => a.per === 'restroom-month');
  const oneTimeAddons = addons.filter(a => !a.recurring);

  const base = { type, floor, traffic, freq, freqKey, freqAssumed, sqft, toilets, kitchens: kit, addons, hoursPerVisit };
  const lines = [];

  if (freq.visitsPerWeek === 0) {
    const visit = cleaning + toiletCost + kitchenCost + travelCost;
    const deep = visit * P.oneTimeMultiplier;
    lines.push([`Deep clean (standard visit $${visit.toFixed(2)} × ${P.oneTimeMultiplier})`, deep]);
    // Recurring add-ons are done once on a one-time job.
    perVisitAddons.concat(monthlyAddons, oneTimeAddons).forEach(a => lines.push([a.label, a.amount]));
    const raw = deep + sum(perVisitAddons) + sum(monthlyAddons) + sum(oneTimeAddons);
    const total = Math.max(raw, P.minimumOneTime);
    if (raw < P.minimumOneTime) lines.push([`One-time minimum ($${P.minimumOneTime})`, P.minimumOneTime - raw]);
    return Object.assign(base, { mode: 'once', total, minApplied: raw < P.minimumOneTime,
      range: priceRange(total, P.minimumOneTime, P), lines });
  }

  const visits = freq.visitsPerWeek * P.weeksPerMonth;
  const listPerVisit = cleaning + toiletCost + kitchenCost + travelCost + sum(perVisitAddons);
  const discounted = listPerVisit * (1 - freq.discount);
  const perVisit = Math.max(discounted, P.minimumPerVisit || 0);
  const visitMinApplied = perVisit > discounted;
  const raw = perVisit * visits + sum(monthlyAddons);
  const monthly = Math.max(raw, P.minimumMonthly);
  const savingsMonthly = Math.max(0, listPerVisit - perVisit) * visits;
  const oneTime = sum(oneTimeAddons);

  lines.push([`${floor.noFloors ? 'Trash & upkeep, no floors' : 'Cleaning'}, ${Math.round(sqft).toLocaleString('en-US')} sq ft, ${hrs(areaHours)} (per visit)`, cleaning]);
  if (toilets) lines.push([`Toilets: ${toilets} × ${P.minutesPerToilet} min, ${hrs(toiletHours)} (per visit)`, toiletCost]);
  if (kit) lines.push([`Kitchens/breakrooms: ${kit} × ${P.minutesPerKitchen} min, ${hrs(kitchenHours)} (per visit)`, kitchenCost]);
  lines.push([`Drive & setup, ${hrs(travelHours)} (per visit)`, travelCost]);
  perVisitAddons.forEach(a => lines.push([`${a.label} (per visit)`, a.amount]));
  if (freq.discount) lines.push([`Volume discount ${Math.round(freq.discount * 100)}% (per visit)`, -listPerVisit * freq.discount]);
  if (visitMinApplied) lines.push([`Per-visit minimum ($${P.minimumPerVisit})`, perVisit - discounted]);
  lines.push([`Per visit × ${+visits.toFixed(2)} visits/month`, perVisit * visits]);
  monthlyAddons.forEach(a => lines.push([`${a.label} (per month)`, a.amount]));
  if (raw < P.minimumMonthly) lines.push([`Monthly minimum ($${P.minimumMonthly})`, P.minimumMonthly - raw]);

  return Object.assign(base, { mode: 'recurring', visits, listPerVisit, perVisit, monthly,
    minApplied: raw < P.minimumMonthly, visitMinApplied, savingsMonthly, range: priceRange(monthly, P.minimumMonthly, P),
    oneTime, oneTimeAddons, oneTimeRange: oneTime > 0 ? priceRange(oneTime, 0, P) : null, lines });
}

if (typeof module !== 'undefined') module.exports = { PRICING, calcEstimate, floorAreaHours };


/* ---------- Page code ---------- */

if (typeof document !== 'undefined') (function () {
  'use strict';
  const P = PRICING;

  // The visitor controls scrolling: the page never moves on its own. The only moves
  // are the "Get an Instant Estimate" (#estimate) links a visitor clicks, which glide there slowly.
  const SCROLL_MS_MIN = 800, SCROLL_MS_MAX = 1600;  // longer trips take longer, within these bounds
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let scrollAnim = 0;
  // Eased scroll that puts el at the top (respecting its CSS scroll-margin-top).
  function glideScroll(el) {
    if (!el) return;
    const root = document.documentElement;
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const target = Math.max(0, Math.min(scrollY + el.getBoundingClientRect().top - margin, root.scrollHeight - innerHeight));
    const start = scrollY, dist = target - start;
    cancelAnimationFrame(scrollAnim);
    if (reduceMotion || Math.abs(dist) < 2) { window.scrollTo(0, target); return; }
    const duration = Math.min(SCROLL_MS_MAX, SCROLL_MS_MIN + Math.abs(dist) * 0.4);
    // Let the person take over: any wheel, touch or key stops the animation where it is.
    const STOPPERS = ['wheel', 'touchstart', 'keydown'];
    let safety = 0;
    const off = () => { clearTimeout(safety); STOPPERS.forEach(t => removeEventListener(t, stop)); };
    const stop = () => { cancelAnimationFrame(scrollAnim); off(); };
    STOPPERS.forEach(t => addEventListener(t, stop, { passive: true }));
    // If frames are paused (e.g. a background tab), still land on the target.
    safety = setTimeout(() => { stop(); window.scrollTo(0, target); }, duration + 300);
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / duration);
      window.scrollTo(0, start + dist * easeInOutCubic(k));
      if (k < 1) scrollAnim = requestAnimationFrame(step); else off();
    };
    scrollAnim = requestAnimationFrame(step);
  }
  document.querySelectorAll('a[href="#estimate"]').forEach(a => a.addEventListener('click', ev => {
    ev.preventDefault();
    glideScroll(document.getElementById('estimate'));
    try { history.replaceState(null, '', location.pathname + location.search + '#estimate'); } catch (e) { /* ignore */ }
  }));
  // Only time slot offered for now. Change this (and the note on the page) when hours expand.
  const SERVICE_HOURS = 'After hours (after 6 pm)';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const moneyRange = r => r[0] === r[1] ? money(r[0]) : `${money(r[0])} to ${money(r[1])}`;
  const num = v => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : null; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const visitsText = v => (Math.round(v * 10) / 10).toString();
  const calc = $('#calc');
  const book = $('#book');
  const summary = $('#summary');

  /* --- build option lists from PRICING so labels stay in one place --- */
  const optHTML = (type, name, value, title, small, extra) =>
    `<label class="opt"><input type="${type}" name="${name}" value="${value}"${extra || ''}>` +
    `<span>${esc(title)}${small ? `<small>${small}</small>` : ''}</span></label>`;

  $('#opts-type').innerHTML = Object.entries(P.facilityTypes)
    .map(([k, t]) => optHTML('radio', 'type', k, t.label, esc(t.hint))).join('');
  $('#opts-floor').innerHTML = Object.entries(P.floorTypes)
    .map(([k, f]) => optHTML('radio', 'floor', k, f.label, f.hint)).join('');
  $('#opts-freq').innerHTML = Object.entries(P.frequencies).map(([k, f]) => {
    const note = f.visitsPerWeek === 0 ? 'Deep clean, single visit'
      : f.discount ? `Save ${Math.round(f.discount * 100)}% per visit` : 'Standard rate';
    return optHTML('radio', 'freq', k, f.label, note);
  }).join('');


  /* --- read / write state --- */
  const checked = name => { const el = $(`input[name="${name}"]:checked`, calc); return el ? el.value : ''; };
  function readState() {
    return {
      type: checked('type'), sqft: num($('#sqft').value), toilets: num($('#toilets').value),
      kitchens: num($('#kitchens').value), floor: checked('floor'), people: num($('#people').value),
      freq: checked('freq'),
      addons: $$('input[name="addon"]:checked', calc).map(i => i.value),
    };
  }

  const PARAMS = { type: 'type', sqft: 'sqft', toilets: 'wc', kitchens: 'kit', floor: 'floor', people: 'ppl', freq: 'freq' };
  function writeURL(s) {
    const q = new URLSearchParams();
    Object.entries(PARAMS).forEach(([k, p]) => { if (s[k] !== '' && s[k] != null) q.set(p, s[k]); });
    if (s.addons.length) q.set('add', s.addons.join(','));
    const qs = q.toString();
    try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) { /* ignore */ }
  }
  function readURL() {
    const q = new URLSearchParams(location.search);
    let any = false;
    const setRadio = (name, v) => { const el = v && $(`input[name="${name}"][value="${CSS.escape(v)}"]`, calc); if (el) { el.checked = true; any = true; } };
    const setNum = (id, v) => { const n = num(v); if (n != null && n >= 0) { $('#' + id).value = n; any = true; } };
    setRadio('type', q.get('type')); setRadio('floor', q.get('floor')); setRadio('freq', q.get('freq'));
    setNum('sqft', q.get('sqft')); setNum('toilets', q.get('wc')); setNum('kitchens', q.get('kit')); setNum('people', q.get('ppl'));
    (q.get('add') || '').split(',').forEach(k => setRadio('addon', k));
    return any;
  }

  /* --- quick-pick square footage --- */
  const BUCKETS = [[0, 2000], [2000, 5000], [5000, 10000], [10000, 20000], [20000, Infinity]];
  function syncQuick() {
    const v = num($('#sqft').value);
    $$('#quick-sqft button').forEach((b, i) => {
      const [lo, hi] = BUCKETS[i];
      b.setAttribute('aria-pressed', String(v != null && v >= lo && v < hi));
    });
  }
  $$('#quick-sqft button').forEach(b => b.addEventListener('click', () => {
    $('#sqft').value = b.dataset.sqft;
    $('#sqft').dispatchEvent(new Event('input', { bubbles: true }));
  }));

  /* --- live summary --- */
  let srTimer;
  function render() {
    const s = readState();
    writeURL(s);
    syncQuick();
    const tr = trafficFor(s.people, P);
    $('#traffic-out').textContent = s.people == null ? '' : `Traffic level: ${tr.label}`;

    const e = calcEstimate(s, P);
    // Step 4 repeats the price that will be sent to the owners.
    $('#book-cta-est').hidden = !e;
    if (e) $('#book-cta-range').textContent = moneyRange(e.range) + (e.mode === 'once' ? ' one-time' : ' / month');
    const label = $('#sum-label'), rangeEl = $('#sum-range'), unit = $('#sum-unit'), body = $('#sum-details');
    summary.classList.toggle('empty', !e);
    if (!e) {
      label.textContent = 'Your estimate';
      rangeEl.textContent = '—';
      unit.textContent = 'Choose a facility type and size to see a price';
      body.innerHTML = '';
      return;
    }
    const rows = [];
    let html = '';
    if (e.mode === 'once') {
      label.textContent = 'Estimated one-time job';
      rangeEl.textContent = moneyRange(e.range);
      unit.textContent = 'one-time';
      rows.push(['Frequency', 'One-time deep clean']);
    } else {
      label.textContent = 'Estimated monthly';
      rangeEl.textContent = moneyRange(e.range);
      unit.textContent = '/ month';
      rows.push(['Per visit', '≈ ' + money(e.perVisit)]);
      rows.push(['Visits per month', visitsText(e.visits)]);
      rows.push(['Frequency', e.freq.label + (e.freqAssumed ? ' (assumed)' : '')]);
    }
    rows.push(['Facility', `${e.type.label}, ${Math.round(e.sqft).toLocaleString('en-US')} sq ft`]);
    if (e.floor.noFloors) rows.push(['Floors', 'Not included']);
    html += `<ul class="sum-rows">${rows.map(r => `<li><span>${esc(r[0])}</span><span>${esc(r[1])}</span></li>`).join('')}</ul>`;

    if (e.addons.length) {
      html += `<p class="sum-sub">Add-ons</p><ul class="sum-addons">${e.addons.map(a =>
        `<li>${esc(a.label)} <em class="tag ${a.recurring ? 'tag-rec' : 'tag-once'}">${a.recurring ? 'Recurring' : 'One-time'}</em></li>`).join('')}</ul>`;
    }
    if (e.mode === 'recurring' && e.oneTimeRange) {
      html += `<p class="sum-onetime">Plus one-time projects: <b>${moneyRange(e.oneTimeRange)}</b></p>`;
    }
    if (e.mode === 'recurring' && e.savingsMonthly > 0 && !e.minApplied && !e.visitMinApplied) {
      html += `<p class="sum-save">${esc(e.freq.label.split(' (')[0])} saves you about <b>${money(e.savingsMonthly)}/month</b> with our ${Math.round(e.freq.discount * 100)}% volume discount.</p>`;
    } else if (e.mode === 'recurring' && e.freqKey === '1x' && !e.freqAssumed) {
      html += `<p class="sum-tip">Tip: 2x/week takes ${Math.round(P.frequencies['2x'].discount * 100)}% off every visit.</p>`;
    }
    if (e.minApplied) {
      html += `<p class="sum-tip">Includes our ${money(e.mode === 'once' ? P.minimumOneTime : P.minimumMonthly)} ${e.mode === 'once' ? 'one-time job' : 'monthly'} minimum.</p>`;
    }
    body.innerHTML = html;

    clearTimeout(srTimer);
    srTimer = setTimeout(() => {
      $('#sum-sr').textContent = `Estimate updated: ${moneyRange(e.range)} ${e.mode === 'once' ? 'one-time' : 'per month'}.`;
    }, 900);
  }
  calc.addEventListener('input', render);
  calc.addEventListener('change', render);
  calc.addEventListener('submit', ev => ev.preventDefault()); // Enter in a calculator field shouldn't do anything

  // Mobile: expand / collapse the bottom bar
  $('#sum-toggle').addEventListener('click', () => {
    const open = summary.classList.toggle('open');
    $('#sum-toggle').setAttribute('aria-expanded', String(open));
    $('#sum-toggle').textContent = open ? 'Hide' : 'Details';
  });

  // Share link
  $('#share-btn').addEventListener('click', () => {
    const url = location.href, status = $('#share-status');
    const done = () => { status.textContent = 'Link copied. Paste it in an email or text.'; setTimeout(() => { status.textContent = ''; }, 4000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => window.prompt('Copy this link:', url));
    else window.prompt('Copy this link:', url);
  });

  /* --- validation --- */
  function setErr(key, msg) {
    const err = $('#err-' + key);
    const field = $('#' + key);
    if (err) err.textContent = msg || '';
    if (field && field.tagName !== 'FIELDSET') {
      if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
    }
    return msg ? key : null;
  }
  const focusTarget = key => {
    const el = $('#' + key);
    if (!el) return null;
    if (el.tagName === 'FIELDSET') return $('input:checked', el) || $('input', el);
    return el;
  };

  function isoLocal(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function parseLocal(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  $('#walk_date').min = isoLocal(tomorrow);
  $('#start_date').min = isoLocal(today);

  const intIn = (v, lo, hi) => v != null && Number.isInteger(v) && v >= lo && v <= hi;
  const CHECKS = {
    'fs-type': () => checked('type') ? '' : 'Please choose the type of facility.',
    sqft: () => { const v = num($('#sqft').value); return v != null && v >= 100 && v <= 1000000 ? '' : 'Enter your cleanable square footage, for example 3500. A rough number is fine.'; },
    toilets: () => intIn(num($('#toilets').value), 0, 500) ? '' : 'Enter the number of toilets (0 or more, whole number).',
    kitchens: () => intIn(num($('#kitchens').value), 0, 100) ? '' : 'Enter the number of kitchens or breakrooms (0 or more, whole number).',
    'fs-floor': () => checked('floor') ? '' : 'Please choose your floors, or no floor cleaning.',
    people: () => intIn(num($('#people').value), 0, 100000) ? '' : 'Enter an approximate number of people per day. A rough guess is fine.',
    'fs-freq': () => checked('freq') ? '' : 'Please choose how often you need cleaning.',
    business: () => $('#business').value.trim() ? '' : 'Enter your business name.',
    contact: () => $('#contact').value.trim() ? '' : 'Enter your name.',
    phone: () => { const d = $('#phone').value.replace(/\D/g, ''); return d.length === 10 || (d.length === 11 && d[0] === '1') ? '' : 'Enter a 10-digit phone number, like (435) 555-0123.'; },
    email: () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#email').value.trim()) ? '' : 'Enter a valid email address, like name@company.com.',
    address: () => $('#address').value.trim().length >= 5 ? '' : 'Enter the facility address.',
    walk_date: () => {
      const d = parseLocal($('#walk_date').value);
      if (!d) return 'Choose a date for your walkthrough.';
      if (d < tomorrow) return 'Please choose a date from tomorrow onward.';
      if (d.getDay() === 0) return 'We don’t do walkthroughs on Sundays. Please pick Monday through Saturday.';
      return '';
    },
    'fs-window': () => $('input[name="walkthrough_window"]:checked', book) ? '' : 'Please choose morning or afternoon.',
    // Optional (under "Add more details"), but a typed date can't be in the past.
    start_date: () => {
      const v = $('#start_date').value;
      if (!v) return '';
      const d = parseLocal(v);
      if (!d) return 'Enter a valid date, or leave it blank.';
      return d < today ? 'The start date can’t be in the past.' : '';
    },
  };
  // Checked top to bottom, in page order.
  const CALC_FIELDS = ['sqft', 'toilets', 'kitchens', 'fs-floor', 'people', 'fs-type', 'fs-freq'];
  const BOOK_FIELDS = ['business', 'contact', 'phone', 'email', 'address', 'walk_date', 'fs-window', 'start_date'];
  // Shows every error at once. Returns how many fields need fixing. The page doesn't move:
  // the message by the button says how many fields need fixing.
  function validate(keys) {
    const bad = keys.map(k => setErr(k, CHECKS[k]())).filter(Boolean);
    // Open "Add more details" if an error is hiding inside it.
    bad.forEach(k => { const d = $('#' + k).closest('details'); if (d) d.open = true; });
    // Focus the first one for keyboard and screen-reader users, without scrolling to it.
    const t = bad.length && focusTarget(bad[0]);
    if (t) t.focus({ preventScroll: true });
    return bad.length;
  }
  // Re-check a field as soon as the person fixes it (only if it was showing an error).
  function recheck(ev) {
    const t = ev.target;
    const key = t.type === 'radio' ? (t.closest('fieldset') || {}).id : t.id;
    const err = key && $('#err-' + key);
    if (err && err.textContent && CHECKS[key]) setErr(key, CHECKS[key]());
  }
  calc.addEventListener('input', recheck); calc.addEventListener('change', recheck);
  book.addEventListener('input', recheck); book.addEventListener('change', recheck);
  // Sunday check as soon as a date is picked
  $('#walk_date').addEventListener('change', () => setErr('walk_date', CHECKS.walk_date()));

  // Show "what's not working" only if they already have a cleaner
  function syncCurrent() {
    const yes = ($('input[name="has_cleaning_company"]:checked', book) || {}).value === 'Yes';
    $('#issues-wrap').hidden = !yes;
  }
  book.addEventListener('change', syncCurrent);

  // Answering a question never moves the page; people scroll to the next step themselves.

  /* --- step 4: the booking fields open only when someone asks to book --- */
  function openBooking() {
    $('#book-fields').hidden = false;
    $('#start-booking').hidden = true;
    $('#book-cta-hint').hidden = true;
    $('#start-booking').setAttribute('aria-expanded', 'true');
    $('#err-start-booking').textContent = '';
  }
  $('#start-booking').addEventListener('click', () => {
    // The estimate has to be complete before it can be sent.
    if (validate(CALC_FIELDS)) {
      $('#err-start-booking').textContent = 'Please finish the estimate questions above first.';
      return;
    }
    openBooking();
    $('#business').focus({ preventScroll: true });
  });

  /* --- submit to Netlify Forms --- */
  function fillHidden(s, e) {
    const set = (name, v) => { book.elements[name].value = v; };
    set('facility_type', e.type.label);
    set('square_feet', Math.round(e.sqft));
    set('toilets', e.toilets);
    set('kitchens_breakrooms', e.kitchens);
    set('floor_type', e.floor.label);
    set('daily_people', s.people);
    set('traffic_level', e.traffic.label);
    set('frequency', e.freq.label);
    set('preferred_time', SERVICE_HOURS);
    if (e.mode === 'once') {
      set('estimate_range', moneyRange(e.range) + ' one-time');
      set('estimate_per_visit', 'n/a (one-time job)');
      set('visits_per_month', '0 (one-time)');
    } else {
      set('estimate_range', moneyRange(e.range) + ' / month');
      set('estimate_per_visit', money(e.perVisit));
      set('visits_per_month', visitsText(e.visits));
    }
    // For the owners only: the labor time this price assumes, to check at the walkthrough.
    set('estimate_hours_per_visit', `${+e.hoursPerVisit.toFixed(2)} hr (at $${P.hourlyRate}/hr, incl. ${P.travelMinutesPerVisit} min drive & setup)`);
    set('estimate_breakdown', e.lines.map(([l, a]) => `${l}: ${a < 0 ? '-' : ''}${money(Math.abs(a))}`).join(' | ') +
      ` | ESTIMATE: ${e.mode === 'once' ? money(e.total) : money(e.monthly) + '/month'}`);
    set('share_link', location.href);
    set('subject', `Walkthrough request: ${$('#business').value.trim()} (${book.elements.estimate_range.value})` +
      ($('#coi').checked ? ' · COI requested' : ''));
  }

  book.addEventListener('submit', ev => {
    ev.preventDefault();
    const btn = $('#submit-btn'), msg = $('#submit-error');
    const bad = validate(CALC_FIELDS.concat(BOOK_FIELDS));
    msg.textContent = bad ? `Please fix the ${bad === 1 ? 'highlighted field' : bad + ' highlighted fields'} above.` : '';
    if (bad) return;
    const s = readState(), e = calcEstimate(s, P);
    fillHidden(s, e);
    // Honeypot: real people never fill this hidden field.
    if (book.elements['bot-field'].value) { showDone(s, e); return; }
    btn.disabled = true; btn.textContent = 'Sending…';
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(book)).toString(),
    }).then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      showDone(s, e);
    }).catch(() => {
      msg.textContent = 'Sorry, your request didn’t go through. Please try again, or call us at (435) 227-5389.';
      btn.disabled = false; btn.textContent = 'Send my estimate & book';
      msg.focus();
    });
  });

  function showDone(s, e) {
    const d = parseLocal($('#walk_date').value);
    const win = $('input[name="walkthrough_window"]:checked', book).value;
    const rows = [
      [e.mode === 'once' ? 'Estimated one-time job' : 'Estimated monthly', moneyRange(e.range) + (e.mode === 'once' ? '' : ' / month')],
    ];
    if (e.mode === 'recurring') rows.push(['Frequency', `${e.freq.label} (${visitsText(e.visits)} visits/month, ≈ ${money(e.perVisit)} per visit)`]);
    rows.push(['Facility', `${e.type.label}, ${Math.round(e.sqft).toLocaleString('en-US')} sq ft`]);
    if (e.floor.noFloors) rows.push(['Floors', 'Not included']);
    if (e.addons.length) rows.push(['Add-ons', e.addons.map(a => a.label).join(', ')]);
    if (e.mode === 'recurring' && e.oneTimeRange) rows.push(['One-time projects', moneyRange(e.oneTimeRange)]);
    rows.push(['Requested walkthrough', `${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${win.toLowerCase()}`]);
    if ($('#coi').checked) rows.push(['Certificate of insurance', 'We’ll email it before your walkthrough']);
    $('#done-rows').innerHTML = rows.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('');
    $('#done-name').textContent = $('#contact').value.trim().split(/\s+/)[0];
    // Swapping the tall calculator for the short confirmation shrinks the page above the
    // visitor. Keep the confirmation on screen where the Send button was, so nothing
    // appears to move (the same thing browsers do when content above you changes).
    const sentAt = Math.max(80, $('#submit-btn').getBoundingClientRect().top - 200);
    $('#est-app').hidden = true;
    $('#done').hidden = false;
    document.body.classList.add('est-done');
    window.scrollTo({ top: scrollY + $('#done').getBoundingClientRect().top - sentAt, behavior: 'instant' });
    $('#done h2').focus({ preventScroll: true });
  }

  // Phones/tablets: show the bottom price bar only while the calculator is on screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => entries.forEach(en => summary.classList.toggle('in-view', en.isIntersecting)))
      .observe($('#est-app'));
  } else summary.classList.add('in-view');

  /* --- quick price at the top of the page --- */
  // Three questions, priced with the same PRICING numbers. The rest is assumed
  // (the note under the button says so) until they fill in the full estimate.
  const ASSUMED = { type: 'office', floor: 'mixed', kitchens: 1 };
  const QUICK_FREQ = '3x';
  $('#q-freqs').innerHTML = Object.entries(P.frequencies).filter(([, f]) => f.visitsPerWeek > 0).map(([k, f]) =>
    `<label><input type="radio" name="q-freq" value="${k}" aria-label="${f.visitsPerWeek} per week"${k === QUICK_FREQ ? ' checked' : ''}><span aria-hidden="true">${f.visitsPerWeek}</span></label>`).join('');
  const quick = $('#quick');
  const quickAnswers = () => ({ sqft: Number($('#q-sqft').value), toilets: Number($('#q-toilets').value), freq: $('input[name="q-freq"]:checked', quick).value });
  let quickTimer;
  function renderQuick(announce) {
    const q = quickAnswers(), e = calcEstimate(Object.assign({ addons: [] }, ASSUMED, q), P);
    const size = q.sqft.toLocaleString('en-US') + ' sq ft';
    $('#q-sqft-out').textContent = size;
    $('#q-sqft').setAttribute('aria-valuetext', size);
    $('#q-toilets-out').textContent = q.toilets;
    $('#q-range').textContent = moneyRange(e.range);
    $('#q-visit').textContent = `About ${money(e.perVisit)} per visit`;
    if (!announce) return;
    clearTimeout(quickTimer);
    quickTimer = setTimeout(() => { $('#q-sr').textContent = `${moneyRange(e.range)} per month`; }, 900);
  }
  quick.addEventListener('input', () => renderQuick(true));
  quick.addEventListener('submit', ev => ev.preventDefault());
  // The button carries these answers into the full estimate. Assumed answers only
  // fill blanks, so anything already chosen down there is kept.
  $('#q-go').addEventListener('click', () => {
    const q = quickAnswers(), now = readState();
    const pick = (name, v) => { $(`input[name="${name}"][value="${v}"]`, calc).checked = true; };
    $('#sqft').value = q.sqft;
    $('#toilets').value = q.toilets;
    pick('freq', q.freq);
    if (!now.type) pick('type', ASSUMED.type);
    if (!now.floor) pick('floor', ASSUMED.floor);
    if (now.kitchens == null) $('#kitchens').value = ASSUMED.kitchens;
    if (!now.type || !now.floor || now.kitchens == null) $('#quick-note').hidden = false;
    ['sqft', 'toilets', 'kitchens', 'fs-type', 'fs-floor', 'fs-freq'].forEach(k => setErr(k, ''));
    render();
  });
  renderQuick();

  /* --- start --- */
  if (readURL()) {
    $('#shared-note').hidden = false;
  }
  render();
})();
