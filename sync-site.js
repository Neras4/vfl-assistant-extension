(()=> {
 const SITE="https://vfl-matchroom-6d27.adaptablekiwi32.chatgpt.site";
 if(location.origin!==SITE||window.top!==window)return;
 async function post(path,data,token){
  const headers={"content-type":"application/json"};if(token)headers["x-vfl-device-token"]=token;
  const res=await fetch(path,{method:"POST",credentials:"same-origin",headers,body:JSON.stringify(data),redirect:"error"});
  const result=await res.json();
  if(!res.ok||!result.ok)throw Error(result.error||"Ошибка сервера");return result;
 }
 function signal(ok,error){window.dispatchEvent(new CustomEvent("vfl-sync-result",{detail:{ok,error}}))}
 let pairing=false;
 document.addEventListener("click",async e=>{
  if(!e.isTrusted||!e.target.closest("#vfl-pair-extension")||pairing)return;
  pairing=true;
  try{
   const r=await post("/api/pair",{});
   const saved=await chrome.runtime.sendMessage({type:"vfl-save-pair",token:r.token});
   if(!saved?.ok)throw Error("Не удалось сохранить привязку в расширении");
   signal(true);
  }catch(e){signal(false,e.message)}finally{pairing=false}
 });
 chrome.runtime.onMessage.addListener((m,s,respond)=>{
  if(s.id!==chrome.runtime.id||m.type!=="vfl-deliver")return;
  post("/api/sync",m.snapshot,m.token).then(r=>{respond(r);signal(true)},e=>respond({ok:false,error:e.message}));return true;
 });
 window.dispatchEvent(new CustomEvent("vfl-extension-ready"));
 document.addEventListener("vfl-extension-probe",()=>window.dispatchEvent(new CustomEvent("vfl-extension-ready")));
})();
