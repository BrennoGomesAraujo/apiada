import test from 'node:test';import assert from 'node:assert/strict';import {projectFace} from '../public/watcher.js';import {readFileSync} from 'node:fs';
test('face projection is centered and foreshortens at the rim',()=>{const mid=projectFace(0,0,0,0);assert.equal(mid.x,50);assert.equal(mid.y,50);assert.equal(mid.scale,1);const right=projectFace(.24,-.17,.65,0),left=projectFace(-.24,-.17,.65,0);assert.ok(right.depth<left.depth);assert.ok(right.scale<left.scale);assert.ok(right.x>left.x)});
test('OTP uses real MFA before success and retains the single native input',()=>{const a=readFileSync('public/admin.js','utf8'),b=readFileSync('public/one-time-code.js','utf8');assert.ok(a.includes("await call('mfa',{action:'verify',factor_id:id,code:otp.value()});await otp.success()"));assert.ok(b.includes("input.autocomplete='one-time-code'"));assert.ok(!b.includes('answer = "Accept"'))});

import {revealGeometry} from '../public/theme-motion.js';
test('palette reveal reaches all four corners, even when the trigger is at an edge',()=>{for(const [x,y,w,h] of [[1360,40,1440,900],[330,36,390,844],[0,0,320,600],[999,-10,390,844]]){const g=revealGeometry(x,y,w,h);for(const a of [0,w])for(const b of [0,h])assert.ok(g.radius>=Math.hypot(g.x-a,g.y-b));assert.ok(g.x>=0&&g.x<=w&&g.y>=0&&g.y<=h)}});
test('all face features rotate consistently through yaw and pitch',()=>{for(const yaw of [-.7,0,.7])for(const pitch of [-.6,0,.6])for(const [x,y] of [[-.235,-.17],[.235,-.17],[-.29,.15],[0,.62],[.29,.15]]){const p=projectFace(x,y,yaw,pitch,40);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));assert.ok(p.x>=10&&p.x<=90&&p.y>=10&&p.y<=90);assert.ok(p.scale>=.35&&p.scale<=1)}});
test('workspace has separated metrics, interactive mascot and mode toggle',()=>{const s=readFileSync('public/workspace.js','utf8'),css=readFileSync('public/experience.css','utf8');assert.equal((s.match(/class="card metric-card"/g)||[]).length,3);assert.match(s,/Watcher\(main.querySelector\('#welcome-mascot'\)/);assert.match(css,/\.workspace-overview \.workspace-metrics \.metric-card\{display:grid/);assert.match(css,/palette-reveal::view-transition-new\(root\)/)});

import {ruleTitle,readingMinutes} from '../public/story.js';
import {delayFor,words} from '../public/motion.js';
test('story titles are cut on a word, capitalised and never empty',()=>{
 const long='era uma vez um programador que prometeu entregar o projeto na sexta, mas a sexta veio sem aviso. Depois veio o fim.';
 const t=ruleTitle(long);assert.ok(t.length<=57+1);assert.ok(t.endsWith('…'));assert.ok(/^Era uma vez/.test(t));assert.ok(!/\s…$/.test(t));assert.ok(long.startsWith(t.slice(0,-1).replace(/^E/,'e')));
 assert.equal(ruleTitle('Oi. Tudo bem com você por aí hoje?'),'Oi. Tudo bem com você por aí hoje');
 assert.equal(ruleTitle('  "Fim de papo!" Ele saiu.'),'Fim de papo. Ele saiu');assert.equal(ruleTitle('"Hoje o trabalho foi leve, ninguém reclamou de nada!" Ele saiu.'),'Hoje o trabalho foi leve, ninguém reclamou de nada');
 assert.equal(ruleTitle(''),'Uma história');assert.equal(ruleTitle(null),'Uma história');
 assert.equal(readingMinutes('a b c'),1);assert.equal(readingMinutes('palavra '.repeat(401)),3);
});
test('card entrance cascade is quick and capped',()=>{assert.equal(delayFor(0),0);assert.equal(delayFor(2),90);assert.equal(delayFor(500),360);assert.equal(delayFor(-3),0);assert.deepEqual(words('  um  dois\ttrês '),['um','dois','três'])});
test('mascot keeps Bencho attribution, native DOM and the mapped tokens',()=>{
 const js=readFileSync('public/watcher.js','utf8'),css=readFileSync('public/experience.css','utf8'),tokens=readFileSync('public/tokens.css','utf8');
 assert.match(js,/bencho\.dev\/blocks\/eye-tracker/);assert.match(js,/MIT/);assert.ok(!/from ['"]react['"]/.test(js));
 assert.match(js,/Math\.pow\(0\.73/);assert.match(js,/apiada:react/);
 for(const t of ['--card:var(--surface)','--fill-slab:var(--tile)','--fill-on:var(--mascot-ink)'])assert.ok(css.includes(t),t);
 assert.match(tokens,/--font-ui:/);assert.match(tokens,/--ease-spring:/);
 assert.match(css,/html\[data-motion=off\] \.card\.enter/);
});
test('reactions are dispatched from likes and copies',()=>{const i=readFileSync('public/interactions.js','utf8');assert.match(i,/react\('like'\)/);assert.match(i,/react\('copy'\)/);assert.match(readFileSync('public/app.js','utf8'),/startMotion\(\)/)});

test('fire transition rides the view transition as its own layer, and is skipped for reduced motion',()=>{
 const js=readFileSync('public/theme-motion.js','utf8'),css=readFileSync('public/experience.css','utf8'),c=readFileSync('public/community.js','utf8');
 assert.match(js,/view-transition-name:fx-fire/);assert.match(js,/getComputedTiming\(\)\?*\.progress|getComputedTiming\?\.\(\)\.progress/);assert.match(js,/calm\(\)/);
 assert.match(css,/view-transition-group\(fx-fire\)/);assert.match(c,/effect:on\?'fire':'sun'/);
});
test('password toggle is centred without a transform that :active can replace',()=>{const css=readFileSync('public/style.css','utf8');assert.match(css,/\.password-toggle\{[^}]*top:0;bottom:0;margin-block:auto[^}]*transform:none/)});

test('alpha.7: deck, icons, warm loading and fixed tokens',()=>{
 const m=readFileSync('public/routes/maratona.js','utf8'),app=readFileSync('public/app.js','utf8'),css=readFileSync('public/experience.css','utf8'),html=readFileSync('public/index.html','utf8'),com=readFileSync('public/community.js','utf8'),rd=readFileSync('public/routes/leitor.js','utf8');
 assert.ok(m.includes('pointermove')&&m.includes('WINDOW')&&m.includes('AHEAD'));
 assert.ok(!m.includes('touchstart'));
 assert.ok(css.includes('.watcher-3d.watch-tile-cream')&&css.includes('touch-action:manipulation'));
 assert.ok(!html.includes('▤')&&html.includes('<svg'));
 assert.ok(app.includes('function warm(')&&app.includes('isPublic'));
 assert.ok(com.includes('const warm=')&&!com.includes("const status=await communityCall('account/mode');if(status.allowed){const changed"));
 assert.ok(rd.includes('intensity=any')&&!rd.includes('contentQuery'));
});

test('alpha.7b: motion switch, eyes are strokes, OS reduce-motion no longer strips transforms',()=>{
 const mp=readFileSync('public/motion-pref.js','utf8'),w=readFileSync('public/watcher.js','utf8'),css=readFileSync('public/experience.css','utf8')+readFileSync('public/style.css','utf8');
 assert.match(mp,/data-motion|dataset\.motion/);assert.ok(!/prefers-reduced-motion/.test(css));
 assert.ok(!/\.watcher-3d \*\{animation:none/.test(css));
 assert.match(w,/class="watch-eye" fill="none"/);assert.ok(!w.includes('<rect rx="3.5"/>'));
 for(const f of ['app.js','theme-motion.js','motion.js','watcher.js','routes/maratona.js'])assert.ok(!/prefers-reduced-motion/.test(readFileSync('public/'+f,'utf8')),f);
});
