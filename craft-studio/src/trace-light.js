import * as T from 'three';
export function keyLight(s={}){const a=(s.lightAzimuth??45)*Math.PI/180,e=(s.lightElevation??55)*Math.PI/180;return {direction:new T.Vector3(Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a)),color:new T.Color(s.lightColor??'#fff3db').multiplyScalar(s.lightIntensity??0),softness:s.lightSoftness??.06}}
