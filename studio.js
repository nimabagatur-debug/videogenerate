const $=id=>document.getElementById(id),p=$('prompt'),model=$('model'),go=$('run'),grid=$('grid'),dl=$('download')
let wan=false,busy=false,ref='',current,shots=[],halt=false,old='',job='',imageText='',videoText='',db
function say(s){$('note').textContent=$('msg').textContent=s}
function show(x){
 current=x
 $('intro').hidden=$('clip').hidden=true
 $('clip').pause()
 $('preview').hidden=dl.hidden=$('tools').hidden=false
 $('preview').src=dl.href=x.url
 dl.download='Frame-'+x.id+'.'+x.blob.type.split('/')[1]
 $('meta').textContent=x.model+' · '+x.size+' · '+(x.seed==null?'auto seed':'seed '+x.seed)+' · '+new Date(x.id).toLocaleString()
 for(const b of grid.children)b.classList.toggle('on',b.title===String(x.id))
 $('note').textContent=x.prompt
}
function draw(){
 grid.replaceChildren();$('empty').hidden=!!shots.length
 for(const x of shots){
 const b=document.createElement('button'),im=new Image()
 im.src=x.url;im.alt=x.prompt;b.title=String(x.id);b.onclick=()=>{if(!busy)show(x)};b.append(im);grid.append(b)
 }
}
function write(x,del=false){
 if(!db)return
 try{const store=db.transaction('frames','readwrite').objectStore('frames')
 const req=del?store.delete(x.id):store.put({...x,url:undefined})
 req.onerror=()=>{$('empty').hidden=false;$('empty').textContent='Local save failed. Download your image now.'}
 }catch{say('Storage unavailable. Download this frame now.')}
}
try{
 const req=indexedDB.open('frame-studio',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('frames',{keyPath:'id'})
 req.onsuccess=()=>{db=req.result;const q=db.transaction('frames').objectStore('frames').getAll()
 q.onsuccess=()=>{if(shots.length)return;shots=q.result.reverse().map(x=>({...x,url:URL.createObjectURL(x.blob)}));draw();if(shots.length&&!busy&&!current)show(shots[0])}}
 req.onerror=()=>say('Local history unavailable. Download your images.')
}catch{say('History unavailable in this browser.')}
function mode(v){
 if(busy||wan===v)return
 if(v)imageText=p.value;else videoText=p.value
 p.value=v?videoText:imageText;wan=v;document.body.classList.toggle('wan',v)
 $('wan').classList.toggle('on',v);$('still').classList.toggle('on',!v)
 $('title').textContent=v?'Motion prompt':'Shot prompt';$('undo').hidden=true
 $('hint').textContent=v?'Video links may expire. Save the MP4 promptly.':'Each image is a separate NVIDIA request.'
 $('paid').checked=false;button()
}
function button(){go.textContent=wan?'Submit paid video ↗':+$('count').value>1?'Generate '+$('count').value+' images ↗':'Generate image ↗'}
$('count').onchange=button
$('wan').onclick=()=>mode(true);$('still').onclick=()=>mode(false)
$('gobi').onclick=()=>{p.value=wan?'Both robots walk away across the desert, feet disturbing fine dust. Fixed wide shot, wind lifts the scarf, natural mechanical strides.':'Wide low-angle photograph of K-17 and little PIP-01 walking away through the Mongolian Gobi at sunset. Low amber sunlight outlines both robots against distant slate ridges, wind carries sand across their tracks. 24 mm lens, natural film grain.';if(!wan){$('size').value='1024x576';$('keep').checked=true;$('cast').open=true}}
function setRef(data){
 ref=data;$('attached').hidden=!ref;$('file').value=''
 if(ref){$('thumb').src=data;model.value='flux-3-image-klein'}else $('thumb').removeAttribute('src')
 model.disabled=!!ref
}
async function reference(file){
 if(!file||busy)return
 lock(true)
 try{
 if(file.size>25000000)throw Error()
 const img=await createImageBitmap(file),s=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement('canvas')
 c.width=Math.round(img.width*s);c.height=Math.round(img.height*s)
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 setRef(c.toDataURL('image/jpeg',.9));say('Reference attached. Image edits use FLUX 3.')
 }catch{say('Unable to read this image. Try a smaller JPG.')}finally{lock(false)}
}
$('file').onchange=e=>reference(e.target.files[0])
$('clear').onclick=()=>setRef('')
$('use').onclick=()=>reference(current.blob)
$('animate').onclick=()=>{mode(true);reference(current.blob)}
$('preview').onclick=()=>window.open(current.url,'_blank','noopener')
$('reuse').onclick=()=>{
 if(busy)return
 mode(false);setRef('');const x=current
 model.value=x.model;p.value=x.prompt;$('size').value=x.size;$('seed').value=x.seed??'';$('steps').value=x.steps??'';$('keep').checked=false;$('count').value='1';button()
 say(x.edited?'Settings restored. Reattach the original reference.':'Prompt and settings restored.')
}
$('remove').onclick=()=>{
 if(busy||!confirm('Delete this frame from this browser?'))return
 write(current,true);URL.revokeObjectURL(current.url);shots=shots.filter(x=>x!==current);draw()
 if(shots.length)show(shots[0]);else{current=null;$('preview').hidden=dl.hidden=$('tools').hidden=true;$('intro').hidden=false;$('meta').textContent='Preview';say('Frame removed.')}
}
function lock(on){
 busy=on;for(const el of document.querySelectorAll('input,select,textarea,button'))el.disabled=on
 model.disabled=on||!!ref;$('stop').disabled=false;if(!on)button()
}
async function call(data,image=false){
 const r=await studioRequest(data.model||data.action,image?'/api/image':'/api/studio',{method:'POST',headers:{'Content-Type':'application/json','X-Studio':$('pass').value},body:JSON.stringify(data)})
 if(!r.ok)throw Error((await r.text()).slice(0,250)||'HTTP '+r.status)
 return image?r.blob():r.json()
}
async function work(label,fn){
 if(busy)return
 if(!$('pass').value){$('pass').focus();return say('Enter the studio password at the top.')}
 lock(true);halt=false;let t=0;const timer=setInterval(()=>go.textContent=label+' · '+(++t)+' s',1000)
 go.textContent=label;say(label)
 try{await fn()}catch(e){say(e.message)}finally{clearInterval(timer);lock(false);$('stop').hidden=true}
}
$('enhance').onclick=()=>work('Enhancing',async()=>{
 if(!p.value.trim())throw Error('Enter a prompt first.')
 old=p.value;const d=await call({action:'enhance',prompt:old});p.value=d.text;$('undo').hidden=false;say('Review the rewritten prompt before generating.')
})
$('undo').onclick=()=>{p.value=old;$('undo').hidden=true}
$('stop').onclick=()=>{halt=true;$('stop').hidden=true;say('Stopping after this request.')}
function track(id){
 job=id;$('resume').hidden=!id;$('job').textContent=id?'Pending job '+id:''
 try{localStorage.setItem('frameJob',id)}catch{}
}
try{track(localStorage.getItem('frameJob')||'')}catch{}
async function poll(){
 for(let i=0;i<100;i++){
 const d=await call({action:'status',id:job})
 if(d.status==='COMPLETED'){
 const {url}=await call({action:'result',id:job})
 $('clip').src=dl.href=url;dl.removeAttribute('download');dl.target='_blank';dl.rel='noopener'
 $('preview').hidden=$('intro').hidden=$('tools').hidden=true
 $('clip').hidden=dl.hidden=false;$('meta').textContent='Wan 2.2 · fal';track('');say('Video ready. Open Download to save your clip.');return
 }
 if(!['IN_QUEUE','IN_PROGRESS'].includes(d.status))throw Error('Job status: '+d.status)
 say('Wan · '+d.status);await new Promise(r=>setTimeout(r,4500))
 }
 say('Still pending. Check the existing job again later.')
}
$('resume').onclick=()=>work('Checking job',poll)
go.onclick=()=>work(wan?'Wan video':'Generating',async()=>{
 const prompt=[p.value.trim(),!wan&&$('keep').checked?$('notes').value.trim():''].filter(Boolean).join('\n')
 if(!p.value.trim()||prompt.length>1500)throw Error('Enter a prompt. Combined limit including notes is 1,500 characters.')
 if(wan){
 if(!ref||!$('paid').checked)throw Error('Attach a frame and authorize the paid render.')
 if(job&&!confirm('Another job is saved. Replace its tracking ID and pay for a new job?'))return say('Submission canceled.')
 $('paid').checked=false
 track((await call({action:'submit',prompt,reference:ref,resolution:$('res').value})).id);return poll()
 }
 const n=+$('count').value
 if(!$('steps').checkValidity()||!$('seed').checkValidity()||Number($('seed').value)+n-1>2147483647)throw Error('Check seed and steps in sampling settings.')
 $('stop').hidden=n===1
 for(let i=0;i<n&&!halt;i++){
 const args={model:model.value,prompt,size:$('size').value,seed:$('seed').value===''?null:Number($('seed').value)+i,steps:Number($('steps').value)||null}
 say('Image '+(i+1)+' of '+n+' · '+args.model)
 const blob=await call({...args,reference:ref},true),url=URL.createObjectURL(blob),im=new Image()
 im.src=url;await im.decode()
 const x={...args,id:Date.now(),edited:!!ref,blob,url};shots.unshift(x);write(x)
 if(shots.length>30){const last=shots.pop();write(last,true);URL.revokeObjectURL(last.url)}
 draw();show(x)
 }
 dl.removeAttribute('target');say(halt?'Batch stopped. Completed frames are in history.':'Ready · Select a frame to reuse or animate.')
 $('view').scrollIntoView({block:'nearest'})
})
