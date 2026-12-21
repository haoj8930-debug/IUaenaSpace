(async () => {
  const holder=document.getElementById('earthMap'),list=document.getElementById('places');
  const panel=document.getElementById('earthPlaces'),toggle=document.querySelector('.earthPlacesToggle');
  const search=document.getElementById('placesSearch'),count=document.getElementById('placesCount');
  function filterPlaces(){const query=search.value.trim().toLocaleLowerCase();let visible=0;for(const button of list.children){const match=button.textContent.toLocaleLowerCase().includes(query);button.hidden=!match;if(match)visible++;}count.textContent=`${visible} 条活动记录${query?'符合搜索':''}`;}
  search.addEventListener('input',filterPlaces);
  function setPanel(open){panel.classList.toggle('is-open',open);panel.inert=!open;toggle.setAttribute('aria-expanded',String(open));}
  toggle.addEventListener('click',()=>setPanel(!panel.classList.contains('is-open')));
  const loading=document.createElement('div');loading.className='earthLoading';loading.textContent='正在加载地球影像';holder.append(loading);
  const info=document.createElement('div');info.className='earthInfo';info.hidden=true;holder.append(info);
  let viewer;
  try {
    viewer=new Cesium.Viewer(holder,{baseLayer:false,animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,skyBox:false,shouldAnimate:true});
    viewer.terrainProvider=window.createEarthTerrain();
    const globe=viewer.scene.globe;globe.enableLighting=true;globe.maximumScreenSpaceError=1.5;
    let sawTiles=false;globe.tileLoadProgressEvent.addEventListener(count=>{if(count>0)sawTiles=true;if(sawTiles&&count===0)loading.classList.add('is-ready');});
    setTimeout(()=>loading.classList.add('is-ready'),6000);
    viewer.scene.screenSpaceCameraController.minimumZoomDistance=100;
    viewer.scene.screenSpaceCameraController.maximumZoomDistance=16000000;
    viewer.camera.cancelFlight();
    viewer.camera.setView({destination:Cesium.Cartesian3.fromDegrees(112,25,12000000),orientation:{heading:0,pitch:-Math.PI/2,roll:0}});
    const fallback=await Cesium.SingleTileImageryProvider.fromUrl('./assets/earth-map-nasa.png');viewer.imageryLayers.addImageryProvider(fallback);
    const satellite=new Cesium.UrlTemplateImageryProvider({url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maximumLevel:18,credit:'Esri, Maxar, Earthstar Geographics, and the GIS User Community'});
    const satelliteLayer=viewer.imageryLayers.addImageryProvider(satellite);
    const night=await Cesium.SingleTileImageryProvider.fromUrl('./assets/earth-night-nasa.jpg',{credit:'NASA Earth Observatory, Black Marble 2016'});
    const nightLayer=viewer.imageryLayers.addImageryProvider(night);nightLayer.dayAlpha=0;nightLayer.nightAlpha=1;nightLayer.brightness=2.5;
    viewer.scene.preRender.addEventListener(()=>{const camera=viewer.camera.positionCartographic;nightLayer.nightAlpha=Cesium.Math.clamp((camera.height-2000000)/3000000,0,1);const latitude=Math.abs(Cesium.Math.toDegrees(camera.latitude));satelliteLayer.alpha=1-Cesium.Math.clamp((latitude-72)/12,0,1);});
    const markers=[];
    const locations=new Cesium.CustomDataSource('IU locations');
    locations.clustering.enabled=true;locations.clustering.pixelRange=32;locations.clustering.minimumClusterSize=2;
    locations.clustering.clusterEvent.addEventListener((entities,cluster)=>{
      cluster.label.show=true;cluster.label.text=String(entities.length);cluster.label.font='bold 14px sans-serif';cluster.label.fillColor=Cesium.Color.WHITE;
      cluster.label.showBackground=true;cluster.label.backgroundColor=Cesium.Color.fromCssColorString('#68477e');
      cluster.point.show=false;
    });
    viewer.dataSources.add(locations);
    function choose(i,fly=true) {
      const [city,lat,lng,detail,source]=window.IU_EARTH_PLACES[i];
      [...list.children].forEach((button,index)=>button.setAttribute('aria-pressed',String(index===i)));
      info.replaceChildren();const close=document.createElement('button');close.type='button';close.className='earthInfoClose';close.textContent='×';close.setAttribute('aria-label','关闭地点详情');close.onclick=()=>{info.hidden=true};
      const title=document.createElement('strong');title.textContent=city;const text=document.createElement('p');text.textContent=detail;const link=document.createElement('a');link.href=source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='查看资料来源 ↗';info.append(close,title,text,link);info.hidden=false;
      markers.forEach((marker,index)=>marker.point.color=Cesium.Color.fromCssColorString(index===i?'#ffffff':'#d798f4'));
      if(matchMedia('(max-width: 700px)').matches)setPanel(false);
      if(fly)viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lng,lat,1400000),duration:1.5});
    }
    window.IU_EARTH_PLACES.forEach(([city,lat,lng,detail],i)=>{
      const marker=locations.entities.add({position:Cesium.Cartesian3.fromDegrees(lng,lat,1000),point:{pixelSize:9,color:Cesium.Color.fromCssColorString('#d798f4'),outlineColor:Cesium.Color.WHITE,outlineWidth:1}});marker.iuIndex=i;markers.push(marker);
      const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed','false');const title=document.createElement('strong');title.textContent=city;const subtitle=document.createElement('small');subtitle.textContent=detail;button.append(title,subtitle);button.onclick=()=>choose(i);list.append(button);
    });
    filterPlaces();
    const clicks=new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    clicks.setInputAction(event=>{const picked=viewer.scene.pick(event.position);if(Array.isArray(picked?.id)){setPanel(true);const first=picked.id.find(entity=>entity.iuIndex!==undefined);if(first){const [,lat,lng]=window.IU_EARTH_PLACES[first.iuIndex];viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lng,lat,1400000),duration:1.5});}}else if(picked?.id?.iuIndex!==undefined)choose(picked.id.iuIndex,false)},Cesium.ScreenSpaceEventType.LEFT_CLICK);
  } catch(error) {
    console.error(error);loading.remove();if(viewer&&!viewer.isDestroyed())viewer.destroy();holder.querySelector('.cesium-viewer')?.remove();holder.classList.add('earthMapFallback');holder.insertAdjacentText('beforeend','三维地球不可用，仍可通过活动地点列表查看资料。');
    list.replaceChildren();
    window.IU_EARTH_PLACES.forEach(([city,lat,lng,detail,source])=>{
      const button=document.createElement('button');button.type='button';const title=document.createElement('strong');title.textContent=city;const subtitle=document.createElement('small');subtitle.textContent=detail;button.append(title,subtitle);
      button.addEventListener('click',()=>{info.replaceChildren();const close=document.createElement('button');close.className='earthInfoClose';close.textContent='×';close.setAttribute('aria-label','关闭地点详情');close.onclick=()=>{info.hidden=true};const name=document.createElement('strong');name.textContent=city;const description=document.createElement('p');description.textContent=detail;const link=document.createElement('a');link.href=source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='查看资料来源 ↗';info.append(close,name,description,link);info.hidden=false;if(matchMedia('(max-width: 700px)').matches)setPanel(false);});list.append(button);
    });
    filterPlaces();
  }
})();
