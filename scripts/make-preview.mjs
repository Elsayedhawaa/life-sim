/* Preview deploy: puts a built branch head under /preview/ of the same Pages site, never touching the live index.
   Usage (run from a checkout whose dist and styles are already built from the head being previewed):
     node scripts/make-preview.mjs <path-to-built-checkout> <label>
   Isolation: the preview page namespaces every localStorage key with "preview::", so a preview can never read, overwrite or
   clear the live save or theme. Assets, fonts and pictures are served from the live site through <base>, read-only. */
import fs from 'fs';
import path from 'path';
const [src, label = 'preview'] = process.argv.slice(2);
if (!src) { console.error('need the built checkout path'); process.exit(1); }
const out = path.resolve('preview');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(src, 'dist/world-life.bundle.js'), path.join(out, 'bundle.js'));
if (fs.existsSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'preview-seed.json'))) fs.copyFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'preview-seed.json'), path.join(out, 'seed.json'));
fs.copyFileSync(path.join(src, 'styles/main.css'), path.join(out, 'main.css'));
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const shim = `<base href="/life-sim/">
  <script>
  /* PREVIEW BUILD: own save, own theme. The live life is never read or written from here. */
  (function(){var P='preview::',S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem,c=S.clear,k=S.key;
    S.getItem=function(x){return this===window.localStorage?g.call(this,P+x):g.call(this,x);};
    S.setItem=function(x,v){return this===window.localStorage?s.call(this,P+x,v):s.call(this,x,v);};
    S.removeItem=function(x){return this===window.localStorage?r.call(this,P+x):r.call(this,x);};
    S.clear=function(){if(this!==window.localStorage)return c.call(this);var d=[],i;for(i=0;i<this.length;i++){var n=k.call(this,i);if(n&&n.indexOf(P)===0)d.push(n);}d.forEach(function(n){r.call(window.localStorage,n);});};
    var K=P+'world_life_2_save_v1';
    try{if(!g.call(window.localStorage,K)||/[?&]reset/.test(location.search)){var x=new XMLHttpRequest();x.open('GET','preview/seed.json?'+Date.now(),false);x.send();if(x.status===200){window.__demoSeeded=true;s.call(window.localStorage,K,x.responseText);}}}catch(e){}
    window.addEventListener('load',function(){if(!window.__demoSeeded&&!/[?&]reset/.test(location.search)&&!/[?&]start/.test(location.search))return;var n=0,t=setInterval(function(){n++;var q=function(re){return Array.prototype.find.call(document.querySelectorAll('button,[data-action]'),function(e){return e.offsetParent&&re.test(e.textContent);});},w=document.querySelector('[data-action="switch-tab"][data-tab="work"]');if(w&&!window.__s1){w.click();window.__s1=1;return;}var e=q(/Enterprises \\(/);if(e&&!window.__s2){e.click();window.__s2=1;return;}var m=q(/^\\s*My business\\s*$/);if(m&&!window.__s3){m.click();window.__s3=1;}if(window.__s3||n>40)clearInterval(t);},400);});
    window.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.textContent='PREVIEW ${label}: DEMO DATA, separate save, not the live game';b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#b42318;color:#fff;font:600 11px sans-serif;text-align:center;padding:2px;pointer-events:none';document.body.appendChild(b);});
  })();
  </script>`;
html = html.replace(/<link rel="stylesheet" href="styles\/main\.css[^"]*">/, `${shim}\n  <link rel="stylesheet" href="preview/main.css?v=${Date.now().toString(36)}">`)
  .replace(/<script src="dist\/world-life\.bundle\.js[^"]*"><\/script>/, `<script src="preview/bundle.js?v=${Date.now().toString(36)}"></script>`)
  .replace(/<title>/, '<title>PREVIEW ');
if (!html.includes('preview/bundle.js') || !html.includes('preview/main.css')) { console.error('index.html shape changed'); process.exit(1); }
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, 'HEAD.txt'), label + '\n');
console.log('preview written', out);
