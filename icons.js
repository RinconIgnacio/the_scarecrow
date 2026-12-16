// Silhouette icons for the touch buttons. Limbs are round strokes, heads and
// solid shapes are filled, so every figure reads at 44–74 px on a phone.
const TOUCH_ICONS=(()=>{
 const head=(x,y)=>`<circle class="f" cx="${x}" cy="${y}" r="2.3"/>`;
 const svg=body=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
 const cam=`<rect class="f" x="2.4" y="8" width="12.4" height="9" rx="1.8"/><path class="f" d="M14.4 10.6 20.8 7.4v12l-6.4-3.2z"/><rect class="f" x="4.2" y="5.6" width="4.6" height="2.8" rx=".8"/>`;
 return {
  // Use: an open hand reaching for something.
  tbE:svg(`<path d="M8.6 12V5.8M11.3 11V3.9M14 11V4.5M16.6 12.2V7"/><path class="f" d="M7.2 11.2h10.9v4.6c0 3-2.4 5.4-5.4 5.4h-.8c-1.8 0-3.4-.9-4.4-2.4l-3.2-5c-.5-.8.5-1.8 1.3-1.2l1.6 1.2z"/>`),
  // Run: a figure in full stride.
  tbRun:svg(head(15.4,3.9)+`<path d="M14 7.6 11.4 13M13.6 8.6l3.4 2.1 2.3-1.6M13.6 8.6l-3.5.5-1.9 2.7M11.4 13l3.5 2.7-.8 5M11.4 13l-2.5 3.6-3.9.8"/>`),
  // Crouch: a figure low on bent knees.
  tbC:svg(head(13.4,6.4)+`<path d="M12.4 9.4 9.7 14.2M12 10.4l3.4 2.4M9.7 14.2l4.6 1.2-.5 4.9M9.7 14.2l-1.2 4.6 2.7 1.4"/><path class="g" d="M4 21.3h16"/>`),
  // Night vision: the camcorder under a crescent moon.
  tbF:svg(cam+`<path class="f" d="M19.2 1.6a3.3 3.3 0 1 0 3 4.9 2.6 2.6 0 0 1-3-4.9z"/><circle class="k" cx="8.6" cy="12.5" r="2.2"/>`),
  // Jump: arms up, feet off the ground.
  tbJump:svg(head(12,3.4)+`<path d="M12 6.4v6M12 7.6 8.4 4.8M12 7.6l3.6-2.8M12 12.4l-2.5 2.9 1 3.1M12 12.4l2.5 2.9-1 3.1"/><path class="g" d="M6 21.4h12"/>`),
  tbP:svg(`<rect class="f" x="6.4" y="5" width="3.8" height="14" rx="1"/><rect class="f" x="13.8" y="5" width="3.8" height="14" rx="1"/>`),
  // Throw: a bottle tilted in flight with two motion lines.
  tbG:svg(`<g transform="rotate(32 12 12)"><path class="f" d="M10.8 2.4h2.4v4.4c1.6.6 2.6 2 2.6 3.7v9.3c0 .9-.7 1.6-1.6 1.6H9.8c-.9 0-1.6-.7-1.6-1.6v-9.3c0-1.7 1-3.1 2.6-3.7z"/></g><path class="g" d="M3 9.6h3.4M2.2 13.4h3.4"/>`),
  torch:svg('<g transform="rotate(36 12 12)"><path d="M6 7h12l-3 5v9H9v-9zM9 12h6M12 4V1M6 4 4 2M18 4l2-2"/></g>'),
  tbCamera:svg(cam),
  // Zoom: a magnifier with a plus.
  tbZoom:svg(`<circle cx="10" cy="10" r="6"/><path d="M14.4 14.4 20.6 20.6M10 7.2v5.6M7.2 10h5.6"/>`)
 };
})();
for(const id of ['tbE','tbRun','tbC','tbF','tbJump','tbP','tbG']){const b=document.getElementById(id);if(b)b.innerHTML=TOUCH_ICONS[id]}
