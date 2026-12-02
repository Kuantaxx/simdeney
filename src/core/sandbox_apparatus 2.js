// Materials and apparatus for the interactive, top-down sandbox workbenches.

const UNIT = Math.PI * 2;

function linear(ctx, x0, y0, x1, y1, stops) {
  const ramp = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([position, color]) => ramp.addColorStop(position, color));
  return ramp;
}

function plate(ctx, x, y, width, height, radius, fill, edge, lineWidth = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function disk(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, UNIT);
  ctx.fill();
}

function stroke(ctx, color, width, points) {
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) ctx[index ? 'lineTo' : 'moveTo'](x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function print(ctx, text, x, y, color, size = 10, align = 'center', font = 'system-ui, sans-serif') {
  ctx.font = `650 ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function hardware(ctx, x, y, radius = 4) {
  disk(ctx, x, y + 1, radius, '#182126');
  const metal = linear(ctx, x - radius, y - radius, x + radius, y + radius,
    [[0, '#d2dde1'], [.55, '#667e88'], [1, '#b0c2cc']]);
  disk(ctx, x, y, radius - .4, metal);
  stroke(ctx, '#233740', 1, [[x - radius * .47, y + 1], [x + radius * .47, y - 1]]);
}

export function drawApparatusBench(ctx, w, h, pal, surface = 'circuit') {
  ctx.save();
  ctx.fillStyle = '#cdd7cf';
  ctx.fillRect(0,0,w,h);
  ctx.shadowColor='#233e3359';
  ctx.shadowBlur=9;
  ctx.shadowOffsetY=4;
  const surfaceStops=pal.light
    ? [[0,'#dfe8d8'],[1,'#bbcdbd']]
    : [[0,'#274740'],[.58,'#203b35'],[1,'#172e2a']];
  plate(ctx,12,10,w-24,h-20,7,'#64746b','#334b40');
  ctx.shadowBlur=0;
  ctx.shadowOffsetY=0;
  plate(ctx,19,17,w-38,h-34,5,linear(ctx,0,0,w,h,surfaceStops),pal.light?'#819a8c':'#9aada0',1.2);
  plate(ctx,25,23,w-50,h-46,3,'transparent',pal.light?'#47695761':'#a7c6b04d');
  const spacing = surface === 'circuit' ? 28 : 40;
  ctx.beginPath();
  for (let x=spacing*2; x < w-25; x+=spacing) {ctx.moveTo(x,30);ctx.lineTo(x,h-30);}
  for (let y=spacing*2; y < h-25; y+=spacing) {ctx.moveTo(30,y);ctx.lineTo(w-30,y);}
  ctx.lineWidth = .55;
  ctx.strokeStyle = pal.light ? '#29495836' : '#a0c9ad30';
  ctx.stroke();
  if (surface === 'circuit') {
    ctx.fillStyle = pal.light ? '#324f5d7d' : '#bbdac479';
    for (let x=spacing*2; x < w-25; x+=spacing) for (let y=spacing*2;y<h-25;y+=spacing) ctx.fillRect(x-.65,y-.65,1.3,1.3);
  }
  for (const x of [33,w-33]) for (const y of [31,h-31]) hardware(ctx,x,y);
  ctx.restore();
}

function chassis(ctx, width, height, selected, tint = '#253b43') {
  const x = -width/2;
  const y = -height/2;
  ctx.save();
  ctx.shadowColor = '#0009';
  ctx.shadowBlur = selected ? 13 : 8;
  ctx.shadowOffsetY = 5;
  plate(ctx,x-1,y+2,width+2,height+3,7,'#0e1c22',selected ? '#ffe2a0' : '#101d22',selected ? 1.8 : 1);
  ctx.restore();
  const face = linear(ctx, x,y, x+width*.65,y+height, [[0, '#6a8089'], [.11,tint], [.85,'#1f3038'], [1,'#112229']]);
  plate(ctx,x,y,width,height,6,face,selected?'#f2d294':'#758d94');
  plate(ctx,x+3,y+3,width-6,height-6,4,'transparent','#d1e3e52f');
}

export const CIRCUIT_INSTRUMENTS = {
  battery: ['DC kaynak', 27, 38], current: ['Akım kaynağı', 26, 36],
  resistor: ['Direnç', 25, 24], thermistor: ['NTC', 25, 26], ldr: ['Fotodirenç', 25, 26],
  switch: ['Anahtar', 25, 26], bulb: ['Ampul', 25, 27],
  ammeter: ['Ampermetre', 27, 34], voltmeter: ['Voltmetre', 27, 34]
};

export const PATCH_FINISHES = {
  red: ['#371715','#aa4839','#ec9173'],
  navy: ['#0b1721','#1a364b','#638ca4'],
  blue: ['#153941','#3f8993','#a2d8df'],
  amber: ['#482e17','#a4773c','#e8bf7f']
};

export function drawPatchCable(ctx, points, finish, selected) {
  const [edge, sleeve, highlight] = PATCH_FINISHES[finish];
  const path = points.map(({x,y})=>[x,y]);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  stroke(ctx, '#0006', 10, path.map(([x,y])=>[x+1,y+3]));
  if (selected) stroke(ctx, '#ffe2a0aa', 13, path);
  stroke(ctx, edge, 8, path);
  stroke(ctx, sleeve, 5.6, path);
  stroke(ctx, highlight, 1, path.map(([x,y])=>[x-.7,y-1.5]));
  ctx.restore();
}

export function drawBindingPost(ctx, x, y, finish, joined, highlighted) {
  const [edge,sleeve,shine] = PATCH_FINISHES[finish];
  ctx.save();
  if (highlighted) {
    disk(ctx,x,y,11,'#fde1a99a');
    disk(ctx,x,y,9,'#192930');
  }
  disk(ctx,x,y+1.5,7.1,'#0b171b');
  disk(ctx,x,y,6.5,linear(ctx,x-5,y-5,x+5,y+5,[[0,'#d5c098'],[.65,'#705536'],[1,'#dec38a']]));
  disk(ctx,x,y,4.9,sleeve);
  disk(ctx,x,y,3.2,joined?shine:edge);
  disk(ctx,x-.8,y-1,1.3,joined?'#f6eacc80':'#0d1517');
  ctx.restore();
}

function valueFor(comp, readout, resistance) {
  if (comp.type==='battery') return `${comp.voltage} V`;
  if (comp.type==='current') return `${(comp.current ?? 0).toFixed(2)} A`;
  if (comp.type==='ammeter') return readout.invalid ? '—' : `${(Math.abs(readout.i) < .005 ? 0 : readout.i).toFixed(2)} A`;
  if (comp.type==='voltmeter') return readout.invalid ? '—' : `${(Math.abs(readout.dv) < .005 ? 0 : readout.dv).toFixed(2)} V`;
  if (comp.type==='switch') return comp.closed ? 'Kapalı' : 'Açık';
  if (comp.type==='bulb') return readout.invalid ? '—' : `${readout.power.toFixed(2)} W`;
  return `${resistance < 10 ? resistance.toFixed(1) : Math.round(resistance)} Ω`;
}

function display(ctx, text, x, y, width, height, color = '#a3f0df') {
  plate(ctx,x-width/2,y-height/2,width,height,3,'#0a1519','#59747e');
  print(ctx,text,x,y+.2,color,Math.min(11,(width-5)/(text.length*.62)),'center','monospace');
}

export function drawCircuitInstrument(ctx, comp, readout, resistance, selected, viewScale = 1, showId = false) {
  const [name,halfX,halfY] = CIRCUIT_INSTRUMENTS[comp.type];
  const angle = (comp.rot || 0) * Math.PI / 180;
  const value = valueFor(comp,readout,resistance);
  const meter = comp.type === 'ammeter' || comp.type === 'voltmeter';
  const source = comp.type === 'battery' || comp.type === 'current';
  ctx.save();
  ctx.translate(comp.x,comp.y);
  ctx.rotate(angle);
  chassis(ctx,halfX*2-1,halfY*2,selected,source?'#39474a':'#263c47');
  if (source || meter) {
    hardware(ctx,-halfX+7,-halfY+7,2.7);
    hardware(ctx,halfX-7,-halfY+7,2.7);
    hardware(ctx,-halfX+7,halfY-7,2.7);
    hardware(ctx,halfX-7,halfY-7,2.7);
    ctx.save();
    ctx.rotate(-angle);
    const upright = Math.abs(Math.sin(angle)) < .5;
    const screenW = upright ? 43 : halfY*2 - 17;
    display(ctx,value,0,-5,screenW,18);
    print(ctx,source?(comp.type==='battery'?'DC':'CC'):comp.type==='ammeter'?'A DC':'V DC',0,10,'#b6c9ce',8);
    disk(ctx,screenW/2-2,10,1.6,'#86ce9a');
    ctx.restore();
    if (comp.type==='battery' || meter) {
      const forward = comp.type === 'ammeter';
      print(ctx,forward ? '+' : '−',-halfX+4,9,forward ? '#ffd0b3' : '#cfdae2',8);
      print(ctx,forward ? '−' : '+',halfX-4,9,forward ? '#cfdae2' : '#ffd0b3',8);
    }
  } else if (comp.type==='switch') {
    plate(ctx,-21,-13,42,26,4,'#162229','#798e90');
    for (const x of [-13,13]) {
      disk(ctx,x,1,5.2,'#92754d');
      disk(ctx,x,0,2.9,'#d8bb82');
    }
    ctx.lineCap='round';
    stroke(ctx,'#121a1e',7,[[-14,3],[14,comp.closed?3:-16]]);
    stroke(ctx,'#c4a176',5,[[-14,0],[14,comp.closed?0:-18]]);
    stroke(ctx,'#edcf99',1,[[-14,-1],[14,comp.closed?-1:-19]]);
    plate(ctx,9,comp.closed?-3:-23,11,7,2,'#382721','#9d6a5e');
  } else if (comp.type==='bulb') {
    const glow = Math.min(1,Math.sqrt(Math.max(0,readout.power)/3));
    if (glow>0) {
      const halo=ctx.createRadialGradient(0,0,5,0,0,31);
      halo.addColorStop(0,`rgba(255,205,123,${.64*glow})`);
      halo.addColorStop(1,'#f7a75400');
      disk(ctx,0,0,31,halo);
    }
    disk(ctx,0,1,20,'#132229');
    disk(ctx,0,0,18,linear(ctx,-11,-14,13,12,[[0,'#d6b797'],[.39,'#594230'],[1,'#b0865c']]));
    const glass=ctx.createRadialGradient(-5,-7,1,1,1,15);
    glass.addColorStop(0,glow>0?'#fff8ce':'#c9dae1');
    glass.addColorStop(.58,glow>0?'#e5ab65':'#65848b');
    glass.addColorStop(1,'#1a2e3590');
    disk(ctx,0,0,15,glass);
    stroke(ctx,glow>0?'#fff0af':'#324044',1.5,[[-9,5],[-6,-3],[-3,2],[0,-3],[3,2],[6,-3],[9,5]]);
    disk(ctx,-5,-8,2.1,'#fffcf1ca');
  } else {
    stroke(ctx,'#bbc3bc',3.2,[[-24,1],[24,1]]);
    if (comp.type==='resistor') {
      const ceramic=linear(ctx,0,-8,0,8,[[0,'#f0dcb2'],[.35,'#d3ab70'],[1,'#865c32']]);
      plate(ctx,-15,-7.5,30,15,7,ceramic,'#705337');
      const bands=['#262423','#6d4431','#ae423a','#cc7136','#e3bc49','#48866b','#476caa','#955ea2','#8c9595','#f3ead7'];
      const exponent=Math.floor(Math.log10(resistance))-1;
      const digits=Math.round(resistance/10**exponent);
      const multiplier=exponent===-1?'#bd9a4c':exponent===-2?'#b9c4c5':bands[exponent];
      for (const [i,color] of [bands[Math.floor(digits/10)],bands[digits%10],multiplier,'#c89731'].entries()) {
        ctx.fillStyle=color;
        ctx.fillRect(-10+i*6,-6.7,2.1,13.4);
      }
    } else if (comp.type==='thermistor') {
      disk(ctx,0,0,10.5,linear(ctx,-4,-8,6,8,[[0,'#e19977'],[.36,'#9b4437'],[1,'#432222']]));
      print(ctx,'NTC',0,.5,'#fff2dc',6.6);
    } else {
      disk(ctx,0,0,11.2,'#825d36');
      disk(ctx,0,0,9.4,'#e5be80');
      stroke(ctx,'#87463e',1.5,[[-6,-5],[-6,4],[-3,4],[-3,-4],[0,-4],[0,4],[3,4],[3,-4],[6,-4],[6,5]]);
    }
  }
  ctx.restore();

  // An upright tag remains readable when the user rotates the component.
  const halfHeight = Math.abs(Math.sin(angle))*halfX + Math.abs(Math.cos(angle))*halfY;
  ctx.save();
  const fontSize=Math.max(11,Math.min(24,8/Math.max(.1,viewScale)));
  const tag=showId?`${name} ${comp.id}`:name;
  const label=source||meter?tag:`${tag}  ${value}`;
  ctx.font=`650 ${fontSize}px system-ui, sans-serif`;
  const width=ctx.measureText(label).width+12;
  const height=fontSize+6;
  const y=fontSize>11&&comp.type==='bulb'?comp.y-halfHeight-height-7:comp.y+halfHeight+7;
  plate(ctx,comp.x-width/2,y,width,height,4,'#0e2028',selected?'#d8b575':'#47636c');
  print(ctx,label,comp.x,y+height/2,selected?'#ffe1a4':'#e1eef0',fontSize);
  ctx.restore();
}

function shape(ctx, points, fill, edge, lineWidth = 1) {
  ctx.beginPath();
  points.forEach(([x,y],index)=>ctx[index?'lineTo':'moveTo'](x,y));
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle=edge;
  ctx.lineWidth=lineWidth;
  ctx.stroke();
}

export function drawOpticalMount(ctx, type, half, selected) {
  const edge=selected?'#f2d294':'#65858f';
  if (['laser','laser3','white'].includes(type)) {
    const height = type==='laser3' ? 56 : 33;
    chassis(ctx,65,height,selected,'#3a4b54');
    for (let x=-26;x<-4;x+=5) stroke(ctx,'#152731',2,[[x,-height/2+5],[x,height/2-5]]);
    const indicator = type==='white'?'#ffe7a7':'#ff816c';
    if (type==='laser3') for (const y of [-20,0,20]) {
      plate(ctx,17,y-5,18,10,3,'#32464d','#c3b189');
      disk(ctx,24,y,2.6,indicator);
    } else {
      plate(ctx,16,-9,20,18,3,'#32464d','#c3b189');
      disk(ctx,22,0,4.2,indicator);
    }
    hardware(ctx,-24,height/2-6,2.6);
    print(ctx,type==='white'?'IŞIK':'LAZER',1,0,'#c6d8db',8);
    return true;
  }
  if(type==='screen'||type==='blocker'||type==='slab') {
    const hx = type==='slab'?19:8;
    const fill=type==='screen'
      ? linear(ctx,-hx,0,hx,0,[[0,'#718a9b'],[.27,'#c2d1d4'],[.70,'#eff6ed'],[1,'#8da0a8']])
      : type==='slab'
        ? linear(ctx,-hx,0,hx,0,[[0,'#b5ebf39c'],[.14,'#397a8c77'],[.63,'#99dce147'],[1,'#99dce1ab']])
        : linear(ctx,-hx,0,hx,0,[[0,'#7a8b90'],[.22,'#2d3e44'],[1,'#111d22']]);
    plate(ctx,-hx,-half,hx*2,half*2,4,fill,edge,1.3);
    for (const y of [-half+2, half-2]) {
      plate(ctx,-hx-4,y-4,hx*2+8,8,3,'#22343b','#69838b');
      hardware(ctx,0,y,2.6);
    }
    return true;
  }
  if(type==='convex'||type==='concave') {
    const convex=type==='convex';
    const glass=linear(ctx,-14,0,14,0,[[0,'#75c3d6af'],[.25,'#57a1bd46'],[.59,'#4878a23e'],[.85,'#c9f9ff9e'],[1,'#51a8bfbb']]);
    ctx.beginPath();
    if(convex) {
      ctx.moveTo(0,-half);ctx.quadraticCurveTo(29,0,0,half);ctx.quadraticCurveTo(-29,0,0,-half);
    } else {
      ctx.moveTo(-14,-half);ctx.lineTo(14,-half);ctx.quadraticCurveTo(1,0,14,half);
      ctx.lineTo(-14,half);ctx.quadraticCurveTo(-1,0,-14,-half);
    }
    ctx.closePath();ctx.fillStyle=glass;ctx.fill();ctx.strokeStyle=selected?edge:'#92d7e4';
    ctx.lineWidth=1.6;ctx.stroke();
    for(const y of [-half,half]) {
      plate(ctx,-22,y-5,44,10,4,'#263c44',edge);
      hardware(ctx,-15,y,2.5);hardware(ctx,15,y,2.5);
    }
    return true;
  }
  if(type==='mirror_flat') {
    const metal=linear(ctx,-7,0,10,0,[[0,'#486775'],[.16,'#e6f4f1'],[.48,'#b9d4dd'],[.81,'#70858a'],[1,'#223b46']]);
    plate(ctx,-5,-half,15,half*2,4,metal,edge);
    for(const y of [-half,half]) {
      plate(ctx,-10,y-5,25,10,4,'#253f48',edge);
      hardware(ctx,3,y,2.8);
    }
    return true;
  }
  if(type==='prism') {
    const corners=Array.from({length:3},(_,i)=>{
      const a=-Math.PI/2+i*UNIT/3;return [Math.cos(a)*half,Math.sin(a)*half];
    });
    const glass=linear(ctx,-half,-half,half,half,[[0,'#c0f3fb88'],[.32,'#507eaa6b'],[.62,'#2f859f55'],[1,'#bfecfa99']]);
    shape(ctx,corners,glass,selected?edge:'#b4e2ea',1.6);
    const inner=corners.map(([x,y])=>[x*.91,y*.91]);
    shape(ctx,inner,'#61b3d316','#c0e9f268',1);
    stroke(ctx,'#e5f9f881',1.3,[inner[0],inner[2]]);
    stroke(ctx,'#173d5b9e',2,[inner[1],inner[2]]);
    return true;
  }
  return false;
}

export function drawFieldApparatus(ctx, item, selected) {
  ctx.save();
  ctx.translate(item.x,item.y);
  if(item.type==='magnet') {
    ctx.rotate((item.angle||0)*Math.PI/180);
    chassis(ctx,84,33,selected,'#374650');
    const blue=linear(ctx,0,-13,0,13,[[0,'#99bfd6'],[.22,'#356a92'],[1,'#214557']]);
    const red=linear(ctx,0,-13,0,13,[[0,'#eba893'],[.22,'#9e4c3f'],[1,'#612e2b']]);
    plate(ctx,-37,-12,37,24,3,blue,'#9ac1d5');
    plate(ctx,0,-12,37,24,3,red,'#d49482');
    print(ctx,'S',-19,0,'#f4fafb',12);
    print(ctx,'N',19,0,'#fff1e5',12);
  } else {
    const positive=item.type==='charge_pos';
    const wire=item.type==='wire';
    chassis(ctx,43,40,selected,'#324850');
    hardware(ctx,-15,-13,2.6);hardware(ctx,15,13,2.6);
    const tint=wire?'#c39158':positive?'#c6745f':'#72abc7';
    disk(ctx,0,0,13.4,'#14242d');
    disk(ctx,0,0,11.9,linear(ctx,-7,-9,9,9,[[0,'#d9e3de'],[.33,tint],[1,'#304652']]));
    print(ctx,wire?item.current===0?'0':item.current>0?'⊙':'⊗':item.q===0?'0':positive?'+':'−',0,0,'#10252b',14);
    plate(ctx,-33,23,66,16,4,'#112631','#708b92');
    print(ctx,wire?`${item.current} A`:`${item.q} µC`,0,31,'#dcebed',12,'center','monospace');
  }
  ctx.restore();
}

export function drawMechanicalBlock(ctx,x,y,size,color,selected) {
  const half=size/2;
  ctx.save();
  ctx.translate(x,y);
  const anodized=linear(ctx,-half,-half,half,half,
    [[0,'#b1c1c6'],[.09,color],[.53,'#314a54'],[1,'#172c35']]);
  ctx.shadowColor='#0009';
  ctx.shadowOffsetY=4;
  ctx.shadowBlur=8;
  plate(ctx,-half,-half,size,size,5,anodized,selected?'#ffe2ad':'#72929b',selected?1.8:1);
  ctx.shadowBlur=0;
  ctx.shadowOffsetY=0;
  plate(ctx,-half+3,-half+3,size-6,size-6,3,'transparent','#d4edf139');
  hardware(ctx,-half+6,-half+6,2.4);
  hardware(ctx,half-6,half-6,2.4);
  ctx.restore();
}

export function drawTankFrame(ctx,left,top,right,bottom,closed=false) {
  ctx.save();
  ctx.lineCap='round';
  const sides=[[left,top],[left,bottom],[right,bottom],[right,top]];
  if(closed)sides.push([left,top]);
  stroke(ctx,'#08151bc9',17,sides);
  stroke(ctx,'#6f969e',10,sides);
  stroke(ctx,'#b8d7daa0',2,[[left+3,top],[left+3,bottom-4],[right-3,bottom-4],[right-3,top]]);
  for (const x of [left,right]) for (const y of [top,bottom]) hardware(ctx,x,y,4.5);
  ctx.restore();
}
