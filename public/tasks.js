// Shared puzzle rules. Only the server chooses each challenge and awards credit.
const alternatives={
  route:{puzzle:'reef',name:'Vượt đá ngầm'},
  dial:{puzzle:'bullseye',name:'Bắn bia nổi'},
  pairs:{puzzle:'shoal',name:'Vớt cá theo mẫu'},
  signal:{puzzle:'radio',name:'Dò sóng'},
  rope:{puzzle:'pipes',name:'Nối ống nước',icon:'valve'},
  heat:{puzzle:'scrub',name:'Cọ chảo'},
  sum:{puzzle:'safe',name:'Mở két vàng'},
  pump:{puzzle:'chains',name:'Gỡ xích neo'}
}
export function taskAt(map,i,variants) {
  const station=map.stations[i]
  return variants?.includes(i)?{...station,...alternatives[station.puzzle]}:station
}
export const heatPeriod=1720
export function heatPosition(elapsed) {
  return 100-Math.abs((elapsed%heatPeriod)/heatPeriod*200-100)
}
export const instructions={
  route:'Chạm các mốc từ 1 đến 6 theo thứ tự.',
  dial:'Chạm để xoay cả bốn nòng pháo hướng lên.',
  pairs:'Lật thẻ để tìm bốn cặp giống nhau.',
  signal:'Nhớ thứ tự đèn sáng rồi nhấn lại y hệt.',
  rope:'Chọn hai đầu dây có cùng ký hiệu để nối.',
  sum:'Chọn đúng 3 đồng vàng có tổng bằng số cần tìm.',
  heat:'Bấm Chốt lửa khi kim nằm trong vùng xanh 3 lần.',
  pump:'Nhấn bên đang sáng để kéo neo lên từng nấc.',
  reef:'Chạm ô bên cạnh để nhặt hai sao rồi tới cờ. Tránh đá ngầm!',
  bullseye:'Bia đỏ liên tục đổi chỗ. Bắn trúng 5 lần!',
  shoal:'Chạm con cá giống hệt mẫu ở trên.',
  radio:'Kéo hai thanh để sóng vàng khớp với sóng xanh.',
  pipes:'Xoay ống để dẫn nước từ trái sang phải.',
  scrub:'Vuốt hoặc chạm để cọ sạch các vết cháy.',
  safe:'Bấm theo mũi tên gợi ý để mở ba chốt két.',
  chains:'Chọn hai mỏ neo để đổi chỗ đến khi các dây xích thẳng hàng.'
}

// A reef chart starts with the boat, port and two stars, then the rocks.
export function reefStep(tiles,from,to) {
  return to>=0&&to<20&&!tiles.includes(to,4)&&
    Math.abs(from%5-to%5)+Math.abs(Math.floor(from/5)-Math.floor(to/5))===1
}
export const targetAt=(tiles,hits,ms)=>tiles[(hits+Math.floor(ms/1600))%tiles.length]

// Pipe openings are bits in clockwise order, starting at the top.
export const turnPipe=(mask,n)=>((mask<<n)|(mask>>(4-n)))&15
export function pipeFlow(tiles,turns) {
  const wet=[]
  let i=3, entry=8
  while(!wet.includes(i)){
    const pipe=turnPipe(tiles[i],turns[i])
    if(!(pipe&entry)) break
    wet.push(i)
    const exit=pipe^entry
    if(i===5&&exit===2) return {wet,done:true}
    if((exit===8&&i%3===0)||(exit===2&&i%3===2)) break
    i+=({1:-3,2:1,4:3,8:-1})[exit]
    if(i<0||i>=9) break
    entry=turnPipe(exit,2)
  }
  return {wet,done:false}
}
export function validSolution(kind,tiles,answer,elapsed) {
  if(!Array.isArray(answer)||!answer.every(Number.isSafeInteger)||elapsed<350) return false
  if(kind==='sum') {
    return answer.length===3 && new Set(answer).size===3 &&
      answer.every(n=>n>=0&&n<6) && answer.reduce((total,n)=>total+tiles[n],0)===tiles[6]
  }
  if(kind==='reef') {
    return answer.length<=80&&answer.at(-1)===tiles[1]&&answer.includes(tiles[2])&&answer.includes(tiles[3])&&
      answer.every((n,i)=>reefStep(tiles,i?answer[i-1]:tiles[0],n))
  }
  if(kind==='bullseye') {
    return answer.length===10&&answer.every((n,i)=>i%2===0||
      (n>=0&&n<=elapsed+250&&(i===1||n-answer[i-2]>=100)&&answer[i-1]===targetAt(tiles,(i-1)/2,n)))
  }
  if(answer.length!==tiles.length) return false
  switch(kind) {
    case 'dial':return answer.every((n,i)=>n===4-tiles[i])
    case 'route':return answer.every((n,i)=>tiles[n]===i+1)
    case 'pairs':return new Set(answer).size===tiles.length &&
      answer.every((n,i)=>n>=0&&n<tiles.length&&tiles[n]===tiles[answer[i^1]])
    case 'shoal':return answer.every((n,i)=>n>=0&&n<6&&tiles[i][n]===tiles[i][6])
    case 'pipes':return answer.every(n=>n>=0&&n<4)&&pipeFlow(tiles,answer).done
    case 'scrub':return new Set(answer).size===tiles.length&&answer.every(n=>tiles.includes(n))
    case 'chains':
    case 'rope':return answer.every((n,i)=>tiles[n]===i)
    case 'safe':
    case 'radio':
    case 'signal':
    case 'pump':return answer.every((n,i)=>n===tiles[i])
    case 'heat':return answer.every((ms,i)=>ms>=0&&ms<=elapsed+250&&
      (!i||ms-answer[i-1]>=180)&&Math.abs(heatPosition(ms)-tiles[i])<=13)
    default:return false
  }
}
