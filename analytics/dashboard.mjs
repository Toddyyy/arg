export const dashboard = `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARG 玩家进度</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6f8;color:#202b38;font:16px/1.6 system-ui,sans-serif}main{max-width:900px;margin:48px auto;padding:0 24px}h1{margin-bottom:8px}p{color:#536170}section{background:white;border:1px solid #dce2e8;border-radius:12px;padding:24px;margin:24px 0}input,button{font:inherit;padding:10px 14px;border:1px solid #b6c1cd;border-radius:6px}input{max-width:100%;width:380px}button{cursor:pointer;background:#1f537a;color:white}button:disabled{opacity:.6;cursor:wait}label{display:block;margin-bottom:8px}strong#total{font-size:44px;color:#1f537a}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:12px 8px;border-bottom:1px solid #e5e9ee}th:last-child,td:last-child{text-align:right}.bar{display:block;background:#e8eef3;border-radius:3px;height:5px;margin-top:7px}.bar i{display:block;background:#397aa9;height:5px;border-radius:3px}#error{color:#a33131}small{color:#536170}header{display:flex;align-items:center;justify-content:space-between;gap:20px}#stats[hidden],#login[hidden]{display:none}@media(max-width:540px){main{margin:24px auto;padding:0 14px}section{padding:16px}input{width:100%;margin-bottom:10px}th,td{padding:10px 4px}}
.activity{display:flex;flex-wrap:wrap;gap:24px;margin:20px 0}.activity strong{display:block;font-size:30px;color:#1f537a}</style><main><h1>ARG 玩家进度</h1><p>查看有多少玩家到达了每个步骤。</p>
<section id="login"><label for="token">查看口令</label><input id="token" type="password" autocomplete="off" placeholder="输入后台查看口令"><button id="enter">查看统计</button><p>口令仅在本次页面打开期间使用，关闭页面即清除。</p></section>
<p id="error" role="status"></p><div id="stats" hidden><section><header><div>累计匿名玩家<br><strong id="total">0</strong></div><div><button id="refresh">刷新</button> <button id="logout">退出</button></div></header><div class="activity"><div>最近1小时<strong id="active-hour">0</strong></div><div>最近24小时<strong id="active-day">0</strong></div><div>最近7天<strong id="active-week">0</strong></div></div><small>按最近打开页面或操作的匿名玩家去重统计；新增活动记录从更新后开始采集，之前仅能根据已记录的进度估算。</small><br><small id="updated"></small></section>
<section><h2>每个步骤的到达人数</h2><table><thead><tr><th>步骤</th><th>类型</th><th>人数 / 总人数占比</th></tr></thead><tbody id="rows"></tbody></table></section>
<p>同一浏览器到达同一步只计一次；重置游戏不增加人数。换设备、清除浏览器数据或无痕浏览可能被视为新玩家。这是匿名浏览器统计，不等于真实人数。</p><p>不同分支可跳步，表中占比是累计到达人数占总玩家数，并非严格的顺序通过率。只显示接入后的记录；没有到达记录不能确定是退出还是暂时离开。</p></div></main>
<script>
let secret='';
const $=id=>document.getElementById(id);
async function refresh(){
 $('error').textContent='';$('enter').disabled=true;$('refresh').disabled=true;
 try{
 const response=await fetch('/api/stats',{headers:{Authorization:'Bearer '+secret},cache:'no-store'});
 const data=await response.json();if(!response.ok)throw new Error(data.error||'读取失败');
 $('token').value='';$('login').hidden=true;$('stats').hidden=false;$('total').textContent=data.total.toLocaleString('zh-CN');
 for(const period of ['hour','day','week'])$('active-'+period).textContent=data.active[period].toLocaleString('zh-CN');
 $('updated').textContent='更新于 '+new Date(data.updatedAt).toLocaleString('zh-CN');$('rows').replaceChildren();
 for(const stage of data.stages){const tr=document.createElement('tr');const a=document.createElement('td'),b=document.createElement('td'),c=document.createElement('td');
 const ratio=data.total?stage.count/data.total*100:0;a.textContent=stage.label;b.textContent=stage.kind;c.textContent=stage.count+' / '+ratio.toFixed(1)+'%';
 const bar=document.createElement('span'),fill=document.createElement('i');bar.className='bar';fill.style.width=ratio+'%';bar.append(fill);c.append(bar);tr.append(a,b,c);$('rows').append(tr);}
 }catch(error){$('error').textContent=error.message;}finally{$('enter').disabled=false;$('refresh').disabled=false;}
}
$('enter').onclick=()=>{secret=$('token').value.trim();refresh()};$('token').onkeydown=e=>{if(e.key==='Enter')$('enter').click()};$('refresh').onclick=refresh;
$('logout').onclick=()=>{secret='';$('token').value='';$('rows').replaceChildren();$('total').textContent='0';$('stats').hidden=true;$('login').hidden=false;$('error').textContent=''};
</script></html>`;
