/* Consultation date/time preference UI: no availability claims or bookings.
   Existing preferredTime input and submission workflow remain authoritative. */
(() => {
  const tz='Australia/Sydney';
  const pad=n=>String(n).padStart(2,'0');
  const iso=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d);
  const parts=new Intl.DateTimeFormat('en-AU',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const part=k=>Number(parts.find(p=>p.type===k)?.value);
  const today=iso(part('year'),part('month'),part('day'));
  const options=Array.from({length:18},(_,i)=>{const m=510+i*30;return pad(Math.floor(m/60))+':'+pad(m%60);});
  const monthLabel=(y,m)=>new Intl.DateTimeFormat('en-AU',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));
  let currentForm=null;
  function setup(form){
    if(form.dataset.premiumCalendar)return;
    const input=form.querySelector('input[name="preferredTime"]');
    if(!input)return;
    form.dataset.premiumCalendar='true';
    const shell=document.createElement('section');shell.className='premium-booking';shell.setAttribute('aria-label','Preferred consultation date and time');
    shell.innerHTML='<div class="premium-booking-head"><span class="premium-booking-head-icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h2m4 0h2"/></svg></span><div><strong>Preferred consultation time</strong><small>8:30 AM – 5:30 PM · Sydney local time</small></div></div><div class="premium-booking-grid"><div class="premium-calendar"><div class="premium-calendar-header"><button type="button" data-prev aria-label="Previous month">‹</button><strong data-month></strong><button type="button" data-next aria-label="Next month">›</button></div><div class="premium-calendar-weekdays"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div><div class="premium-calendar-days" data-days></div></div><div class="premium-times"><strong>Preferred Time</strong><p class="prevail-time-hint">Please select your preferred time (Sydney time).</p><div class="premium-time-grid" data-times></div><p class="premium-booking-status" data-status aria-live="polite" hidden style="display:none!important"></p></div></div><div class="premium-booking-footer"><button type="button" data-continue>Continue to your details →</button></div>';
    const fields=form.querySelector('.consultation-fields');
    if(!fields)return;fields.before(shell);
    let year=part('year'),month=part('month'),selectedDate=today,selectedTime='';
    const monthEl=shell.querySelector('[data-month]'),days=shell.querySelector('[data-days]'),times=shell.querySelector('[data-times]'),status=shell.querySelector('[data-status]');
    // Only confirmed bookings supplied by a trusted integration are marked booked.
    const booked=()=>new Set(Array.isArray(window.PREVAIL_CONFIRMED_BOOKED_SLOTS)?window.PREVAIL_CONFIRMED_BOOKED_SLOTS:[]);
    const isBooked=(d,t)=>booked().has(d+'T'+t);
    function sync(){
      if(selectedDate&&selectedTime&&isBooked(selectedDate,selectedTime))selectedTime='';
      input.value=selectedDate&&selectedTime?selectedDate+'T'+selectedTime:'';
      input.dispatchEvent(new Event('change',{bubbles:true}));
      renderTimes();
      status.textContent=selectedDate&&selectedTime?'Requested: '+new Intl.DateTimeFormat('en-AU',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(selectedDate+'T12:00:00Z'))+' at '+selectedTime+' (Sydney time). Awaiting firm confirmation.':'Select a date and time to include in your enquiry.';
    }
    function notice(title,message){
      const dialog=document.createElement('dialog');dialog.className='prevail-booked-notice';
      const heading=document.createElement('h3');heading.textContent=title;
      const detail=document.createElement('p');detail.textContent=message;
      const close=document.createElement('button');close.type='button';close.textContent='Okay';close.addEventListener('click',()=>dialog.close());
      dialog.append(heading,detail,close);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
    }
    function renderDays(){
      monthEl.textContent=monthLabel(year,month);days.replaceChildren();
      shell.querySelector('[data-prev]').disabled=year===part('year')&&month===part('month');
      const first=new Date(Date.UTC(year,month-1,1)).getUTCDay();
      const count=new Date(Date.UTC(year,month,0)).getUTCDate();
      for(let i=0;i<first;i++){const blank=document.createElement('span');blank.className='premium-blank';days.append(blank);}
      for(let day=1;day<=count;day++){
        const value=iso(year,month,day),button=document.createElement('button');button.type='button';button.textContent=day;const full=options.every(t=>isBooked(value,t));button.disabled=value<today||full;button.setAttribute('aria-label',value);button.setAttribute('aria-pressed',String(value===selectedDate));
        button.dataset.state=full?'booked':button.disabled?'unavailable':'requestable';if(full){button.setAttribute('aria-disabled','true');button.setAttribute('aria-label',value+' fully booked');}
        button.addEventListener('click',()=>{if(full){notice('Fully Booked','Please select another date.');return;}selectedDate=value;selectedTime='';renderDays();sync();});
        days.append(button);
      }
    }
    function renderTimes(){
      times.replaceChildren();
      for(const time of options){
        const occupied=!!selectedDate&&isBooked(selectedDate,time);
        const button=document.createElement('button');button.type='button';
        button.textContent=new Intl.DateTimeFormat('en-AU',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'UTC'}).format(new Date('2026-01-01T'+time+':00Z')).toUpperCase();
        button.dataset.state=occupied?'booked':'requestable';button.disabled=!selectedDate||occupied;
        button.setAttribute('aria-pressed',String(!occupied&&selectedTime===time));
        if(occupied){button.setAttribute('aria-disabled','true');button.setAttribute('aria-label',button.textContent+' unavailable');}
        button.addEventListener('click',()=>{if(occupied){notice('Already Booked','Please select another time.');return;}selectedTime=time;sync();});
        times.append(button);
      }
    }
    // A calendar integration can update confirmed bookings and dispatch this event.
    window.addEventListener('prevail:bookings-updated',()=>{
      if(selectedDate&&selectedTime&&isBooked(selectedDate,selectedTime))selectedTime='';
      renderDays();sync();
    });
    function shift(amount){month+=amount;if(month===13){month=1;year++;}if(month===0){month=12;year--;}renderDays();}
    shell.querySelector('[data-prev]').addEventListener('click',()=>shift(-1));
    shell.querySelector('[data-next]').addEventListener('click',()=>shift(1));
    shell.querySelector('[data-continue]').addEventListener('click',()=>{if(!selectedDate||!selectedTime){status.textContent='Choose a preferred date and time first, or use the optional date/time field below.';return;}const first=fields.querySelector('input');first?.focus();});
    input.addEventListener('change',()=>{if(input.value&&input.value!==selectedDate+'T'+selectedTime){selectedDate=input.value.slice(0,10);selectedTime=input.value.slice(11,16);const [y,m]=selectedDate.split('-').map(Number);year=y;month=m;renderDays();renderTimes();}});
    renderDays();sync();
  }
  function init(){const form=document.querySelector('.client-home #consultation-form');if(form&&form!==currentForm){currentForm=form;setup(form);}}
  new MutationObserver(init).observe(document.getElementById('app')||document.body,{childList:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

(()=>{const style=document.createElement('style');style.textContent='.prevail-booked-notice{width:min(340px,calc(100vw - 32px));border:1px solid #e7b0b0;border-radius:16px;padding:24px;background:#fffaf7;color:#102a3a;text-align:center;box-shadow:0 16px 50px #0002}.prevail-booked-notice::backdrop{background:#102a3a55}.prevail-booked-notice h3{color:#a92323;font:600 24px Georgia,serif;margin:0 0 10px}.prevail-booked-notice p{font:14px/1.5 system-ui;margin:0 0 20px}.prevail-booked-notice button{background:#102a3a;color:white;border:0;border-radius:7px;padding:11px 28px;cursor:pointer}.premium-booking button[data-state="booked"]{pointer-events:auto!important;cursor:pointer!important;background:#f9dddd!important;color:#a92323!important}';document.head.append(style)})();

(()=>{const style=document.createElement('style');style.textContent='html body #consultation-form .premium-booking .premium-time-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:3px!important;row-gap:3px!important;column-gap:3px!important;width:100%!important}html body #consultation-form .premium-booking .premium-time-grid>button{margin:0!important;width:100%!important;min-width:0!important}html body #consultation-form [data-status][hidden]{display:none!important}';document.head.append(style)})();

(()=>{const st=document.createElement('style');st.textContent='#consultation-form .premium-booking button[data-state="booked"]:disabled{background:#f8d7d7!important;color:#b32626!important;border:1px solid #e3a4a4!important;opacity:1!important;cursor:not-allowed!important;pointer-events:none!important}';document.head.append(st)})();