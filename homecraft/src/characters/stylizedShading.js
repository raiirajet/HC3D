import * as T from 'three';
// Fortnite-artige Charakter-Optik: Rim-/Fresnel-Licht, weicher Farbverlauf in den Schatten, kräftigere Sättigung.
export function stylizeCharacterMaterial(mat,{rim=.28,rimColor=0xfff1e0,saturation=1.12,warmShadow=.10}={}){
 const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey?.bind(mat);
 mat.onBeforeCompile=(shader,renderer)=>{
  prev?.call(mat,shader,renderer);
  shader.uniforms.uRimStrength={value:rim};shader.uniforms.uRimColor={value:new T.Color(rimColor)};shader.uniforms.uSat={value:saturation};shader.uniforms.uWarm={value:warmShadow};
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uRimStrength;uniform vec3 uRimColor;uniform float uSat;uniform float uWarm;')
   .replace('#include <opaque_fragment>',`
 {
  vec3 rn=normalize(normal);float fres=pow(1.0-clamp(dot(rn,normalize(vViewPosition)),0.0,1.0),2.6);
  float lum=dot(outgoingLight,vec3(0.299,0.587,0.114));
  outgoingLight=mix(vec3(lum),outgoingLight,uSat);
  outgoingLight+=uRimColor*fres*uRimStrength*(0.35+0.65*smoothstep(0.0,0.6,lum));
  outgoingLight+=diffuseColor.rgb*uWarm*(1.0-smoothstep(0.0,0.35,lum));
 }
 #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>(prevKey?prevKey():'')+'|stylizedChar';
 mat.needsUpdate=true;return mat;
}
