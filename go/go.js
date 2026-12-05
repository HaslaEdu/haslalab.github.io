/* Share links with their own preview card (go/*.html): link previews read the page's og: tags, people are sent on to
   the page inside the site. Only the values each route expects are carried over. */
(()=>{
  const q=new URLSearchParams(location.search),to=document.documentElement.dataset.to,lang=q.get('lang');
  const pre='/'+(lang==='ko'||lang==='en'?'?lang='+lang:'');
  let hash='#/';
  if(to==='join'&&/^[A-Za-z0-9]{6}$/.test(q.get('c')||''))hash='#/join/'+q.get('c').toUpperCase()+(/^\d{1,10}$/.test(q.get('a')||'')?'?a='+q.get('a'):'');
  else if(to==='invite'&&/^[A-Za-z2-9]{8}$/.test(q.get('c')||''))hash='#/invite/'+q.get('c').toUpperCase();
  else if(to==='teachers')hash='#/teachers';
  else if(to==='practice')hash='#/learn/practice'+(/^[a-z0-9]+-[A-Za-z0-9~._-]{1,60}$/.test(q.get('item')||'')?'?item='+q.get('item'):'');
  const url=pre+hash,a=document.getElementById('go');
  if(a)a.href=url;
  location.replace(url);
})();
