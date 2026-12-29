const GAMES = [
  { name: "India", time: "2:00pm", short: "IND" },
  { name: "Dubai", time: "3:00pm", short: "DUB" },
  { name: "Saudi Arabia", time: "4:00pm", short: "SAU" },
  { name: "Kuwait", time: "5:00pm", short: "KUW" },
  { name: "Bahrain", time: "6:00pm", short: "BAH" },
  { name: "Oman", time: "7:00pm", short: "OMA" }
];

const SITE_NAME = "India Arabia Satta King";
const PERIODS = { "1m": 1, "3m": 3, "6m": 6, "1y": 12, "5y": 60, "10y": 120 };

function indiaDate(offset = 0) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const p = {};
  for (const x of parts) p[x.type] = x.value;
  const d = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day) + offset));
  return d.toISOString().slice(0, 10);
}

function subtractMonths(date, months) {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 - months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function getAdminKey(env) {
  return env.ADMIN_PASSWORD || "admin123";
}

function isAuthorized(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  return Boolean(token) && token === getAdminKey(env);
}

const PUBLIC_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${SITE_NAME}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f1f1f1;font-family:Arial,sans-serif;color:#111}
header{background:#ed2424;color:white;text-align:center;padding:17px 5px;font-size:24px;font-weight:bold}
.title,.chart-title{background:#29c99a;color:white;text-align:center;padding:14px 5px;font-size:21px}
.head{background:#414141;color:white;display:grid;grid-template-columns:1fr 75px 75px;padding:12px 10px;font-size:16px}
.head span:not(:first-child){text-align:center}
.game{background:white;border:1px solid #ccc;margin:0 7px}
.game-name{font-size:20px;padding:11px 12px;font-weight:bold}
.game-data{display:grid;grid-template-columns:1fr 75px 75px;align-items:center;padding:10px;min-height:65px}
.game-data.today{background:#ffc900}
.game-data small{font-size:13px;color:#555}
.result{text-align:center;font-size:24px;font-weight:bold}
.record-link{color:#1764c5;text-decoration:underline;font-size:14px}
.section{margin-top:18px}
.controls{background:white;padding:12px;text-align:center}
select{padding:10px;width:90%;max-width:280px;font-size:16px}
.table-wrap{overflow-x:auto;background:white}
table{border-collapse:collapse;width:100%;min-width:640px;text-align:center}
th{background:#ffc900;padding:12px 4px;font-weight:normal}
td{border:1px solid #ccc;height:43px;font-size:17px}
td:first-child{color:#d71920;font-weight:bold}
.back{background:#414141;color:white;text-align:center;padding:13px;cursor:pointer}
footer{background:#29c99a;color:white;text-align:center;padding:15px;margin-top:20px}
.status{text-align:center;padding:10px;color:#666;font-size:12px}
</style>
</head>
<body>
<header>${SITE_NAME}</header>
<div class="title">Daily Result Chart</div>
<div class="head"><span>Games List</span><span>Today</span><span>Last Day</span></div>
<div id="games"></div>
<div class="section" id="combined">
<div class="chart-title">${SITE_NAME} Record Chart</div>
<div class="controls">
<select id="period">
<option value="1m">1 Month</option>
<option value="3m">3 Months</option>
<option value="6m">6 Months</option>
<option value="1y">1 Year</option>
<option value="5y">5 Years</option>
<option value="10y" selected>10 Years</option>
</select>
</div>
<div class="table-wrap">
<table>
<thead><tr>
<th>DATE</th><th>IND</th><th>DUB</th><th>SAU</th>
<th>KUW</th><th>BAH</th><th>OMA</th>
</tr></thead>
<tbody id="chartBody"><tr><td colspan="7">Loading records...</td></tr></tbody>
</table>
</div>
<div class="back" onclick="window.scrollTo({top:0,behavior:'smooth'})">Back to Top</div>
</div>
<div class="status" id="status">Checking results...</div>
<footer>${SITE_NAME}</footer>
<script>
const GAMES=${JSON.stringify(GAMES)};
const gamesBox=document.getElementById("games");
const chartBody=document.getElementById("chartBody");
const statusBox=document.getElementById("status");
const period=document.getElementById("period");
gamesBox.innerHTML=GAMES.map((g,i)=\`
<div class="game">
<div class="game-name">\${g.name.toUpperCase()}</div>
<div class="game-data \${i===0?'today':''}">
<div><small>\${g.time}</small><br><a class="record-link" href="#combined">Record Chart</a></div>
<div class="result" id="today\${i}">--</div>
<div class="result" id="old\${i}">--</div>
</div></div>\`).join("");
function renderHistory(items){
const map={};
items.forEach(item=>{
const date=item.result_date||"";
const game=item.game||"";
if(!date||!game)return;
if(!map[date])map[date]={};
map[date][game]=item.result??"";
});
const dates=Object.keys(map).sort().reverse();
chartBody.innerHTML="";
if(!dates.length){chartBody.innerHTML='<tr><td colspan="7">No records available</td></tr>';return;}
dates.forEach(date=>{
const tr=document.createElement("tr");
const td=document.createElement("td");
td.textContent=date;
tr.appendChild(td);
GAMES.forEach(g=>{
const cell=document.createElement("td");
cell.textContent=(map[date][g.name]!==undefined&&map[date][g.name]!=="")?map[date][g.name]:"--";
tr.appendChild(cell);
});
chartBody.appendChild(tr);
});
}
async function loadResults(){
try{
const res=await fetch("/api/results?period="+encodeURIComponent(period.value)+"&t="+Date.now(),{cache:"no-store"});
if(!res.ok)throw new Error("Server error "+res.status);
const data=await res.json();
if(data.success===false)throw new Error(data.message||"API error");
GAMES.forEach((g,i)=>{
const entry=(data.games||[]).find(x=>x.name===g.name)||{};
document.getElementById("today"+i).textContent=entry.new||"--";
document.getElementById("old"+i).textContent=entry.old||"--";
});
renderHistory(data.results||[]);
statusBox.textContent="Updated: "+new Date().toLocaleTimeString();
}catch(err){
statusBox.textContent="Error: "+err.message+" (Retrying...)";
}
}
period.addEventListener("change",loadResults);
loadResults();
setInterval(loadResults,30000);
</script>
</body>
</html>`;

const ADMIN_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin Panel - ${SITE_NAME}</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Arial,sans-serif;background:#f4f5f7;color:#111;padding:16px}
.box{max-width:520px;margin:0 auto;background:#fff;border:1px solid #ddd;border-radius:8px;padding:18px}
h2{margin:0 0 14px;font-size:20px}
label{display:block;font-size:13px;font-weight:bold;margin:10px 0 4px}
input,select,button{width:100%;padding:11px;font-size:15px;border-radius:6px;border:1px solid #bbb}
button{background:#ed2424;color:#fff;border:none;font-weight:bold;margin-top:12px;cursor:pointer}
button.secondary{background:#414141}
button.danger{background:#8b0000}
.row{display:flex;gap:8px}
.msg{margin-top:12px;padding:10px;border-radius:6px;background:#eef6ee;color:#175c17;font-size:14px;display:none}
.msg.err{background:#fdeaea;color:#a11}
.hidden{display:none}
table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}
th,td{border:1px solid #ddd;padding:7px;text-align:center}
th{background:#ffc900}
</style>
</head>
<body>
<div class="box">
  <div id="loginBox">
    <h2>Admin Login</h2>
    <label for="pass">Password</label>
    <input id="pass" type="password" placeholder="Enter ADMIN_PASSWORD">
    <button onclick="login()">Login</button>
  </div>

  <div id="panelBox" class="hidden">
    <h2>Result Manager</h2>
    <label for="date">Date</label>
    <input id="date" type="date">
    <label for="game">Game</label>
    <select id="game">
      ${GAMES.map(g => `<option value="${g.name}">${g.name} (${g.time})</option>`).join("")}
    </select>
    <label for="result">Result Number</label>
    <input id="result" type="text" maxlength="10" placeholder="e.g. 42">
    <button onclick="saveResult()">Save / Update Result</button>
    <div class="row">
      <button class="danger" onclick="deleteResult()">Delete Entry</button>
      <button class="secondary" onclick="logout()">Logout</button>
    </div>
    <table>
      <thead><tr><th>Date</th><th>Game</th><th>Result</th></tr></thead>
      <tbody id="recentBody"></tbody>
    </table>
  </div>
  <div id="msg" class="msg"></div>
</div>
<script>
const KEY="arabia_king_auth";
const msgEl=document.getElementById("msg");
function showMsg(text,isErr=false){
msgEl.textContent=text;
msgEl.className=isErr?"msg err":"msg";
msgEl.style.display="block";
}
function todayIST(){
return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}
async function login(){
const password=document.getElementById("pass").value;
const res=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
const data=await res.json();
if(!res.ok||!data.success)return showMsg(data.message||"Login failed",true);
localStorage.setItem(KEY,data.token);
initPanel();
}
function logout(){
localStorage.removeItem(KEY);
document.getElementById("panelBox").classList.add("hidden");
document.getElementById("loginBox").classList.remove("hidden");
}
async function loadRecent(){
const res=await fetch("/api/results?period=1m&t="+Date.now(),{cache:"no-store"});
const data=await res.json();
const rows=(data.results||[]).slice(0,18);
document.getElementById("recentBody").innerHTML=rows.map(r=>\`<tr><td>\${r.result_date}</td><td>\${r.game}</td><td>\${r.result}</td></tr>\`).join("")||'<tr><td colspan="3">No entries</td></tr>';
}
async function saveResult(){
const token=localStorage.getItem(KEY)||"";
const payload={
game:document.getElementById("game").value,
result_date:document.getElementById("date").value,
result:document.getElementById("result").value.trim()
};
const res=await fetch("/api/admin/save",{
method:"POST",
headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
body:JSON.stringify(payload)
});
const data=await res.json();
if(!res.ok||!data.success)return showMsg(data.message||"Save failed",true);
showMsg("Saved: "+payload.game+" ("+payload.result_date+") = "+payload.result);
loadRecent();
}
async function deleteResult(){
const token=localStorage.getItem(KEY)||"";
const payload={
game:document.getElementById("game").value,
result_date:document.getElementById("date").value
};
const res=await fetch("/api/admin/delete",{
method:"POST",
headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
body:JSON.stringify(payload)
});
const data=await res.json();
if(!res.ok||!data.success)return showMsg(data.message||"Delete failed",true);
showMsg("Deleted: "+payload.game+" ("+payload.result_date+")");
loadRecent();
}
function initPanel(){
document.getElementById("loginBox").classList.add("hidden");
document.getElementById("panelBox").classList.remove("hidden");
if(!document.getElementById("date").value)document.getElementById("date").value=todayIST();
loadRecent();
}
if(localStorage.getItem(KEY))initPanel();
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      });
    }

    if (url.pathname === "/" && request.method === "GET") {
      return html(PUBLIC_HTML);
    }

    if (url.pathname === "/admin" && request.method === "GET") {
      return html(ADMIN_HTML);
    }

    if (url.pathname === "/api/results" && request.method === "GET") {
      try {
        if (!env.ARABIA_DB) {
          return json({ success: false, message: "ARABIA_DB binding missing" }, 500);
        }
        const today = indiaDate(0);
        const yesterday = indiaDate(-1);
        const tomorrow = indiaDate(1);
        const period = url.searchParams.get("period") || "10y";
        const startDate = subtractMonths(today, PERIODS[period] || 120);

        const [todayData, oldData, historyData] = await Promise.all([
          env.ARABIA_DB.prepare(
            "SELECT game, result FROM results WHERE result_date = ?"
          ).bind(today).all(),
          env.ARABIA_DB.prepare(
            "SELECT game, result FROM results WHERE result_date = ?"
          ).bind(yesterday).all(),
          env.ARABIA_DB.prepare(
            "SELECT id, game, result_date, result FROM results WHERE result_date >= ? AND result_date <= ? ORDER BY result_date DESC, id DESC"
          ).bind(startDate, tomorrow).all()
        ]);

        const todayMap = {};
        const oldMap = {};
        for (const r of todayData.results || []) todayMap[r.game] = r.result;
        for (const r of oldData.results || []) oldMap[r.game] = r.result;

        const games = GAMES.map((g) => ({
          name: g.name,
          time: g.time,
          new: todayMap[g.name] || "",
          old: oldMap[g.name] || ""
        }));

        const history = historyData.results || [];
        return json({
          success: true,
          website: SITE_NAME,
          today,
          yesterday,
          games,
          results: history,
          history
        });
      } catch (error) {
        return json({ success: false, message: "Database error", detail: String(error) }, 500);
      }
    }

    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      try {
        const body = await request.json();
        const adminKey = getAdminKey(env);
        if (body.password && body.password === adminKey) {
          return json({ success: true, token: adminKey });
        }
        return json({ success: false, message: "Galat password" }, 401);
      } catch {
        return json({ success: false, message: "Invalid request" }, 400);
      }
    }

    if (url.pathname === "/api/admin/save" && request.method === "POST") {
      try {
        if (!isAuthorized(request, env)) {
          return json({ success: false, message: "Unauthorized" }, 401);
        }
        if (!env.ARABIA_DB) {
          return json({ success: false, message: "ARABIA_DB binding missing" }, 500);
        }
        const { game, result_date, result } = await request.json();
        if (!game || !result_date || result === undefined || String(result).trim() === "") {
          return json({ success: false, message: "game, result_date aur result zaroori hain" }, 400);
        }

        await env.ARABIA_DB.prepare(
          `INSERT INTO results (game, result_date, result) VALUES (?, ?, ?)
           ON CONFLICT(game, result_date) DO UPDATE SET result = excluded.result`
        ).bind(game, result_date, String(result).trim()).run();

        return json({ success: true, message: "Result saved" });
      } catch (error) {
        return json({ success: false, message: "Save error", detail: String(error) }, 500);
      }
    }

    if (url.pathname === "/api/admin/delete" && request.method === "POST") {
      try {
        if (!isAuthorized(request, env)) {
          return json({ success: false, message: "Unauthorized" }, 401);
        }
        if (!env.ARABIA_DB) {
          return json({ success: false, message: "ARABIA_DB binding missing" }, 500);
        }
        const { game, result_date } = await request.json();
        if (!game || !result_date) {
          return json({ success: false, message: "game aur result_date zaroori hain" }, 400);
        }

        await env.ARABIA_DB.prepare(
          "DELETE FROM results WHERE game = ? AND result_date = ?"
        ).bind(game, result_date).run();

        return json({ success: true, message: "Result deleted" });
      } catch (error) {
        return json({ success: false, message: "Delete error", detail: String(error) }, 500);
      }
    }

    return new Response("Not found", { status: 404 });
  }
};
