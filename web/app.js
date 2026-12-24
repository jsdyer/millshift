'use strict';
const $=id=>document.getElementById(id);
const num=n=>n.toLocaleString('en-CA',{maximumFractionDigits:2});
const date=s=>new Date(s.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const unique=xs=>[...new Set(xs)];
function opts(id,values,selected){const el=$(id);el.replaceChildren(...values.map(x=>Array.isArray(x)?new Option(x[1],x[0]):new Option(x,x)));if(selected!=null)el.value=selected}
function node(tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function lines(a,b){let n=node('div','','line');n.append(a,b);return n}
function fill(x){const rail=node('div','','rail'),bar=node('span');bar.style.width=Math.max(0,Math.min(100,x))+'%';rail.append(bar);return rail}
function download(file,rows){
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=node('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function draw(parent,name,attributes,text=''){const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attributes))el.setAttribute(k,v);el.textContent=text;parent.append(el);return el}
const {series,months,archive:OLD}=MILLS;
const fields=Object.keys(series).map(k=>k.split('|'));
const regions=unique(fields.map(x=>x[0]));
const woods=unique(fields.map(x=>x[1]));
const label={production:'Produced',shipments:'Shipped',stocks:'In stock'};
const format=ym=>date(ym+'-01').replace(/ [0-9]+, /,' ');
const codes={A:'excellent',B:'very good',C:'good',D:'acceptable',E:'use with caution',F:'too unreliable to publish',x:'confidential','..':'unavailable'};
const value=p=>(p?.[0]==null?'—':num(p[0]))+(p?.[1]?' '+p[1]:'');
const units=n=>num(n)+' thousand m³';
const read=(measure,region=$('region').value)=>series[region+'|'+$('wood').value+'|'+measure];
const comparison=(p,b)=>{
 if(p?.[0]==null||b?.[0]==null||b[0]===0)return 'No percentage comparison';
 const v=(p[0]-b[0])*100/b[0];
 return (v>0?'+':'')+v.toFixed(1)+'% year over year'+(p[1]==='E'||b[1]==='E'?' · caution':'')
};
opts('region',['British Columbia',...regions.filter(r=>r!=='British Columbia')],'British Columbia');
opts('wood',woods,'Total softwood');
opts('month',months.map((m,i)=>[i,format(m)]).reverse());
$('slider').max=months.length-1;
let metric='production';
function graph(){
 const i=+$('month').value,start=Math.max(0,i+1-(+$('zoom').value));
 const svg=$('chart'),width=Math.max(244,Math.round(svg.getBoundingClientRect().width)),height=220;
 const points=read(metric).d.slice(start,i+1),nums=points.map(p=>p?.[0]).filter(n=>n!=null),max=Math.max(...nums,0.1);
 const x=j=>62+(width-76)*(j/Math.max(points.length-1,1));
 const y=n=>height-38-(height-60)*n/max;
 svg.replaceChildren();svg.setAttribute('viewBox','0 0 '+width+' '+height);
 if(!nums.length){draw(svg,'text',{x:12,y:80,fill:'#244233','font-size':14},'No published values in this span.');return}
 if(months[start]<'2019-01')draw(svg,'rect',{x:62,y:19,width:x(Math.min(points.length-1,months.indexOf('2019-01')-start))-62,height:166,fill:'#e8e6c6'});
 for(const step of [0,.5,1]){
  draw(svg,'line',{x1:62,x2:width-11,y1:y(step*max),y2:y(step*max),stroke:'#afbaac'});
  draw(svg,'text',{x:56,y:y(step*max)+4,fill:'#193928','font-size':12,'text-anchor':'end'},num(step*max))
 }
 let path='',pen=false;
 points.forEach((p,j)=>{
   if(p?.[0]==null){pen=false;return}
   path+=(pen?'L':'M')+x(j)+' '+y(p[0]);
   pen=true;
 });
 draw(svg,'path',{d:path,stroke:'#13573f',fill:'none','stroke-width':3,'stroke-linejoin':'round'});
 points.forEach((p,j)=>{
   if(p?.[0]==null)return;
   const dot=draw(svg,'circle',{cx:x(j),cy:y(p[0]),r:j===points.length-1?5:2.4,fill:p[1]==='E'||j===points.length-1?'#9d461b':'#13573f'});
   draw(dot,'title',{},format(months[start+j])+' · '+value(p)+' (1,000 m³)')
 });
 draw(svg,'text',{x:62,y:209,fill:'#193928','font-size':13},format(months[start]));
 if(i!==start)draw(svg,'text',{x:width-10,y:209,'text-anchor':'end',fill:'#193928','font-size':13},format(months[i]));
}
function ranking(id,items,selected,handle){
 const max=Math.max(.1,...items.map(([,p])=>p?.[0]??0));
 $(id).replaceChildren(...items.map(([name,p,key])=>{
 const b=node('button','','rank'+(id==='season'&&name<'2019'?' hatch':''));
 b.append(node('span',name),fill((p?.[0]??0)*100/max),node('span',value(p)));b.setAttribute('aria-pressed',key===selected);
 b.onclick=()=>{handle(key);render();$('region').focus();};return b;
 }))
}
function render(){
 const i=+$('month').value,ym=months[i],place=$('region').value,wood=$('wood').value;
 const s=read(metric),p=s.d[i],b=s.d[i-12];
 $('slider').value=i;$('slider').setAttribute('aria-valuetext',format(ym));
 $('result').textContent=place+' · '+format(ym);
 $('focus').textContent=wood+' / 1,000 m³';
 $('cards').replaceChildren(...Object.entries(label).map(([key,title])=>{
   const item=read(key),cur=item.d[i],base=item.d[i-12];
   const button=node('button');button.setAttribute('aria-pressed',metric===key);
   button.append(node('span',title),node('span',value(cur),'metric'),node('small',comparison(cur,base)));
   button.onclick=()=>{metric=key;render();$('cards').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
   return button
 }));
 $('series').textContent=label[metric]+' · 1,000 m³';
 graph();
 const q=p?.[1],q0=b?.[1];
 $('flag').textContent='Vector '+s.v+'. '+(q?'Current flag '+q+' — '+codes[q]+'. ':'')+(q0?'Prior year '+q0+' — '+codes[q0]+'. ':'')+'Orange points flag caution or mark the selected endpoint. Shading indicates modelled estimates before 2019. Gaps preserve missing values.';
 let c=p?.[0]==null?'No volume is published for this selection. Try Canada or another wood type.':label[metric]+' in '+format(ym)+' · '+units(p[0])+'.';
 if(p?.[0]!=null&&b?.[0]!=null)c+=' The same month a year earlier was '+units(b[0])+'. '+(p[0]===b[0]?'The rounded estimates match.':'A difference of '+units(Math.round(Math.abs(p[0]-b[0])*10)/10)+(p[0]>b[0]?' higher.':' lower.'));
 if(ym<'2020-01')c+=' Survey methods changed in January 2019.';
 $('compare').textContent=c;
 $('seasontitle').textContent=place+' · '+label[metric]+' · '+wood+' · '+format(ym).split(' ')[0]+' · 1,000 m³';
 $('regiontitle').textContent=format(ym)+' · '+label[metric]+' · '+wood+' · 1,000 m³';
 ranking('season',months.map((m,j)=>[m.slice(0,4),s.d[j],j]).filter(x=>months[x[2]].slice(-2)===ym.slice(-2)).reverse(),i,j=>$('month').value=j);
 ranking('regions',regions.map(r=>[r,read(metric,r).d[i],r]).sort((a,b)=>(b[1]?.[0]??-1)-(a[1]?.[0]??-1)),place,r=>$('region').value=r);
 $('pastTitle').textContent=place+' · '+format(ym).split(' ')[0]+' · historical softwood production';
 const old=Object.entries(OLD[place]||{}).filter(([m])=>m.slice(-2)===ym.slice(-2));
 $('older').replaceChildren(...old.map(([m,v])=>{const card=node('div');card.append(node('strong',m.slice(0,4)),node('p',value(v)));return card}));
 if(!old.length)$('older').textContent='This region has no earlier series in the archive.';
 $('coverage').textContent=place+' · '+wood+' · 1,000 m³ · '+months.length+' months. Missing values stay blank in downloads.';
 const rows=months.map((m,j)=>[m,...Object.keys(label).map(t=>read(t).d[j])]).reverse();
 $('rows').replaceChildren(...rows.map(([m,...a])=>{const row=node('tr');row.append(node('td',m),...a.map(x=>node('td',value(x))));return row}));
 $('export').onclick=()=>download('mill-shift.csv',[['month','region','category',...Object.keys(label).flatMap(t=>[t+'_thousand_m3',t+'_flag',t+'_vector'])],...rows.map(([m,...a])=>[m,place,wood,...a.flatMap((pt,k)=>[pt?.[0],pt?.[1],read(Object.keys(label)[k]).v])])]);
}
function choose(place,wood){$('region').value=place;$('wood').value=wood;$('month').value=months.length-1;metric='production';render()}
$('check').textContent='Checked '+date(MILLS.checked)+' · Latest month '+format(months.at(-1))+' · '+MILLS.editions+' saved edition'+(MILLS.editions===1?'':('s · '+num(MILLS.revised.length)+' values or flags revised since the previous distinct edition'))+'.';
$('region').onchange=$('wood').onchange=$('month').onchange=render;
$('zoom').onchange=graph;
$('slider').oninput=()=>{$('month').value=$('slider').value;render()};
$('bc').onclick=()=>choose('British Columbia','Total softwood');
$('spruce').onclick=()=>choose('Canada','Spruce, pine and fir');
$('hardwood').onclick=()=>choose('Quebec','Total hardwood');
window.addEventListener('resize',graph);
render();
