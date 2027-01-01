import { prizeStatus, HANTA_FEET } from '../logic/hanta.js';
import { titleStyle } from './ui.js';

const DARK=0x110e21, GOLD=0xffda7d;
const ink={u:[0x55ffdb,0x075851,'#a3ffdf'],e:[0xff85c0,0x711e55,'#ffc3e3']};

// A crest stays on the contested ground even in a dense melee. The strip
// beside the timer shows the actual effect, including feather immunity.
export class PrizeMark {
  constructor(sc) {
    this.base=sc.add.graphics().setDepth(65+HANTA_FEET.prize);
    this.flag=sc.add.graphics().setDepth(1530);
    this.plate=sc.add.graphics().setDepth(1805);
    this.label=sc.add.text(807,24,'',titleStyle(22,'#fff',{stroke:'#100b21',strokeThickness:4}))
      .setOrigin(.5).setDepth(1806).setVisible(false);
  }
  update(s,t,visible) {
    const status=visible && prizeStatus(s);
    const {base,flag,plate,label}=this;
    if (!status) {
      if (label.visible) { base.clear(); flag.clear(); plate.clear(); label.setVisible(false); }
      return;
    }
    const {side,seconds,remaining}=status, ours=side==='u', [light,deep,text]=ink[side];
    const caption=(ours?'우리 점령':'적 점령')+(seconds?' · '+(ours?'적':'아군')+' 감속 '+seconds+'초':'');
    if (label.text!==caption) label.setText(caption).setScale(Math.min(1,218/label.width)).setColor(text);
    label.setVisible(true);
    const w=Math.round(label.displayWidth/2)+12,x=label.x-w;
    plate.clear().fillStyle(DARK,.96).fillRoundedRect(x,5,w*2,40,9)
      .lineStyle(2,light,.95).strokeRoundedRect(x,5,w*2,40,9);
    if (remaining) plate.fillStyle(light,1).fillRect(x+4,40,(w*2-8)*remaining,4);
    const cx=640,y=HANTA_FEET.prize, pulse=.5+.5*Math.sin(t*5);
    base.clear().fillStyle(deep,.35).fillEllipse(cx,y,210,68)
      .lineStyle(5,light,.5+.38*pulse).strokeEllipse(cx,y,210,68)
      .lineStyle(2,GOLD,.84).strokeEllipse(cx,y,192,58);
    const cy=y-127+Math.round(3*Math.sin(t*3));
    flag.clear().fillStyle(DARK,.95).fillRect(cx-4,cy+12,8,22)
      .fillStyle(GOLD,1).fillRect(cx-1,cy+12,3,20);
    const diamond=(r,color)=>flag.fillStyle(color,1).fillTriangle(cx-r,cy,cx,cy-r,cx+r,cy)
      .fillTriangle(cx-r,cy,cx,cy+r,cx+r,cy);
    diamond(21,DARK); diamond(18,GOLD); diamond(15,deep);
    if (ours) flag.fillStyle(light,1).fillRect(cx-8,cy-3,16,6).fillRect(cx-3,cy-8,6,16);
    else flag.fillStyle(light,1).fillRect(cx-8,cy-3,16,6);
    if (seconds) for (const d of [-1,1]) {
      const z=cx+d*(26+Math.round(3*pulse));
      flag.fillStyle(light,.9).fillTriangle(z,cy+3,z+19*d,cy-9,z+7*d,cy+9);
    }
  }
}
