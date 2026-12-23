import { phoneLayout } from '../logic/reading.js';
import { fitLine } from './readingUi.js';
import { button, tab, style, titleStyle, panel, dimmer, hideTip, speciesImage } from './ui.js';
import { TYPE, TXT, PAL } from './tokens.js';
import { currentTopic, guideStatus, topics, sections } from '../logic/systemGuide.js';
import { buildData } from '../logic/data.js';
import { gcfg } from '../logic/gauntlet.js';
import { openGuideHelp } from './guideUi.js';

// Put the trigger in the originating scene so its own menus cover it normally.
export function helpButton(sc, x, y, topic, options = {}) {
  const { width = 132, height = 44, label = '?  게임 안내', depth = 10, unit } = options;
  return button(sc, x, y, width, height, label, () => {
    const overlay = sc.scene.get('HomeOverlay');
    showSystemGuide(overlay, sc, topic, unit);
  }, { depth, variant:'jade', size:TYPE.label });
}

const art = ['dog','rabbit','fox','tiger','crow','wolf'];
const previewPages = { food:0, spirit:1, chimera:3, retry:2 };

// The guide lives above the game. A pause that belonged to the pause menu
// must still be in effect when the user returns to it.
export function showSystemGuide(overlay, source, topic, unit) {
  if (overlay.guide || overlay.ask || source.live || source.leaving) return;
  const phone = phoneLayout();
  const key = source.scene.key;
  const battle = key === 'Gauntlet';
  const s = battle ? source.state : null;
  const initial = topic ?? currentTopic(s,source.rewardActive);
  const data = source.D ?? source.data2 ?? buildData(source.registry.get('raw'));
  const context = { s, data, unit, save:source.registry.get('save'), tutorial:source.tut, config:battle ? gcfg(data) : null };
  const preview = battle && !topic && s.phase === 'regroup' && !source.modalOpen && !source.forgeOpen && !source.rewardActive;
  const ownPause = overlay.scene.isActive(key);
  if (!ownPause && !overlay.scene.isPaused(key)) return;

  const items = [];
  const put = o => { items.push(o); return o; };
  const clear = () => items.splice(0).forEach(o => o.destroy());
  const close = () => {
    if (overlay.guide?.close !== close) return;
    clear();
    overlay.guide = null;
    source.events.off('shutdown', close);
    overlay.events.off('shutdown', close);
    if (ownPause && overlay.scene.isPaused(key)) overlay.scene.resume(key);
  };
  const label = (x,y,msg,size,color,center=false) =>
    put(overlay.add.text(x,y,msg,titleStyle(size,color)).setOrigin(center ? .5 : 0,.5).setDepth(106));
  const paragraph = (x,y,msg,size,width,height,color) => {
    const t = put(overlay.add.text(x,y,msg,style(size,color,{
      wordWrap:{width,useAdvancedWrap:true}, lineSpacing:5,
    })).setOrigin(0,.5).setDepth(106));
    t.setScale(Math.min(1,width/t.width,height/t.height));
  };
  const action = (x,y,w,h,msg,fn,variant='secondary') =>
    put(button(overlay,x,y,w,h,msg,fn,{depth:108,size:TYPE.h3,variant}));
  // Wait for release before exposing the old scene to avoid a stray tap
  // on an animal, reward or map tile underneath the close button.
  const onRelease = (x,y,w,msg,fn,variant) => {
    let pointer;
    const b = action(x,y,w,phone ? 68 : 48,msg,()=>{},variant);
    b.zone.on('pointerdown', p => { pointer=p; });
    b.zone.on('pointerup', (p,_x,_y,ev) => {
      if (pointer !== p) return;
      ev.stopPropagation();
      fn();
    });
    b.zone.on('pointerout', () => { pointer=null; });
  };

  function draw(id) {
    clear();
    overlay.guide.topic = id;
    const group = sections.findIndex(([,ids]) => ids.includes(id));
    const [,heading,steps,tip,related] = topics[id];
    const status = guideStatus(id,context);
    put(dimmer(overlay,100,.85));
    put(panel(overlay,33,16,1214,683,{depth:101,tone:'dark',alpha:1}));
    const animal = speciesImage(overlay,art[group],group===2 ? 'spirit' : 'adult',93,62,68);
    if (animal) put(animal.setDepth(105));
    label(144,61,'게임 안내',TYPE.h1,TXT.title);
    if (s?.phase === 'fight') label(324,62,'전투 일시 정지 중',TYPE.h3,TXT.info);
    if (id !== initial) action(913,61,240,46,'‹  '+topics[initial][0],()=>draw(initial),'ghost');
    onRelease(1145,61,145,'닫기  ×',close,'secondary');
    sections.forEach(([name,ids],i)=>{
      put(tab(overlay,154+i*194,136,184,55,name,group===i,()=>draw(ids[0]),{depth:103,size:TYPE.h2}));
    });
    const rowHeight = 492 / sections[group][1].length;
    sections[group][1].forEach((key,i)=>{
      const selected = key===id;
      action(207,176+(i+.5)*rowHeight,285,rowHeight-13,topics[key][0]+(selected?'  ›':''),()=>draw(key),selected?'jade':'ghost');
    });
    put(panel(overlay,369,180,850,490,{depth:102,plain:true,alpha:1}));
    fitLine(label(404,228,heading,TYPE.h1,TXT.title),528);
    steps.forEach((step,i)=>{
      const y=phone ? 306+i*93 : 309+i*88;
      put(overlay.add.circle(427,y,21,PAL.s0).setDepth(105));
      label(427,y,String(i+1),TYPE.h2,TXT.gold,true);
      paragraph(468,y,step,phone ? 32 : TYPE.h3,709,phone ? 86 : 78,TXT.main);
    });
    put(panel(overlay,392,543,805,103,{depth:104,tone:'dark',plain:true,stroke:status?PAL.info:PAL.rim}));
    label(420,594,status?'현재 상태':'도움말',phone ? 24 : TYPE.h3,status?TXT.info:TXT.gold);
    paragraph(535,594,status||tip,phone ? 28 : TYPE.h3,633,90,TXT.sub);
    action(1072,229,240,46,topics[related][0]+'  ›',()=>draw(related),'ghost');
    if (preview && Object.hasOwn(previewPages,id)) {
      onRelease(650,61,225,'그림으로 보기',()=>{ close(); openGuideHelp(source,previewPages[id]); },'jade');
    }
  }

  hideTip(source);
  hideTip(overlay);
  overlay.guide = {close};
  source.events.once('shutdown',close);
  overlay.events.once('shutdown',close);
  if (ownPause) overlay.scene.pause(key);
  try { draw(initial); } catch (err) { close(); throw err; }
}
