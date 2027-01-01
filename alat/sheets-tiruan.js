/* Google Sheets tiruan: menyimpan lembar asli, meniru USER_ENTERED, append, hapus baris */
window.GS={V:{},ids:{},log:[],gagal:null,n:0};
GS.isi=(raw)=>{GS.V=JSON.parse(JSON.stringify(raw.values));Object.keys(GS.V).forEach((n,i)=>GS.ids[n]=i+1)};
const ser=(s)=>Math.round((Date.parse(s+'T00:00:00Z')-Date.UTC(1899,11,30))/864e5);
const ue=(v)=>{if(typeof v!=='string')return v==null?'':v;if(v[0]==="'")return v.slice(1);if(/^\d{4}-\d{2}-\d{2}$/.test(v))return ser(v);if(/^-?\d+(\.\d+)?$/.test(v))return +v;return v};
const pot=(r)=>{r=(r||[]).slice();while(r.length&&(r[r.length-1]===''||r[r.length-1]==null))r.pop();return r};
const kolN=(s)=>[...s].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1;
window.fetch=async(url,opt)=>{url=decodeURIComponent(url);const kedua=/x{30}/.test(url);if(GS.X&&kedua!==!!GS.diX){GS.diX=kedua;[GS.V,GS.W]=[GS.W||GS.X,GS.V]}const J=(o,s)=>({ok:!s,status:s||200,json:async()=>o});opt=opt||{};GS.n++;await new Promise(r=>setTimeout(r,2));
 if(!/spreadsheets/.test(url))return J({files:[]});
 const b=opt.body&&JSON.parse(opt.body);
 if(GS.gagal&&opt.method==='POST'){const g=GS.gagal(url,b);if(g)return J({error:{message:g}},429)}
 if(/values:batchGet/.test(url)){return J({valueRanges:url.split('ranges=').slice(1).map(x=>{x=x.split('&')[0];const m=/^'(.*?)'(?:!(\d+):(\d+))?$/.exec(x),T=(/c{30}/.test(url)?GS.C:GS.V)[m[1]]||[];return {values:(m[2]?[T[m[2]-1]]:T).map(pot)}})})}
 if(/values:batchUpdate/.test(url)){b.data.forEach(d=>{const m=/^'(.*?)'!([A-Z]+)(\d+)$/.exec(d.range),T=GS.V[m[1]];while(T.length<+m[3])T.push([]);const r=T[m[3]-1],c=kolN(m[2]);while(r.length<=c)r.push('');r[c]=ue(d.values[0][0])});GS.log.push('ubah '+b.data.length);return J({})}
 if(/:append/.test(url)){const n=/values\/'(.*?)'!A1/.exec(url)[1],T=GS.V[n];while(T.length&&!pot(T[T.length-1]).length)T.pop();const at=T.length+1;b.values.forEach(r=>T.push(r.map(ue)));GS.log.push('tambah '+n+' '+b.values.length);return J({updates:{updatedRange:n+'!A'+at}})}
 if(/:batchUpdate/.test(url)){b.requests.forEach(q=>{if(q.addSheet){const n=q.addSheet.properties.title;GS.V[n]=[[]];GS.ids[n]=Object.keys(GS.ids).length+1;return}const r=q.deleteDimension.range,n=Object.keys(GS.ids).find(k=>GS.ids[k]===r.sheetId);GS.V[n].splice(r.startIndex,1)});GS.log.push('hapus '+b.requests.length);return J({})}
 if(/values\/.*1:1/.test(url)){return J({values:[GS.V[/'(.*?)'/.exec(url)[1]][0]]})}
 if(opt.method==='PUT'){if(b.values[0].length>1){GS.V[/'(.*?)'/.exec(url)[1]][0]=b.values[0].slice();return J({})}const m=/'(.*?)'!([A-Z]+)1/.exec(url);GS.V[m[1]][0][kolN(m[2])]=b.values[0][0];return J({})}
 return J({properties:{title:GS.diX?'Maalmizaniy_X':'Maalmizaniy_Dbase'},sheets:Object.keys(GS.ids).map(k=>({properties:{title:k,sheetId:GS.ids[k]}}))})};
GS.beda=()=>{const o=[];Object.keys(S.raw.values).forEach(n=>{const a=(S.raw.values[n]||[]).map(pot),b=(GS.V[n]||[]).map(pot);while(a.length&&!a[a.length-1].length)a.pop();while(b.length&&!b[b.length-1].length)b.pop();if(a.length!==b.length)o.push(n+' baris '+a.length+' vs '+b.length);let k=0;a.forEach((r,i)=>{if(JSON.stringify(r)!==JSON.stringify(b[i]||[])){if(k++<2)o.push(n+' '+(i+1)+': '+JSON.stringify(r).slice(0,170)+' <> '+JSON.stringify(b[i]).slice(0,170))}});if(k)o.push(n+' beda '+k)});return o};
