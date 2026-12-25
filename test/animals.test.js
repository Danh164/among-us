import test from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../engine.js'
import {animals,catSkins,skins,species} from '../public/animals.js'
import {animal,ghostAnimal} from '../public/art.js'
import {MAX} from '../public/rules.js'

test('Mỗi nhân vật có chân dung, hình bị hạ và hồn ma riêng, giữ mã màu mèo cũ',()=>{
  assert.deepEqual(catSkins,[0,1,2,3,4,5,6,7,8,9])
  assert.equal(new Set(animals.map(a=>a.kind)).size,species.length)
  assert.ok(species.length>=12)
  for(const draw of [animal,ghostAnimal]){
    const sprites=skins.map(i=>draw(i))
    assert.equal(new Set(sprites).size,skins.length)
    for(const svg of sprites)assert.doesNotMatch(svg,/NaN|undefined/)
  }
  for(const i of skins){
    const hit=animal(i,true)
    assert.match(hit,/class="animal-head"/)
    assert.match(hit,/class="animal-body"/)
    assert.match(hit,/class="wound"/)
    const room=new Room('CREW1')
    const p=room.join({name:animals[i].name,skin:i})
    assert.equal(room.state(p,100).players[0].skin,i)
  }
})

test('Bot ưu tiên loài chưa xuất hiện, phòng vẫn tối đa 10 người',()=>{
  for(const skin of skins){
    const room=new Room('CREW2')
    room.join({name:'Sen',skin})
    while(room.players.length<MAX)room.addBot()
    assert.equal(new Set(room.players.map(p=>animals[p.skin].kind)).size,MAX)
    assert.throws(()=>room.addBot(),/10 người/)
  }
})

test('Đổi nhân vật trong phòng chờ, giữ tên tự nhập và chỉ cập nhật tên mặc định',()=>{
  const room=new Room('CREW3')
  const host=room.join({name:animals[10].name,skin:10})
  const guest=room.join({name:'Sen',skin:10})
  const change=(p,skin)=>room.action(p,{type:'skin',skin},100)
  assert.notEqual(host.skin,guest.skin)
  assert.throws(()=>change(guest,10),/đã có người chọn/)
  for(const id of [-1,null,'11',2.5,animals.length]){
    change(host,id)
    assert.equal(host.skin,10)
  }
  change(guest,20)
  change(host,11)
  assert.equal(guest.name,'Sen')
  assert.equal(host.name,animals[11].name)
  assert.deepEqual(room.state(guest,110).players.map(p=>p.skin),[11,20])
  const other=room.join({name:animals[11].name,skin:11})
  assert.equal(other.name,animals[other.skin].name)
  room.addBot()
  room.start(200)
  room.tick(room.until,0)
  room.action(guest,{type:'skin',skin:0},9000)
  assert.equal(guest.skin,20)
})
