import fs from 'node:fs';
import assert from 'node:assert/strict';

const publisherId = 'ca-pub-7201974268016404';
const sellerLine = 'google.com, pub-7201974268016404, DIRECT, f08c47fec0942fa0';

const adsTxt = fs.readFileSync('ads.txt', 'utf8').trim();
assert.ok(adsTxt.split(/\r?\n/).includes(sellerLine), 'ads.txt must contain the account seller declaration');

for (const home of ['index.html', 'hi/index.html']) {
  const html = fs.readFileSync(home, 'utf8');
  assert.ok(
    html.includes('<meta name="google-adsense-account" content="' + publisherId + '">'),
    home + ' must expose the AdSense site-verification meta tag'
  );
}

for (const policy of ['privacy.html', 'hi/privacy.html']) {
  const html = fs.readFileSync(policy, 'utf8');
  for (const term of ['AdSense', 'adssettings.google.com', 'aboutads.info/choices', 'policies.google.com/technologies/partner-sites']) {
    assert.ok(html.toLowerCase().includes(term.toLowerCase()), policy + ' is missing the advertising disclosure ' + term);
  }
}

const editorialPages = [
  'blog/ahirwar-matrimonial-biodata-guide.html',
  'hi/blog/ahirwar-matrimonial-biodata-guide.html',
  'blog/online-matrimony-safety-guide.html',
  'hi/blog/online-matrimony-safety-guide.html',
  'blog/questions-before-a-match.html',
  'hi/blog/questions-before-a-match.html',
];

for (const file of editorialPages) {
  const html = fs.readFileSync(file, 'utf8');
  assert.ok(!/name=["']robots["'][^>]*noindex/i.test(html), file + ' must remain indexable');
  assert.ok(html.includes('rel="canonical"'), file + ' must declare a canonical URL');
  const privacyLinks = file.startsWith('hi/')
    ? ['href="/hi/privacy"', 'href="/hi/privacy.html"']
    : ['href="/privacy"', 'href="/privacy.html"'];
  assert.ok(privacyLinks.some(link => html.includes(link)), file + ' must expose the privacy policy on its canonical language route');
}

const protectedPages = [
  'profiles/index.html', 'hi/profiles/index.html',
  'matrimony.html', 'hi/matrimony.html',
  'auth.html', 'hi/auth.html',
  'dashboard.html', 'hi/dashboard.html',
  'admin.html', 'hi/admin.html',
  'search.html', 'hi/search.html',
];

for (const file of protectedPages) {
  const html = fs.readFileSync(file, 'utf8').toLowerCase();
  assert.ok(!html.includes('adsbygoogle.js'), file + ' must not load AdSense on profile, account or search pages');
  assert.ok(!html.includes('adsbygoogle'), file + ' must not contain ad placements on protected content');
}

console.log('Validated AdSense publisher verification, ads.txt, privacy disclosures, editorial inventory and protected-page ad exclusions. Ads remain gated pending Google approval and consent setup.');
