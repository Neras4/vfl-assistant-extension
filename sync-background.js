const SITE="https://vfl-matchroom-6d27.adaptablekiwi32.chatgpt.site";
const isSite=s=>{try{return new URL(s.url).origin===SITE&&s.frameId===0}catch{return false}};
const isVfl=s=>{try{const u=new URL(s.url);return ["https://vfliga.com","https://www.vfliga.com"].includes(u.origin)&&u.pathname==="/managerzone.php"&&s.frameId===0}catch{return false}};
const storageReady=chrome.storage.local.setAccessLevel({accessLevel:"TRUSTED_CONTEXTS"});
async function route(m,s){
 await storageReady;
 if(m.type==="vfl-save-pair"&&isSite(s)){
  if(!/^[a-f0-9]{64}$/.test(m.token||""))return {ok:false,error:"Некорректная привязка"};
  await chrome.storage.local.set({vflDeviceToken:m.token});return {ok:true};
 }
 if(m.type==="vfl-sync"&&isVfl(s)){
  const {vflDeviceToken:token}=await chrome.storage.local.get("vflDeviceToken");
  if(!token)return {ok:false,error:"Открой Control Center и привяжи расширение."};
  const tabs=await chrome.tabs.query({url:SITE+"/*"});const target=tabs.find(t=>t.active)||tabs[0];
  if(!target){await chrome.tabs.create({url:SITE});return {ok:false,error:"Открыл Control Center. Войди и повтори синхронизацию."}}
  try{return await chrome.tabs.sendMessage(target.id,{type:"vfl-deliver",snapshot:m.snapshot,token},{frameId:0})}
  catch{return {ok:false,error:"Вкладка Control Center не готова. Обнови её и повтори."}}
 }
 return {ok:false,error:"Неавторизованный источник"};
}
chrome.runtime.onMessage.addListener((m,s,respond)=>{route(m,s).then(respond,()=>respond({ok:false,error:"Ошибка расширения"}));return true});
