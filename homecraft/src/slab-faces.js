// ExtrudeGeometry shares one group for both caps. Split by the geometric normal.
// Local +Z becomes world +Y after the planner's -PI/2 X rotation.
export const SLAB_TOP=0,SLAB_BOTTOM=1,SLAB_EDGE=2;
export function classifySlabFace(normalZ){return normalZ>.9?SLAB_TOP:normalZ<-.9?SLAB_BOTTOM:SLAB_EDGE}
export function splitSlabFaces(geometry){
 const normals=geometry.getAttribute('normal'),index=geometry.getIndex(),count=index?index.count:normals.count;
 geometry.clearGroups();let start=0,material=-1;
 for(let i=0;i<count;i+=3){const face=classifySlabFace(normals.getZ(index?index.getX(i):i));if(face!==material){if(i>start)geometry.addGroup(start,i-start,material);start=i;material=face}}
 if(count>start)geometry.addGroup(start,count-start,material);return geometry;
}
// BoxGeometry material order is +X, -X, +Y, -Y, +Z, -Z.
export function deckFaceMaterials(structure,finish){return [structure,structure,finish,structure,structure,structure]}
