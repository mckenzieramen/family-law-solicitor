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
  const preferred=fields.querySelector('input[name="preferredTime"]');
  const timeLabel=preferred?.closest('label');
  if(timeLabel)timeLabel.hidden=true;
  const steps=document.createElement('div');steps.className='premium-booking-steps';
  steps.innerHTML='<span data-step="1"><b>01</b><span>Your information</span></span><span data-step="2"><b>02</b><span>Date & time</span></span>';
  form.querySelector('h3')?.after(steps);
  const controls=document.createElement('div');controls.className='premium-booking-navigation';
  controls.innerHTML='<button type="button" class="premium-back" hidden>Back</button><button type="button" class="premium-next" disabled>Next</button>';
  footer.before(controls);
  const back=controls.querySelector('.premium-back'),next=controls.querySelector('.premium-next'),submit=footer.querySelector('button[type="submit"]');
  if(submit)submit.textContent='Submit consultation request';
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
   back.disabled=transitioning;if(submit)submit.disabled=step!==2||!preferred?.value;
  }
  preferred?.addEventListener('change',updateNextState);
  fields.addEventListener('input',updateNextState);
  fields.addEventListener('change',updateNextState);
  function show(n){
   const changed=n!==step;
   step=n;form.classList.toggle('booking-step-2',n===2);fields.hidden=n!==1;calendar.hidden=n!==2;review.hidden=n!==3;
   if(changed){const scroller=form.closest('.consultation-frame-body');if(scroller)scroller.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
   updateNextState();
   back.hidden=n===1;next.hidden=n===2;footer.hidden=n!==2;if(submit)submit.disabled=n!==2||!preferred?.value;
   next.textContent='Select date & time';
   for(const item of steps.children){
    const id=Number(item.dataset.step),completed=n===2&&id===1;
    item.classList.toggle('active',id===n);item.classList.toggle('completed',completed);item.classList.remove('completing');item.removeAttribute('aria-busy');
    const badge=item.querySelector('b');if(badge){if(!badge.dataset.number)badge.dataset.number=badge.textContent;badge.textContent=completed?'✓':badge.dataset.number;}
   }
   if(changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const panel=n===1?fields:n===2?calendar:review;
    panel.animate?.([{opacity:.86,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.2,.75,.25,1)'});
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
  function advance(to){if(!transitioning)show(to);}
  next.addEventListener('click',()=>{
   if(transitioning)return;
   if(step===1){if(!validateDetails())return;advance(2);}
   else if(step===2){if(!preferred.value){const status=calendar.querySelector('[data-status]');if(status)status.textContent='Please select a preferred date and time before continuing.';return;}advance(1);}
  });
  back.addEventListener('click',()=>{if(!transitioning)show(1);});
  form.addEventListener('submit',e=>{if(step!==2||!preferred?.value||!validateDetails()){e.preventDefault();e.stopImmediatePropagation();if(step!==2)show(1);}},true);
  const result=form.querySelector('#consultation-result');
  if(result){const observer=new MutationObserver(()=>{if(/Inquiry received/i.test(result.textContent||'')){document.querySelector('.booking-workflow-dialog')?.close();show(1);}});observer.observe(result,{childList:true,characterData:true,subtree:true});}
  form.addEventListener('prevail:booking-open',()=>{show(1);});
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
