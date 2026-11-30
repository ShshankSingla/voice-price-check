// Pure logic: product matching, number extraction, verdict, spoken messages.
const pct = (mrp, price) => Math.round(((mrp - price) / mrp) * 1000) / 10;

function normalize(s) {
  return String(s || '')
    // native digits (Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam)
    .replace(/[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]/g, c => (c.charCodeAt(0) & 0x7F) - 0x66)
    .replace(/,(?=\d{3})/g, '')
    .toLowerCase();
}

function findProduct(text, products) {
  const t = normalize(text);
  let best = null, bestScore = 0;
  for (const p of products) {
    for (const a of [p.name, ...p.aliases]) {
      const al = normalize(a);
      if (al.length >= 2 && t.includes(al) && al.length > bestScore) { best = p; bestScore = al.length; }
    }
  }
  return best;
}

function extractNumbers(text) {
  let t = normalize(text);
  let discount = null, price = null;
  const dRe = /(\d+(?:\.\d+)?)\s*(?:%|percent|per cent|प्रतिशत|परसेंट|फीसदी|फ़ीसदी|टक्के|टक्का|ਪ੍ਰਤੀਸ਼ਤ|ਫੀਸਦੀ|শতাংশ|சதவீதம்|శాతం|ટકા|ಪ್ರತಿಶತ|ಶೇಕಡಾ|ശതമാനം)/u;
  const dm = t.match(dRe);
  if (dm) { discount = parseFloat(dm[1]); t = t.replace(dRe, ' '); }
  else {
    const d2 = t.match(/(?:off|discount|छूट|डिस्काउंट|ਛੋਟ)\s*(?:of\s*)?(\d+(?:\.\d+)?)/u);
    if (d2) { discount = parseFloat(d2[1]); t = t.replace(d2[0], ' '); }
  }
  // drop pack sizes such as "5 kg", "500 g", "1 litre"
  t = t.replace(/\d+(?:\.\d+)?\s*(?:kg|gm|g|ml|ltr|litre|liter|l|किलो|ग्राम|लीटर|ਕਿਲੋ|ਲੀਟਰ)(?![\p{L}])/gu, ' ');
  const pm = t.match(/\d+(?:\.\d+)?/);
  if (pm) price = parseFloat(pm[0]);
  return { price, discount };
}

const T = {
  en: {
    nf: () => 'Sorry, I could not find that product. Please say the product name again.',
    info: (p, d) => `${p.name}. MRP ${p.mrp} rupees. Store price ${p.store_price} rupees, which is ${d} percent off. Find it at ${p.aisle}.`,
    ok: (p, s, d) => `${p.name}. Shelf price ${s} rupees matches the store price. Real discount is ${d} percent. Price verified.`,
    out: (p, s) => `Warning. ${p.name}: the shelf shows ${s} rupees but the registered store price is ${p.store_price} rupees. Expect ${p.store_price} at billing.`,
    mis: (p, b, d, c) => `Warning. ${p.name}: MRP is ${p.mrp} rupees and the price is ${b}. The real discount is ${d} percent, not ${c} percent.`
  },
  hi: {
    nf: () => 'माफ़ कीजिए, यह प्रोडक्ट नहीं मिला। कृपया नाम दोबारा बोलिए।',
    info: (p, d) => `${p.name}। एमआरपी ${p.mrp} रुपये। स्टोर का दाम ${p.store_price} रुपये, यानी ${d} प्रतिशत की छूट। यह ${p.aisle} पर मिलेगा।`,
    ok: (p, s, d) => `${p.name}। शेल्फ का दाम ${s} रुपये, स्टोर के दाम से मेल खाता है। असली छूट ${d} प्रतिशत है। दाम सही है।`,
    out: (p, s) => `सावधान। ${p.name}: शेल्फ पर ${s} रुपये लिखा है, लेकिन स्टोर का दर्ज दाम ${p.store_price} रुपये है। बिलिंग पर ${p.store_price} रुपये लगेंगे।`,
    mis: (p, b, d, c) => `सावधान। ${p.name}: एमआरपी ${p.mrp} रुपये है और दाम ${b} रुपये। असली छूट ${d} प्रतिशत है, ${c} प्रतिशत नहीं।`
  },
  pa: {
    nf: () => 'ਮਾਫ਼ ਕਰਨਾ, ਇਹ ਚੀਜ਼ ਨਹੀਂ ਮਿਲੀ। ਕਿਰਪਾ ਕਰਕੇ ਨਾਮ ਦੁਬਾਰਾ ਬੋਲੋ।',
    info: (p, d) => `${p.name}। ਐਮ ਆਰ ਪੀ ${p.mrp} ਰੁਪਏ। ਸਟੋਰ ਦਾ ਭਾਅ ${p.store_price} ਰੁਪਏ, ਯਾਨੀ ${d} ਪ੍ਰਤੀਸ਼ਤ ਛੋਟ। ਇਹ ${p.aisle} ਤੇ ਮਿਲੇਗਾ।`,
    ok: (p, s, d) => `${p.name}। ਸ਼ੈਲਫ ਦਾ ਭਾਅ ${s} ਰੁਪਏ, ਸਟੋਰ ਦੇ ਭਾਅ ਨਾਲ ਮੇਲ ਖਾਂਦਾ ਹੈ। ਅਸਲ ਛੋਟ ${d} ਪ੍ਰਤੀਸ਼ਤ ਹੈ। ਭਾਅ ਸਹੀ ਹੈ।`,
    out: (p, s) => `ਧਿਆਨ ਦਿਓ। ${p.name}: ਸ਼ੈਲਫ ਤੇ ${s} ਰੁਪਏ ਲਿਖਿਆ ਹੈ, ਪਰ ਸਟੋਰ ਦਾ ਦਰਜ ਭਾਅ ${p.store_price} ਰੁਪਏ ਹੈ। ਬਿਲਿੰਗ ਤੇ ${p.store_price} ਰੁਪਏ ਲੱਗਣਗੇ।`,
    mis: (p, b, d, c) => `ਧਿਆਨ ਦਿਓ। ${p.name}: ਐਮ ਆਰ ਪੀ ${p.mrp} ਰੁਪਏ ਹੈ ਅਤੇ ਭਾਅ ${b} ਰੁਪਏ। ਅਸਲ ਛੋਟ ${d} ਪ੍ਰਤੀਸ਼ਤ ਹੈ, ${c} ਪ੍ਰਤੀਸ਼ਤ ਨਹੀਂ।`
  }
};

Object.assign(T, require('./langs'));

function verify(transcript, products, lang = 'en', parsed = null) {
  const t = T[lang] || T.en;
  const product = findProduct(parsed?.product_query || transcript, products) || findProduct(transcript, products);
  if (!product) return { verdict: 'notfound', flags: [], transcript, message: t.nf() };
  const nums = extractNumbers(transcript);
  const shelfPrice = parsed?.shelf_price ?? nums.price;
  const claimed = parsed?.shelf_discount_pct ?? nums.discount;
  const regDisc = pct(product.mrp, product.store_price);
  const flags = [], parts = [];
  if (shelfPrice != null && shelfPrice !== product.store_price) { flags.push('outdated_price'); parts.push(t.out(product, shelfPrice)); }
  let trueDisc = regDisc;
  if (claimed != null) {
    const base = shelfPrice ?? product.store_price;
    trueDisc = pct(product.mrp, base);
    if (Math.abs(claimed - trueDisc) > 1) { flags.push('discount_mismatch'); parts.push(t.mis(product, base, trueDisc, claimed)); }
  } else if (shelfPrice != null) trueDisc = pct(product.mrp, shelfPrice);
  let verdict = 'info';
  if (flags.length) verdict = flags[0] === 'outdated_price' && flags.length === 1 ? 'outdated' : 'mismatch';
  else if (shelfPrice != null || claimed != null) { verdict = 'verified'; parts.push(t.ok(product, shelfPrice ?? product.store_price, trueDisc)); }
  else parts.push(t.info(product, regDisc));
  return {
    transcript, verdict, flags, product: product.name, mrp: product.mrp, store_price: product.store_price,
    aisle: product.aisle, stock: product.stock, shelf_price: shelfPrice ?? null, shelf_discount: claimed ?? null,
    true_discount: trueDisc, message: parts.join(' ')
  };
}
module.exports = { verify, findProduct, extractNumbers, pct, normalize };
