// Phone GPS position (WGS84 latitude/longitude) → British National Grid easting/northing (OSGB36).
// Method from Ordnance Survey's "A guide to coordinate systems in Great Britain": a Helmert
// transformation from WGS84 to OSGB36, then the Transverse Mercator projection. Accurate to a few
// metres, which is better than a phone's GPS anyway (the accuracy is recorded with each photo).

function wgs84ToBng(lat, lon) {
  const rad = Math.PI / 180;
  // 1. latitude/longitude on the WGS84 ellipsoid → x, y, z
  const a1 = 6378137,
    b1 = 6356752.3142,
    e1 = 1 - (b1 * b1) / (a1 * a1);
  const p = lat * rad,
    l = lon * rad,
    nu1 = a1 / Math.sqrt(1 - e1 * Math.sin(p) ** 2);
  const x1 = nu1 * Math.cos(p) * Math.cos(l),
    y1 = nu1 * Math.cos(p) * Math.sin(l),
    z1 = (1 - e1) * nu1 * Math.sin(p);
  // 2. Helmert transformation WGS84 → OSGB36
  const tx = -446.448,
    ty = 125.157,
    tz = -542.06,
    s = 20.4894e-6,
    rx = (-0.1502 / 3600) * rad,
    ry = (-0.247 / 3600) * rad,
    rz = (-0.8421 / 3600) * rad;
  const x2 = tx + (1 + s) * x1 - rz * y1 + ry * z1,
    y2 = ty + rz * x1 + (1 + s) * y1 - rx * z1,
    z2 = tz - ry * x1 + rx * y1 + (1 + s) * z1;
  // 3. x, y, z → latitude/longitude on the Airy 1830 ellipsoid
  const a = 6377563.396,
    b = 6356256.909,
    e2 = 1 - (b * b) / (a * a),
    pp = Math.sqrt(x2 * x2 + y2 * y2);
  let phi = Math.atan2(z2, pp * (1 - e2)),
    prev = 2 * Math.PI;
  while (Math.abs(phi - prev) > 1e-12) {
    const nu = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
    prev = phi;
    phi = Math.atan2(z2 + e2 * nu * Math.sin(phi), pp);
  }
  const lam = Math.atan2(y2, x2);
  // 4. Transverse Mercator projection onto the National Grid
  const F0 = 0.9996012717,
    phi0 = 49 * rad,
    lam0 = -2 * rad,
    N0 = -100000,
    E0 = 400000,
    n = (a - b) / (a + b);
  const sp = Math.sin(phi),
    cp = Math.cos(phi),
    tp = Math.tan(phi);
  const nu = a * F0 * (1 - e2 * sp * sp) ** -0.5,
    rho = a * F0 * (1 - e2) * (1 - e2 * sp * sp) ** -1.5,
    eta2 = nu / rho - 1;
  const dp = phi - phi0,
    sm = phi + phi0;
  const M =
    b *
    F0 *
    ((1 + n + (5 / 4) * n ** 2 + (5 / 4) * n ** 3) * dp -
      (3 * n + 3 * n ** 2 + (21 / 8) * n ** 3) * Math.sin(dp) * Math.cos(sm) +
      ((15 / 8) * n ** 2 + (15 / 8) * n ** 3) * Math.sin(2 * dp) * Math.cos(2 * sm) -
      (35 / 24) * n ** 3 * Math.sin(3 * dp) * Math.cos(3 * sm));
  const I = M + N0,
    II = (nu / 2) * sp * cp,
    III = (nu / 24) * sp * cp ** 3 * (5 - tp ** 2 + 9 * eta2),
    IIIA = (nu / 720) * sp * cp ** 5 * (61 - 58 * tp ** 2 + tp ** 4),
    IV = nu * cp,
    V = (nu / 6) * cp ** 3 * (nu / rho - tp ** 2),
    VI = (nu / 120) * cp ** 5 * (5 - 18 * tp ** 2 + tp ** 4 + 14 * eta2 - 58 * tp ** 2 * eta2);
  const dl = lam - lam0;
  return {
    e: E0 + IV * dl + V * dl ** 3 + VI * dl ** 5,
    n: I + II * dl ** 2 + III * dl ** 4 + IIIA * dl ** 6,
  };
}
// "E 452341 N 519876 [±6 m]" for a photo's saved position
function posText(pos) {
  if (!pos || !isFinite(pos.lat)) return '';
  const g = wgs84ToBng(pos.lat, pos.lon);
  return `E ${Math.round(g.e)} N ${Math.round(g.n)} [±${Math.max(1, Math.round(pos.acc || 0))} m]`;
}
