precision highp float;varying vec2 uv;uniform sampler2D uImg;uniform vec2 uShift,uObj,uWallObj;uniform float uVisible,uAtt,uDepth,uHome;uniform sampler2D uMask;uniform float uSun,uLamp,uAmbient,uShadow,uReflection,uRaw,uWarmth;
const vec2 A=vec2(21.,390.),B=vec2(376.,186.),C=vec2(650.,343.),D=vec2(302.,549.),T=vec2(21.,209.),U=vec2(376.,7.),V=vec2(302.,369.);
float edge(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return (e.x*(p.y-a.y)-e.y*(p.x-a.x))/length(e);}
float quad(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){return smoothstep(-.7,1.2,min(min(edge(p,a,b),edge(p,b,c)),min(edge(p,c,d),edge(p,d,a))));}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=b-a;return length(p-a-q*clamp(dot(p-a,q)/dot(q,q),0.,1.));}
float gauss(vec2 p,vec2 center,vec2 rad,float ang){vec2 d=p-center;float c=cos(ang),s=sin(ang);d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y)/rad;return exp(-dot(d,d)*1.65);}
vec4 sourceAt(vec2 p){vec2 t=p/vec2(650.,550.21);if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)return vec4(0.);return texture2D(uImg,t);}
float green(vec2 p){vec3 c=sourceAt(p).rgb;return smoothstep(.02,.10,c.g-c.b)*smoothstep(-.02,.04,c.g-c.r)*smoothstep(.15,.35,c.g);}
vec3 screen(vec3 a,vec3 b){return 1.-(1.-a)*(1.-clamp(b,0.,1.));}
float slat(vec2 p,vec2 center,vec2 r){vec2 d=p-center;float c=cos(.52),s=sin(.52);vec2 a=abs(vec2(c*d.x+s*d.y,-s*d.x+c*d.y))/r;float soft=(1.-smoothstep(.10,1.12,a.x))*(1.-smoothstep(.0,1.22,a.y));return .72*soft+.28*gauss(p,center,r*1.2,.52);}
vec3 warm(vec3 v){return mix(vec3(dot(v,vec3(.299,.587,.114))),v,clamp(uWarmth,0.,1.5));}
float glassGlow(vec2 p){float sum=0.;for(int i=0;i<4;i++){float f=float(i);vec2 origin=mix(T,V,.12+f*.24);sum+=gauss(p,origin+vec2(0.,37.+mod(f,2.)*16.),vec2(15.,23.),-.22)*.92;sum+=gauss(p,origin+vec2(5.,74.+mod(f,2.)*11.),vec2(15.,21.),-.22)*.78;sum+=gauss(p,origin+vec2(7.,131.),vec2(18.,24.),-.20)*.65;}return sum;}

uniform sampler2D uNormalMap,uMaterialMap;uniform float uPbr,uSsao,uRay;
vec4 mapAt(vec2 s){if(s.x<0.||s.y<0.||s.x>=780.||s.y>=585.)return vec4(0.);return texture2D(uMaterialMap,s/vec2(780.,585.));}
float materialId(vec4 m){return floor(m.a*255./50.+.5);}
float depthOf(vec4 m){return (floor(m.r*255.+.5)*256.+floor(m.g*255.+.5))/65535.*1200.-500.;}
vec3 advancedLight(vec3 col,vec2 st){
 if(uPbr+uSsao+uRay<.0001)return col;
 vec4 m=mapAt(st);float id=materialId(m);if(id<.5||id==5.)return col;
 vec3 N=normalize(texture2D(uNormalMap,st/vec2(780.,585.)).rgb*2.-1.);float r=m.b,d=depthOf(m);vec3 L=normalize(vec3(.35+uShift.x*.003,.65+uShift.y*.003,1.)),V=normalize(vec3(-1.,1.,1.)),H=normalize(L+V);
 float nl=max(dot(N,L),0.),nv=max(.04,dot(N,V)),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);float a2=pow(r,4.),den=nh*nh*(a2-1.)+1.;float D=a2/(3.14159265*den*den+.00001),f0=id==3.? .08:.04,F=f0+(1.-f0)*pow(1.-vh,5.),gk=(r+1.)*(r+1.)/8.;float G=nv/(nv*(1.-gk)+gk)*nl/(nl*(1.-gk)+gk);float spec=min(.14,D*F*G/(4.*nv*max(nl,.04)+.0001)*nl*.65);
 float occ=0.,hit=0.,nc=-N.x+N.y+N.z;
 if(id!=3.&&abs(nc)>.05&&uSsao>0.){vec2 grad=-vec2(1.73205*(N.x+N.y),-N.x+N.y-2.*N.z)/nc;for(int j=0;j<8;j++){float ang=float(j)*.785398;float rad=mod(float(j),2.)>.5?11.3137:5.;vec2 off=vec2(cos(ang),sin(ang))*rad;vec4 o=mapAt(st+off);float oid=materialId(o);if(oid>.5&&oid!=3.&&oid!=5.&&oid!=id){float delta=depthOf(o)-d-dot(grad,off);occ+=smoothstep(1.5,9.,delta)*(1.-smoothstep(24.,80.,delta));}}occ=occ/8.*(id==2.? .45:1.);}
 if(id==1.&&uRay>0.){vec2 dir=vec2(.866*(L.x+L.y),-.5*L.x+.5*L.y-L.z);float dz=-L.x+L.y+L.z;for(int j=1;j<=12;j++){float t=float(j)*5.;vec4 o=mapAt(st+dir*t);float oid=materialId(o);if(oid>.5&&oid!=3.&&oid!=5.&&oid!=id){float delta=depthOf(o)-d-dz*t;hit=max(hit,smoothstep(2.,10.,delta)*(1.-smoothstep(45.,95.,delta))*(1.-float(j)/16.));}}}
 float shade=1.-clamp((occ*.30*uSsao+hit*.16*uRay)*uShadow,0.,.32);col*=shade;float direct=uPbr*uSun*(1.-hit*.4*uRay);col*=1.+.045*nl*direct;col+=warm(vec3(1.,.82,.63))*spec*direct;return col;
}

void main(){vec2 stage=uv*vec2(780.,585.);vec2 p=stage-vec2(56.,6.);vec4 tex=sourceAt(p);vec3 col=tex.rgb;
// Surface masks in original image coordinates. Glass is in front of the floor and wall.
float glass=quad(p,T,V,D,A);float floorM=quad(p,A,B,C,D)*(1.-glass);float wallM=quad(p,T,U,B,A)*(1.-glass);
vec2 po=p-uObj,pw=p-uWallObj;float cabinet=quad(po,vec2(207.,222.),vec2(323.,156.),vec2(359.,177.),vec2(237.,247.));cabinet=max(cabinet,quad(po,vec2(207.,222.),vec2(237.,239.),vec2(237.,302.),vec2(207.,285.)));cabinet=max(cabinet,quad(po,vec2(237.,239.),vec2(359.,177.),vec2(359.,232.),vec2(237.,302.)));
cabinet*=uVisible;vec2 mtc=(po/vec2(650.,550.21)*vec2(1433.,1213.)-vec2(448.,320.))/vec2(354.,358.);float oa=0.;if(mtc.x>=0.&&mtc.x<=1.&&mtc.y>=0.&&mtc.y<=1.)oa=texture2D(uMask,mtc).a*uVisible;if(uHome<.5)cabinet=max(cabinet,oa);float plant=green(p)*gauss(po,vec2(239.,218.),vec2(55.,75.),0.);float blue=smoothstep(.10,.30,col.b-col.r)*smoothstep(.12,.36,col.b-col.g);float lampObject=uVisible*gauss(po,vec2(281.,168.),vec2(19.,17.),0.);float wallOnly=wallM*(1.-cabinet)*(1.-clamp(plant*1.8+blue*0.9+lampObject*.9,0.,1.));floorM*=1.-cabinet;
// Blue studio environment, directional fill, radial softbox.
float soft=gauss(stage,vec2(160.,130.),vec2(335.,238.),0.);float middle=gauss(stage,vec2(450.,285.),vec2(520.,160.),0.);vec3 bg=vec3(.535,.714,.914)+vec3(.245,.15,.065)*soft+vec3(.105,.08,.055)*middle;bg+=vec3(.105,.075,.045)*(1.-uv.x)*.75;
// Contact shadow and falloff use the original footprint, not an oval beneath the image.
float ds=min(seg(p-vec2(1.,3.),A,D),seg(p-vec2(1.,3.),D,C));float farS=min(seg(p-vec2(5.,9.),A,D),seg(p-vec2(5.,9.),D,C));float side=seg(p-vec2(4.,6.),B,C);float extShadow=.49*exp(-ds*ds/9.)+.28*exp(-farS*farS/330.)+.095*exp(-side*side/210.);bg=mix(bg,vec3(.17,.32,.49),clamp(extShadow*uShadow,0.,.82));
// Reflected luminous window bands on the studio surface, emanating from the glass bottom edge.
float along=clamp((p.x-A.x)/(D.x-A.x),0.,1.);float edgeY=mix(A.y,D.y,along);float gap=p.y-edgeY;float mirrorMask=smoothstep(0.,2.,gap)*(1.-smoothstep(8.,82.,gap))*smoothstep(A.x-9.,A.x+13.,p.x)*(1.-smoothstep(D.x-5.,D.x+15.,p.x));vec2 mp=vec2(p.x,edgeY-gap/.69);vec4 mt=sourceAt(mp);vec3 mr=vec3(0.);float ma=0.;for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){vec4 ss=sourceAt(mp+vec2(float(i)*5.,float(j)*8.));mr+=ss.rgb*ss.a;ma+=ss.a;}}mr/=max(ma,.001);bg=mix(bg,mr,mirrorMask*clamp(uReflection*.21,0.,.36)*min(ma/9.,1.));float reflected=glassGlow(mp-uShift*.10)*mirrorMask;float reflectionAmount=clamp(reflected*.67*uReflection,0.,.85);bg=screen(bg,warm(vec3(1.,.76,.52))*reflectionAmount);bg=mix(bg,warm(vec3(1.,.87,.73)),reflectionAmount*.22);
if(uRaw>.5){vec3 plain=vec3(.80,.88,.97);gl_FragColor=vec4(mix(plain,col,tex.a),1.);return;}
// Normals are approximated by wall/floor/glass planes; response is evaluated in the fragment shader.
vec3 N=normalize(mix(mix(vec3(0.,0.,1.),vec3(-.707,.707,0.),wallM),vec3(.707,.707,0.),glass));vec3 L=normalize(vec3(.7+uShift.x*.003,-.35+uShift.y*.003,1.));float nl=max(dot(N,L),0.);
col*=1.-uAmbient*(.018+.028*wallOnly)*(1.-.25*nl);col=mix(col,col*vec3(.96,.98,1.035),wallOnly*.30*uAmbient);float wallShade=gauss(p,vec2(348.,122.),vec2(115.,155.),0.);col*=1.-wallOnly*wallShade*.10*uAmbient;col=screen(col,vec3(.09,.105,.16)*wallOnly*gauss(p,vec2(85.,175.),vec2(220.,180.),0.)*uAmbient);
// Cabinet and wall contact occlusion (selectively masked).
float contact=exp(-pow(seg(po,vec2(237.,303.),vec2(359.,233.))/5.5,2.));float penumbra=gauss(po,vec2(289.,283.),vec2(80.,14.),-.52);float baseShadow=exp(-pow(seg(p,A,B)/6.,2.));col*=1.-clamp(uShadow*floorM*(uVisible*(.49*contact+.22*penumbra)+.23*baseShadow+uVisible*min(uDepth/40.,1.)*.22*gauss(po,vec2(286.,292.)-vec2(19.+uShift.x*.25,-10.+uShift.y*.16),vec2(80.,20.),-.52)),0.,.6);
float cabinetWall=uVisible*uAtt*gauss(pw,vec2(222.,247.),vec2(23.,66.),-.1);col*=1.-wallOnly*clamp(cabinetWall*.38*uShadow,0.,.65);
// Soft silhouette shadow sampled from green plant pixels, projected left of the plant.
float ps=0.;for(int j=0;j<7;j++){for(int i=0;i<7;i++){ps+=green(pw+uObj+vec2(27.+float(i-3)*2.4,-9.+float(j-3)*2.4));}}ps/=49.;ps*=uVisible*uAtt*gauss(pw,vec2(218.,214.),vec2(45.,70.),0.);col*=1.-clamp(ps*.26*wallOnly*uShadow,0.,.6);
// Warm light from lamp. Keep it concentrated on the wall and cabinet top.
float halo=uVisible*uAtt*gauss(pw,vec2(274.,165.),vec2(54.,60.),-.45);float wideHalo=uVisible*uAtt*gauss(pw,vec2(270.,165.),vec2(86.,83.),-.45);col=screen(col,warm(vec3(1.,.52,.24))*clamp((halo*.64+wideHalo*.16)*wallOnly*uLamp,0.,.85));col=mix(col,col*mix(vec3(1.05),vec3(1.10,1.045,.90),clamp(uWarmth,0.,1.5)),clamp((halo*.72+wideHalo*.16)*wallOnly*uLamp,0.,.85));
float deskGlow=uVisible*gauss(po,vec2(285.,195.),vec2(33.,16.),-.52);col=screen(col,warm(vec3(1.,.64,.36))*deskGlow*cabinet*.40*uLamp);float pool=uVisible*slat(po,vec2(281.,320.),vec2(60.,29.));col=screen(col,warm(vec3(1.,.62,.29))*pool*floorM*.59*uLamp);col+=warm(vec3(.09,.035,.005))*pool*floorM*uLamp;
// Warm directional patches: multiple rectangular soft bands, following the isometric floor plane.
vec2 q=p-uShift;float patches=0.;patches+=slat(q,vec2(456.,268.),vec2(48.,16.))*.77;patches+=slat(q,vec2(485.,303.),vec2(55.,17.));patches+=slat(q,vec2(510.,334.),vec2(50.,15.))*.60;patches+=slat(q,vec2(437.,363.),vec2(56.,20.))*.83;patches+=slat(q,vec2(597.,337.),vec2(46.,16.))*.89;patches+=slat(q,vec2(328.,348.),vec2(40.,17.))*.24;
float hot=clamp(patches*floorM*uSun,0.,1.30);col=screen(col,warm(vec3(1.,.69,.37))*hot*.81);col+=warm(vec3(.13,.06,.012))*hot;
// Vertical highlights on the glass. UV is the actual projected facade plane, not the floor.
float glint=glass*clamp(glassGlow(p-uShift*.10)*uReflection,0.,1.15);col=screen(col,warm(vec3(1.,.76,.54))*glint*.81);col=mix(col,col*mix(vec3(1.02),vec3(1.09,1.025,.94),clamp(uWarmth,0.,1.5)),glint*.3);
col=advancedLight(col,stage);
// Composite against the studio background. Texture pixels are never displaced.
gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);
}