// Convert Mapterhorn Terrarium tiles to a geographic Cesium terrain grid.
// A geographic tiling scheme is essential: Web Mercator stops at 85 degrees
// and leaves both poles outside the mesh.
window.createEarthTerrain = function () {
  const size=65, cache=new Map(), scheme=new Cesium.GeographicTilingScheme();
  async function tile(z,x,y) {
    const key=`${z}/${x}/${y}`;
    if (!cache.has(key)) {
      const promise=fetch(`https://tiles.mapterhorn.com/${key}.webp`).then(response=>{
        if(!response.ok)throw new Error(`terrain ${response.status}`);
        return response.blob();
      }).then(createImageBitmap).then(image=>{
        const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
        const result={pixels:ctx.getImageData(0,0,image.width,image.height).data,width:image.width,height:image.height};image.close();return result;
      }).catch(()=>null);
      cache.set(key,promise);if(cache.size>128)cache.delete(cache.keys().next().value);
    }
    return cache.get(key);
  }
  return new Cesium.CustomHeightmapTerrainProvider({
    width:size,height:size,tilingScheme:scheme,credit:'Terrain: Mapterhorn and data contributors',
    callback:async (x,y,level)=>{
      const rect=scheme.tileXYToRectangle(x,y,level),z=Math.min(level,12),n=2**z, samples=[],needed=new Map();
      for(let row=0;row<size;row++){
        const lat=rect.north+(rect.south-rect.north)*row/(size-1);
        for(let col=0;col<size;col++){
          if(Math.abs(lat)>Cesium.Math.toRadians(85.05112878)){samples.push(null);continue;}
          const lon=rect.west+(rect.east-rect.west)*col/(size-1);
          const tx=Math.min(n-1e-9,Math.max(0,(lon+Math.PI)/(2*Math.PI)*n));
          const ty=Math.min(n-1e-9,Math.max(0,(1-Math.asinh(Math.tan(lat))/Math.PI)/2*n));
          const ix=Math.floor(tx),iy=Math.floor(ty),key=`${ix}/${iy}`;
          if(!needed.has(key))needed.set(key,tile(z,ix,iy));
          samples.push({key,u:tx-ix,v:ty-iy});
        }
      }
      const entries=await Promise.all([...needed].map(async ([key,promise])=>[key,await promise])),images=new Map(entries),heights=new Float32Array(size*size);
      samples.forEach((sample,i)=>{if(!sample)return;const image=images.get(sample.key);if(!image)return;const px=Math.min(image.width-1,Math.floor(sample.u*image.width)),py=Math.min(image.height-1,Math.floor(sample.v*image.height)),p=(py*image.width+px)*4;heights[i]=image.pixels[p]*256+image.pixels[p+1]+image.pixels[p+2]/256-32768;});
      return heights;
    }
  });
};
