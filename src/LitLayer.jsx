import { useEffect, useRef, useState } from 'react';
import { createOfficeLightingRenderer } from './lighting/renderer';
import { layerFragment } from './lighting/layerFragment';

const material = { floor:1, wall:2, door:2, glass:3, cabinet:4, composite:5, item:0 };
const emptyFrame = [0,0,1,1];
let surface;
const masks = new Map();

function loadMask(name) {
  if (!name) return Promise.resolve(new ImageData(1,1));
  if (!masks.has(name)) {
    const image = new Image();
    image.src = import.meta.env.BASE_URL + 'assets/office-layers/' + name + '.png';
    masks.set(name, image.decode().then(() => image));
  }
  return masks.get(name);
}

// Project each workstation sprite onto its own floor in room coordinates. Anchor
// the projection at the chair wheels and desk feet in the original 479df PNG.
async function workstationMask(layers,frame,kind) {
  const items = layers.filter(([type]) => type === 'item');
  if (kind === 'composite') {
    const [, , w,h] = frame;
    items.push(['item','479df',[202*w/320,96*h/249,75*w/320,75*h/249],{flipX:true}]);
  }
  if (!items.length || (kind !== 'floor' && kind !== 'composite')) return null;
  const canvas = document.createElement('canvas');
  const [left,top,width,height] = frame;
  canvas.width = Math.ceil(width/2);
  canvas.height = Math.ceil(height/2);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width/width,canvas.height/height);
  for (const [,name,[x,y,w,h],options] of items) {
    const image = await loadMask(name);
    const foot = .91*h;
    ctx.save();
    ctx.translate(x-left,y-top+foot);
    ctx.transform(1,0,.34,.30,0,0);
    if (options?.flipX) { ctx.translate(w,0); ctx.scale(-1,1); }
    ctx.drawImage(image,0,-foot,w,h);
    ctx.restore();
  }
  return canvas;
}
// Use one scratch WebGL context for these static passes. Each original layer
// keeps its own transparent result so room transitions can move it independently.
function paint(target, image, mask, shadow, workstation, room, geometry, crop) {
  surface ??= document.createElement('canvas');
  const gl = surface.getContext('webgl', { alpha:true, premultipliedAlpha:false });
  if (!gl || gl.isContextLost()) return false;
  const [, , width, height] = geometry.uFrame;
  const scale = Math.min(1, 1100 / Math.max(width,height));
  surface.width = target.width = Math.max(1,Math.round(width*scale));
  surface.height = target.height = Math.max(1,Math.round(height*scale));
  const ctx = target.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const relative = (value,size) => parseFloat(value)*size/100;
  if (crop) ctx.drawImage(image,relative(crop.left,target.width),relative(crop.top,target.height),relative(crop.width,target.width),relative(crop.height,target.height));
  else ctx.drawImage(image,0,0,target.width,target.height);
  const pass = createOfficeLightingRenderer(gl,layerFragment,[['uImg',target],['uMask',mask],['uWorkstations',shadow ?? new ImageData(1,1)],['uWorkstationSprite',workstation]],room,{...geometry,uHasWorkstations:Number(Boolean(shadow))});
  try {
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(surface,0,0);
    return true;
  } finally {
    pass.dispose();
  }
}

export function LitLayer({ room, layers, layer, style, src }) {
  const [kind,name,frame,options] = layer;
  const imgRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready,setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const image = imgRef.current;
    const cabinet = layers.find(([type]) => type === 'cabinet');
    const composite = kind === 'composite';
    const itFrame = (x,y,w,h) => [x*frame[2]/320,y*frame[3]/249,w*frame[2]/320,h*frame[3]/249];
    const geometry = {
      uFrame:frame,
      uFloorFrame:layers.find(([type]) => type === 'floor')?.[2] ?? itFrame(0,72,306,176),
      uGlassFrame:layers.find(([type]) => type === 'glass')?.[2] ?? (composite ? itFrame(278,85,28,86) : emptyFrame),
      uCabinetFrame:cabinet?.[2] ?? (composite ? itFrame(41,56,101,67.33) : emptyFrame),
      uHasCabinet:Number(Boolean(cabinet || composite)),
      uVisible:Number(Boolean(cabinet || composite)),
      uMirror:Number(Boolean(options?.flipX)),
      uCabinetMirror:Number(Boolean(cabinet?.[3]?.flipX)),
      uMaterial:material[kind],
    };
    Promise.all([image.decode(),loadMask(cabinet?.[1] ?? (composite ? '76f28' : null)),workstationMask(layers,frame,kind),loadMask(composite ? '479df' : null)])
      .then(([,mask,shadow,workstation]) => {
        if (!cancelled) setReady(paint(canvasRef.current,image,mask,shadow,workstation,room,geometry,options?.crop));
      })
      .catch(error => console.error(room,name,error));
    return () => { cancelled = true; };
  },[room,layers,layer]);
  return <div className={`office-layer office-layer--${kind} office-layer--shaded`} data-layer={kind} data-asset={name}
    data-testid={kind === 'composite' ? 'office-artwork-it' : kind === 'item' || kind === 'cabinet' ? 'office-'+kind : undefined}
    data-active={ready} style={{...style,transform:options?.flipX ? 'scaleX(-1)' : undefined}}>
    <img ref={imgRef} src={src} style={options?.crop} alt="" draggable="false" />
    <canvas ref={canvasRef} aria-hidden="true" />
  </div>;
}
