import {timingSafeEqual,createHash} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest()
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(code,msg)=>{res.statusCode=code;res.end(msg)}
 if(req.method!=='POST')return fail(405,'POST required')
 const {NVIDIA_API_KEY:key,STUDIO_PASSWORD:secret}=process.env
 if(!key||!secret||secret.length<16)return fail(503,'Configure NVIDIA_API_KEY and STUDIO_PASSWORD (16+ characters), then redeploy.')
 if(!timingSafeEqual(hash(secret),hash(String(req.headers['x-studio']||''))))return fail(401,'Incorrect studio password.')
 const {action,prompt,reference,id,resolution}=req.body||{}
 const valid=typeof prompt==='string'&&prompt.trim()&&prompt.length<=1500
 try{
 if(action==='enhance'&&valid){
 const r=await fetch('https://integrate.api.nvidia.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},signal:AbortSignal.timeout(55000),body:JSON.stringify({model:process.env.PROMPT_MODEL||'meta/llama-3.3-70b-instruct',messages:[{role:'system',content:'Rewrite as one concise cinematic image prompt under 100 words. Preserve character names and appearance, action, setting and composition. Add concrete lighting and lens details. Return only the prompt.'},{role:'user',content:prompt}],max_tokens:250,stream:false})})
 res.setHeader('X-Upstream',String(r.status))
 if(!r.ok)return fail(502,'Prompt model HTTP '+r.status+'. Original retained. Check PROMPT_MODEL.')
 const text=(await r.json()).choices?.[0]?.message?.content?.trim()
 return text?res.json({text:text.slice(0,1500)}):fail(502,'Empty response. Original retained.')
 }
 if(!process.env.FAL_KEY)return fail(503,'Wan requires a separate paid fal account. Set FAL_KEY and redeploy.')
 const start=action==='submit'
 if(start?(!valid||typeof reference!=='string'||reference.length>3600000||!reference.startsWith('data:image/jpeg;base64,/9j/')||!['480p','720p'].includes(resolution)):(!['status','result'].includes(action)||typeof id!=='string'||!/^[a-zA-Z0-9-]{8,100}$/.test(id)))return fail(400,'Check video input.')
 const path=start?'v2.2-a14b/image-to-video':'requests/'+id+(action==='status'?'/status':'')
 const r=await fetch('https://queue.fal.run/fal-ai/wan/'+path,{headers:{Authorization:'Key '+process.env.FAL_KEY,'Content-Type':'application/json'},method:start?'POST':'GET',signal:AbortSignal.timeout(45000),body:start?JSON.stringify({image_url:reference,prompt,resolution,num_frames:81,frames_per_second:16}):undefined})
 res.setHeader('X-Upstream',String(r.status))
 if(!r.ok)return fail(502,'fal HTTP '+r.status+'. Check fal queue and balance before retrying.')
 const d=await r.json()
 if(start&&d.request_id)return res.json({id:d.request_id})
 if(action==='status'&&d.status)return res.json({status:d.status})
 if(action==='result'&&d.video?.url?.startsWith('https://'))return res.json({url:d.video.url})
 return fail(502,'No result. Check your fal dashboard.')
 }catch{return fail(502,'Provider connection failed. Check your account before retrying.')}
}
