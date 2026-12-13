// Phone box = TIME MACHINE between 2026 and 1997, plus the police alert.
//
// The idea: in 2026 London is full of data (CCTV, number-plate cameras,
// Snowflake) so the Met can always track you. In 1997 none of that existed:
// warp there and the police LOSE you, and new crashes don't get you wanted.
// Use the phone box (or R) again to come back to 2026.

import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export class TimeWarp {
  /**
   * x, z: where the phone box stands.
   * setPixelRatio(r): makes the renderer draw at a lower/higher resolution.
   * onRetroChange(isRetro): lets the game switch camera etc.
   */
  constructor(scene, x, z, { setPixelRatio, getPixelRatio, onRetroChange }) {
    this.setPixelRatio = setPixelRatio;
    this.getPixelRatio = getPixelRatio;
    this.onRetroChange = onRetroChange;
    this.retro = false;
    this.wanted = null;
    this.position = new THREE.Vector3(x, 0, z);
    this.box = buildPhoneBox();
    this.box.position.copy(this.position);
    scene.add(this.box);

    // HUD bits: police alert, white flash, CRT scanlines.
    this.alert = addDiv('police-alert', '★ POLICE ALERT ★<small>Patrol inbound · Escape at the red phone box</small>');
    this.flash = addDiv('warp-flash', '');
    this.crt = addDiv('crt', '');
    this.siren = null;
    this.onEvent = () => {}; // set by the game: 'police' / 'warp' (for phone haptics)
    this.onLost = () => {}; // set by the game: police lost you (warped to 1997 mid-chase)
  }

  /** Is (pos) close enough to the phone box to use it? */
  near(pos, distance) {
    return Math.hypot(pos.x - this.position.x, pos.z - this.position.z) < distance;
  }

  /** Track the driver who triggered this pursuit. */
  raiseWanted(driver) {
    if (this.wanted) return;
    if (this.retro) return; // 1997: no CCTV, no data - nobody can track you
    this.wanted = driver;
    this.alert.style.display = 'block';
    this.startSiren();
    this.onEvent('police');
  }

  /** Phone box: travel 2026 <-> 1997 (flash). Going to 1997 mid-chase = the police lose you. */
  escape() {
    const toPast = !this.retro;
    this.onEvent('warp');
    this.flashScreen();
    setTimeout(() => this.setRetro(toPast), 200); // swap while the screen is white
    if (toPast && this.wanted) { this.clearWanted(); this.onLost(); }
  }

  clearWanted() {
    this.wanted = null;
    this.alert.style.display = 'none';
    this.stopSiren();
  }

  flashScreen() {
    this.flash.classList.remove('go');
    void this.flash.offsetWidth; // restart the CSS animation
    this.flash.classList.add('go');
  }

  setRetro(on) {
    if (this.retro === on) return;
    this.retro = on;
    document.body.classList.toggle('retro', on);
    if (on) {
      // Draw at ~320 pixels wide, then the browser blows it up with sharp pixels.
      this.normalRatio = this.getPixelRatio();
      this.setPixelRatio(320 / innerWidth);
    } else {
      this.setPixelRatio(this.normalRatio ?? 1);
    }
    this.onRetroChange(on);
  }

  update() {
    // (1997 is now a place you CHOOSE to go to - see escape() - not automatic.)
    // Phone box beam pulses, brighter while the police are after you.
    const beam = this.box.userData.beam;
    beam.visible = new URLSearchParams(location.search).has('legacy');beam.material.opacity=.15;
  }

  // ---- A simple two-tone siren with Web Audio (no sound files needed) ----
  startSiren() {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.04; // quiet!
      osc.type = 'square';
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      let high = false;
      const timer = setInterval(() => { high = !high; osc.frequency.value = high ? 960 : 720; }, 450);
      this.siren = { ctx, timer };
    } catch {
      /* no audio available - that's fine */
    }
  }

  stopSiren() {
    if (!this.siren) return;
    clearInterval(this.siren.timer);
    this.siren.ctx.close();
    this.siren = null;
  }
}

function addDiv(id, html) {
  const d = document.createElement('div');
  d.id = id;
  d.innerHTML = html;
  document.body.appendChild(d);
  return d;
}

// The working kiosk at the Strand spawn keeps the original footprint and
// interaction volume. The opal glass signs and broad centre panes read at distance.
export function buildPhoneBox() {
  const g = new THREE.Group(), frame=[], glazing=[], lettering=[];
  g.name='Strand · enamel telephone kiosk';
  const red=0x99201e, bright=0xc53123, recess=0x681915, bronze=0xb58950;
  const add=(geo,tint,x,y,z,angle=0)=>{
    const color=new THREE.Color(tint),data=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<data.length;i+=3)color.toArray(data,i);
    geo.setAttribute('color',new THREE.BufferAttribute(data,3));
    frame.push(geo.translate(x,y,z).rotateY(angle));
  };
  const box=(w,h,d,...args)=>add(new THREE.BoxGeometry(w,h,d),...args);
  box(1.13,.11,1.13,0x302d29,0,.055,0);
  box(1.09,.045,1.09,recess,0,.135,0);
  box(1.04,.24,1.04,red,0,.273,0);
  box(1.075,.045,1.075,bright,0,.415,0);
  box(1.04,.32,1.04,red,0,2.334,0);
  box(1.105,.052,1.105,bright,0,2.18,0);
  box(1.14,.062,1.14,recess,0,2.497,0);
  box(1.17,.035,1.17,bright,0,2.537,0);
  const cap=new THREE.PlaneGeometry(1.14,1.14,16,16).rotateX(-Math.PI/2);
  const points=cap.attributes.position;
  for(let i=0;i<points.count;i++){
    const u=points.getX(i)/.57,v=points.getZ(i)/.57;
    points.setY(i,.176*(1-u*u)*(1-v*v));
  }
  cap.computeVertexNormals();
  add(cap,red,0,2.552,0);
  for(let side=0;side<4;side++){
    const yaw=side*Math.PI/2;
    const trim=(w,h,d,x,y,z,color=red)=>box(w,h,d,color,x,y,z,yaw);
    trim(.108,2.067,.11,.473,1.25,.473);
    trim(.882,.07,.042,0,2.144,.503,recess);
    trim(.97,.208,.04,0,2.34,.521,recess);
    lettering.push(new THREE.PlaneGeometry(.925,.161).translate(0,2.34,.543).rotateY(yaw));
    for(const sign of [-1,1]){
      trim(.041,1.73,.06,sign*.408,1.294,.512,bright);
      trim(.024,1.7,.035,sign*.224,1.294,.513);
    }
    if(side===2)trim(.84,1.73,.059,0,1.294,.474,0x352c24);
    else glazing.push(new THREE.PlaneGeometry(.82,1.716).translate(0,1.295,.492).rotateY(yaw));
    for(let i=0;i<=8;i++)trim(.79,.022,.042,0,.447+i*.211,.511);
    trim(.775,.159,.024,0,.28,.518,recess);
    trim(.746,.135,.02,0,.28,.532);
    for(let k=-2;k<=2;k++)trim(.019,.067-.015*(Math.abs(k)%2),.028,.023*k,2.466,.529,bronze);
    trim(.116,.011,.03,0,2.434,.53,bronze);
  }
  // Door furniture, inner shelf and equipment behind the glazing.
  box(.023,.19,.027,bronze,.365,1.083,.575);
  for(const y of [.997,1.169])box(.026,.022,.065,bronze,.365,y,.548);
  box(.84,.045,.35,0x574331,0,1.033,-.272);
  box(.37,.62,.232,0x232629,0,1.446,-.314);
  box(.3,.247,.015,0x706e66,0,1.558,-.192);
  box(.068,.35,.08,0x141515,-.184,1.49,-.162);
  const iron=new THREE.Mesh(mergeGeometries(frame),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.43}));
  iron.castShadow=iron.receiveShadow=true;
  const panes=new THREE.Mesh(mergeGeometries(glazing),new THREE.MeshStandardMaterial({
    color:0x43606a,transparent:true,opacity:.53,metalness:.27,roughness:.19,side:THREE.DoubleSide,depthWrite:false}));
  panes.material.forceSinglePass=true;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=88;
  const ink=canvas.getContext('2d');
  ink.fillStyle='#fff1c2';ink.fillRect(0,0,512,88);
  ink.fillStyle='#261e17';ink.textAlign='center';ink.font='bold 68px Georgia, serif';
  ink.fillText('TELEPHONE',256,68,461);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const signs=new THREE.Mesh(mergeGeometries(lettering),new THREE.MeshStandardMaterial({
    map,emissiveMap:map,emissive:0xffd197,emissiveIntensity:.45,roughness:.39}));
  g.add(iron,panes,signs);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 60, 24, 1, true).translate(0, 30, 0),
    new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.3, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  g.add(beam);
  beam.visible=false;
  g.userData.beam = beam;
  return g;
}
