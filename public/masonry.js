/* Pinterest-style masonry: real columns, each new tile goes to the shortest one, so appending
   (infinite scroll) never reshuffles what the person already saw. Columns follow the container width. */
const TONES=6;
export function tone(id=''){let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h)%TONES;}
export function Masonry(root,{min=168,gap=10}={}){
 root.classList.add('masonry');root.replaceChildren();
 let cols=[],tiles=[];
 const count=()=>Math.max(2,Math.min(5,Math.floor((root.clientWidth+gap)/(min+gap))||2));
 function layout(){
  const n=count();if(n===cols.length)return;
  cols=Array.from({length:n},()=>{const c=document.createElement('div');c.className='masonry-col';return c;});
  root.replaceChildren(...cols);const all=tiles;tiles=[];add(all);
 }
 function shortest(){let best=cols[0];for(const c of cols)if(c.offsetHeight<best.offsetHeight)best=c;return best;}
 function add(list){for(const t of list){tiles.push(t);shortest().append(t);}}
 function clear(){tiles=[];for(const c of cols)c.replaceChildren();}
 function message(node){clear();root.replaceChildren(node);cols=[];}
 const ro=new ResizeObserver(()=>{if(!root.isConnected){ro.disconnect();return;}if(!cols.length&&!tiles.length)return;layout();});ro.observe(root);
 layout();
 return {add,clear:()=>{if(!cols.length)layout();clear();},message,get size(){return tiles.length;},reset(){cols=[];layout();clear();}};
}
