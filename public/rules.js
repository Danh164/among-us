export const MAX = 10
export const MIN = 4
export const TASKS = 4
export const SPEED = 214
export const BOOST = 1.65
export const REACH = 108
export const KILL = 90
export const REPORT = 138
export const SIGHT = 375
export const FOG = 138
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
  station(703,858,'Chia vàng','Kho báu','coin','sum'),
  station(1264,840,'Kéo neo','Bến neo','anchor','pump')
]
// The drawing is 1536 × 1024. Each unit here is two game pixels.
// Rectangles are the safe area for a cat's feet, including bridge mouths.
const docks = [
  [132,186,445,250],[400,148,466,210],[145,160,180,212],
  [565,158,967,220],[603,139,921,258],[729,240,802,286],
  [1074,138,1287,248],[1100,120,1300,196],[1190,200,1308,268],
  [269,393,355,512],[235,485,459,579],[191,528,317,580],[290,450,430,549],
  [568,409,966,574],[603,388,935,590],
  [1080,468,1340,575],[1156,441,1248,490],[1185,503,1356,557],
  [212,796,403,931],[158,837,444,888],[278,829,456,917],
  [578,837,955,914],[630,811,912,931],[742,790,803,855],
  [1079,837,1350,926],[1149,810,1307,932],[1265,837,1385,871]
]
const bridges = [
  [421,159,625,187],[915,158,1150,187],
  [401,479,620,517],[930,479,1174,517],
  [380,836,640,866],[900,836,1163,866],
  [250,213,294,439],[749,220,788,443],[1245,202,1282,506],
  [251,548,294,850],[748,544,788,870],[1245,543,1282,856]
]
const deckStations = [
  [440,265,0],[836,265,1],[1262,265,7],
  [415,626,5],[825,626,6],[1244,626,4]
].map(([x,y,index])=>({...stations[index],x,y,offset:y<400?-36:38}))
export const maps = {
  harbor: {
    name:'Vịnh San Hô', image:'/art/harbor.png', width:3072,height:2048,
    stations, center,
    floors:[...docks,...bridges].map(r=>r.map(v=>v*2)),
    // A short ramp over the shipyard and another over the treasure store.
    ramps:[[1264,420,116],[768,757,124]],
    passages:[[365,225],[1160,196],[362,871],[1164,875]].map(([x,y],i)=>({x:x*2,y:y*2,to:3-i}))
  },
  deck:{
    name:'Boong tàu', image:'/art/deck.png',width:1672,height:941,
    center:{x:822,y:429,place:'Giữa tàu'},stations:deckStations,
    floors:[[174,302,1492,590],[296,259,590,330],[743,259,935,330],[1073,259,1338,330],
      [283,560,596,640],[735,560,928,640],[1062,560,1380,640]],
    ramps:[],passages:[]
  }
}
export function nearPlace(p,map=maps.harbor) {
  return nearest(p,[...map.stations,map.center],Infinity).place
}
export function speedOf(p,now) {
  return SPEED*(!p.alive?1.35:p.boostEnd>now?BOOST:1)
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
export function walk(p,dx,dy,amount,map=maps.harbor) {
  const len=Math.hypot(dx,dy)
  if(!len||amount<=0) return
  const steps=Math.ceil(amount/6)
  const k=amount/steps/len
  for(let i=0;i<steps;i++) {
    const x=p.x+dx*k,y=p.y+dy*k
    if(inside({x,y},map)) {p.x=x;p.y=y}
    else if(inside({x,y:p.y},map)) p.x=x
    else if(inside({x:p.x,y},map)) p.y=y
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
