// Skin IDs travel over the wire and are saved in the browser. Keep the
// original ten coats in place and append new characters after them.
function animal(kind,label,name,hat,...colors) {
  return {kind,label,name,hat,colors}
}
export const animals=[
  animal('cat','Mèo','Mèo Cam','pirate','#ffa22e','#e26221','#fff5dc','#ed4341','#b91d39'),
  animal('cat','Mèo','Sữa Dừa','sailor','#fffdf6','#ffbf93','#fffaf4','#3294fc','#2057b6'),
  animal('cat','Mèo','Mực Tím','pirate','#514862','#312c4d','#766680','#ed4341','#b91d39'),
  animal('cat','Mèo','Bánh Đào','pirate','#ffabc1','#e86189','#fff3ea','#fb5f9f','#b9226d'),
  animal('cat','Mèo','Bạc Hà','sailor','#5adeb6','#179d93','#f7ffe7','#008aa4','#005279'),
  animal('cat','Mèo','Khoai Môn','captain','#b598ff','#8055d9','#fff0f3','#7c55db','#452198'),
  animal('cat','Mèo','Ca Cao','captain','#ab6b51','#6c3a3a','#ffddb1','#76d750','#39853c'),
  animal('cat','Mèo','Bắp Rang','pirate','#ffdd4c','#ed912b','#fff7cf','#f99023','#cd4b21'),
  animal('cat','Mèo','Mây Xanh','sailor','#6ec8ff','#3c80d4','#ebffff','#5161cd','#273c86'),
  animal('cat','Mèo','Muối Tiêu','captain','#a1adc5','#67728e','#fffaf4','#414564','#252744'),
  animal('rabbit','Thỏ','Thỏ Tuyết','sailor','#fff8ed','#ec97a2','#fffef4','#3294fc','#2057b6'),
  animal('panda','Gấu trúc','Gấu Trúc','pirate','#fffaf0','#26253b','#fffbef','#f04041','#ae152d'),
  animal('dog','Chó','Cún Bơ','sailor','#ffc36a','#904529','#fff3cf','#02adaa','#007775'),
  animal('fox','Cáo','Cáo Lửa','pirate','#ff6926','#4c2a36','#fff5d9','#00b5ac','#026673'),
  animal('pig','Heo','Heo Hồng','pirate','#ffadc5','#df5684','#ffe5d9','#9758f5','#562ab7'),
  animal('penguin','Chim cánh cụt','Cánh Cụt','sailor','#243956','#132141','#f2fffe','#498cfb','#244ebe'),
  animal('bear','Gấu nâu','Gấu Mật','sailor','#b56c40','#653439','#ffda92','#62c440','#287335'),
  animal('koala','Koala','Koala Mây','pirate','#a7b7ce','#394055','#fff9df','#f07397','#c22364'),
  animal('duck','Vịt','Vịt Vàng','captain','#ffe14a','#ef781b','#fff3af','#ef7523','#b42a17'),
  animal('monkey','Khỉ','Khỉ Dừa','captain','#9a4f32','#542938','#ffcc8f','#44ba65','#1a693b'),
  animal('elephant','Voi','Voi Xanh','captain','#76c2f1','#36689e','#dbf7ff','#6978ee','#2f3eba')
]
export const skins=animals.map((_,i)=>i)
export const catSkins=skins.filter(i=>animals[i].kind==='cat')
export const species=skins.filter(i=>animals.findIndex(a=>a.kind===animals[i].kind)===i)
