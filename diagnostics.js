document.getElementById('diag').innerHTML='<details id="diagnostics"><summary>API diagnostics <span id="monitor">Idle</span></summary><p>Recent calls on this page. Only status, duration, model or action, request ID and a short error summary are recorded.</p><pre id="report">No requests yet.</pre><button type="button" id="copyLog">Copy report</button> <button type="button" id="clearLog">Clear</button></details>'
const logPanel=document.getElementById('diagnostics'),monitorLabel=document.getElementById('monitor'),reportBox=document.getElementById('report')
let entries=[]
document.getElementById('clearLog').onclick=()=>{entries=[];reportBox.textContent='No requests yet.';monitorLabel.textContent='Idle'}
document.getElementById('copyLog').onclick=async e=>{const b=e.target;try{await navigator.clipboard.writeText(reportBox.textContent);b.textContent='Copied'}catch{b.textContent='Select the report to copy'}setTimeout(()=>b.textContent='Copy report',2400)}
async function studioRequest(label,path,options){
 const start=Date.now(),elapsed=()=>((Date.now()-start)/1000).toFixed(1)+' s'
 const timer=setInterval(()=>monitorLabel.textContent='Waiting · '+elapsed(),500)
 let status='Network failure',detail='',good=false
 try{
 const r=await fetch(path,options)
 const upstream=r.headers.get('X-Upstream'),id=r.headers.get('X-Trace')
 status='App '+r.status+(upstream?' · '+(path==='/api/studio'&&label!=='enhance'?'fal':'NVIDIA')+' '+upstream:'')
 good=r.ok
 if(!good){
 const text=(await r.clone().text()).trim()
 detail=(!upstream&&!/^(Incorrect studio password|Configure NVIDIA_API_KEY|Wan requires|Timed out|Check |Choose |Could not |Provider connection)/.test(text))?'No provider status. Check Vercel logs.':text.slice(0,210).replace(/nvapi-\S+/gi,'[hidden]')
 }
 if(id&&/^[a-z0-9-]{1,100}$/i.test(id))detail+=' ID '+id
 return r
 }finally{
 clearInterval(timer);monitorLabel.textContent=status+' · '+elapsed()
 entries.unshift(new Date(start).toISOString()+'  '+label+'\n'+monitorLabel.textContent+'  '+detail)
 entries=entries.slice(0,12);reportBox.textContent=entries.join('\n\n')
 if(!good)logPanel.open=true
 }
}
