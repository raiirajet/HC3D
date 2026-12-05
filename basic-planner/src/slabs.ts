import clipping from 'polygon-clipping';
import {rooms,wallFootprint,polygonArea,type Point,type Wall} from './model.ts';
type Ring=[number,number][];type Polygon=Ring[];
const ring=(p:Point[]):Ring=>[...p,p[0]].map(q=>[q.x,q.y]);
const area=(r:Ring)=>Math.abs(polygonArea(r.slice(0,-1).map(([x,y])=>({x,y}))));
export function slabPolygons(walls:Wall[],holes:Point[][]=[]):Point[][][]{const faces=rooms(walls);if(!faces.length)return [];const facePolys=faces.map(p=>[ring(p)] as Polygon),zone=clipping.union(facePolys[0],...facePolys.slice(1));const footprints=walls.map(w=>[ring(wallFootprint(w,walls))] as Polygon).filter(p=>clipping.intersection(zone,p).some(q=>area(q[0])>1e-8));const solid=clipping.union(zone,...footprints);return (holes.length?clipping.difference(solid,...holes.map(h=>[ring(h)] as Polygon)):solid).map(p=>p.map(r=>r.slice(0,-1).map(([x,y])=>({x,y}))))}
