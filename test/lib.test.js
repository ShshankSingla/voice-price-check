const test = require('node:test');
const assert = require('node:assert');
const { verify } = require('../lib');
const products = require('../data/products.json');

test('discount mismatch: MRP 280, shelf 140 claims 60% -> real 50%', () => {
  const r = verify('aashirvaad atta price 140 rupees 60 percent off', products, 'en');
  assert.strictEqual(r.verdict, 'mismatch');
  assert.strictEqual(r.true_discount, 50);
});
test('outdated price flagged', () => {
  assert.ok(verify('maggi shelf price 48', products, 'en').flags.includes('outdated_price'));
});
test('verified when shelf matches', () => {
  assert.strictEqual(verify('tata salt 26 rupees', products, 'en').verdict, 'verified');
});
test('Hindi with Devanagari digits', () => {
  assert.strictEqual(verify('पारले जी का दाम ९० रुपये', products, 'hi').verdict, 'verified');
});
test('info only and not found', () => {
  assert.strictEqual(verify('where is sugar', products).verdict, 'info');
  assert.strictEqual(verify('xyz unknown', products).verdict, 'notfound');
});
test('pack size is not read as price', () => {
  assert.strictEqual(verify('atta 5 kg', products).verdict, 'info');
});

const cases = {
  bn: 'আটা 255 টাকা 30 শতাংশ ছাড়', ta: 'கோதுமை மாவு 255 ரூபாய் 30 சதவீதம் தள்ளுபடி',
  te: 'గోధుమ పిండి 255 రూపాయలు 30 శాతం తగ్గింపు', mr: 'पीठ 255 रुपये 30 टक्के सूट',
  gu: 'લોટ 255 રૂપિયા 30 ટકા છૂટ', kn: 'ಗೋಧಿ ಹಿಟ್ಟು 255 ರೂಪಾಯಿ 30 ಪ್ರತಿಶತ ರಿಯಾಯಿತಿ',
  ml: 'ഗോതമ്പ് പൊടി 255 രൂപ 30 ശതമാനം കിഴിവ്', hi: 'आटा 255 रुपये 30 प्रतिशत छूट', pa: 'ਆਟਾ 255 ਰੁਪਏ 30 ਪ੍ਰਤੀਸ਼ਤ ਛੋਟ'
};
for (const [lang, q] of Object.entries(cases)) {
  test('multilingual mismatch example: ' + lang, () => {
    const r = verify(q, products, lang);
    assert.strictEqual(r.verdict, 'mismatch');
    assert.strictEqual(r.true_discount, 8.9);
    assert.ok(r.message.length > 20);
  });
}
test('Tamil digits', () => assert.strictEqual(verify('உப்பு ௨௬ ரூபாய்', products, 'ta').verdict, 'verified'));
