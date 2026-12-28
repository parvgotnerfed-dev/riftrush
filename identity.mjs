// Public OAuth web client ID only. Leave empty for guest-only deployments.
export const googleClientId='631238683372-76sf2caagncicadp0hkt454n1bjvsg04.apps.googleusercontent.com'
let api,session,nonce
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const json=s=>JSON.parse(new TextDecoder().decode(decode(s)))
const utf8=s=>new TextEncoder().encode(s)

// Verification only selects a local save slot. Never use this browser
// state to authorize a server request or establish trust between peers.
async function profileKey(token,expected){
 const parts=token.split('.')
 if(parts.length!==3||!expected)throw Error()
 const [head,body,sig]=parts,header=json(head)
 if(header.alg!=='RS256'||typeof header.kid!=='string')throw Error()
 const res=await fetch('https://www.googleapis.com/oauth2/v3/certs',{credentials:'omit',signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error()
 const key=(await res.json()).keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&k.use==='sig')
 if(!key)throw Error()
 const pub=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,decode(sig),utf8(head+'.'+body)))throw Error()
 const p=json(body),now=Date.now()/1000
 if(!['https://accounts.google.com','accounts.google.com'].includes(p.iss)||
    p.aud!==googleClientId||p.nonce!==expected||typeof p.sub!=='string'||!p.sub||
    !Number.isFinite(p.exp)||p.exp<=now||!Number.isFinite(p.iat)||p.iat>now+90)throw Error()
 const digest=await crypto.subtle.digest('SHA-256',utf8('riftrush:'+p.sub))
 return 'profile.'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
function loadGoogle(){
 if(!api)api=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  const timer=setTimeout(()=>{script.remove();reject()},12000)
  script.src='https://accounts.google.com/gsi/client'
  script.async=true
  script.onload=()=>{clearTimeout(timer);resolve(window.google?.accounts?.id)}
  script.onerror=()=>{clearTimeout(timer);script.remove();reject()}
  document.head.append(script)
 }).catch(e=>{api=null;throw e})
 return api
}
export function signOut(){
 session=null;nonce=null
 window.google?.accounts?.id.disableAutoSelect()
}
export async function showSignIn(el,select){
 if(!googleClientId||!el)return
 const current=session={el,select}
 const fail=()=>{if(current===session&&el.isConnected)el.textContent='Google sign-in unavailable. You can still play as a guest.'}
 el.textContent='Loading Google sign-in…'
 try{
  const id=await loadGoogle()
  if(!el.isConnected||session!==current)return
  if(!nonce){
   nonce=crypto.randomUUID()
   id.initialize({client_id:googleClientId,nonce,auto_select:false,callback:async response=>{
    const active=session
    if(!active?.el.isConnected||!nonce)return
    const expected=nonce
    active.el.textContent='Checking Google account…'
    try{
     const key=await profileKey(response.credential,expected)
     if(session!==active||!active.el.isConnected||expected!==nonce)return
     nonce=null;session=null;active.select(key)
    }catch{
     if(active.el.isConnected)active.el.textContent='Sign-in failed. Reopen your profile to try again.'
    }
   }})
  }
  el.replaceChildren()
  id.renderButton(el,{theme:'outline',size:'large',shape:'pill',text:'signin_with'})
 }catch{nonce=null;fail()}
}
