import * as THREE from './vendor/three/three.module.js';

// Approximate solar declination and subsolar longitude from the current UTC time.
export function solarCoordinates(date = new Date()) {
  const start=Date.UTC(date.getUTCFullYear(),0,0), day=(date.getTime()-start)/86400000;
  const declination=23.44*Math.sin(2*Math.PI*(284+day)/365.2422)*Math.PI/180;
  const hours=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
  return {declination, longitude:(180-hours*15)*Math.PI/180};
}
export function createEarthMaterial(maxTextureSize = 4096) {
  const loader=new THREE.TextureLoader();
  const day=loader.load(maxTextureSize>=8192 && innerWidth>=1024?'./assets/earth-day-8k-nasa.jpg':'./assets/earth-map-nasa.png');day.colorSpace=THREE.SRGBColorSpace;
  const night=loader.load('./assets/earth-night-nasa.jpg');night.colorSpace=THREE.SRGBColorSpace;
  const ocean=loader.load('./assets/earth-ocean-mask.png');
  const uniforms={dayMap:{value:day},nightMap:{value:night},oceanMap:{value:ocean},sunLongitude:{value:0},sunDeclination:{value:0},sunDirection:{value:new THREE.Vector3(1,0,0)},overviewMix:{value:0}};
  function update(){const sun=solarCoordinates();uniforms.sunLongitude.value=sun.longitude;uniforms.sunDeclination.value=sun.declination;}
  update();setInterval(update,60000);
  return new THREE.ShaderMaterial({uniforms,vertexShader:`uniform float sunLongitude;uniform float sunDeclination;varying vec2 vUv;varying vec3 worldNormal;varying vec3 worldPosition;varying vec3 geographicSun;void main(){vUv=uv;worldNormal=normalize(mat3(modelMatrix)*normal);worldPosition=(modelMatrix*vec4(position,1.)).xyz;vec3 localSun=vec3(cos(sunDeclination)*cos(sunLongitude),sin(sunDeclination),-cos(sunDeclination)*sin(sunLongitude));geographicSun=normalize(mat3(modelMatrix)*localSun);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D dayMap; uniform sampler2D nightMap; uniform sampler2D oceanMap; uniform float sunLongitude; uniform float sunDeclination; uniform vec3 sunDirection; uniform float overviewMix; varying vec2 vUv; varying vec3 worldNormal;varying vec3 worldPosition;varying vec3 geographicSun;
      void main(){float lon=(vUv.x-.5)*6.283185307;float lat=(vUv.y-.5)*3.141592654;
      float solar=sin(lat)*sin(sunDeclination)+cos(lat)*cos(sunDeclination)*cos(lon-sunLongitude);
      solar=mix(solar,dot(normalize(worldNormal),normalize(sunDirection)),overviewMix);float daylight=smoothstep(-.10,.18,solar);vec3 day=texture2D(dayMap,vUv).rgb;vec3 night=texture2D(nightMap,vUv).rgb;
      vec3 halo=(texture2D(nightMap,vUv+vec2(.0005,0.)).rgb+texture2D(nightMap,vUv-vec2(.0005,0.)).rgb+texture2D(nightMap,vUv+vec2(0.,.0005)).rgb+texture2D(nightMap,vUv-vec2(0.,.0005)).rgb)*.1;
      vec3 color=mix(night*1.4+halo*.25,day*(.62+.38*max(solar,0.0)),daylight);vec3 lightDirection=normalize(mix(geographicSun,normalize(sunDirection),overviewMix));vec3 viewDirection=normalize(cameraPosition-worldPosition);vec3 halfDirection=normalize(lightDirection+viewDirection);float glint=pow(max(dot(normalize(worldNormal),halfDirection),0.),240.)*texture2D(oceanMap,vUv).r*daylight*.3;color+=vec3(.8,.88,1.)*glint;gl_FragColor=vec4(color,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}
