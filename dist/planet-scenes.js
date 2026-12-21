import * as THREE from './vendor/three/three.module.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const assets = {moon:'moon',saturn:'saturn',neptune:'neptune',venus:'venus_atmosphere'};
const loader = new THREE.TextureLoader();
for (const [name, asset] of Object.entries(assets)) {
  const sceneElement = document.getElementById(`space-${name}`);
  const holder = sceneElement?.querySelector('.planetOrb');
  if (!holder) continue;
  try {
    const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38,1,.1,100);
    camera.position.z = 4.4;
    scene.add(new THREE.AmbientLight(0x8e9db1,.48));
    const light = new THREE.DirectionalLight(0xffffff,2.1);light.position.set(-4,3,5);scene.add(light);
    const texture = loader.load(`./assets/planet-${asset}.jpg`);
    texture.colorSpace = THREE.SRGBColorSpace;
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1,64,40),new THREE.MeshStandardMaterial({map:texture,roughness:1}));
    planet.rotation.z = -.1;scene.add(planet);
    if (name === 'saturn') {
      const rings = new THREE.Group();
      for (let i=0;i<30;i++) {
        const inner=1.28+i*.027;
        if (i===18 || i===19) continue;
        const ring=new THREE.Mesh(new THREE.RingGeometry(inner,inner+.025,128),new THREE.MeshBasicMaterial({color:i%3===0?0xb8a98e:0x786d5c,side:THREE.DoubleSide,transparent:true,opacity:.2+(i%5)*.08}));
        rings.add(ring);
      }
      rings.rotation.x = 1.1;rings.rotation.z = -.3;scene.add(rings);
      camera.position.z = 6.8;
    }
    holder.append(renderer.domElement);holder.classList.add('has-planet');
    let visible = false, last = 0;
    new IntersectionObserver(entries => {visible=entries[0].isIntersecting;}).observe(sceneElement);
    function draw(now) {
      if (visible && document.body.dataset.activeView === 'home') {
        const size=Math.max(100,Math.round(holder.clientWidth));
        if (renderer.domElement.clientWidth !== size || renderer.domElement.clientHeight !== size) renderer.setSize(size,size,false);
        const relative=(sceneElement.getBoundingClientRect().top + sceneElement.offsetHeight/2 - innerHeight/2)/innerHeight;
        const base=name==='saturn'?6.8:4.4;
        camera.position.z=base+Math.min(1.4,Math.abs(relative)*1.1);
        camera.position.y=Math.max(-.3,Math.min(.3,relative*.3));camera.lookAt(0,0,0);
        if (!reduced.matches && last) planet.rotation.y += Math.min(now-last,50)*.00012;
        renderer.render(scene,camera);
      }
      last=now;requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  } catch (_) { /* CSS planet remains visible if WebGL is unavailable. */ }
}
