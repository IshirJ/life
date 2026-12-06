/* The classic app's service worker answers a first visit to /next/ with its own cached page, which then asks for
   next/app1.js: this file. It installs the new shell's own service worker (a narrower scope wins from then on) and reloads. */
(function(){try{if(!('serviceWorker' in navigator)){location.replace('./index.html?fresh='+Date.now());return}
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(function(reg){
    var go=function(){location.reload()};var w=reg.installing||reg.waiting;
    if(reg.active&&!w){go();return}
    if(w)w.addEventListener('statechange',function(){if(w.state==='activated')go()});
    setTimeout(go,6000)}).catch(function(){})}catch(e){}})();
