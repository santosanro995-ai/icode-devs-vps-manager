const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto");
const cfg=require("./config"),R=require("./railway");
let session=null;
const instances=new Map();
function send(res,status,data){const b=JSON.stringify(data);res.writeHead(status,{"content-type":"application/json; charset=utf-8","content-length":Buffer.byteLength(b),"cache-control":"no-store"});res.end(b);}
function body(req){return new Promise((resolve,reject)=>{let s="";req.on("data",c=>{s+=c;if(s.length>1e6){reject(new Error("Request terlalu besar"));req.destroy();}});req.on("end",()=>{try{resolve(s?JSON.parse(s):{});}catch{reject(new Error("JSON tidak valid"));}});req.on("error",reject);});}
function auth(){if(!session)throw Object.assign(new Error("Hubungkan Railway terlebih dahulu."),{status:401});if(session.kind!=="account")throw Object.assign(new Error("Fitur provisioning membutuhkan Account Token."),{status:403});return session;}
async function api(req,res,url){
 if(req.method==="GET"&&url==="/api/status")return send(res,200,{connected:!!session,kind:session?.kind||null});
 if(req.method==="POST"&&url==="/api/connect"){
  const b=await body(req),token=String(b.token||"").trim();if(!token)return send(res,400,{error:"Token wajib diisi"});
  const verified=await R.verify(token);
  const ws=verified.kind==="account"?await R.workspaces(token):[];
  session={token,kind:verified.kind,me:verified.me||null,scope:verified.scope||null,workspaces:ws};
  return send(res,200,{success:true,kind:session.kind,me:session.me,scope:session.scope,workspaces:ws});
 }
 if(req.method==="POST"&&url==="/api/disconnect"){session=null;return send(res,200,{success:true});}
 if(req.method==="POST"&&url==="/api/projects"){
  if(!session)throw Object.assign(new Error("Belum terhubung"),{status:401});
  const b=await body(req),ids=b.workspaceId?[b.workspaceId]:(session.workspaces||[]).map(x=>x.id);
  return send(res,200,{projects:await R.projects(session.token,session.kind,ids),workspaces:session.workspaces||[]});
 }
 if(req.method==="POST"&&url==="/api/provision"){
  const s=auth(),b=await body(req);
  const projectId=String(b.projectId||""),environmentId=String(b.environmentId||"");
  const name=String(b.name||"ICODEDEVS-VPS").trim().slice(0,60);
  const password=String(b.password||"");
  const os=String(b.os||"debian12");
  const images={
   debian12:"ghcr.io/santosanro995-ai/icodevps:debian12",
   ubuntu2204:"ghcr.io/santosanro995-ai/icodevps:ubuntu2204",
   ubuntu2404:"ghcr.io/santosanro995-ai/icodevps:ubuntu2404"
  };
  const image=images[os];
  if(!image)return send(res,400,{error:"Pilihan OS tidak valid."});
  const port=2222;
  if(!projectId||!environmentId)return send(res,400,{error:"Pilih project dan environment terlebih dahulu."});
  if(!/^[A-Za-z0-9!@#$%^&*()_+=.-]{12,64}$/.test(password))return send(res,400,{error:"Password wajib 12–64 karakter dan memakai karakter yang didukung."});
  if(port<1||port>65535)return send(res,400,{error:"Port SSH tidak valid."});
  // Deploy a prebuilt SSH-enabled LinuxServer OpenSSH container.
  const service=await R.createService(s.token,projectId,name,image);
  const envs={
   ROOT_PASSWORD:password,
   
   TZ:"Asia/Jakarta"
  };
  for(const [key,value] of Object.entries(envs)){
   await R.upsertVariable(s.token,projectId,service.id,environmentId,key,value);
  }
  const record={id:crypto.randomUUID(),serviceId:service.id,serviceName:service.name||name,projectId,environmentId,username:"root",password,os,host:null,port:null,applicationPort:2222,status:"DEPLOYING",createdAt:new Date().toISOString(),note:"SSH container dibuat. Deploy dan pembuatan TCP Proxy sedang diproses."};
  instances.set(record.id,record);
  await R.deploy(s.token,service.id,environmentId);
  try{
   const proxy=await R.tcpProxy(s.token,service.id,environmentId,2222);
   const info=proxy?.tcpProxyCreate||{};
   record.host=info.domain||info.host||null;
   record.port=info.proxyPort||info.port||null;
   record.status=record.host&&record.port?"SSH_READY":"DEPLOYING";
   record.note=record.host&&record.port?"SSH proxy dibuat. Tunggu deployment berstatus aktif sebelum login.":"Deployment diminta; Railway belum mengembalikan host/port TCP Proxy.";
  }catch(proxyError){
   record.status="PROXY_PENDING";
   record.note="Container dan deployment sudah dibuat, tetapi TCP Proxy gagal dibuat: "+proxyError.message;
  }
  return send(res,201,{success:true,vps:record});
 }
 if(req.method==="POST"&&url==="/api/vps"){
  auth();return send(res,200,{vps:[...instances.values()].map(v=>({...v,password:"••••••••"}))});
 }
 if(req.method==="POST"&&url==="/api/vps/deploy"){
  const s=auth(),b=await body(req),v=instances.get(String(b.id||""));
  if(!v)return send(res,404,{error:"VPS tidak ditemukan"});
  const result=await R.deploy(s.token,v.serviceId,v.environmentId);
  v.status="DEPLOY_REQUESTED";
  return send(res,200,{success:true,result,vps:{...v,password:"••••••••"}});
 }
 if(req.method==="POST"&&url==="/api/vps/tcp-proxy"){
  const s=auth(),b=await body(req),v=instances.get(String(b.id||""));
  if(!v)return send(res,404,{error:"VPS tidak ditemukan"});
  const port=Number(v.applicationPort||2222);
  const result=await R.tcpProxy(s.token,v.serviceId,v.environmentId,port);
  v.host=result?.tcpProxyCreate?.domain||null;
  v.port=result?.tcpProxyCreate?.proxyPort||null;
  v.status="PROXY_CREATED";
  return send(res,200,{success:true,result,vps:{...v,password:"••••••••"}});
 }
 return send(res,404,{error:"Endpoint tidak ditemukan"});
}
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8"};
http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 try{
  if(u.pathname.startsWith("/api/"))return await api(req,res,u.pathname);
  const rel=u.pathname==="/"?"/index.html":decodeURIComponent(u.pathname);
  const file=path.resolve(__dirname,"public","."+rel),base=path.resolve(__dirname,"public")+path.sep;
  if(!file.startsWith(base))return send(res,403,{error:"Forbidden"});
  fs.readFile(file,(e,d)=>{if(e)return send(res,404,{error:"File tidak ditemukan"});res.writeHead(200,{"content-type":types[path.extname(file)]||"application/octet-stream"});res.end(d);});
 }catch(e){console.error("[API]",e.message);send(res,e.status||500,{error:e.message});}
}).listen(cfg.port,cfg.host,()=>console.log(`ICODEDEVS VPS MANAGEMENT aktif di http://${cfg.host}:${cfg.port}`));
