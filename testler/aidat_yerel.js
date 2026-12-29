// Çevrimdışı JS davranış testi: gerçek bileşen sınıfları, sahte pencere/veri; ağ ve sunucu yok.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = path.join(__dirname, '../deneme-site');
const read = (p) => fs.readFileSync(path.join(ROOT,p), 'utf8');
let sayi = 0;
function check(ad, fn) { fn(); sayi++; console.log('GEÇTİ: '+ad); }
function load(name, globals={}) {
  class Logic {
    constructor(props={}) { this.props=props; this.state={}; }
    setState(p, cb) { Object.assign(this.state, typeof p==='function'?p(this.state):p); if(cb) cb(); }
  }
  let C;
  const window = { DC:{sinif:(_,f)=>C=f(Logic)}, ...globals };
  const context = vm.createContext({ window, document:{addEventListener(){},querySelector(){return null;},getElementById(){return null;}}, location:{pathname:'/',search:'',hash:''}, localStorage:{getItem(){return null;},setItem(){}}, navigator:{}, URLSearchParams, console, innerWidth:1280, innerHeight:800, scrollTo(){}, setInterval(){return 1;}, clearInterval(){}, setTimeout, clearTimeout });
  vm.runInContext(read('js/ayar.js'),context);
  vm.runInContext(read('sayfalar/'+name+'.dc.js'),context);
  return { c:new C({}), window, context };
}
const site = load('site');
const v=site.c.renderVals();
check('Ana sayfa varsayılan aidat',()=>assert.equal(v.aidatYazi,'4.000 TL'));
check('SSS kart',()=>assert.match(v.sss[0].cevap,/30 günlük üyelik 4\.000 TL/));
check('Başvuru ödeme tutarı ve buton',()=>{assert.equal(v.odeme.tutar,'4.000 TL');assert.match(v.uyeKartYazi,/4\.000 TL/);});
const siteHavale = load('site',{FCS:{bugun:'2026-12-29',etkinlikler:[],ayar:{aidat:4000,kart_odeme:false}}});
check('Havale SSS',()=>assert.match(siteHavale.c.renderVals().sss[0].cevap,/4\.000 TL.*Havale/));
const siteFarkli = load('site',{FCS:{bugun:'2026-12-29',etkinlikler:[],ayar:{aidat:4500,kart_odeme:true}}});
check('Merkezi fiyat değişirse site ve animasyon verisi de değişir',()=>{const x=siteFarkli.c.renderVals();assert.equal(x.aidatYazi,'4.500 TL');assert.equal(x.odeme.tutar,'4.500 TL');});
const member=load('uye');
const m=member.c.renderVals();
check('Üyelik yenileme ve mini TV',()=>{assert.equal(m.aidatYazi,'4.000 TL');assert.equal(m.tvSatir3,'4.000 TL');});
member.c.state.odemeler=[{tarih:'2026-10-01',yol:'Kart',tutar:3000}];
check('Önceki 3.000 TL ödeme olduğu gibi görünür',()=>assert.equal(member.c.renderVals().odemeler[0].tutar,'3.000 TL'));
const dekont=load('dekont');
check('Dekont varsayılan tutarı',()=>assert.equal(dekont.c.renderVals().odeme.tutar,'4.000 TL'));
const admin=load('yonetim');
check('Yönetimde elden ödeme varsayılanı',()=>{assert.equal(admin.c.AIDAT_YAZI,'4.000');assert.equal(admin.c.state.elden.tutar,'4.000');});
check('Dört animasyon güncel aidata bağlı',()=>{const pattern=/<span class="fu-tv-uc">\{\{ aidatYazi \}\}<\/span>/g;assert.equal((read('sayfalar/site.dc.html').match(pattern)||[]).length,3);assert.equal((read('sayfalar/uye.dc.html').match(pattern)||[]).length,1);});
check('Üyelik sözleşmesi',()=>assert.match(read('uyelik-kosullari/index.html'),/aylık 4\.000 TL aidat/));
async function hediyeKontrol(aidat) {
  const fields = { tur:{value:'uyelik'},tema:{value:'dogumgunu'},alici:{value:''},ad:{value:''},not:{value:''},yol:{value:'kart'},etkinlik:{value:''},adet:{value:'1'},addEventListener(){} };
  const nodes = new Map();
  const kok = { innerHTML:'',querySelector(s){if(s==='form')return fields;if(!nodes.has(s))nodes.set(s,{style:{},textContent:''});return nodes.get(s);} };
  const query = (data) => ({select(){return this;},eq(){return this;},order(){return this;},limit(){return this;},then(ok){return Promise.resolve({data}).then(ok);}});
  const window = {FC_AYAR:{},FC_ORTAK:{bugun:()=> '2026-12-29',sb:{from:n=>query(n==='ayarlar' && aidat!=null?[{anahtar:'aidat',deger:aidat}]:[]),rpc:()=>Promise.resolve({data:[]}),auth:{getSession:()=>Promise.resolve({data:{session:null}})}}}};
  await vm.runInNewContext(read('js/hediye.js'),{window,document:{getElementById:()=>kok},location:{search:'?tur=uyelik',hash:''},URLSearchParams,console});
  return {html:kok.innerHTML,total:nodes.get('.tutar').textContent};
}
(async()=>{
  for(const [input,expected] of [[null,'4.000 TL'],[4000,'4.000 TL'],[4500,'4.500 TL']]){
    const result=await hediyeKontrol(input);
    check('Hediye üyelik toplamı ('+(input??'varsayılan')+')',()=>{assert.equal(result.total,expected);assert.ok(result.html.includes(expected));});
  }
  console.log(sayi+' çevrimdışı JS kontrolü geçti.');
})().catch(e=>{console.error(e);process.exitCode=1;});
