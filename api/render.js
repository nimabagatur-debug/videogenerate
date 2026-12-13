import {timingSafeEqual,createHash} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest()
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(code,msg)=>{res.statusCode=code;res.end(msg)}
 if(req.method!=='POST')return fail(405,'POST required')
 const {NVIDIA_API_KEY:key,STUDIO_PASSWORD:secret}=process.env
 if(!key||!secret||secret.length<16)return fail(503,'Configure NVIDIA_API_KEY and STUDIO_PASSWORD (16+ characters), then redeploy.')
 if(!timingSafeEqual(hash(secret),hash(String(req.headers['x-studio']||''))))return fail(401,'Incorrect studio password.')
 const {mode='image2video',resolution,ratio,seconds,image,video,prompt,steps,keep='first'}=req.body||{}
 const still=mode==='text2image'
 if(!['image2video','text2video','video2video','text2image'].includes(mode)||!['256','480','720'].includes(resolution)||!['16_9','9_16','1_1','4_3','3_4'].includes(ratio)||typeof prompt!=='string'||!prompt.trim()||prompt.length>5000||(!still&&![1,2,4,6,8].includes(seconds))||(steps!=null&&(!Number.isInteger(steps)||steps<1||steps>100)))return fail(400,'Check mode, prompt and output settings.')
 const payload={model_mode:mode,prompt:prompt.trim(),resolution:resolution+'_'+ratio,num_inference_steps:steps??(still?50:35),num_frames:still?1:seconds*24+1}
 if(!still)payload.fps=24
 if(mode==='image2video'){
 if(typeof image!=='string'||image.length>4100000||!/^data:image\/jpeg;base64,\/9j\//.test(image))return fail(400,'Choose a smaller starting image.')
 payload.input_reference=image
 }
 if(mode==='video2video'){
 if(typeof video!=='string'||video.length>4100000||!video.startsWith('data:video/mp4;base64,')||Buffer.from(video.slice(22,54),'base64').toString('ascii',4,8)!=='ftyp'||!['first','last'].includes(keep))return fail(400,'Choose a valid MP4 under 3 MB.')
 payload.input_reference=video;payload.condition_video_keep=keep
 }
 try{
 const r=await fetch('https://ai.api.nvidia.com/v1/cosmos/nvidia/cosmos3-nano',{method:'POST',signal:AbortSignal.timeout(280000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)})
 res.setHeader('X-Upstream',String(r.status))
 const id=r.headers.get('nvcf-reqid')||r.headers.get('x-request-id')
 if(id&&/^[a-z0-9-]{1,100}$/i.test(id))res.setHeader('X-Trace',id)
 if(r.status!==200)return fail(502,'NVIDIA HTTP '+r.status+' · '+({202:'Queued without a completed output. Check provider activity before retrying.',400:'Input rejected. Check media and settings.',401:'Check the NVIDIA key in Vercel.',403:'Check access to Cosmos.',404:'Cosmos endpoint unavailable. Changing prompts will not fix a missing route.',413:'Input too large.',422:'Invalid parameters or unsupported media.',429:'Usage limit reached. Wait before retrying.',503:'Service temporarily unavailable.'}[r.status]||'No completed result. Check provider availability.'))
 const d=await r.json(),encoded=still?d.b64_image:d.b64_video
 if(typeof encoded!=='string')return fail(502,'NVIDIA returned no usable media field.')
 const b=Buffer.from(encoded.replace(/^data:[^,]+,/,''),'base64')
 if(still?!(b[0]===255&&b[1]===216):b.toString('ascii',4,8)!=='ftyp')return fail(502,'Unexpected media format.')
 res.setHeader('Content-Type',still?'image/jpeg':'video/mp4')
 for(let i=0;i<b.length;i+=65536)res.write(b.subarray(i,i+65536))
 res.end()
 }catch(e){if(!res.headersSent)fail(502,e.name==='TimeoutError'?'Timed out after 280 seconds. Check usage before retrying.':'Could not read NVIDIA response.');else res.end()}
}
