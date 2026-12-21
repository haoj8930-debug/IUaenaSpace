(() => {
  const root=document.querySelector('.voyage'), intro=root.querySelector('.voyageIntro'),filmSkip=root.querySelector('.voyageFilmSkip');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || !window.Cesium || document.body.dataset.activeView!=='home') return;
  let viewer, finished=false, sceneComplete=false;const timers=[];
  function finish(){if(finished)return;finished=true;timers.forEach(clearTimeout);root.voyageSetStage?.(0);root.classList.remove('is-intro','is-loading');filmSkip.hidden=true;intro.hidden=true;if(viewer&&!viewer.isDestroyed())viewer.destroy();root.voyageReveal?.();}
  function beginPlanetFlight(){
    if(finished||sceneComplete)return;sceneComplete=true;root.classList.remove('is-loading');intro.classList.add('is-fading-map');filmSkip.hidden=false;
    timers.push(setTimeout(()=>intro.classList.add('is-finished'),350));
    timers.push(setTimeout(()=>{if(viewer&&!viewer.isDestroyed())viewer.destroy();intro.hidden=true},1050));
    const sequence=[0,1,6,7,2,8,3,9,0];
    sequence.forEach((stage,index)=>timers.push(setTimeout(()=>root.voyageSetStage?.(stage),index*1350)));
    timers.push(setTimeout(finish,sequence.length*1350));
  }
  try {
    intro.hidden=false;root.classList.add('is-intro','is-loading');
    viewer=new Cesium.Viewer(root.querySelector('.voyageIntroMap'),{baseLayer:false,animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,skyBox:false});
    if(window.createEarthTerrain)viewer.terrainProvider=window.createEarthTerrain();
    viewer.scene.screenSpaceCameraController.enableInputs=false;viewer.scene.globe.enableLighting=true;
    Cesium.SingleTileImageryProvider.fromUrl('./assets/earth-map-nasa.png').then(provider=>{if(viewer&&!viewer.isDestroyed())viewer.imageryLayers.addImageryProvider(provider,0)}).catch(()=>{});
    const satellite=new Cesium.UrlTemplateImageryProvider({url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maximumLevel:18,credit:'Esri, Maxar, Earthstar Geographics, and the GIS User Community'});viewer.imageryLayers.addImageryProvider(satellite);
    // EDAM's public business address: 477 Baekjegobun-ro, Songpa-gu, Seoul.
    const edamLongitude=127.11365,edamLatitude=37.51319;
    if(Array.isArray(window.IU_EDAM_BUILDINGS)){
      const buildings=[];
      for(const [height,coordinates] of window.IU_EDAM_BUILDINGS){
        buildings.push(viewer.entities.add({polygon:{hierarchy:Cesium.Cartesian3.fromDegreesArray(coordinates),height:0,heightReference:Cesium.HeightReference.RELATIVE_TO_GROUND,extrudedHeight:height,extrudedHeightReference:Cesium.HeightReference.RELATIVE_TO_GROUND,material:Cesium.Color.fromCssColorString('#aaa8a1').withAlpha(.18),outline:false}}));
      }
      let wasVisible=true;viewer.scene.preRender.addEventListener(()=>{const visible=viewer.camera.positionCartographic.height<7000;if(visible!==wasVisible){for(const building of buildings)building.show=visible;wasVisible=visible;}});
    }
    viewer.camera.setView({destination:Cesium.Cartesian3.fromDegrees(edamLongitude,edamLatitude,900)});
    let flightStarted=false,sawTiles=false,tilesReady=false,satelliteReady=false;
    function startFlight(){if(finished||sceneComplete||flightStarted||!satelliteReady)return;flightStarted=true;root.classList.remove('is-loading');intro.classList.add('is-loaded');timers.push(setTimeout(()=>{if(finished)return;viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(edamLongitude,edamLatitude,24000000),duration:7,complete:beginPlanetFlight,cancel:()=>{if(!sceneComplete)finish();}});timers.push(setTimeout(beginPlanetFlight,11000));},1500));}
    viewer.scene.globe.tileLoadProgressEvent.addEventListener(count=>{if(count>0){sawTiles=true;tilesReady=false;}else if(sawTiles){tilesReady=true;if(satelliteReady)startFlight();}});
    const z=17,n=2**z,latitude=Cesium.Math.toRadians(edamLatitude),tileX=Math.floor((edamLongitude+180)/360*n),tileY=Math.floor((1-Math.asinh(Math.tan(latitude))/Math.PI)/2*n);
    Promise.resolve(satellite.requestImage(tileX,tileY,z)).then(image=>{if(image){satelliteReady=true;if(tilesReady)startFlight();}}).catch(()=>{});
    timers.push(setTimeout(()=>{if(flightStarted||finished)return;if(satelliteReady&&tilesReady)startFlight();else beginPlanetFlight();},8000));
    root.querySelector('.voyageSkip').addEventListener('click',finish,{once:true});
    filmSkip.addEventListener('click',finish,{once:true});
  }catch(error){console.warn('Opening scene unavailable',error);finish();}
})();
