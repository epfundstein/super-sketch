// Two-scale contour extraction. All pixels stay inside the browser.
function box(src,w,h,r) {
  const tmp=new Float32Array(src.length), out=new Float32Array(src.length), n=2*r+1
  for(let y=0;y<h;y++){
    const b=y*w
    let sum=src[b]*r
    for(let i=0;i<=r;i++)sum+=src[b+i]
    for(let x=0;x<w;x++){
      tmp[b+x]=sum/n
      sum+=src[b+Math.min(w-1,x+r+1)]-src[b+Math.max(0,x-r)]
    }
  }
  for(let x=0;x<w;x++){
    let sum=tmp[x]*r
    for(let j=0;j<=r;j++)sum+=tmp[x+j*w]
    for(let y=0;y<h;y++){
      out[x+y*w]=sum/n
      sum+=tmp[x+Math.min(h-1,y+r+1)*w]-tmp[x+Math.max(0,y-r)*w]
    }
  }
  return out
}
function photoFilter(image,mode,detail,ink) {
  const {width:w,height:h,data:d}=image,n=w*h
  if(mode==='photo'||mode==='trace'){
    const t=mode==='photo'?1:ink/100
    if(t<1)for(let i=0;i<d.length;i+=4) for(let k=i;k<i+3;k++) d[k]=255-(255-d[k])*t
    return image
  }
  let light=new Float32Array(n)
  for(let i=0;i<n;i++) light[i]=d[i*4]*.27+d[i*4+1]*.59+d[i*4+2]*.14
  const scale=Math.max(w,h)/1000
  const r=Math.max(1,Math.round(scale*(4.2-detail/28)))
  const a=box(box(light,w,h,r),w,h,r)
  const b=box(a,w,h,Math.max(2,Math.round(scale*6)))
  const k=1+ink*.017, threshold=2.4+(100-detail)**2*.006
  if(mode==='sketch'){
    const shade=box(light,w,h,Math.max(2,Math.round(scale*3)))
    for(let i=0;i<n;i++){
      const x=Math.max(0,shade[i]-light[i]),y=Math.max(0,b[i]-a[i])
      const v=255-k*(x*(.7+detail/35)+y*1.4+(255-light[i])*.066)
      d[4*i]=d[4*i+1]=d[4*i+2]=v
    }
    return image
  }
  const mag=new Float32Array(n), normal=new Int32Array(n)
  for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++){
    const x=a[i+1]-a[i-1],z=a[i+w]-a[i-w]
    mag[i]=Math.sqrt(x*x+z*z)*(r+1)
    normal[i]=Math.abs(x)>Math.abs(z)*2.41?1:Math.abs(z)>Math.abs(x)*2.41?w:(x*z>0?w+1:w-1)
  }
  const edges=new Float32Array(n)
  for(let i=w;i<n-w;i++){
    const m=mag[i],j=normal[i]
    if(m>threshold && m>=mag[i+j] && m>=mag[i-j]){
      const v=Math.min(1,(m-threshold)/Math.max(7,threshold*1.1))
      edges[i]=v
    }
  }
  const rad=Math.max(1,Math.round(scale*(.25+ink*.009)))
  const smooth=box(box(edges,w,h,rad),w,h,1)
  for(let i=0;i<n;i++){
    const v=255-Math.min(255,smooth[i]*(rad*2+1)*k*95+edges[i]*12)
    d[4*i]=d[4*i+1]=d[4*i+2]=v
  }
  return image
}
