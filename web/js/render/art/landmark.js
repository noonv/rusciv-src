// Painted in a 60-unit square. Shared by the Moscow tile and the landmark layer.
export function cathedral(g,x,y,size){
  g.save();
  g.translate(x,y);g.scale(size/60,size/60);
  g.lineJoin='round';
  function paint(d,c,line='#462e21',width=.8){
    const p=new Path2D(d);g.fillStyle=c;g.fill(p);
    if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p);}
  }
  g.fillStyle='#18241c66';g.beginPath();g.ellipse(1,16,28,8,0,0,7);g.fill();
  paint('M-25 16L-22 4H23L26 16L0 23Z','#984631');
  const tower=(x,y,k,color,accent)=>{
    g.save();g.translate(x,y);g.scale(k,k);
    paint('M-7 12V-5L0-10L7-5V12L0 15Z','#b4553a');
    paint('M0-9L7-5V12L0 15Z','#833925',null);
    paint('M-8-4L0-10L8-4V-2L0-7L-8-2Z','#ffffcf');
    paint('M-5-7V-14H5V-7L0-10Z','#f4e3ba');
    paint('M-6-13C-15-23 -1-24 0-32C1-24 15-23 6-13Q0-10-6-13Z',color);
    paint('M-6-13Q-7-19-1-26Q-3-18 2-12ZM5-13Q8-18 2-25Q5-17 1-12Z',accent,null);
    paint('M-7-16Q-10-21-3-24L-7-16','#fff6ae',null);
    paint('M-6-14H6V-12H-6Z','#f4cc60');
    paint('M0-30V-37M-2.4-35H2.4','transparent','#f6d373',1.45);
    paint('M-4 9V2Q-2-2 0 2V9Z','#3c3330','#fee6c2',1.1);
    paint('M3 8V2Q4-1 5 2V7Z','#251c15','#d7bb8d',.8);
    paint('M-7 10L0 12L7 9V11L0 14L-7 12Z','#f6d394',null);
    g.restore();
  };
  tower(0,-4,1.08,'#bb7942','#ffe677');
  tower(-16,6,.78,'#258875','#f3d880');
  tower(16,6,.8,'#2587a4','#fff4d1');
  tower(0,10,.89,'#cb3b22','#ffefbc');
  g.restore();
}
