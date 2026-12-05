import {contains,type RoomArea} from './measurements.ts';
import {type Plan,type Point,type RoomName} from './model.ts';
export function inRoom(room:RoomArea,p:Point){return room.rings.some(poly=>contains(p,poly[0])&&!poly.slice(1).some(h=>contains(p,h)))}
export function namesForRoom(p:Plan,room:RoomArea,floor=p.storeys?.active??0):RoomName[]{return(p.roomNames||[]).filter(n=>n.floor===floor&&inRoom(room,n.at))}
