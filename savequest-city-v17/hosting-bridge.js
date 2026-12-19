/* Only the standalone shared demo loads this bridge, before the application bundle. */
(()=>{
  'use strict';
  const TOKEN_KEY='savequest-v14-session-token',CACHE_KEY='savequest-v14-confirmed-state';
  const listeners=new Set();let token='',revision=0,profile=null,queue=Promise.resolve();
  // Measure elapsed time locally but use the server's timeline. Calibrate on
  // responses we already need, including each leaderboard refresh and save.
  let serverOffset=0,epoch=null;
  const now=()=>Date.now()+serverOffset;
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  const emit=event=>{for(const listener of listeners)try{listener(event);}catch{}};
  const storageRead=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  const storageWrite=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
  async function request(url,method='GET',body){
    const response=await fetch(url,{method,credentials:'same-origin',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    let result;try{result=await response.json();}catch{throw Error('The server returned an unreadable response.');}
    if(!response.ok){const error=Error(result.error||'The shared request failed.');error.status=response.status;throw error;}
    if(Number.isSafeInteger(result.serverNow))serverOffset=result.serverNow-Date.now();
    if(Number.isSafeInteger(result.marketStart))epoch=result.marketStart;
    return result;
  }
  function enqueue(work,source){const operation=queue.catch(()=>{}).then(work);queue=operation;return operation.catch(error=>{emit({type:'error',source,status:error.status||0,message:error.message});throw error;});}
  const host=window.openai||{};
  const ready=(async()=>{
    token=storageRead(TOKEN_KEY)||'';
    const session=await request('/api/session','POST',{});token=session.token;revision=session.revision;profile=clone(session.profile);storageWrite(TOKEN_KEY,token);
    host.widgetState=session.state?{privateContent:{...clone(session.state),profile:{name:profile.name,avatar:profile.avatar}}}:undefined;storageWrite(CACHE_KEY,JSON.stringify({revision,widgetState:host.widgetState||null}));
    host.setWidgetState=widget=>{
      let copy;try{copy=clone(widget);}catch{return Promise.reject(Error('Saved progress must be JSON.'));}
      return enqueue(async()=>{const result=await request('/api/state','POST',{revision,state:copy&&copy.privateContent});revision=result.revision;host.widgetState={...copy,privateContent:clone(result.state)};storageWrite(CACHE_KEY,JSON.stringify({revision,widgetState:host.widgetState}));emit({type:'state'});return clone(host.widgetState);},'state');
    };
    window.openai=host;return {profile:clone(profile),revision};
  })();
  const online={mode:'shared-demo',ready,now,marketStart:()=>epoch,getProfile:async()=>{await ready;return clone(profile);},saveProfile:async input=>{await ready;const copy=clone(input);return enqueue(async()=>{const result=await request('/api/profile','POST',{revision,name:copy.name,avatar:copy.avatar});revision=result.revision;profile=clone(result.profile);emit({type:'profile',profile:clone(profile)});return clone(profile);},'profile');},getLeaderboard:async()=>{await ready;return request('/api/leaderboard');},subscribe(listener){if(typeof listener!=='function')return ()=>{};listeners.add(listener);return ()=>listeners.delete(listener);}};
  window.SaveQuestOnline=Object.freeze(online);
})();
