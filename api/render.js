import {timingSafeEqual,createHash} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest()
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(code,msg)=>{res.statusCode=code;res.end(msg)}
 if(req.method!=='POST')return fail(405,'POST required')
 const {NVIDIA_API_KEY:key,STUDIO_PASSWORD:secret}=process.env
 if(!key||!secret||secret.length<16)return fail(503,'Configure NVIDIA_API_KEY and STUDIO_PASSWORD (16+ characters), then redeploy.')
 if(!timingSafeEqual(hash(secret),hash(String(req.headers['x-studio']||''))))return fail(401,'Incorrect studio password.')
 const {resolution,ratio,seconds,image,prompt}=req.body||{}
 if(!['480','720'].includes(resolution)||!['16_9','9_16','1_1'].includes(ratio)||![2,4,6,8].includes(seconds)||typeof prompt!=='string'||!prompt.trim()||prompt.length>5000||typeof image!=='string'||image.length>4000000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(image))return fail(400,'Check image, prompt and settings.')
 try{
 const r=await fetch('https://ai.api.nvidia.com/v1/cosmos/nvidia/cosmos3-nano',{method:'POST',signal:AbortSignal.timeout(285000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({model_mode:'image2video',input_reference:image,prompt,resolution:resolution+'_'+ratio,fps:24,num_frames:24*seconds+1,num_inference_steps:35})})
 if(r.status!==200)return fail(502,'NVIDIA HTTP '+r.status+' • '+({401:'Check server API key.',403:'Check model access.',404:'Endpoint unavailable.',429:'Usage limit reached.'}[r.status]||'No completed video. Check NVIDIA Playground.'))
 const video=Buffer.from((await r.json()).b64_video||'','base64')
 if(video.toString('ascii',4,8)!=='ftyp')return fail(502,'NVIDIA did not return an MP4.')
 res.setHeader('Content-Type','video/mp4')
 for(let i=0;i<video.length;i+=65536)res.write(video.subarray(i,i+65536))
 res.end()
 }catch(e){if(!res.headersSent)fail(502,e.name==='TimeoutError'?'Render timed out. Try 2 seconds at 480p.':'Unable to retrieve video from NVIDIA.');else res.end()}
}
