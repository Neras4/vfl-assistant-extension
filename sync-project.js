/* Compact allowlisted snapshot; never send session credentials or raw HTML. */
(function(g){
const str=(v,n=250)=>typeof v==="string"?v.slice(0,n):null;
const id=v=>typeof v==="string"&&/^\d{1,12}$/.test(v)?v:typeof v==="number"&&Number.isSafeInteger(v)&&v>0?String(v):null;
const num=(v,min=0,max=1e10)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max?v:null;
const clean=(v,n=250)=>{const s=str(v,n);return s&&/\b(?:ws_token|access_token|refresh_token|authorization|cookie|password|sessionid)\s*[:=]/i.test(s)?null:s};
const stats=v=>Object.fromEntries(["averageRating","games","goals","assists","yellowCards","redCards"].map(k=>[k,num(v?.[k])]));
const ratings=v=>Object.fromEntries(["vs","s11","s14","s17"].map(k=>[k,num(v?.[k])]));
const matchURL=v=>{try{const u=new URL(v);if(!["https://vfliga.com","https://www.vfliga.com"].includes(u.origin)||u.pathname!=="/viewmatch.php")return null;const day=id(u.searchParams.get("day")),m=id(u.searchParams.get("match_id"));return day&&m?"https://vfliga.com/viewmatch.php?day="+day+"&match_id="+m:null}catch{return null}};
function project(d, ownId){
 d={...d,ownerTeamId:ownId};
 if(!d||!["vfl-own-team-context","vfl-opponent-context"].includes(d.kind))throw Error("Неверный тип снимка");
 const own=d.kind==="vfl-own-team-context",entity=id(own?d.teamId:d.opponentId),club=id(d.ownerTeamId);
 if(!entity||!club||(own&&entity!==club)||(!own&&entity===club))throw Error("Неверные ID команды");
 if(!/^0\.5\.(?:11|12)$/.test(d.exporterVersion??""))throw Error("Неподдерживаемая версия расширения");
 const stamp=Date.parse(d.generatedAt);
 if(!Number.isFinite(stamp)||stamp>Date.now()+300000)throw Error("Недопустимая дата снимка");
 const input=d.roster?.players;
 if(!Array.isArray(input)||!input.length||input.length>100)throw Error("Ростер пуст или слишком велик");
 const seen=new Set(),players=input.map(a=>{const pid=id(a?.id);if(!pid||seen.has(pid)||id(a?.teamId)!==entity)throw Error("Дублированный ID игрока или игрок другого клуба");seen.add(pid);return {id:pid,teamId:entity,name:clean(a.name),country:clean(a.country),position:clean(a.position,40),age:num(a.age,16,100),strength:num(a.strength,0,10000),fatigue:num(a.fatigue,0,100),form:num(a.form,1,200),formTrend:["rising","falling"].includes(a.formTrend)?a.formTrend:null,realStrength:num(a.realStrength,0,10000),specials:Array.isArray(a.specials)?a.specials.slice(0,4).map(x=>clean(x,30)).filter(Boolean):clean(a.specials,100),selectedStats:a.selectedStats?stats(a.selectedStats):null}});
 const matches=(Array.isArray(d.recentMatches)?d.recentMatches:[]).slice(0,30).map(m=>({url:matchURL(m?.url),day:num(m?.day),matchId:id(m?.matchId),text:clean(m?.text,12000),error:m?.error?"Ошибка сбора":null})).filter(m=>m.url);
 const details=(Array.isArray(d.playerDetails)?d.playerDetails:[]).slice(0,100).filter(p=>seen.has(id(p?.playerId))).map(p=>({playerId:id(p.playerId),info:{style:clean(p.info?.style,80),role:clean(p.info?.role,100),usefulness:p.info?.usefulness?{percent:num(p.info.usefulness.percent,0,100),minutes:num(p.info.usefulness.minutes),targetMinutes:num(p.info.usefulness.targetMinutes)}:null,playedInRow:num(p.info?.playedInRow),salaryPerTour:own?num(p.info?.salaryPerTour):null}}));
 return {kind:d.kind,ownerTeamId:club,teamId:own?entity:null,opponentId:own?null:entity,exporterVersion:d.exporterVersion,generatedAt:new Date(stamp).toISOString(),depth:d.depth==="deep"?"deep":"normal",team:{teamName:clean(d.team?.teamName),finance:own?num(d.team?.finance):null,ratings:ratings(d.team?.ratings)},roster:{players},rosterSeasonStats:own&&d.rosterSeasonStats?{scope:{season:num(d.rosterSeasonStats.scope?.season),sort:num(d.rosterSeasonStats.scope?.sort)},players:(Array.isArray(d.rosterSeasonStats.players)?d.rosterSeasonStats.players:[]).slice(0,100).filter(s=>seen.has(id(s?.playerId))).map(s=>({playerId:id(s.playerId),...stats(s)}))}:null,recentMatches:matches,playerDetails:details};
}

 g.VFL_SYNC={project};
 if(typeof module!=="undefined")module.exports={project};
})(globalThis);
