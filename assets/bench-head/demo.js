// Bench Head interactive preview for the homepage (#bench-head).
(function(){
async function initializeBenchHead(THREE) {

    const root = document.getElementById('b42-demo-simulator');
    const stage = root.querySelector('#bh-stage');
    const status = root.querySelector('#bh-status');
    const loading = root.querySelector('#bh-load');
    const controls = { pan: root.querySelector('#bh-pan'), tilt: root.querySelector('#bh-tilt'), swivel: root.querySelector('#bh-swivel'), eyeTilt: root.querySelector('#bh-eye-tilt') };
    const outputs = { pan: root.querySelector('#bh-pan-value'), tilt: root.querySelector('#bh-tilt-value'), swivel: root.querySelector('#bh-swivel-value'), eyeTilt: root.querySelector('#bh-eye-tilt-value') };
    const helloButton = root.querySelector('#bh-hello');
    const dryerButton = root.querySelector('#bh-dryer');
    const helloAudio = root.querySelector('#bh-hello-audio');
    const chimeAudio = root.querySelector('#bh-chime-audio');
    const audioEnabled = root.querySelector('#bh-audio-enabled');
    const payload = window.BENCH_HEAD_GEOMETRY;
    const limits = { pan: 60, tilt: 20, swivel: 43, eyeTilt: 18 };
    const labels = { pan: 'head pan', tilt: 'head tilt', swivel: 'eye swivel', eyeTilt: 'eye up/down' };
    const state = { pan: 0, tilt: 0, swivel: 0, eyeTilt: 0 };
    const rad = Math.PI / 180;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer, scene, camera, panGroup, tiltGroup, eyePitch, leftEye, rightEye, eyeMaterial;
    let animation = null, frameId = 0;
    function stopPreview() {
      animation = null;
      if(frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      helloAudio.pause(); chimeAudio.pause();
      if(eyeMaterial) eyeMaterial.emissiveIntensity = .8;
    }
    function paint() {
      for(const key of Object.keys(state)) { controls[key].value = Math.round(state[key]); outputs[key].textContent = Math.round(state[key]) + '°'; }
      if(!renderer) return;
      panGroup.rotation.z = state.pan * rad;
      tiltGroup.rotation.x = state.tilt * rad;
      eyePitch.rotation.x = state.eyeTilt * rad;
      leftEye.rotation.z = rightEye.rotation.z = state.swivel * 25 / 43 * rad;
      renderer.render(scene,camera);
    }
    function interpolate(keys,t) {
      let a=keys[0],b=keys[keys.length-1];
      for(let i=1;i<keys.length;i++) if(t<=keys[i].t){a=keys[i-1];b=keys[i];break;}
      const x=THREE.MathUtils.clamp((t-a.t)/Math.max(.001,b.t-a.t),0,1);
      const eased=x*x*(3-2*x);
      for(const k of Object.keys(state))state[k]=(a[k]||0)+((b[k]||0)-(a[k]||0))*eased;
    }
    function tick(now) {
      if(!animation)return;
      const t=(now-animation.start)/1000;
      interpolate(animation.keys,t);
      eyeMaterial.emissiveIntensity=.65+.28*(.5+.5*Math.sin(t*16));
      paint();
      if(t<animation.duration) frameId=requestAnimationFrame(tick);
      else {const mode=animation.mode;animation=null;frameId=0;eyeMaterial.emissiveIntensity=.8;paint();status.textContent=mode==='dryer'?'Preview complete: dryer event → announcement and movement.':'Preview complete: phone command → recorded greeting and movement.';}
    }
    function run(mode) {
      stopPreview();
      const audio=mode==='hello'?helloAudio:chimeAudio;
      status.textContent=mode==='hello'?'Simulated phone tap: Bench Head says hello.':'Simulated Home Assistant event: dryer cycle complete. Bench Head: “The dryer is done. Your towels are warm. They will not stay that way.”';
      if(audioEnabled.checked){audio.currentTime=0;audio.play().catch(()=>{status.textContent=mode==='hello'?'Greeting audio could not play here; the motion preview continues.':'Dryer event preview. Bench Head: “The dryer is done. Your towels are warm. They will not stay that way.”';});}
      const keys=mode==='hello' ? [
        {t:0,...state},{t:.7,pan:0,tilt:0,swivel:-25,eyeTilt:0},{t:1.6,pan:0,tilt:0,swivel:25,eyeTilt:0},
        {t:3,pan:-25,tilt:0,swivel:0,eyeTilt:0},{t:4.8,pan:25,tilt:0,swivel:0,eyeTilt:0},
        {t:6,pan:0,tilt:10,swivel:0,eyeTilt:10},{t:7.2,pan:0,tilt:-8,swivel:0,eyeTilt:-10},{t:8.4,pan:0,tilt:0,swivel:0,eyeTilt:0}
      ] : [
        {t:0,...state},{t:.35,pan:0,tilt:10,swivel:0,eyeTilt:10},{t:1.1,pan:-22,tilt:6,swivel:-18,eyeTilt:4},
        {t:2.79,pan:-10,tilt:2,swivel:-6,eyeTilt:0},{t:4.02,pan:16,tilt:-4,swivel:14,eyeTilt:-4},
        {t:5.26,pan:0,tilt:5,swivel:0,eyeTilt:4},{t:6.19,pan:0,tilt:0,swivel:0,eyeTilt:0}
      ];
      if(reduced){Object.keys(state).forEach(k=>state[k]=0);paint();return;}
      animation={mode,keys,duration:keys[keys.length-1].t,start:performance.now()};
      frameId=requestAnimationFrame(tick);
    }
    Object.keys(controls).forEach(key=>{
      controls[key].disabled=true;
      controls[key].addEventListener('input',()=>{stopPreview();state[key]=Number(controls[key].value);status.textContent='Simulated '+labels[key]+': '+state[key]+'°.';paint();});
    });
    helloButton.addEventListener('click',()=>run('hello'));
    dryerButton.addEventListener('click',()=>run('dryer'));
    audioEnabled.addEventListener('change',()=>{if(!audioEnabled.checked){helloAudio.pause();chimeAudio.pause();}});
    try {
      renderer=new THREE.WebGLRenderer({canvas:root.querySelector('#bh-canvas'),alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.25;
      scene=new THREE.Scene();
      camera=new THREE.PerspectiveCamera(34,1,1,3000);
      camera.up.set(0,0,1);camera.position.set(255,560,310);camera.lookAt(0,-5,130);
      scene.add(new THREE.HemisphereLight(0xe9f2ff,0x7f8792,2.7));
      const key=new THREE.DirectionalLight(0xffffff,3.3);key.position.set(150,250,500);scene.add(key);
      const fill=new THREE.DirectionalLight(0xb9d3ff,2.1);fill.position.set(-260,-120,260);scene.add(fill);
      const css=getComputedStyle(root);
      const color=name=>new THREE.Color(css.getPropertyValue('--bh-'+name).trim());
      const materials={
        print:new THREE.MeshStandardMaterial({color:color('plastic'),roughness:.72,metalness:.05,flatShading:true}),
        servo:new THREE.MeshStandardMaterial({color:color('servo'),roughness:.48}),
        metal:new THREE.MeshStandardMaterial({color:color('metal'),roughness:.35,metalness:.7}),
        pcb:new THREE.MeshStandardMaterial({color:color('pcb'),roughness:.6}),
        conn:new THREE.MeshStandardMaterial({color:color('connectors'),roughness:.7}),
        spk:new THREE.MeshStandardMaterial({color:color('speaker'),roughness:.9}),
        lens:new THREE.MeshPhongMaterial({color:color('eye'),transparent:true,opacity:.24,shininess:85,depthWrite:false}),
        led:new THREE.MeshStandardMaterial({color:color('eye'),emissive:color('eye'),emissiveIntensity:.8,roughness:.4})
      };
      eyeMaterial=materials.led;
      const pivots={pan:[0,-40,94],tilt:[0,-40,154],eye:[0,-6,208],left:[-32,-6,208],right:[32,-6,208]};
      panGroup=new THREE.Group();panGroup.position.fromArray(pivots.pan);scene.add(panGroup);
      tiltGroup=new THREE.Group();tiltGroup.position.set(0,0,60);panGroup.add(tiltGroup);
      eyePitch=new THREE.Group();eyePitch.position.set(0,34,54);tiltGroup.add(eyePitch);
      leftEye=new THREE.Group();leftEye.position.set(-32,0,0);eyePitch.add(leftEye);
      rightEye=new THREE.Group();rightEye.position.set(32,0,0);eyePitch.add(rightEye);
      const panNames=new Set(['print_neck','servo_tilt','print_spacer','metal_bolt']);
      const tiltNames=new Set(['print_head','servo_rock','metal_bearing']);
      const eyeNames=new Set(['print_goggle','servo_swivel','print_tiebar']);
      const compressed=Uint8Array.from(atob(payload.gzip),c=>c.charCodeAt(0));
      const buffer=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const data=new DataView(buffer);
      for(const part of payload.parts){
        let parent=scene,pivot=[0,0,0];
        if(panNames.has(part.name)){parent=panGroup;pivot=pivots.pan;}
        else if(tiltNames.has(part.name)){parent=tiltGroup;pivot=pivots.tilt;}
        else if(eyeNames.has(part.name)){parent=eyePitch;pivot=pivots.eye;}
        else if(/(?:cupL|lens_L|led_L)$/.test(part.name)){parent=leftEye;pivot=pivots.left;}
        else if(/(?:cupR|lens_R|led_R)$/.test(part.name)){parent=rightEye;pivot=pivots.right;}
        const positions=new Float32Array(part.vertices*3);
        for(let i=0;i<positions.length;i++)positions[i]=data.getInt16(part.offset+i*2,true)*payload.scale-pivot[i%3];
        const indices=new Uint16Array(part.indices);
        for(let i=0;i<indices.length;i++)indices[i]=data.getUint16(part.offset+part.vertices*6+i*2,true);
        const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(new THREE.BufferAttribute(indices,1));geometry.computeVertexNormals();
        const material=materials[part.name.split('_')[0]]||materials.print;
        const mesh=new THREE.Mesh(geometry,material);mesh.name=part.name;parent.add(mesh);
      }
      function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();paint();}
      new ResizeObserver(resize).observe(stage);
      resize();paint();
      helloButton.disabled=false;dryerButton.disabled=false;
      Object.values(controls).forEach(control=>{control.disabled=false;});
      loading.textContent='Original Bench Head CAD';
      root.dataset.ready='true';
    } catch(error) {loading.textContent='Preview could not load';status.textContent='The 3D preview is unavailable in this browser.';root.dataset.ready='error';console.error('Bench Head preview:',error);}
  
    }


    // The 3D model (~680 KB) and Three.js load only when a visitor asks for the preview.
    function loadGeometry(){
      if(window.BENCH_HEAD_GEOMETRY)return Promise.resolve();
      return new Promise((ok,fail)=>{const s=document.createElement('script');s.src='assets/bench-head/geometry.js';s.onload=ok;s.onerror=()=>fail(new Error('geometry'));document.head.appendChild(s);});
    }
    const launch=document.getElementById('load-demo');
    const mount=document.getElementById('demo-mount');
    const message=document.getElementById('page-status');
    launch.addEventListener('click',async()=>{
      launch.disabled=true;
      launch.setAttribute('aria-expanded','true');
      mount.hidden=false;
      message.textContent='Loading the interactive preview…';
      try {
        const [THREE] = await Promise.all([import('https://esm.sh/three@0.170.0'), loadGeometry()]);
        await initializeBenchHead(THREE);
        if(document.getElementById('b42-demo-simulator').dataset.ready!=='true')throw new Error('Preview unavailable');
        launch.hidden=true;
        message.textContent='';
        /*keep place*/(()=>{})({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      }catch(error){
        message.textContent='The 3D preview needs an internet connection and a WebGL-capable browser. Please reconnect and reload this page to try again.';
        launch.hidden=true;
      }
    });
})();
