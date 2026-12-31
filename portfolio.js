/* Website navigation, persistent theme, and catalogue interactions. */
(() => {
  const root=document.documentElement,themeButton=document.querySelector('.theme-toggle');
  function setTheme(name,persist=false){
    root.dataset.theme=name;
    if(themeButton){
      themeButton.setAttribute('aria-label',name==='dark'?'Switch to light mode':'Switch to dark mode');
      themeButton.title=themeButton.getAttribute('aria-label');
      themeButton.querySelector('.theme-icon').textContent=name==='dark'?'☀':'◐';
    }
    if(persist)try{localStorage.setItem('portfolio-theme',name)}catch(e){}
  }
  setTheme(root.dataset.theme==='dark'?'dark':'light');
  themeButton?.addEventListener('click',()=>setTheme(root.dataset.theme==='dark'?'light':'dark',true));
  const menu=document.querySelector('.menu'),nav=document.querySelector('.links');
  if(menu&&nav){
    menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}));
  }
  const progress=document.querySelector('.reading-progress span');
  let framePending=false;
  function scrollUpdate(){
    const total=root.scrollHeight-innerHeight;
    if(progress)progress.style.width=(total>0?Math.max(0,Math.min(100,scrollY/total*100)):0)+'%';
    framePending=false;
  }
  addEventListener('scroll',()=>{if(!framePending){framePending=true;requestAnimationFrame(scrollUpdate)}},{passive:true});
  addEventListener('resize',scrollUpdate,{passive:true});scrollUpdate();
  if(document.body.classList.contains('gallery-page')===false&&nav&&'IntersectionObserver' in window){
    const anchors=[...nav.querySelectorAll('a[href^="#"]')];
    const matching=new Map(anchors.map(a=>[a.hash.slice(1),a]));
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting&&matching.has(entry.target.id)){
        for(const a of anchors){a.classList.toggle('active',a===matching.get(entry.target.id));if(a===matching.get(entry.target.id))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
      }
    },{rootMargin:'-20% 0px -55% 0px'});
    document.querySelectorAll('section.content').forEach(s=>observer.observe(s));
  }
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('reveal-in');reveal.unobserve(e.target)}}),{threshold:.12});
    document.querySelectorAll('.preview-card,.analysis-card,.project,.role').forEach(e=>reveal.observe(e));
  }
  document.querySelectorAll('img[data-external-preview]').forEach(img=>{
    const fallback=()=>img.parentElement.classList.add('preview-unavailable');
    img.addEventListener('error',fallback);
    if(img.complete&&!img.naturalWidth)fallback();
  });
  const dataScript=document.getElementById('design-data');
  if(!dataScript)return;
  const data=JSON.parse(dataScript.textContent);
  const cards=[...document.querySelectorAll('.design-card')],filters=[...document.querySelectorAll('.filter-chip')],search=document.getElementById('project-search');
  const more=document.getElementById('more-projects'),empty=document.getElementById('empty-state'),count=document.getElementById('result-count');
  let category='All',limit=12,matches=data.slice(),active=null,returnFocus=null;
  const dialog=document.getElementById('project-dialog'),photo=document.getElementById('dialog-image'),title=document.getElementById('dialog-title'),description=document.getElementById('dialog-description'),cat=document.getElementById('dialog-category'),model=document.getElementById('dialog-model'),prev=document.getElementById('prev-project'),next=document.getElementById('next-project'),index=document.getElementById('dialog-index');
  function update(reset=false){
    if(reset)limit=12;
    const query=search.value.trim().toLowerCase();
    matches=data.filter(d=>(category==='All'||d.category===category)&&(!query||(d.title+' '+d.category+' '+d.description).toLowerCase().includes(query)));
    const show=new Set(matches.slice(0,limit).map(d=>d.id));
    cards.forEach(c=>{c.hidden=!show.has(Number(c.dataset.id))});
    filters.forEach(f=>f.setAttribute('aria-pressed',String(f.dataset.category===category)));
    count.textContent=matches.length+' project'+(matches.length===1?'':'s')+(matches.length>limit?' · showing '+limit:'');
    more.hidden=matches.length<=limit;empty.hidden=matches.length!==0;
  }
  filters.forEach(f=>f.addEventListener('click',()=>{category=f.dataset.category;update(true)}));
  search.addEventListener('input',()=>update(true));
  more.addEventListener('click',()=>{const old=limit;limit+=12;update();const first=cards.find(c=>Number(c.dataset.id)===matches[old]?.id);first?.querySelector('button')?.focus({preventScroll:true})});
  document.getElementById('clear-filters').addEventListener('click',()=>{category='All';search.value='';update(true);search.focus()});
  photo.referrerPolicy='no-referrer';
  photo.addEventListener('error',()=>{photo.hidden=true;photo.parentElement.classList.add('dialog-preview-unavailable')});
  function showProject(id,from){
    const d=data.find(d=>d.id===Number(id));if(!d)return;
    if(!dialog.open)returnFocus=from||document.activeElement;
    active=d.id;photo.hidden=false;photo.parentElement.classList.remove('dialog-preview-unavailable');photo.src=d.image;photo.alt=d.title;title.textContent=d.title;cat.textContent=d.category;
    description.textContent=d.description;model.hidden=!d.link;
    if(d.link)model.href=d.link;else model.removeAttribute('href');
    const seq=matches.some(x=>x.id===d.id)?matches:data,position=seq.findIndex(x=>x.id===d.id);
    index.textContent=(position+1)+' of '+seq.length;prev.disabled=position<=0;next.disabled=position>=seq.length-1;
    if(!dialog.open){dialog.showModal();document.body.classList.add('dialog-open');document.getElementById('close-dialog').focus()}
  }
  function step(dir){
    if(active===null)return;
    const seq=matches.some(x=>x.id===active)?matches:data;const pos=seq.findIndex(x=>x.id===active)+dir;
    if(seq[pos])showProject(seq[pos].id);
  }
  document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>showProject(b.dataset.open,b)));
  prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
  document.getElementById('close-dialog').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{document.body.classList.remove('dialog-open');active=null;if(returnFocus&&typeof returnFocus.focus==='function')returnFocus.focus({preventScroll:true})});
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}else if(e.key==='ArrowRight'){e.preventDefault();step(1)}});
  update();
  const deepLink=location.hash.match(/^#project-(\d+)$/);
  if(deepLink){const id=Number(deepLink[1]),position=data.findIndex(d=>d.id===id);if(position>=limit){limit=Math.ceil((position+1)/12)*12;update()}if(position>=0)requestAnimationFrame(()=>showProject(id));}
})();
