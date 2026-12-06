// Logika Split: baca teks bill (hasil OCR) & hitung pembagian. Dipakai index.html (browser) dan tes (node).
(function (root) {
  const FIX = { O: '0', o: '0', I: '1', i: '1', l: '1', L: '1', '|': '1', S: '5', s: '5', B: '8' };
  const has = (low, w) => new RegExp('\\b(?:' + w.join('|') + ')\\b').test(low);
  const title = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const rp = x => (Math.round(x) < 0 ? '-' : '') + 'Rp ' + Math.abs(Math.round(x)).toLocaleString('id-ID');

  function parseBill(text) {
    const r = { items: [], pajak: 0, handling: 0, resto: 0, lain: 0, ongkir: 0, diskon: 0, subtotal: 0, total: 0 };
    for (let line of text.split('\n')) {
      line = line.trim().replace(/Rp\s?([0-9OoIilL|SsB.,]{1,9}(?: \d{3})?)(?=\s|$)/g, (_, t) =>
        'Rp' + [...t].map(c => FIX[c] || c).join('').replace(/(?<=\d) (?=\d{3}\b)/, '.'));
      const m = line.match(/([-~—−]?)\s*(?:Rp\s?)?(\d{1,3}(?:[.,]\d{3})+|\d{4,7})\s*$/i);
      if (!line || !m) continue;
      let amt = parseInt(m[2].replace(/[.,]/g, ''), 10);
      const low = line.toLowerCase();
      if (has(low, ['saved', 'hemat', "you've", 'you’ve', 'bayar pakai', 'gopay', 'ovo', 'dana', 'shopeepay', 'tunai', 'cash', 'kembali', 'change'])) continue;
      if (has(low, ['subtotal', 'sub total', 'total harga'])) r.subtotal = amt;
      else if (has(low, ['total'])) r.total = amt;
      else if (has(low, ['off', 'diskon', 'discount', 'voucher', 'promo']) || m[1]) r.diskon += amt;
      else if (has(low, ['penanganan', 'platform', 'handling', 'admin'])) r.handling += amt;
      else if (has(low, ['delivery', 'ongkir', 'ongkos', 'pengiriman'])) r.ongkir += amt;
      else if (has(low, ['restaurant', 'resto', 'service', 'servis'])) r.resto += amt;
      else if (has(low, ['pajak', 'tax', 'ppn', 'pb1'])) r.pajak += amt;
      else if (has(low, ['fee', 'biaya', 'green programme', 'donasi'])) r.lain += amt;
      else {
        const mu = line.match(/@\s*Rp\s?(\d{1,3}(?:[.,]\d{3})+|\d{4,7})/);
        const mq = line.match(/^\W*(\d{1,2})\W+/);
        let nama;
        if (mu) {
          amt = (mq ? parseInt(mq[1], 10) : 1) * parseInt(mu[1].replace(/[.,]/g, ''), 10);
          nama = line.slice(0, mu.index);
        } else {
          nama = line.slice(0, m.index);
          if (/^\W*\w{1,2}\W/.test(nama)) nama = nama.replace(/^(?:\W*\w{1,2}\W+)+/, '');
        }
        nama = nama.replace(/^\W*\d{1,2}[xX]?\W+/, '').replace(/[{}\[\]]/g, '')
                   .replace(/^[ .:\-_|©«»”“]+|[ .:\-_|©«»”“]+$/g, '');
        if (nama.length >= 3 && amt >= 1000) r.items.push({ nama: title(nama), harga: amt });
      }
    }
    return r;
  }

  // items: [{nama, harga, sel:[indeksOrang]}], fees: {pajak,handling,resto,lain,ongkir,diskon}
  function hitung(names, items, fees) {
    const n = names.length, sub = Array(n).fill(0), detail = names.map(() => []);
    for (const it of items) {
      const sel = it.sel.length ? it.sel : names.map((_, i) => i);
      for (const i of sel) { sub[i] += it.harga / sel.length; detail[i].push([it.nama || 'Menu', it.harga / sel.length]); }
    }
    const totalMenu = sub.reduce((a, b) => a + b, 0);
    const biaya = fees.pajak + fees.handling + fees.resto + fees.lain + fees.ongkir - fees.diskon;
    const orang = sub.map(s => s + biaya * s / totalMenu);
    const bayar = orang.map(Math.round);
    bayar[n - 1] += Math.round(totalMenu + biaya) - bayar.reduce((a, b) => a + b, 0);
    const rows = names.map((nm, i) => ({ nama: nm, sub: sub[i], extra: orang[i] - sub[i], bayar: bayar[i] }));
    const L = ['🧾 *Split Bill*', ''];
    rows.forEach((x, i) => {
      L.push(`👤 *${x.nama}* — *${rp(x.bayar)}*`);
      detail[i].forEach(([nm, p]) => L.push(`   • ${nm}: ${rp(p)}`));
      L.push(`   • Fee/ongkir/pajak dikurangi diskon: ${rp(x.extra)}`, '');
    });
    L.push(`💰 Grand total: *${rp(totalMenu + biaya)}*`, '_Dihitung dengan Split_');
    return { rows, totalMenu, biaya, grand: totalMenu + biaya, wa: L.join('\n') };
  }
  const api = { parseBill, hitung, rp };
  if (typeof module !== 'undefined') module.exports = api; else root.Split = api;
})(this);
