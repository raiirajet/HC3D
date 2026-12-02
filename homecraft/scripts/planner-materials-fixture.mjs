import {template,setParcel,addLandscape,validate} from '../src/core.js';
import {graphicsSettings} from '../src/graphics.js';
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
export function plannerMaterialsFixture(){
 const p=template('studio','Material-Testgrundstück');
 setParcel(p,{width:20,depth:15,x:-4,y:-4,rotation:0});
 addLandscape(p,'grass',rect(-3,-3,3,8));
 addLandscape(p,'gravel',rect(7,-2,2,8));
 addLandscape(p,'oak',rect(1,6,5,3));
 addLandscape(p,'tile',rect(8,7,4,2));
 p.graphics=graphicsSettings({...p.graphics,quality:'high'});
 return validate(JSON.parse(JSON.stringify(p)));
}
