import './office-master.css';
import { Fragment } from 'react';
import { RoomLighting } from './RoomLighting';
import { SeoWallLighting } from './SeoWallLighting';

const asset = (name) => `${import.meta.env.BASE_URL}assets/office-layers/${name}.png`;
// Figma 6328:458: rooms use local raster assets only; the room wrappers retain
// their interactive hit targets and master positioning.
const rooms = [
  ['virtuve','Virtuvė',[1771.38,18,1822.36,1358],[['floor','c6421',[4,387,1819,971]],['floor','37a79',[4,387,1819,971]],['wall','2ef54',[0,0,843,873]],['wall','b7dfa',[0,0,843,873]],['cabinet','76f28',[305,304,562,375]]],'6301:247'],
  ['konferenciju','Konferencijų kambarys',[2799,584,1240,1109],[['floor','ae9cd',[0,381,1240,728]],['floor','aa3ad',[0,381,1240,728]],['glass','0927e',[3,-1,774,830]]],'6319:205'],
  ['ernestas','Ernesto kabinetas',[4299,1458,1433,1213],[['furniture','0c66c',[47,400,1386,813]],['furniture','a4ad6',[47,400,1386,813]],['wall','36581',[47,15,782,839]],['wall','7f8ee',[47,15,782,839]],['glass','51b92',[60,469,607,734]],['cabinet','76f28',[335,297,562,375]]],'6311:21'],
  ['archyvas','Archyvas',[1359,499,1235,1086],[['floor','2d282',[0,381,1197,705]],['floor','53a4b',[0,381,1197,705]],['wall','affe0',[2,-1,1233,1070]],['wall','1382e',[2,0,1233,1070]],['door','faa32',[2,4,1233,1070]],['wall','ae1ec',[-1,8,1233,1070]]],'6301:208'],
  ['secret','Secret spot',[731,728,1456,1211],[['floor','c17e7',[11,393,1396,818]],['floor','17d27',[11,393,1396,818]],['wall','3df1f',[13,10,1445,1191]],['wall','982c3',[2,13,1445,1191]],['door','9a14f',[3,15,1445,1191]],['wall','4b6aa',[13,10,1445,1191]],['cabinet','76f28',[560,295,562,375],{ flipX:true }]],'6289:183'],
  ['posedziu','Posėdžių salė',[2342,1012,1367,1167],[['floor','2caee',[0,387,1367,780]],['floor','8ac3d',[0,387,1367,780]],['wall','cdd30',[10,1,1328,1155]],['cabinet','76f28',[837,535,562,375]],['glass','1a84c',[5,0,1328,1155]]],'6319:190'],
  ['serveris','AI serveris',[3279,1604,951,904],[['floor','4400f',[0,389,951,515]],['wall','db9ff',[76,2,873,895]],['cabinet','76f28',[408,260,562,375]],['glass','0c9bd',[78,0,873,895]]],'6306:17'],
  ['it','IT',[2,1090,1784,1387],[['composite','room-it',[0,0,1784,1387]]],'6289:157'],
  ['egidijus','Egidijaus kabinetas',[924,1432,1734,1374],[['floor','b1a6a',[43,385,1688,989]],['floor','1ee2c',[43,385,1688,989]],['wall','fbe97',[-75,-202,1779,1380]],['glass','49184',[601,2,1132,1362]],['wall','d07e5',[602,0,1132,1362]]],'6289:171'],
  ['seo','SEO',[1536,1770,2187,1655],[['floor','seo-floor',[0,380,2187,1275]],['glass','seo-glass',[1118,0,1062,1001]],['cabinet','76f28',[462,359,562,375]],['item','479df',[142,747,417,417]],['item','479df',[838,1164,417,417]]],'6301:272'],
  ['adomas','Adomo kabinetas',[2529,2374,1749,1357],[['wall','9845c',[63,0,1137,1052]],['wall','e7086',[63,0,1137,1052]],['floor','18617',[0,355,1722,1002]],['floor','18617',[0,355,1722,1002]],['glass','40857',[1111,6,633,790],{ crop:{ left:'-166.67%', top:0, width:'261.61%', height:'131.77%' } }],['cabinet','76f28',[379,463,562,375]],['item','479df',[1111,421,417,417],{ flipX:true }]],'6301:273'],
  ['ads','ADS kabinetas',[3256,851,1865,1468],[['floor','2f30d',[23,392,1842,1076]],['floor','216ab',[23,392,1842,1076]],['wall','3834a',[0,0,796,845]],['cabinet','76f28',[371,235,562,375]]],'6328:381'],
  ['reception','Registratūra',[3426,2229,1536,853],[['floor','d54ba',[0,0,1536,853]],['floor','fd3b1',[0,0,1536,853]]],'6328:373'],
];

const percentFrame = ([left, top, width, height], baseWidth, baseHeight) => ({ left: `${left / baseWidth * 100}%`, top: `${top / baseHeight * 100}%`, width: `${width / baseWidth * 100}%`, height: `${height / baseHeight * 100}%` });
function FigmaItem({ image, frame, roomSize, options }) {
  return <div className="office-layer office-layer--item" data-layer="item" data-testid="office-item" style={{ ...percentFrame(frame, roomSize[0], roomSize[1]), transform:options?.flipX ? 'scaleX(-1)' : undefined, transformOrigin:'center' }}>
    <img src={asset(image)} alt="" draggable="false" />
  </div>;
}
function Cabinet({ image, frame, roomSize, options }) {
  return <div className="office-layer office-layer--cabinet" data-layer="cabinet" data-testid="office-cabinet" style={{ ...percentFrame(frame, roomSize[0], roomSize[1]), transform:options?.flipX ? 'scaleX(-1)' : undefined, transformOrigin:'center' }}>
    <img src={asset(image)} alt="" draggable="false" />
  </div>;
}
function Layer({ type, image, frame, roomSize, options }) {
  if (type === 'cabinet') return <Cabinet image={image} frame={frame} roomSize={roomSize} options={options} />;
  if (type === 'item') return <FigmaItem image={image} frame={frame} roomSize={roomSize} options={options} />;
  if (image === 'd07e5') return <div className="office-layer office-layer--wall office-layer--lit-wall" data-layer="wall" style={percentFrame(frame, roomSize[0], roomSize[1])}><img src={asset(image)} alt="" draggable="false" /><SeoWallLighting /></div>;
  if (options?.crop) return <div className={`office-layer office-layer--${type} office-layer--cropped`} data-layer={type} style={percentFrame(frame, roomSize[0], roomSize[1])}>
    <img src={asset(image)} alt="" draggable="false" style={options.crop} />
  </div>;
  return <img className={`office-layer office-layer--${type}`} data-layer={type} data-testid={type === 'composite' ? `office-artwork-${image.replace('room-', '')}` : undefined} src={asset(image)} alt="" draggable="false" style={percentFrame(frame, roomSize[0], roomSize[1])} />;
}
function Room({ room, selectedId, onSelect }) { const [id,name,box,layers,nodeId] = room; return <button type="button" className={`office-room ${selectedId === id ? 'is-selected' : ''}`} data-testid={`office-room-${id}`} data-node-id={nodeId} data-room={id} aria-label={`${name}. Iškelti kabinetą`} onClick={() => onSelect(id)} style={percentFrame(box, 5732, 3731)}>{layers.map(([type,image,frame,options], i) => <Fragment key={`${image}-${i}`}><Layer type={type} image={image} frame={frame} roomSize={[box[2],box[3]]} options={options} />{id === 'seo' && i === 1 && <RoomLighting room={id} roomLayers={layers} roomSize={[box[2],box[3]]} />}</Fragment>)}{id === 'ernestas' && <RoomLighting room={id} roomLayers={layers} roomSize={[box[2],box[3]]} />}<span className="office-room__hit" aria-hidden="true" /></button>; }
function StaticLayer({ name, frame, className = '' }) { return <img className={`office-static ${className}`} src={asset(name)} alt="" draggable="false" style={percentFrame(frame, 5732, 3731)} />; }
// Separate React component boundaries mirror the named Figma room components.
const VirtuveRoom = (props) => <Room room={rooms[0]} {...props} />;
const KonferencijuRoom = (props) => <Room room={rooms[1]} {...props} />;
const ErnestasRoom = (props) => <Room room={rooms[2]} {...props} />;
const ArchyvasRoom = (props) => <Room room={rooms[3]} {...props} />;
const SecretRoom = (props) => <Room room={rooms[4]} {...props} />;
const PosedziuRoom = (props) => <Room room={rooms[5]} {...props} />;
const AiServerRoom = (props) => <Room room={rooms[6]} {...props} />;
const ItRoom = (props) => <Room room={rooms[7]} {...props} />;
const EgidijusRoom = (props) => <Room room={rooms[8]} {...props} />;
const SeoRoom = (props) => <Room room={rooms[9]} {...props} />;
const AdomasRoom = (props) => <Room room={rooms[10]} {...props} />;
const AdsRoom = (props) => <Room room={rooms[11]} {...props} />;
const ReceptionRoom = (props) => <Room room={rooms[12]} {...props} />;

function Corridor() { return <div className="office-corridor" data-testid="office-corridor" data-node-id="6319:207" style={percentFrame([1521,1177,2309,1431],5732,3731)}>
  <img src={asset('c31c0')} alt="" draggable="false" />
  <img src={asset('23aa7')} alt="" draggable="false" />
</div>; }

function Front() { return <StaticLayer name="front-user" frame={[3121,1818,2610,1913]} className="office-perimeter-glass" />; }

export function OfficeMaster({ selectedId, onSelect, itProgress = 0 }) { return <div className={`office-master ${itProgress > 0 ? 'office-master--it-story' : ''}`} style={{ '--it-progress': itProgress }} data-testid="office-master" aria-label="Enternet biuro master komponentas">
  {/* Master paint order is preserved below exactly as in Figma. */}
  <StaticLayer name="3e985" frame={[3280,2003,951,515]} /><StaticLayer name="top-glass-user" frame={[2600,0,3131,2219]} />
  <VirtuveRoom selectedId={selectedId} onSelect={onSelect} /><StaticLayer name="e891f" frame={[2543,739,363,595]} /><KonferencijuRoom selectedId={selectedId} onSelect={onSelect} />
  <AdsRoom selectedId={selectedId} onSelect={onSelect} /><StaticLayer name="528ba" frame={[3820,1460,1312,1198]} />
  <ErnestasRoom selectedId={selectedId} onSelect={onSelect} /><ArchyvasRoom selectedId={selectedId} onSelect={onSelect} /><SecretRoom selectedId={selectedId} onSelect={onSelect} /><Corridor /><PosedziuRoom selectedId={selectedId} onSelect={onSelect} />
  <StaticLayer name="b445b" frame={[2342,1420,1367,780]} /><AiServerRoom selectedId={selectedId} onSelect={onSelect} /><ReceptionRoom selectedId={selectedId} onSelect={onSelect} /><ItRoom selectedId={selectedId} onSelect={onSelect} /><EgidijusRoom selectedId={selectedId} onSelect={onSelect} /><SeoRoom selectedId={selectedId} onSelect={onSelect} /><AdomasRoom selectedId={selectedId} onSelect={onSelect} />
  <StaticLayer name="glass-bottom-figma" frame={[0,1515,3136,2210]} className="office-perimeter-glass" /><Front /><StaticLayer name="fbd97-new" frame={[4699,2257,279,538]} className="office-perimeter-glass" />
</div>; }
