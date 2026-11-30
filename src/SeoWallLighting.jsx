import { useEffect, useRef, useState } from 'react';
import vertex from './lighting/handoff/shaders/v3.vertex.glsl?raw';
import prototypeFragment from './ernestas-prototype.frag.glsl?raw';

// These are the existing room and wall frames in the office master, in pixels.
const wallFrame = [1525, 1434, 1132, 1362];
const cabinetFrame = [1998, 2129, 562, 375];
const load = name => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = `${import.meta.env.BASE_URL}assets/office-layers/${name}.png`;
});

export function SeoWallLighting() {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { alpha:true, premultipliedAlpha:false });
    if (!gl) return;
    let cancelled = false;
    const resources = [];
    Promise.all([load('d07e5'), load('76f28')]).then(([wall, cabinet]) => {
      if (cancelled) return;
      const p = `vec2((uv.x*${wallFrame[2]}.+${wallFrame[0] - cabinetFrame[0]}.)/${cabinetFrame[2]}.*254.91+151.96,(uv.y*${wallFrame[3]}.+${wallFrame[1] - cabinetFrame[1]}.)/${cabinetFrame[3]}.*170.10+134.72)`;
      const fragment = prototypeFragment
        .replace('uniform sampler2D uImg;', 'uniform sampler2D uImg,uCabinet;')
        .replace(/vec4 sourceAt\(vec2 p\)\{.*?\}/, 'vec4 sourceAt(vec2 p){vec2 t=(p-vec2(151.96,134.72))/vec2(254.91,170.10);if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)return vec4(0.);return texture2D(uCabinet,t);}')
        .replace('vec2 stage=uv*vec2(780.,585.);vec2 p=stage-vec2(56.,6.);vec4 tex=sourceAt(p);', `vec2 p=${p};vec2 stage=p+vec2(56.,6.);vec4 tex=texture2D(uImg,uv);`)
        .replace('float glass=quad(p,T,V,D,A);float floorM=quad(p,A,B,C,D)*(1.-glass);float wallM=quad(p,T,U,B,A)*(1.-glass);', 'float glass=0.,floorM=0.,wallM=tex.a;')
        .replace(/vec2 po=p-uObj,pw=p-uWallObj;float cabinet=.*?float plant=/, 'vec2 po=p,pw=p;float cabinet=0.;float plant=')
        // Transparent PNG pixels may contain RGB values; they are not leaves.
        .replace('vec3 c=sourceAt(p).rgb;return smoothstep(.02,.10,c.g-c.b)*smoothstep(-.02,.04,c.g-c.r)*smoothstep(.15,.35,c.g);', 'vec4 sample=sourceAt(p);vec3 c=sample.rgb;return sample.a*smoothstep(.02,.10,c.g-c.b)*smoothstep(-.02,.04,c.g-c.r)*smoothstep(.15,.35,c.g);')
        .replace('gl_FragColor=vec4(mix(bg,clamp(col,0.,1.),tex.a),1.);', 'gl_FragColor=vec4(clamp(col,0.,1.),tex.a);');
      function compile(type, source) {
        const shader = gl.createShader(type); resources.push(['shader', shader]);
        gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
      }
      const program = gl.createProgram(); resources.push(['program', program]);
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment)); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const buffer=gl.createBuffer(); resources.push(['buffer',buffer]); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      const attribute=gl.getAttribLocation(program,'a'); gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
      for (const [unit,image,name] of [[0,wall,'uImg'],[1,cabinet,'uCabinet']]) {
        const texture=gl.createTexture(); resources.push(['texture',texture]); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,texture);
        for (const parameter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,parameter,gl.LINEAR);
        for (const parameter of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,parameter,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image); gl.uniform1i(gl.getUniformLocation(program,name),unit);
      }
      for (const name of ['uSun','uLamp','uAmbient','uShadow','uReflection','uWarmth','uVisible','uAtt','uHome']) gl.uniform1f(gl.getUniformLocation(program,name),1);
      gl.uniform1f(gl.getUniformLocation(program,'uDepth'),0);
      gl.uniform2f(gl.getUniformLocation(program,'uObj'),0,0); gl.uniform2f(gl.getUniformLocation(program,'uWallObj'),0,0);
      gl.uniform1f(gl.getUniformLocation(program,'uRaw'),0); gl.uniform2f(gl.getUniformLocation(program,'uShift'),0,0);
      gl.viewport(0,0,canvas.width,canvas.height); gl.drawArrays(gl.TRIANGLES,0,6); setReady(true);
    }).catch(error => console.error('SEO sienos apšvietimo klaida:',error));
    return () => { cancelled=true; for (const [type,resource] of resources) { if(type==='shader') gl.deleteShader(resource); else if(type==='program') gl.deleteProgram(resource); else if(type==='buffer') gl.deleteBuffer(resource); else gl.deleteTexture(resource); } };
  }, []);
  return <canvas ref={ref} width="566" height="681" className="office-wall-lighting" data-active={ready} aria-hidden="true" />;
}
