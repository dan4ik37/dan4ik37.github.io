// Меню и шапка — js/site/shell-client.js (window.toggleNav он ставит сам)

// ═══════════════════════════════════════
//  SELECT MODE
// ═══════════════════════════════════════
function toggleSel(){selMode=true;selectedIds.clear();document.getElementById('selBtn').style.display='none';document.getElementById('playSelBtn').style.display='inline-flex';document.getElementById('cancelSelBtn').style.display='inline-flex';document.getElementById('selHint').style.display='flex';renderVids(getVisibleVids())}
function cancelSel(){selMode=false;selectedIds.clear();document.getElementById('selBtn').style.display='inline-flex';document.getElementById('playSelBtn').style.display='none';document.getElementById('cancelSelBtn').style.display='none';document.getElementById('selHint').style.display='none';document.getElementById('multiPlayer').style.display='none';renderVids(getVisibleVids())}
function toggleSel2(card,id){if(selectedIds.has(id)){selectedIds.delete(id);card.classList.remove('selected');card.querySelector('.sel-check').textContent=''}else{selectedIds.add(id);card.classList.add('selected');card.querySelector('.sel-check').textContent='✓'}document.getElementById('selCount').textContent=selectedIds.size}
function selectAllVids(){getVisibleVids().forEach(v=>selectedIds.add(v.id));renderVids(getVisibleVids());document.getElementById('selCount').textContent=selectedIds.size}
// «❤ Лайкнуть выбранные» убран 05.11.2026: открывал пачку всплывающих окон (браузер пропускает одно, телефоны — ни одного),
// а «лайкнутыми» помечал все — лайк ставится только на YouTube, по одному ролику (js/core/vlike.js)
function playSelected(){
  const ids=[...selectedIds];if(!ids.length)return;
  const mp=document.getElementById('multiPlayer');
  mp.innerHTML=`<div class="mp-bar"><span>${ids.length} видео</span><button type="button" class="mp-close" onclick="this.closest('#multiPlayer').style.display='none';this.closest('#multiPlayer').innerHTML=''">Закрыть</button></div><div class="mp-grid">${ids.map(id=>{const v=allVids.find(x=>x.id===id);return`<div class="mp-item"><div class="mp-ratio"><iframe src="https://www.youtube.com/embed/${id}?rel=0" allowfullscreen allow="encrypted-media"></iframe></div><div class="mp-title">${esc(v?.title||id)}</div></div>`}).join('')}</div>`;
  mp.style.display='block';mp.scrollIntoView({behavior:'smooth'});cancelSel();
}
