// Photo settings: the company colour and logo used on the PowerPoint slides, and your own quick
// descriptions (added to every set's list).
function photoSettingsCard() {
  const st = S.settings,
    logo = st.logo;
  return `<div class="card"><h2>PowerPoint layout</h2><div class="grid" style="margin-top:10px">
  <label class="f">Side column colour <small>hex, e.g. 2F5D6B</small><input id="ps-brand" data-ps="brand" value="${esc(st.brand || '2F5D6B')}"></label>
  <label class="f">Logo <small>PNG or JPEG</small><span class="row"><label class="btn sm">${logo ? 'Change logo' : 'Add logo'}<input type="file" accept="image/png,image/jpeg" data-logo hidden></label>${logo ? '<button class="btn sm warn" data-a="phnologo">Remove</button>' : ''}</span></label></div>
  ${logo ? `<p class="hint">Logo set (${logo.w} × ${logo.h} px).</p>` : '<p class="hint">No logo yet: the slides show the job details without one.</p>'}</div>
  <div class="card"><h2>My quick descriptions</h2><p class="hint">One per line. They appear under every set's photo descriptions.</p><textarea id="ps-tags" data-ps="customTags" rows="4">${esc((st.customTags || []).join('\n'))}</textarea></div>`;
}
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset || !el.dataset.ps) return;
  if (el.dataset.ps === 'customTags')
    S.settings.customTags = el.value
      .split('\n')
      .map(x => x.trim())
      .filter(Boolean);
  else if (el.dataset.ps === 'brand') {
    const c = el.value.replace('#', '').trim();
    if (/^[0-9a-fA-F]{6}$/.test(c)) S.settings.brand = c.toUpperCase();
  }
  save('meta');
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (!el.dataset || el.dataset.logo === undefined) return;
  const file = el.files && el.files[0];
  el.value = '';
  if (!file) return;
  if (file.size > 600000) return toast('Logo file is too big: use one under 600 KB');
  const data = await new Promise(r => {
    const fr = new FileReader();
    fr.onload = () => r(String(fr.result).split(',')[1]);
    fr.readAsDataURL(file);
  });
  const { w, h } = await shrinkPhoto(file);
  S.settings.logo = { data, type: file.type === 'image/png' ? 'image/png' : 'image/jpeg', w, h };
  save('meta');
  render();
  toast('Logo saved');
});
A.phnologo = () => {
  delete S.settings.logo;
  save('meta');
  render();
};
