// Variables used by Scriptable.
// icon-color: green; icon-glyph: wallet;

function model() {
  const categories = {
    expense: {
      food: ["Ăn uống", "food", "#eb6665"], transport: ["Di chuyển", "car", "#3589e4"],
      home: ["Nhà ở", "home", "#dfaa24"], shopping: ["Mua sắm", "bag", "#ac65db"],
      health: ["Sức khỏe", "heart", "#159480"], education: ["Học tập", "book", "#697bd3"],
      leisure: ["Giải trí", "star", "#ca728b"], other: ["Khác", "more", "#82909b"],
    },
    income: {
      salary: ["Lương", "up"], bonus: ["Thưởng", "star"], freelance: ["Việc làm thêm", "wallet"],
      gift: ["Quà tặng", "gift"], other: ["Khác", "more"],
    },
  };
  const maxAmount = 100_000_000_000;
  const maxRows = 20_000;
  const maxBackup = 24_000_000;
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const validMonth = (value) => typeof value === "string" && /^(19\d\d|2\d{3})-(0[1-9]|1[0-2])$/.test(value);
  const validDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !validMonth(value.slice(0, 7))) return false;
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  const isAmount = (value) => Number.isSafeInteger(value) && value > 0 && value <= maxAmount;
  function invalid() { throw new Error("Bản sao lưu không đúng định dạng hoặc có dữ liệu không hợp lệ."); }
  function validate(input) {
    if (!object(input) || input.version !== 1 || !Array.isArray(input.items)
        || input.items.length > maxRows || !object(input.budgets)) invalid();
    const ids = new Set();
    const items = input.items.map((item) => {
      if (!object(item) || typeof item.id !== "string" || !/^[a-zA-Z0-9-]{1,80}$/.test(item.id)
          || ids.has(item.id) || typeof item.type !== "string" || !own(categories, item.type)
          || typeof item.category !== "string" || !own(categories[item.type], item.category)
          || !isAmount(item.amount) || !validDate(item.date) || typeof item.note !== "string"
          || item.note.length > 200) invalid();
      ids.add(item.id);
      const { id, type, category, amount, date, note } = item;
      return { id, type, category, amount, date, note };
    });
    const budgets = {};
    for (const [month, limits] of Object.entries(input.budgets)) {
      if (!validMonth(month) || !object(limits)) invalid();
      budgets[month] = {};
      for (const [key, amount] of Object.entries(limits)) {
        if ((key !== "total" && !own(categories.expense, key)) || !isAmount(amount)) invalid();
        budgets[month][key] = amount;
      }
    }
    return { version: 1, items, budgets };
  }
  function parseBackup(raw) {
    if (typeof raw !== "string" || raw.length > maxBackup) invalid();
    let parsed;
    try { parsed = JSON.parse(raw); } catch (_) { invalid(); }
    return validate(parsed);
  }
  function localDate(date = new Date()) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-");
  }
  return { categories, maxAmount, maxRows, maxBackup, isAmount, validDate, validMonth, validate, parseBackup, localDate };
}

const css = `
:root{color-scheme:light;--bg:#f1f8f5;--paper:#fbfdfc;--ink:#092f23;--muted:#48645a;--dark:#064632;--mint:#d6f2e2;--active:#c1efd4;--line:#cedfd9;--red:#b71d32;--green:#087146;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg)}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 75% 0%,#e3f3ee,transparent 430px),var(--bg);min-height:100vh}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:transparent}
button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:2px solid #13875b;outline-offset:3px}
[hidden]{display:none!important}
svg{width:21px;height:21px;vertical-align:middle;flex:none}
.shell{max-width:520px;margin:auto;padding:max(18px,env(safe-area-inset-top)) 12px calc(153px + env(safe-area-inset-bottom))}
header{display:flex;justify-content:space-between;align-items:flex-start;padding:0 10px}
h1,h2,h3,p{margin:0}
h1{font-size:35px;line-height:1.12;letter-spacing:-1.7px;font-weight:800}
.subtitle{display:flex;gap:7px;align-items:center;margin-top:6px;font-size:14px}
.subtitle svg{width:15px;height:17px}
.icon-button{display:grid;place-items:center;min-width:44px;min-height:44px;border-radius:14px;background:var(--mint)}
.month{display:grid;grid-template-columns:44px 1fr 44px;gap:14px;margin:14px 8px 14px}
.month-picker{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--mint);border-radius:14px;text-align:center;font-size:17px;font-weight:750}
.month-picker svg{width:17px;height:17px;transform:rotate(90deg)}
.hero{border-radius:20px;background:radial-gradient(ellipse at 15% 95%,#08573e,transparent 70%),#053c2c;color:#fff;padding:17px 16px;text-align:center}
.hero h2{font-size:18px}
.balance{display:block;font-size:clamp(25px,8vw,42px);letter-spacing:-1px;overflow-wrap:anywhere;margin:5px 0 15px;font-variant-numeric:tabular-nums}
.totals{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #75aa95;padding-top:13px;text-align:left}
.stat{display:flex;align-items:center;gap:8px;min-width:0}
.stat+ .stat{border-left:1px solid #75aa95;padding-left:10px}
.stat small,.stat strong{display:block}
.stat strong{font-size:clamp(12px,3.6vw,17px);overflow-wrap:anywhere;margin-top:3px}
.stat small{font-size:13px}
.stat .glyph{background:#b8f5de;color:#064632}
.panel{background:var(--paper);border:1px solid var(--line);border-radius:18px;margin-top:15px;padding:12px}
.panel h2,.section-title{font-size:21px;letter-spacing:-.5px;line-height:1.2}
.section-title{margin:19px 10px 8px}
.page-title{margin:0 9px 12px;font-size:24px;letter-spacing:-.6px}
.glyph{width:36px;height:36px;border-radius:12px;background:linear-gradient(120deg,#dff6eb,#ccefd9);display:grid;place-items:center;color:#075331;flex:none}
.glyph svg{width:20px;height:20px}
.breakdown{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:8px;align-items:center;margin-top:9px;font-size:13px}
.breakdown b{display:block;margin-bottom:4px}
.bar{height:9px;border-radius:20px;background:#e1ebe7;overflow:hidden}
.bar span{display:block;height:100%;border-radius:20px;background:#078452}
.tx-list{padding:0 10px}
.tx,.action-row,.limit-row{display:flex;gap:11px;align-items:center;width:100%;min-height:56px;text-align:left;padding:8px 0}
.tx+.tx,.action-row+.action-row,.limit-row+.limit-row{border-top:1px solid #e0ebe6}
.tx-text,.limit-text{flex:1;min-width:0}
.tx-text strong,.tx-text small,.limit-text small{display:block;overflow-wrap:anywhere}
.tx-text small,.limit-text small{font-size:13px;color:var(--muted);margin-top:3px}
.amount{color:var(--red);font-size:clamp(12px,3.9vw,16px);font-weight:750;max-width:45%;overflow-wrap:anywhere;text-align:right}
.income{color:var(--green)}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.filter,.type-choice{min-height:44px;background:#e0f1ea;border-radius:13px;padding:0 12px;font-weight:650}
.filter[aria-pressed=true],.type-choice[aria-pressed=true],.primary{background:var(--dark);color:#fff}
.search{flex:1;min-width:130px;position:relative}
.search svg{position:absolute;left:9px;top:12px}
.search input{padding-left:36px}
.empty{padding:13px 2px;color:var(--muted);font-size:14px;line-height:1.5}
input,select,textarea{width:100%;min-height:44px;border:1px solid #a6c3b8;border-radius:12px;background:#f6faf8;padding:9px 11px;font-size:16px}
textarea{min-height:71px;resize:vertical}
label{display:block;font-weight:700;margin:0 0 6px;font-size:14px}
.primary,.secondary,.danger{min-height:44px;padding:8px 13px;border-radius:12px;font-weight:700}
.secondary{background:var(--mint)}
.danger{color:var(--red);background:#fdecef}
.budget-form{display:flex;gap:8px}
.budget-form input{min-width:0}
.usage{display:flex;justify-content:space-between;gap:7px;margin:13px 0 7px;font-size:13px}
.limit-meter{width:28%;text-align:right;font-size:13px}
.limit-meter .bar{margin-bottom:3px}
.over{color:var(--red)}
.over .bar span{background:var(--red)}
.action-row svg:last-child{margin-left:auto}
.dock{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,520px);padding:7px 12px max(9px,env(safe-area-inset-bottom));background:var(--bg);z-index:1}
nav{display:grid;grid-template-columns:repeat(3,1fr);background:#e2f3ed;border-radius:17px;padding:5px;gap:3px}
nav button{display:grid;justify-items:center;align-content:center;gap:3px;min-height:52px;border-radius:13px;font-size:13px;font-weight:650}
nav button[aria-current=page]{background:var(--active)}
nav svg{width:23px;height:23px}
.fab{position:absolute;right:19px;bottom:calc(78px + env(safe-area-inset-bottom));width:56px;height:56px;border-radius:50%;background:var(--dark);color:#fff;box-shadow:0 3px 6px #0e3c3130}
.fab svg{width:28px;height:28px}
dialog{padding:17px 17px max(17px,env(safe-area-inset-bottom));border:1px solid #a7c2b6;border-radius:23px 23px 0 0;background:#f4faf7;color:var(--ink);width:min(100%,495px);max-width:100%;max-height:92vh;margin:auto auto 0;overflow:auto}
dialog::backdrop{background:#12382e60}
.dialog-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:11px}
.dialog-heading h2{font-size:23px;letter-spacing:-.5px}
.dialog-heading button{min-width:44px;min-height:44px}
.sheet-handle{width:42px;height:5px;border-radius:10px;background:#9eb6ae;margin:0 auto 5px}
.types,.form-actions{display:flex;gap:9px;margin-bottom:13px}
.types button,.form-actions .primary{flex:1}
.field{margin-bottom:12px}
.error{color:var(--red);font-size:14px;margin:8px 0}
.toast{position:fixed;bottom:calc(144px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 32px);background:#123e30;color:#fff;border-radius:12px;padding:10px 14px;z-index:2;font-size:14px}
.confirm-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:13px}
@media(max-width:355px){.shell{padding-left:8px;padding-right:8px}.stat{gap:5px}.stat+.stat{padding-left:6px}.glyph{width:31px;height:31px}.breakdown{gap:5px}}
`;

function webApp(initial, getModel) {
  const domain = getModel();
  const { categories, localDate } = domain;
  const icons = {
    home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
    list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h.01M3 12h.01M3 19h.01"/>',
    pie:'<path d="M21 12a9 9 0 1 1-9-9v9z"/><path d="M15 3.5a9 9 0 0 1 5.5 5.5H15z"/>',
    plus:'<path d="M12 4v16M4 12h16"/>', left:'<path d="m15 5-7 7 7 7"/>',
    right:'<path d="m9 5 7 7-7 7"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>',
    phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    up:'<path d="M12 20V4m-6 6 6-6 6 6"/>', down:'<path d="M12 4v16m-6-6 6 6 6-6"/>',
    search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    food:'<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M18 3c-2 3-3 5-3 9h4m0-9v18"/>',
    car:'<path d="m5 10 2-6h10l2 6M3 17v-4a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v4H3zm2 0v3m14-3v3M7 14h1m8 0h1"/>',
    bag:'<path d="M5 8h14l2 13H3zM9 10V6a3 3 0 0 1 6 0v4"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    heart:'<path d="M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5z"/>',
    book:'<path d="M12 6c-3-2-6-2-9-2v15c4 0 6 0 9 2 3-2 5-2 9-2V4c-3 0-6 0-9 2v15"/>',
    star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9z"/>',
    wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M21 10h-6v4h6"/>',
    gift:'<path d="M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6C5 6 5 1 8 2c2 0 4 4 4 4zm0 0c7 0 7-5 4-4-2 0-4 4-4 4z"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.5 2.4 2 .9 2-.9 2 3.4-1.7 1.5v2.5l1.7 1.5-2 3.4-2-.9-2 .9L14 20h-4l-.5-2.3-2-.9-2 .9-2-3.4 1.7-1.5v-2.5L3.5 8.8l2-3.4 2 .9 2-.9z"/>',
  };
  const svg = (key) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + icons[key] + '</svg>';
  const glyph = (key) => '<span class="glyph">' + svg(key) + '</span>';
  const enc = (str) => String(str).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
  const money = new Intl.NumberFormat("vi-VN");
  const fmt = (n) => money.format(n) + " ₫";
  const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + fmt(Math.abs(n));
  const $ = (id) => document.getElementById(id);
  const text = (id, value) => { $(id).textContent = value; };
  const monthName = (value) => "Tháng " + value.slice(5) + "/" + value.slice(0, 4);
  const dateName = (value) => value.split("-").reverse().join("/");
  const searchKey = (value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const today = localDate();
  let data = initial;
  let month = today.slice(0, 7);
  let tab = "overview";
  let filter = "all";
  let type = "expense";
  let editing = null;
  let budgetKey = "total";
  let confirmation;
  let timer;

  // Keep one native operation in flight. Acknowledge saves before changing the UI.
  let queued, receiver, pending;
  window.receiveNative = (send) => {
    if (queued) { const message = queued; queued = null; send(message); }
    else receiver = send;
  };
  window.finishNative = (result) => {
    const reply = pending;
    pending = null;
    if (reply) reply(result);
  };
  function native(operation) {
    if (pending) return Promise.reject(new Error("Đang xử lý. Vui lòng thử lại."));
    return new Promise((resolve, reject) => {
      pending = (result) => result.ok ? resolve() : reject(new Error(result.message));
      if (receiver) { const send = receiver; receiver = null; send(operation); }
      else queued = operation;
    });
  }
  async function persist(next) {
    await native({ action: "save", data: next });
    data = next;
  }
  function notice(message) {
    clearTimeout(timer);
    text("toast", message);
    $("toast").hidden = false;
    timer = setTimeout(() => { $("toast").hidden = true; }, 3800);
  }
  function error(id, message = "") {
    text(id, message);
    $(id).hidden = !message;
  }
  function amountFrom(value) {
    const clean = value.trim();
    return /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(clean) ? Number(clean.replace(/\./g, "")) : NaN;
  }
  function stats() {
    const items = data.items.filter((item) => item.date.startsWith(month))
      .reverse().sort((a, b) => b.date.localeCompare(a.date));
    const spending = {};
    let income = 0, expense = 0;
    for (const item of items) {
      if (item.type === "income") income += item.amount;
      else {
        expense += item.amount;
        spending[item.category] = (spending[item.category] || 0) + item.amount;
      }
    }
    return { items, spending, income, expense };
  }
  function bar(percent, color = "") {
    return '<div class="bar" aria-hidden="true"><span style="width:' + Math.min(percent, 100)
      + '%;' + (color ? 'background:' + color : '') + '"></span></div>';
  }
  function rows(items, empty) {
    if (!items.length) return '<p class="empty">' + empty + '</p>';
    return items.map((item) => {
      const [name, icon] = categories[item.type][item.category];
      const incoming = item.type === "income";
      return '<button class="tx" data-edit="' + item.id + '">' + glyph(icon)
        + '<span class="tx-text"><strong>' + enc(item.note || name) + '</strong><small>' + name + ' · '
        + dateName(item.date) + '</small></span><span class="amount' + (incoming ? ' income' : '') + '">'
        + signed(incoming ? item.amount : -item.amount) + '</span></button>';
    }).join("");
  }
  function renderOverview(summary) {
    text("balance", signed(summary.income - summary.expense));
    text("income", fmt(summary.income));
    text("expense", fmt(summary.expense));
    $("breakdown").innerHTML = Object.entries(summary.spending).sort((a, b) => b[1] - a[1]).map(([key, amount]) => {
      const [name, icon, color] = categories.expense[key];
      const percent = Math.round(amount / summary.expense * 100);
      return '<div class="breakdown">' + glyph(icon) + '<div><b>' + name + '</b>' + bar(percent, color)
        + '</div><span>' + percent + '%</span><strong>' + fmt(amount) + '</strong></div>';
    }).join("") || '<p class="empty">Chưa có khoản chi trong tháng này.</p>';
    $("recent").innerHTML = rows(summary.items.slice(0, 5), "Chạm nút + để ghi khoản thu hoặc chi đầu tiên.");
  }
  function renderItems(summary) {
    const query = searchKey($("query").value.trim());
    const results = summary.items.filter((item) => (filter === "all" || filter === item.type)
      && searchKey(item.note + " " + categories[item.type][item.category][0]).includes(query));
    $("items").innerHTML = rows(results, "Không tìm thấy giao dịch.");
  }
  function renderBudget(summary) {
    const limits = data.budgets[month] || {};
    $("total-limit").value = limits.total ? money.format(limits.total) : "";
    const percent = limits.total ? Math.round(summary.expense / limits.total * 100) : 0;
    text("used", limits.total ? fmt(summary.expense) + " / " + fmt(limits.total) : fmt(summary.expense));
    $("total-meter").innerHTML = limits.total ? bar(percent) : "";
    $("total-meter").classList.toggle("over", summary.expense > limits.total);
    text("budget-caption", !limits.total ? "Chưa đặt giới hạn."
      : summary.expense > limits.total ? "Vượt " + fmt(summary.expense - limits.total) + " · " + percent + "%"
      : "Còn " + fmt(limits.total - summary.expense) + " · " + percent + "%");
    $("limits").innerHTML = Object.entries(categories.expense).map(([key, [name, icon]]) => {
      const used = summary.spending[key] || 0;
      const max = limits[key];
      const usage = max ? Math.round(used / max * 100) : 0;
      return '<button class="limit-row" data-limit="' + key + '">' + glyph(icon) + '<span class="limit-text"><strong>'
        + name + '</strong><small>' + fmt(used) + (max ? ' / ' + fmt(max) : ' · Đặt giới hạn')
        + '</small></span>' + (max ? '<span class="limit-meter' + (used > max ? ' over' : '') + '">' + bar(usage)
          + usage + '%</span>' : svg("right")) + '</button>';
    }).join("");
  }
  function render() {
    const summary = stats();
    text("month-label", monthName(month));
    $("previous").disabled = month === "1900-01";
    $("next").disabled = month === "2999-12";
    if (tab === "overview") renderOverview(summary);
    if (tab === "transactions") renderItems(summary);
    if (tab === "budget") renderBudget(summary);
  }
  function go(next) {
    tab = next;
    for (const button of document.querySelectorAll("[data-tab]")) {
      if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
    for (const page of document.querySelectorAll("[data-page]")) page.hidden = page.dataset.page !== tab;
    render();
    window.scrollTo(0, 0);
  }
  function stepMonth(delta) {
    const [year, current] = month.split("-").map(Number);
    const next = localDate(new Date(year, current - 1 + delta, 1)).slice(0, 7);
    if (domain.validMonth(next)) { month = next; render(); }
  }
  function chooseType(next, category) {
    type = next;
    for (const button of document.querySelectorAll("[data-type]")) {
      button.setAttribute("aria-pressed", String(button.dataset.type === type));
    }
    $("category").replaceChildren(...Object.entries(categories[type]).map(([key, [name]]) => new Option(name, key)));
    if (category) $("category").value = category;
  }
  function openEditor(item = null) {
    editing = item;
    text("editor-title", item ? "Sửa giao dịch" : "Thêm giao dịch");
    $("amount").value = item ? money.format(item.amount) : "";
    $("date").value = item ? item.date : month === today.slice(0,7) ? today : month + "-01";
    $("note").value = item ? item.note : "";
    $("delete").hidden = !item;
    chooseType(item ? item.type : "expense", item && item.category);
    error("edit-error");
    $("editor").showModal();
  }
  async function saveItem(event) {
    event.preventDefault();
    const amount = amountFrom($("amount").value);
    const date = $("date").value;
    if (!domain.isAmount(amount)) return error("edit-error", "Nhập số nguyên từ 1 đến " + fmt(domain.maxAmount) + ".");
    if (!domain.validDate(date)) return error("edit-error", "Chọn ngày hợp lệ.");
    if (!editing && data.items.length >= domain.maxRows) return error("edit-error", "Sổ đã đạt giới hạn 20.000 giao dịch.");
    const id = editing ? editing.id : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    const item = { id, type, amount, date, category: $("category").value, note: $("note").value.trim() };
    const items = editing ? data.items.map((old) => old.id === id ? item : old) : [...data.items, item];
    $("save-item").disabled = true;
    try {
      await persist({ ...data, items });
      month = date.slice(0, 7);
      $("editor").close();
      render();
      notice("Đã lưu giao dịch.");
    } catch (err) { error("edit-error", err.message); }
    finally { $("save-item").disabled = false; }
  }
  function confirm(title, message, label, callback) {
    text("confirm-title", title);
    text("confirm-message", message);
    text("confirm-ok", label);
    confirmation = callback;
    error("confirm-error");
    $("confirm").showModal();
  }
  function deleteItem() {
    if (!editing) return;
    const id = editing.id;
    confirm("Xóa giao dịch", "Bạn muốn xóa giao dịch này khỏi sổ?", "Xóa", async () => {
      await persist({ ...data, items: data.items.filter((item) => item.id !== id) });
      $("editor").close();
      render();
      notice("Đã xóa giao dịch.");
    });
  }
  async function saveLimit(key, value) {
    const amount = value.trim() ? amountFrom(value) : 0;
    if (amount !== 0 && !domain.isAmount(amount)) throw new Error("Nhập số nguyên tối đa " + fmt(domain.maxAmount) + ".");
    const limits = { ...data.budgets[month] };
    if (amount) limits[key] = amount;
    else delete limits[key];
    const budgets = { ...data.budgets };
    if (Object.keys(limits).length) budgets[month] = limits;
    else delete budgets[month];
    await persist({ ...data, budgets });
    render();
    notice("Đã cập nhật ngân sách.");
  }
  function openLimit(key) {
    budgetKey = key;
    text("limit-title", categories.expense[key][0]);
    const amount = (data.budgets[month] || {})[key];
    $("category-limit").value = amount ? money.format(amount) : "";
    error("limit-error");
    $("limit-dialog").showModal();
  }
  async function exportData() {
    $("export").disabled = true;
    try { await native({ action: "export" }); }
    catch (err) { notice(err.message); }
    finally { $("export").disabled = false; }
  }
  async function importData(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > domain.maxBackup) throw new Error("Tệp sao lưu quá lớn.");
      const next = domain.parseBackup(await file.text());
      confirm("Khôi phục bản sao lưu", "Thay toàn bộ giao dịch và ngân sách hiện tại bằng bản sao đã chọn (" + next.items.length + " giao dịch)?", "Khôi phục", async () => {
        await persist(next);
        render();
        notice("Đã khôi phục dữ liệu.");
      });
    } catch (err) { notice(err.message); }
  }

  for (const element of document.querySelectorAll("[data-icon]")) element.innerHTML = svg(element.dataset.icon);
  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { tab: next, edit, limit, close, type: selected, filter: selection } = button.dataset;
    if (next) go(next);
    if (edit) {
      const item = data.items.find((entry) => entry.id === edit);
      if (item) openEditor(item);
    }
    if (limit) openLimit(limit);
    if (close) $(close).close();
    if (selected) chooseType(selected);
    if (selection) {
      filter = selection;
      for (const control of document.querySelectorAll("[data-filter]")) {
        control.setAttribute("aria-pressed", String(control.dataset.filter === filter));
      }
      renderItems(stats());
    }
  });
  $("month-picker").onclick = () => {
    $("pick-month").value = month;
    error("month-error");
    $("month-dialog").showModal();
  };
  $("month-form").onsubmit = (event) => {
    event.preventDefault();
    const selected = $("pick-month").value;
    if (!domain.validMonth(selected)) return error("month-error", "Chọn tháng hợp lệ.");
    month = selected;
    $("month-dialog").close();
    render();
  };
  $("previous").onclick = () => stepMonth(-1);
  $("next").onclick = () => stepMonth(1);
  $("add").onclick = () => openEditor();
  $("settings").onclick = () => { go("budget"); $("backup").scrollIntoView({ block: "center" }); };
  $("query").oninput = () => renderItems(stats());
  $("edit-form").onsubmit = saveItem;
  $("delete").onclick = deleteItem;
  $("export").onclick = exportData;
  $("import").onclick = () => $("file").click();
  $("file").onchange = importData;
  $("confirm-ok").onclick = async () => {
    $("confirm-ok").disabled = true;
    try { await confirmation(); $("confirm").close(); }
    catch (err) { error("confirm-error", err.message); }
    finally { $("confirm-ok").disabled = false; }
  };
  $("total-form").onsubmit = async (event) => {
    event.preventDefault();
    error("total-error");
    try { await saveLimit("total", $("total-limit").value); }
    catch (err) { error("total-error", err.message); }
  };
  $("limit-form").onsubmit = async (event) => {
    event.preventDefault();
    error("limit-error");
    try { await saveLimit(budgetKey, $("category-limit").value); $("limit-dialog").close(); }
    catch (err) { error("limit-error", err.message); }
  };
  go("overview");
}

function page(data) {
  const embedded = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Sổ Thu Chi</title>
<style>${css}</style>
</head>
<body>
<div class="shell">
  <header>
    <div><h1>Sổ Thu Chi</h1><p class="subtitle"><span data-icon="phone"></span>Giữ dữ liệu trên thiết bị</p></div>
    <button class="icon-button" id="settings" aria-label="Sao lưu dữ liệu" data-icon="settings"></button>
  </header>
  <div class="month">
    <button class="icon-button" id="previous" aria-label="Tháng trước" data-icon="left"></button>
    <button class="month-picker" id="month-picker"><span id="month-label" aria-live="polite"></span><span data-icon="right"></span></button>
    <button class="icon-button" id="next" aria-label="Tháng sau" data-icon="right"></button>
  </div>
  <main>
    <section data-page="overview">
      <div class="hero">
        <h2>Chênh lệch tháng</h2><strong id="balance" class="balance"></strong>
        <div class="totals">
          <div class="stat"><span class="glyph" data-icon="up"></span><div><small>Thu nhập</small><strong id="income"></strong></div></div>
          <div class="stat"><span class="glyph" data-icon="down"></span><div><small>Chi tiêu</small><strong id="expense"></strong></div></div>
        </div>
      </div>
      <section class="panel"><h2>Chi theo danh mục</h2><div id="breakdown"></div></section>
      <section class="panel"><h2>Gần đây</h2><div id="recent"></div></section>
    </section>
    <section data-page="transactions" hidden>
      <div class="filters">
        <button class="filter" data-filter="all" aria-pressed="true">Tất cả</button>
        <button class="filter" data-filter="income" aria-pressed="false">Thu</button>
        <button class="filter" data-filter="expense" aria-pressed="false">Chi</button>
        <div class="search"><span data-icon="search"></span><input id="query" type="search" aria-label="Tìm giao dịch" placeholder="Tìm giao dịch"></div>
      </div>
      <div id="items" class="panel tx-list"></div>
    </section>
    <section data-page="budget" hidden>
      <h2 class="page-title">Ngân sách tháng</h2>
      <div class="panel">
        <form id="total-form">
          <label for="total-limit">Giới hạn chi tiêu tháng</label>
          <div class="budget-form"><input id="total-limit" inputmode="numeric" placeholder="Số tiền (₫)"><button class="primary">Lưu</button></div>
          <p id="total-error" class="error" role="alert" hidden></p>
        </form>
        <div class="usage"><strong>Đã chi tiêu</strong><span id="used"></span></div>
        <div id="total-meter"></div><p class="empty" id="budget-caption"></p>
      </div>
      <h3 class="section-title">Theo dõi theo danh mục</h3>
      <div class="panel tx-list" id="limits"></div>
      <h3 class="section-title" id="backup">Sao lưu dữ liệu (cục bộ)</h3>
      <div class="panel tx-list">
        <button class="action-row" id="export"><span data-icon="download"></span>Sao lưu ra tệp<span data-icon="right"></span></button>
        <button class="action-row" id="import"><span data-icon="upload"></span>Khôi phục từ tệp<span data-icon="right"></span></button>
        <input type="file" id="file" accept=".json,application/json" hidden>
      </div>
    </section>
  </main>
</div>
<div class="dock">
  <button class="fab" id="add" aria-label="Thêm giao dịch" data-icon="plus"></button>
  <nav aria-label="Điều hướng">
    <button data-tab="overview"><span data-icon="home"></span>Tổng quan</button>
    <button data-tab="transactions"><span data-icon="list"></span>Giao dịch</button>
    <button data-tab="budget"><span data-icon="pie"></span>Ngân sách</button>
  </nav>
</div>
<dialog id="editor" aria-labelledby="editor-title">
  <div class="sheet-handle" aria-hidden="true"></div>
  <div class="dialog-heading"><h2 id="editor-title"></h2><button data-close="editor" aria-label="Đóng" data-icon="x"></button></div>
  <form id="edit-form">
    <div class="types">
      <button type="button" class="type-choice" data-type="expense"><span data-icon="down"></span> Khoản chi</button>
      <button type="button" class="type-choice" data-type="income"><span data-icon="up"></span> Khoản thu</button>
    </div>
    <div class="field"><label for="amount">Số tiền</label><input id="amount" inputmode="numeric" placeholder="0 ₫" maxlength="17" required></div>
    <div class="field"><label for="category">Danh mục</label><select id="category"></select></div>
    <div class="field"><label for="date">Ngày</label><input id="date" type="date" min="1900-01-01" max="2999-12-31" required></div>
    <div class="field"><label for="note">Ghi chú</label><textarea id="note" maxlength="200" placeholder="Nhập ghi chú (tùy chọn)"></textarea></div>
    <p id="edit-error" class="error" role="alert" hidden></p>
    <div class="form-actions"><button class="danger" type="button" id="delete" hidden>Xóa</button><button class="primary" id="save-item">Lưu giao dịch</button></div>
  </form>
</dialog>
<dialog id="month-dialog" aria-labelledby="month-title">
  <div class="dialog-heading"><h2 id="month-title">Chọn tháng</h2><button data-close="month-dialog" aria-label="Đóng" data-icon="x"></button></div>
  <form id="month-form">
    <label for="pick-month">Tháng và năm</label>
    <div class="budget-form"><input type="month" id="pick-month" min="1900-01" max="2999-12" placeholder="YYYY-MM" required><button class="primary">Xem</button></div>
    <p id="month-error" class="error" role="alert" hidden></p>
  </form>
</dialog>
<dialog id="limit-dialog" aria-labelledby="limit-title">
  <div class="dialog-heading"><h2 id="limit-title"></h2><button data-close="limit-dialog" aria-label="Đóng" data-icon="x"></button></div>
  <form id="limit-form">
    <label for="category-limit">Giới hạn chi tiêu</label>
    <div class="budget-form"><input id="category-limit" inputmode="numeric" placeholder="Số tiền (₫)"><button class="primary">Lưu</button></div>
    <p class="empty">Để trống hoặc nhập 0 để bỏ giới hạn.</p>
    <p id="limit-error" class="error" role="alert" hidden></p>
  </form>
</dialog>
<dialog id="confirm" aria-labelledby="confirm-title">
  <div class="dialog-heading"><h2 id="confirm-title"></h2></div>
  <p id="confirm-message"></p>
  <p id="confirm-error" class="error" role="alert" hidden></p>
  <div class="confirm-actions"><button class="secondary" data-close="confirm">Hủy</button><button class="danger" id="confirm-ok"></button></div>
</dialog>
<div class="toast" id="toast" role="status" hidden></div>
<script>(${webApp})(${embedded}, ${model})</script>
</body>
</html>`;
}

function openStore(fm, domain) {
  const directory = fm.joinPath(fm.documentsDirectory(), "SoThuChi-V0");
  if (!fm.fileExists(directory)) fm.createDirectory(directory, true);
  const slots = [0, 1].map((n) => fm.joinPath(directory, "ledger-" + n + ".json"));

  function read() {
    let found = false;
    const records = [];
    for (const path of slots) {
      if (!fm.fileExists(path)) continue;
      found = true;
      try {
        const record = JSON.parse(fm.readString(path));
        if (!Number.isSafeInteger(record.revision) || record.revision < 1) continue;
        records.push({ revision: record.revision, data: domain.validate(record.data) });
      } catch (_) {
        // The other slot can recover the most recent intact snapshot.
      }
    }
    if (records.length) return records.sort((a, b) => b.revision - a.revision)[0];
    if (found) throw new Error("Không đọc được sổ đã lưu. Giữ lại thư mục SoThuChi để phục hồi dữ liệu.");
    return { revision: 0, data: { version: 1, items: [], budgets: {} } };
  }

  let current = read();
  return {
    get data() { return current.data; },
    save(input) {
      const next = domain.validate(input);
      if (read().revision !== current.revision) throw new Error("Sổ đã thay đổi. Hãy đóng rồi mở lại để tải dữ liệu mới.");
      const revision = current.revision + 1;
      // Write the alternate slot so an interrupted write leaves the current snapshot intact.
      fm.writeString(slots[revision % 2], JSON.stringify({ revision, data: next }));
      current = { revision, data: next };
    },
  };
}

async function run() {
  const fm = FileManager.local();
  const domain = model();
  const store = openStore(fm, domain);
  const view = new WebView();
  await view.loadHTML(page(store.data));
  let closed = false;
  const presented = view.present(false).finally(() => { closed = true; });
  async function bridge() {
    // Let the page finish its first render before the native bridge starts.
    await new Promise((resolve) => Timer.schedule(600, false, resolve));
    while (!closed) {
      const operation = await view.evaluateJavaScript("window.receiveNative(completion)", true);
      if (closed) return;
      let result = { ok: true };
      try {
        if (operation.action === "save") store.save(operation.data);
        else if (operation.action === "export") {
          const path = fm.joinPath(fm.temporaryDirectory(), "SoThuChi-" + domain.localDate() + "-" + Date.now() + ".json");
          fm.writeString(path, JSON.stringify(store.data, null, 2));
          try { await DocumentPicker.export(path); }
          finally { if (fm.fileExists(path)) fm.remove(path); }
        } else throw new Error("Thao tác không hợp lệ.");
      } catch (error) {
        result = { ok: false, message: error.message || "Không thể xử lý dữ liệu." };
      }
      if (!closed) await view.evaluateJavaScript("window.finishNative(" + JSON.stringify(result) + ")");
    }
  }
  await Promise.race([presented, bridge()]);
}

try {
  await run();
} catch (error) {
  const alert = new Alert();
  alert.title = "Không thể mở Sổ Thu Chi";
  alert.message = error.message || String(error);
  alert.addAction("Đóng");
  await alert.presentAlert();
}
Script.complete();
