import test from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../engine.js'
import {maps} from '../public/rules.js'
import {taskAt,validSolution,instructions} from '../public/tasks.js'

const start=100000
function play(mapId='harbor',taskCount=4){
  const room=new Room('MEOW')
  for(let i=0;i<5;i++)room.join({name:'Mèo '+i})
  room.action(room.players[0],{type:'settings',mapId,taskCount},start)
  room.start(start)
  room.tick(room.until,0)
  return room
}

test('Mỗi bản đồ giao đủ trò mới và cũ, giữ nguyên qua cuộc họp và chỉ gửi cho đúng mèo',()=>{
  for(const mapId of Object.keys(maps)) for(const count of [3,4,5]){
    const room=play(mapId,count)
    const {map}=room
    const kinds=map.stations.flatMap((s,i)=>[s.puzzle,taskAt(map,i,[i]).puzzle])
    assert.equal(new Set(kinds).size,16)
    assert.ok(kinds.every(k=>instructions[k]))
    const spy=room.players.find(p=>p.spy)
    assert.equal(room.state(spy,start).variants,undefined)
    for(const p of room.players.filter(p=>!p.spy)){
      const state=room.state(p,start+6000)
      assert.equal(new Set(state.variants).size,Math.ceil(count/2))
      assert.ok(state.variants.every(i=>p.assigned.includes(i)))
      assert.ok(state.players.every(q=>q.variants===undefined))
      const tasks=state.assigned.map(i=>taskAt(map,i,state.variants))
      assert.equal(new Set(tasks.map(s=>s.puzzle)).size,count)
      assert.ok(tasks.every((s,j)=>s.place===map.stations[state.assigned[j]].place))
    }
    const crew=room.players.find(p=>!p.spy)
    const variants=[...crew.variants]
    room.meet(crew,null,start+20000)
    room.tick(room.until,0)
    room.tick(room.until,0)
    assert.deepEqual(room.state(crew,start+80000).variants,variants)
  }
})

// Search the board as a player would, without knowing the reserved course.
function sail([boat,port,first,second,...rocks]){
  const queue=[[boat,0,[]]],seen=new Set()
  for(const [at,flags,path] of queue){
    if(at===port&&flags===3)return path
    for(const next of [at+5,at-5,at+1,at-1]){
      if(next<0||next>=20||rocks.includes(next)||Math.abs(at%5-next%5)>1)continue
      const found=flags|(next===first?1:next===second?2:0)
      const key=next*4+found
      if(seen.has(key))continue
      seen.add(key)
      queue.push([next,found,[...path,next]])
    }
  }
  assert.fail('Không thể lấy đủ hai sao và cập bến')
}

// Trace the possible exits of each fitting, stopping at the outlet.
function connect(tiles){
  const turns=Array(9).fill(0),used=new Set()
  function visit(i,enter){
    if(i<0||i>=9||used.has(i))return false
    used.add(i)
    let mask=tiles[i]
    for(let n=0;n<4;n++,mask=(mask*2)%16+Math.floor(mask/8)){
      if(!(mask&enter))continue
      turns[i]=n
      const out=mask-enter
      if(i===5&&out===2)return true
      if((out===2&&i%3===2)||(out===8&&i%3===0))continue
      if(visit(i+({1:-3,2:1,4:3,8:-1})[out],({1:4,2:8,4:1,8:2})[out]))return true
    }
    used.delete(i)
    return false
  }
  assert.ok(visit(3,8),'Ống không nối được từ đầu vào đến đầu ra')
  return turns
}

function solve(kind,tiles){
  switch(kind){
    case 'reef':return sail(tiles)
    case 'pipes':return connect(tiles)
    case 'bullseye':return Array.from({length:5},(_,i)=>[tiles[(i+Math.floor(i/2))%6],i*800]).flat()
    case 'shoal':return tiles.map(row=>row.indexOf(row[6]))
    case 'safe':
    case 'radio':return [...tiles]
    case 'scrub':return [...tiles].reverse()
    case 'chains':return tiles.map((_,i)=>tiles.indexOf(i))
    default:assert.fail('Thiếu lời giải '+kind)
  }
}

test('Mọi trò mới đều giải được, máy chủ từ chối đáp án sai, quá nhanh và nộp trùng',()=>{
  for(let trial=0;trial<30;trial++){
    const room=play(trial%2?'deck':'canal')
    const crew=room.players.find(p=>!p.spy)
    crew.alive=trial%2===0
    crew.assigned=room.map.stations.map((_,i)=>i)
    crew.variants=[...crew.assigned]
    let time=start+6000
    for(const i of crew.assigned){
      const {puzzle:kind,x,y}=taskAt(room.map,i,crew.variants)
      Object.assign(crew,{x,y})
      room.action(crew,{type:'task',i},time)
      const {tiles}=crew.puzzle
      const answer=solve(kind,tiles)
      assert.ok(validSolution(kind,tiles,answer,5000),kind)
      assert.ok(!validSolution(kind,tiles,answer,100),kind)
      assert.ok(!validSolution(kind,tiles,[],5000),kind)
      // A safe can legitimately roll 000. Always change the generated digits.
      const wrong=kind==='shoal'?answer.map(i=>(i+1)%6):
        kind==='safe'?answer.map(i=>(i+1)%10):answer.map(()=>0)
      assert.ok(!validSolution(kind,tiles,wrong,5000),kind)
      assert.throws(()=>room.action(crew,{type:'solve',answer:[999,...answer.slice(1)]},time+5000))
      assert.equal(crew.done.length,i)
      room.action(crew,{type:'solve',answer},time+5000)
      room.action(crew,{type:'solve',answer},time+5100)
      assert.equal(crew.puzzle,null)
      assert.equal(crew.done.length,i+1)
      time+=6000
    }
  }
})

test('Không thể xuyên đá, đi chéo, bắn sai nhịp hay nộp lại cùng một vết cháy',()=>{
  const chart=[0,4,1,3,2]
  for(const path of [[1,2,3,4],[1,6,7,3,4],[1,6,7,8,9,4],[1,3,4]]){
    assert.equal(validSolution('reef',chart,path,5000),false)
  }
  assert.ok(validSolution('reef',chart,[1,6,7,8,3,4],5000))
  assert.equal(validSolution('scrub',[1,2,3],[1,1,3],5000),false)
  const targets=[0,1,2,3,4,5]
  assert.equal(validSolution('bullseye',targets,[0,0,1,30,2,500,3,900,4,1150],3000),false)
  assert.equal(validSolution('bullseye',targets,[0,0,1,300,2,700,3,950,4,1700],3000),false)
})
