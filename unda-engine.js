/* UNDA 富邦人壽年年吉祥變額萬能壽險（甲型）試算引擎
   來源：建議書產出小幫手依富邦官方試算 Excel（und.xlsx）逐格還原，已與 Excel 對過多組案例（分毫不差），
   同南恩網站 UND 試算頁 https://gbnetwork168.github.io/nanen-home/und.html 使用的引擎。
   費率依據：保單條款 UNDX1151012 附表一（前置費用、超額保費費用、管理費）、附表五（每萬元淨危險保額月費率）、
   第 11 條最低比率；投保規則（115/10/12）保額倍數表。本檔只供房產活化頁 UNDA 選項使用，不影響 FPE 計算。 */
(function () {
"use strict";
const COI_M=[2.7e-05, 1.6e-05, 1.4e-05, 1.2e-05, 1e-05, 1e-05, 9e-06, 9e-06, 1e-05, 1e-05, 1e-05, 1.1e-05, 1.3e-05, 1.5e-05, 1.9e-05, 2.5e-05, 2.8e-05, 3.2e-05, 3.4e-05, 3.6e-05, 3.6e-05, 3.7e-05, 3.8e-05, 3.9e-05, 3.9e-05, 4.1e-05, 4.2e-05, 4.3e-05, 4.5e-05, 4.7e-05, 5.5e-05, 5.8e-05, 6.2e-05, 6.7e-05, 7.3e-05, 8.1e-05, 8.9e-05, 9.7e-05, 0.000106, 0.000116, 0.000127, 0.000139, 0.000151, 0.000164, 0.000178, 0.000201, 0.000217, 0.000234, 0.000252, 0.000271, 0.000289, 0.00031, 0.000332, 0.000356, 0.000382, 0.000422, 0.000451, 0.000484, 0.000519, 0.000557, 0.000622, 0.000667, 0.000718, 0.000774, 0.000837, 0.000939, 0.001019, 0.001112, 0.001218, 0.001336, 0.001542, 0.001686, 0.001843, 0.002014, 0.002202, 0.00239, 0.002617, 0.002866, 0.003141, 0.00344, 0.003765, 0.004115, 0.004493, 0.004904, 0.005353, 0.005846, 0.00639, 0.006989, 0.007625, 0.008296, 0.009068, 0.00996, 0.010845, 0.01181, 0.012861, 0.014007, 0.015257, 0.016619, 0.018104, 0.019723, 0.021487, 0.023356, 0.025282, 0.027328, 0.029495, 0.03178, 0.035252, 0.039026, 0.042712, 0.046549, 0.083333],COI_F=[2.1e-05, 1.2e-05, 1e-05, 9e-06, 8e-06, 7e-06, 7e-06, 7e-06, 6e-06, 6e-06, 6e-06, 6e-06, 6e-06, 7e-06, 8e-06, 1.1e-05, 1.2e-05, 1.3e-05, 1.4e-05, 1.5e-05, 1.5e-05, 1.6e-05, 1.6e-05, 1.7e-05, 1.7e-05, 2e-05, 2.1e-05, 2.2e-05, 2.3e-05, 2.4e-05, 2.6e-05, 2.8e-05, 3e-05, 3.2e-05, 3.4e-05, 3.7e-05, 4e-05, 4.3e-05, 4.6e-05, 5e-05, 5.5e-05, 5.9e-05, 6.4e-05, 6.9e-05, 7.4e-05, 8.5e-05, 9.1e-05, 9.8e-05, 0.000105, 0.000113, 0.000119, 0.000127, 0.000137, 0.000146, 0.000156, 0.00018, 0.000192, 0.000206, 0.000222, 0.000241, 0.000277, 0.0003, 0.000327, 0.000357, 0.000391, 0.000467, 0.000512, 0.000566, 0.000627, 0.000697, 0.00081, 0.0009, 0.001004, 0.001121, 0.001254, 0.001361, 0.001526, 0.001712, 0.001918, 0.002147, 0.002399, 0.002676, 0.002982, 0.003322, 0.003701, 0.004128, 0.004609, 0.005151, 0.00576, 0.00644, 0.007199, 0.008042, 0.008976, 0.010011, 0.011153, 0.012414, 0.013804, 0.015331, 0.017005, 0.018836, 0.020832, 0.022999, 0.025343, 0.027866, 0.030567, 0.033439, 0.037403, 0.041561, 0.046377, 0.051622, 0.083333],MUL_M=[[61,92],[61,92],[60,92],[58,92],[57,92],[57,92],[55,92],[54,92],[53,92],[52,92],[51,92],[50,92],[49,92],[48,92],[47,92],[46,92],[45,190],[44,190],[43,190],[43,190],[42,190],[41,185],[40,180],[40,175],[39,170],[38,165],[38,160],[37,155],[36,150],[35,145],[35,140],[34,135],[33,130],[33,125],[32,120],[31,115],[31,110],[30,105],[30,100],[29,95],[29,90],[28,85],[27,85],[27,80],[26,80],[26,75],[25,75],[25,70],[24,70],[24,65],[23,65],[23,60],[22,60],[22,55],[22,55],[21,50],[21,50],[20,45],[20,45],[19,40],[19,40],[18,35],[18,35],[17,30],[17,30],[16,25],[16,25],[16,25],[15,20],[15,20],[14,16]],MUL_F=[[69,92],[68,92],[66,92],[65,92],[65,92],[65,92],[61,92],[60,92],[59,92],[58,92],[57,92],[56,92],[55,92],[53,92],[52,92],[52,92],[50,240],[50,240],[49,240],[48,240],[47,240],[46,230],[45,225],[44,220],[43,215],[43,210],[41,200],[41,195],[40,190],[39,185],[39,180],[38,170],[37,165],[36,160],[36,155],[35,150],[34,140],[34,135],[33,130],[32,125],[32,120],[31,110],[31,105],[30,100],[29,95],[29,90],[28,90],[28,85],[27,85],[27,80],[26,80],[26,70],[25,70],[25,65],[24,65],[24,60],[23,60],[23,55],[22,55],[22,50],[21,50],[21,45],[20,45],[20,40],[19,40],[19,35],[18,35],[18,30],[17,30],[17,25],[16,25]];
const corridor=a=>a<=30?1.9:a<=40?1.6:a<=50?1.4:a<=60?1.2:a<=70?1.1:a<=90?1.02:1;
const rnd=(x,d=0)=>{const m=Math.pow(10,d);return Math.sign(x)*Math.floor(Math.abs(x)*m+0.5)/m;};
const SCH=[0.6,0.35,0.25,0.15,0.15,0];
const hpDisc=a=>a>=500000?.035:a>=300000?.03:a>=200000?.02:a>=150000?.015:a>=100000?.01:a>=60000?.005:0;
const exRate=p=>p>=1e7?.025:p>=5e6?.03:p>=2e6?.04:.05;
function runEngine(o){const n=o.n,months=n===1?[1]:n===2?[1,7]:n===4?[1,4,7,10]:[1,2,3,4,5,6,7,8,9,10,11,12];
const ann=o.prem*n,hd=hpDisc(ann),coi=o.sex==='M'?COI_M:COI_F,A=o.typ==='A';
const reg=o.reg&&o.reg.amt>0?o.reg:null;
const lump=o.lump&&o.lump.amt>0?o.lump:(o.single>0?{amt:o.single,s:1,e:1}:null);
const lumpMax=o.lumpMax==null?Infinity:o.lumpMax;
const csched=(y,m)=>{if(y>o.years||!months.includes(m))return 0;if(o.tpSched&&n===1)return (y>=o.tpSched.s&&y<=o.tpSched.e)?o.tpSched.amt:0;if(n===12&&y===1&&m===1)return o.prem*2;if(n===12&&y===1&&m===2)return 0;return o.prem;};
let divCap=0,divTot=0,divOut=null;let C=0,E=o.face,H=0,cumB=0,cumO=0,cumCs=0,cumP=0,cumQ=0,Pprev=0,yO=0,yP=0,yQ=0,lastPayO=0,y=1,m=1,a=o.age,first=true;const out=[];let acc={prem:0,coi:0,exp:0,div:0,reg:0,lump:0};
const rate=(cum,f)=>Math.max(SCH[Math.min(6,Math.max(1,Math.ceil(cum/ann)))-1]-hd-(f?(o.pd1!=null?o.pd1:o.pd):(o.pd2!=null?o.pd2:o.pd)),0);
for(let g=0;g<1400;g++){
 if(o.divPay&&m===1&&y>=o.divPay.s&&y<=o.divPay.e&&C>0){const want=o.divPay.amt;let d=Math.min(want,divCap);if(C-d<10000)d=Math.max(0,C-10000);d=Math.floor(d);divOut={want,paid:d,cap:divCap};divCap-=d;C-=d;divTot+=d;}
 const Cs=csched(y,m);cumCs+=Cs;
 const F=Cs-rnd(Cs*SCH[Math.min(6,Math.max(1,Math.ceil(cumCs/ann)))-1]);
 const Ds=(lump&&y>=lump.s&&y<=Math.min(lump.e,o.years))?lump.amt:0;const Gs=Ds-rnd(Ds*exRate(lump?lump.amt:0));
 const Es=(reg&&y>=reg.s&&y<=Math.min(reg.e,o.years))?reg.amt:0;const Hs=Es-rnd(Es*0.05);
 if(m===1){yO=0;yP=0;yQ=0;}
 const X=corridor(a);let O=Cs,P=0,Q=0;
 if(first){P=(Ds&&O*100>=Ds&&lump.amt<=lumpMax)?Ds:0;Q=(Es&&O*100>=P+Es)?Es:0;lastPayO=O;}
 else{
  if(O){const AM=A?Math.max(C+F,E):E+C+F;if(C===0||rnd((C+F)*X,8)>rnd(AM,8)||y>o.years||H+o.prem*(n===12?1:1)>6e7)O=0;}
  if(months.includes(m))lastPayO=O;
  if(o.divPay&&m===1&&divOut){if(O>0){O=divOut.paid;}else{C+=divOut.paid;divCap+=divOut.paid;divTot-=divOut.paid;divOut.paid=0;divOut.rejected=true;}}
  const AO=(n===12&&y===1&&m<=2)?1:((n===12?O:lastPayO)===o.prem?1:0);
  if(Ds){const done=yP>=lump.amt;const G2=done?0:Gs;const s=C+F+G2;const AQ=A?Math.max(s,E):E+s;
   if(!(AO===0||rnd(s*X,8)>rnd(AQ,8)||H+Cs+(done?0:Ds)>6e7||(yO+O)*100<yP+yQ+(done?0:Ds)||done))P=Ds;}
  if(Es){const Pn=P-rnd(P*exRate(P));const s=C+F+Pn+Hs;const AR=A?Math.max(s,E):E+s;
   if(!(AO===0||rnd(s*X,8)>rnd(AR,8)||H-cumB+Cs+P+Es>6e7||(yO+O)*100<yP+yQ+P+Es))Q=Es;}
 }
 cumO+=O;
 const U=rnd(O*rate(cumO,first))+rnd(P*exRate(P))+rnd(Q*exRate(Q));const V=(!first&&C===0)?0:100;const Y=O+P+Q-U-V;H+=O+P+Q;cumP+=P;cumQ+=Q;Pprev=P;yO+=O;yP+=P;yQ+=Q;
 const AC=first?Math.max(Y,0):Math.max(C+Y,0);
 const Z=first?(A?o.face-(O+P+Q-U):o.face):(A?Math.max(E-AC,0):E);
 const AB=(first||AC>0)?rnd(Z*coi[Math.min(a,110)]):0;
 let AJ=(AC-AB)*Math.pow(1+o.rate,1/12);
 divCap=Math.max(0,divCap+(AJ-(AC-AB)));
 const dv=o.dy>0?rnd(Math.max(AJ,0)*o.dy/12):0; AJ-=dv;
 let AG=0,B=0;
 if(m===12){const w=(o.wd||[]).find(w=>w.s<=y&&y<=w.e);if(w){AG=w.pct?rnd(Math.max(AJ,0)*w.pct):rnd(w.amt);}
  if(AG){let bad=AJ-AG<10000;if(A&&!first){const adj=AJ-AG>E?0:(AJ>E&&AJ-AG<E?E-(AJ-AG):AG);if(E-adj<0)bad=true;}B=bad?0:AG;}}
 const Cn=rnd(Math.max(AJ,0),8)-B;cumB+=B;let En=E;
 if(A){if(Cn>E)En=E;else if(Cn<E&&Cn+B>E)En=rnd(Cn);else if(Cn+B<E)En=E-B;}
 const D=Cn===0?0:rnd(A?Math.max(Cn,En):En+Cn);
 acc.adm=(acc.adm||0)+V;acc.tgt=(acc.tgt||0)+O;acc.prem+=O+P+Q;acc.reg+=Q;acc.lump+=P;acc.coi+=AB;acc.exp+=U;acc.div+=dv;
 C=Cn;E=En;first=false;
 if(m===12){out.push({y,age:a,prem:acc.prem,reg:acc.reg,lump:acc.lump,cum:H,wd:B,want:AG,av:rnd(C),death:D,face:E,coi:acc.coi,exp:acc.exp,div:acc.div,adm:acc.adm||0,tgt:acc.tgt||0,divPaid:divTot,divOut:divOut});divOut=null;acc={prem:0,coi:0,exp:0,div:0,reg:0,lump:0};
  if(C===0||a+1>=111)break;y++;m=1;a++;}else m++;
}return out;}

window.UNDA_ENGINE = { runEngine: runEngine, corridor: corridor, MUL_M: MUL_M, MUL_F: MUL_F, COI_M: COI_M, COI_F: COI_F, SCH: SCH, hpDisc: hpDisc, exRate: exRate, rnd: rnd };
})();
