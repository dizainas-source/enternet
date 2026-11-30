import { useEffect, useRef, useState } from 'react';
import prototypeFragment from './ernestas-prototype.frag.glsl?raw';

const vertex = `attribute vec2 a; varying vec2 uv; void main(){gl_Position=vec4(a,0.,1.);uv=vec2(a.x*.5+.5,.5-a.y*.5);}`;
const layers = [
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

export function RoomLighting() {
  const ref = useRef(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;
    let cancelled = false;
    let program, buffer, texture, mask;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    Promise.all(layers.map(([name]) => load(name))).then((images) => {
      if (cancelled) return;
      const source = document.createElement('canvas'); source.width = 1433; source.height = 1213;
      const ctx = source.getContext('2d');
      layers.forEach(([,x,y,w,h], i) => ctx.drawImage(images[i],x,y,w,h));
      // Preserve the prototype's calculations but remove its stand-alone studio background.
      const fragment = prototypeFragment
        .replace('vec2 stage=uv*vec2(780.,585.);vec2 p=stage-vec2(56.,6.);', 'vec2 p=uv*vec2(650.,550.21);vec2 stage=p+vec2(56.,6.);')
        .replace('gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);', 'gl_FragColor=vec4(clamp(col,0.,1.),tex.a);');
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
      texture = bindTexture(gl.TEXTURE0,source); mask = bindTexture(gl.TEXTURE1,images[5]);
      gl.uniform1i(gl.getUniformLocation(program,'uImg'),0); gl.uniform1i(gl.getUniformLocation(program,'uMask'),1);
      for (const name of ['uSun','uLamp','uAmbient','uShadow','uReflection','uWarmth','uVisible','uAtt','uHome']) gl.uniform1f(gl.getUniformLocation(program,name),1);
      for (const name of ['uRaw','uDepth']) gl.uniform1f(gl.getUniformLocation(program,name),0);
      for (const name of ['uShift','uObj','uWallObj']) gl.uniform2f(gl.getUniformLocation(program,name),0,0);
      gl.viewport(0,0,canvas.width,canvas.height); gl.drawArrays(gl.TRIANGLES,0,6); setActive(true);
    }).catch(error => console.error('Ernesto apšvietimo klaida:',error));
    return () => { cancelled = true; if (texture) gl.deleteTexture(texture); if (mask) gl.deleteTexture(mask); if (buffer) gl.deleteBuffer(buffer); if (program) gl.deleteProgram(program); };
  }, []);
  return <canvas ref={ref} width="716" height="607" className="office-room__lighting" data-active={active} data-testid="ernestas-lighting" aria-hidden="true" />;
}
