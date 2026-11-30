import { useEffect, useRef, useState } from 'react';
import prototypeFragment from './ernestas-prototype.frag.glsl?raw';

const vertex = `attribute vec2 a; varying vec2 uv; void main(){gl_Position=vec4(a,0.,1.);uv=vec2(a.x*.5+.5,.5-a.y*.5);}`;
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
    const isSeo = room === 'seo';
    const layers = isSeo ? roomLayers.map(([, name, frame]) => [name, ...frame]) : ernestasLayers;
    const [roomWidth, roomHeight] = roomSize;
    const [floor, glass, cabinet] = isSeo ? roomLayers : [];
    const glslVec = (x, y) => `vec2(${Number(x).toFixed(2)},${Number(y).toFixed(2)})`;
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;
    let cancelled = false;
    let program, buffer, texture, mask, floorTexture, glassTexture;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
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
          .replace(/vec2 po=p-uObj,pw=p-uWallObj;float cabinet=.*?float plant=/, `
            vec2 cu=(room-${glslVec(...cabinet[2].slice(0, 2))})/${glslVec(...cabinet[2].slice(2))};
            vec2 cabinetPoint=cu*vec2(254.91,170.10)+vec2(151.96,134.72);
            vec2 po=cabinetPoint,pw=cabinetPoint;
            float cabinet=0.;
            if(all(greaterThanEqual(cu,vec2(0.)))&&all(lessThanEqual(cu,vec2(1.)))) cabinet=texture2D(uMask,cu).a;
            float plant=`)
          .replace('seg(p,A,B)/6.', 'seg(p,vec2(0.,338.),vec2(325.,126.))/6.')
          .replace('gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);', 'gl_FragColor=vec4(clamp(col,0.,1.),tex.a);');
      }
      const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
      program = gl.createProgram(); gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program); buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program,'a'); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      const bindTexture = (unit, image) => {
        const tex = gl.createTexture(); gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image); return tex;
      };
      texture = bindTexture(gl.TEXTURE0,source); mask = bindTexture(gl.TEXTURE1,images[isSeo ? 2 : 5]);
      gl.uniform1i(gl.getUniformLocation(program,'uImg'),0); gl.uniform1i(gl.getUniformLocation(program,'uMask'),1);
      if (isSeo) {
        floorTexture = bindTexture(gl.TEXTURE2,images[0]);
        glassTexture = bindTexture(gl.TEXTURE3,images[1]);
        gl.uniform1i(gl.getUniformLocation(program,'uFloor'),2);
        gl.uniform1i(gl.getUniformLocation(program,'uGlass'),3);
      }
      for (const name of ['uSun','uLamp','uAmbient','uShadow','uReflection','uWarmth','uVisible','uAtt','uHome']) gl.uniform1f(gl.getUniformLocation(program,name),1);
      for (const name of ['uRaw','uDepth']) gl.uniform1f(gl.getUniformLocation(program,name),0);
      for (const name of ['uShift','uObj','uWallObj']) gl.uniform2f(gl.getUniformLocation(program,name),0,0);
      gl.viewport(0,0,canvas.width,canvas.height); gl.drawArrays(gl.TRIANGLES,0,6); setActive(true);
    }).catch(error => console.error(`${room} apšvietimo klaida:`,error));
    return () => { cancelled = true; if (texture) gl.deleteTexture(texture); if (mask) gl.deleteTexture(mask); if (floorTexture) gl.deleteTexture(floorTexture); if (glassTexture) gl.deleteTexture(glassTexture); if (buffer) gl.deleteBuffer(buffer); if (program) gl.deleteProgram(program); };
  }, [room, roomLayers, roomSize[0], roomSize[1]]);
  return <canvas ref={ref} width={716} height={room === 'seo' ? 542 : 607} className="office-room__lighting" data-active={active} data-testid={`${room}-lighting`} aria-hidden="true" />;
}
