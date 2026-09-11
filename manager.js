import {loadContent,validateContent,escapeHTML as e,safeURL} from './content.js';
import {getDraft,saveDraft} from './draft-store.js';
import {publishPortfolio,toBase64} from './github-publish.js';
const $=s=>document.querySelector(s);
const schema={
 projects:{label:'Projects',fields:{title:'Project name',status:'Status (e.g. In progress)',description:'Description',tags:'Technologies, separated by commas',url:'Project or report link',linkLabel:'Link label'},upload:'PDF or image'},
 certificates:{label:'Certificates',fields:{title:'Certificate name',issuer:'Issuer',date:'Date (optional)',url:'Credential or LinkedIn link',linkLabel:'Link label'},upload:'PDF or image'},
 skills:{label:'Skills',fields:{title:'Skill category',items:'Skills, separated by commas'}},
 videos:{label:'Videos',fields:{title:'Video title',description:'Description',url:'Video link'},upload:'MP4 or WebM'},
 uploads:{label:'Documents',fields:{title:'Document title',description:'Description',url:'Document link'},upload:'PDF or image'},
 updates:{label:'Updates',fields:{title:'Update title',description:'Description',url:'Post link'}},
 resume:{label:'Résumé',fields:{title:'Résumé title',url:'Résumé PDF link'},upload:'PDF'}
};
let state,category='projects',editIndex=-1,dirty=false,busy=false,previewURLs=[];
const status=(message,error=false)=>{$('#status').textContent=message;$('#status').classList.toggle('error',error)};
const array=()=>category==='resume'?[state.content.resume]:state.content[category];
function render(){
 previewURLs.forEach(URL.revokeObjectURL);previewURLs=[];
 $('#categories').innerHTML=Object.entries(schema).map(([key,s])=>'<button data-category="'+key+'" aria-pressed="'+(key===category)+'">'+e(s.label)+(key!=='resume'?' ('+state.content[key].length+')':'')+'</button>').join('');
 $('#category-title').textContent=schema[category].label;$('#new').hidden=category==='resume';
 $('#items').innerHTML=array().map((item,i)=>'<div class="item"><div><p>'+e(item.title)+'</p><small>'+e(item.status||item.issuer||item.items||item.description||item.url||'')+'</small></div><div class="item-actions"><button data-edit="'+i+'">Edit</button>'+(category!=='resume'?'<button data-remove="'+i+'">Remove</button>':'')+'</div></div>').join('')||'<p class="muted">No items yet. Add your first one.</p>';
 $('#assets').innerHTML=state.assets.map((a,i)=>{const url=URL.createObjectURL(a.blob);previewURLs.push(url);return '<div class="asset"><a href="'+url+'" download="'+e(a.name)+'">'+e(a.name)+'</a> · '+(a.blob.size/1024/1024).toFixed(1)+' MB <button data-asset-remove="'+i+'">Remove</button></div>'}).join('')||'<p class="muted">No new uploads in this draft.</p>';
}
function cancel(){dirty=false;$('#item-form').hidden=true;$('#item-form').reset();$('#fields').innerHTML=''}
async function persist(message){state.savedAt=new Date().toISOString();await saveDraft(state);status(message||'Draft saved in this browser. Publish when you are ready.')}
function openForm(index){
 if(dirty&&!confirm('Discard unsaved form changes?'))return;
 editIndex=index;const item=index>=0?array()[index]:{};const s=schema[category];
 $('#form-title').textContent=(index>=0?'Edit ':'Add ')+s.label.toLowerCase();
 $('#fields').innerHTML=Object.entries(s.fields).map(([key,label])=>'<label>'+e(label)+(key==='description'?'<textarea name="'+key+'" maxlength="10000">'+e(item[key])+'</textarea>':'<input name="'+key+'" maxlength="'+(key==='title'?'200':'10000')+'" '+(['title','items'].includes(key)?'required':'')+' value="'+e(item[key])+'">')+'</label>').join('')+(s.upload?'<label>Upload '+s.upload+' instead of a link<input id="file" type="file" accept="'+(category==='videos'?'.mp4,.webm':category==='resume'?'.pdf':'.pdf,.png,.jpg,.jpeg,.webp')+'"></label><p class="muted">Up to 20 MB per file. Larger videos can use a hosted video link.</p>':'');
 $('#item-form').hidden=false;$('#fields input').focus();dirty=false;
}
function confirmDiscard(){return !dirty||confirm('Discard unsaved form changes?')}
function referenced(name){return JSON.stringify(state.content).includes('./'+name)}
async function mutate(fn){if(busy)return;try{await fn()}catch(error){status(error.message,true)}}
$('#categories').onclick=event=>{const b=event.target.closest('[data-category]');if(!b||busy||!confirmDiscard())return;cancel();category=b.dataset.category;render()};
$('#new').onclick=()=>{if(!busy)openForm(-1)};
$('#cancel').onclick=()=>{if(confirmDiscard())cancel()};
$('#item-form').oninput=()=>{dirty=true};
$('#items').onclick=event=>mutate(async()=>{const edit=event.target.closest('[data-edit]'),remove=event.target.closest('[data-remove]');if(edit)openForm(Number(edit.dataset.edit));if(remove&&confirmDiscard()&&confirm('Remove this item from your draft? The live website changes only when you publish.')){cancel();array().splice(Number(remove.dataset.remove),1);await persist();render()}});
$('#assets').onclick=event=>mutate(async()=>{const b=event.target.closest('[data-asset-remove]');if(!b)return;const i=Number(b.dataset.assetRemove);if(referenced(state.assets[i].name))throw Error('This file is used by a draft item. Remove or replace that link first.');state.assets.splice(i,1);await persist();render()});
$('#item-form').onsubmit=async event=>{
 event.preventDefault();if(busy)return;busy=true;
 try{
  const form=new FormData(event.currentTarget),item={};for(const key of Object.keys(schema[category].fields))item[key]=String(form.get(key)||'').trim();
  const file=$('#file')?.files[0];let asset;
  if(file){
   const ext=file.name.split('.').pop().toLowerCase(),allowed=category==='videos'?['mp4','webm']:category==='resume'?['pdf']:['pdf','png','jpg','jpeg','webp'];
   if(!allowed.includes(ext))throw Error('Choose a supported file type.');
   if(file.size>20*1024*1024||!file.size)throw Error('Choose a non-empty file no larger than 20 MB.');
   if(state.assets.reduce((sum,a)=>sum+a.blob.size,0)+file.size>50*1024*1024)throw Error('Draft uploads exceed 50 MB. Publish or remove unused files first.');
   const name='upload-'+crypto.randomUUID()+'.'+ext;asset={name,blob:file};item.url='./'+name;
  }
  if(item.url&&!safeURL(item.url))throw Error('Links must start with https://, or use the upload field.');
  if(['videos','uploads','resume'].includes(category)&&!item.url)throw Error('Add a link or upload a file.');
  const next=structuredClone(state.content);
  if(category==='resume')next.resume=item;else if(editIndex<0)next[category].push(item);else next[category][editIndex]=item;
  validateContent(next);state.content=next;if(asset)state.assets.push(asset);
  await persist();cancel();render();
 }catch(error){status(error.message,true)}finally{busy=false}
};
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('#backup').onclick=()=>mutate(async()=>{
 if(!confirmDiscard())return;
 const assets=[];for(const a of state.assets)assets.push({name:a.name,type:a.blob.type,base64:toBase64(new Uint8Array(await a.blob.arrayBuffer()))});
 download('portfolio-draft-backup.json',new Blob([JSON.stringify({...state,assets})],{type:'application/json'}));
 status('Backup downloaded. Keep it to restore this draft on another device.');
});
$('#restore').onchange=event=>mutate(async()=>{
 const file=event.target.files[0];if(!file)return;if(file.size>75*1024*1024)throw Error('Backup is too large.');
 const backup=JSON.parse(await file.text());validateContent(backup.content);validateContent(backup.baseContent);
 if(!Array.isArray(backup.assets))throw Error('Invalid backup files.');
 const assets=backup.assets.map(a=>{if(!/^upload-[a-zA-Z0-9._-]+\.(pdf|png|jpg|jpeg|webp|mp4|webm)$/.test(a.name))throw Error('Invalid backup filename.');const bytes=Uint8Array.from(atob(a.base64),c=>c.charCodeAt(0));if(bytes.length>20*1024*1024)throw Error('Backup file exceeds 20 MB.');return {name:a.name,blob:new Blob([bytes],{type:a.type||'application/octet-stream'})}});
 if(assets.reduce((n,a)=>n+a.blob.size,0)>50*1024*1024)throw Error('Backup exceeds the 50 MB limit.');
 if(!confirm('Replace this browser’s draft with the backup?'))return;
 state={content:backup.content,baseContent:backup.baseContent,assets};cancel();await persist('Backup restored to this browser.');render();event.target.value='';
});
$('#reload').onclick=()=>mutate(async()=>{if(!confirm('Replace this draft with the published content? Download a backup first to keep unpublished edits.'))return;const data=await loadContent();state={content:structuredClone(data),baseContent:data,assets:[]};cancel();await persist('Published content loaded.');render()});
$('#publish-form').onsubmit=async event=>{
 event.preventDefault();if(busy)return;if(dirty){status('Save or cancel the open form before publishing.',true);return}
 if(JSON.stringify(state.content)===JSON.stringify(state.baseContent)&&!state.assets.length){status('There are no unpublished changes.');return}
 busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);
 let token=$('#token').value.trim();$('#token').value='';
 try{
  await persist();const activeAssets=state.assets.filter(a=>referenced(a.name));
  const result=await publishPortfolio({token,content:state.content,baseContent:state.baseContent,assets:activeAssets,onProgress:status});
  state.baseContent=structuredClone(state.content);state.assets=[];
  try{await saveDraft(state)}catch{ /* Publish succeeded; do not report a failed publish for a storage error. */ }
  render();status('Saved to your existing GitHub repository. GitHub Pages is deploying the update; use “Check deployment progress” before viewing the live result.');
 }catch(error){status(error.message+' Your local draft is retained.',true)}
 finally{token='';$('#token').value='';$('#confirm-public').checked=false;busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}
};
addEventListener('beforeunload',event=>{if(dirty||busy){event.preventDefault();event.returnValue=''}});
try{
 const published=await loadContent();let draft;try{draft=await getDraft()}catch(error){status(error.message,true)}
 if(draft){validateContent(draft.content);state=draft;status('Restored your saved draft. Changes are not live until you publish.')}
 else{state={content:structuredClone(published),baseContent:published,assets:[]};status('Ready. Select a category to add or update content.')}
 $('#editor').hidden=false;render();
}catch(error){status(error.message+' Refresh to try again.',true)}
