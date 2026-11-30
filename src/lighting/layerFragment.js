import { officeLightingFragment } from './renderer';

// Material and object coordinates come from the displayed layer's frame.
// Keep the V3 light response, falloff, blend order and colors in one source.
const uniforms = `
uniform vec4 uFrame,uFloorFrame,uGlassFrame,uCabinetFrame;
uniform sampler2D uWorkstations,uWorkstationSprite;
uniform float uHasWorkstations;
uniform float uMaterial,uMirror,uCabinetMirror,uHasCabinet;
vec2 localUV(vec2 point,vec4 frame){return (point-frame.xy)/frame.zw;}
vec4 cabinetAt(vec2 t){
  if(any(lessThan(t,vec2(0.)))||any(greaterThan(t,vec2(1.))))return vec4(0.);
  return texture2D(uMask,t);
}
`;
export const layerFragment = officeLightingFragment
  .replace('const vec2 A=', uniforms + '\nconst vec2 A=')
  .replace(/vec4 sourceAt\(vec2 p\)[\s\S]*?vec3 screen/, `
float green(vec2 p){
  vec4 c=cabinetAt((p-vec2(151.96,134.72))/vec2(254.91,170.10));
  return c.a*smoothstep(.02,.10,c.g-c.b)*smoothstep(-.02,.04,c.g-c.r)*smoothstep(.15,.35,c.g);
}
vec3 screen`)
  .replace(/void main\(\)\{[\s\S]*?float blue=/, `
void main(){
  vec4 tex=texture2D(uImg,uv);
  if(tex.a==0.){gl_FragColor=vec4(0.);return;}
  vec2 point=uFrame.xy+vec2(mix(uv.x,1.-uv.x,uMirror),uv.y)*uFrame.zw;
  vec2 p=localUV(point,uFloorFrame)*vec2(629.,363.)+vec2(21.,186.);
  vec2 cu=localUV(point,uCabinetFrame);
  cu.x=mix(cu.x,1.-cu.x,uCabinetMirror);
  vec2 po=cu*vec2(254.91,170.10)+vec2(151.96,134.72),pw=po;
  float floorM=float(uMaterial==1.),wallM=float(uMaterial==2.),glass=float(uMaterial==3.);
  float cabinet=float(uMaterial==4.);
  if(uMaterial==5.){
    // The existing IT artwork is one sprite. These vertices are in its own UV space.
    vec2 t=uv*vec2(320.,249.);
    floorM=quad(t,vec2(0.,149.),vec2(133.,72.),vec2(306.,171.),vec2(173.,248.));
    glass=quad(t,vec2(278.,85.),vec2(306.,101.),vec2(306.,171.),vec2(278.,155.));
    cabinet=cabinetAt(cu).a;
    vec2 deskUV=(t-vec2(202.,96.))/75.;
    float workstation=0.;
    if(all(greaterThanEqual(deskUV,vec2(0.))) && all(lessThanEqual(deskUV,vec2(1.))))
      workstation=texture2D(uWorkstationSprite,vec2(1.-deskUV.x,deskUV.y)).a;
    wallM=(1.-floorM)*(1.-glass)*(1.-workstation);
    floorM*=1.-workstation;
  }
  float plant=green(po)*uHasCabinet;
  vec3 col=tex.rgb;
  float blue=`)
  .replace(/\/\/ Blue studio environment[\s\S]*?\/\/ Normals/, '// Normals')
  .replace('float baseShadow=exp(-pow(seg(p,A,B)/6.,2.));','float baseShadow=0.;')
  .replace('float ps=0.;for','float ps=0.;if(wallOnly>0. && uVisible>0.)for')
  .replace('glassGlow(p-uShift*.10)', 'glassGlow(localUV(point,uGlassFrame)*vec2(281.,340.)+T-uShift*.10)')
  .replace('gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);',`
    if(uHasWorkstations>0. && floorM>0.){
      float occlusion=0.;
      for(int j=-3;j<=3;j++){for(int i=-3;i<=3;i++){
        occlusion+=texture2D(uWorkstations,uv+vec2(float(i),float(j))*2.4/uFrame.zw).a;
      }}
      col*=1.-clamp(occlusion/49.*.38*floorM*uShadow,0.,.65);
    }
    gl_FragColor=vec4(clamp(col,0.,1.),tex.a);`);
