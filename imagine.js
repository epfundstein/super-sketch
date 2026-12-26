// Only a reviewed text description goes to the free image endpoint.
const inspirations=['A golden puppy in a field of sunflowers','A butterfly resting on a pink hibiscus','A red and white lighthouse on a grassy bluff','A hummingbird flying through lavender','A sea turtle exploring a colorful coral reef','A hiker with a backpack by a mountain lake']
const artStyles={
 Photo:'Realistic nature photography, soft daylight, clear details and a simple background',
 Watercolor:'Detailed luminous botanical watercolor on white paper, delicate pigments',
 Pencil:'Detailed realistic graphite drawing, delicate fine light pencil lines, white paper',
 Storybook:'Charming storybook illustration with expressive shapes and soft gouache colors'
}
let lastDraft={idea:'',style:'Photo',ratio:'Square'},generating=null
const aiWait=()=>Math.max(0,Math.ceil((Number(get('imageAfter',0))-Date.now())/1000))
function ideaStudio(){
  let draft={...lastDraft}
  dialog('AI Studio','<div class="line"><h3>What would you like to draw?</h3>'+btn('surprise','Inspire me','Sparkles')+'</div><textarea id="idea" maxlength="240" rows="3" aria-label="Describe your picture" placeholder="A fox sleeping under purple flowers…"></textarea><p class="hint" id="ideaNote">Use imaginary scenes. Leave out names, faces of real people, addresses and other personal details.</p><h3>Choose a style</h3><div class="row">'+Object.keys(artStyles).map(s=>'<button class="chip grow" data-style="'+s+'">'+s+'</button>').join('')+'</div><div class="row">'+['Square','Landscape','Portrait'].map((s,i)=>'<button class="grow soft" data-ratio="'+s+'">'+ic(['Square','RectangleHorizontal','RectangleVertical'][i])+s+'</button>').join('')+'</div><div class="ai-note">'+ic('Info')+'<p>An adult reviews the words before sending them to Pollinations and checks the picture before you use it. Free, with a short wait between pictures.</p></div>'+btn('review','Review with an adult','WandSparkles','primary'),'medium')
  const box=$('idea');box.value=draft.idea
  function sync(){
    for(const k of ['style','ratio'])content.querySelectorAll('[data-'+k+']').forEach(el=>{
      el.classList.toggle('active',el.dataset[k]===draft[k]);el.setAttribute('aria-pressed',el.dataset[k]===draft[k])
    })
    draft.idea=box.value.trim().replace(/\s+/g,' ')
    $('review').disabled=draft.idea.length<3
    lastDraft={...draft}
  }
  box.oninput=sync;sync()
  for(const k of ['style','ratio'])content.querySelectorAll('[data-'+k+']').forEach(el=>el.onclick=()=>{draft[k]=el.dataset[k];sync()})
  on('surprise',()=>{let pool=inspirations.filter(m=>m!==box.value);box.value=pool[Math.floor(Math.random()*pool.length)];sync()})
  on('review',()=>{
    sync()
    const text=draft.idea.normalize('NFKC')
    if(/@|https?:|www\.|\d{4,}|(?:\d[\s().-]*){7}|\b(address|phone|school|email|my name|i live|nude|naked|nsfw|sex|sexy|porn|blood|gore|kill|weapon|gun|violence|lingerie|erotic|explicit|undress|topless|suicide|self.harm)\b/i.test(text)){
      $('ideaNote').textContent='Try a family-friendly scene without contact details, links or personal information.';$('ideaNote').classList.add('alert');box.focus();return
    }
    adultReview({...draft,idea:text})
  })
}
function adultReview(draft){
  const query=draft.idea+'. '+artStyles[draft.style]+'. Wholesome family-friendly art reference, fully clothed if people are present. No typography.'
  const [w,h]={Square:[768,768],Landscape:[896,640],Portrait:[640,896]}[draft.ratio]
  const url='https://image.pollinations.ai/prompt/'+encodeURIComponent(query)+'?width='+w+'&height='+h+'&safe=true&seed='+Math.floor(Math.random()*1e7)
  dialog('Adult review','<h3>Review the exact prompt</h3><div class="prompt">'+esc(query)+'</div><p>Generating sends this text and the selected format to <b>Pollinations</b>. The service also sees your network address. Treat prompts as public. No photos or artwork are uploaded.</p><p>Free results may include a watermark or unexpected content. A grown-up should check each picture. <a href="https://pollinations.ai/privacy" target="_blank" rel="noreferrer">Privacy</a> · <a href="https://pollinations.ai/terms" target="_blank" rel="noreferrer">Terms</a></p>'+toggle('adult','I’m an adult. I reviewed and approve this prompt.',false)+'<div class="row">'+btn('editIdea','Edit idea','Pencil')+btn('generate','Generate free','WandSparkles','primary grow')+'</div>','medium')
  const gen=$('generate'),approval=$('adult')
  function update(){
    if(!gen.isConnected||!sheet.open)return
    let wait=aiWait();gen.disabled=!approval.checked||wait>0
    gen.innerHTML=ic('WandSparkles')+(wait?'Wait '+wait+'s':'Generate free')
    if(wait)setTimeout(update,1000)
  }
  update();approval.onchange=()=>{gen.disabled=!approval.checked||aiWait()>0}
  on('editIdea',ideaStudio)
  on('generate',()=>{if(approval.checked&&!aiWait()&&!generating)requestArt(draft,url)})
}
sheet.addEventListener('close',()=>{if(!sheet.open&&generating)generating.abort()})
async function requestArt(draft,url){
  const controller=generating=new AbortController(),started=Date.now()
  dialog('Creating your picture','<div class="ai-busy"><div>'+ic('WandSparkles')+'</div><h3>Drawing from your idea…</h3><p id="elapsed">Waiting for Pollinations</p></div>'+btn('stop','Cancel','X'))
  const marker=$('elapsed')
  let timeout=false
  const limit=setTimeout(()=>{timeout=true;controller.abort()},90000),tick=setInterval(()=>marker.textContent='Waiting for Pollinations · '+Math.round((Date.now()-started)/1000)+'s',1000)
  on('stop',()=>{controller.abort();ideaStudio()})
  function activeRequest(){return sheet.open&&marker.isConnected}
  let failureMessage='The free service didn’t return a usable picture. Please try again in a little while.'
  try{
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,cache:'no-store',headers:{Accept:'image/*'}})
    if([402,429].includes(response.status)){
      let secs=clamp(Number(response.headers.get('retry-after'))||45,2,600)
      set('imageAfter',Date.now()+1000*secs)
      failureMessage='The free service is cooling down. Review the prompt again to see the countdown. No paid request was made.'
    }
    if(!response.ok||!/^image\/(png|jpeg|webp|avif)/i.test(response.headers.get('content-type')||''))throw Error()
    let blob=await response.blob()
    if(blob.size>16000000||!activeRequest())throw Error()
    const tempUrl=URL.createObjectURL(blob)
    try{
      const im=await imageFrom(tempUrl)
      if(Math.min(im.width,im.height)<200||im.width*im.height>6e6)throw Error()
      if(!activeRequest()||controller.signal.aborted)return
      set('imageAfter',started+45000);adultPreview(im,draft)
    }finally{URL.revokeObjectURL(tempUrl)}
  }catch(e){
    if(!activeRequest()||!timeout&&controller.signal.aborted)return
    if(timeout)failureMessage='The free service took over 90 seconds. Your idea is still here.'
    if(!navigator.onLine)failureMessage='Connect to the internet to generate. The built-in studies are available offline after they’ve been cached.'
    dialog('Couldn’t generate a picture','<p>'+failureMessage+'</p>'+btn('backIdea','Back to my idea','Pencil','primary')+btn('tryStudy','Browse built-in studies','BookOpen'))
    on('backIdea',ideaStudio);on('tryStudy',()=>library('Pencil studies'))
  }finally{clearInterval(tick);clearTimeout(limit);if(generating===controller)generating=null}
}
function adultPreview(im,draft){
  dialog('Adult preview','<div class="ai-busy" id="curtain"><div>'+ic('EyeOff')+'</div><h3>Picture ready</h3><p>Hand the screen to an adult to check the result first.</p>'+btn('reveal','Adult only · Reveal image','Eye','primary')+'</div><div id="result" class="stack" hidden><canvas class="previewpic" id="reviewPic"></canvas><p>Check the image before sharing it with a young artist. Discard it if it isn’t appropriate.</p>'+btn('approveImage','Approve & use for sketching','Check','primary')+'</div>'+btn('decline','Discard picture','Trash2'),'medium')
  on('reveal',()=>{
    $('curtain').hidden=true;$('result').hidden=false
    let c=$('reviewPic');c.width=im.width;c.height=im.height;ctx(c).drawImage(im,0,0)
  })
  on('approveImage',()=>{if(!$('result').hidden)convert(im,draft.idea.slice(0,45))})
  on('decline',ideaStudio)
}
on('imagine',ideaStudio)
