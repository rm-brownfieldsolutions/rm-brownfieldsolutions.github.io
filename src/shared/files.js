// Building files in the browser: a small zip writer (Excel .xlsx and PowerPoint .pptx files are
// zips of XML), text escaping for XML, Excel date/time numbers, and saving a finished file.

const xesc = s =>
  String(s)
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colNum = c => c.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const xlDate = d => {
  const [y, m, dd] = d.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, dd) - Date.UTC(1899, 11, 30)) / 864e5);
};
const xlTime = ts => {
  if (!ts) return '';
  const t = new Date(ts);
  return (t.getHours() * 60 + t.getMinutes()) / 1440;
};
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = u => {
  let c = 0xffffffff;
  for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function zip(files) {
  const enc = new TextEncoder(),
    parts = [],
    central = [];
  let off = 0;
  const dt = new Date(),
    dosT = (dt.getHours() << 11) | (dt.getMinutes() << 5) | (dt.getSeconds() >> 1),
    dosD = ((dt.getFullYear() - 1980) << 9) | ((dt.getMonth() + 1) << 5) | dt.getDate();
  for (const [name, text] of files) {
    const nb = enc.encode(name),
      db = typeof text === 'string' ? enc.encode(text) : text, // text or bytes (e.g. a photo)
      crc = crc32(db);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true);
    h.setUint16(8, 0, true);
    h.setUint16(10, dosT, true);
    h.setUint16(12, dosD, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, db.length, true);
    h.setUint32(22, db.length, true);
    h.setUint16(26, nb.length, true);
    h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nb, db);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint16(10, 0, true);
    c.setUint16(12, dosT, true);
    c.setUint16(14, dosD, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, db.length, true);
    c.setUint32(24, db.length, true);
    c.setUint16(28, nb.length, true);
    c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + db.length;
  }
  const csize = central.reduce((s, x) => s + x.length, 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, csize, true);
  e.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(e.buffer)],
    out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let p = 0;
  for (const x of all) {
    out.set(x, p);
    p += x.length;
  }
  return out;
}

// hand a finished file (bytes) to the person: the host's download helper if there is one, else a download link
async function saveFile(name, bytes, type) {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type });
  if (dl) {
    try {
      await dl.save({ filename: name, data: blob });
      toast('Saved ' + name);
      return;
    } catch (e) {
      if (e && e.code === 'declined') {
        toast('Download cancelled');
        return;
      }
    }
  }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 4000);
    toast('Saved ' + name);
  } catch (e) {
    toast('Download blocked here');
  }
}
