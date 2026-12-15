// Photo files: kept in their own IndexedDB database (KEY + '.photos'), separate from the descriptions.
// Each photo is made a sensible size (longest side 2400 px, JPEG) the moment it's taken, which keeps
// it sharp on a slide but ~0.5–1 MB instead of 3–8 MB, and it's turned the right way up.
// Nothing is cropped: the whole picture is always kept.

const PHOTO_MAX = 2400,
  PHOTO_Q = 0.85;
let pdb = null;
function photoDB() {
  if (pdb) return Promise.resolve(pdb);
  return new Promise((res, rej) => {
    const rq = indexedDB.open(KEY + '.photos', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('blobs');
    rq.onsuccess = () => res((pdb = rq.result));
    rq.onerror = () => rej(rq.error);
  });
}
async function putPhoto(id, blob) {
  const db = await photoDB(),
    tx = db.transaction('blobs', 'readwrite');
  tx.objectStore('blobs').put(blob, id);
  await txDone(tx);
}
async function getPhoto(id) {
  const db = await photoDB();
  return reqDone(db.transaction('blobs').objectStore('blobs').get(id));
}
async function delPhoto(id) {
  const db = await photoDB(),
    tx = db.transaction('blobs', 'readwrite');
  tx.objectStore('blobs').delete(id);
  await txDone(tx);
  dropThumb(id);
}
// shrink to a sensible size, keep the whole picture, correct way up
async function shrinkPhoto(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, PHOTO_MAX / Math.max(bmp.width, bmp.height)),
      w = Math.round(bmp.width * k),
      h = Math.round(bmp.height * k);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', PHOTO_Q));
    if (blob) return { blob, w, h };
  } catch (e) {}
  // couldn't resize: keep the original
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    return { blob: file, w: img.naturalWidth, h: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}
// small preview images for the screen (cached while the app is open)
const thumbs = new Map();
async function thumbUrl(id) {
  if (thumbs.has(id)) return thumbs.get(id);
  const b = await getPhoto(id).catch(() => null);
  const u = b ? URL.createObjectURL(b) : '';
  thumbs.set(id, u);
  return u;
}
function dropThumb(id) {
  const u = thumbs.get(id);
  if (u) URL.revokeObjectURL(u);
  thumbs.delete(id);
}
// fill in the <img data-ph="id"> previews on the screen
async function paintThumbs() {
  for (const img of document.querySelectorAll('img[data-ph]')) {
    if (img.src) continue;
    const u = await thumbUrl(img.dataset.ph);
    if (u) img.src = u;
    else img.closest('.ph')?.classList.add('missing');
  }
}
