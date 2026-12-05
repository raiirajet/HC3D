import test from 'node:test';import assert from 'node:assert/strict';import {safeInsets,viewportMetrics,viewportStyle,homeChromeInsets} from '../src/game-display.js';test('native display insets are normalized',()=>{assert.deepEqual(safeInsets({top:21.4,right:Infinity,bottom:-3,left:900}),{top:22,right:0,bottom:0,left:240})});
test('visible viewport uses actual size, not double keyboard subtraction',()=>{assert.deepEqual(viewportMetrics({layoutHeight:844,visualHeight:510,imeOverlap:334,keyboard:true}),{height:510,keyboard:true});assert.deepEqual(viewportMetrics({layoutHeight:510,visualHeight:510,imeOverlap:0,keyboard:true}),{height:510,keyboard:true});assert.deepEqual(viewportMetrics({layoutHeight:844,visualHeight:422,scale:2}),{height:844,keyboard:false});assert.deepEqual(viewportMetrics({layoutHeight:411,visualHeight:411}),{height:411,keyboard:false})});

test('rotation without a text keyboard never retains a stale pixel viewport',()=>{const stale=viewportMetrics({layoutHeight:897,visualHeight:411});assert.deepEqual(viewportStyle(stale),{height:'100dvh',keyboard:false,top:'0px'});assert.deepEqual(viewportStyle(stale,{editable:true,offsetTop:12}),{height:'411px',keyboard:true,top:'12px'});assert.deepEqual(viewportStyle(viewportMetrics({layoutHeight:411,visualHeight:411}),{nativeKeyboard:true}),{height:'411px',keyboard:true,top:'0px'});assert.deepEqual(viewportStyle(stale,{offsetTop:35}),{height:'100dvh',keyboard:false,top:'0px'})});

test('home immersive chrome distinguishes visible bars, real cutouts and swipe-only insets',()=>{
 const raw={top:58,bottom:32,hardTop:0,hardBottom:0,barsTop:0,barsBottom:0,gestureBottom:32,webWidth:411};
 assert.deepEqual(homeChromeInsets(raw,411),{top:0,bottom:6,inline:false,cutoutLane:0,headerHeight:53});
 assert.deepEqual(homeChromeInsets({...raw,hardTop:44,hardBottom:28,barsTop:44,barsBottom:28},411),{top:44,bottom:28,inline:false,cutoutLane:0,headerHeight:53});
 assert.deepEqual(homeChromeInsets({top:32,bottom:24},411),{top:32,bottom:24,inline:false,cutoutLane:0,headerHeight:53});
});
test('home header reuses the camera band only when both control lanes fit',()=>{
 const raw={top:44,bottom:24,hardTop:44,hardBottom:0,barsTop:0,barsBottom:0,gestureBottom:24,webWidth:411,cutoutLeft:190,cutoutRight:221,cutoutBottom:32};
 assert.deepEqual(homeChromeInsets(raw,411),{top:0,bottom:6,inline:true,cutoutLane:176,headerHeight:53});
 assert.equal(homeChromeInsets(raw,897).top,44);
 assert.equal(homeChromeInsets({...raw,barsTop:24},411).top,44);
 assert.equal(homeChromeInsets({...raw,cutoutLeft:20,cutoutRight:55},411).top,44);
 assert.equal(homeChromeInsets({...raw,cutoutRight:270},411).inline,false);
 assert.equal(homeChromeInsets({...raw,cutoutBottom:81},411).inline,false);
 assert.deepEqual(homeChromeInsets({...raw,hardTop:60,cutoutBottom:56},411),{top:0,bottom:6,inline:true,cutoutLane:176,headerHeight:62});
});
