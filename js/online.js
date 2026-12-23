// Online play without a server: players' browsers connect straight to each other (WebRTC, introduced by public Nostr relays).
// Gives net.js the same small "room" interface that the claude.ai version uses.
const MAX=8,APP='nightfork-games/stampede-city/v2';
const clean=s=>s.normalize('NFKC').trim().toLowerCase();
export async function openRoom(code,opt={}){
  const lib=await import('./trystero.js');const key=clean(code||'');let shard=1,room,send,me=null,conn=()=>{},peers=()=>{},mine={},dirty=0,alive=1;const who=new Map();
  const st={open:!key,full:0,failed:0,relays:0};
  const all=()=>[...(me?[{peer:me,sameTab:true,kind:'viewer',presence:mine}]:[]),...[...who].map(([peer,presence])=>({peer,sameTab:false,kind:'viewer',presence}))];
  const tell=(joined=[],left=[])=>peers({peers:all(),joined,left});
  const flush=(target)=>{dirty=0;if(who.size||target)send?.send(mine,target?{target}:undefined)?.catch?.(()=>{})};
  function join(){st.failed=0;const r=room=lib.joinRoom({appId:APP,identity:'none',maxUsers:MAX,...(key?{password:key}:{}),...opt},key?'code':'open-'+shard);const live=()=>alive&&room===r;
    send=r.makeAction('p');send.onMessage((d,{peerId})=>{if(!live()||!d||typeof d!='object'||Array.isArray(d))return;who.set(peerId,d);tell()});
    r.getSelf().then(s=>{if(live()){me=s.peerId;tell()}}).catch(()=>{});
    r.onPeerJoin(({peerId})=>{if(!live())return;if(!who.has(peerId))who.set(peerId,{});flush(peerId);tell([{peer:peerId}])});
    r.onPeerLeave(({peerId})=>{if(!live())return;who.delete(peerId);tell([],[{peer:peerId}])});
    r.onError(e=>{if(!live())return;if(e.code=='room-full'){if(key){st.full=1;return}if(shard<12&&!who.size){shard++;me=null;room=null;r.leave().catch(()=>{});setTimeout(()=>alive&&join(),300)}}else if(e.code=='peer-connect-failed')st.failed=1})}
  join();
  setInterval(()=>{if(dirty)flush()},80);
  setInterval(()=>{const n=Object.values(lib.getRelaySockets()).filter(s=>s?.readyState===1).length;if(!!n!==!!st.relays||!st.told){st.told=1;conn(!!n||who.size>0)}st.relays=n},700);
  addEventListener('pagehide',()=>{alive=0;room?.leave().catch(()=>{})});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  return{st,code:key,
    async presence(o){let ch=0;for(const k in o){if(o[k]===null)delete mine[k];else mine[k]=o[k];ch=1}if(ch)dirty=1},
    onConnection(f){conn=f},onPeers(f){peers=f;if(me)tell()}}}
