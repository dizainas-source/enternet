import vertex from './handoff/shaders/v3.vertex.glsl?raw';
import fragment from '../ernestas-prototype.frag.glsl?raw';

// Shared controls for every room using the office lighting renderer.
export const officeLighting = Object.freeze({
  sun: 1,
  lamp: 1,
  ambient: 1,
  shadow: 1,
  reflection: 1,
  warmth: 1,
});

// Each room can override any global control independently.
export const roomLightingOverrides = {
  virtuve: {}, konferenciju: {}, ernestas: {}, archyvas: {}, secret: {},
  posedziu: {}, serveris: {}, it: {}, egidijus: {}, seo: {}, adomas: {},
  ads: {}, reception: {},
};

export const officeLightingFragment = fragment;

export function createOfficeLightingRenderer(gl, fragmentSource, textures, room) {
  const shaders = [];
  const textureHandles = [];
  let program;
  let buffer;
  function dispose() {
    for (const texture of textureHandles) gl.deleteTexture(texture);
    for (const shader of shaders) gl.deleteShader(shader);
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
  }
  try {
    function compile(type, source) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    textures.forEach(([name, image], unit) => {
      const texture = gl.createTexture();
      textureHandles.push(texture);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const parameter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, parameter, gl.LINEAR);
      for (const parameter of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, parameter, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
    });
    const controls = { ...officeLighting, ...roomLightingOverrides[room] };
    for (const [key, value] of Object.entries(controls)) {
      gl.uniform1f(gl.getUniformLocation(program, `u${key[0].toUpperCase()}${key.slice(1)}`), value);
    }
    for (const name of ['uVisible', 'uAtt', 'uHome']) gl.uniform1f(gl.getUniformLocation(program, name), 1);
    for (const name of ['uRaw', 'uDepth']) gl.uniform1f(gl.getUniformLocation(program, name), 0);
    for (const name of ['uShift', 'uObj', 'uWallObj']) gl.uniform2f(gl.getUniformLocation(program, name), 0, 0);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return { dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
