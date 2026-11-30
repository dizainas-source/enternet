import { useEffect, useRef, useState } from 'react';
import { createOfficeLightingRenderer, officeLightingFragment as prototypeFragment } from './lighting/renderer';

const ernestasLayers = [
  ['0c66c',47,400,1386,813], ['a4ad6',47,400,1386,813],
  ['36581',47,15,782,839], ['7f8ee',47,15,782,839],
  ['51b92',60,469,607,734], ['76f28',335,297,562,375],
];
const load = (name) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = `${import.meta.env.BASE_URL}assets/office-layers/${name}.png`;
});

export function RoomLighting({ room = 'ernestas', roomLayers, roomSize }) {
  const ref = useRef(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    setActive(false);
    const isSeo = room === 'seo';
    const layers = isSeo ? roomLayers.map(([, name, frame]) => [name, ...frame]) : ernestasLayers;
    const [roomWidth, roomHeight] = roomSize;
    const [floor, glass, cabinet] = isSeo ? roomLayers : [];
    const glslVec = (x, y) => `vec2(${Number(x).toFixed(2)},${Number(y).toFixed(2)})`;
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;
    let cancelled = false;
    let renderer;
    Promise.all(layers.map(([name]) => load(name))).then((images) => {
      if (cancelled) return;
      // Downsample the SEO artwork before uploading it: WebGL 1's linear
      // filtering alone aliases the fine floorboards when reducing a NPOT texture.
      const source = document.createElement('canvas'); source.width = isSeo ? 716 : 1433; source.height = isSeo ? 542 : 1213;
      const ctx = source.getContext('2d');
      if (isSeo) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.scale(source.width / roomWidth, source.height / roomHeight);
      }
      // Keep SEO furniture in its original DOM layers above the lit surfaces.
      // Compositing it into the canvas as well double-draws transparent edges.
      layers.forEach(([,x,y,w,h], i) => {
        if (!isSeo || i < 2) ctx.drawImage(images[i],x,y,w,h);
      });
      // Preserve the prototype's calculations but remove its stand-alone studio background.
      let fragment = prototypeFragment
        .replace('vec2 stage=uv*vec2(780.,585.);vec2 p=stage-vec2(56.,6.);', 'vec2 p=uv*vec2(650.,550.21);vec2 stage=p+vec2(56.,6.);')
        .replace('gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);', 'gl_FragColor=vec4(clamp(col,0.,1.),tex.a);');
      if (isSeo) {
        fragment = prototypeFragment
          .replace('uniform sampler2D uImg;', 'uniform sampler2D uImg,uFloor,uGlass;')
          // SEO's glass follows the opposite diagonal from Ernesto's glass.
          // Convert its Figma frame from room pixels into V3's local space.
          .replace('T=vec2(21.,209.),U=vec2(376.,7.),V=vec2(302.,369.)', 'T=vec2(332.28,0.),U=vec2(376.,7.),V=vec2(647.94,203.17)')
          .replace('vec2 stage=uv*vec2(780.,585.);vec2 p=stage-vec2(56.,6.);', 'vec2 p=uv*vec2(650.,550.21);vec2 stage=p+vec2(56.,6.);')
          .replace('float glass=quad(p,T,V,D,A);float floorM=quad(p,A,B,C,D)*(1.-glass);float wallM=quad(p,T,U,B,A)*(1.-glass);', `
            vec2 room=uv*${glslVec(roomWidth, roomHeight)};
            vec2 fu=(room-${glslVec(...floor[2].slice(0, 2))})/${glslVec(...floor[2].slice(2))};
            vec2 gu=(room-${glslVec(...glass[2].slice(0, 2))})/${glslVec(...glass[2].slice(2))};
            float glass=0.,floorM=0.,wallM=0.;
            if(all(greaterThanEqual(fu,vec2(0.)))&&all(lessThanEqual(fu,vec2(1.)))) floorM=texture2D(uFloor,fu).a;
            if(all(greaterThanEqual(gu,vec2(0.)))&&all(lessThanEqual(gu,vec2(1.)))) glass=texture2D(uGlass,gu).a;
            floorM*=1.-glass;`)
          .replace(/vec2 po=p-uObj,pw=p-uWallObj;float cabinet=[\s\S]*?float plant=/, `
            vec2 cu=(room-${glslVec(...cabinet[2].slice(0, 2))})/${glslVec(...cabinet[2].slice(2))};
            vec2 cabinetPoint=cu*vec2(254.91,170.10)+vec2(151.96,134.72);
            vec2 po=cabinetPoint,pw=cabinetPoint;
            float cabinet=0.;
            if(all(greaterThanEqual(cu,vec2(0.)))&&all(lessThanEqual(cu,vec2(1.)))) cabinet=texture2D(uMask,cu).a;
            float plant=`)
          // Contact occlusion must touch the actual cabinet silhouette. The
          // prototype's wall/floor seam belongs to a different room, so it
          // cannot be projected onto SEO's floor as a fixed line.
          .replace('float baseShadow=exp(-pow(seg(p,A,B)/6.,2.));', 'float baseShadow=0.;')
          .replace('float penumbra=gauss(po,vec2(289.,283.),vec2(80.,14.),-.52);', 'contact*=max(texture2D(uMask,clamp(cu+vec2(0.,-.02),0.,1.)).a,texture2D(uMask,clamp(cu+vec2(0.,-.04),0.,1.)).a);float penumbra=gauss(po,vec2(289.,283.),vec2(80.,14.),-.52);')
          // The wall is rendered by its own component. Its plant-shadow loop
          // contributes nothing where wallOnly is zero, so skip those samples.
          .replace('float ps=0.;for(int j=0;j<7;j++){for(int i=0;i<7;i++){ps+=green(pw+uObj+vec2(27.+float(i-3)*2.4,-9.+float(j-3)*2.4));}}', 'float ps=0.;if(wallOnly>0.){for(int j=0;j<7;j++){for(int i=0;i<7;i++){ps+=green(pw+uObj+vec2(27.+float(i-3)*2.4,-9.+float(j-3)*2.4));}}}')
          .replace('gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);', 'gl_FragColor=vec4(clamp(col,0.,1.),tex.a);');
      }
      const textures = [['uImg', source], ['uMask', images[isSeo ? 2 : 5]]];
      if (isSeo) textures.push(['uFloor', images[0]], ['uGlass', images[1]]);
      renderer = createOfficeLightingRenderer(gl, fragment, textures, room);
      setActive(true);
    }).catch(error => console.error(`${room} apšvietimo klaida:`,error));
    return () => { cancelled = true; renderer?.dispose(); };
  }, [room, roomLayers, roomSize[0], roomSize[1]]);
  return <canvas ref={ref} width={716} height={room === 'seo' ? 542 : 607} className="office-room__lighting" data-active={active} data-testid={`${room}-lighting`} aria-hidden="true" />;
}
