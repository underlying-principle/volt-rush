/* Turtle commands: [name,length] straight, [name,radius,degrees] arc (+ = right). */
function vrSmCommands(){
 const S=(n,len)=>({n,len,a:0}),R=(n,r,deg)=>({n,len:r*Math.abs(deg)*PI/180,a:deg*PI/180});
 const zig=(n,r,deg)=>[R(n,r,-deg),R(n,r,deg),R(n,r,deg),R(n,r,-deg)];
 return [
  R("fork",90,-90),S("helio",110),
  ...zig("dive",120,32),S("vault",210),
  R("vx",90,-90),S("salt",140),...zig("saltz",110,32),S("core",150),
  R("hp1",62,180),S("aquifer",300),
  R("hp2",56,-180),S("scarab1",290),
  R("hp3",56,180),S("scarab2",130),...zig("scarabz",90,34),S("scarab3",40),
  R("spiral",125,-360),S("strato",330),
  R("t1",90,90),S("sungate",150),...zig("skyz",120,30),S("sunx",40),
  R("t2",90,90),S("mirage",660),
  R("zephyr",105,360),...zig("dunez",110,34),S("dune",120),
  R("hp4",62,-180),S("return",0),
  R("t3",90,90),S("home",0),
  R("merge",90,-90)
 ];
}
/* [mark,altitude at the END of that mark] relative to the home straight. */
const VR_SM_ALT=[["fork",0],["helio",-7],["dive",-42],["vault",-48],["vx",-62],["salt",-84],["saltz",-108],["core",-112],["hp1",-108],["aquifer",-98],
 ["hp2",-84],["scarab1",-46],["hp3",-36],["scarabz",-4],["scarab3",4],["spiral",112],["strato",150],["t1",160],["sungate",184],["skyz",218],["sunx",224],["t2",232],["mirage",262],
 ["zephyr",170],["dunez",112],["dune",90],["hp4",76],["return",18],["t3",10],["home",0],["merge",0]];
