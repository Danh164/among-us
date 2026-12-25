import {test} from 'node:test'
import assert from 'node:assert/strict'
import {budget} from '../public/graphics.js'

function simulate(adapt,fps,seconds,mode='auto'){
  let result
  for(let i=0;i<seconds*fps;i++)result=adapt(1/fps,mode)
  return result
}
test('Đồ họa tự động bỏ qua khung hình của menu và những lần khựng ngắn',()=>{
  const adapt=budget()
  assert.equal(simulate(adapt,60,3),2)
  assert.equal(adapt(.12,'auto'),2)
  assert.equal(adapt(8,'auto'),2)
  for(let i=0;i<240;i++)assert.equal(adapt(0,'auto'),2)
  assert.equal(simulate(adapt,60,4),2)
})
test('Đồ họa tự giảm khi máy chậm, chỉ tăng lại khi tốc độ ổn định',()=>{
  const adapt=budget()
  assert.equal(simulate(adapt,10,3),1)
  assert.equal(simulate(adapt,10,3),0)
  assert.equal(simulate(adapt,60,5),0)
  assert.equal(simulate(adapt,60,11),1)
  assert.equal(simulate(adapt,60,15),2)
})
test('Đổi mức đồ họa thủ công có hiệu lực ngay và không bị ghi đè',()=>{
  const adapt=budget()
  assert.equal(simulate(adapt,60,30,'low'),0)
  assert.equal(simulate(adapt,10,7,'high'),2)
  assert.equal(adapt(.016,'low'),0)
  assert.equal(adapt(.016,'auto'),2)
})
