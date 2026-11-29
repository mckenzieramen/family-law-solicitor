(() => {
 const base='https://sweet-term-c32bprevail-family-law-api.yahhclffjnd.workers.dev';
 window.prevailMountOutlook = panel => {
  const button=panel.querySelector('[data-outlook-connect]'), badge=panel.querySelector('[data-outlook-status]'), note=panel.querySelector('[role=status]');
  let pending=false;
  const enable=on=>{button.disabled=!on;button.style.opacity=on?'1':'.65';button.style.cursor=on?'pointer':'not-allowed';};
  async function api(path,method='GET'){
   const token=await window.prevailOutlookToken();
   const r=await fetch(base+'/auth/microsoft/'+path,{method,headers:{Authorization:'Bearer '+token},cache:'no-store'});
   const data=await r.json();if(!r.ok||!data.success)throw new Error(data.error||data.message||'Microsoft connection request failed.');return data;
  }
  async function refresh(){
   enable(false);badge.textContent='Checking connection…';
   try{const data=await api('status');const c=data.connection;pending=c?.status==='pending';
    badge.textContent=data.connected?'Connected':pending?'Confirmation required':'Not connected';
    button.textContent=data.connected?'Microsoft Outlook connected':pending?'Confirm mailbox connection':'Connect Microsoft Outlook';
    note.textContent=data.connected?'Connected as '+c.email_address:pending?'Confirm that '+c.email_address+' is your intended mailbox.':'Sign in securely with Microsoft.';
    const url=new URL(location.href),result=url.searchParams.get('outlook');if(result){if(!pending&&!data.connected&&result!=='pending')note.textContent='Microsoft sign-in '+result+'. Please try again.';url.searchParams.delete('outlook');history.replaceState(null,'',url);}
    enable(!data.connected);
   }catch(e){badge.textContent='Connection unavailable';note.textContent=e.message;button.textContent='Retry connection check';enable(true);button.onclick=()=>{button.onclick=action;refresh();};}
  }
  async function action(){enable(false);try{if(pending){await api('confirm','POST');await refresh();}else{const data=await api('start','POST');const target=new URL(data.authorization_url);if(target.origin!=='https://login.microsoftonline.com')throw new Error('Unexpected sign-in destination');location.assign(target.href);}}catch(e){note.textContent=e.message;enable(true);}}
  button.onclick=action;refresh();
 };
})();
