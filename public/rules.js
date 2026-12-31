export const MAX = 10
export const MIN = 4
export const TASKS = 4
export const killSeconds = Array.from({length:56},(_,i)=>i+5)
export const SPEED = 214
export const BOOST = 1.65
export const REACH = 108
export const KILL = 128
export const REPORT = 138
export const SIGHT = 375
export const FOG = 138
export const LIGHT_TIME = 2000
export const REVEAL_TIME = 5500
export const dist = (p, q) => Math.hypot(p.x-q.x, p.y-q.y)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const nearest = (p, list, radius) => list.filter(q=>dist(p,q)<=radius).sort((a,b)=>dist(p,a)-dist(p,b))[0]
export const center = {x:1536, y:980, place:'Quảng trường'}
function station(x,y,name,place,icon,puzzle,offset=-44) {
  return {x:x*2,y:y*2,name,place,icon,puzzle,offset}
}
export const stations = [
  station(290,215,'Vẽ hải đồ','Phòng hải đồ','map','route'),
  station(766,172,'Chỉnh đại bác','Pháo đài','target','dial'),
  station(302,492,'Phân loại cá','Chợ cá','fish','pairs'),
  station(1230,188,'Phát tín hiệu','Hải đăng','bell','signal'),
  station(1300,500,'Nối dây buồm','Xưởng tàu','box','rope'),
  station(240,844,'Nấu súp cá','Nhà bếp','fish','heat'),
  station(768,858,'Chia vàng','Kho báu','coin','sum'),
  station(1264,840,'Kéo neo','Bến neo','anchor','pump')
]
// The drawing is 1536 × 1024. Each unit here is two game pixels.
// Rectangles are the safe area for a animal's feet, including bridge mouths.
const docks = [
  [132,158,445,250],[400,148,466,210],
  [565,158,967,220],[603,139,921,258],[729,240,802,286],
  [1074,138,1287,248],[1100,120,1300,196],[1190,190,1308,268],
  [269,393,355,512],[233,485,459,579],[191,528,317,580],[290,450,430,549],
  [568,409,966,574],[603,388,935,590],
  [1080,468,1340,575],[1156,441,1248,490],[1185,503,1356,557],
  [212,796,403,931],[158,837,444,888],[278,829,456,917],
  [578,837,955,914],[630,811,912,931],[742,790,803,855],
  [1079,837,1350,926],[1149,810,1307,932],[1265,837,1385,871]
]
const bridges = [
  [421,158,625,219],[915,158,1150,219],
  [401,479,620,517],[930,479,1174,517],
  [380,836,640,866],[900,836,1163,866],
  [233,213,315,500],[739,220,797,443],[1217,202,1308,506],
  [228,548,315,850],[744,544,792,870],[1230,543,1312,856]
]
// Three lengthwise lanes and five crossings enclose the cargo hatches.
// Use the same edges for the walkable floor and the recessed hatch covers.
const deckCrossings=[[245,680],[950,1100],[1340,1800],[1990,2140],[2340,2650]]
const deckLanes=[[270,540],[744,1056],[1260,1530]]
const deckHatches=deckCrossings.slice(1).flatMap(([right],i)=>
  deckLanes.slice(1).map(([bottom],j)=>[deckCrossings[i][1],deckLanes[j][1],right,bottom]))
const deckFloors=[
  ...deckLanes.map(([top,bottom],i)=>i===1?[145,top,3040,bottom]:[460,top,2480,bottom]),
  ...deckCrossings.map(([left,right])=>[left,460,right,1340]),
  // Broad square stern and a bow tapering towards the bowsprit.
  [180,610,320,1190],[320,355,510,1445],[245,420,420,1380],
  [2460,350,2570,1450],[2480,380,2710,1420],[2650,585,2850,1215],[2780,695,2960,1105]
]
const deckStations = [
  [610,385,0,'Hải đồ'],[1570,385,1,'Ụ pháo'],[2370,405,7,'Tời neo'],
  [610,1400,5,'Bếp tàu'],[1570,1400,6,'Kho báu'],[2370,1390,4,'Kho buồm'],
  [410,860,2,'Kho cá',-112],[2710,860,3,'Mũi tàu',-150]
].map(([x,y,index,place,offset=-44])=>({...stations[index],x,y,place,offset}))
// Room coordinates, walkway edges and shortcuts are shared by both the
// authoritative game and the 3D renderer. The middle hub is room 4.
function outpost(theme,name,locations,links,shortcuts,places) {
  const floors=locations.map(([x,y,w=500,h=336])=>[x-w/2,y-h/2,x+w/2,y+h/2])
  for(const [a,b,width=114] of links){
    const [x,y]=locations[a], [u,v]=locations[b]
    const d=width/2
    // Carry both doorway lanes all the way across an offset bridge.
    floors.push([Math.min(x,u)-d,Math.min(y,v)-d,Math.max(x,u)+d,Math.max(y,v)+d])
  }
  const passages=[]
  for(const [kind,a,b] of shortcuts) {
    const i=passages.length
    for(const slot of [a,b]) {
      const [x,y]=locations[slot]
      passages.push({kind,x:x+(slot%3===2?-164:164),y:y+65,to:slot===a?i+1:i})
    }
  }
  return {theme,name,image:'/art/'+theme+'.webp?v=4',width:3000,height:2000,floors,ramps:[],passages,
    center:{x:locations[4][0],y:locations[4][1],place:places[4]},
    stations:[0,1,3,2,5,6,7,8].map((slot,i)=>({...stations[i],x:locations[slot][0],y:locations[slot][1],place:places[slot]}))}
}
export const passageNames={drain:'Lỗ cống',portal:'Cổng không gian',tunnel:'Đường ngầm'}
export const canPass=(p,gate)=>!!p.alive&&(gate.kind==='portal'||!!p.spy)
export const passageDelay=gate=>gate.kind==='portal'?16000:gate.kind==='drain'?20000:24000
export const maps = {
  harbor: {
    theme:'harbor',name:'Vịnh San Hô', image:'/art/harbor.webp?v=4', width:3072,height:2048,
    stations, center,
    floors:[...docks,...bridges].map(r=>r.map(v=>v*2)),
    // A short ramp over the shipyard and another over the treasure store.
    ramps:[[1264,420,116],[768,757,124]],
    passages:[[365,225],[1160,196],[362,871],[1164,875]].map(([x,y],i)=>({x:x*2,y:y*2,to:3-i,kind:'tunnel'}))
  },
  deck:{
    theme:'deck',name:'Boong tàu',image:'/art/deck.webp?v=4',width:3200,height:1800,
    center:{x:1570,y:900,place:'Giữa tàu'},stations:deckStations,
    floors:deckFloors,hatches:deckHatches,ramps:[],
    passages:[
      {x:300,y:1090,kind:'drain',to:1},{x:2710,y:1090,kind:'drain',to:0},
      {x:1025,y:405,kind:'drain',to:3},{x:2065,y:1395,kind:'drain',to:2}
    ]
  },
  orbit:outpost('orbit','Trạm Tinh Vân',
    [[500,385],[1500,285,650],[2500,385],[640,1000,560,390],[1500,1000,640,500],[2360,1000,560,390],[500,1615],[1500,1715,650],[2500,1615]],
    [[0,1],[1,2],[0,3],[2,5],[3,4,168],[4,5,168],[3,6],[5,8],[6,7],[7,8],[1,4],[4,7]],
    [['portal',0,8],['portal',2,6],['drain',1,7]],
    ['Đài quét','Pháo quỹ đạo','Tháp sóng','Sinh học','Lõi sao','Xưởng máy','Bếp tàu','Kho sao','Bến đáp']),
  canal:outpost('canal','Kênh Ngầm',
    [[480,340],[1610,340,620,300],[2480,340],[480,1070,470,446],[1420,980,600,438],[2480,900],[480,1640],[1610,1620,600],[2480,1640]],
    [[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,7],[5,8],[6,7],[7,8],[3,6]],
    [['drain',0,5],['drain',3,8],['drain',2,7]],
    ['Bản vẽ','Tháp canh','Đèn hiệu','Bể cá','Nhà van','Ống dẫn','Nồi hơi','Kho đồng','Máy bơm']),
  glacier:outpost('glacier','Đảo Băng',
    [[535,350],[1500,350],[2465,350],[415,980],[1500,980,740,470],[2585,980],[535,1620],[1500,1620],[2465,1620]],
    [[0,3,152],[1,2,140],[2,5],[1,4,160],[3,4,160],[4,5,160],[3,6],[6,7],[7,8],[5,8]],
    [['portal',0,8],['portal',2,6],['drain',3,5]],
    ['Đài cực','Đồn băng','Tháp sáng','Hồ tuyết','Bắc Cực','Trại gỗ','Lò sưởi','Kho ngọc','Vịnh băng']),
  lotus:{...outpost('lotus','Đầm Sen',
    [[480,340],[1500,340,610],[2520,340],[480,1000,510,410],[1500,1000,690,480],[2520,1000,510,410],[480,1660],[1500,1660,610],[2520,1660]],
    [[0,1,144],[1,2],[2,5],[3,4,154],[4,5,154],[3,6],[6,7],[7,8,144],[1,4,130],[4,7,130]],
    [['portal',0,8],['tunnel',2,6],['drain',3,5]],
    ['Đài sen','Chòi gió','Tháp đom đóm','Ao cá','Đình sen','Guồng nước','Quán trà','Kho hạt','Bến đò']),
    image:'/art/lotus.svg'},
  caldera:outpost('caldera','Miệng Núi Lửa',
    [[620,340],[1500,445,590],[2380,340],[420,1000],[1500,1000,580,364],[2580,1000],[620,1660],[1500,1555,590],[2380,1660]],
    [[0,1],[1,2],[0,3],[2,5],[1,4,170],[4,7,170],[3,6],[5,8],[6,7],[7,8]],
    [['portal',3,5],['drain',0,8],['drain',2,6]],
    ['Địa đồ','Pháo núi','Tháp lửa','Suối nóng','Lò rèn','Xưởng đá','Bếp than','Mỏ vàng','Tời kéo'])
}
export function nearPlace(p,map=maps.harbor) {
  return nearest(p,[...map.stations,map.center],Infinity).place
}
export function speedOf(p,now) {
  return SPEED*(!p.alive?1.35:p.boostEnd>now?BOOST:1)
}
// Integrate across the boost boundary even when a frame arrives late.
export function travelDistance(p,from,to) {
  const split=clamp(p.boostEnd||0,from,to)
  return ((split-from)*speedOf(p,from)+(to-split)*speedOf(p,to))/1000
}
export function inside(p,map) {
  return map.floors.some(r=>contains(p,r))
}
const contains=({x,y},[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b
export function snap(p,map) {
  if(inside(p,map)) return {x:p.x,y:p.y}
  let best, min=Infinity
  for(const [l,t,r,b] of map.floors) {
    const pt={x:clamp(p.x,l,r),y:clamp(p.y,t,b)}
    const d=dist(p,pt)
    if(d<min) {best=pt;min=d}
  }
  return best
}

// Clip a line against each rectangle. It is clear only if the union covers
// the complete segment. This prevents shortcuts across water and rails.
export function clearLine(a,b,map) {
  const dx=b.x-a.x,dy=b.y-a.y,spans=[]
  for(const [l,t,r,d] of map.floors) {
    if(Math.max(a.x,b.x)<l||Math.min(a.x,b.x)>r||Math.max(a.y,b.y)<t||Math.min(a.y,b.y)>d) continue
    const x0=dx?(l-a.x)/dx:0,x1=dx?(r-a.x)/dx:1
    const y0=dy?(t-a.y)/dy:0,y1=dy?(d-a.y)/dy:1
    const start=Math.max(0,Math.min(x0,x1),Math.min(y0,y1))
    const end=Math.min(1,Math.max(x0,x1),Math.max(y0,y1))
    if(start===0&&end===1) return true
    if(end>=start) spans.push([start,end])
  }
  let covered=0
  for(const [start,end] of spans.sort((a,b)=>a[0]-b[0])) {
    if(start>covered+1e-8) break
    covered=Math.max(covered,end)
    if(covered>=1) return true
  }
  return false
}
// A highlighted player is a preference, never permission to hit through
// a wall. If the focus went stale, take the nearest legal target instead.
export function killTarget(from,players,map,preferredId) {
  let best,distance=Infinity
  for(const p of players) {
    if(p.id===from.id||p.spy||p.left||p.alive===false) continue
    const d=dist(from,p)
    if(d>KILL||!clearLine(from,p,map)) continue
    if(p.id===preferredId) return p
    if(d<distance) {best=p;distance=d}
  }
  return best
}
const graphs=new WeakMap()
function graph(map) {
  if(graphs.has(map)) return graphs.get(map)
  // Overlapping walkable areas share one doorway. Connect doorways
  // inside the same convex floor rectangle once, for players and bots.
  const nodes=[]
  const areas=map.floors.map(()=>[])
  for(const [i,a] of map.floors.entries()) {
    for(let j=0;j<i;j++) {
      const b=map.floors[j]
      const l=Math.max(a[0],b[0]), r=Math.min(a[2],b[2])
      const t=Math.max(a[1],b[1]), d=Math.min(a[3],b[3])
      if(l>r||t>d) continue
      const node={x:(l+r)/2,y:(t+d)/2,links:new Set()}
      nodes.push(node)
      areas[i].push(node)
      areas[j].push(node)
    }
  }
  for(const list of areas) for(const p of list) for(const q of list) if(p!==q) p.links.add(q)
  graphs.set(map,nodes)
  return nodes
}
export function route(from,goal,map) {
  const end=snap(goal,map)
  if(clearLine(from,end,map)) return [end]
  const nodes=graph(map)
  const queue=new Set(), via=new Map(), costs=new Map()
  for(const node of nodes) {
    if(map.floors.some(r=>contains(node,r)&&contains(from,r))) {
      queue.add(node)
      costs.set(node,dist(from,node))
    }
  }
  while(queue.size) {
    let at,best=Infinity
    for(const n of queue) {
      const estimate=costs.get(n)+dist(n,end)
      if(estimate<best) {at=n;best=estimate}
    }
    queue.delete(at)
    if(map.floors.some(r=>contains(at,r)&&contains(end,r))) {
      const path=[end]
      for(let n=at;n;n=via.get(n)) path.unshift({x:n.x,y:n.y})
      const steps=[]
      for(let i=0;i<path.length;i++) {
        if(i===path.length-1||!clearLine(steps.at(-1)||from,path[i+1],map)) steps.push(path[i])
      }
      return steps
    }
    for(const n of at.links) {
      const cost=costs.get(at)+dist(at,n)
      if(cost>=(costs.get(n)??Infinity)) continue
      costs.set(n,cost)
      via.set(n,at)
      queue.add(n)
    }
  }
  return []
}
// Feet can miss an opening by the width of the visible floor trim. Spend
// movement on sliding to its edge first, never snapping through a railing.
function enterOpening(p,dx,dy,stride,map) {
  const horizontal=Math.abs(dx)>Math.abs(dy)
  const forward=horizontal?'x':'y', side=horizontal?'y':'x'
  const next=p[forward]+(horizontal?dx:dy)
  const i=horizontal?0:1,j=1-i
  let offset
  for(const rect of map.floors) {
    if(next<rect[i]||next>rect[i+2]) continue
    const lane=clamp(p[side],rect[j],rect[j+2])
    const delta=lane-p[side]
    if(!delta) return false
    if(Math.abs(delta)>28||Math.abs(delta)>=Math.abs(offset??Infinity)) continue
    const corner={[forward]:p[forward],[side]:lane}
    if(clearLine(p,corner,map)&&clearLine(corner,{[forward]:next,[side]:lane},map)) offset=delta
  }
  if(offset==null) return false
  p[side]+=clamp(offset,-stride,stride)
  if(Math.abs(offset)<stride) {
    const remaining=stride-Math.abs(offset)
    p[forward]+=clamp(next-p[forward],-remaining,remaining)
  }
  return true
}
export function walk(p,dx,dy,amount,map=maps.harbor,assist=true) {
  const len=Math.hypot(dx,dy)
  if(!len||amount<=0) return
  const steps=Math.ceil(amount/6)
  const stride=amount/steps,k=stride/len
  const straight=assist&&Math.min(Math.abs(dx),Math.abs(dy))<len*.2
  for(let i=0;i<steps;i++) {
    const x=p.x+dx*k,y=p.y+dy*k
    if(clearLine(p,{x,y},map)) {p.x=x;p.y=y;continue}
    if(straight&&enterOpening(p,dx*k,dy*k,stride,map)) continue
    if(dx&&clearLine(p,{x,y:p.y},map)) p.x=x
    else if(dy&&clearLine(p,{x:p.x,y},map)) p.y=y
    else break
  }
}
export function remaining(p,path) {
  let distance=0
  for(const waypoint of path) {
    distance+=dist(p,waypoint)
    p=waypoint
  }
  return distance
}
export function advance(p,path,distance) {
  while(path?.length && distance>0) {
    const q=path[0], len=dist(p,q)
    if(distance<len) {
      p.x+=(q.x-p.x)*distance/len
      p.y+=(q.y-p.y)*distance/len
      return
    }
    p.x=q.x;p.y=q.y
    path.shift()
    distance-=len
  }
}
export function movement(p,input,map,now) {
  if(input.to) return {path:route(p,input,map),since:now}
  return input.x||input.y?{x:input.x,y:input.y,since:now}:null
}
export function step(p,motion,amount,map) {
  if(!motion) return null
  if(motion.path) {
    advance(p,motion.path,amount)
    return motion.path.length?motion:null
  }
  walk(p,motion.x,motion.y,amount,map)
  return motion
}
