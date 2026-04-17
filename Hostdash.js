
// ===== STATE =====
let bookings = [];
let tasks = [];
let calYear = 2026;
let calMonth = 3; // 0-indexed, April
let editingId = null;

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  // Set default dates
  const today = new Date();
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  document.getElementById('f-checkin').value = fmt(today);
  document.getElementById('f-checkout').value = fmt(tomorrow);
  document.getElementById('f-checkin').addEventListener('change', updateAutoEvents);
  document.getElementById('f-checkout').addEventListener('change', updateAutoEvents);
  document.getElementById('f-name').addEventListener('input', updateAutoEvents);
  updateCalc();

  // Seed demo data
  seedDemoData();
  renderAll();
});

function fmt(d) {
  const dd = typeof d === 'string' ? new Date(d) : d;
  return dd.toISOString().split('T')[0];
}

function fmtNO(d) {
  const dd = typeof d === 'string' ? new Date(d) : d;
  return dd.toLocaleDateString('nb-NO', { day:'2-digit', month:'short', year:'numeric' });
}

function fmtMoney(n) {
  return 'kr ' + Math.round(n).toLocaleString('nb-NO');
}

// ===== SEED =====
function seedDemoData() {
  const seed = [
    { id:1, platform:'Airbnb', name:'Maja Svendsen', phone:'+47 901 23 456', email:'maja@epost.no', guests:2, checkin:'2026-04-20', checkout:'2026-04-25', price:5500, clean:600, commission:15, paid:'ja', notes:'Gluten-fri mat i kjøl' },
    { id:2, platform:'Booking.com', name:'Lars Eriksen', phone:'+47 911 22 333', email:'lars.e@mail.com', guests:3, checkin:'2026-04-28', checkout:'2026-05-03', price:7200, clean:700, commission:12, paid:'nei', notes:'' },
    { id:3, platform:'Direkte', name:'Anna Lindqvist', phone:'+46 70 123 4567', email:'anna.l@gmail.com', guests:1, checkin:'2026-05-10', checkout:'2026-05-12', price:2000, clean:400, commission:0, paid:'depositum', notes:'Kommer sent om kvelden' },
    { id:4, platform:'Airbnb', name:'Kristian Moe', phone:'+47 995 88 776', email:'kmoe@firma.no', guests:4, checkin:'2026-05-18', checkout:'2026-05-25', price:11500, clean:900, commission:15, paid:'ja', notes:'Firmatur, trenger kvittering' },
    { id:5, platform:'Booking.com', name:'Sofie Berg', phone:'+47 456 78 900', email:'sofie@berg.no', guests:2, checkin:'2026-06-01', checkout:'2026-06-07', price:8400, clean:600, commission:12, paid:'nei', notes:'' },
    { id:6, platform:'Direkte', name:'Thomas Haugen', phone:'+47 932 11 444', email:'thomas.h@outlook.com', guests:2, checkin:'2026-06-14', checkout:'2026-06-21', price:9800, clean:700, commission:0, paid:'ja', notes:'Ferie med partner' },
  ];
  bookings = seed;

  // Auto-generate tasks
  tasks = [
    { id:1, icon:'🧹', type:'warn', text:'Vask klar for Maja Svendsen', meta:'25. apr 2026 — etter utsjekk', done:false },
    { id:2, icon:'💳', type:'alert', text:'Ubetalte gjester: Lars Eriksen', meta:'Forfall: 28. apr 2026', done:false },
    { id:3, icon:'🛏', type:'info', text:'Klargjøre sengetøy — Anna Lindqvist', meta:'9. mai 2026 — dagen før innsjekk', done:false },
    { id:4, icon:'✓', type:'ok', text:'Betaling mottatt — Maja Svendsen', meta:'kr 5 500 — Airbnb', done:true },
    { id:5, icon:'✓', type:'ok', text:'Betaling mottatt — Kristian Moe', meta:'kr 11 500 — Airbnb', done:true },
  ];
}

// ===== RENDER ALL =====
function renderAll() {
  renderStats();
  renderUpcoming();
  renderDashTable();
  renderMonthBreakdown();
  renderBookingsTable();
  renderCalendar();
  renderEconomy();
  renderTasks();
}

// ===== STATS =====
function renderStats() {
  const now = new Date();
  const thisMonth = bookings.filter(b => {
    const d = new Date(b.checkin);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const income = thisMonth.reduce((s,b) => s+b.price, 0);
  const costs = thisMonth.reduce((s,b) => s + b.clean + (b.price*b.commission/100), 0);
  const net = income - costs;
  const unpaid = bookings.filter(b => b.paid === 'nei').length;

  document.getElementById('stat-income').textContent = fmtMoney(income);
  document.getElementById('stat-costs').textContent = fmtMoney(costs);
  document.getElementById('stat-net').textContent = fmtMoney(net);
  document.getElementById('stat-count').textContent = bookings.length;
  document.getElementById('stat-unpaid-label').textContent = `Ubetalt: ${unpaid}`;

  // Economy page
  const allIncome = bookings.reduce((s,b) => s+b.price, 0);
  const allComm = bookings.reduce((s,b) => s+(b.price*b.commission/100), 0);
  const allClean = bookings.reduce((s,b) => s+b.clean, 0);
  const allNet = allIncome - allComm - allClean;
  document.getElementById('econ-total-income').textContent = fmtMoney(allIncome);
  document.getElementById('econ-total-comm').textContent = fmtMoney(allComm);
  document.getElementById('econ-total-clean').textContent = fmtMoney(allClean);
  document.getElementById('econ-total-net').textContent = fmtMoney(allNet);

  document.getElementById('badge-bookings').textContent = bookings.length;
  const pendingTasks = tasks.filter(t => !t.done).length;
  document.getElementById('badge-tasks').textContent = pendingTasks;
}

// ===== UPCOMING =====
function renderUpcoming() {
  const today = new Date(); today.setHours(0,0,0,0);
  const upcoming = bookings
    .filter(b => new Date(b.checkin) >= today)
    .sort((a,b) => new Date(a.checkin) - new Date(b.checkin))
    .slice(0, 5);

  const strip = document.getElementById('upcoming-strip');
  if (!upcoming.length) {
    strip.innerHTML = '<div style="color:var(--ink3);font-size:13px;padding:14px 0;">Ingen kommende bookinger ennå.</div>';
    return;
  }
  strip.innerHTML = upcoming.map(b => {
    const days = Math.round((new Date(b.checkin)-today)/(1000*60*60*24));
    const nights = Math.round((new Date(b.checkout)-new Date(b.checkin))/(1000*60*60*24));
    return `<div class="upcoming-card" onclick="openDetailPanel(${b.id})">
      <div class="upcoming-card-days">${days === 0 ? 'I dag' : days}</div>
      <div class="upcoming-card-label">${days === 0 ? '' : 'dager til innsjekk'}</div>
      <div class="upcoming-card-name">${b.name}</div>
      <div class="upcoming-card-meta">${nights} netter · ${b.guests} gjester</div>
    </div>`;
  }).join('');
}

// ===== DASHBOARD TABLE =====
function renderDashTable() {
  const tbody = document.getElementById('dash-booking-tbody');
  const recent = [...bookings].sort((a,b) => new Date(b.checkin)-new Date(a.checkin)).slice(0,5);
  tbody.innerHTML = recent.map(b => {
    const net = b.price - b.clean - (b.price*b.commission/100);
    return `<tr onclick="openDetailPanel(${b.id})">
      <td><strong>${b.name}</strong></td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;">${fmtNO(b.checkin)}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;">${fmtNO(b.checkout)}</td>
      <td>${paidBadge(b.paid)}</td>
      <td style="font-family:'DM Mono',monospace;font-size:13px;color:var(--accent);">${fmtMoney(net)}</td>
    </tr>`;
  }).join('');
}

// ===== MONTH BREAKDOWN =====
function renderMonthBreakdown() {
  const now = new Date();
  const month = bookings.filter(b => {
    const d = new Date(b.checkin);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const income = month.reduce((s,b) => s+b.price, 0);
  const comm = month.reduce((s,b) => s+(b.price*b.commission/100), 0);
  const clean = month.reduce((s,b) => s+b.clean, 0);
  const net = income - comm - clean;

  document.getElementById('month-breakdown').innerHTML = `
    <div class="month-row"><span class="month-row-label">Bookingsinntekt</span><span class="month-row-value pos">${fmtMoney(income)}</span></div>
    <div class="month-row"><span class="month-row-label">Provisjon til plattform</span><span class="month-row-value neg">– ${fmtMoney(comm)}</span></div>
    <div class="month-row"><span class="month-row-label">Rengjøring</span><span class="month-row-value neg">– ${fmtMoney(clean)}</span></div>
    <div class="month-row total"><span class="month-row-label">Netto fortjeneste</span><span class="month-row-value pos">${fmtMoney(net)}</span></div>
  `;
}

// ===== BOOKINGS TABLE =====
function renderBookingsTable() {
  const tbody = document.getElementById('bookings-tbody');
  tbody.innerHTML = bookings.map(b => {
    const net = b.price - b.clean - (b.price*b.commission/100);
    const nights = Math.round((new Date(b.checkout)-new Date(b.checkin))/(1000*60*60*24));
    return `<tr onclick="openDetailPanel(${b.id})">
      <td><strong>${b.name}</strong><br><span style="font-size:11px;color:var(--ink3);">${b.guests} gjest${b.guests>1?'er':''} · ${nights} netter</span></td>
      <td>${platformBadge(b.platform)}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;">${fmtNO(b.checkin)}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;">${fmtNO(b.checkout)}</td>
      <td>${b.guests}</td>
      <td>${paidBadge(b.paid)}</td>
      <td style="font-family:'DM Mono',monospace;color:var(--accent);">${fmtMoney(net)}</td>
      <td><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();deleteBooking(${b.id})" style="color:var(--red);">Slett</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--ink3);padding:28px;">Ingen bookinger ennå — legg til din første!</td></tr>';
}

// ===== CALENDAR =====
function renderCalendar() {
  const monthNames = ['Januar','Februar','Mars','April','Mai','Juni','Juli','August','September','Oktober','November','Desember'];
  document.getElementById('cal-month-title').textContent = `${monthNames[calMonth]} ${calYear}`;

  const firstDay = new Date(calYear, calMonth, 1);
  const lastDay = new Date(calYear, calMonth+1, 0);
  let startDow = firstDay.getDay(); // 0=Sun
  startDow = startDow === 0 ? 6 : startDow - 1; // Monday-first

  const today = new Date(); today.setHours(0,0,0,0);

  // Build events map
  const eventMap = {};
  bookings.forEach(b => {
    const checkin = new Date(b.checkin);
    const checkout = new Date(b.checkout);
    const washDate = new Date(checkout); washDate.setDate(washDate.getDate());
    const prepDate = new Date(checkin); prepDate.setDate(prepDate.getDate()-1);

    // Stay days
    const cur = new Date(checkin);
    while (cur <= checkout) {
      const k = fmt(cur);
      if (!eventMap[k]) eventMap[k] = [];
      if (cur.getTime() === checkin.getTime()) {
        eventMap[k].push({ type:'stay', label:`Inn: ${b.name.split(' ')[0]}`, color:'ev-stay' });
      } else if (cur.getTime() === checkout.getTime()) {
        eventMap[k].push({ type:'stay', label:`Ut: ${b.name.split(' ')[0]}`, color:'ev-stay' });
      } else {
        eventMap[k].push({ type:'stay', label:b.name.split(' ')[0], color:'ev-stay' });
      }
      cur.setDate(cur.getDate()+1);
    }

    // Wash
    const wk = fmt(washDate);
    if (!eventMap[wk]) eventMap[wk] = [];
    eventMap[wk].push({ type:'wash', label:`Vask`, color:'ev-wash' });

    // Prep
    const pk = fmt(prepDate);
    if (!eventMap[pk]) eventMap[pk] = [];
    eventMap[pk].push({ type:'prep', label:`Klar`, color:'ev-pay' });
  });

  let html = '';
  // Empty cells before first
  for (let i=0; i<startDow; i++) html += '<div class="cal-day empty"></div>';

  for (let d=1; d<=lastDay.getDate(); d++) {
    const dateObj = new Date(calYear, calMonth, d);
    const isToday = dateObj.getTime() === today.getTime();
    const k = fmt(dateObj);
    const evs = eventMap[k] || [];
    const evHtml = evs.slice(0,2).map(e => `<div class="cal-event ${e.color}">${e.label}</div>`).join('');
    const more = evs.length > 2 ? `<div class="cal-event" style="background:var(--bg3);color:var(--ink3);">+${evs.length-2}</div>` : '';
    html += `<div class="cal-day${isToday?' today':''}">
      <div class="cal-day-num">${d}</div>
      ${evHtml}${more}
    </div>`;
  }

  document.getElementById('cal-days').innerHTML = html;

  // Event list sidebar
  const evList = document.getElementById('cal-event-list');
  const allEvs = [];
  for (let d=1; d<=lastDay.getDate(); d++) {
    const k = fmt(new Date(calYear, calMonth, d));
    if (eventMap[k]) {
      eventMap[k].forEach(e => allEvs.push({ date:k, ...e }));
    }
  }
  if (!allEvs.length) {
    evList.innerHTML = '<div style="padding:20px;color:var(--ink3);font-size:13px;">Ingen hendelser denne måneden.</div>';
    return;
  }
  const seen = new Set();
  evList.innerHTML = allEvs.filter(e => {
    const k2 = e.date+e.label;
    if (seen.has(k2)) return false;
    seen.add(k2); return true;
  }).map(e => {
    const color = e.color === 'ev-stay' ? 'var(--accent)' : e.color === 'ev-wash' ? 'var(--blue)' : 'var(--gold)';
    return `<div style="display:flex;align-items:center;gap:10px;padding:10px 20px;border-bottom:1px solid var(--border);font-size:13px;">
      <div style="width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0"></div>
      <div style="flex:1"><strong>${e.label}</strong></div>
      <div style="font-family:'DM Mono',monospace;font-size:11px;color:var(--ink3);">${fmtNO(e.date)}</div>
    </div>`;
  }).join('');
}

function calNav(dir) {
  calMonth += dir;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  if (calMonth < 0)  { calMonth = 11; calYear--; }
  renderCalendar();
}

// ===== ECONOMY =====
function renderEconomy() {
  // Per booking
  const tbody = document.getElementById('econ-tbody');
  tbody.innerHTML = bookings.map(b => {
    const comm = Math.round(b.price*b.commission/100);
    const net = b.price - comm - b.clean;
    return `<tr onclick="openDetailPanel(${b.id})">
      <td>${b.name.split(' ')[0]}</td>
      <td style="font-family:'DM Mono',monospace;">${fmtMoney(b.price)}</td>
      <td style="font-family:'DM Mono',monospace;color:var(--accent2);">– ${fmtMoney(comm)}</td>
      <td style="font-family:'DM Mono',monospace;color:var(--blue);">– ${fmtMoney(b.clean)}</td>
      <td style="font-family:'DM Mono',monospace;color:var(--accent);font-weight:700;">${fmtMoney(net)}</td>
      <td>${paidBadge(b.paid)}</td>
    </tr>`;
  }).join('');

  // Unpaid
  const unpaid = bookings.filter(b => b.paid === 'nei');
  const utbody = document.getElementById('unpaid-tbody');
  utbody.innerHTML = unpaid.length ? unpaid.map(b => `<tr>
    <td><strong>${b.name}</strong></td>
    <td>${fmtNO(b.checkin)}</td>
    <td>${fmtNO(b.checkout)}</td>
    <td style="font-family:'DM Mono',monospace;font-weight:700;color:var(--red);">${fmtMoney(b.price)}</td>
    <td>${platformBadge(b.platform)}</td>
    <td><button class="btn btn-ghost btn-sm" onclick="markPaid(${b.id})">Merk betalt</button></td>
  </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--ink3);padding:20px;">Alle bookinger er betalt! ✓</td></tr>';

  // Bar chart
  const months = ['Jan','Feb','Mar','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Des'];
  const data = {};
  bookings.forEach(b => {
    const m = new Date(b.checkin).getMonth();
    if (!data[m]) data[m] = { income:0, cost:0 };
    data[m].income += b.price;
    data[m].cost += b.clean + (b.price*b.commission/100);
  });

  const present = Object.keys(data).map(Number).sort((a,b)=>a-b);
  if (!present.length) return;
  const maxVal = Math.max(...present.map(m => data[m].income));
  const bars = document.getElementById('econ-bars');
  const labels = document.getElementById('econ-bar-labels');

  bars.innerHTML = present.map(m => {
    const inc = data[m].income;
    const cost = data[m].cost;
    const net = inc - cost;
    const h = 140;
    const ih = Math.round((inc/maxVal)*h);
    const ch = Math.round((cost/maxVal)*h);
    const nh = Math.round((Math.max(0,net)/maxVal)*h);
    return `<div class="econ-bar-group" title="${months[m]}: ${fmtMoney(inc)} / Kost: ${fmtMoney(cost)} / Netto: ${fmtMoney(net)}">
      <div class="econ-bar income" style="height:${ih}px"></div>
      <div class="econ-bar cost" style="height:${ch}px"></div>
      <div class="econ-bar net" style="height:${nh}px"></div>
    </div>`;
  }).join('');
  labels.innerHTML = present.map(m => `<div class="econ-label">${months[m]}</div>`).join('');
}

// ===== TASKS =====
function renderTasks() {
  const pending = tasks.filter(t => !t.done);
  const done = tasks.filter(t => t.done);

  document.getElementById('tasks-count-badge').textContent = pending.length;
  document.getElementById('badge-tasks').textContent = pending.length;

  const renderTask = (t, listId) => `
    <div class="task-item">
      <div class="task-icon ${t.type}">${t.icon}</div>
      <div class="task-text">
        <div class="task-name">${t.text}</div>
        <div class="task-meta">${t.meta}</div>
      </div>
      ${!t.done ? `<div class="task-check" onclick="toggleTask(${t.id})" title="Merk som ferdig"></div>` : `<div class="task-check done" title="Fullført">✓</div>`}
    </div>`;

  document.getElementById('tasks-list').innerHTML = pending.map(t => renderTask(t)).join('') ||
    '<div style="padding:24px;text-align:center;color:var(--ink3);font-size:13px;">Ingen aktive oppgaver! 🎉</div>';
  document.getElementById('tasks-done-list').innerHTML = done.map(t => renderTask(t)).join('') ||
    '<div style="padding:24px;text-align:center;color:var(--ink3);font-size:13px;">Ingen fullførte ennå.</div>';
}

function toggleTask(id) {
  const t = tasks.find(t => t.id===id);
  if (t) { t.done = !t.done; renderTasks(); renderStats(); }
}

// ===== DETAIL PANEL =====
function openDetailPanel(id) {
  const b = bookings.find(b => b.id===id);
  if (!b) return;
  const nights = Math.round((new Date(b.checkout)-new Date(b.checkin))/(1000*60*60*24));
  const comm = Math.round(b.price*b.commission/100);
  const net = b.price - comm - b.clean;

  document.getElementById('dp-name').textContent = b.name;
  document.getElementById('dp-dates').textContent = `${fmtNO(b.checkin)} → ${fmtNO(b.checkout)} (${nights} netter)`;

  const washDate = new Date(b.checkout);
  const prepDate = new Date(b.checkin); prepDate.setDate(prepDate.getDate()-1);

  document.getElementById('detail-body').innerHTML = `
    <div class="detail-section">
      <div class="detail-section-label">Booking</div>
      <div class="detail-row"><span class="detail-row-label">Plattform</span><span>${platformBadge(b.platform)}</span></div>
      <div class="detail-row"><span class="detail-row-label">Antall gjester</span><span class="detail-row-value">${b.guests}</span></div>
      <div class="detail-row"><span class="detail-row-label">Telefon</span><span class="detail-row-value">${b.phone||'—'}</span></div>
      <div class="detail-row"><span class="detail-row-label">E-post</span><span class="detail-row-value">${b.email||'—'}</span></div>
      <div class="detail-row"><span class="detail-row-label">Betaling</span><span>${paidBadge(b.paid)}</span></div>
    </div>

    <div class="detail-section">
      <div class="detail-section-label">Økonomi</div>
      <div class="detail-row"><span class="detail-row-label">Pris</span><span class="detail-row-value monospace">${fmtMoney(b.price)}</span></div>
      <div class="detail-row"><span class="detail-row-label">Provisjon (${b.commission}%)</span><span class="detail-row-value orange monospace">– ${fmtMoney(comm)}</span></div>
      <div class="detail-row"><span class="detail-row-label">Rengjøring</span><span class="detail-row-value red monospace">– ${fmtMoney(b.clean)}</span></div>
      <div class="detail-row"><span class="detail-row-label" style="font-weight:700;">Netto</span><span class="detail-row-value green monospace" style="font-size:15px;">${fmtMoney(net)}</span></div>
    </div>

    <div class="detail-section">
      <div class="detail-section-label">Automatiske hendelser</div>
      <div class="detail-events">
        <div class="detail-event ev-stay" style="background:var(--accent-l);">
          <div class="event-dot" style="background:var(--accent)"></div>
          <div class="event-text">Innsjekk: ${b.name.split(' ')[0]}</div>
          <div class="event-date">${fmtNO(b.checkin)}</div>
        </div>
        <div class="detail-event" style="background:var(--accent-l);">
          <div class="event-dot" style="background:var(--accent)"></div>
          <div class="event-text">Utsjekk: ${b.name.split(' ')[0]}</div>
          <div class="event-date">${fmtNO(b.checkout)}</div>
        </div>
        <div class="detail-event" style="background:var(--blue-l);">
          <div class="event-dot" style="background:var(--blue)"></div>
          <div class="event-text">Vask etter utsjekk</div>
          <div class="event-date">${fmtNO(washDate)}</div>
        </div>
        <div class="detail-event" style="background:var(--gold-l);">
          <div class="event-dot" style="background:var(--gold)"></div>
          <div class="event-text">Klargjøring / sengetøy</div>
          <div class="event-date">${fmtNO(prepDate)}</div>
        </div>
        ${b.paid === 'nei' ? `<div class="detail-event" style="background:var(--red-l);">
          <div class="event-dot" style="background:var(--red)"></div>
          <div class="event-text">Betalingspåminnelse !</div>
          <div class="event-date">${fmtNO(b.checkin)}</div>
        </div>` : ''}
      </div>
    </div>

    ${b.notes ? `<div class="detail-section">
      <div class="detail-section-label">Notater</div>
      <div style="font-size:13px;color:var(--ink2);line-height:1.6;background:var(--bg);padding:12px 14px;border-radius:var(--r-sm);">${b.notes}</div>
    </div>` : ''}

    <div style="display:flex;gap:8px;margin-top:8px;">
      <button class="btn btn-ghost btn-sm" style="flex:1" onclick="editBooking(${b.id})">Rediger</button>
      ${b.paid === 'nei' ? `<button class="btn btn-primary btn-sm" style="flex:1" onclick="markPaid(${b.id})">Merk betalt</button>` : ''}
    </div>
  `;

  document.getElementById('detail-panel').classList.add('open');
}

function closeDetailPanel() {
  document.getElementById('detail-panel').classList.remove('open');
}

// ===== BOOKING MODAL =====
function openNewBooking() {
  editingId = null;
  document.getElementById('modal-title').textContent = 'Ny booking';
  const today = new Date();
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate()+1);
  document.getElementById('f-platform').value = 'Airbnb';
  document.getElementById('f-name').value = '';
  document.getElementById('f-phone').value = '';
  document.getElementById('f-email').value = '';
  document.getElementById('f-guests').value = '2';
  document.getElementById('f-checkin').value = fmt(today);
  document.getElementById('f-checkout').value = fmt(tomorrow);
  document.getElementById('f-price').value = '0';
  document.getElementById('f-clean').value = '500';
  document.getElementById('f-commission').value = '15';
  document.getElementById('f-paid').value = 'nei';
  document.getElementById('f-notes').value = '';
  updateCalc();
  document.getElementById('booking-modal').classList.add('open');
}

function editBooking(id) {
  const b = bookings.find(b => b.id===id);
  if (!b) return;
  editingId = id;
  document.getElementById('modal-title').textContent = `Rediger — ${b.name}`;
  document.getElementById('f-platform').value = b.platform;
  document.getElementById('f-name').value = b.name;
  document.getElementById('f-phone').value = b.phone;
  document.getElementById('f-email').value = b.email;
  document.getElementById('f-guests').value = b.guests;
  document.getElementById('f-checkin').value = b.checkin;
  document.getElementById('f-checkout').value = b.checkout;
  document.getElementById('f-price').value = b.price;
  document.getElementById('f-clean').value = b.clean;
  document.getElementById('f-commission').value = b.commission;
  document.getElementById('f-paid').value = b.paid;
  document.getElementById('f-notes').value = b.notes;
  updateCalc();
  closeDetailPanel();
  document.getElementById('booking-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('booking-modal').classList.remove('open');
}

function updateCalc() {
  const price = parseFloat(document.getElementById('f-price').value)||0;
  const clean = parseFloat(document.getElementById('f-clean').value)||0;
  const pct = parseFloat(document.getElementById('f-commission').value)||0;
  const comm = Math.round(price*pct/100);
  const net = price - comm - clean;
  document.getElementById('calc-income').textContent = fmtMoney(price);
  document.getElementById('calc-comm').textContent = `– ${fmtMoney(comm)}`;
  document.getElementById('calc-clean').textContent = `– ${fmtMoney(clean)}`;
  document.getElementById('calc-net').textContent = fmtMoney(net);
  document.getElementById('calc-net').className = 'calc-item-value ' + (net >= 0 ? 'net' : 'neg');
  updateAutoEvents();
}

function updateAutoEvents() {
  const name = document.getElementById('f-name').value || 'Gjest';
  const checkin = document.getElementById('f-checkin').value;
  const checkout = document.getElementById('f-checkout').value;
  if (!checkin || !checkout) return;
  const washDate = new Date(checkout);
  const prepDate = new Date(checkin); prepDate.setDate(prepDate.getDate()-1);
  const first = name.split(' ')[0];
  const events = [
    { color: 'var(--accent)', label: `Innsjekk: ${first}`, date: fmtNO(checkin) },
    { color: 'var(--accent)', label: `Utsjekk: ${first}`, date: fmtNO(checkout) },
    { color: 'var(--blue)', label: 'Vaskeoppdrag etter utsjekk', date: fmtNO(washDate) },
    { color: 'var(--gold)', label: 'Klargjøring & sengetøy', date: fmtNO(prepDate) },
    { color: 'var(--accent2)', label: 'Betalingspost i økonomi', date: 'automatisk' },
  ];
  document.getElementById('auto-event-list').innerHTML = events.map(e =>
    `<div class="auto-event-item">
      <div class="auto-event-dot" style="background:${e.color}"></div>
      <span style="flex:1">${e.label}</span>
      <span style="font-size:11px;font-family:'DM Mono',monospace;opacity:0.7;">${e.date}</span>
    </div>`
  ).join('');
}

function saveBooking() {
  const name = document.getElementById('f-name').value.trim();
  const checkin = document.getElementById('f-checkin').value;
  const checkout = document.getElementById('f-checkout').value;
  if (!name) { toast('Fyll inn navn på gjest', 'warning'); return; }
  if (!checkin || !checkout) { toast('Fyll inn datoer', 'warning'); return; }
  if (new Date(checkout) <= new Date(checkin)) { toast('Utsjekk må være etter innsjekk', 'warning'); return; }

  const booking = {
    id: editingId || Date.now(),
    platform: document.getElementById('f-platform').value,
    name,
    phone: document.getElementById('f-phone').value,
    email: document.getElementById('f-email').value,
    guests: parseInt(document.getElementById('f-guests').value)||1,
    checkin,
    checkout,
    price: parseFloat(document.getElementById('f-price').value)||0,
    clean: parseFloat(document.getElementById('f-clean').value)||0,
    commission: parseFloat(document.getElementById('f-commission').value)||0,
    paid: document.getElementById('f-paid').value,
    notes: document.getElementById('f-notes').value,
  };

  if (editingId) {
    const i = bookings.findIndex(b => b.id===editingId);
    if (i > -1) bookings[i] = booking;
    toast(`${name} — booking oppdatert`, 'success');
  } else {
    bookings.push(booking);
    // Auto-generate task for wash
    tasks.push({
      id: Date.now(),
      icon: '🧹',
      type: 'warn',
      text: `Vask klar for ${name}`,
      meta: `${fmtNO(checkout)} — etter utsjekk`,
      done: false
    });
    if (booking.paid === 'nei') {
      tasks.push({
        id: Date.now()+1,
        icon: '💳',
        type: 'alert',
        text: `Ubetalte gjester: ${name}`,
        meta: `Forfall: ${fmtNO(checkin)}`,
        done: false
      });
    }
    toast(`✦ Booking opprettet + hendelser lagt til`, 'success');
  }

  closeModal();
  renderAll();
}

function deleteBooking(id) {
  if (!confirm('Slett denne bookingen?')) return;
  bookings = bookings.filter(b => b.id !== id);
  renderAll();
  toast('Booking slettet');
}

function markPaid(id) {
  const b = bookings.find(b => b.id===id);
  if (b) {
    b.paid = 'ja';
    // Remove matching unpaid task
    tasks = tasks.filter(t => !(t.type==='alert' && t.text.includes(b.name.split(' ')[0])));
    renderAll();
    toast(`${b.name} — mottatt betaling ✓`, 'success');
  }
}

// ===== PAGE NAV =====
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${id}`).classList.add('active');
  const navMap = { dashboard:'Dashboard', bookings:'Bookinger', calendar:'Kalender', economy:'Økonomi', tasks:'Oppgaver' };
  document.getElementById('page-title').textContent = navMap[id] || id;
  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.onclick && n.onclick.toString().includes(`'${id}'`)) n.classList.add('active');
  });
  closeDetailPanel();
}

// ===== HELPERS =====
function platformBadge(p) {
  const cls = p === 'Airbnb' ? 'plat-airbnb' : p === 'Booking.com' ? 'plat-booking' : 'plat-direct';
  return `<span class="platform ${cls}">${p}</span>`;
}
function paidBadge(p) {
  if (p === 'ja') return `<span class="badge badge-green">Betalt</span>`;
  if (p === 'nei') return `<span class="badge badge-red">Ubetalt</span>`;
  return `<span class="badge badge-gold">Depositum</span>`;
}

// ===== TOAST =====
function toast(msg, type='') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast${type?' '+type:''}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.style.opacity='0'; el.style.transform='translateY(8px)'; el.style.transition='all 0.3s'; setTimeout(()=>el.remove(),300); }, 3200);
}

// Close modal on overlay click
document.getElementById('booking-modal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});
