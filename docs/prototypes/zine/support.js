class DCLogic{constructor(p){this.props=p;this.state={}}setState(o){Object.assign(this.state,o);window.__render()}}
window.DCLogic=DCLogic;
document.addEventListener('DOMContentLoaded',()=>{
 const x=document.querySelector('x-dc'); const tpl=x.innerHTML; const helm=x.querySelector('helmet'); if(helm){document.head.insertAdjacentHTML('beforeend',helm.innerHTML);}
 const code=document.querySelector('script[data-dc-script]').textContent; const C=new Function('DCLogic',code+';return Component;')(DCLogic); const comp=new C({});
 const get=(ctx,path)=>path.split('.').reduce((o,k)=>o==null?undefined:o[k],ctx);
 function proc(node,ctx){
  [...node.childNodes].forEach(n=>{
   if(n.nodeType===3){n.textContent=n.textContent.replace(/\{\{([\w.]+)\}\}/g,(_,p)=>{const v=get(ctx,p);return v==null?'':v});return}
   if(n.nodeType!==1)return;
   const tag=n.tagName.toLowerCase();
   if(tag==='helmet'){n.remove();return}
   if(tag==='sc-if'){const m=n.getAttribute('value').match(/\{\{([\w.]+)\}\}/);const v=get(ctx,m[1]);if(v){proc(n,ctx);n.replaceWith(...n.childNodes)}else n.remove();return}
   if(tag==='sc-for'){const m=n.getAttribute('list').match(/\{\{([\w.]+)\}\}/);const as=n.getAttribute('as');const list=get(ctx,m[1])||[];const frag=[];list.forEach(it=>{const c=n.cloneNode(true);proc(c,Object.assign({},ctx,{[as]:it}));frag.push(...c.childNodes)});n.replaceWith(...frag);return}
   [...n.attributes].forEach(a=>{const m=a.value.match(/^\{\{([\w.]+)\}\}$/);if(m&&a.name.startsWith('on')){const fn=get(ctx,m[1]);n.removeAttribute(a.name);if(typeof fn==='function')n.addEventListener(a.name.slice(2).toLowerCase(),fn);}else if(a.value.includes('{{')){a.value=a.value.replace(/\{\{([\w.]+)\}\}/g,(_,p)=>{const v=get(ctx,p);return v==null?'':v})}});
   proc(n,ctx);
  });
 }
 window.__render=()=>{x.innerHTML=tpl;const vals=comp.renderVals();proc(x,vals);x.style.display='block'};
 window.__render();
});
