(() => {
  const scenes = [...document.querySelectorAll('[data-space-label]')];
  const links = [...document.querySelectorAll('.spaceProgress a')];
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    entry.target.classList.toggle('is-visible', entry.isIntersecting);
    if (entry.isIntersecting) {
      const index = scenes.indexOf(entry.target);
      links.forEach((link, i) => {
        link.classList.toggle('active', i === index);
        if (i === index) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }), {threshold: .45});
  scenes.forEach(scene => observer.observe(scene));
  const holder = document.querySelector('.spaceEarth');
  if (!holder) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:false});
  if (!gl) return;
  const vertex = 'attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment = `precision highp float;
    varying vec2 uv;
    uniform sampler2D earth;
    uniform sampler2D clouds;
    uniform float angle;
    const float PI=3.14159265359;
    void main(){
      vec2 p=(uv-.5)*2.;
      float r=length(p);
      if(r>1.02){gl_FragColor=vec4(0.);return;}
      float glow=pow(max(0.,1.-abs(r-.96)/.08),3.)*.42;
      if(r>0.96){gl_FragColor=vec4(.3,.57,.92,glow);return;}
      vec2 xy=p/.96;
      float z=sqrt(max(0.,1.-dot(xy,xy)));
      vec3 n=vec3(xy.x,xy.y,z);
      float ca=cos(angle),sa=sin(angle);
      vec3 q=vec3(ca*n.x+sa*n.z,n.y,-sa*n.x+ca*n.z);
      float longitude=atan(q.x,q.z)/(2.*PI)+.5;
      float latitude=asin(clamp(q.y,-1.,1.))/PI+.5;
      vec3 surface=texture2D(earth,vec2(longitude,latitude)).rgb;
      float cloud=texture2D(clouds,vec2(longitude,latitude)).r;
      surface=mix(surface,vec3(.93,.96,1.),smoothstep(.12,.8,cloud)*.72);
      float light=smoothstep(-.30,.68,dot(n,normalize(vec3(.72,.18,.62))));
      vec3 color=surface*(.10+.88*light)+vec3(.06,.16,.28)*pow(1.-z,3.);
      gl_FragColor=vec4(color,1.);
    }`;
  function shader(type, source) {
    const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  try {
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const vertices=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'p'); gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);
    const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,'earth'),0);
    const cloudTex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,cloudTex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    gl.uniform1i(gl.getUniformLocation(program,'clouds'),1);
    const cloudImage=new Image();
    cloudImage.onload=() => {
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,cloudTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cloudImage);
    };
    cloudImage.src='./assets/earth-clouds-nasa.jpg';
    const image=new Image();
    image.onload=() => {
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      holder.append(canvas);
      holder.classList.add('has-globe');
      const angleLocation=gl.getUniformLocation(program,'angle');
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      let rotation=1.7, last=performance.now(), visible=true, dragging=false, previousX=0, startX=0, startY=0;
      new IntersectionObserver(entries => {visible=entries[0].isIntersecting;}).observe(holder);
      canvas.addEventListener('pointerdown',e => {dragging=true;previousX=e.clientX;startX=e.clientX;startY=e.clientY;canvas.setPointerCapture(e.pointerId);});
      canvas.addEventListener('pointermove',e => {if(dragging){rotation+=(e.clientX-previousX)*.008;previousX=e.clientX;}});
      canvas.addEventListener('pointerup',e => {dragging=false;if(Math.hypot(e.clientX-startX,e.clientY-startY)<6) location.href='./earth.html';});
      canvas.addEventListener('pointercancel',() => {dragging=false;});
      function draw(now) {
        const dt=Math.min(now-last,50);last=now;
        if(visible && document.body.dataset.activeView==='home') {
          const size=Math.min(1200,Math.max(200,Math.round(holder.clientWidth*devicePixelRatio)));
          if(canvas.width!==size){canvas.width=size;canvas.height=size;}
          gl.viewport(0,0,size,size);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
          gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,cloudTex);
          if(!reduced.matches&&!dragging)rotation+=dt*.000025;
          gl.uniform1f(angleLocation,rotation);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    };
    image.src='./assets/earth-map-nasa.png';
  } catch (_) { /* Static NASA image remains available if WebGL is unavailable. */ }
})();
