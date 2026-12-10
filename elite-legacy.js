// Restore specific bookmarked activities to the current studio. The archive root stays available.
(() => {
 const h=location.hash.slice(1),routes={drawings:'drawings','ziv-drawing-workspace':'drawings',film:'film','ziv-videos-section':'film'};
 if(!Object.hasOwn(routes,h)&&!h.startsWith('building='))return;
 const target=new URL('index.html',location.href);target.search=location.search;
 if(h.startsWith('building=')){
  const saved=new URLSearchParams(h);for(const key of ['building','item','asset'])if(saved.has(key))target.searchParams.set(key,saved.get(key));
 }else if(!target.searchParams.get('item'))target.hash=routes[h];
 if(target.searchParams.has('item'))target.hash='';
 location.replace(target.href);
})();
