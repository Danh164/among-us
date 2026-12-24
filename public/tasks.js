// Shared puzzle rules. Only the server chooses each challenge and awards credit.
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
  pump:'Nhấn bên đang sáng để kéo neo lên từng nấc.'
}
export function validSolution(kind,tiles,answer,elapsed) {
  if(!Array.isArray(answer)||!answer.every(Number.isSafeInteger)||elapsed<350) return false
  if(kind==='sum') {
    return answer.length===3 && new Set(answer).size===3 &&
      answer.every(n=>n>=0&&n<6) && answer.reduce((total,n)=>total+tiles[n],0)===tiles[6]
  }
  if(answer.length!==tiles.length) return false
  switch(kind) {
    case 'dial':return answer.every((n,i)=>n===4-tiles[i])
    case 'route':return answer.every((n,i)=>tiles[n]===i+1)
    case 'pairs':return new Set(answer).size===tiles.length &&
      answer.every((n,i)=>n>=0&&n<tiles.length&&tiles[n]===tiles[answer[i^1]])
    case 'rope':return answer.every((n,i)=>tiles[n]===i)
    case 'signal':
    case 'pump':return answer.every((n,i)=>n===tiles[i])
    case 'heat':return answer.every((ms,i)=>ms>=0&&ms<=elapsed+250&&
      (!i||ms-answer[i-1]>=180)&&Math.abs(heatPosition(ms)-tiles[i])<=13)
    default:return false
  }
}
