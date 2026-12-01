import test from 'node:test';import assert from 'node:assert/strict';
import {lowerLevel,clampPreview,ghostMarkup} from '../src/studio-preview.js';
test('nearest lower level by elevation, independent of array order',()=>{const a={id:'a',z:0},b={id:'b',z:3},c={id:'c',z:7};assert.equal(lowerLevel([c,a,b],c),b);assert.equal(lowerLevel([c,a,b],a),null)});
test('floating preview stays inside workspace including very small displays',()=>{assert.deepEqual(clampPreview({x:-40,y:300,w:400,h:200},320,240),{x:0,y:40,w:320,h:200});assert.deepEqual(clampPreview({x:10,y:10,w:150,h:80},100,70),{x:0,y:0,w:100,h:70})});
test('ghost rooms and openings cannot be selected or mutate source',()=>{const floor={id:'lower',walls:[{a:{x:0,y:0},b:{x:4,y:0},thickness:.2,openings:[{type:'door',t:2,width:1}]}]},rooms=[{name:'A & B',area:4,points:[{x:0,y:0},{x:4,y:0},{x:4,y:1}]}],before=JSON.stringify(floor);const h=ghostMarkup(floor,rooms,x=>x*10,y=>y*10,10,s=>String(s).replaceAll('&','&amp;'));assert.match(h,/pointer-events="none"/);assert.match(h,/data-ghost-room/);assert.match(h,/data-ghost-opening="door"/);assert.match(h,/A &amp; B/);assert.doesNotMatch(h,/data-wall=|data-room=/);assert.equal(JSON.stringify(floor),before)});

import {clampStudioPreview,previewRailHeight} from '../src/studio-preview.js';
test('floating studio preview avoids top plan controls and remains within the workspace',()=>{for(const [w,h] of [[390,520],[900,200],[320,120]]){const q=clampStudioPreview({x:-20,y:-40,w:700,h:900},w,h);assert.ok(q.y>=previewRailHeight(h));assert.ok(q.x>=0&&q.x+q.w<=w);assert.ok(q.y+q.h<=h)}});
