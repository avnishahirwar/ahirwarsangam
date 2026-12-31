import fs from 'node:fs';
import assert from 'node:assert/strict';

const xml = fs.readFileSync('sitemap.xml', 'utf8');
const pairs = [
  ['/', '/hi/'],
  ['/ahirwar-samaj', '/hi/ahirwar-samaj'],
  ['/matrimony', '/hi/matrimony'],
  ['/about', '/hi/about'],
  ['/directory', '/hi/directory'],
  ['/events', '/hi/events'],
  ['/membership', '/hi/membership'],
  ['/faq', '/hi/faq'],
  ['/contact', '/hi/contact'],
  ['/blog/', '/hi/blog/'],
  ['/blog/ahirwar-matrimonial-biodata-guide', '/hi/blog/ahirwar-matrimonial-biodata-guide'],
  ['/ai-integrations', '/hi/ai-integrations'],
  ['/editorial-standards', '/hi/editorial-standards'],
  ['/privacy', '/hi/privacy'],
  ['/terms', '/hi/terms'],
  ['/refund', '/hi/refund'],
  ['/profiles/', '/hi/profiles/'],
  ['/blog/online-matrimony-safety-guide', '/hi/blog/online-matrimony-safety-guide'],
  ['/blog/questions-before-a-match', '/hi/blog/questions-before-a-match'],
];

const blocks = xml.split(/(?=<url>)/).filter(block => block.startsWith('<url>'));
assert.ok(blocks.length > 0, 'Sitemap contains no URL entries');

for (const [en, hi] of pairs) {
  const enUrl = 'https://ahirwarsangam.com' + en;
  const hiUrl = 'https://ahirwarsangam.com' + hi;
  for (const [loc, expected] of [
    [enUrl, [['en', enUrl], ['hi', hiUrl], ['x-default', enUrl]]],
    [hiUrl, [['en', enUrl], ['hi', hiUrl], ['x-default', enUrl]]],
  ]) {
    const block = blocks.find(item => item.includes('<loc>' + loc + '</loc>'));
    assert.ok(block, 'Missing sitemap URL: ' + loc);
    for (const [lang, href] of expected) {
      assert.ok(
        block.includes('hreflang="' + lang + '" href="' + href + '"'),
        'Missing reciprocal ' + lang + ' alternate for ' + loc
      );
    }
  }
}

console.log('Validated reciprocal English/Hindi hreflang alternates for ' + pairs.length + ' URL pairs.');
