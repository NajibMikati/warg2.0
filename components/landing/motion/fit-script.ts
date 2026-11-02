/**
 * The same fit as useFit, run by an inline script right after each window's markup, before the first paint: the
 * page is drawn at its final size instead of at the frame's full size and then shrunk once the code loads. On a phone
 * a live window is not shown at all (CSS shows its picture instead), so there is nothing to fit.
 * Keep it in step with fit() in use-fit.ts.
 */
export const FIT_SCRIPT = `window.__wargFit=function(el){try{var p=el&&el.closest("[data-cue-trigger]");if(!p)return;var W=p.clientWidth,w=+el.dataset.fitW,h=+el.dataset.fitH,kind=el.dataset.fit;if(matchMedia("(max-width: 899px)").matches){if(kind==="live")return;var c=Math.min(.65,Math.max(.45,W/620));el.style.transformOrigin="0 0";el.style.transform="translate(12px, 12px) scale("+c.toFixed(4)+")";p.style.height=Math.round(h*c+12)+"px";return}var f=Math.min(1,W/w);if(f<1){el.style.transformOrigin="0 0";el.style.transform="scale("+f.toFixed(4)+")";p.style.height=Math.round(h*f)+"px"}}catch(e){}};`;

/** Fits the element just before this script. */
export const FIT_NOW = `window.__wargFit&&window.__wargFit(document.currentScript.previousElementSibling)`;
