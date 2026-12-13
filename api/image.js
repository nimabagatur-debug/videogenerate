import {timingSafeEqual,createHash} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest()
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(code,msg)=>{res.statusCode=code;res.end(msg)}
 if(req.method!=='POST')return fail(405,'POST required')
 const {NVIDIA_API_KEY:key,STUDIO_PASSWORD:secret}=process.env
 if(!key||!secret||secret.length<16)return fail(503,'Configure NVIDIA_API_KEY and STUDIO_PASSWORD (16+ characters), then redeploy.')
 if(!timingSafeEqual(hash(secret),hash(String(req.headers['x-studio']||''))))return fail(401,'Incorrect studio password.')
 const {model,prompt,size,seed,steps,reference}=req.body||{}
 if(!['flux.1-dev','flux.1-schnell','flux.2-klein-4b','flux-3-image-klein'].includes(model)||!['1024x1024','1024x576','576x1024'].includes(size)||typeof prompt!=='string'||!prompt.trim()||prompt.length>1500)return fail(400,'Check the prompt, size and model.')
 if(seed!=null&&(!Number.isInteger(seed)||seed<0||seed>2147483647))return fail(400,'Invalid seed')
 if(steps!=null&&(!Number.isInteger(steps)||steps<1||steps>50))return fail(400,'Invalid steps')
 if(reference&&(!['flux-3-image-klein'].includes(model)||typeof reference!=='string'||reference.length>3600000||!/^data:image\/jpeg;base64,\/9j\//.test(reference)))return fail(400,'Choose FLUX 3 and a smaller reference.')
 const [width,height]=size.split('x').map(Number)
 try{
 const r=await fetch('https://ai.api.nvidia.com/v1/genai/black-forest-labs/'+model,{method:'POST',signal:AbortSignal.timeout(270000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({prompt:prompt.trim(),width,height,...(model.startsWith("flux.1")?{mode:"base"}:{}),...(seed!=null?{seed}:{}),...(steps?{steps}:{}),...(reference?{image:[reference]}:{})})})
 res.setHeader('X-Upstream',String(r.status))
 const id=(r.headers.get('nvcf-reqid')||r.headers.get('x-request-id')||'').replace(/[^a-z0-9-]/ig,'').slice(0,80)
 if(id)res.setHeader('X-Trace',id)
 if(r.status!==200)return fail(502,model+' · NVIDIA HTTP '+r.status+' — '+({202:'Still queued. No image returned yet.',400:'Request rejected. Try a square image and shorter prompt.',401:'Check NVIDIA_API_KEY in Vercel.',403:'Check model access.',404:'Endpoint unavailable. Try the other model.',422:'Input rejected. Try square format.',429:'Rate limit reached. Wait before retrying.'}[r.status]||'No image returned.')+(id?' · Request '+id:''))
 let b
 if(r.headers.get('content-type')?.startsWith('image/'))b=Buffer.from(await r.arrayBuffer())
 else{
 const d=await r.json()
 const item=d.artifacts?.[0]??d.data?.[0]??d.images?.[0]??d
 const s=typeof item==='string'?item:item.base64||item.b64_json||item.image||item.b64_image||item.image_base64||item.image_b64
 if(typeof s!=='string')return fail(502,'NVIDIA returned no usable image. Try a different prompt or model.')
 b=Buffer.from(s.replace(/^data:image\/[^,]+,/,''),'base64')
 }
 const type=b[0]===255&&b[1]===216?'jpeg':b.toString('ascii',1,4)==='PNG'?'png':b.toString('ascii',8,12)==='WEBP'?'webp':null
 if(!type)return fail(502,'Unexpected NVIDIA image format.')
 res.setHeader('Content-Type','image/'+type)
 for(let i=0;i<b.length;i+=65536)res.write(b.subarray(i,i+65536))
 res.end()
 }catch(e){if(!res.headersSent)fail(502,e.name==='TimeoutError'?'Timed out after 270 seconds.':'Could not read the NVIDIA response.');else res.end()}
}
