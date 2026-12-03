export const stops = [
  {name:'森林入口',z:14},
  {name:'鳥鳴林地',z:0},
  {name:'溪畔水車',z:-16,x:4.05},
  {name:'觀景台',z:-31,x:-3.9}
];

export const trailX = z => 2.65*Math.sin((z+1)*.155)+.65*Math.sin(z*.27);
