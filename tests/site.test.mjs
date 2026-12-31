import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,access,mkdtemp,cp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'..');
execFileSync(process.execPath,['tools/build.mjs'],{cwd:root});
test('only static pages and stylesheet enter the Pages webroot; all local links resolve',async()=>{
 const files=async p=>(await Promise.all((await readdir(p,{withFileTypes:true})).map(async d=>d.isDirectory()?files(join(p,d.name)):[join(p,d.name)]))).flat();
 const paths=await files(join(root,'docs'));
 assert.equal(paths.length,28);
 const assets=['assets/animated-stars-cover.png','assets/earth-cover.png','assets/animated-solar-system-store-cover.png','assets/earth-preview.jpg','earth/asset-provenance.json','earth/iss-orbit.json'];
 for(const p of paths){
  assert.ok(/\.(?:html|css)$|\.nojekyll$/.test(p)||assets.some(a=>p===join(root,'docs',a)));
  if(!p.endsWith('.html'))continue;
  const html=await readFile(p,'utf8');
  const starsConfig=JSON.parse(await readFile(join(root,'content/animated-stars/publication.json'),'utf8'));
  if(p.startsWith(join(root,'docs/animated-stars/') )&&starsConfig.website.mode==='final')assert.doesNotMatch(html,/Public review draft/);
  else if(p===join(root,'docs/index.html')&&starsConfig.website.mode==='final')assert.match(html,/Other product policies remain public review drafts/);
  else assert.match(html,/Public review draft/);
  assert.match(html,/noindex,nofollow/);
  assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b|\{\{\w+\}\}|TO CONFIRM|not published|\/Users\//i);
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  for(const [,href]of html.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(/^(https:|mailto:|#)/.test(href))continue;
   const [target,hash]=href.split('#');
   const local=resolve(p,'..',target);
   assert.ok(local.startsWith(join(root,'docs')+'/'));
   await access(local);
   if(hash)assert.ok((await readFile(local,'utf8')).includes(`id="${hash}"`),`Missing fragment ${href}`);
  }
 }
});
test('credits retain every complete notice and provenance record',async()=>{
 const c=JSON.parse(await readFile(join(root,'content/animated-solar-system/credits.json'),'utf8'));
 const html=await readFile(join(root,'docs/animated-solar-system/credits.html'),'utf8');
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 assert.equal(c.notices.length,13);
 for(const n of c.notices)assert.ok(html.includes(escape(n.text)),n.title);
 for(const source of c.provenance.sources)assert.ok(html.includes(escape(source.source)));
 assert.match(html,/Animated Solar System Proprietary License/);
 assert.match(html,/Permission is hereby granted/);
 const earth=await readFile(join(root,'docs/earth/index.html'),'utf8');
 for(const file of ['image-notices.txt','earth-notices.txt','sgp4-license.txt','runtime-license.txt'])assert.ok(earth.includes(escape(await readFile(join(root,'content/earth',file),'utf8'))),file);

});
test('final website gate fails without claiming phone or store fields are required',()=>{
 assert.throws(()=>execFileSync(process.execPath,['tools/build.mjs','--release'],{cwd:root,stdio:'pipe'}),err=>{
  const error=err.stderr.toString();
  assert.match(error,/Final website blocked/);
  assert.match(error,/publisher policy approval/);
  assert.doesNotMatch(error,/supportPhone|domesticRegion|monetization|ageRating|madeForKids/);
  return true;
 });
});

test('collection uses canonical artwork and accurately labels Earth preview',async()=>{
 const home=await readFile(join(root,'docs/index.html'),'utf8');
 const earth=await readFile(join(root,'docs/earth/index.html'),'utf8');
 assert.match(home,/THE COLLECTION \/ 03/);
 assert.match(home,/assets\/animated-solar-system-store-cover.png/);
 assert.doesNotMatch(earth,/live ISS tracking are not implemented|EARTH-specific release policies will be prepared/);
 assert.match(home,/date-based sunlight and Moon phase/);
 assert.match(earth,/Playback makes no network requests/);
 assert.match(earth,/SGP4/);
 assert.match(earth,/seven days/);
 assert.match(earth,/same projected Sun direction/);
 for(const slug of ['index','privacy','terms','support']){
  const page=await readFile(join(root,'docs/earth/'+slug+'.html'),'utf8');
  assert.match(page,/href="privacy.html"/);assert.match(page,/href="terms.html"/);
  assert.doesNotMatch(page,/href="(?:\.\.\/)?(?:universe|animated-solar-system)\//);
 }
 const privacy=await readFile(join(root,'docs/earth/privacy.html'),'utf8');
 assert.match(privacy,/GitHub controls its hosting/);
 assert.match(privacy,/local registry/);
 assert.match(privacy,/no effective date/);
 assert.doesNotMatch(privacy,/has not yet confirmed the email service provider/);
 for(const product of ['earth','animated-solar-system']){
  const page=await readFile(join(root,'docs',product,'privacy.html'),'utf8');
  assert.match(page,/Email service provider: Google \(Gmail\)/);
  for(const url of ['https://policies.google.com/privacy','https://support.google.com/mail/answer/10434152?hl=en','https://policies.google.com/technologies/retention'])assert.ok(page.includes(url));
  assert.match(page,/does not guarantee immediate removal/);
  assert.match(page,/only person with access/);
  assert.match(page,/reasonably necessary/);
 }

 assert.match(earth,/Full image notices/);
 for(const name of ['earth-preview.jpg','earth-cover.png','animated-solar-system-store-cover.png'])assert.deepEqual(await readFile(join(root,'docs/assets',name)),await readFile(join(root,'content/assets',name)));
});

test('new product branding has current artwork and working legacy URL redirects',async()=>{
 const home=await readFile(join(root,'docs/index.html'),'utf8');
 const product=await readFile(join(root,'docs/animated-solar-system/index.html'),'utf8');
 assert.match(home,/Animated Solar System/);
 assert.match(product,/<h1>Animated Solar System<\/h1>/);
 assert.doesNotMatch(product,/UNIVERSE|UNIVERSO|UNIVERSUM/);
 const alias=await readFile(join(root,'docs/universe/privacy.html'),'utf8');
 assert.match(alias,/url=\.\.\/animated-solar-system\/privacy\.html/);
});

test('EARTH policy mode, approval gate, date and contact stay independent of Animated Solar System',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'earth-site-'));
 try{
  for(const dir of ['tools','content'])await cp(join(root,dir),join(temp,dir),{recursive:true});
  const path=join(temp,'content/earth/publication.json');
  const c=JSON.parse(await readFile(path,'utf8'));
  c.publisherName='EARTH Test Publisher';c.supportEmail='earth-test@example.test';
  c.effectiveDate='2026-10-24';c.support.providerName='Test mail';c.support.privacyUrl='https://example.test/privacy';
  c.website.mode='final';c.website.policyApproval='Isolated test approval';
  for(const key of Object.keys(c.reviews))c.reviews[key]=true;
  await writeFile(path,JSON.stringify(c));
  execFileSync(process.execPath,['tools/build.mjs'],{cwd:temp});
  const earth=await readFile(join(temp,'docs/earth/privacy.html'),'utf8');
  const overview=await readFile(join(temp,'docs/earth/index.html'),'utf8');
  const universe=await readFile(join(temp,'docs/animated-solar-system/privacy.html'),'utf8');
  assert.match(earth,/Effective: 2026-10-24/);assert.doesNotMatch(earth,/Public review draft/);
  assert.match(earth,/EARTH Test Publisher/);assert.match(earth,/mailto:earth-test@example.test/);
  assert.doesNotMatch(overview,/mailto:thomas/);
  assert.match(universe,/Public review draft/);assert.doesNotMatch(universe,/earth-test@example.test/);
  c.website.mode='unknown';await writeFile(path,JSON.stringify(c));
  assert.throws(()=>execFileSync(process.execPath,['tools/build.mjs'],{cwd:temp,stdio:'pipe'}),e=>/Unknown EARTH website mode/.test(e.stderr.toString()));
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('Animated Stars preserves current copy, complete notices and independent final-policy gate',async()=>{
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const overview=await readFile(join(root,'docs/animated-stars/index.html'),'utf8');
 const copy=JSON.parse(await readFile(join(root,'content/animated-stars/store-copy.json'),'utf8'));
 assert.ok(overview.includes(escape(copy.longDescription)));
 assert.match(overview,/Watch the constellation gently appear\./);
 assert.match(overview,/0\.1\.26 is available/);
 assert.match(overview,/0\.1\.29 update is scheduled for January 5, 2027, subject to Roku review/);
 assert.match(overview,/Snowy Village/);
 assert.match(overview,/promotional artwork · not an app screenshot/);
 const credits=await readFile(join(root,'docs/animated-stars/credits.html'),'utf8');
 for(const file of ['stars-notices.txt','image-notices.txt','runtime-license.txt','asset-provenance.json'])assert.ok(credits.includes(escape(await readFile(join(root,'content/animated-stars',file),'utf8'))),file);
 for(const slug of ['index','privacy','terms','support','credits']){
  const page=await readFile(join(root,'docs/animated-stars',slug+'.html'),'utf8');
  assert.doesNotMatch(page,/href="(?:\.\.\/)?(?:earth|universe|animated-solar-system)\//);
  assert.doesNotMatch(page,/confirmation required|Phone:/);
 }
 const temp=await mkdtemp(join(tmpdir(),'stars-site-'));
 try{
  for(const dir of ['tools','content'])await cp(join(root,dir),join(temp,dir),{recursive:true});
  const path=join(temp,'content/animated-stars/publication.json');
  const config=JSON.parse(await readFile(path,'utf8'));config.website.mode='final';config.website.policyApproval=null;config.reviews.policiesApproved=false;
  await writeFile(path,JSON.stringify(config));
  assert.throws(()=>execFileSync(process.execPath,['tools/build.mjs'],{cwd:temp,stdio:'pipe'}),e=>/Final website blocked: Animated Stars.*publisher policy approval/.test(e.stderr.toString()));
  config.publisherName='Stars Test Publisher';config.supportEmail='stars-test@example.test';config.effectiveDate='2026-11-19';config.website.policyApproval='Isolated test approval';
  for(const key of Object.keys(config.reviews))config.reviews[key]=true;
  await writeFile(path,JSON.stringify(config));
  execFileSync(process.execPath,['tools/build.mjs'],{cwd:temp});
  const stars=await readFile(join(temp,'docs/animated-stars/privacy.html'),'utf8');
  assert.match(stars,/Effective: 2026-11-19/);assert.match(stars,/Stars Test Publisher/);assert.match(stars,/stars-test@example.test/);assert.doesNotMatch(stars,/Public review draft/);
  const earth=await readFile(join(temp,'docs/earth/privacy.html'),'utf8');assert.match(earth,/Public review draft/);assert.doesNotMatch(earth,/stars-test@example.test/);
 }finally{await rm(temp,{recursive:true,force:true});}
});


test('approved Stars pages have the effective date and no remaining proposed-policy labels',async()=>{
 const config=JSON.parse(await readFile(join(root,'content/animated-stars/publication.json'),'utf8'));
 assert.equal(config.website.mode,'final');
 assert.equal(config.effectiveDate,'2027-01-05');
 for(const slug of ['index','privacy','terms','support','credits']){
  const page=await readFile(join(root,'docs/animated-stars',slug+'.html'),'utf8');
  assert.doesNotMatch(page,/Public review draft|Proposed policy|proposed terms|privacy review|terms review|no effective date/i);
 }
 for(const slug of ['privacy','terms']){
  const page=await readFile(join(root,'docs/animated-stars',slug+'.html'),'utf8');
  assert.match(page,/Effective: 2027-01-05/);
 }
});
