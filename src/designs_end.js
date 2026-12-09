/* after every design has registered: honour a #design= link and apply the saved choice */
try{const m=/[#&]design=([a-z0-9-]+)/.exec(location.hash);if(m&&DESIGNS[m[1]])localStorage.setItem('lifeDesign',m[1])}catch(e){}
dzApply();
