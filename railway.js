const {railway,timeout}=require("./config");
class ApiError extends Error{constructor(message,status=502){super(message);this.status=status;}}
async function gql(token,kind,query,variables={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  const headers={"content-type":"application/json"};
  headers[kind==="project"?"Project-Access-Token":"Authorization"]=kind==="project"?token:`Bearer ${token}`;
  try{
    const r=await fetch(railway,{method:"POST",headers,body:JSON.stringify({query,variables}),signal:controller.signal});
    const j=await r.json().catch(()=>({}));
    if(!r.ok||j.errors?.length)throw new ApiError(j.errors?.map(x=>x.message).join("; ")||`Railway HTTP ${r.status}`,r.status||502);
    return j.data||{};
  }catch(e){if(e.name==="AbortError")throw new ApiError("Railway request timeout",504);throw e;}
  finally{clearTimeout(timer);}
}
async function verify(token){
  try{const d=await gql(token,"account","query{me{id name email}}");if(d.me)return {kind:"account",me:d.me};}catch(accountError){
    try{const d=await gql(token,"project","query{projectToken{projectId environmentId}}");if(d.projectToken?.projectId)return {kind:"project",scope:d.projectToken};}catch{}
    throw accountError;
  }
  throw new ApiError("Token tidak valid atau tidak memiliki akses.",401);
}
async function workspaces(token){
  const d=await gql(token,"account","query{apiToken{workspaces{id name}}}");
  return d.apiToken?.workspaces||[];
}
const PROJECT_FIELDS=`id name environments{edges{node{id name}}} services{edges{node{id name}}}`;
async function projects(token,kind,workspaceIds=[]){
  if(kind==="project"){
    const s=await gql(token,"project","query{projectToken{projectId}}");
    const id=s.projectToken?.projectId;
    if(!id)return [];
    const d=await gql(token,"project","query project($id:String!){project(id:$id){"+PROJECT_FIELDS+"}}",{id});
    return d.project?[d.project]:[];
  }
  const found=new Map();
  // Personal/account projects
  try{
    const d=await gql(token,"account","query{projects{edges{node{"+PROJECT_FIELDS+"}}}}");
    for(const e of d.projects?.edges||[])if(e.node?.id)found.set(e.node.id,e.node);
  }catch{}
  for(const wid of workspaceIds){
    try{
      const d=await gql(token,"account","query projects($workspaceId:String!){projects(workspaceId:$workspaceId){edges{node{"+PROJECT_FIELDS+"}}}}",{workspaceId:wid});
      for(const e of d.projects?.edges||[])if(e.node?.id)found.set(e.node.id,e.node);
    }catch(e){if(!found.size)throw e;}
  }
  return [...found.values()];
}
async function createProject(token,workspaceId,name){
  const d=await gql(token,"account",`mutation($input:ProjectCreateInput!){projectCreate(input:$input){id name}}`,{input:{workspaceId,name}});
  return d.projectCreate;
}
async function createService(token,projectId,name){
  const d=await gql(token,"account",`mutation($input:ServiceCreateInput!){serviceCreate(input:$input){id name}}`,{
    input:{projectId,name,source:{image:"ghcr.io/santosanro995-ai/icodevps:latest"}}
  });
  return d.serviceCreate;
}
async function upsertVariable(token,projectId,serviceId,environmentId,name,value){
  return gql(token,"account",`mutation($input:VariableUpsertInput!){variableUpsert(input:$input)}`,{
    input:{projectId,serviceId,environmentId,name,value}
  });
}
async function createEnvironment(token,projectId,name){
  const d=await gql(token,"account",`mutation($input:EnvironmentCreateInput!){environmentCreate(input:$input){id name}}`,{input:{projectId,name}});
  return d.environmentCreate;
}
async function variables(token,serviceId,environmentId){
  return gql(token,"account",`query($serviceId:String!,$environmentId:String!){variables(serviceId:$serviceId,environmentId:$environmentId)}`,{serviceId,environmentId});
}
async function setVariables(token,projectId,serviceId,environmentId,values){
  // Railway input shape used by the public API.
  return gql(token,"account",`mutation($input:VariableCollectionUpsertInput!){ variableCollectionUpsert(input:$input) }`,{
    input:{projectId,serviceId,environmentId,variables:values}
  });
}
async function deploy(token,serviceId,environmentId){
  return gql(token,"account",`mutation($serviceId:String!,$environmentId:String!){serviceInstanceDeployV2(serviceId:$serviceId,environmentId:$environmentId)}`,{serviceId,environmentId});
}
async function tcpProxy(token,serviceId,environmentId,applicationPort){
  return gql(token,"account",`mutation($input:TCPProxyCreateInput!){tcpProxyCreate(input:$input){id domain proxyPort applicationPort}}`,{
    input:{serviceId,environmentId,applicationPort}
  });
}
module.exports={ApiError,gql,verify,workspaces,projects,createProject,createService,createEnvironment,setVariables,upsertVariable,deploy,tcpProxy};
