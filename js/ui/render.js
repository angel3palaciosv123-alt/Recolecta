/* ===== Render ===== */
const inp=(k,v,t='number',x='')=>`<input type="${t}" data-k="${k}" value="${esc(v)}" ${x}>`;
function render(){renderIni();renderPanel();renderCar();renderFlota();renderInf();applyLayers()}
