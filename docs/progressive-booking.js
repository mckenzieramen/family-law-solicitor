/* Progressive consultation inquiry: preferred time -> details -> review.
   Existing Firebase clientInbox submission remains unchanged. Slots are requests,
   NOT confirmed bookings: no server-side reservation service exists yet. */
(() => {
 let mounted=null;
 function init(){
  const form=document.querySelector('.client-home #consultation-form');
  if(!form||form===mounted)return;
  const fields=form.querySelector('.consultation-fields');
  const calendar=form.querySelector('.premium-booking');
  const footer=form.querySelector('.consultation-footer');
  if(!fields||!calendar||!footer)return;
  mounted=form;
  const iconPaths={person:'<circle cx="12" cy="7" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3z"/>',phone:'<path d="M5 3h4l2 5-3 2a14 14 0 0 0 6 6l2-3 5 2v4c0 5-18-1-18-14z"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',pin:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',topic:'<path d="M12 3v17M5 21h14M3 7h18M6 7l-4 8h8L6 7Zm12 0-4 8h8l-4-8Z"/>',message:'<path d="M21 11a9 9 0 0 1-9 9H4l2-4a9 9 0 1 1 15-5Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'};
  function fieldIcon(type){const el=document.createElement('span');el.className='prevail-field-icon';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[type]+'</svg>';return el;}
  const mapping={firstName:'person',lastName:'person',phone:'phone',email:'mail',postcode:'pin',newClient:'calendar',topic:'topic',message:'message'};
  for(const [name,type] of Object.entries(mapping)){const input=fields.querySelector('[name="'+name+'"]');if(!input)continue;const wrap=document.createElement('span');wrap.className='prevail-icon-field';input.before(wrap);wrap.append(fieldIcon(type),input);}
  const timesHeading=calendar.querySelector('.premium-times h3,.premium-times h4,.premium-times strong');if(timesHeading){timesHeading.prepend(fieldIcon('clock'));timesHeading.classList.add('prevail-time-heading');}
  const preferred=fields.querySelector('input[name="preferredTime"]');
  const timeLabel=preferred?.closest('label');
  if(timeLabel)timeLabel.hidden=true;
  const steps=document.createElement('div');steps.className='prevail-reference-progress';
  steps.innerHTML='<span data-step="1"><b>01</b><span>Your Information</span></span><span data-step="2"><b>02</b><span>Date &amp; Time</span></span>';
  const heading=form.querySelector('h3');heading?.before(steps);
  const controls=document.createElement('div');controls.className='premium-booking-navigation';
  controls.innerHTML='<button type="button" class="premium-back" hidden>Back</button><button type="button" class="premium-next" disabled>Next</button>';
  footer.before(controls);
  const back=controls.querySelector('.premium-back'),next=controls.querySelector('.premium-next'),submit=footer.querySelector('button[type="submit"]');
  if(submit){submit.textContent='Finish';submit.setAttribute('aria-label','Finish');}
  const review=document.createElement('div');review.className='premium-booking-review';review.hidden=true;
  footer.before(review);
  const originalContinue=calendar.querySelector('[data-continue]');
  if(originalContinue)originalContinue.hidden=true;
  let step=1;
  let transitioning=false;
  function updateNextState(){
   const ready=step===2?Boolean(preferred?.value):step===1 && [...fields.querySelectorAll('[required]')].every(field=>field.checkValidity());
   next.disabled=transitioning||!ready;
   next.setAttribute('aria-disabled',String(transitioning||!ready));
   back.disabled=transitioning;if(submit)submit.disabled=step!==2||transitioning||form.dataset.sending==='1';
  }
  preferred?.addEventListener('change',updateNextState);
  fields.addEventListener('input',updateNextState);
  fields.addEventListener('change',updateNextState);
  function show(n){
   const changed=n!==step;
   step=n;if(heading)heading.textContent=n===1?'Your information':'Choose your preferred time';form.classList.toggle('booking-step-2',n===2);fields.hidden=n!==1;calendar.hidden=n!==2;review.hidden=n!==3;
   if(changed){const scroller=form.closest('.consultation-frame-body');if(scroller)scroller.scrollTo({top:0,behavior:'auto'});}
   updateNextState();
   back.hidden=n===1;next.hidden=n===2;footer.hidden=n!==2;if(n===2){footer.prepend(back);}else{controls.prepend(back);}if(submit)submit.disabled=n!==2||form.dataset.sending==='1';
   next.setAttribute('aria-label','Swipe to Schedule');
   for(const item of steps.children){
    const id=Number(item.dataset.step),completed=n===2&&id===1;
    if(id===n)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');item.classList.toggle('active',id===n);item.classList.toggle('completed',completed);item.classList.remove('completing');item.removeAttribute('aria-busy');
    const badge=item.querySelector('b');if(badge){if(!badge.dataset.number)badge.dataset.number=badge.textContent;badge.textContent=completed?'✓':badge.dataset.number;}
   }
   if(changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const panel=n===1?fields:n===2?calendar:review;
    panel.animate?.([{opacity:0,transform:n===2?'translateX(48px)':'translateX(-48px)'},{opacity:1,transform:'translateX(0)'}],{duration:340,easing:'cubic-bezier(.22,.8,.25,1)'});
   }
   if(n===3){
    const data=new FormData(form),v=k=>String(data.get(k)||'').trim();
    const row=(title,value)=>{const p=document.createElement('p'),strong=document.createElement('strong');strong.textContent=title+': ';p.append(strong,document.createTextNode(value||'Not provided'));return p;};
    review.replaceChildren(row('Name',[v('firstName'),v('lastName')].join(' ')),row('Email',v('email')),row('Phone',v('phone')),row('Topic',v('topic')),row('Preferred consultation',v('preferredTime')?v('preferredTime').replace('T',' ')+' Sydney local time':'No time selected'),row('How can we help?',v('message')));
    const info=document.createElement('p');info.className='premium-booking-disclaimer';info.textContent='Submitting sends an inquiry to the firm. Your appointment is not booked until the firm confirms it.';review.append(info);
   }
  }
  const email=fields.querySelector('input[name="email"]');
  const emailDomainSuggestions={
   'gmial.com':'gmail.com',
   'gamil.com':'gmail.com',
   'gmai.com':'gmail.com',
   'hotmial.com':'hotmail.com',
   'outlok.com':'outlook.com',
   'yaho.com':'yahoo.com'
  };
  email.addEventListener('input',()=>email.setCustomValidity(''));
  function validateDetails(){
   email.setCustomValidity('');
   const address=email.value.trim();
   const at=address.lastIndexOf('@');
   const domain=address.slice(at+1).toLowerCase();
   const suggested=Object.hasOwn(emailDomainSuggestions,domain) && emailDomainSuggestions[domain];
   if(at>0 && suggested) email.setCustomValidity('Please check your email address. Did you mean '+address.slice(0,at+1)+suggested+'?');

   const required=[...fields.querySelectorAll('[required]')];
   for(const field of required){if(!field.reportValidity())return false;}
   return true;
  }
  async function advance(to){
   if(transitioning||to===step)return;
   if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){show(to);return;}
   transitioning=true;updateNextState();
   const first=steps.querySelector('[data-step="1"]'),second=steps.querySelector('[data-step="2"]');
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   try{
    if(to===2){
     first.classList.add('step-loading');first.setAttribute('aria-busy','true');
     await wait(340);
     first.classList.remove('step-loading');first.removeAttribute('aria-busy');
     first.classList.add('step-tick');first.querySelector('b').textContent='✓';
     await wait(180);
     steps.classList.add('step-travel');
     await wait(380);
     second.classList.add('step-arrival');
    }
    const panel=step===1?fields:calendar;
    if(panel.animate)await panel.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:to===2?'translateX(-48px)':'translateX(48px)'}],{duration:180,easing:'ease-in'}).finished.catch(()=>{});
   }finally{
    first.classList.remove('step-loading','step-tick');first.removeAttribute('aria-busy');
    steps.classList.remove('step-travel');transitioning=false;show(to);
    setTimeout(()=>second.classList.remove('step-arrival'),380);
   }
  }
  next.addEventListener('click',()=>{
   if(transitioning)return;
   if(step===1){if(!validateDetails())return;advance(2);}
   else if(step===2){if(!preferred.value){const status=calendar.querySelector('[data-status]');if(status)status.textContent='Please select a preferred date and time before continuing.';return;}advance(1);}
  });
  back.addEventListener('click',()=>advance(1));
  submit?.addEventListener('click',e=>{e.preventDefault();if(step!==2||transitioning||form.dataset.sending==='1')return;if(!preferred?.value){const hint=calendar.querySelector('.prevail-time-hint');if(hint){hint.textContent='Please select a date and preferred time first.';hint.style.color='#a92323';}return;}if(!form.checkValidity()){show(1);form.reportValidity();return;}form.requestSubmit(submit);});
  form.addEventListener('submit',e=>{if(step!==2||!preferred?.value||!validateDetails()){e.preventDefault();e.stopImmediatePropagation();if(step!==2)show(1);}},true);
  const result=form.querySelector('#consultation-result');
  if(result){const observer=new MutationObserver(()=>{if(/Inquiry received/i.test(result.textContent||'')){document.querySelector('.booking-workflow-dialog')?.close();show(1);}});observer.observe(result,{childList:true,characterData:true,subtree:true});}
  form.addEventListener('prevail:booking-open',()=>{show(1);});
  function slider(button,label){
   if(!button)return;
   button.classList.add('prevail-swipe');
   button.innerHTML='<span class="swipe-thumb" aria-hidden="true">»</span><span class="swipe-label">'+label+'</span><span class="swipe-end" aria-hidden="true">»</span>';
   let start=null,travel=0,allow=false;
   const reset=()=>{start=null;button.style.setProperty('--swipe-x','0px');};
   button.addEventListener('pointerdown',e=>{if(button.disabled||e.button!==0||!e.target.closest('.swipe-thumb'))return;start=e.clientX;travel=Math.max(1,button.clientWidth-54);button.setPointerCapture(e.pointerId);e.preventDefault();});
   button.addEventListener('pointermove',e=>{if(start===null)return;button.style.setProperty('--swipe-x',Math.max(0,Math.min(travel,e.clientX-start))+'px');});
   button.addEventListener('pointerup',e=>{if(start===null)return;const done=e.clientX-start>=travel*.8;reset();if(done&&!button.disabled){allow=true;button.click();allow=false;}});
   button.addEventListener('pointercancel',reset);
   button.addEventListener('click',e=>{if(!allow&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  slider(next,'Swipe to Schedule');
  show(1);
 }
 new MutationObserver(()=>{if(document.querySelector('.client-home #consultation-form .premium-booking'))init();}).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog{width:min(760px,calc(100vw - 28px))!important;max-height:92dvh!important;border:1px solid #e4dbcd!important;border-radius:16px!important;background:#fffdf9!important;box-shadow:0 20px 70px #102a3a33!important}
html body .booking-workflow-dialog::backdrop{background:#102a3a80!important}
html body .booking-workflow-dialog .consultation-frame-top{background:#f8f5ee!important;color:#102a3a!important;padding:16px 22px!important;border-bottom:1px solid #e4dbcd!important}
html body .booking-workflow-dialog .consultation-frame-body{padding:20px!important;background:#fffdf9!important;overflow:auto!important}
html body #consultation-form{background:#fffdf9!important;box-shadow:none!important;border:0!important;padding:0!important;color:#102a3a!important}
html body #consultation-form [hidden]{display:none!important}
html body #consultation-form .premium-booking-steps{display:flex!important;gap:8px!important;margin:16px 0 24px!important;padding:0!important;background:transparent!important}
html body #consultation-form .premium-booking-steps>span{flex:1!important;display:flex!important;align-items:center!important;gap:7px!important;border:0!important;border-bottom:2px solid #e4dbcd!important;border-radius:0!important;background:transparent!important;padding:10px 2px!important;color:#62594f!important;font:500 12px/1.4 system-ui!important}
html body #consultation-form .premium-booking-steps>span.active{border-color:#a4814e!important;color:#102a3a!important}
html body #consultation-form .premium-booking-steps b{background:#eee7da!important;color:#795b32!important;border-radius:50%!important;width:25px!important;height:25px!important;display:grid!important;place-items:center!important;flex:none!important}
html body #consultation-form .premium-booking{padding:0!important;border:0!important;box-shadow:none!important;background:transparent!important}
html body #consultation-form .premium-booking-grid{display:grid!important;grid-template-columns:1.1fr 1fr!important;gap:20px!important}
html body #consultation-form :is(.premium-calendar,.premium-times,.premium-booking-review){background:#fff!important;border:1px solid #e4dbcd!important;border-radius:12px!important;padding:14px!important;box-shadow:none!important}
html body #consultation-form :is(.premium-calendar-days,.premium-time-grid) button{border-radius:8px!important;box-shadow:none!important;min-height:40px!important;font:500 13px system-ui!important}
html body #consultation-form :is(.premium-calendar-days,.premium-time-grid) button[aria-pressed=true]{background:#102a3a!important;color:white!important;border-color:#102a3a!important}
html body #consultation-form .premium-booking-navigation{display:flex!important;gap:10px!important;justify-content:flex-end!important;margin-top:20px!important}
html body #consultation-form .premium-next,html body #consultation-form button[type=submit]{background:#102a3a!important;color:white!important;border:0!important;border-radius:9px!important;padding:13px 20px!important;box-shadow:none!important}
html body #consultation-form .premium-next:disabled{opacity:.45!important}
html body #consultation-form .consultation-fields :is(input,select,textarea){background:white!important;border:1px solid #d9d1c4!important;border-radius:8px!important;box-shadow:none!important;min-height:44px!important}
html body #consultation-form .premium-booking-footer{background:transparent!important;border:0!important;padding:12px 0!important}
@media(max-width:600px){html body .booking-workflow-dialog .consultation-frame-body{padding:14px!important}html body #consultation-form .premium-booking-grid{grid-template-columns:1fr!important;gap:12px!important}html body #consultation-form .premium-booking-steps>span{font-size:11px!important}html body #consultation-form .premium-next{flex:1!important}}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body #consultation-form .premium-booking-steps{display:flex!important;flex-direction:row!important;grid-template-columns:none!important;justify-content:stretch!important;gap:12px!important;margin:8px 0 20px!important}
html body #consultation-form .premium-booking-steps>span{order:0!important;flex:1 1 0!important;display:flex!important;flex-direction:row!important;justify-content:flex-start!important;align-items:center!important;min-height:40px!important;padding:8px!important}
html body #consultation-form .premium-booking-steps>[data-step="1"]{order:1!important}
html body #consultation-form .premium-booking-steps>[data-step="2"]{order:2!important}
html body #consultation-form .premium-booking-steps>span>span{background:none!important;color:#102a3a!important;padding:0!important;border:0!important;font-size:13px!important}
html body #consultation-form .consultation-fields{gap:12px 16px!important;margin:0!important}
html body #consultation-form .consultation-fields label{margin:0!important;padding:0!important;gap:5px!important}
html body #consultation-form .consultation-fields textarea{min-height:76px!important;height:76px!important}
html body #consultation-form h3{font-size:22px!important;margin:0 0 8px!important}
html body #consultation-form .premium-booking-navigation{position:sticky!important;bottom:0!important;background:#fffdf9!important;padding:12px 0!important;margin:12px 0 0!important;z-index:3!important}
html body #consultation-form .premium-booking-navigation:has(button:not([hidden])){display:flex!important}
html body #consultation-form .premium-booking-navigation button[hidden]{display:none!important}
html body #consultation-form .consultation-footer{margin:8px 0 0!important;padding:10px 0!important}
@media(max-width:600px){html body #consultation-form .consultation-fields{grid-template-columns:1fr!important;gap:10px!important}html body #consultation-form .premium-booking-steps>span>span{font-size:11px!important}}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog{width:min(680px,calc(100vw - 24px))!important;max-height:calc(100dvh - 24px)!important;background:#fcfaf7!important;border-radius:14px!important}
html body .booking-workflow-dialog .consultation-frame-top{padding:12px 24px!important;background:#fcfaf7!important}
html body .booking-workflow-dialog .consultation-frame-body{padding:16px 24px!important;max-height:calc(100dvh - 90px)!important;overflow-y:auto!important;overscroll-behavior:contain}
html body #consultation-form{background:#fcfaf7!important}
html body #consultation-form h3{font:400 28px/1.15 Georgia,serif!important;margin:0 0 8px!important}
html body #consultation-form .premium-booking-steps{margin:0 0 14px!important;gap:12px!important}
html body #consultation-form .premium-booking-steps>span{min-height:30px!important;padding:5px 0!important}
html body #consultation-form .premium-booking-steps b{width:22px!important;height:22px!important;font-size:11px!important}
html body #consultation-form .consultation-fields:not([hidden]){display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px 18px!important}
html body #consultation-form .consultation-fields label{font:500 12px/1.3 system-ui,sans-serif!important;color:#62594f!important;gap:3px!important}
html body #consultation-form .consultation-fields :is(input,select,textarea){font-size:16px!important;line-height:1.25!important;min-height:36px!important;height:36px!important;padding:5px 2px!important;border:0!important;border-bottom:1px solid #cfc5b6!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;width:100%!important;box-sizing:border-box!important}
html body #consultation-form .consultation-fields :is(input,select,textarea):focus{outline:0!important;border-bottom:2px solid #a4814e!important}
html body #consultation-form .consultation-fields textarea{height:58px!important;min-height:58px!important;background:#f5f1eb!important;padding:8px!important;border-radius:4px!important;resize:vertical}
html body #consultation-form .premium-booking-navigation{position:static!important;margin:10px 0 0!important;padding:4px 0!important;background:transparent!important}
html body #consultation-form .premium-next,html body #consultation-form button[type=submit]{display:flex!important;align-items:center!important;justify-content:space-between!important;width:100%!important;min-height:46px!important;border-radius:5px!important;padding:12px 18px!important;font:500 14px/1.3 system-ui!important;letter-spacing:.02em!important;background:#102a3a!important;color:#fff!important;transition:background .18s ease!important}
html body #consultation-form .premium-next::after{content:"";width:9px;height:9px;border-top:1.5px solid #d8bf99;border-right:1.5px solid #d8bf99;transform:rotate(45deg);margin-left:12px}
html body #consultation-form .premium-next:not(:disabled):hover{background:#234557!important}
html body #consultation-form .premium-next[hidden],html body #consultation-form [hidden]{display:none!important}
@media(max-width:600px){html body .booking-workflow-dialog{width:calc(100vw - 12px)!important;max-height:calc(100dvh - 12px)!important}html body .booking-workflow-dialog .consultation-frame-top{padding:10px 14px!important}html body .booking-workflow-dialog .consultation-frame-body{padding:10px 14px!important;max-height:calc(100dvh - 70px)!important}html body #consultation-form .consultation-fields:not([hidden]){grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px 12px!important}html body #consultation-form .consultation-fields :is(input,select,textarea){font-size:16px!important}html body #consultation-form .consultation-message{grid-column:1/-1!important}html body #consultation-form h3{font-size:23px!important}}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog .consultation-frame-top{border-bottom:1px solid #e7dfd3!important}
html body #consultation-form .premium-booking-steps{margin:0 0 18px!important;gap:16px!important}
html body #consultation-form .premium-booking-steps>span{border-bottom:1px solid #ded5c7!important;padding:0 0 9px!important}
html body #consultation-form .premium-booking-steps>span.active{border-bottom:2px solid #a4814e!important}
html body #consultation-form .premium-booking-steps>span.active b{background:#102a3a!important;color:white!important}
html body #consultation-form h3{font:400 27px/1.15 Georgia,serif!important;letter-spacing:-.025em!important;margin:0 0 16px!important}
html body #consultation-form .consultation-fields:not([hidden]){gap:12px 20px!important}
html body #consultation-form .consultation-fields label{font-weight:500!important;letter-spacing:.015em!important}
html body #consultation-form .consultation-message{grid-column:1/-1!important}
html body #consultation-form .premium-next,html body #consultation-form button[type=submit]{min-height:48px!important;border-radius:6px!important;font-weight:600!important;letter-spacing:.01em!important}
html body #consultation-form .premium-next:focus-visible,html body #consultation-form button[type=submit]:focus-visible{outline:2px solid #a4814e!important;outline-offset:3px!important}
html body #consultation-form .premium-back{background:transparent!important;color:#102a3a!important;border:1px solid #d8cebd!important;border-radius:6px!important;padding:9px 16px!important}
html body #consultation-form .premium-booking-head{padding:0!important;margin:0 0 10px!important;background:transparent!important;border:0!important}
html body #consultation-form .premium-booking-grid{gap:12px!important}
html body #consultation-form :is(.premium-calendar,.premium-times){padding:10px!important;border-radius:8px!important}
html body #consultation-form :is(.premium-calendar-days,.premium-time-grid) button{min-height:34px!important;border-radius:5px!important}
html body #consultation-form .premium-booking-status{font-size:12px!important;line-height:1.4!important}
html body #consultation-form .premium-booking-footer{padding:6px 0!important;margin:0!important}
@media(max-width:600px){html body #consultation-form h3{font-size:23px!important;margin-bottom:12px!important}html body #consultation-form .consultation-fields:not([hidden]){gap:8px 12px!important}html body #consultation-form .premium-booking-steps{margin-bottom:12px!important}html body #consultation-form .premium-calendar-days button{min-height:30px!important}html body #consultation-form .premium-time-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent='html body .booking-workflow-dialog .consultation-frame-body{overflow-x:hidden!important}';document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body #consultation-form button.prevail-swipe{position:relative!important;display:flex!important;justify-content:center!important;align-items:center!important;border:1px solid #b79a6b!important;border-radius:999px!important;height:52px!important;padding:0 48px!important;overflow:hidden!important;background:#102a3a!important;color:white!important;user-select:none!important}
html body #consultation-form button.prevail-swipe[hidden]{display:none!important}
html body #consultation-form button.prevail-swipe::after{display:none!important}
html body #consultation-form .swipe-thumb{position:absolute;left:4px;top:4px;width:42px;height:42px;border-radius:50%;background:#fff;color:#102a3a;display:grid;place-items:center;font-size:30px;line-height:1;transform:translateX(var(--swipe-x,0px));touch-action:none;cursor:grab;z-index:2;box-shadow:0 2px 5px #0003}
html body #consultation-form .swipe-end{position:absolute;right:16px;color:#d8bf99;font-size:24px}
html body #consultation-form .swipe-label{font-size:14px;font-weight:600;white-space:nowrap}
html body #consultation-form button.prevail-swipe:disabled{opacity:.55}
html body #consultation-form .consultation-fields :is(input,select,textarea){border:1px solid #d4cbbf!important;border-radius:6px!important;padding:7px 10px!important;background:#fffdf9!important;font-size:16px!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog{width:min(540px,calc(100vw - 20px))!important;border-radius:24px!important;background:#faf7f2!important}
html body .booking-workflow-dialog .consultation-frame-top{position:relative!important;display:flex!important;flex-direction:column!important;justify-content:center!important;align-items:center!important;border:0!important;padding:16px 24px 8px!important;gap:8px!important}
html body .booking-workflow-dialog .consultation-frame-top::before{content:"PREVAIL FAMILY LAW";font:600 10px/1.2 system-ui;letter-spacing:.28em;color:#102a3a}
html body .booking-workflow-dialog .consultation-frame-top strong{font:600 30px/1.15 Georgia,serif!important}
html body .booking-workflow-dialog .consultation-frame-close{position:absolute!important;right:14px!important;top:12px!important;color:#a4814e!important}
html body #consultation-form .premium-booking-steps{position:relative!important;display:flex!important;justify-content:center!important;gap:0!important;margin:0 0 16px!important}
html body #consultation-form .premium-booking-steps>span{position:relative!important;flex:0 0 38%!important;display:flex!important;flex-direction:column!important;align-items:center!important;border:0!important;gap:5px!important;padding:0!important}
html body #consultation-form .premium-booking-steps>span:first-child::after{content:"";position:absolute;top:14px;left:50%;width:100%;height:2px;background:#c9b99f;z-index:0}
html body #consultation-form .premium-booking-steps b{position:relative;z-index:1;width:30px!important;height:30px!important;border-radius:50%!important;background:#faf7f2!important;border:1px solid #c9b99f!important;color:#102a3a!important}
html body #consultation-form .premium-booking-steps .active b{background:#102a3a!important;color:white!important}
html body #consultation-form .premium-booking-grid{display:grid!important;grid-template-columns:1fr!important;gap:8px!important}
html body #consultation-form .premium-time-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:5px!important}
html body #consultation-form .premium-time-grid button{font-size:12px!important;min-height:29px!important;padding:3px!important}
html body #consultation-form .premium-calendar-days button{min-height:28px!important}
html body #consultation-form .premium-booking button[data-state="booked"]{background:#f9dddd!important;color:#a92323!important;border:1px solid #e8b1b1!important;opacity:1!important;cursor:not-allowed!important}
html body #consultation-form .premium-booking-head{display:none!important}
html body #consultation-form .consultation-fields label:has(input[name="email"]),html body #consultation-form .consultation-fields label:has(input[name="phone"]),html body #consultation-form .consultation-fields label:has(select),html body #consultation-form .consultation-fields label:has(textarea){grid-column:1/-1!important}
html body #consultation-form .consultation-fields :is(input,select,textarea){font-size:16px!important}
html body #consultation-form .booking-step-2{overflow-x:hidden}
@media(max-width:480px){html body .booking-workflow-dialog .consultation-frame-top strong{font-size:25px!important}html body #consultation-form .premium-time-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog #consultation-form .premium-booking-steps{display:grid!important;grid-template-columns:1fr 1fr!important;direction:ltr!important;position:relative!important;width:min(100%,320px)!important;margin:12px auto 22px!important;gap:0!important;padding:0!important;align-items:start!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps::before{content:""!important;position:absolute!important;top:17px!important;left:25%!important;right:25%!important;height:2px!important;background:#c8b89f!important;z-index:0!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step]{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;position:relative!important;inset:auto!important;transform:none!important;width:100%!important;margin:0!important;padding:0!important;border:0!important;gap:8px!important;z-index:1!important;text-align:center!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step="1"]{grid-column:1!important;grid-row:1!important;order:0!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step="2"]{grid-column:2!important;grid-row:1!important;order:1!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step]::before,html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step]::after{content:none!important;display:none!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step] b{display:grid!important;place-items:center!important;width:36px!important;height:36px!important;margin:0!important;border-radius:50%!important;background:#faf7f2!important;color:#102a3a!important;border:1px solid #d6c8b4!important;box-sizing:border-box!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span.active b{background:#102a3a!important;color:white!important;border-color:#102a3a!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-steps>span[data-step]>span{font:500 12px/1.3 system-ui!important;white-space:nowrap!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
#consultation-form .prevail-reference-progress{display:grid!important;grid-template-columns:1fr 1fr!important;position:relative;width:min(320px,100%);margin:12px auto 20px;padding:0;direction:ltr;isolation:isolate}
#consultation-form .prevail-reference-progress::before{content:"";position:absolute;left:25%;right:25%;top:18px;height:2px;background:linear-gradient(to right,#102a3a 50%,#d6c8b4 50%);z-index:-1}
#consultation-form.booking-step-2 .prevail-reference-progress::before{background:linear-gradient(to right,#b08b49 50%,#102a3a 50%)}
#consultation-form .prevail-reference-progress>span{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;font:500 12px/1.4 system-ui;color:#102a3a}
#consultation-form .prevail-reference-progress>span[data-step="1"]{grid-area:1/1}
#consultation-form .prevail-reference-progress>span[data-step="2"]{grid-area:1/2}
#consultation-form .prevail-reference-progress b{display:grid;place-items:center;width:36px;height:36px;box-sizing:border-box;border:1px solid #d6c8b4;border-radius:50%;background:#faf7f2;color:#102a3a;font:600 13px system-ui}
#consultation-form .prevail-reference-progress .active b{background:#102a3a;color:white;border-color:#102a3a}
#consultation-form .prevail-reference-progress .active>span{font-weight:700}
#consultation-form .prevail-reference-progress .completed b{border-color:#b08b49;color:#a4814e}
`;document.head.append(style)})();
(()=>{const style=document.createElement('style');style.textContent=`
#consultation-form .prevail-reference-progress b{position:relative;transition:background .22s,color .22s,border-color .22s}
#consultation-form .prevail-reference-progress .step-loading b::after{content:"";position:absolute;inset:-4px;border:2px solid #d9c7a8;border-top-color:#a4814e;border-radius:50%;animation:prevailStepSpin .55s linear infinite}
#consultation-form .prevail-reference-progress .step-tick b{background:#faf7f2;color:#a4814e;border-color:#b08b49;animation:prevailStepPop .24s ease-out}
#consultation-form .prevail-reference-progress.step-travel::after{content:"";position:absolute;left:25%;top:18px;height:2px;width:50%;background:#b08b49;transform-origin:left;animation:prevailStepTravel .38s cubic-bezier(.25,.7,.3,1) both;z-index:-1}
#consultation-form .prevail-reference-progress .step-arrival b{background:#102a3a;color:#fff;border-color:#102a3a;animation:prevailStepPop .36s ease-out}
@keyframes prevailStepSpin{to{transform:rotate(360deg)}}
@keyframes prevailStepPop{0%{transform:scale(.85)}60%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes prevailStepTravel{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media(prefers-reduced-motion:reduce){#consultation-form .prevail-reference-progress *{animation:none!important;transition:none!important}}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
#consultation-form .prevail-time-select{width:100%;box-sizing:border-box;min-height:42px;border:1px solid #c9b99f;border-radius:8px;background:#faf7f2;color:#102a3a;padding:8px 12px;font-size:16px!important}
html body .booking-workflow-dialog .consultation-frame-body{padding:8px 20px 14px!important;overflow-x:hidden!important;overscroll-behavior:contain}
html body .booking-workflow-dialog #contact{padding:0!important;margin:0!important;min-height:0!important}
html body .booking-workflow-dialog #consultation-form .prevail-reference-progress{margin:6px auto 12px!important}
html body .booking-workflow-dialog #consultation-form h3{margin:0 0 6px!important;font-size:24px!important}
html body .booking-workflow-dialog #consultation-form .premium-calendar{padding:8px!important}
html body .booking-workflow-dialog #consultation-form .premium-calendar-days button{min-height:27px!important;height:27px!important}
html body .booking-workflow-dialog #consultation-form .premium-times{padding:6px 0!important}
html body .booking-workflow-dialog #consultation-form .premium-times p{margin:4px 0!important;font-size:11px!important}
html body .booking-workflow-dialog #consultation-form .consultation-fields:not([hidden]){gap:6px 12px!important}
html body .booking-workflow-dialog #consultation-form .consultation-fields textarea{min-height:44px!important;height:44px!important}
html body .booking-workflow-dialog #consultation-form .premium-booking-navigation{margin:6px 0 0!important}
html body .booking-workflow-dialog #consultation-form .consultation-fields :is(input,select,textarea){font-size:16px!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog:has(#consultation-form.booking-step-2){height:auto!important;max-height:calc(100dvh - 20px)!important}
html body .booking-workflow-dialog:has(#consultation-form.booking-step-2) .consultation-frame-top{position:relative!important;flex-shrink:0!important;top:auto!important}
html body .booking-workflow-dialog:has(#consultation-form.booking-step-2) .consultation-frame-body{padding:6px 20px 14px!important;max-height:none!important;min-height:0!important}
html body #consultation-form.booking-step-2 .premium-booking-grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important}
html body #consultation-form.booking-step-2 .premium-calendar{padding:8px 12px!important;border:1px solid #ded3c3!important;border-radius:12px!important;background:transparent!important}
html body #consultation-form.booking-step-2 .premium-calendar-header{margin:0 0 5px!important;padding:0!important;min-height:30px!important}
html body #consultation-form.booking-step-2 .premium-calendar-weekdays,html body #consultation-form.booking-step-2 .premium-calendar-days{display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr))!important;gap:2px!important;margin:0!important}
html body #consultation-form.booking-step-2 .premium-calendar-days button{height:28px!important;min-height:28px!important;max-height:28px!important;padding:0!important;margin:0!important;border-radius:50%!important}
html body #consultation-form.booking-step-2 .premium-times{padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important}
html body #consultation-form.booking-step-2 .premium-time-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:5px!important;width:100%!important}
html body #consultation-form.booking-step-2 .premium-time-grid button{width:100%!important;min-height:30px!important;padding:3px!important;font-size:11px!important;border:1px solid #c9b99f!important;border-radius:7px!important;background:#faf7f2!important;color:#102a3a!important}
html body #consultation-form.booking-step-2 .premium-time-grid button[aria-pressed="true"]{background:#102a3a!important;color:white!important}
html body #consultation-form.booking-step-2 .premium-booking button[data-state="booked"]{background:#f9dddd!important;color:#a92323!important}
html body #consultation-form.booking-step-2 .premium-booking-navigation{display:none!important}
html body #consultation-form.booking-step-2 .consultation-footer{display:grid!important;grid-template-columns:1fr 3fr!important;gap:8px!important;margin:8px 0 0!important;padding:0!important;border:0!important}
html body #consultation-form.booking-step-2 .consultation-footer .premium-back{background:#eee6da!important;border:0!important;min-height:44px!important}
html body #consultation-form.booking-step-2 .consultation-footer button[type=submit]{justify-content:center!important;min-height:44px!important}
html body #consultation-form.booking-step-2 #consultation-result{grid-column:1/-1!important;margin:0!important}
html body #consultation-form.booking-step-2 .premium-booking-footer{margin:4px 0!important;padding:0!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body #consultation-form.booking-step-2 .premium-times{border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;padding:0!important;border-radius:0!important;width:100%!important}
html body #consultation-form.booking-step-2 .premium-time-grid{border:0!important;box-shadow:none!important;background:transparent!important;padding:0!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
#consultation-form .prevail-icon-field{position:relative;display:block;width:100%;min-width:0}
#consultation-form .prevail-icon-field .prevail-field-icon{position:absolute;left:11px;top:12px;pointer-events:none;color:#52616a;display:flex;width:16px;height:16px;z-index:1}
#consultation-form .prevail-field-icon svg{width:100%;height:100%;display:block}
html body #consultation-form .consultation-fields .prevail-icon-field :is(input,select,textarea){width:100%!important;box-sizing:border-box!important;padding-left:36px!important;min-height:40px!important;font-size:16px!important}
#consultation-form .prevail-time-heading{display:flex;align-items:center;gap:8px}
#consultation-form .prevail-time-heading .prevail-field-icon{width:21px;height:21px;color:#a4814e;flex:none}
html body .booking-workflow-dialog #consultation-form :is(.premium-next,.premium-back,.consultation-footer button[type=submit]){min-height:46px!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent=`
html body .booking-workflow-dialog #consultation-form:not(.booking-step-2) .consultation-fields:not([hidden]){border:1px solid #e3d9ca!important;border-radius:12px!important;padding:12px!important;background:transparent!important;box-sizing:border-box!important}
html body .booking-workflow-dialog #consultation-form .consultation-fields label{font-weight:700!important;font-size:13px!important;color:#102a3a!important;line-height:1.4!important}
html body .booking-workflow-dialog #consultation-form .consultation-fields label>span:not(.prevail-icon-field){font-weight:700!important}
html body .booking-workflow-dialog #consultation-form .consultation-fields :is(input,select,textarea){font-weight:400!important;font-size:16px!important}
`;document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent='html body .booking-workflow-dialog #consultation-form .consultation-fields label:has(textarea[name="message"]){grid-column:1/-1!important}html body .booking-workflow-dialog #consultation-form .consultation-fields .prevail-icon-field textarea[name="message"]{height:88px!important;min-height:88px!important;width:100%!important;resize:vertical!important;max-height:180px!important}';document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent='html body .booking-workflow-dialog #consultation-form .consultation-fields .prevail-icon-field textarea[name="message"]{height:108px!important;min-height:108px!important}html body #consultation-form.booking-step-2 .premium-booking-status,html body #consultation-form.booking-step-2 .premium-booking-footer,html body #consultation-form.booking-step-2 .premium-times>p{display:none!important}';document.head.append(style)})();

(()=>{function align(){const f=document.querySelector('#consultation-form');const d=f?.closest('.booking-workflow-dialog');if(!d)return;const update=()=>{if(!f.classList.contains('booking-step-2')){const h=d.getBoundingClientRect().height;if(h>0)d.style.setProperty('--prevail-info-height',h+'px');}};new ResizeObserver(update).observe(d);update();}const style=document.createElement('style');style.textContent='html body .booking-workflow-dialog:has(#consultation-form.booking-step-2){height:var(--prevail-info-height, min(774px,calc(100dvh - 20px)))!important;max-height:calc(100dvh - 20px)!important}html body #consultation-form.booking-step-2 .premium-times .prevail-time-hint{display:block!important;font-size:12px!important;color:#52616a!important;margin:4px 0 8px!important}';document.head.append(style);const observer=new MutationObserver(()=>{const d=document.querySelector('.booking-workflow-dialog');if(d&&!d.dataset.heightSync){d.dataset.heightSync='1';align();}});observer.observe(document.body,{childList:true,subtree:true});})();
