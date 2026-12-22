const $=id=>document.getElementById(id);let projects=[],vps=[];
async function api(url,data){const r=await fetch(url,{method:data===undefined?"GET":"POST",headers:data===undefined?{}:{"content-type":"application/json"},body:data===undefined?undefined:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw Error(j.error||`HTTP ${r.status}`);return j}
function msg(id,text,type=""){const e=$(id);e.textContent=text;e.className="msg "+type}
function options(el,items,first){el.innerHTML="";let o=document.createElement("option");o.value="";o.textContent=first;el.append(o);for(const x of items){o=document.createElement("option");o.value=x.id;o.textContent=x.name||x.id;el.append(o)}}
function render(){const box=$("servers");$("total").textContent=vps.length;$("running").textContent=vps.filter(x=>x.status==="RUNNING").length;$("stopped").textContent=vps.length-$("running").textContent;if(!vps.length){box.className="empty";box.textContent="No VPS provisioned yet.";return}box.className="";box.innerHTML="";for(const v of vps){const card=document.createElement("article");card.className="server";const head=document.createElement("div");head.className="server-head";const name=document.createElement("div");name.className="server-name";name.textContent=v.serviceName||v.name;const st=document.createElement("span");st.className="status";st.textContent=v.status||"UNKNOWN";head.append(name,st);const access=document.createElement("div");access.className="access";for(const [k,val] of [["HOST",v.host||"Belum tersedia"],["PORT",v.port||"Belum tersedia"],["USERNAME",v.username||"root"],["PASSWORD",v.password||"Tersimpan di server"]]){const d=document.createElement("div"),s=document.createElement("small"),b=document.createElement("b");s.textContent=k;b.textContent=val;d.append(s,b);access.append(d)}const note=document.createElement("div");note.className="server-note";note.textContent=v.note||"SSH access will appear after TCP proxy setup.";card.append(head,access,note);
const deployBtn=document.createElement("button");
deployBtn.className="btn";
deployBtn.textContent="REDEPLOY";
deployBtn.onclick=async()=>{
  deployBtn.disabled=true;
  deployBtn.textContent="DEPLOYING...";
  try{
    await api("/api/vps/deploy",{id:v.id});
    note.textContent="Redeploy berhasil diminta ke Railway.";
    await loadVps();
  }catch(e){
    note.textContent=e.message;
  }finally{
    deployBtn.disabled=false;
    deployBtn.textContent="REDEPLOY";
  }
};
card.append(deployBtn);
if(v.status==="PROXY_PENDING" || v.status==="CREATED"){const btn=document.createElement("button");btn.className="btn";btn.textContent="RETRY TCP PROXY";btn.onclick=async()=>{btn.disabled=true;try{await api("/api/vps/tcp-proxy",{id:v.id,applicationPort:2222});await loadVps();}catch(e){note.textContent=e.message}finally{btn.disabled=false}};card.append(btn)}box.append(card)}}
async function loadProjects(){const d=await api("/api/projects",{});projects=d.projects||[];options($("project"),projects,"Select project");$("workspace").onchange=loadProjects}
$("connectForm").onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;msg("connectMsg","CONNECTING TO RAILWAY...");try{const d=await api("/api/connect",{token:$("token").value.trim()});options($("workspace"),d.workspaces||[],"Select workspace");msg("connectMsg",`CONNECTED · ${d.kind.toUpperCase()}`,"ok");await loadProjects();await loadVps()}catch(x){msg("connectMsg",x.message,"err")}finally{b.disabled=false}};
$("project").onchange=()=>{const p=projects.find(x=>x.id===$("project").value);options($("environment"),(p?.environments?.edges||[]).map(x=>x.node),"Select environment")};
$("createForm").onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;msg("createMsg","CREATING RAILWAY SERVICE...");try{const d=await api("/api/provision",{projectId:$("project").value,environmentId:$("environment").value,name:$("name").value,os:$("os").value,password:$("password").value,sshPort:"2222"});msg("createMsg",`VPS dibuat · ${d.vps.status}. Simpan password SSH sekarang.`,"ok");vps.unshift({...d.vps});render();$("password").value="";await loadProjects()}catch(x){msg("createMsg",x.message,"err")}finally{b.disabled=false}};
async function loadVps(){try{const d=await api("/api/vps",{});vps=d.vps||[];render()}catch{}}
$("refresh").onclick=async()=>{try{await loadProjects();await loadVps()}catch(e){msg("connectMsg",e.message,"err")}};
$("disconnect").onclick=async()=>{await api("/api/disconnect",{});$("token").value="";projects=[];vps=[];render();msg("connectMsg","DISCONNECTED")};
