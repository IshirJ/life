/* v242: UX pass from Laws of UX / NN/g: 44px touch targets, undo on caffeine removal */
document.head.insertAdjacentHTML('beforeend',`<style id="ux5">
button.bkx,button.link,button.chip,button.ad-pill,button.rowbtn,button.wk-nav,button.x,button.ib,
button[data-jd],button[data-jrg],button[data-calf],button[data-calview],button[data-hadd],button[data-jg],button[data-jmet],button[data-goto],button[data-bk],button[data-wakeup],button[data-focus]{min-height:44px;min-width:44px;touch-action:manipulation}
button[data-jrg]{padding-left:10px;padding-right:10px}
.blk.wide,input#quickAdd,#sheet input[type=text],#sheet input[type=search]{min-height:44px}
#clearSamples,.qbar input,.qbar button{min-height:44px}
.toast.act button{min-height:44px;min-width:56px}
</style>`);
{const _os5=openSettings;openSettings=function(){const r=_os5.apply(this,arguments);const g=document.querySelector('.sheet .set-grp');if(g&&!document.getElementById('tryNext'))g.insertAdjacentHTML('beforebegin','<a id="tryNext" href="next/" style="display:flex;align-items:center;justify-content:center;min-height:48px;margin:0 0 14px;border-radius:14px;background:var(--accent);color:#fff;font-weight:700;text-decoration:none">Try the new design</a>');return r}}
