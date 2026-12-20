import * as THREE from './vendor/three/three.module.js';
import {OrbitControls} from './vendor/three/OrbitControls.js';
import {createEarthMaterial} from './earth-material.js';

const holder=document.getElementById('earthMap'), list=document.getElementById('places');
const places=window.IU_EARTH_PLACES;
try {
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(42,1,.1,100);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); renderer.outputColorSpace=THREE.SRGBColorSpace;
  holder.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  camera.position.set(0,1.1,4.5);controls.enableDamping=true;controls.minDistance=2.2;controls.maxDistance=9;
  controls.enablePan=false;controls.update();
  scene.add(new THREE.AmbientLight(0xacc6e2,1.35));
  const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(5,3,5);scene.add(light);
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(1.5,96,64),createEarthMaterial());scene.add(sphere);
  const haze=new THREE.Mesh(new THREE.SphereGeometry(1.53,64,48),new THREE.MeshBasicMaterial({color:0x69b7fb,transparent:true,opacity:.09,side:THREE.BackSide}));scene.add(haze);
  const geometry=new THREE.BufferGeometry(), stars=[];
  for(let i=0;i<1400;i++){const r=30+Math.random()*40, theta=Math.random()*Math.PI*2, y=Math.random()*2-1, q=Math.sqrt(1-y*y);stars.push(r*q*Math.cos(theta),r*y,r*q*Math.sin(theta));}
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));scene.add(new THREE.Points(geometry,new THREE.PointsMaterial({color:0xd4e8ff,size:.06,sizeAttenuation:true})));
  const pins=[],raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
  const info=document.createElement('div');info.className='earthInfo';info.hidden=true;holder.append(info);
  function choose(index, move=true) {
    const [city,lat,lng,detail,source]=places[index];
    [...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    info.replaceChildren();const close=document.createElement('button');close.type='button';close.className='earthInfoClose';close.textContent='×';close.setAttribute('aria-label','关闭地点详情');close.onclick=()=>{info.hidden=true};
    const title=document.createElement('strong');title.textContent=city;const text=document.createElement('p');text.textContent=detail;
    const link=document.createElement('a');link.href=source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='查看资料来源 ↗';info.append(close,title,text,link);info.hidden=false;
    pins.forEach((p,i)=>p.material.color.set(i===index?0xffffff:0xd798f4));
    if(move){const direction=pins[index].position.clone().normalize();camera.position.copy(direction.multiplyScalar(Math.max(3.5,camera.position.length())));controls.update();}
  }
  places.forEach(([city,lat,lng,detail],i)=>{
    const phi=THREE.MathUtils.degToRad(90-lat),theta=THREE.MathUtils.degToRad(lng+180);
    const pin=new THREE.Mesh(new THREE.SphereGeometry(.025,12,8),new THREE.MeshBasicMaterial({color:0xd798f4}));
    pin.position.set(-1.52*Math.sin(phi)*Math.cos(theta),1.52*Math.cos(phi),1.52*Math.sin(phi)*Math.sin(theta));pin.userData.index=i;scene.add(pin);pins.push(pin);
    const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed','false');
    const title=document.createElement('strong');title.textContent=city;const subtitle=document.createElement('small');subtitle.textContent=detail;button.append(title,subtitle);button.onclick=()=>choose(i);list.append(button);
  });
  let down=null;
  renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([sphere,...pins]);if(hits[0]?.object.userData.index!==undefined)choose(hits[0].object.userData.index,false);});
  function resize(){const w=holder.clientWidth,h=holder.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(holder);resize();
  function draw(){controls.update();renderer.render(scene,camera);requestAnimationFrame(draw)}draw();
} catch(error) {holder.textContent='浏览器无法显示三维地球，请启用 WebGL 后重试。'; console.error(error);}
