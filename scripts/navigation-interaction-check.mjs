import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { findOpenPort, start, stop, waitForUrl, connect, navigate, evaluate, sleep, removeProfileDirectory } from './browser-test-helpers.mjs';

const port=await findOpenPort(), debug=await findOpenPort();
const base=`http://127.0.0.1:${port}`;
const profile=path.join(os.tmpdir(),`worldlab-navigation-${process.pid}`);
const server=start(process.execPath,['dist/index.js'],{env:{...process.env,PORT:String(port),NODE_ENV:'production'}});
const browser=start(process.env.CHROMIUM_BIN||'chromium',['--headless=new','--no-sandbox','--disable-gpu',`--remote-debugging-port=${debug}`,`--user-data-dir=${profile}`,'about:blank']);
const links=['/','/solutions','/products','/work','/company'];
let client;const cases=[];
try {
 await waitForUrl(base,'navigation test server');client=await connect(debug);const {send}=client;
 async function activate(selector,touch=false,blur=false) {
  const point=await evaluate(send,`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing control');const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  assert(Number.isFinite(point?.x) && Number.isFinite(point?.y), `No layout coordinate for ${selector}`);
  try {
   if(touch){
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,radiusX:2,radiusY:2,force:1,id:1}]});
    // A touch browser can focus the document between pointerdown and activation.
    // The old onBlur handler removed the link at this point, before touchend/click.
    if(blur){await evaluate(send,'document.activeElement?.blur()');assert.equal(await evaluate(send,"document.querySelector('.mobile-menu-toggle,.landing-mobile-menu-toggle')?.getAttribute('aria-expanded')"),'true','Touch focus loss must not remove the link');}
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   } else {
    await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
   }
  } catch (error) {
   throw new Error(`Activation failed for ${selector} at ${JSON.stringify(point)}: ${error.message}`);
  }
 }
 async function arrived(route) {
  // Up to 12s: a cold lazy route chunk on a loaded CI runner occasionally
  // exceeded the previous 6s budget (seen on unchanged main as well).
  for(let i=0;i<160;i++){
   if(await evaluate(send,`location.pathname===${JSON.stringify(route)}&&document.querySelector('#root')?.dataset.clientReady==='true'&&!!document.querySelector('h1')&&document.querySelector('link[rel=canonical]')?.href===${JSON.stringify('https://jceelabs.com'+route)}&&document.querySelector('.mobile-menu-toggle,.landing-mobile-menu-toggle')?.getAttribute('aria-expanded')==='false'`))return;
   await sleep(75);
  }
  assert.fail(`Link did not reach ${route}`);
 }
 for(const width of [320,390,768,1024]) {
  await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  for(const href of links){
   await navigate(send,base,'/company');await activate('.mobile-menu-toggle',true);
   await activate(`.mobile-nav a[href="${href}"]`,true,true);await arrived(href);
   assert(await evaluate(send,'document.documentElement.scrollWidth<=innerWidth+1'));
   cases.push({width,href,input:'touch with null-related-target blur',pass:true});
  }
  await navigate(send,base,'/company');await activate('.mobile-menu-toggle',true);
  await evaluate(send,"document.querySelector('.header-contact').focus()");
  assert(await evaluate(send,"document.activeElement.matches('.header-contact')&&document.querySelector('.mobile-menu-toggle,.landing-mobile-menu-toggle')?.getAttribute('aria-expanded')==='false'"),'Keyboard focus outside closes the disclosure without stealing focus');
  await activate('.mobile-menu-toggle',true);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert(await evaluate(send,"document.activeElement.matches('.mobile-menu-toggle')&&document.activeElement.getAttribute('aria-expanded')==='false'"));
  await activate('.mobile-menu-toggle',true);await activate('.header-contact',true);await arrived('/consultation');
  cases.push({width,href:'/consultation',input:'outside tap while menu open',pass:true});
 }
 await send('Emulation.setTouchEmulationEnabled',{enabled:false});
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 for(const href of links){
  await navigate(send,base,'/');
  await activate(`.landing-desktop-nav a[href="${href}"]`);await arrived(href);cases.push({width:1440,href,input:'mouse',pass:true});
 }
 await navigate(send,base,'/technology');await activate('.wordmark');await arrived('/');
 await activate('.landing-header-contact');await arrived('/consultation');
 // Regression: public route transitions must not reload the document or
 // briefly display the homepage while the destination lazy chunk resolves.
 await navigate(send,base,'/technology');
 await evaluate(send,"window.__worldlabNavigationDocumentToken='route-persistence-check'");
 await evaluate(send,`document.querySelector('.capability-details__related[href="/solutions#assessment"]').scrollIntoView({block:'center',behavior:'instant'})`);
 await activate('.capability-details__related[href="/solutions#assessment"]');
 await arrived('/solutions');
 for (let attempt=0;attempt<80;attempt++){
  if(await evaluate(send,"document.querySelector('h1')?.textContent?.includes('Make the handoff easier to trust')")) break;
  await sleep(75);
 }
 const transition=await evaluate(send,`({
   documentPreserved:window.__worldlabNavigationDocumentToken==='route-persistence-check',
   correctHeading:document.querySelector('h1')?.textContent?.includes('Make the handoff easier to trust'),
   homepageVisible:!!document.querySelector('.landing-home'),
   location:location.pathname
 })`);
 assert.equal(transition.documentPreserved,true,'Internal navigation unexpectedly reloaded the document');
 assert.equal(transition.homepageVisible,false,'Homepage appeared during destination route');
 assert.equal(transition.correctHeading,true,'Solutions destination heading missing');
 cases.push({width:1440,href:'/solutions#assessment',input:'same-document navigation',pass:true});
 await navigate(send,base,'/work');
 await evaluate(send,"window.__worldlabNavigationDocumentToken='solutions-route-check'");
 await evaluate(send,`document.querySelector('.brand-footer a[href="/technology/engineering-log"]').scrollIntoView({block:'center',behavior:'instant'})`);
 await activate('.brand-footer a[href="/technology/engineering-log"]');
 await arrived('/technology/engineering-log');
 assert.equal(await evaluate(send,"window.__worldlabNavigationDocumentToken"),'solutions-route-check','Solutions to the engineering log caused a document reload');
 cases.push({width:1440,href:'/technology/engineering-log#current-integration',input:'same-document fragment navigation',pass:true});
 // Native anchors remain keyboard-operable, even after a focus excursion.
 await navigate(send,base,'/');await evaluate(send,"document.querySelector('.landing-desktop-nav a[href=\"/products\"]').focus()");
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await arrived('/products');
 cases.push({width:1440,href:'/products',input:'keyboard Enter',pass:true});
 assert.deepEqual(client.runtimeErrors,[]);assert.deepEqual(client.networkFailures,[]);
 const output=path.resolve('node_modules/.cache/worldlab-navigation');
 await mkdir(output,{recursive:true});await writeFile(path.join(output,'result.json'),JSON.stringify({cases,logoHome:true,desktopContact:true,escapeFocusRestored:true,keyboardFocusOutsideCloses:true,runtimeErrors:client.runtimeErrors,networkFailures:client.networkFailures},null,2));
 console.log(`Navigation PASS: ${cases.length} route activations plus home, contact and Escape focus checks.`);
} finally {client?.close();await stop(browser.child);await stop(server.child);await removeProfileDirectory(profile);}
