const $=id=>document.getElementById(id),mode=$('mode'),file=$('file'),go=$('run'),save=$('save')
let media='',version=0,url=''
function message(s){$('note').textContent=$('result').textContent=s}
function resetInput(){
 version++;media='';$('photo').hidden=$('original').hidden=true
 $('original').pause();$('original').removeAttribute('src');$('photo').removeAttribute('src')
}
mode.onchange=()=>{
 resetInput();file.value=''
 const m=mode.value,still=m==='text2image',clip=m==='video2video'
 $('source').hidden=m.startsWith('text');$('condition').hidden=!clip
 file.accept=clip?'video/mp4':'image/jpeg,image/webp,image/png'
 $('kind').textContent=clip?'Source MP4 · up to 3 MB':'Starting frame · JPG, WebP or PNG'
 $('length').hidden=still;$('steps').value=still?50:35
 go.textContent=still?'Generate image ↗':'Generate video ↗'
 message(url?'Previous result still shown. Download before generating again.':'Ready · '+mode.selectedOptions[0].text)
}
$('example').onclick=()=>{$('prompt').value=mode.value==='text2image'?'Wide photograph of a two-humped Bactrian camel crossing the Mongolian Gobi at sundown. Long shadows, soft windblown sand and distant violet ridges.':'A Bactrian camel walks slowly across the Gobi at sunset. A light breeze carries dust sideways. Fixed wide camera, natural movement and warm rim light.'}
file.onchange=async()=>{
 resetInput();const n=version,f=file.files[0];if(!f)return
 try{
 let data
 if(mode.value==='video2video'){
 if(f.size>3000000)throw Error('Choose a shorter MP4 up to 3 MB.')
 const bytes=await f.arrayBuffer()
 if(String.fromCharCode(...new Uint8Array(bytes,4,4))!=='ftyp')throw Error('Choose an MP4 file.')
 data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(Error('Video read failed.'));r.readAsDataURL(new Blob([bytes],{type:'video/mp4'}))})
 }else{
 if(f.size>25000000)throw Error('Choose an image under 25 MB.')
 const img=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,1280/Math.max(img.width,img.height))
 c.width=Math.round(s*img.width);c.height=Math.round(s*img.height)
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 data=c.toDataURL('image/jpeg',.9)
 }
 if(n!==version)return
 const el=$(mode.value==='video2video'?'original':'photo');el.src=data;el.hidden=false;media=data;message('Input ready. Match the output format to your source to minimize cropping.')
 }catch(e){if(n===version)message(e.message)}
}
$('movie').onerror=()=>{if(!$('movie').hidden)message('Preview unavailable. Download the MP4 and use a VP9-compatible player.')}
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 if(!$('pass').value){$('pass').focus();return message('Enter the studio password at the top.')}
 const m=mode.value,still=m==='text2image',data={mode:m,prompt:$('prompt').value.trim(),resolution:$('resolution').value,ratio:$('ratio').value,steps:+$('steps').value}
 if(!data.prompt)return message('Enter a prompt.')
 if(!still)data.seconds=+$('seconds').value
 if(!m.startsWith('text')&&!media)return message('Choose a valid input and wait for the preview.')
 if(m==='video2video'){data.video=media;data.keep=$('keep').value}
 if(m==='image2video')data.image=media
 $('fields').disabled=$('pass').disabled=true;const label=go.textContent
 let t=0;const timer=setInterval(()=>go.textContent='Waiting · '+(++t)+' s',1000)
 message('Request sent. Previous output remains until a new result arrives.')
 try{
 const r=await studioRequest(m,'/api/render',{method:'POST',headers:{'Content-Type':'application/json','X-Studio':$('pass').value},body:JSON.stringify(data)})
 if(!r.ok)throw Error((await r.text()).slice(0,240)||'HTTP '+r.status)
 const b=await r.blob()
 if(!b.size||b.type!==(still?'image/jpeg':'video/mp4'))throw Error('Unexpected output. Check diagnostics.')
 const next=URL.createObjectURL(b)
 if(still){const tmp=new Image();tmp.src=next;await tmp.decode()}
 $('movie').pause();if(url)URL.revokeObjectURL(url)
 url=next;save.href=url;save.download='Cosmos-'+Date.now()+(still?'.jpg':'.mp4')
 $('intro').hidden=true;$('picture').hidden=!still;$('movie').hidden=still
 $(still?'picture':'movie').src=url;save.hidden=false
 $('meta').textContent=m+' · '+data.resolution+' · '+data.ratio.replace('_',':')+' · '+(still?'JPEG':'MP4')
 message('Ready. Download before leaving or generating again.');$('view').scrollIntoView({block:'nearest'})
 }catch(e){message(e.message+(url?' Previous result still shown.':''))}finally{clearInterval(timer);$('fields').disabled=$('pass').disabled=false;go.textContent=label}
}
