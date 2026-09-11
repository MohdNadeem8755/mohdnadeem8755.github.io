import {validateContent} from './content.js';
export const REPO='MohdNadeem8755/mohdnadeem8755.github.io';
export function toBase64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
export async function publishPortfolio({token,content,baseContent,assets,onProgress=()=>{},request=fetch}){
 validateContent(content);if(!token?.trim())throw Error('Enter your GitHub repository token.');
 const api=async(path,method='GET',data)=>{const r=await request('https://api.github.com'+path,{method,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});
 if(!r.ok){if(r.status===401)throw Error('GitHub could not verify this token. Check it or create a new one.');if(r.status===403||r.status===404)throw Error('GitHub denied access. Select this repository and grant Contents: Read and write, or check your API rate limit.');if(r.status===409||r.status===422)throw Error('The repository changed or rejected the update. Your draft is saved; reload published content before retrying.');throw Error('GitHub request failed ('+r.status+'). Your draft is safe.');}return r.json()};
 const path='/repos/'+REPO;
 onProgress('Checking GitHub authorization…');
 const user=await api('/user');if(user.login?.toLowerCase()!=='mohdnadeem8755')throw Error('Sign in with the MohdNadeem8755 repository owner’s token.');
 const ref=await api(path+'/git/ref/heads/main');
 const oldCommit=await api(path+'/git/commits/'+ref.object.sha);
 const remote=await api(path+'/contents/content.json?ref='+ref.object.sha);
 const remoteContent=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(remote.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
 if(JSON.stringify(remoteContent)!==JSON.stringify(baseContent))throw Error('Published content has changed since this draft started. Download your draft backup, reload published content, then reapply your edits.');
 const tree=[];
 for(const asset of assets){
  if(!/^upload-[a-zA-Z0-9._-]+\.(pdf|png|jpg|jpeg|webp|mp4|webm)$/.test(asset.name))throw Error('Invalid uploaded filename.');
  if(asset.blob.size>20*1024*1024)throw Error('Upload exceeds the 20 MB limit.');
  onProgress('Uploading '+asset.name+'…');
  const b=await api(path+'/git/blobs','POST',{encoding:'base64',content:toBase64(new Uint8Array(await asset.blob.arrayBuffer()))});tree.push({path:asset.name,mode:'100644',type:'blob',sha:b.sha});
 }
 tree.push({path:'content.json',mode:'100644',type:'blob',content:JSON.stringify(content,null,2)});
 onProgress('Saving all changes in one commit…');
 const newTree=await api(path+'/git/trees','POST',{base_tree:oldCommit.tree.sha,tree});
 const commit=await api(path+'/git/commits','POST',{message:'Update portfolio content from portfolio manager',tree:newTree.sha,parents:[ref.object.sha]});
 onProgress('Publishing to the existing main branch…');
 await api(path+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
 return {sha:commit.sha,url:'https://mohdnadeem8755.github.io/'};
}