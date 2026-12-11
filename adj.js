// 지배주주 PBR 보정: 원본 data.json(D)을 받아 FN[c].k 배율로 PBR을 바꾸고 가치·미래·종합 점수를 다시 계산한다.
(function(G){
function adj(D,FN){const C=D.meta.cols,I={};C.forEach((k,i)=>I[k]=i);const R=D.rows;
 const g=(r,k)=>r[I[k]],s=(r,k,v)=>{r[I[k]]=v};
 const liqf=r=>(g(r,'liq')||0)>=10&&g(r,'big')!=='금융';
 const pct=(a,p)=>{const b=[...a].sort((x,y)=>x-y),h=(b.length-1)*p/100,l=Math.floor(h);return b[l]+(b[Math.min(l+1,b.length-1)]-b[l])*(h-l)};
 function wz(ref){const v=ref.filter(x=>x!=null&&isFinite(x));const lo=pct(v,5),hi=pct(v,95);const c=v.map(x=>Math.min(Math.max(x,lo),hi));const m=c.reduce((a,b)=>a+b,0)/c.length;const sd=Math.sqrt(c.reduce((a,b)=>a+(b-m)**2,0)/c.length);return x=>x==null||!isFinite(x)?null:(Math.min(Math.max(x,lo),hi)-m)/sd}
 function axis(ref,fs){const zs=fs.map(f=>wz(ref.map(f)));const raw=r=>{const v=fs.map((f,i)=>zs[i](f(r))).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const rr=ref.map(raw).filter(x=>x!=null),m=rr.reduce((a,b)=>a+b,0)/rr.length,sd=Math.sqrt(rr.reduce((a,b)=>a+(b-m)**2,0)/rr.length);return r=>{const x=raw(r);return x==null?null:(x-m)/sd}}
 const inv=v=>v&&v>0?1/v:null,lg=v=>v==null||v<=-1?null:Math.log(1+v),cl=(v,a,b)=>Math.min(Math.max(v,a),b);
 const isC=r=>String(g(r,'basis')||'').startsWith('컨센서스');
 const liq=R.filter(liqf),L1=liq.filter(isC);
 const fV=[r=>g(r,'ey'),r=>inv(g(r,'pbr'))],fF=[r=>g(r,'pbr_disc'),r=>lg(g(r,'per_gap'))];
 const tot=(Fp,Ff)=>{const zp=wz(L1.map(Fp)),zf=wz(L1.map(Ff));const f=r=>{const a=zp(Fp(r)),b=zf(Ff(r));return a==null||b==null?null:.3*a+.7*b};const v=L1.map(f).filter(x=>x!=null),m=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);return r=>{const x=f(r);return x==null?null:(x-m)/sd}};
 // 바꾸기 전 모델 값
 const V0=axis(liq,fV),F0=axis(L1,fF),old=new Map(R.map(r=>[r,{v:V0(r),f:F0(r)}]));
 const K0=rk();const ch=[];if(I.pbr_orig==null){I.pbr_orig=C.length;C.push('pbr_orig')}
 const disc=(r,p)=>{if(isC(r)){const pe=g(r,'per27');if(!(pe>0))return null;const rf=p/pe,ff=Math.exp(-0.34577+4.6525*cl(rf,0.01,0.5));return [rf,ff,Math.log(ff/p)]}return g(r,'fair_pbr')!=null?[null,null,g(r,'fair_pbr')/p-1]:null};
 R.forEach(r=>{const f=FN[g(r,'code')];if(!f||!f.k||!g(r,'pbr'))return;const p0=g(r,'pbr'),p=p0*f.k;ch.push(r);s(r,'pbr_orig',p0);
  const a=disc(r,p0),b=disc(r,p);s(r,'pbr',p);if(a&&b){if(b[0]!=null){s(r,'roef',b[0]);s(r,'pbr_fair_f',b[1])}if(g(r,'pbr_disc')!=null)s(r,'pbr_disc',g(r,'pbr_disc')+b[2]-a[2])}});
 if(!ch.length)return 0;
 const V1=axis(liq,fV),F1=axis(L1,fF);
 // z_가치, past, fwd 갱신 (원본 값 + 모델 변화분)
 const pT=r=>g(r,'past'),fT=r=>g(r,'fwd');const T0=tot(pT,fT);const t0=new Map(R.map(r=>[r,T0(r)]));
 R.forEach(r=>{const o=old.get(r),v1=V1(r);if(o.v!=null&&v1!=null&&g(r,'z_가치')!=null){const dv=v1-o.v;s(r,'z_가치',g(r,'z_가치')+dv);if(g(r,'past')!=null)s(r,'past',g(r,'past')+.4*dv)}
  const f1=F1(r);if(o.f!=null&&f1!=null&&g(r,'fwd')!=null)s(r,'fwd',g(r,'fwd')+(f1-o.f))});
 const T1=tot(pT,fT);
 R.forEach(r=>{if(isC(r)){const a=t0.get(r),b=T1(r);if(a!=null&&b!=null&&g(r,'total')!=null)s(r,'total',g(r,'total')+(b-a))}else if(g(r,'past')!=null&&g(r,'total')!=null)s(r,'total',g(r,'past'))});
 // 그룹 안 순위·백분위: 원본 값 + (새 순위 - 옛 순위)
 function rk(){const o=new Map();[true,false].forEach(c=>{const grp=R.filter(r=>isC(r)===c&&g(r,'total')!=null);const lq=grp.filter(liqf).map(r=>g(r,'total')).sort((a,b)=>a-b);
  grp.forEach(r=>{const x=g(r,'total');let lt=0,eq=0;for(const y of lq){if(y<x)lt++;else if(y===x)eq++}o.set(r,{p:(lt+eq/2)/lq.length})});
  [...grp].sort((a,b)=>g(b,'total')-g(a,'total')).forEach((r,i)=>o.get(r).k=i+1)});return o}
 const K1=rk();R.forEach(r=>{const a=K0.get(r),b=K1.get(r);if(!a||!b)return;if(g(r,'t_pct')!=null)s(r,'t_pct',Math.min(1,Math.max(0,g(r,'t_pct')+b.p-a.p)));if(g(r,'rank')!=null)s(r,'rank',Math.max(1,g(r,'rank')+b.k-a.k))});
 D.meta.adj={n:ch.length,note:'지주사·메모 종목 PBR을 지배주주 자본 기준으로 바꾸고 가치·미래·종합 점수 재계산'};
 return ch.length}
G.ADJPBR=adj})(typeof window!=='undefined'?window:globalThis);
