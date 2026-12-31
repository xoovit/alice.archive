/* EDIT YOUR GALLERY HERE. Put your photos in images/ and MP4 edits in videos/. */
const photos = [
  {
    "file": "images/archive-upload-0.jpg",
    "title": "IMG_5851",
    "category": "Uncategorized"
  },
  {
    "file": "images/archive-upload-1.jpg",
    "title": "IMG_5850",
    "category": "Uncategorized"
  },
  {
    "file": "images/archive-upload-2.jpg",
    "title": "IMG_5862",
    "category": "Uncategorized"
  },
  {
    "file": "images/archive-upload-3.jpg",
    "title": "IMG_5863",
    "category": "Uncategorized"
  },
  {
    "file": "images/archive-upload-4.jpg",
    "title": "IMG_5866",
    "category": "Uncategorized"
  },
  {
    "file": "images/archive-upload-5.jpg",
    "title": "IMG_5872",
    "category": "Uncategorized"
  },
  {
    "file": "images/archive-upload-6.jpg",
    "title": "IMG_0247",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-7.jpg",
    "title": "IMG_0248",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-8.jpg",
    "title": "IMG_0239",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-9.jpg",
    "title": "IMG_0288",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-11.jpg",
    "title": "IMG_0287",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-13.jpg",
    "title": "IMG_0970",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-14.jpg",
    "title": "IMG_0284",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-15.jpg",
    "title": "IMG_0285",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-17.jpg",
    "title": "IMG_0290",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-18.jpg",
    "title": "IMG_0343",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-19.jpg",
    "title": "IMG_0244",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-20.jpg",
    "title": "IMG_0246",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-21.jpg",
    "title": "IMG_0243",
    "category": "BTS Arirang"
  },
  {
    "file": "images/archive-upload-22.jpg",
    "title": "IMG_0286",
    "category": "BTS Arirang"
  }
];
const edits = [
  {
    "file": "videos/archive-upload-10.mp4",
    "title": "FullSizeRender",
    "category": "BTS Arirang",
    "poster": "",
    "detail": "BTS Arirang"
  },
  {
    "file": "videos/archive-upload-12.mp4",
    "title": "FullSizeRender (1)",
    "category": "BTS Arirang",
    "poster": "",
    "detail": "BTS Arirang"
  },
  {
    "file": "videos/archive-upload-16.mp4",
    "title": "s",
    "category": "BTS Arirang",
    "poster": "",
    "detail": "BTS Arirang"
  },
  {
    "file": "videos/archive-upload-23.mp4",
    "title": "a",
    "category": "BTS Arirang",
    "poster": "",
    "detail": "BTS Arirang"
  },
  {
    "file": "videos/archive-upload-24.mp4",
    "title": "2",
    "category": "BTS Arirang",
    "poster": "",
    "detail": "BTS Arirang"
  }
];

const photoGrid = document.querySelector("#photo-grid");
const motionGrid = document.querySelector("#motion-grid");
const dialog = document.querySelector("#viewer");
const viewerMedia = document.querySelector("#viewer-media");
const viewerTitle = document.querySelector("#viewer-title");
const viewerDetail = document.querySelector("#viewer-detail");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let activePhotos = photos, currentIndex = 0, mode = "photo";
let lastFocus = null;
document.documentElement.classList.add("js");
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}
}), {threshold:0.08});

function caption(title, detail){
  const div=document.createElement("div");div.className="card-caption";
  const strong=document.createElement("strong");strong.textContent=title;
  const small=document.createElement("small");small.textContent=detail;
  div.append(strong,small);return div;
}
function renderPhotos(filter="All"){
  activePhotos=photos.filter(photo=>filter==="All"||photo.category===filter);
  photoGrid.classList.toggle("filtered",filter!=="All");
  photoGrid.replaceChildren();
  activePhotos.forEach((photo,index)=>{
    const button=document.createElement("button");button.className="photo-card reveal";
    const wrap=document.createElement("div");wrap.className="photo-image";
    const img=new Image();img.src=photo.file;img.alt=photo.title;img.loading="lazy";
    img.onload=()=>{img.style.setProperty("--ratio",img.naturalWidth+"/"+img.naturalHeight);};
    const hint=document.createElement("span");hint.className="open-hint";hint.textContent="View photo";
    wrap.append(img,hint);button.append(wrap,caption(photo.title,photo.category));
    button.addEventListener("click",()=>openPhoto(index));photoGrid.append(button);observer.observe(button);
  });
}
document.querySelectorAll("[data-filter]").forEach(button=>{
  button.addEventListener("click",()=>{
    document.querySelectorAll("[data-filter]").forEach(b=>{b.classList.toggle("active",b===button);b.setAttribute("aria-pressed",String(b===button));});
    renderPhotos(button.dataset.filter);
  });
});
function renderEdits(){
  edits.forEach(edit=>{
    const card=document.createElement("button");card.className="motion-card reveal";
    const wrap=document.createElement("div");wrap.className="motion-media";
    const video=document.createElement("video");video.src=edit.file;video.poster=edit.poster;video.muted=true;video.loop=true;video.playsInline=true;video.preload="metadata";
    const play=document.createElement("span");play.className="play";play.textContent="▶";play.setAttribute("aria-hidden","true");
    wrap.append(video,play);card.append(wrap,caption(edit.title,edit.detail));
    if(!reduced){card.addEventListener("pointerenter",()=>video.play().catch(()=>{}));card.addEventListener("pointerleave",()=>{video.pause();video.currentTime=0;});}
    card.addEventListener("click",()=>{video.pause();openVideo(edit);});motionGrid.append(card);observer.observe(card);
  });
}
function showViewer(title,detail,media){
  viewerTitle.textContent=title;viewerDetail.textContent=detail;viewerMedia.replaceChildren(media);
  document.querySelector(".viewer-nav").hidden=mode!=="photo";
  if(!dialog.open){lastFocus=document.activeElement;dialog.showModal();document.body.style.overflow="hidden";}
}
function openPhoto(index){
  if(!activePhotos.length)return;
  mode="photo";currentIndex=(index+activePhotos.length)%activePhotos.length;
  const photo=activePhotos[currentIndex],img=new Image();img.src=photo.file;img.alt=photo.title;
  showViewer(photo.title,photo.category+" • "+(currentIndex+1)+" of "+activePhotos.length,img);
}
function openVideo(edit){
  mode="video";const video=document.createElement("video");video.src=edit.file;video.poster=edit.poster;video.controls=true;video.playsInline=true;video.autoplay=true;
  showViewer(edit.title,edit.detail,video);
}
document.querySelector(".close-viewer").addEventListener("click",()=>dialog.close());
document.querySelector("#prev").addEventListener("click",()=>openPhoto(currentIndex-1));
document.querySelector("#next").addEventListener("click",()=>openPhoto(currentIndex+1));
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener("close",()=>{viewerMedia.replaceChildren();document.body.style.overflow="";lastFocus?.focus();});
document.addEventListener("keydown",e=>{if(dialog.open&&mode==="photo"){if(e.key==="ArrowLeft")openPhoto(currentIndex-1);if(e.key==="ArrowRight")openPhoto(currentIndex+1);}});

const sections=[...document.querySelectorAll("main > section")];
function onScroll(){
  const max=document.documentElement.scrollHeight-innerHeight;
  document.querySelector(".progress").style.width=(max>0?scrollY/max*100:0)+"%";
  let selected=sections[0];
  sections.forEach(section=>{if(section.getBoundingClientRect().top<=innerHeight*.42)selected=section;});
  document.querySelectorAll(".dock a").forEach(link=>{
    const active=link.hash==="#"+selected.id;link.classList.toggle("current",active);
    if(active)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll",onScroll,{passive:true});
window.addEventListener("resize",onScroll);
if(!reduced)document.addEventListener("pointermove",e=>{
  document.documentElement.style.setProperty("--mx",e.clientX/innerWidth*100+"%");
  document.documentElement.style.setProperty("--my",e.clientY/innerHeight*100+"%");
},{passive:true});
renderPhotos();renderEdits();document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));onScroll();


(() => {
  const allEdits = edits.slice();
  const filters = document.createElement("div");
  filters.className = "filter";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Video categories");
  document.querySelector("#motion .section-header").append(filters);
  const categories = ["Uncategorized","BTS Arirang"];
  for (const category of ["All", ...categories]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    button.classList.toggle("active", category === "All");
    button.setAttribute("aria-pressed", String(category === "All"));
    button.addEventListener("click", () => {
      edits.splice(0, edits.length, ...allEdits.filter(edit => category === "All" || edit.category === category));
      motionGrid.replaceChildren();
      renderEdits();
      filters.querySelectorAll("button").forEach(other => {
        other.classList.toggle("active", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      });
    });
    filters.append(button);
  }
})();
