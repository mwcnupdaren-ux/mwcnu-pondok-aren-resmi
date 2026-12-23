
(function(){
var PH=["/assets/img/img-a40aafe9.webp","/assets/img/img-897feccb.webp","/assets/img/img-6e2f9266.webp","/assets/img/img-da3baea3.webp","/assets/img/img-03a293b8.webp","/assets/img/img-5d1ae212.webp","/assets/img/img-6d655717.webp","/assets/img/img-ffb9a380.webp"];
/* Indeks foto cadangan terpakai untuk foto yang gagal dimuat (mis. aset lokal
   sudah dihapus di CMS). Mengikuti siklus di bawah agar tidak ada 404 berulang. */
var PH_FALLBACK_CYCLE=PH.slice(),PH_FALLBACK_N=0,PH_FALLBACK_MAX=800;
/* Gaya artikel dari CMS: hanya dua atribut data ini yang boleh membawa tampilan.
   Nilai selalu dibatasi (angka / arah), sehingga tidak ada CSS bebas dari konten. */
function artSpanStyle(el){var fs=el.getAttribute('data-fs'),al=el.getAttribute('data-al'),s='';if(fs&&/^\d{2}$/.test(fs)&&+fs>=12&&+fs<=72)s+='font-size:'+fs+'px;';if(al&&/^(left|center|right)$/.test(al))s+='text-align:'+al+';';return s;}
/* Aset lokal yang sudah dihapus dari repository; path ini tidak boleh dirender
   meskipun data CMS lama masih menyimpannya (menghindari 404 dan ikon rusak). */
var REMOVED_ASSETS=['/assets/img/img-1a2f09f7.webp'];
function phFallback(el){try{if(!el||el.getAttribute('data-phfb'))return;el.setAttribute('data-phfb','1');var src=PH_FALLBACK_CYCLE[PH_FALLBACK_N++%PH_FALLBACK_CYCLE.length]||PH[0];if(el.getAttribute('src')!==src)el.src=src}catch(e){}}
/* Delegasi capture: event error gambar tidak bubble, jadi didengar di fase capture.
   Mencegah ikon gambar rusak dan 404 berulang tanpa handler inline (CSP-friendly). */
document.addEventListener('error',function(ev){if(PH_FALLBACK_N>PH_FALLBACK_MAX)return;var t=ev.target;if(t&&t.tagName==='IMG')phFallback(t)},true);
var MW=window.MWC||{md:function(t,f,d){return d},set:function(){return null},grp:function(d){return d},tok:function(s){return s},raw:function(){return[]}};
function esc(s){return window.mwcEsc(s)}
function safeURL(s){s=String(s||'').trim();if(s.charAt(0)=='#'||(s.charAt(0)=='/'&&s.charAt(1)!='/'))return s;try{var u=new URL(s,location.href);if(u.protocol=='https:'||u.protocol=='http:'||u.protocol=='mailto:'||u.protocol=='tel:')return u.href}catch(e){}return '#'}
function imgURL(s){s=String(s||'').trim();if(/^\/(?!\/)[^\\"'<>]*$/.test(s))return s;try{var u=new URL(s,location.href);if(u.protocol=='https:'&&u.origin!==location.origin)return u.href}catch(e){}return ''}
function cleanHTML(html){var t=document.createElement('template'),tags='A ARTICLE B BLOCKQUOTE BR BUTTON CIRCLE DD DETAILS DIV DL DT EM FIGCAPTION FIGURE H1 H2 H3 H4 IFRAME IMG LI MARK OL OPTION P PATH POLYGON POLYLINE RECT S SMALL SPAN STRONG SUMMARY SVG TABLE TBODY TD TFOOT TH THEAD TR UL'.split(' '),attrs='class id role tabindex disabled scope aria-label aria-hidden aria-live aria-selected lang dir href src alt title target rel allowfullscreen viewbox d points cx cy r x y width height fill stroke-width stroke-linecap stroke-linejoin stroke-dasharray preserveaspectratio loading referrerpolicy style' .split(' ');t.innerHTML=String(html||'');[].forEach.call(t.content.querySelectorAll('*'),function(e){var tag=e.tagName.toUpperCase();if(tags.indexOf(tag)<0){e.replaceWith(document.createTextNode(e.textContent||''));return}if(tag=='IFRAME'&&!/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}(?:[?#].*)?$/.test(e.getAttribute('src')||'')){e.remove();return}if(tag=='SVG'&&e.querySelector('script,foreignObject')){e.remove();return}/* Snapshot statis: e.attributes itu live — menghapus atribut saat iterasi menyusutkan koleksi dan forEach melompati atribut berikutnya (onerror bisa lolos). */[].forEach.call([].slice.call(e.attributes),function(a){var n=a.name.toLowerCase(),v=a.value.trim();if(attrs.indexOf(n)<0&& !/^data-[a-z0-9_-]+$/i.test(n)){e.removeAttribute(a.name);return}if(n.slice(0,2)=='on'||n=='srcdoc'||n=='formaction'){e.removeAttribute(a.name);return}if(n=='href'||n=='src'){var ok=n=='href'?/^(#|https?:\/|mailto:|tel:|\/(?!\/))/i.test(v)&&!/[\\\x00-\x1f]/.test(v):/^(https?:\/|\/[^/])/i.test(v);if(tag=='IFRAME')ok=n=='src'&&/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}(?:[?#].*)?$/.test(v);if(ok&&n=='href')try{var u=new URL(v,location.href);ok=/^(https?:|mailto:|tel:)$/.test(u.protocol)||v.charAt(0)=='#'||v.charAt(0)=='/'&&v.charAt(1)!='/'}catch(ex){ok=false}if(!ok)e.removeAttribute(a.name)}if(n=='style'&&/(?:expression\s*\(|javascript\s*:|vbscript\s*:|data\s*:|@import|[<>])/i.test(v))e.removeAttribute(a.name)});if(tag=='A'&&e.getAttribute('target')=='_blank')e.setAttribute('rel','noopener noreferrer');/* Hanya span penanda artikel (data-fs/data-al) yang gayanya dibatasi ke tipografi. Span lain (mis. .kph kartu kegiatan, --bc logo banom) memakai style yang sudah disaring di atas; dulu semua span kehilangan style sehingga gambar kartu tampil kosong. */if(tag=='SPAN'&&(e.hasAttribute('data-fs')||e.hasAttribute('data-al'))){var _st=artSpanStyle(e);if(_st)e.setAttribute('style',_st);else e.removeAttribute('style')}});return t.innerHTML}
function put(el,html){if(el)el.innerHTML=cleanHTML(html)}
function fill(id,h){put(document.getElementById(id),h)}
/* Helper UI global: modul-modul terpisah (Konsultasi, Majelis, Zakat) memakai
   put/esc/cleanHTML yang sama agar selalu tersanitasi dan tidak ada ReferenceError. */
window.MWCUI={put:put,esc:esc,cleanHTML:cleanHTML};
function ph(u){if(!u)return null;u=imgURL(u);if(!u)return null;var i=PH.indexOf(u);if(i<0){PH.push(u);i=PH.length-1}return i}
/* phSafe: seperti ph(), tetapi menolak path aset lokal yang sudah dihapus.
   Wajib tersedia sebelum buildNews()/KC/G dijalankan (lihat urutan pemakaian). */
function liveImageURL(u){var s=imgURL(u);if(!s)return '';if(s.charAt(0)=='/'&&REMOVED_ASSETS.indexOf(s)>-1)return '';return s}
function phSafe(u){var s=liveImageURL(u);return s?ph(s):null}


(function(){var h=MW.set('hero')||{};
  var d=imgURL(h.cover_desktop||'');
  var m=imgURL(h.cover_mobile||'');
  if(d) document.documentElement.style.setProperty('--hcover-des', 'url("' + d + '")');
  if(m) document.documentElement.style.setProperty('--hcover-mob', 'url("' + m + '")');
})();
/* Laporan Keuangan: ringkasan utama, diagram arus kas, komposisi, rincian
   transaksi, riwayat impor, dan dokumen resmi. Semua angka berasal dari CMS;
   tidak ada angka contoh. */
(function(){
  var section=document.getElementById('kas-home');
  if(!section)return;
  var data=MW.set('kas')||{};
  function byId(id){return document.getElementById(id)}
  function setText(id,v){var el=byId(id);if(el)el.textContent=v}
  function num(v){
    if(typeof v==='number')return isFinite(v)?v:null;
    if(typeof v!=='string')return null;
    var s=v.trim().replace(/^rp\.?\s*/i,'').replace(/\s+/g,'');
    if(!s)return null;
    if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
    else if(/^-?\d+,\d+$/.test(s))s=s.replace(',','.');
    var n=Number(s);
    return isFinite(n)?n:null;
  }
  var curFmt=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
  function rp(v){
    if(v===null||v===undefined||!isFinite(Number(v)))return '';
    return curFmt.format(Math.round(Number(v))).replace(/\u00a0/g,' ');
  }
  function signedRp(v){return (v<0?'-':'')+rp(Math.abs(v))}
  function escText(v){return esc(String(v===null||v===undefined?'':v))}
  function clampText(v,max){v=String(v===null||v===undefined?'':v).replace(/\s+/g,' ').trim();return v.length>max?v.slice(0,max-1)+'\u2026':v}
  var BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  function fmtDate(s){
    s=clampText(s,40);
    var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if(m){var mi=+m[2];if(mi>=1&&mi<=12)return (+m[3])+' '+BLN[mi-1]+' '+m[1]}
    return s;
  }
  function docURL(s){
    s=String(s||'').trim();if(!s)return '';
    if(s.charAt(0)==='/'&&s.charAt(1)!=='/')return s;
    try{var u=new URL(s,location.href);if(u.protocol==='https:'||u.protocol==='http:')return u.href}catch(e){}
    return '';
  }
  function sizeLabel(n){
    n=Number(n);if(!isFinite(n)||n<=0)return '';
    var kb=n/1024;
    if(kb<1024)return Math.max(1,Math.round(kb))+' KB';
    return (kb/1024).toFixed(1).replace('.',',')+' MB';
  }

  var enabled=data.tampil===true;
  section.hidden=false;
  var empty=byId('kas-empty'),dash=byId('kas-dashboard');
  var periode=enabled?clampText(data.periode,80):'';
  var perEl=byId('kas-periode');
  if(perEl){perEl.textContent=periode;perEl.hidden=!periode}
  var upd=enabled?clampText(data.pembaruan,60):'';
  var updEl=byId('kas-updated');
  if(updEl){
    if(upd){updEl.textContent='Pembaruan terakhir: '+upd;updEl.hidden=false}
    else updEl.hidden=true;
  }

  /* Ringkasan angka. Saldo hanya dihitung bila saldo awal resmi tersedia. */
  var saldoAwal=num(data.saldo_awal),pemasukan=num(data.pemasukan),pengeluaran=num(data.pengeluaran),saldo=num(data.saldo),saldoDerived=false;
  if(enabled&&saldo===null&&saldoAwal!==null&&(pemasukan!==null||pengeluaran!==null)){
    saldo=saldoAwal+(pemasukan||0)-(pengeluaran||0);saldoDerived=true;
  }

  /* Arus kas bulanan */
  var months=[];
  if(enabled&&Array.isArray(data.arus_kas)){
    for(var mi=0;mi<data.arus_kas.length;mi++){
      var mo=data.arus_kas[mi];
      if(!mo||typeof mo!=='object')continue;
      var label=clampText(mo.bulan,32),inN=num(mo.masuk),outN=num(mo.keluar);
      if(!label)continue;
      inN=inN!==null&&inN>0?inN:0;outN=outN!==null&&outN>0?outN:0;
      if(!inN&&!outN)continue;
      months.push({bulan:label,masuk:inN,keluar:outN});
    }
    if(months.length>18)months=months.slice(-18);
  }

  /* Rincian transaksi */
  var txs=[];
  if(enabled&&Array.isArray(data.transaksi)){
    for(var ti=0;ti<data.transaksi.length&&txs.length<500;ti++){
      var t=data.transaksi[ti];
      if(!t||typeof t!=='object')continue;
      var uraian=clampText(t.uraian,160),jumlah=num(t.jumlah);
      if(!uraian||jumlah===null||jumlah<=0)continue;
      txs.push({tanggal:fmtDate(t.tanggal),uraian:uraian,out:t.jenis==='keluar'||t.jenis==='pengeluaran',jumlah:jumlah,kategori:t.kategori?clampText(t.kategori,60):''});
    }
  }

  /* Riwayat impor laporan */
  var arsip=[];
  if(enabled&&Array.isArray(data.laporan)){
    for(var ai=0;ai<data.laporan.length&&arsip.length<12;ai++){
      var r=data.laporan[ai];
      if(!r||typeof r!=='object')continue;
      var nama=clampText(r.nama,120)||'Laporan keuangan';
      var rec={nama:nama,diunggah:fmtDate(r.diunggah),periode:clampText(r.periode,80),baris:num(r.baris),sumber:clampText(r.sumber,60),pemasukan:num(r.pemasukan),pengeluaran:num(r.pengeluaran)};
      if(!rec.nama&&!rec.periode)continue;
      arsip.push(rec);
    }
  }

  /* Dokumen PDF resmi (laporan_pdf + tautan lama dokumen) */
  var docs=[],seenDoc={};
  function addDoc(url,nama,ukuran){
    var u=docURL(url);
    if(!u||seenDoc[u]||docs.length>=8)return;
    seenDoc[u]=1;
    docs.push({url:u,nama:clampText(nama,120)||'Dokumen laporan keuangan',ukuran:sizeLabel(ukuran)});
  }
  if(enabled){
    if(Array.isArray(data.laporan_pdf))data.laporan_pdf.forEach(function(d){if(d&&typeof d==='object')addDoc(d.url,d.nama,Number(d.ukuran)||0)});
    if(typeof data.dokumen==='string'&&data.dokumen.trim())addDoc(data.dokumen,'Dokumen laporan keuangan',0);
  }

  /* Total keseluruhan: gabungan seluruh periode laporan yang tersimpan.
     Riwayat "laporan" menjadi sumber utama; bila belum ada riwayat, angka
     periode berjalan dipakai sebagai satu periode. */
  function kasPeriodKey(s){return String(s||'').replace(/\s+/g,' ').trim().toLowerCase()}
  var gPeriods=[],gSeen={};
  if(enabled&&Array.isArray(data.laporan)){
    for(var gi=0;gi<data.laporan.length&&gPeriods.length<500;gi++){
      var gr=data.laporan[gi];
      if(!gr||typeof gr!=='object')continue;
      var grIn=num(gr.pemasukan),grOut=num(gr.pengeluaran);
      if(grIn===null&&grOut===null)continue;
      var grPeriode=clampText(gr.periode,80),grNama=clampText(gr.nama,120);
      var grKey=kasPeriodKey(grPeriode)?('p:'+kasPeriodKey(grPeriode)):(grNama?('n:'+kasPeriodKey(grNama)):'');
      if(grKey&&gSeen[grKey])continue;
      if(grKey)gSeen[grKey]=1;
      gPeriods.push({periode:grPeriode,masuk:grIn!==null?grIn:0,keluar:grOut!==null?grOut:0});
    }
  }
  if(enabled&&(pemasukan!==null||pengeluaran!==null)){
    var curPeriodKey=kasPeriodKey(periode),gMatched=null;
    if(curPeriodKey){
      for(var gm=0;gm<gPeriods.length;gm++){
        if(kasPeriodKey(gPeriods[gm].periode)===curPeriodKey){gMatched=gPeriods[gm];break}
      }
    }
    if(gMatched){
      gMatched.masuk=pemasukan!==null?pemasukan:0;
      gMatched.keluar=pengeluaran!==null?pengeluaran:0;
    }else if(!gPeriods.length){
      /* Data lama tanpa riwayat: periode berjalan menjadi satu-satunya periode. */
      gPeriods.push({periode:periode,masuk:pemasukan!==null?pemasukan:0,keluar:pengeluaran!==null?pengeluaran:0});
    }
  }

  var hasTotals=saldoAwal!==null||pemasukan!==null||pengeluaran!==null||saldo!==null;
  var hasContent=enabled&&(hasTotals||months.length>0||txs.length>0||arsip.length>0||docs.length>0);
  var note=byId('kas-keterangan');
  if(!hasContent){
    if(empty)empty.hidden=false;
    if(dash)dash.hidden=true;
    if(note)note.hidden=true;
    section.classList.add('kas-pending');
    return;
  }
  if(empty)empty.hidden=true;
  if(dash)dash.hidden=false;
  section.classList.remove('kas-pending');

  /* Kartu utama: saldo + pemasukan/pengeluaran/saldo awal */
  var hero=byId('kas-hero'),stats=byId('kas-stats');
  var anyStat=false;
  var saldoRow=byId('kas-saldo-row');
  if(saldoRow){
    if(saldo!==null){
      saldoRow.hidden=false;setText('kas-saldo',rp(saldo));
      if(saldo<0)saldoRow.classList.add('is-neg');else saldoRow.classList.remove('is-neg');
      var net=(pemasukan!==null&&pengeluaran!==null)?pemasukan-pengeluaran:null;
      var badge=byId('kas-saldo-badge');
      if(badge){
        if(net!==null&&net!==0){badge.textContent=net>0?'Surplus':'Defisit';badge.className='kas-balance-badge '+(net>0?'pos':'neg');badge.hidden=false}
        else badge.hidden=true;
      }
      setText('kas-balance-foot',saldoDerived?'Dihitung dari saldo awal + pemasukan \u2212 pengeluaran':'Saldo akhir periode laporan');
    }else saldoRow.hidden=true;
  }
  [['pemasukan',pemasukan,'kas-pemasukan-row','kas-pemasukan'],['pengeluaran',pengeluaran,'kas-pengeluaran-row','kas-pengeluaran'],['saldo_awal',saldoAwal,'kas-saldo-awal-row','kas-saldo-awal']].forEach(function(it){
    var row=byId(it[2]);
    if(!row)return;
    if(it[1]!==null){row.hidden=false;setText(it[3],rp(it[1]));anyStat=true}else row.hidden=true;
  });
  if(stats)stats.hidden=!anyStat;
  if(hero){
    hero.hidden=saldo===null&&!anyStat;
    hero.classList.toggle('kas-hero--solo',saldo===null||!anyStat);
  }

  /* Kartu total keseluruhan lintas periode */
  var globalBox=byId('kas-global');
  if(globalBox){
    if(gPeriods.length){
      var gTotalIn=0,gTotalOut=0;
      gPeriods.forEach(function(g){gTotalIn+=g.masuk;gTotalOut+=g.keluar});
      var gNet=gTotalIn-gTotalOut;
      setText('kas-global-in',rp(gTotalIn));
      setText('kas-global-out',rp(gTotalOut));
      setText('kas-global-net',signedRp(gNet));
      var gNetRow=byId('kas-global-net-row');
      if(gNetRow){
        gNetRow.classList.toggle('is-pos',gNet>0);
        gNetRow.classList.toggle('is-neg',gNet<0);
      }
      var gMeta='Akumulasi '+gPeriods.length+' periode laporan';
      if(gPeriods.length===1&&gPeriods[0].periode)gMeta+=' \u00b7 '+gPeriods[0].periode;
      setText('kas-global-meta',gMeta);
      globalBox.hidden=false;
    }else globalBox.hidden=true;
  }

  /* Diagram arus kas bulanan */
  var chartBox=byId('kas-flow-chart'),chartBody=byId('kas-chart-body'),chartDetails=byId('kas-chart-details'),chartRows=byId('kas-chart-rows');
  if(months.length){
    var maxVal=0,sumIn=0,sumOut=0;
    months.forEach(function(m){if(m.masuk>maxVal)maxVal=m.masuk;if(m.keluar>maxVal)maxVal=m.keluar;sumIn+=m.masuk;sumOut+=m.keluar});
    var bars='',rowsHtml='';
    months.forEach(function(m){
      var inH=m.masuk>0&&maxVal>0?Math.max(3,Math.round(m.masuk/maxVal*100)):0;
      var outH=m.keluar>0&&maxVal>0?Math.max(3,Math.round(m.keluar/maxVal*100)):0;
      bars+='<div class="kas-chart-col"><div class="kas-chart-bars" role="img" aria-label="'+escText(m.bulan+': pemasukan '+rp(m.masuk)+', pengeluaran '+rp(m.keluar))+'">'+
        '<span class="kas-bar in" style="height:'+inH+'%" title="Pemasukan: '+escText(rp(m.masuk))+'"></span>'+
        '<span class="kas-bar out" style="height:'+outH+'%" title="Pengeluaran: '+escText(rp(m.keluar))+'"></span></div><span class="kas-chart-label">'+escText(m.bulan)+'</span></div>';
      var diff=m.masuk-m.keluar;
      rowsHtml+='<tr><th scope="row">'+escText(m.bulan)+'</th><td>'+escText(rp(m.masuk))+'</td><td>'+escText(rp(m.keluar))+'</td><td class="'+(diff<0?'neg':'pos')+'">'+escText(signedRp(diff))+'</td></tr>';
    });
    rowsHtml+='<tr class="kas-table-total"><th scope="row">Total</th><td>'+escText(rp(sumIn))+'</td><td>'+escText(rp(sumOut))+'</td><td class="'+(sumIn-sumOut<0?'neg':'pos')+'">'+escText(signedRp(sumIn-sumOut))+'</td></tr>';
    if(chartBody)chartBody.innerHTML=bars;
    if(chartRows)chartRows.innerHTML=rowsHtml;
    if(chartDetails)chartDetails.hidden=false;
    setText('kas-chart-meta',months.length+' bulan \u00b7 total masuk '+rp(sumIn)+' \u00b7 keluar '+rp(sumOut));
    if(chartBox)chartBox.hidden=false;
  }else if(chartBox)chartBox.hidden=true;

  /* Komposisi kas: hanya bila pemasukan & pengeluaran sama-sama tersedia */
  var compBox=byId('kas-composition'),ring=byId('kas-ring'),compList=byId('kas-comp-list');
  var hasComp=pemasukan!==null&&pengeluaran!==null&&(pemasukan>0||pengeluaran>0);
  if(hasComp){
    var ratio=pemasukan>0?pengeluaran/pemasukan*100:100;
    var pctCapped=Math.max(0,Math.min(100,ratio));
    var pctLabel=Math.round(ratio);
    /* Rasio sangat besar (pengeluaran jauh melebihi pemasukan) tetap
       ditampilkan ringkas agar angka tidak meluber keluar lingkaran. */
    var pctText=ratio>999?'>999%':pctLabel+'%';
    if(ring){
      ring.style.setProperty('--kas-p',pctCapped.toFixed(1)+'%');
      ring.classList.toggle('is-over',ratio>100);
      ring.setAttribute('aria-label','Komposisi kas: pengeluaran '+(ratio>999?'lebih dari 999%':pctLabel+'%')+' dari pemasukan');
    }
    setText('kas-ring-pct',pctText);
    setText('kas-ring-label',pemasukan>0?'dari pemasukan':'tanpa pemasukan');
    setText('kas-comp-meta','Perbandingan pengeluaran terhadap pemasukan periode ini');
    var selisih=pemasukan-pengeluaran;
    var selLabel=selisih>0?'Surplus':selisih<0?'Defisit':'Seimbang';
    if(compList)compList.innerHTML=
      '<div><dt>Pemasukan</dt><dd class="in">'+escText(rp(pemasukan))+'</dd></div>'+
      '<div><dt>Pengeluaran</dt><dd class="out">'+escText(rp(pengeluaran))+'</dd></div>'+
      '<div><dt>'+selLabel+'</dt><dd class="'+(selisih<0?'neg':'pos')+'">'+escText(rp(Math.abs(selisih)))+'</dd></div>';
    if(compBox)compBox.hidden=false;
  }else if(compBox)compBox.hidden=true;

  var grid=byId('kas-grid');
  if(grid){
    var chartOn=!!(chartBox&&!chartBox.hidden),compOn=!!(compBox&&!compBox.hidden);
    grid.hidden=!(chartOn||compOn);
    grid.classList.toggle('kas-grid--single',chartOn!==compOn);
  }

  /* Rincian transaksi */
  var transBox=byId('kas-transactions'),transList=byId('kas-trans-list'),transMore=byId('kas-trans-more'),transMeta=byId('kas-trans-meta');
  if(txs.length){
    var LIMIT=8,shownCount=Math.min(LIMIT,txs.length);
    if(transMeta)transMeta.textContent=txs.length+' transaksi'+(txs.length>LIMIT?' \u00b7 '+shownCount+' terbaru ditampilkan':'');
    if(transList)transList.innerHTML=txs.map(function(t,i){
      return '<div class="kas-trans-item'+(i>=LIMIT?' kas-extra':'')+'"'+(i>=LIMIT?' hidden':'')+'>'+
        '<span class="kas-trans-dot '+(t.out?'out':'in')+'" aria-hidden="true"></span>'+
        '<div class="kas-trans-info"><b>'+escText(t.uraian)+'</b><span class="kas-trans-meta">'+(t.tanggal?'<span>'+escText(t.tanggal)+'</span>':'')+(t.kategori?'<span class="kas-trans-cat">'+escText(t.kategori)+'</span>':'')+'</span></div>'+
        '<span class="kas-trans-amount '+(t.out?'out':'in')+'">'+(t.out?'-':'+')+' '+escText(rp(t.jumlah))+'</span></div>';
    }).join('');
    if(transMore){
      if(txs.length>LIMIT){
        transMore.hidden=false;
        transMore.textContent='Lihat semua transaksi ('+txs.length+')';
        transMore.addEventListener('click',function(){
          if(transList)Array.prototype.forEach.call(transList.querySelectorAll('.kas-extra'),function(el){el.hidden=false});
          transMore.hidden=true;
          if(transMeta)transMeta.textContent=txs.length+' transaksi \u00b7 semua ditampilkan';
        });
      }else transMore.hidden=true;
    }
    if(transBox)transBox.hidden=false;
  }else if(transBox)transBox.hidden=true;

  /* Riwayat impor laporan */
  var arsipBox=byId('kas-arsip'),arsipList=byId('kas-arsip-list');
  if(arsip.length){
    if(arsipList)arsipList.innerHTML=arsip.map(function(r){
      var meta=[];
      if(r.diunggah)meta.push('Diunggah '+r.diunggah);
      if(r.periode)meta.push(r.periode);
      if(r.baris!==null&&r.baris>0)meta.push(r.baris+' baris');
      if(r.sumber)meta.push(r.sumber);
      var sums=[];
      if(r.pemasukan!==null)sums.push('<span class="in">Masuk '+escText(rp(r.pemasukan))+'</span>');
      if(r.pengeluaran!==null)sums.push('<span class="out">Keluar '+escText(rp(r.pengeluaran))+'</span>');
      return '<li class="kas-arsip-item"><div class="kas-arsip-main"><b>'+escText(r.nama)+'</b><small>'+escText(meta.join(' \u00b7 ')||'Rekaman laporan')+'</small>'+(sums.length?'<span class="kas-arsip-sums">'+sums.join('')+'</span>':'')+'</div><span class="kas-arsip-tag" aria-hidden="true">XLSX</span></li>';
    }).join('');
    if(arsipBox)arsipBox.hidden=false;
  }else if(arsipBox)arsipBox.hidden=true;

  /* Dokumen laporan PDF */
  var docsBox=byId('kas-docs'),docList=byId('kas-doc-list');
  if(docs.length){
    if(docList)docList.innerHTML=docs.map(function(d){
      return '<a class="kas-doc-item" href="'+escText(d.url)+'" target="_blank" rel="noopener"><span class="kas-doc-ico" aria-hidden="true">PDF</span><span class="kas-doc-meta"><b>'+escText(d.nama)+'</b><small>'+escText(d.ukuran||'Dokumen PDF')+'</small></span><span class="kas-doc-go" aria-hidden="true">\u2193</span></a>';
    }).join('');
    if(docsBox)docsBox.hidden=false;
  }else if(docsBox)docsBox.hidden=true;

  var footGrid=byId('kas-foot-grid');
  if(footGrid)footGrid.hidden=!(arsip.length||docs.length);

  if(note){
    var ket=enabled?String(data.keterangan||'').trim():'';
    if(ket){note.textContent=ket;note.hidden=false}else note.hidden=true;
  }
})();
var ICONS={"ambulans": "<path d=\"M10 10H6\"/><path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\"/><path d=\"M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14\"/><path d=\"M8 8v4\"/><path d=\"M9 18h6\"/><circle cx=\"17\" cy=\"18\" r=\"2\"/><circle cx=\"7\" cy=\"18\" r=\"2\"/>", "zakat": "<path d=\"M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16\"/><path d=\"m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\"/><path d=\"m2 13 6 6\"/>", "majelis": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>", "konsultasi": "<path d=\"M7.9 20A9 9 0 1 0 4 16.1L2 22Z\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>", "beasiswa": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\"/><path d=\"M22 10v6\"/><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\"/>", "kesehatan": "<path d=\"M11 2v2\"/><path d=\"M5 2v2\"/><path d=\"M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1\"/><path d=\"M8 15a6 6 0 0 0 12 0v-3\"/><circle cx=\"20\" cy=\"10\" r=\"2\"/>", "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/>", "kalender": "<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/>", "buku": "<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>", "hati": "<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>", "telepon": "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z\"/>", "lokasi": "<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>"};

// Cincin sembilan bintang (motif)
var s=document.getElementById('stars'),h='<circle r="96" fill="none" stroke="#2C5A47" stroke-width=".6"/><circle r="64" fill="none" stroke="#2C5A47" stroke-width=".6" stroke-dasharray="2 4"/>';
function star(cx,cy,R,r){var p=[];for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,d=i%2?r:R;p.push((cx+d*Math.cos(a)).toFixed(1)+','+(cy+d*Math.sin(a)).toFixed(1))}return '<polygon points="'+p.join(' ')+'" fill="#C79A1E"/>'}
for(var i=0;i<9;i++){var a=i*2*Math.PI/9-Math.PI/2;h+=star(80*Math.cos(a),80*Math.sin(a),i==0?11:8,i==0?4.5:3.2)}
if(s)put(s,h);
var I=['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z','M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z','M3 17l6-6 4 4 8-8 M15 7h6v6','M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z','M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8'];
[].forEach.call(document.querySelectorAll('.bento article'),function(a,i){var d=document.createElement('div');d.className='ic';put(d,'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+I[i]+'"/></svg>');a.insertBefore(d,a.firstChild)});
// Jam dan tanggal
/* Elemen tanggal/jam opsional: jangan sampai kegagalan satu elemen
   menghentikan seluruh js/app.js (berita, sidebar, rute, dsb). */
function tick(){var n=new Date();
var elJam=document.getElementById('jam');if(elJam)elJam.textContent=n.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}).replace('.',':');
var elMasehi=document.getElementById('masehi');if(elMasehi)elMasehi.textContent=n.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
try{var elHijri=document.getElementById('hijri');if(elHijri)elHijri.textContent=n.toLocaleDateString('id-ID-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'})}catch(e){}}
tick();setInterval(tick,30000);
var elYr=document.getElementById('yr');if(elYr)elYr.textContent=new Date().getFullYear();
var mb=document.getElementById('mb'),nv=document.getElementById('nv');
function setMenu(open){if(!nv||!mb)return;nv.classList.toggle('open',!!open);mb.setAttribute('aria-expanded',!!open);mb.setAttribute('aria-label',open?'Tutup menu navigasi':'Buka menu navigasi');var ml=mb.querySelector('.mb-label');if(ml)ml.textContent=open?'Tutup':'Menu';document.body.classList.toggle('nav-open',!!open)}
if(mb)mb.onclick=function(){setMenu(!nv.classList.contains('open'))};
if(nv)nv.addEventListener('click',function(e){var b=e.target.closest('.ddb'),a=e.target.closest('a');if(b){var item=b.closest('.dd'),open=!item.classList.contains('open');[].forEach.call(nv.querySelectorAll('.dd.open'),function(x){x.classList.remove('open');x.querySelector('.ddb').setAttribute('aria-expanded','false')});item.classList.toggle('open',open);b.setAttribute('aria-expanded',open);return}if(a){setMenu(false)}});
document.addEventListener('click',function(e){if(nv.classList.contains('open')&&!e.target.closest('header'))setMenu(false)});
document.addEventListener('keydown',function(e){if(e.key=='Escape'&&nv.classList.contains('open')){setMenu(false);mb.focus()}});
if(window.matchMedia){var menuMQ=window.matchMedia('(min-width:1101px)');if(menuMQ.addEventListener)menuMQ.addEventListener('change',function(e){if(e.matches)setMenu(false)});else if(menuMQ.addListener)menuMQ.addListener(function(e){if(e.matches)setMenu(false)})}
var hd=document.querySelector("header");var bar=document.getElementById("bar");function sc(){if(hd)hd.classList.toggle("sc",window.scrollY>24);if(!bar)return;var m=document.documentElement.scrollHeight-innerHeight;bar.style.width=(m>0?scrollY/m*100:0)+"%"}sc();addEventListener("scroll",sc,{passive:true});
// Tema
var r=document.documentElement,tb0=document.getElementById('theme');
function setT(d){r.setAttribute('data-theme',d?'dark':'light');tb0.textContent=d?'☀':'☾';try{localStorage.setItem('theme',d?'dark':'light')}catch(e){}}
var t0=null;try{t0=localStorage.getItem('theme')}catch(e){}
setT(t0==='dark');
tb0.onclick=function(){setT(r.getAttribute('data-theme')!='dark')};
// Pengurus
function L(r,a){return a.map(function(n){return [r,n]})}
var T=MW.grp({'Mustasyar':L('Mustasyar',['Dr. K.H. Syuhada, M.A.','Drs. K.H. Syarief Muawan, M.Pd.','Dr. K.H. M. Sobron Zayyan, S.Q., M.A','Dr. H. Edi Suharsongko, M.Pd.','K.H. Udan Maulana','H. Abdul Azis Noor','Dr. H. Budi Harsono, S.E., M.Si., CSP, CPM, CIISA','K.H. M. Jamil, S.Q., M.Pd.','K.H. M. Soleh Ma\'mun']),
'Syuriyah':[['Rois','K.H. Mohommad Toha, S.Ag']].concat(L('Wakil Rois',['K.H. Irfan Zaini Abbas','K.H. A. Misbah, S.Pd.I., M.Ag.','K. Sholeh Anas RJ']),[['Katib','KH. Abdul Ghofur, M.Pd.']],L('Wakil Katib',['M. Yusuf FHR, S.Sos.','Mustahdi, M.A.','Aprianif, Lc., M.A.','Zakaria Muslim, S.Pd.I.']),L('A\'wan',['Drs. H. Abdul Karim Jafar, MM.','Drs. H. Naidin Fathullah','Dr. H. Usman Shofi','Drs. Ahmad Muhsin','Abdul Rohim Masduqi','Dr. H. Ahmad Rifa\'i','M. Irfansyah','H. Imam Bajuri, S.Pd.I., M.Ag.','Zainudin, SQ.'])),
'Tanfidziyah':[['Ketua','H. Fathur Rahman']].concat(L('Wakil Ketua',['Drs. K.H.M. Junaidi, M.Pd.','Abdul Syukur, S.Q.','K.H. Soewardi Warman, S.H., M.H.','KH. M. Afif, M.Pd.','Ahmad Sairin, S.Pd.I. K.','Nasuha, S.Pd.I.']),[['Sekretaris','Dr. (HC) Ruslani, M.M.']],L('Wakil Sekretaris',['Nurhadi, S.Pd.I., M.Pd.','Suparman','Fahrial Hilal H.','Kholili','K. Tamam Khaulani','Awaludin, S.Sos., M.Pd.']),[['Bendahara','Ahmad Munir']],L('Wakil Bendahara',['M. Rizki, S.Kom.','Handoko','Muhidin','Gunawan, S.Pd.I.'])),
'Badan otonom':[['Pemuda','GP Ansor'],['Perempuan muda','Fatayat NU'],['Pelajar putra','IPNU'],['Pelajar putri','IPPNU']]});
var TOP={'Rois':1,'Katib':1,'Ketua':1,'Sekretaris':1,'Bendahara':1};
function ini(n){var w=n.split(',')[0].split(/\s+/).filter(function(x){return x&&!/^(dr|drs|k|kh|h|ust)\.?$/i.test(x)&&!/^\(hc\)$/i.test(x)&&!/^([a-z]\.)+$/i.test(x)});return ((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase()}
function hl(s,q){s=esc(s);if(!q)return s;try{return s.replace(new RegExp('('+String(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>')}catch(e){return s}}
function card(n,role,top,q,meta){return '<button type="button" class="person'+(top?' top':'')+'" data-p="'+esc(n)+'" data-r="'+esc(meta||role||'')+'"><span class="av" aria-hidden="true">'+ini(n)+'</span><span><b>'+hl(n,q)+'</b>'+(role?'<small>'+esc(role)+'</small>':'')+'</span></button>'}
function ft(k,r){var x=T[k].filter(function(p){return p[0]==r})[0];return x?x[1]:''}
function LC(r,n){return '<div class="lc"><span class="av">'+ini(n)+'</span><span><small>'+r+'</small><b>'+n+'</b></span></div>'}
var kph=document.querySelector('.pt img'),kn=ft('Tanfidziyah','Ketua');
put(document.getElementById('core'),'<div class="cl"><h3>Syuriyah</h3>'+LC('Rois',ft('Syuriyah','Rois'))+LC('Katib',ft('Syuriyah','Katib'))+'</div><div class="cl"><h3>Tanfidziyah</h3><div class="cg"><div class="lc k"><div class="ph">'+(kph?'<img alt="'+kn+'" src="'+kph.src+'">':ini(kn))+'</div><span><small>Ketua</small><b>'+kn+'</b></span></div><div class="cs">'+LC('Sekretaris',ft('Tanfidziyah','Sekretaris'))+LC('Bendahara',ft('Tanfidziyah','Bendahara'))+'</div></div></div>');
var tb=document.getElementById('tabs'),pn=document.getElementById('panel'),sq=document.getElementById('sq'),curT='Tanfidziyah';
function marks(k){[].forEach.call(tb.children,function(b){b.setAttribute('aria-selected',b.dataset.k==k)})}
function show(k){curT=k;sq.value='';var g=[],h='';
T[k].forEach(function(p){var l=g[g.length-1];if(l&&l[0]==p[0])l[1].push(p[1]);else g.push([p[0],[p[1]]])});
g.forEach(function(x){h+='<div class="grp"><h3>'+esc(x[0])+'<em>'+x[1].length+'</em></h3><div class="gl">'+x[1].map(function(n){return card(n,'',TOP[x[0]],'',x[0]+', '+k)}).join('')+'</div></div>'});
put(pn,h);marks(k)}
Object.keys(T).forEach(function(k){var b=document.createElement('button');b.dataset.k=k;put(b,esc(k)+'<small>'+T[k].length+'</small>');b.setAttribute('role','tab');b.onclick=function(){show(k)};tb.appendChild(b)});
sq.oninput=function(){var v=sq.value.trim().toLowerCase();if(!v){show(curT);return}
var r=[];Object.keys(T).forEach(function(k){T[k].forEach(function(p){if(p[1].toLowerCase().indexOf(v)>-1)r.push(card(p[1],p[0]+', '+k,TOP[p[0]],v))})});
put(pn,r.length?'<p class="sres" aria-live="polite">'+r.length+' pengurus cocok dengan &ldquo;'+esc(sq.value.trim())+'&rdquo;</p><div class="gl">'+r.join('')+'</div>':'<div class="empty-sk"><b>Tidak ada hasil</b><p>Tidak ada pengurus yang cocok dengan &ldquo;'+esc(sq.value.trim())+'&rdquo;. Periksa ejaan atau cari bagian lain.</p><button type="button" class="btn o2" data-reset>Reset pencarian</button></div>');marks('')};
sq.addEventListener('keydown',function(e){if(e.key=='Escape'&&sq.value){sq.value='';show(curT)}});
pn.addEventListener('click',function(e){
var rs=e.target.closest('[data-reset]');if(rs){sq.value='';show(curT);try{sq.focus()}catch(x){}return}
var b=e.target.closest('.person');if(!b)return;personOpen(b.getAttribute('data-p')||'',b.getAttribute('data-r')||'')});
function personOpen(name,role){
if(!name)return;
var p=String(role).split(', '),jab=p[0]||'',bag=p.slice(1).join(', ');
var h='<div class="pd"><span class="av" aria-hidden="true">'+ini(name)+'</span><div class="pd-id">'+(bag?'<span class="pd-kick">'+esc(bag)+'</span>':'')+'<h3>'+esc(name)+'</h3>'+(jab?'<p class="pd-role">'+esc(jab)+'</p>':'')+'</div></div>';
h+='<div class="pd-act"><button type="button" class="btn o2" data-copy="'+esc(name)+'">Salin nama</button><a class="btn" href="#kontak" data-close>Hubungi sekretariat</a></div>';
h+='<p class="pd-note">Pengurus MWCNU Pondok Aren, masa khidmat 2025 sampai 2030. Data dapat diperbarui melalui sekretariat.</p>';
openD(h)}
function skStats(){
var el=document.getElementById('skStats');if(!el)return;
var tot=0;Object.keys(T).forEach(function(k){tot+=T[k].length});
var rant=(MW.raw('ranting')||[]).length||11;
var rows=[['Pengurus',tot],['Syuriyah',T['Syuriyah'].length],['Tanfidziyah',T['Tanfidziyah'].length],['Ranting NU',rant]];
put(el,rows.map(function(x){return '<div class="sk-stat"><b>'+x[1]+'</b><small>'+x[0]+'</small></div>'}).join(''))}
document.addEventListener('keydown',function(e){
if(e.key!='/'||e.ctrlKey||e.metaKey||e.altKey)return;
var t=e.target||{};if(t.tagName&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;if(t.isContentEditable)return;
var s=document.getElementById('struktur');if(!s||s.hidden)return;
e.preventDefault();try{sq.focus()}catch(x){}});
skStats();
show('Tanfidziyah');
// Agenda
window.AG=MW.md('agenda',function(x){return{d:x.tanggal,t:x.judul,k:x.kategori||'',loc:x.lokasi||''}},[{d:"2026-09-15",t:"Lailatul Ijtima' di PRNU Pondok Karya",k:"Lailatul Ijtima'",loc:"Masjid Baiturrahim, Pondok Karya"},
{d:"2026-09-09",t:"Rapat Harian Tanfidziyah",k:"Rapat",loc:"Omah Singgah NU Alfath"},
{d:"2026-09-22",t:"Turba MWCNU Pondok Aren di PRNU Pondok Pucung",k:"Turba",loc:"Yayasan Islam Jam'iyyah Al-Munibin, Kel. Pondok Pucung"}]);
var AG=window.AG;
var BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function agDate(x){var p=x.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
function agFmt(d){return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)}
/* Berkas kalender .ics (pola sama dengan aplikasi Android MWC_ICS). */
function icsEsc(s){return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function icsEvent(a){var d=agDate(String(a&&a.d||''));if(isNaN(d.getTime()))return '';
var e=new Date(d.getTime()+86400000),stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
var uid='agenda-'+agFmt(d)+'-'+String(a.t||'mwcnu').toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,28)+'@mwcnupondokaren.or.id';
var lines=['BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+agFmt(d),'DTEND;VALUE=DATE:'+agFmt(e),'SUMMARY:'+icsEsc(a.t||'Agenda MWCNU Pondok Aren')];
if(a.loc)lines.push('LOCATION:'+icsEsc(a.loc));
var desc=a.k?'Kategori: '+a.k:'';if(desc)lines.push('DESCRIPTION:'+icsEsc(desc));
lines.push('END:VEVENT');return lines.join('\r\n')}
function icsCalendar(list){var ev=(Array.isArray(list)?list:[]).map(icsEvent).filter(Boolean);if(!ev.length)return '';
return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MWCNU Pondok Aren//Agenda//ID','CALSCALE:GREGORIAN','METHOD:PUBLISH'].concat(ev).concat(['END:VCALENDAR']).join('\r\n')+'\r\n'}
function icsSave(name,text){try{var b=new Blob([text],{type:'text/calendar;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u)},1500);return true}catch(e){return false}}
function icsBtn(a){return '<button type="button" class="ag-ics" data-ics-d="'+esc(a.d)+'" data-ics-t="'+esc(a.t)+'" data-ics-k="'+esc(a.k)+'" data-ics-loc="'+esc(a.loc)+'" aria-label="Unduh agenda '+esc(a.t)+' (.ics)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14"/></svg><span>Unduh .ics</span></button>'}
document.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('.ag-ics'):null;if(!b)return;e.preventDefault();
var a={d:b.getAttribute('data-ics-d')||'',t:b.getAttribute('data-ics-t')||'',k:b.getAttribute('data-ics-k')||'',loc:b.getAttribute('data-ics-loc')||''};
var text=icsCalendar([a]);if(!text)return;
var slug=String(a.t||'mwcnu').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'mwcnu';
icsSave('agenda-'+slug+'-'+String(a.d||'').replace(/[^0-9-]/g,'')+'.ics',text)});
function agCard(a,past){var d=agDate(a.d),e=new Date(d.getTime()+90000000);
a={d:String(a.d||''),t:String(a.t||''),k:String(a.k||''),loc:String(a.loc||'')};var map='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a.loc+', Pondok Aren, Tangerang Selatan');
var cal='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(a.t)+'&dates='+agFmt(d)+'/'+agFmt(e)+'&location='+encodeURIComponent(a.loc);
var locBtn=a.loc?'<a class="ag-loc" href="'+esc(map)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/></svg><span>Lihat lokasi</span></a>':'';
var calBtn=past?'':'<a class="pr ag-cal" href="'+esc(cal)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span>Tambah ke kalender</span></a>';
var icsBtnHtml=past?'':icsBtn(a);
var katChip=a.k?'<span class="chip ag-chip">'+esc(a.k)+'</span>':'';
var locP=a.loc?'<p class="ag-loc-text"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/></svg><span>'+esc(a.loc)+'</span></p>':'';
var actions=(locBtn||calBtn||icsBtnHtml)?'<div class="aga">'+locBtn+calBtn+icsBtnHtml+'</div>':'';
return '<article class="ag'+(past?' past':'')+'"><div class="agd" aria-label="'+d.getDate()+' '+BLN[d.getMonth()]+' '+d.getFullYear()+'"><b class="agd-num">'+d.getDate()+'</b><small class="agd-mon">'+BLN[d.getMonth()]+' '+d.getFullYear()+'</small></div><div class="agb">'+katChip+'<h3 class="ag-title">'+esc(a.t)+'</h3>'+locP+actions+'</div></article>'}
function agDraw(){var t0=new Date();t0.setHours(0,0,0,0);
var up=AG.filter(function(a){return agDate(a.d)>=t0}).sort(function(a,b){return agDate(a.d)-agDate(b.d)}),
ps=AG.filter(function(a){return agDate(a.d)<t0}).sort(function(a,b){return agDate(b.d)-agDate(a.d)});
var h='<h3 class="agh">Akan datang<em>'+up.length+'</em></h3>'+(up.length?up.map(function(a){return agCard(a,false)}).join(''):'<div class="ne"><span class="ne-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></span><span class="ne-copy"><b>Belum ada agenda mendatang</b><span>Agenda berikutnya akan tampil di sini.</span></span></div>');
if(ps.length)h+='<h3 class="agh">Sudah lewat<em>'+ps.length+'</em></h3>'+ps.map(function(a){return agCard(a,true)}).join('');
put(document.getElementById('agBox'),h)}
agDraw();
function agHomeCard(a,past){var d=agDate(a.d),e=new Date(d.getTime()+90000000);
a={d:String(a.d||''),t:String(a.t||''),k:String(a.k||''),loc:String(a.loc||'')};
var map='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a.loc+', Pondok Aren, Tangerang Selatan');
var cal='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(a.t)+'&dates='+agFmt(d)+'/'+agFmt(e)+'&location='+encodeURIComponent(a.loc);
var locBtn=a.loc?'<a class="ag-loc" href="'+esc(map)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/></svg><span>Lihat lokasi</span></a>':'';
var calBtn=past?'':'<a class="pr ag-cal" href="'+esc(cal)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span>Tambah ke kalender</span></a>';
var icsBtnHtml=past?'':icsBtn(a);
var katChip=a.k?'<span class="chip ag-chip">'+esc(a.k)+'</span>':'';
var locP=a.loc?'<p class="ag-loc-text"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/></svg><span>'+esc(a.loc)+'</span></p>':'';
var actions='<div class="aga">'+locBtn+calBtn+icsBtnHtml+'<a class="ag-more-hint" href="#agenda">Buka agenda &rarr;</a></div>';
return '<article class="ag ag-clickable'+(past?' past':'')+'" data-nav="#agenda" tabindex="0" role="link" aria-label="'+esc(a.t)+', buka daftar agenda"><div class="agd" aria-label="'+d.getDate()+' '+BLN[d.getMonth()]+' '+d.getFullYear()+'"><b class="agd-num">'+d.getDate()+'</b><small class="agd-mon">'+BLN[d.getMonth()]+' '+d.getFullYear()+'</small></div><div class="agb">'+katChip+'<h3 class="ag-title"><a href="#agenda">'+esc(a.t)+'</a></h3>'+locP+actions+'</div></article>'}
function homeAgendaDraw(){
  var today=new Date();today.setHours(0,0,0,0);
  var list=window.AG||AG;
  var upcoming=list.filter(function(a){return agDate(a.d)>=today}).sort(function(a,b){return agDate(a.d)-agDate(b.d)});
  var isUpcoming=upcoming.length>0;
  var targetItem=isUpcoming?upcoming[0]:list.filter(function(a){return agDate(a.d)<today}).sort(function(a,b){return agDate(b.d)-agDate(a.d)})[0];
  var h='';
  if(targetItem){
    h+='<div class="agenda-home-meta"><span class="agh-badge">'+(isUpcoming?'Agenda Terdekat':'Kegiatan Telah Berlangsung')+'</span></div>';
    h+='<div class="agenda-home-grid">'+agHomeCard(targetItem,!isUpcoming)+'</div>';
  }else{
    h+='<div class="agenda-home-empty"><div class="ag-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><circle cx="12" cy="14" r="2"/></svg></div><div class="ag-empty-copy"><b>Belum ada jadwal kegiatan</b><p>Jadwal kegiatan jam\'iyyah berikutnya akan dipublikasikan di sini setelah ditetapkan oleh pengurus.</p></div></div>';
  }
  var box=document.getElementById('homeAgenda');
  if(box){
    box.classList.toggle('has-items',!!targetItem);
    box.classList.toggle('is-empty',!targetItem);
    box.classList.add('is-single');
    box.classList.remove('is-duo','is-trio');
    put(box,h);
  }
}
window.homeAgendaDraw=homeAgendaDraw;
homeAgendaDraw();
var homeAgendaBox=document.getElementById('homeAgenda');
if(homeAgendaBox){
  homeAgendaBox.addEventListener('click',function(e){
    var card=e.target.closest('.ag-clickable');
    if(!card)return;
    if(e.target.closest('a, button'))return;
    var dest=card.getAttribute('data-nav')||'#agenda';
    go(dest);
  });
  homeAgendaBox.addEventListener('keydown',function(e){
    if(e.key==='Enter'||e.key===' '){
      var card=e.target.closest('.ag-clickable');
      if(card&&e.target===card){
        e.preventDefault();
        var dest=card.getAttribute('data-nav')||'#agenda';
        go(dest);
      }
    }
  });
}
// Program unggulan
var P=MW.md('program',function(x){return{t:x.judul||'',s:x.deskripsi||'',k:MW.lines(x.kegiatan),a:[x.tombol||'Tanya tentang program',safeURL(x.tautan||'#berita')]}},[{t:"Dakwah dan pengajian Aswaja",s:"Menguatkan pemahaman dan amaliah Ahlussunnah wal Jama'ah An-Nahdliyah melalui dakwah dan pengajian bersama warga.",k:["Lailatul Ijtima'","Yasin dan tahlil","Pengajian Aswaja","Doa penutup"],a:["Lihat berita kegiatan","#berita"]},
{t:"Penguatan ranting",s:"Mendampingi dan memperkuat koordinasi Pengurus Ranting NU di 11 kelurahan se-Pondok Aren.",k:["Tawaqufan di ranting","Silaturahmi pengurus dan ranting","11 Pengurus Ranting NU"],a:["Cari Pengurus Ranting","#ranting"]},
{t:"Media dan dakwah digital",s:"Menyebarkan informasi dan dakwah Islam yang menyejukkan, ramah, dan mempersatukan melalui kanal digital.",k:["Media Center NU Pondok Aren","TVNU Pondok Aren","NUPA Media"],a:["Tonton TVNU Pondok Aren","#video"]},
{t:"Silaturahmi dan tradisi",s:"Merawat kebersamaan keluarga besar NU serta tradisi keagamaan yang hidup di tengah masyarakat.",k:["Halal Bi Halal keluarga besar NU","Ramah tamah"],a:["Lihat dokumentasi kegiatan","#galeri"]},
{t:"Kaderisasi badan otonom",s:"Menguatkan kaderisasi dan kolaborasi badan otonom NU di tingkat Kecamatan Pondok Aren.",k:["GP Ansor","Fatayat NU","IPNU","IPPNU"],a:["Kenali badan otonom","#banom"]}]);
if(!P.length)P=[{t:'Program khidmat',s:'Informasi program akan diumumkan melalui MWCNU Pondok Aren.',k:[],a:['Lihat kabar kegiatan','#berita']}];
var PI=[I[0],I[4],'M2 4h20v13H2z M8 21h8 M12 17v4',I[3],I[2]];
var pl=document.getElementById('pl'),pd=document.getElementById('program-panel'),pi='';
pd.tabIndex=0;
function sv(d){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'}
function pshow(i,anim){var p=P[i];if(!p)return;pi=String(i);
[].forEach.call(pl.children,function(b,j){var selected=j==i;b.setAttribute('aria-selected',selected);b.tabIndex=selected?0:-1;if(selected&&pl.scrollWidth>pl.clientWidth){var bb=b.getBoundingClientRect(),rb=pl.getBoundingClientRect();if(bb.left<rb.left||bb.right>rb.right)pl.scrollTo({left:b.offsetLeft-(pl.clientWidth-b.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}});
pd.setAttribute('aria-labelledby','program-tab-'+i);
pd.setAttribute('aria-describedby','program-description-'+i);
var url=p.a[1],urlOK=/^#[-\w/]+$/.test(url)||/^https:\/\/(?:[\w-]+\.)+[\w-]+(?:[/?#][^\s]*)?$/i.test(url);if(!urlOK)url='#berita';
put(pd,'<div class="program-panel-top"><span class="program-step">Program '+('0'+(i+1)).slice(-2)+' <i>/ '+('0'+P.length).slice(-2)+'</i></span><span class="pbig">'+sv(PI[i%PI.length])+'</span></div><h3>'+esc(p.t)+'</h3><p>'+esc(p.s)+'</p>'+(p.k.length?'<div class="program-focus"><b>Fokus kegiatan</b><ul class="pk">'+p.k.map(function(k){return '<li>'+esc(k)+'</li>'}).join('')+'</ul></div>':'')+'<div class="program-actions"><a class="btn" id="program-wa" href="https://wa.me/6285161033689?text='+encodeURIComponent("Assalamu'alaikum, saya ingin bertanya tentang program "+p.t)+'" target="_blank" rel="noopener">Tanya lewat WhatsApp</a><a class="btn o" id="program-detail-link" href="'+esc(safeURL(url))+'">'+esc(p.a[0]||'Lihat detail')+' <span aria-hidden="true">→</span></a></div>');
var programDescription=pd.querySelector('p');if(programDescription)programDescription.id='program-description-'+i;
if(anim){pd.classList.remove('program-switching');void pd.offsetWidth;pd.classList.add('program-switching')}}
P.forEach(function(p,i){var b=document.createElement('button');b.id='program-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls','program-panel');b.setAttribute('aria-selected',i===0);b.tabIndex=i===0?0:-1;
put(b,'<span class="program-tab-num">'+('0'+(i+1)).slice(-2)+'</span><span class="pi">'+sv(PI[i%PI.length])+'</span><span class="program-tab-copy"><b>'+esc(p.t)+'</b><small>'+esc(p.s)+'</small></span><span class="program-tab-arrow" aria-hidden="true">→</span>');
b.onclick=function(){pshow(i,1)};b.onkeydown=function(e){var next=e.key==='ArrowDown'||e.key==='ArrowRight'?i+1:e.key==='ArrowUp'||e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?P.length-1:-1;if(next<0)return;e.preventDefault();next=(next+P.length)%P.length;pshow(next,1);pl.children[next].focus()};pl.appendChild(b)});
pshow(0,0);
// Video TVNU Pondok Aren: tambahkan baris [idVideo, judul, tanggal] di sini
var V=MW.md('video',function(x){return[MW.yt(x.youtube),x.judul,MW.tgl(x.tanggal)]},[["yTL2DYeYviA","Halal Bihalal: Tradisi Khas Indonesia yang Lahir dari Pemikiran Para Ulama NU","1 Mei 2026"],["MIhHbzD3RGk","Nahdlatul Ulama Tetap Relevan: Bagaimana Mereka Seimbangkan Tradisi dan Modernitas?","29 April 2026"],["ZDuEPPinBTA","Target Pembentukan Anak Ranting NU Se-Pondok Aren | Laporan Ketua Panitia HBH 2026","29 April 2026"],["iSc-NZLsOrY","Lahirnya Kebangkitan Ulama - DR. KH. Manarul Hidayat, MA.","8 Juli 2025"],["-Yb3fhDJiIU","Louncing QRIS | MWCNU Pondok Aren Langkah Maju dari Koin NU","7 Juli 2025"],["_GaNDmYqaL8","Turba MWCNU Pondok Aren di PRNU Jurangmangu Timur","5 September 2024"]],MW.byDate);
var homeVideos=V.filter(function(v){return/^[\w-]{11}$/.test(v[0])}).slice(0,3),homeVideoBox=document.getElementById('homeVideo');
if(homeVideos.length&&homeVideoBox){
  var videoHead=document.createElement('div');videoHead.className='home-video-heading';
  videoHead.innerHTML='<div><small>TVNU PONDOK AREN</small><h3>Video dokumentasi</h3></div><a href="#video">Lihat semua video <span aria-hidden="true">→</span></a>';
  var videoGrid=document.createElement('div');videoGrid.className='home-video-list';
  homeVideos.forEach(function(v){
    var videoCard=document.createElement('button');videoCard.type='button';videoCard.className='home-video-card';videoCard.setAttribute('aria-label','Putar video: '+v[1]);
    var videoArt=document.createElement('span');videoArt.className='home-video-art';videoArt.style.backgroundImage='url("https://i.ytimg.com/vi/'+encodeURIComponent(v[0])+'/hqdefault.jpg"),url("'+PH[0]+'")';
    var videoPlay=document.createElement('span');videoPlay.className='home-video-play';videoPlay.setAttribute('aria-hidden','true');var videoPlayIcon=document.createElement('span');videoPlayIcon.className='play';videoPlay.appendChild(videoPlayIcon);videoArt.appendChild(videoPlay);
    var videoInfo=document.createElement('span');videoInfo.className='home-video-info';var videoKicker=document.createElement('small');videoKicker.textContent='Video dokumentasi · TVNU';var videoTitle=document.createElement('b');videoTitle.textContent=v[1];var videoMeta=document.createElement('span');videoMeta.textContent=v[2];videoInfo.appendChild(videoKicker);videoInfo.appendChild(videoTitle);videoInfo.appendChild(videoMeta);videoCard.appendChild(videoArt);videoCard.appendChild(videoInfo);
    videoCard.onclick=function(){openD('<div class="vf"><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v[0])+'?autoplay=1&rel=0" title="'+esc(v[1])+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><h3 style="font-size:1.2rem;margin:14px 0 6px">'+esc(v[1])+'</h3><p style="margin:0;color:var(--mut)">TVNU Pondok Aren · '+esc(v[2])+'</p>')};
    videoGrid.appendChild(videoCard);
  });
  homeVideoBox.appendChild(videoHead);homeVideoBox.appendChild(videoGrid);
}
var vg=document.getElementById('vgrid');
V.forEach(function(v){if(!/^[\w-]{11}$/.test(v[0]))return;var b=document.createElement('button');b.setAttribute('aria-label','Putar: '+v[1]);
put(b,'<span class="vth"><span class="play"></span></span><span class="vt"><b>'+esc(v[1])+'</b><small>'+esc(v[2])+'</small></span>');
if(!/^[\w-]{11}$/.test(v[0]))return;
var im=new Image();im.alt='';im.loading='lazy';im.referrerPolicy='no-referrer';im.className='vi';
im.onerror=function(){im.remove()};im.src='https://i.ytimg.com/vi/'+v[0]+'/hqdefault.jpg';
var vth=b.querySelector('.vth');if(vth)vth.insertBefore(im,vth.querySelector('.play'));
b.onclick=function(){openD('<div class="vf"><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v[0])+'?autoplay=1&rel=0" title="'+esc(v[1])+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><h3 style="font-size:1.25rem;margin:14px 0 6px">'+esc(v[1])+'</h3><p style="margin:0 0 14px;color:var(--mut)">TVNU Pondok Aren, '+esc(v[2])+'</p><p><a class="x" style="float:none;margin:0;text-decoration:none" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+encodeURIComponent(v[0])+'">Buka di YouTube</a></p>')};
vg.appendChild(b)});
// Tampilan baru
var GM='Foto';
function setG(m){GM=m;document.getElementById('gfoto').hidden=m!='Foto';document.getElementById('gvid').hidden=m!='Video';[].forEach.call(document.getElementById('gmode').children,function(b){b.setAttribute('aria-selected',b.dataset.k==m)})}
var ICN={pin:'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',phone:'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',cal:'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4',mon:'M2 4h20v13H2z M8 21h8 M12 17v4'};
fill('feat',[[I[0],'Aswaja An-Nahdliyah','Dakwah yang menyejukkan'],[I[4],'11 Ranting','Hadir di setiap kelurahan'],[ICN.shield,'4 Badan otonom','Ansor, Fatayat, IPNU, IPPNU'],[ICN.phone,'Layanan sekretariat','Lewat WhatsApp dan email']].map(function(f){return '<div class="fi"><span class="fic">'+sv(f[0])+'</span><span><b>'+f[1]+'</b><small>'+f[2]+'</small></span></div>'}).join(''));
var KCF=[[7,"Halal Bi Halal","Omah Singgah NU Alfath","26 Apr 2026"],[PH[0],"Lailatul Ijtima'","PRNU Pondok Kacang Barat","7 Feb 2026"],[PH[6],"Silaturahmi pengurus","Halal Bi Halal keluarga besar NU","26 Apr 2026"],[PH[3],"Rangkaian acara","Majelis Taklim Annur","7 Feb 2026"]];
/* Foto CMS yang menunjuk aset lokal terhapus (REMOVED_ASSETS) diganti foto
   cadangan pada posisi yang sama agar kartu tidak tampil kosong. */
var KC=MW.md('kegiatan',function(x,i){var f=phSafe(x.foto);if(!f){var c=KCF[i];f=c?(typeof c[0]==='number'?(PH[c[0]]||''):c[0]):(PH[i%PH.length]||'')}return[f,x.judul,x.lokasi||'',x.tanggal||'']},KCF);
/* Lengkapi maksimal lima kartu dari dokumentasi Galeri yang nyata dan berbeda. */
if(KC.length<5){
  var _kcPhotos=KC.map(function(k){return typeof k[0]==='number'?(PH[k[0]]||''):String(k[0]||'')});
  var _kcTitles=KC.map(function(k){return String(k[1]||'').trim().toLowerCase()});
  var _kcGallery=MW.md('galeri',function(x){return[phSafe(x.foto),x.judul||'','','']},[[PH[1],"Sambutan di Lailatul Ijtima'",'','']]);
  _kcGallery.forEach(function(g){
    var photo=typeof g[0]==='number'?(PH[g[0]]||''):String(g[0]||''),title=String(g[1]||'').trim().toLowerCase();
    if(KC.length<5&&photo&&title&&_kcPhotos.indexOf(photo)<0&&_kcTitles.indexOf(title)<0){KC.push(g);_kcPhotos.push(photo);_kcTitles.push(title)}
  });
}
fill('kc',KC.map(function(k){
  var bg = typeof k[0] === 'number' ? (PH[k[0]] || '') : (k[0] || '');
  return '<a class="kcard" href="#galeri">'
    + '<span class="kph" style="background-image:url(\''+esc(bg)+'\')"></span>'
    + '<span class="kbadge"><span class="kdot"></span>Kegiatan</span>'
    + '<div class="kb">'
    + (k[3]?'<span class="kd"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'+esc(k[3])+'</span>':'')
    + '<b>'+esc(k[1])+'</b>'
    + (k[2]?'<small class="kloc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/></svg>'+esc(k[2])+'</small>':'')
    + '</div></a>';
}).join(''));
/* fill(cats) dihapus — seksi #jelajahi tidak lagi ada di beranda (T7) */
function go(h){if(!h)return;var p=pathDariRute(h);if(p){navigasi(p);return}if(location.hash==h)route();else location.hash=h}
document.getElementById('sb').onclick=function(){var r=document.getElementById('rq').value.trim(),sv=document.getElementById('rs').value;
if(r){q.value=r;draw();go('#ranting')}else if(sv.indexOf('|')>-1){var pp=sv.split('|');initGal();drawG(pp[1]);go(pp[0])}else go(sv)};
document.getElementById('rq').onkeydown=function(e){if(e.key=='Enter')document.getElementById('sb').click()};
document.getElementById('nb').onclick=function(){var t=document.getElementById('nm').value.trim();window.open('https://wa.me/6285161033689'+(t?'?text='+encodeURIComponent(t):''),'_blank','noopener')};
var VW=['program','banom-page','banom-profile','struktur','struktur-organisasi','pengurus','ranting','ranting-detail','agenda','berita','baca','galeri','sejarah','visi','layanan','majelis','konsultasi','unduh','kontak','ambulans','zis','daftar','profil','banom-gpansor','banom-fatayat','banom-ipnu','banom-ippnu'];


var LSV=MW.md('layanan',function(x){return x.tampil===false?null:{title:x.judul,desc:x.deskripsi||'',note:x.keterangan||'',icon:ICONS[x.ikon]||ICONS.info,link:x.tautan||'#layanan'}},[
{title:'Ambulans 24/7',desc:'Layanan ambulans gratis untuk warga NU Pondok Aren',icon:'<path d="M10 10H6"/><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14"/><path d="M8 8v4"/><path d="M9 18h6"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',link:'#ambulans'},
{title:'UPZ & Infaq',desc:'Zakat melalui UPZ, infaq dan sedekah melalui MWCNU',icon:'<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 13 6 6"/>',link:'#zis'},
{title:'Majelis Taklim',desc:'Pengajian rutin dan edukasi keagamaan',icon:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',link:'#majelis'},
{title:'Konsultasi Agama',desc:'Tanya jawab dan konsultasi keagamaan',icon:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',link:'#konsultasi'}
]);
/* Disembunyikan sementara. Untuk menampilkan kembali, pindahkan item ke dalam LSV di atas. */
var LSV_HIDDEN=[
{title:'Beasiswa & Pendidikan',desc:'Program beasiswa dan pendidikan anak',icon:'<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',link:'#layanan'},
{title:'Layanan Kesehatan',desc:'Pemeriksaan kesehatan dan layanan medis',icon:'<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',link:'#layanan'}
];
function layananCard(l){return '<a class="lycard" href="'+esc(safeURL(l.link))+'"><span class="lyic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+l.icon+'</svg></span><span><b>'+esc(l.title)+'</b><small>'+esc(l.desc)+'</small>'+(l.note?'<small class="ly-ket"><i>Keterangan</i>'+esc(l.note)+'</small>':'')+'</span></a>'}

// Badan Otonom NU
var BANOM=MW.md('banom',function(x){return{
  name:x.nama||'Badan Otonom',full:x.nama_lengkap||'',desc:x.deskripsi||'',
  bidang:x.bidang||'',logo:imgURL(x.logo)||'',initial:String(x.monogram||'').trim(),
  color:x.warna||'#17352A',ketua:x.ketua||'',kontak:x.kontak||'',
  kegiatan:MW.lines(x.kegiatan).map(function(l){return l.replace(/^(?:[•·*–—-]|\d+[.)])\s*/,'')}).filter(Boolean),link:safeURL(x.tautan||'')
}},[
{name:'GP Ansor',full:'Gerakan Pemuda Ansor',bidang:'Kepemudaan',desc:'Organisasi kepemudaan untuk pemberdayaan, keamanan, dan pengabdian masyarakat',initial:'GA',color:'#1B7A4A',ketua:'',kontak:'',kegiatan:['Pengajian dan kaderisasi pemuda','Pengamanan kegiatan jam\'iyyah','Pengabdian sosial masyarakat'],link:''},
{name:'Fatayat NU',full:'Fatayat Nahdlatul Ulama',bidang:'Perempuan',desc:'Organisasi perempuan muda untuk dakwah dan pemberdayaan keluarga',initial:'FN',color:'#C2185B',ketua:'',kontak:'',kegiatan:['Dakwah dan pengajian keluarga','Pemberdayaan ekonomi perempuan','Pendidikan dan kesehatan ibu'],link:''},
{name:'IPNU',full:'Ikatan Pelajar Nahdlatul Ulama',bidang:'Pelajar',desc:'Organisasi pelajar putra untuk pembinaan karakter dan kepemimpinan',initial:'IP',color:'#1565C0',ketua:'',kontak:'',kegiatan:['Kaderisasi pelajar NU','Kajian keislaman dan kebangsaan','Bakti sosial pelajar'],link:''},
{name:'IPPNU',full:'Ikatan Pelajar Putri Nahdlatul Ulama',bidang:'Pelajar',desc:'Organisasi pelajar putri untuk dakwah, pendidikan, dan pengembangan diri',initial:'PP',color:'#7B1FA2',ketua:'',kontak:'',kegiatan:['Kaderisasi pelajar putri','Kajian dan literasi','Pengembangan minat dan bakat'],link:''},
{name:'Pagar Nusa',full:'Pencak Silat Nahdlatul Ulama Pagar Nusa',bidang:'Seni Bela Diri',desc:'Badan otonom NU yang mewadahi pencak silat serta pembinaan karakter dan pengabdian kader.',initial:'PN',color:'#D8A62B',ketua:'',kontak:'',kegiatan:['Latihan pencak silat','Pembinaan karakter kader','Penampilan pada kegiatan NU'],link:''}
]);
if(!MW.managed('banom')&&!BANOM.some(function(b){return b.name.toLowerCase()==='pagar nusa'}))BANOM.push({name:'Pagar Nusa',full:'Pencak Silat Nahdlatul Ulama Pagar Nusa',bidang:'Seni Bela Diri',desc:'Badan otonom NU yang mewadahi pencak silat serta pembinaan karakter dan pengabdian kader.',initial:'PN',color:'#D8A62B',ketua:'',kontak:'',kegiatan:['Latihan pencak silat','Pembinaan karakter kader','Penampilan pada kegiatan NU'],link:''});
BANOM.forEach(function(b){if(!b.bidang)b.bidang='Lainnya';if(!b.kegiatan)b.kegiatan=[]});

/* ---------- Badan Otonom: halaman interaktif (route #banom) ---------- */
var BP={q:'',bidang:'Semua'};
function bpColor(b){return /^#[0-9a-f]{6}$/i.test(b.color)?b.color:'#17352A'}
function bpInitial(b){if(b.initial)return b.initial;var w=String(b.name||'').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);return((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase()}
function bpSlug(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
function bpLogo(b,cls){var c=bpColor(b);return '<span class="'+cls+'" style="--bc:'+c+'">'+(b.logo?'<img src="'+esc(b.logo)+'" alt="Logo '+esc(b.name)+'" loading="lazy">':'<b aria-hidden="true">'+esc(bpInitial(b))+'</b>')+'</span>'}
function bpMatch(b,q){if(!q)return true;return [b.name,b.full,b.desc,b.bidang,b.ketua,b.kontak].concat(b.kegiatan||[]).join(' ').toLowerCase().indexOf(q)>-1}
function bpList(){var q=BP.q.trim().toLowerCase();return BANOM.filter(function(b){return (BP.bidang==='Semua'||b.bidang===BP.bidang)&&bpMatch(b,q)})}
function bpStats(){var box=document.getElementById('bpStats');if(!box)return;var seen={};BANOM.forEach(function(b){seen[b.bidang]=1});var keg=BANOM.reduce(function(n,b){return n+(b.kegiatan?b.kegiatan.length:0)},0);put(box,[[String(BANOM.length),'Badan otonom'],[String(Object.keys(seen).length),'Bidang gerak'],[String(keg),'Kegiatan tercatat'],['2025–2030','Masa khidmat']].map(function(d){return '<div class="bp-stat"><b>'+esc(d[0])+'</b><small>'+esc(d[1])+'</small></div>'}).join(''))}
function bpChips(){var box=document.getElementById('bpChips');if(!box)return;var seen={},list=['Semua'];BANOM.forEach(function(b){if(!seen[b.bidang]){seen[b.bidang]=1;list.push(b.bidang)}});put(box,list.map(function(k){var on=BP.bidang===k;return '<button type="button" class="bp-chip'+(on?' on':'')+'" role="tab" aria-selected="'+on+'" data-bidang="'+esc(k)+'">'+esc(k)+'</button>'}).join(''))}
function bpCard(b){var i=BANOM.indexOf(b),keg=b.kegiatan||[];return '<button type="button" class="bp-card" data-i="'+i+'" style="--bc:'+bpColor(b)+'" aria-label="Buka profil '+esc(b.name)+'"><span class="bp-card-top">'+bpLogo(b,'bp-logo')+'<span class="bp-bidang">'+esc(b.bidang)+'</span></span><b class="bp-name">'+esc(b.name)+'</b>'+(b.full?'<small class="bp-full">'+esc(b.full)+'</small>':'')+'<span class="bp-desc">'+esc(b.desc)+'</span><span class="bp-foot"><span class="bp-count">'+(keg.length?keg.length+' kegiatan':'Profil singkat')+'</span><span class="bp-go">Lihat profil <span aria-hidden="true">→</span></span></span></button>'}
function bpDraw(){var grid=document.getElementById('bpGrid');if(!grid)return;var list=bpList();put(grid,list.map(bpCard).join(''));var empty=document.getElementById('bpEmpty');if(empty)empty.hidden=!!list.length;var n=document.getElementById('bpCount');if(n)n.textContent=list.length+' dari '+BANOM.length+' badan otonom'}
function bpContactWA(b){
  var d=String(b.kontak||'').replace(/\D/g,'');
  if(d.length<9)return '';
  if(d.indexOf('62')!==0)d='62'+d.replace(/^0+/,'');
  return 'https://wa.me/'+d+'?text='+encodeURIComponent("Assalamu'alaikum, saya ingin bertanya tentang "+b.name+" MWCNU Pondok Aren.");
}
function bpRender(i){
  var b=BANOM[i],box=document.getElementById('bpProfile');if(!b||!box)return;
  var keg=b.kegiatan||[],facts='';
  if(b.ketua)facts+='<div><dt>Ketua</dt><dd>'+esc(b.ketua)+'</dd></div>';
  if(b.kontak)facts+='<div><dt>Kontak</dt><dd>'+esc(b.kontak)+'</dd></div>';
  facts+='<div><dt>Bidang</dt><dd>'+esc(b.bidang)+'</dd></div>';
  var wa='https://wa.me/6285161033689?text='+encodeURIComponent("Assalamu'alaikum, saya ingin bertanya tentang "+b.name+" MWCNU Pondok Aren.");
  var kontak=bpContactWA(b);
  var link=b.link&&b.link!='#'?'<a class="btn o2" href="'+esc(b.link)+'"'+(b.link.charAt(0)=='#'?'':' target="_blank" rel="noopener"')+'>Tautan resmi</a>':'';
  var others=BANOM.map(function(x,k){return{k:k,b:x}}).filter(function(o){return o.k!==i}).slice(0,4);
  put(box,'<article class="bp-prof" style="--bc:'+bpColor(b)+'">'
    +'<div class="bp-prof-head">'+bpLogo(b,'bp-logo bp-logo-lg')+'<div class="bp-prof-id"><span class="bp-bidang">'+esc(b.bidang)+'</span><h1 class="bp-prof-name">'+esc(b.name)+'</h1>'+(b.full?'<p class="bp-prof-full">'+esc(b.full)+'</p>':'')+'</div></div>'
    +'<p class="bp-prof-desc">'+esc(b.desc)+'</p>'
    +'<dl class="bp-facts">'+facts+'</dl>'
    +'<div class="bp-prof-actions"><a class="btn" href="'+esc(wa)+'" target="_blank" rel="noopener">Tanya lewat WhatsApp</a>'+(kontak?'<a class="btn o2" href="'+esc(kontak)+'" target="_blank" rel="noopener">Chat pengurus</a>':'')+link+'<a class="btn o2" href="#kontak">Sekretariat</a></div>'
    +(keg.length?'<div class="bp-keg"><h2>Fokus kegiatan</h2><ol class="bp-keg-list">'+keg.map(function(k,n){return '<li><span class="bp-keg-n" aria-hidden="true">'+('0'+(n+1)).slice(-2)+'</span><p>'+esc(k)+'</p></li>'}).join('')+'</ol></div>':'')
    +'</article>'
    +(others.length?'<div class="bp-others"><h2>Badan otonom lainnya</h2><div class="bp-others-grid">'+others.map(function(o){return '<a class="bp-other" href="#banom/'+bpSlug(o.b.name)+'" style="--bc:'+bpColor(o.b)+'">'+bpLogo(o.b,'bp-logo')+'<span><b>'+esc(o.b.name)+'</b><small>'+esc(o.b.bidang)+'</small></span></a>'}).join('')+'</div></div>':''));
  try{document.title=b.name+' | Badan Otonom MWCNU Pondok Aren'}catch(e){}
  window.scrollTo(0,0);
}
(function(){var page=document.getElementById('banom-page');if(!page)return;var q=document.getElementById('bpq'),grid=document.getElementById('bpGrid'),chips=document.getElementById('bpChips');
if(q)q.addEventListener('input',function(){BP.q=q.value;bpDraw()});
if(chips)chips.addEventListener('click',function(e){var b=e.target.closest('[data-bidang]');if(!b)return;BP.bidang=b.getAttribute('data-bidang');bpChips();bpDraw()});
if(grid)grid.addEventListener('click',function(e){var b=e.target.closest('.bp-card');if(!b)return;var i=+b.getAttribute('data-i'),slug=bpSlug(BANOM[i]&&BANOM[i].name);go(slug?'banom/'+slug:'banom')});
var rs=document.getElementById('bpReset');if(rs)rs.onclick=function(){BP.q='';BP.bidang='Semua';if(q)q.value='';bpChips();bpDraw()};
document.addEventListener('keydown',function(e){if(e.key!='/'||e.ctrlKey||e.metaKey||e.altKey)return;var t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;if(!q||page.hidden)return;e.preventDefault();q.focus()});
bpStats();bpChips();bpDraw()})();

var bnmg=document.getElementById('banomgrid');if(bnmg){var h='';BANOM.forEach(function(b){h+='<a class="bncard" href="#banom/'+bpSlug(b.name)+'" aria-label="Lihat profil '+esc(b.name)+'" style="--bc:'+bpColor(b)+'"><span class="bnic" aria-hidden="true">'+(b.logo?'<img src="'+esc(b.logo)+'" alt="" loading="lazy">':esc(bpInitial(b)))+'</span><span class="bn-copy" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"><b>'+esc(b.name)+'</b></span><span class="bn-name">'+esc(b.name)+'</span></a>'});put(bnmg,h);if('IntersectionObserver' in window){var _bio=new IntersectionObserver(function(en,ob){if(en.some(function(e){return e.isIntersecting})){[].forEach.call(bnmg.querySelectorAll('.bncard'),function(c,i){c.classList.add('bn-anim');c.style.animationDelay=(i*90)+'ms'});_bio.disconnect()}},{threshold:.18});_bio.observe(bnmg)}}
var lys=document.getElementById('lyscroll');if(lys)put(lys,LSV.map(layananCard).join(''));
var KG=['program','berita','agenda','galeri'],programDD=document.querySelector('#nav-program')&&document.querySelector('#nav-program').closest('.dd');
function closeDD(){[].forEach.call(document.querySelectorAll('#nv .dd.open'),function(x){x.classList.remove('open');x.querySelector('.ddb').setAttribute('aria-expanded','false')})}
var NAV_PATH={top:'/',program:'/program',banom:'/banom',struktur:'/struktur','struktur-organisasi':'/struktur-organisasi',pengurus:'/struktur',ranting:'/ranting','ranting-detail':'/ranting',agenda:'/agenda',berita:'/berita',baca:'/berita',galeri:'/galeri',video:'/video',sejarah:'/sejarah',visi:'/visi-misi',layanan:'/layanan',majelis:'/majelis',konsultasi:'/konsultasi',unduh:'/unduh',kontak:'/kontak',ambulans:'/ambulans',zis:'/zis',daftar:'/daftar',profil:'/profil'};
function navPathOf(href){var s=String(href||'');if(!s)return '';if(s.charAt(0)==='#')return pathDariRute(s)||'';if(s.indexOf('#')>-1)return '';return s.replace(/\?.*$/,'')||''}
function mark(c){var target=typeof c==='string'&&c.charAt(0)==='/'?c:(NAV_PATH[c]||'');[].forEach.call(document.querySelectorAll('#nv a'),function(a){var on=!!target&&navPathOf(a.getAttribute('href'))===target;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});if(programDD)programDD.classList.toggle('on',KG.indexOf(c)>=0)}
/* ── Halaman profil: Sejarah & Visi (interaktif) ───────────────── */
function pgInline(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}
function pgParse(txt){
var secs=[],cur=null,ul=null;
String(txt||'').split(/\r?\n/).forEach(function(raw){
var l=raw.trim();if(!l)return;
if(/^#{1,3}\s+/.test(l)){cur={t:l.replace(/^#{1,3}\s+/,''),b:[]};secs.push(cur);ul=null;return}
if(!cur){cur={t:'',b:[]};secs.push(cur)}
if(/^[-*]\s+/.test(l)){var it=l.replace(/^[-*]\s+/,'');if(!ul){ul={u:[]};cur.b.push(ul)}ul.u.push(it);return}
ul=null;cur.b.push({p:l})});
return secs.filter(function(s){return s.t||s.b.length})}
function pgBlocks(b){return (b||[]).map(function(x){if(x.u)return '<ul>'+x.u.map(function(i){return '<li>'+pgInline(i)+'</li>'}).join('')+'</ul>';return '<p>'+pgInline(x.p)+'</p>'}).join('')}
var PG_DEF={sejarah:[
{t:'Sejarah Singkat',b:[{p:'MWCNU Pondok Aren adalah Majelis Wakil Cabang Nahdlatul Ulama di Kecamatan Pondok Aren, Kota Tangerang Selatan.'},{p:'Sebagai kepanjangan tangan PCNU Kota Tangerang Selatan, MWCNU menghimpun pengurus ranting, badan otonom, dan lembaga di tingkat kecamatan.'}]},
{t:'Khidmat',b:[{p:'MWCNU bertugas membina ranting di 11 kelurahan dan badan otonom NU di tingkat kecamatan.'},{p:'Khidmat dijalankan melalui dakwah dan pengajian Aswaja, pendidikan, layanan jam\'iyyah, serta pemberdayaan ekonomi umat.'}]}
],visi:[
{t:'Visi',b:[{p:'Terwujudnya masyarakat muslim Pondok Aren yang beriman, berilmu, dan berakhlak Aswaja An-Nahdliyah.'}]},
{t:'Misi',b:[{u:['Membina ranting dan badan otonom','Menguatkan dakwah dan pendidikan','Memberdayakan ekonomi umat']}]}
]};
function pgDoc(slug){
var row=null;(MW.raw('halaman')||[]).forEach(function(h){if(h&&h.slug==slug)row=h});
var secs=row?pgParse(row.isi):[];
if(!secs.length)secs=PG_DEF[slug]||[];
return {judul:(row&&row.judul)||'',foto:(row&&MW.safeImage?MW.safeImage(row.foto):'')||'',secs:secs}}
function pgToc(toc,items,page){
if(!toc)return;
put(toc,'<b class="pgtoc-h">Isi halaman</b>'+items.map(function(it,i){return '<a class="pgtoc-i" href="#'+page+'" data-toc="'+it.id+'"><em>'+('0'+(i+1)).slice(-2)+'</em><span>'+esc(it.t)+'</span></a>'}).join(''))}
var PGW=[],PGWon=0;
function pgWatch(root,toc,prog){
if(!root)return;
var e={root:root,toc:toc,prog:prog},i,rep=0;
for(i=0;i<PGW.length;i++)if(PGW[i].root===root){PGW[i]=e;rep=1;break}
if(!rep)PGW.push(e);
if(!PGWon){PGWon=1;addEventListener('scroll',pgScroll,{passive:true});addEventListener('resize',pgScroll)}
pgScroll()}
function pgScroll(){
if(!PGW.length)return;
var hd=document.querySelector('header'),off=(hd?hd.offsetHeight:0)+24;
PGW.forEach(function(w){
var sec=w.root.closest('.vw');if(sec&&sec.hidden)return;
var r=w.root.getBoundingClientRect();if(!r.height)return;
if(w.prog){var p=(off-r.top)/r.height;w.prog.style.width=(Math.max(0,Math.min(1,p))*100).toFixed(1)+'%'}
var act='';[].forEach.call(w.root.querySelectorAll('[data-sec]'),function(n){if(n.getBoundingClientRect().top-off<=14)act=n.id});
if(w.toc)[].forEach.call(w.toc.querySelectorAll('[data-toc]'),function(a){var on=a.getAttribute('data-toc')==act;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})})}
function pgAcc(e){
var b=e.target.closest('[data-acc]');if(!b)return;
var open=b.getAttribute('aria-expanded')=='true',p=b.nextElementSibling;
b.setAttribute('aria-expanded',open?'false':'true');
if(p)p.hidden=open}
function pgMilestones(){
var it=[
['28 Mei 2025','Kepengurusan masa khidmat 2025&ndash;2030 ditetapkan','SK PCNU Kota Tangerang Selatan No. 12/PC.01/A.II.01.03/1208/06/2025 menetapkan susunan pengurus MWCNU Pondok Aren untuk masa khidmat 2025 sampai 2030.'],
['7 Juli 2025','QRIS, langkah maju dari Koin NU','MWCNU Pondok Aren meluncurkan QRIS sebagai lanjutan program Koin NU agar infak jamaah lebih mudah dan tercatat rapi.'],
['26 April 2026','Halal Bi Halal keluarga besar NU','Silaturahmi pengurus, ranting, dan badan otonom di Omah Singgah NU Alfath dengan tema membumikan dakwah, menguatkan ranting, dan menjaga tradisi.']
];
return '<div class="tms" id="sj-jejak" data-sec><h2>Jejak langkah terbaru</h2><p class="tms-sub">Dirangkum dari arsip kegiatan dan dokumen organisasi MWCNU Pondok Aren.</p><div class="tms-l">'+it.map(function(x){
return '<div class="tms-i"><button type="button" class="tms-b" data-acc aria-expanded="false"><span class="tms-d">'+x[0]+'</span><span class="tms-t">'+x[1]+'</span><i aria-hidden="true"></i></button><div class="tms-p" hidden><p>'+x[2]+'</p></div></div>'}).join('')+'</div></div>'}
function pgRenderSejarah(){
var body=document.getElementById('sjBody');if(!body)return;
var doc=pgDoc('sejarah'),toc=document.getElementById('sjToc'),prog=document.getElementById('sjProg');
var ttl=document.querySelector('#sejarah .pgtitle');if(ttl&&doc.judul)ttl.textContent=doc.judul;
var st=document.getElementById('sjStats');
if(st)put(st,'<div><b>'+((MW.raw('ranting')||[]).length||11)+'</b><small>Ranting NU</small></div><div><b>'+((T['Badan otonom']||[]).length||4)+'</b><small>Badan otonom</small></div><div><b>2025&ndash;2030</b><small>Masa khidmat</small></div>');
var items=doc.secs.map(function(s,i){return {id:'sj-s'+(i+1),t:s.t||('Bagian '+(i+1))}});
var h='';
if(doc.foto)h+='<figure class="pgfig"><img src="'+esc(doc.foto)+'" alt="'+esc(doc.judul||'Dokumentasi MWCNU Pondok Aren')+'" loading="lazy"></figure>';
h+=doc.secs.map(function(s,i){return '<article class="tli" id="'+items[i].id+'" data-sec><span class="tlnum" aria-hidden="true">'+('0'+(i+1)).slice(-2)+'</span><div class="tlx"><h2>'+esc(items[i].t)+'</h2>'+pgBlocks(s.b)+'</div></article>'}).join('');
h+=pgMilestones();
put(body,h);
items.push({id:'sj-jejak',t:'Jejak langkah terbaru'});
pgToc(toc,items,'sejarah');
pgWatch(body,toc,prog);
if(!body.dataset.acc){body.dataset.acc='1';body.addEventListener('click',pgAcc)}}
function pgMisi(b){
var out='',n=0;
(b||[]).forEach(function(x){
if(x.u){out+='<div class="misi">'+x.u.map(function(t){n++;return '<div class="misi-i"><span class="misi-n" aria-hidden="true">'+('0'+n).slice(-2)+'</span><p>'+pgInline(t)+'</p></div>'}).join('')+'</div>'}
else out+='<p class="vlead">'+pgInline(x.p)+'</p>'});
return out}
function pgPrinciples(){
var P=[['Tawassuth','Moderat','Mengambil jalan tengah: tidak berlebihan dan tidak mengurangi, baik dalam beragama maupun bermasyarakat.'],
['I\'tidal','Adil dan lurus','Menempatkan segala sesuatu pada tempatnya serta konsisten pada kebenaran.'],
['Tasamuh','Toleran','Menghargai perbedaan pandangan dan budaya tanpa kehilangan identitas Ahlussunnah wal Jama\'ah.'],
['Tawazun','Seimbang','Menyeimbangkan dalil naqli dan aqli, serta urusan dunia dan akhirat.']];
return '<div class="vblock vprinc" id="vs-prinsip" data-sec><h2>Prinsip Aswaja An-Nahdliyah</h2><p class="vlead">Empat prinsip yang menjadi pegangan warga Nahdliyin dalam bersikap dan berkhidmat.</p><div class="prin">'+P.map(function(p){
return '<div class="prin-i"><button type="button" class="prin-b" data-acc aria-expanded="false"><span class="prin-ic" aria-hidden="true">'+p[0].charAt(0)+'</span><span class="prin-t"><b>'+p[0]+'</b><small>'+p[1]+'</small></span><i aria-hidden="true"></i></button><div class="prin-p" hidden><p>'+p[2]+'</p></div></div>'}).join('')+'</div></div>'}
function pgRenderVisi(){
var body=document.getElementById('vsBody');if(!body)return;
var doc=pgDoc('visi'),toc=document.getElementById('vsToc');
var ttl=document.querySelector('#visi .pgtitle');if(ttl&&doc.judul)ttl.textContent=doc.judul;
var items=[],h='';
if(doc.foto)h+='<figure class="pgfig"><img src="'+esc(doc.foto)+'" alt="'+esc(doc.judul||'MWCNU Pondok Aren')+'" loading="lazy"></figure>';
doc.secs.forEach(function(s,i){
var id='vs-s'+(i+1),t=s.t||('Bagian '+(i+1));
items.push({id:id,t:t});
if(/^visi\b/i.test(t)&&!s.b.some(function(x){return x.u})){
h+='<div class="vquote" id="'+id+'" data-sec><span class="vq-k">Visi</span><p>'+pgInline(s.b.map(function(x){return x.p||''}).join(' '))+'</p></div>'}
else if(/^misi\b/i.test(t)){h+='<div class="vblock" id="'+id+'" data-sec><h2>'+esc(t)+'</h2>'+pgMisi(s.b)+'</div>'}
else{h+='<div class="vblock" id="'+id+'" data-sec><h2>'+esc(t)+'</h2>'+pgBlocks(s.b)+'</div>'}});
h+=pgPrinciples();
put(body,h);
items.push({id:'vs-prinsip',t:'Prinsip Aswaja'});
pgToc(toc,items,'visi');
pgWatch(body,toc,null);
if(!body.dataset.acc){body.dataset.acc='1';body.addEventListener('click',pgAcc)}}
document.addEventListener('click',function(e){
var a=e.target.closest('[data-toc]');if(!a)return;
e.preventDefault();
var t=document.getElementById(a.getAttribute('data-toc'));if(!t)return;
var hd=document.querySelector('header'),off=(hd?hd.offsetHeight:0)+24;
scrollTo({top:t.getBoundingClientRect().top+scrollY-off,behavior:'smooth'})});
var SITE_TITLE=document.title;
var SITE_META={};['description','og:title','og:description','og:image','og:url','twitter:title','twitter:description','twitter:image'].forEach(function(k){var e=document.querySelector(k.indexOf('og:')===0?'meta[property="'+k+'"]':'meta[name="'+k+'"]');if(e)SITE_META[k]=e.getAttribute('content')||''});
var SITE_CANONICAL=document.querySelector('link[rel="canonical"]');var SITE_CANONICAL_URL=SITE_CANONICAL?SITE_CANONICAL.href:'';
function restoreSiteMeta(){document.title=SITE_TITLE;Object.keys(SITE_META).forEach(function(k){var e=document.querySelector(k.indexOf('og:')===0?'meta[property="'+k+'"]':'meta[name="'+k+'"]');if(e)e.setAttribute('content',SITE_META[k])});var canonical=document.querySelector('link[rel="canonical"]');if(canonical&&SITE_CANONICAL_URL)canonical.href=SITE_CANONICAL_URL}
var ROUTE_TITLES={
  program:'Program Khidmat | MWCNU Pondok Aren',
  'banom-page':'Badan Otonom NU | MWCNU Pondok Aren',
  'banom-profile':'Profil Badan Otonom | MWCNU Pondok Aren',
  struktur:'Struktur Pengurus | MWCNU Pondok Aren',
  'struktur-organisasi':'Struktur Organisasi | MWCNU Pondok Aren',
  pengurus:'Direktori Pengurus | MWCNU Pondok Aren',
  ranting:'Direktori Ranting | MWCNU Pondok Aren',
  'ranting-detail':'Direktori Ranting | MWCNU Pondok Aren',
  agenda:'Agenda Kegiatan | MWCNU Pondok Aren',
  berita:'Berita & Kabar | MWCNU Pondok Aren',
  galeri:'Galeri Kegiatan | MWCNU Pondok Aren',
  video:'TVNU Pondok Aren | MWCNU Pondok Aren',
  sejarah:'Sejarah | MWCNU Pondok Aren',
  visi:'Visi & Misi | MWCNU Pondok Aren',
  layanan:"Layanan Jam'iyyah | MWCNU Pondok Aren",
  majelis:'Majelis Taklim | MWCNU Pondok Aren',
  konsultasi:'Konsultasi Agama & Tanya Jawab | MWCNU Pondok Aren',
  unduh:'Unduh Aplikasi Android | MWCNU Pondok Aren',
  kontak:'Kontak & Sekretariat | MWCNU Pondok Aren',
  ambulans:'Layanan Ambulans | MWCNU Pondok Aren',
  zis:'Zakat (UPZ) & Infaq | MWCNU Pondok Aren',
  daftar:'Pendaftaran KTA | MWCNU Pondok Aren',
  profil:'Profil Saya | MWCNU Pondok Aren'
};
var _a11yNav=false,_a11yLiveT=0;
function setRouteTitle(v,kind){
  if(!v){try{document.title=SITE_TITLE}catch(e){}return}
  var key=kind||v;if(!ROUTE_TITLES[key])return;
  try{document.title=ROUTE_TITLES[key]}catch(e){}
}
function routeAnnounceLabel(v){
  if(!v)return 'Beranda';
  var t=document.title||'';
  return t.replace(/\s(?:[|—])\s+(?:MWCNU|Konsultasi|Badan Otonom|Direktori).*$/,'').trim()||'Halaman';
}
function a11yAfterRoute(v,h,anchorEl){
  setTimeout(function(){
    var root=null;
    if(anchorEl&&anchorEl.isConnected&&!anchorEl.hidden)root=anchorEl;
    if(!root&&h&&h!=='top'){var hashEl=document.getElementById(h);if(hashEl&&!hashEl.classList.contains('vw'))root=hashEl}
    if(!root&&v)root=document.getElementById(v);
    if(!root)root=document.getElementById('top');
    if(root&&root.hidden)root=document.getElementById('top');
    if(!root)return;
    /* Jangan pindahkan fokus ke belakang dialog yang sedang terbuka. */
    if(!document.querySelector('dialog[open]')){
      var head=root.querySelector&&root.querySelector('h1,h2,h3');
      var target=head||root;
      if(target&&!/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(target.tagName)){
        if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
        try{target.focus({preventScroll:true})}catch(e){try{target.focus()}catch(_){}}
      }
    }
    var live=document.getElementById('route-live');
    if(live){
      var msg='Halaman '+routeAnnounceLabel(v)+' ditampilkan.';
      clearTimeout(_a11yLiveT);
      if(live.textContent===msg)live.textContent='';
      _a11yLiveT=setTimeout(function(){live.textContent=msg},60);
    }
  },0);
}
function renderRouteNews(currentIndex,opts){var section=document.getElementById('route-news'),grid=document.getElementById('route-news-grid');if(!section||!grid||!N||!N.length)return;opts=opts||{};var exclude=opts.exclude||[],cat=opts.category||'';function ok(i){return i!==currentIndex&&exclude.indexOf(i)<0}
/* Hook "Berita pilihan" mengikuti berita TERBARU. Kandidat diambil dari
   seluruh daftar yang sudah diurutkan menurut tanggal ISO, bukan dari tiga
   entri pertama urutan CMS. Kategori aktif tetap diutamakan. */
var pool=N.filter(function(n,i){return ok(i)}).slice().sort(newsNewestFirst),picks=[];
if(cat&&cat!=='Semua'){pool.forEach(function(n){if(n[0]===cat&&picks.length<3)picks.push(n)})}
pool.forEach(function(n){if(picks.indexOf(n)<0&&picks.length<3)picks.push(n)});
picks=picks.slice(0,3);if(!picks.length){put(grid,'');if(opts.exclude)section.hidden=true;return}put(grid,picks.map(function(n){var i=N.indexOf(n),thumb=n[4]==null?'<span class="route-news-placeholder" aria-hidden="true"></span>':nImg(PH[n[4]],n[1],'');return '<a class="route-news-card" href="'+newsHref(n)+'">'+thumb+'<span class="route-news-copy"><small>'+esc(n[0])+' &middot; '+esc(n[2])+'</small><b>'+esc(n[1])+'</b></span></a>'}).join(''))}
var AD_POS_CLS={top:'ads-top',inline:'ads-inline',side:'ads-side',bottom:'ads-bottom',sambutan:'ads-sambutan'};
var AD_SIZE_CLS={leaderboard:'ads-leaderboard',billboard:'ads-billboard',rectangle:'ads-rectangle',halfpage:'ads-halfpage',mobile:'ads-mobile'};
function adInsertAfter(ref,node){if(ref&&ref.parentNode)ref.parentNode.insertBefore(node,ref.nextSibling)}
function adBox(ad,cfg){var box=document.createElement('aside');box.className='mwc-ad-slot '+(AD_POS_CLS[ad.pos]||'ads-top')+(AD_SIZE_CLS[ad.size]?' '+AD_SIZE_CLS[ad.size]:'');box.setAttribute('data-mwc-ad-slot','');box.setAttribute('aria-label','Iklan');var label=document.createElement('span');label.className='mwc-ad-label';label.textContent='Iklan';box.appendChild(label);
if(ad.mode==='Google AdSense'){var client=String(cfg.client||''),unit=String(ad.ad_slot||'');if(!/^ca-pub-\d{16}$/.test(client)||!/^\d{4,20}$/.test(unit))return null;var ins=document.createElement('ins');ins.className='adsbygoogle';ins.style.display='block';ins.setAttribute('data-ad-client',client);ins.setAttribute('data-ad-slot',unit);ins.setAttribute('data-ad-format','auto');ins.setAttribute('data-full-width-responsive','true');box.appendChild(ins);var push=function(){try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}};if(window.__MWC_ADSENSE_READY){push()}else{var loader=document.getElementById('mwc-adsense-loader');if(loader){loader.addEventListener('load',function(){window.__MWC_ADSENSE_READY=true;push()},{once:true})}else{loader=document.createElement('script');loader.id='mwc-adsense-loader';loader.async=true;loader.crossOrigin='anonymous';loader.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(client);loader.onload=function(){window.__MWC_ADSENSE_READY=true;push()};loader.onerror=function(){box.classList.add('mwc-ad-error')};document.head.appendChild(loader)}}
}else{var src=MW.safeImage(ad.image);if(!src)return null;var img=document.createElement('img');img.src=src;img.alt=String(ad.alt||'Iklan');img.loading='lazy';img.decoding='async';var href=String(ad.href||'').trim();if(href){var a=document.createElement('a');a.href=safeURL(href);a.rel='sponsored noopener';a.target='_blank';a.appendChild(img);box.appendChild(a)}else box.appendChild(img)}
return box}
function adInlineAnchors(body,host){
if(body)return [].filter.call(body.children,function(el){return el.tagName==='P'&&String(el.textContent||'').replace(/\s+/g,' ').trim()});
var paras=[].filter.call(host.children,function(el){return el.tagName==='P'&&String(el.textContent||'').replace(/\s+/g,' ').trim()});
if(paras.length)return paras;
var main=host.querySelector('.tlist')||host.querySelector('.pgmain')||host.querySelector('.pgbody')||host.querySelector('.pgblocks');
return main?[].filter.call(main.children,function(el){return el.tagName!=='SCRIPT'&&el.tagName!=='STYLE'&&!el.classList.contains('pgbar')&&!el.classList.contains('mwc-ad-slot')}):[];
}
/* Pilih paragraf sisip berdasarkan panjang teks kumulatif agar jarak iklan
   mengikuti proporsi isi, bukan sekadar nomor paragraf. */
function adWeightedSlots(anchors,count){
var n=anchors.length;if(!n||count<1)return [];
count=Math.min(count,n);
var lens=anchors.map(function(el){return Math.max(30,String(el.textContent||'').replace(/\s+/g,' ').trim().length)}),total=lens.reduce(function(a,b){return a+b},0),acc=0,cum=lens.map(function(x){acc+=x;return acc}),out=[],used={};
for(var j=1;j<=count;j++){
var target=total*j/(count+1),best=-1,bestScore=Infinity;
for(var i=0;i<n;i++){
if(used[i])continue;
if(i===n-1&&count>1&&n>2)continue;
var score=Math.abs(cum[i]-target),next=anchors[i].nextElementSibling;
if(next&&next.classList&&next.classList.contains('ar-inline'))score+=total*.03;
if(score<bestScore){bestScore=score;best=i}
}
if(best<0){for(var k=0;k<n;k++)if(!used[k]){best=k;break}}
if(best>=0){used[best]=1;out.push(best)}
}
return out.sort(function(a,b){return a-b});
}
function renderPrimaryAd(page){[].forEach.call(document.querySelectorAll('[data-mwc-ad-slot]'),function(e){e.remove()});if(!page)return;var cfg=MW.set('iklan')||{},rows=(cfg.slots||[]).filter(function(x){return x&&x.page===page&&x.active});
if(page==='beranda'){var adHome=document.getElementById('home-ad-sambutan'),adWrap=document.getElementById('home-ad-sambutan-wrap');if(adHome)adHome.hidden=true;if(!rows.length||!adWrap)return;adWrap.textContent='';for(var hi=0;hi<rows.length;hi++){var hr=rows[hi];if((hr.pos||'top')!=='sambutan')continue;var hbox=adBox(hr,cfg);if(hbox){adWrap.appendChild(hbox);if(adHome)adHome.hidden=false}}return}
if(!rows.length)return;var routeId=page==='banom'?(document.getElementById('banom-profile')&&!document.getElementById('banom-profile').hidden?'banom-profile':'banom-page'):page==='ranting'?(document.getElementById('ranting-detail')&&!document.getElementById('ranting-detail').hidden?'ranting-detail':'ranting'):page;var host=page==='baca'?document.getElementById('arBody'):document.querySelector('#'+routeId+' .wrap');if(!host)return;
var inlineAds=rows.filter(function(ad){return (ad.pos||'top')==='inline'});
rows.forEach(function(ad){var pos=ad.pos||'top';if(pos==='inline')return;var box=adBox(ad,cfg);if(!box)return;
if(pos==='side'){var side=page==='baca'?document.getElementById('arSide'):page==='berita'?document.getElementById('nside'):null;if(side)side.insertBefore(box,side.firstChild);return}
if(pos==='bottom'){host.appendChild(box);return}
if(page==='baca'){var anchor=host.querySelector('figure.af')||host.querySelector('.article-head');if(anchor){adInsertAfter(anchor,box)}else{host.insertBefore(box,host.firstChild)}return}
var head=host.querySelector('h1,h2');if(head){var anchor=head;while(anchor.parentNode&&anchor.parentNode!==host){anchor=anchor.parentNode}var next=anchor.nextElementSibling;while(next&&(next.classList.contains('lead')||next.classList.contains('toolbar')||next.classList.contains('pg-head')||next.classList.contains('pg-service-head'))){anchor=next;next=next.nextElementSibling}adInsertAfter(anchor,box)}else{host.insertBefore(box,host.firstChild)}});
if(!inlineAds.length)return;
if(page==='baca'){
var body=host.querySelector('.abody');if(!body)return;
var anchors=adInlineAnchors(body);
if(!anchors.length){var fallback=adBox(inlineAds[0],cfg);if(fallback)body.appendChild(fallback);return}
/* Halaman baca selalu mengisi minimal dua titik iklan isi artikel. Bila CMS
   hanya menyediakan satu bahan, iklan yang sama diulang di titik kedua;
   tambahkan baris posisi Tengah artikel untuk bahan berbeda tiap titik. */
var wanted=Math.max(2,inlineAds.length),placed=[];
for(var i=0;i<wanted;i++){var box=adBox(inlineAds[i%inlineAds.length],cfg);if(box)placed.push(box)}
if(!placed.length)return;
var idxs=adWeightedSlots(anchors,placed.length);
for(var j=0;j<idxs.length&&j<placed.length;j++){
var ref=anchors[idxs[j]],next=ref.nextElementSibling,slot=placed[j];
if(next&&next.classList&&next.classList.contains('ar-inline'))adInsertAfter(next,slot);else adInsertAfter(ref,slot);
}
return;
}
var anchors2=adInlineAnchors(null,host),placed2=[];
inlineAds.forEach(function(ad){var box=adBox(ad,cfg);if(box)placed2.push(box)});
if(!placed2.length)return;
if(!anchors2.length){host.appendChild(placed2[0]);return}
var idxs2=adWeightedSlots(anchors2,placed2.length);
for(var j2=0;j2<idxs2.length&&j2<placed2.length;j2++)adInsertAfter(anchors2[idxs2[j2]],placed2[j2]);
}
/* ===== RUTE BERSIH (alamat tanpa "#") =====
   Situs tetap satu halaman. vercel.json menulis ulang /konsultasi → /, lalu
   route() membaca location.pathname. Tautan lama berbasis "#" tetap dikenali
   dan alamatnya dirapikan tanpa memuat ulang halaman. */
var RUTE_PATH={program:'/program',banom:'/banom',struktur:'/struktur','struktur-organisasi':'/struktur-organisasi',pengurus:'/pengurus',ranting:'/ranting',agenda:'/agenda',berita:'/berita',baca:'/berita',galeri:'/galeri',video:'/video',sejarah:'/sejarah',visi:'/visi-misi',layanan:'/layanan',majelis:'/majelis',konsultasi:'/konsultasi',unduh:'/unduh',kontak:'/kontak',ambulans:'/ambulans',zis:'/zis',daftar:'/daftar',profil:'/profil'};
var PATH_RUTE={'/program':'program','/banom':'banom','/struktur':'struktur','/struktur-organisasi':'struktur-organisasi','/pengurus':'pengurus','/ranting':'ranting','/agenda':'agenda','/berita':'berita','/galeri':'galeri','/video':'video','/sejarah':'sejarah','/visi-misi':'visi','/layanan':'layanan','/majelis':'majelis','/konsultasi':'konsultasi','/unduh':'unduh','/kontak':'kontak','/ambulans':'ambulans','/zis':'zis','/daftar':'daftar','/profil':'profil'};
function pathDariRute(ref){
  var s=String(ref||'').replace(/^#/,'').replace(/^\/+/,'').replace(/\/+$/,'');
  if(!s)return'';
  if(RUTE_PATH[s])return RUTE_PATH[s];
  var m=s.match(/^(banom|ranting|pengurus|berita|konsultasi)\/([A-Za-z0-9_-]+)$/);
  if(m){if(m[1]==='berita'&&/^\d+$/.test(m[2]))return'';return'/'+m[1]+'/'+m[2]}
  return'';
}
function ruteDikenal(p){
  p=String(p||'/').replace(/\/+$/,'')||'/';
  if(p==='/'||PATH_RUTE[p])return p;
  return /^\/(?:banom|ranting|pengurus|berita|konsultasi)\/[A-Za-z0-9_-]+$/.test(p)?p:'';
}
function navigasi(url){
  if(!url)return;
  if(url===location.pathname+location.search+location.hash){_a11yNav=true;route();return}
  try{history.pushState(null,'',url)}catch(e){location.href=url;return}
  _a11yNav=true;route();
}
/* Rapikan tautan rute di DOM agar "salin tautan"/klik-kanan menghasilkan
   alamat bersih, bukan "#rute". Anchor dalam halaman (#ka-online dsb.) dibiarkan. */
function rapikanTautan(root){
  var scope=root||document,list=[];
  if(scope.nodeType===1&&scope.matches&&scope.matches('a[href]'))list.push(scope);
  list=list.concat([].slice.call(scope.querySelectorAll('a[href]')));
  [].forEach.call(list,function(a){
    if(a.hasAttribute('data-plain'))return;
    var href=a.getAttribute('href')||'',p='';
    if(href.charAt(0)==='#'||(href.charAt(0)==='/'&&href.charAt(1)!=='/'))p=pathDariRute(href);
    if(p&&p!==href)a.setAttribute('href',p);
  });
}
/* Modul lain (direktori, dll.) memakai helper yang sama agar tidak menulis
   tautan "#rute" baru dan tidak memaksa muat ulang halaman. */
window.MWC_RUTE={goto:navigasi,path:pathDariRute,dikenal:ruteDikenal,rapikan:rapikanTautan};
/* Konten yang dirender belakangan (berita, agenda, direktori) tetap memakai
   alamat bersih: setiap tautan baru dirapikan sekali saat masuk ke halaman. */
try{
  if('MutationObserver' in window&&document.body){
    var _rapikanQueue=[],_rapikanPending=false;
    new MutationObserver(function(ms){
      ms.forEach(function(m){[].forEach.call(m.addedNodes,function(n){if(n.nodeType===1)_rapikanQueue.push(n)})});
      if(_rapikanPending||!_rapikanQueue.length)return;
      _rapikanPending=true;
      requestAnimationFrame(function(){
        var q=_rapikanQueue;_rapikanQueue=[];_rapikanPending=false;
        q.forEach(function(n){try{rapikanTautan(n)}catch(e){}});
      });
    }).observe(document.body,{childList:true,subtree:true});
  }
}catch(e){}
function route(){var _focusNow=_a11yNav;_a11yNav=false;var h=location.hash.slice(1);try{h=decodeURIComponent(h)}catch(e){}
/* "#top" adalah anchor konten utama, bukan rute: bersihkan hash agar halaman aktif tetap tampil. */
if(h==='top'){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}h=''}
/* "#rute" lama → "/rute": alamat dirapikan tanpa memuat ulang halaman. */
if(h){var _rp=pathDariRute(h);if(_rp){if(_rp!==location.pathname){try{history.replaceState(null,'',_rp)}catch(e){}}h=_rp.slice(1)}}
var m='',anchorTarget=null,bIndex=-1,konsulSlug='';
if(!h){var pn=location.pathname.replace(/\/+$/,'')||'/';
 if(PATH_RUTE[pn])h=PATH_RUTE[pn];
 else{var kmp=pn.match(/^\/konsultasi\/([A-Za-z0-9_-]+)$/);if(kmp){h='konsultasi';konsulSlug=kmp[1]}else{var bmp=pn.match(/^\/(banom|ranting|pengurus|berita)\/([A-Za-z0-9_-]+)$/);if(bmp)h=bmp[1]+'/'+bmp[2]}}
}
var kmh=h&&h.match(/^konsultasi\/([A-Za-z0-9_-]+)$/);if(kmh){konsulSlug=kmh[1];h='konsultasi'}
/* FASE T5: alias rute lama halaman banom statis → halaman direktori dinamis.
   Hash di URL diubah langsung agar tautan lama tetap berfungsi. */
var LEGACY_BANOM={'banom-gpansor':'pac-gp-ansor-pondok-aren','banom-fatayat':'fatayat-nu','banom-ipnu':'ipnu','banom-ippnu':'ippnu'};
if(LEGACY_BANOM[h]){h='banom/'+LEGACY_BANOM[h];try{history.replaceState(null,'','/'+h)}catch(e){}}
var bm=h.match(/^\/?banom(?:\/([^\/]+))?\/?$/);
if(bm){var bslug=bm[1]||'';if(bslug)BANOM.forEach(function(b,i){if(bpSlug(b.name)===bslug)bIndex=i});h=bIndex>=0?'banom-profile':'banom-page'}
var target=h&&document.getElementById(h),parent=target&&target.closest('.vw');if(parent&&target!==parent){if(parent.hidden){anchorTarget=target;h=parent.id}else{target.scrollIntoView({behavior:'smooth',block:'start'});mark(parent.id);closeDD();return}}
if(h=='kontak'){try{restoreSiteMeta()}catch(e){}var contact=document.getElementById('kontak');if(contact){var ft=document.getElementById('site-footer'),rn=document.getElementById('route-news');contact.hidden=false;if(rn){rn.hidden=false;rn.classList.remove('is-berita')}var rnt=document.getElementById('route-news-title');if(rnt)rnt.textContent='Berita pilihan';renderRouteNews(-1);[].forEach.call(document.querySelectorAll('.ho'),function(e){e.hidden=true});var ids=['program','banom-page','banom-profile','struktur','struktur-organisasi','pengurus','agenda','berita','baca','galeri','ranting','sejarah','visi','layanan','majelis','konsultasi','unduh','ambulans','zis','daftar','profil','banom-gpansor','banom-fatayat','banom-ipnu','banom-ippnu'];ids.forEach(function(id){var v0=document.getElementById(id);if(v0)v0.hidden=true});document.body.classList.add('inview');mark('kontak');closeDD();renderPrimaryAd('kontak');window.scrollTo(0,0);try{setRouteTitle('kontak')}catch(e){}if(_focusNow)a11yAfterRoute('kontak','');return}}
if(h=='video'){h='galeri';m='Video'}else if(h=='galeri')m='Foto';
var mm=h.match(/^berita\/(\d+)$/),sm=mm?null:h.match(/^berita\/([A-Za-z0-9_-]+)$/);if(mm||sm)h='baca';else restoreSiteMeta();
var dm=h.match(/^pengurus\/([a-z0-9-]+)$/);if(dm)h='pengurus';
var rm=h.match(/^ranting\/([a-z0-9-]+)$/);if(rm)h='ranting-detail';
var v=VW.indexOf(h)>=0?h:'';
try{setRouteTitle(v,(v==='galeri'&&m==='Video')?'video':v)}catch(e){}
var footer=document.getElementById('site-footer');if(footer)footer.hidden=false;
var routeNews=document.getElementById('route-news');if(routeNews){routeNews.hidden=!v;routeNews.classList.toggle('is-berita',v==='berita')}
var mobileNews=isMobileNews();
var routeNewsTitle=document.getElementById('route-news-title');if(routeNewsTitle)routeNewsTitle.textContent=(v==='berita'&&mobileNews)?'Berita Rekomendasi':'Berita pilihan';
VW.forEach(function(id){document.getElementById(id).hidden=id!=v});
[].forEach.call(document.querySelectorAll('.ho'),function(e){e.hidden=!!v});document.body.classList.toggle('inview',!!v);
if(m)setG(m);if(mm||sm){var _ref=mm?mm[1]:sm[1];if(articleByRef(_ref)){/* Render penuh dari data klien: SSR hanya cangkang awal/cadangan tanpa JS. */renderArticle(_ref)}else{var _sr=document.getElementById('arBody');if(!(_sr&&_sr.getAttribute('data-server-rendered')==='true'))renderArticleMissing()}}else if(v==='baca')renderArticleMissing();if(v){if(v==='berita')renderRouteNews(-1,{category:curCat,exclude:newsPickIdx});else renderRouteNews(articleIndex(mm?mm[1]:sm?sm[1]:-1))}var adPage=(v==='banom-page'||v==='banom-profile')?'banom':v==='ranting-detail'?'ranting':v||'beranda';if(anchorTarget){window.scrollTo(0,0);requestAnimationFrame(function(){anchorTarget.scrollIntoView({behavior:'smooth',block:'start'})})}else if(h=='sambutan'){var sb=document.getElementById('sambutan');if(sb)sb.scrollIntoView()}else if(!v&&h&&h!='top'&&document.getElementById(h)){document.getElementById(h).scrollIntoView({behavior:'smooth',block:'start'})}else window.scrollTo(0,0);mark(v=='baca'?'berita':((v=='banom-page'||v=='banom-profile')?'banom':(v=='struktur-organisasi'?'struktur-organisasi':(v=='pengurus'?'struktur':(v=='ranting-detail'?'ranting':((v=='galeri'&&m==='Video')?'video':(v||'top')))))));closeDD();
if(v=='banom-profile')bpRender(bIndex);
if(v=='sejarah')pgRenderSejarah();
if(v=='visi')pgRenderVisi();
if(v=='struktur')skStats();
if(v=='program')pshow(0,0);
if(v=='daftar'&&window.MWC_KARTU){window.MWC_KARTU.draw();if(window.MWC_KARTU.refresh)window.MWC_KARTU.refresh()}
if(v=='unduh'&&window.MWC_UNDUH)window.MWC_UNDUH.render();
if(v=='galeri')initGal();
if(window.MWCDIR)window.MWCDIR.route(v,dm?dm[1]:rm?rm[1]:'');
try{if(window.__mwcKonsulDetail)window.__mwcKonsulDetail(v==='konsultasi'?konsulSlug:'')}catch(e){}
/* Slot iklan dipasang setelah semua isi halaman dirender agar tidak terhapus
   oleh penulisan ulang konten (sejarah, visi, banom, ranting). */
renderPrimaryAd(adPage);
/* Setelah isi halaman dirender: rapikan tautan rute di DOM, tutup menu
   seluler (navigasi kini tanpa muat ulang), dan segarkan bilah bawah. */
try{rapikanTautan(document)}catch(e){}
try{setMenu(false)}catch(e){}
try{if(window.__mwcAct)window.__mwcAct()}catch(e){}
try{if(window.__mwcProfil)window.__mwcProfil()}catch(e){}
if(_focusNow)a11yAfterRoute(v,h,anchorTarget);}
addEventListener('hashchange',route);
/* Klik tautan rute memakai pushState: alamat bersih, tanpa muat ulang halaman.
   Ctrl/Cmd/Shift/tengah tetap membuka tab baru seperti biasa. */
document.addEventListener('click',function(e){
if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
if(a.hasAttribute('download')||a.hasAttribute('data-plain'))return;
var tg=a.getAttribute('target');if(tg&&tg!=='_self')return;
var raw=a.getAttribute('href')||'';
if(raw.charAt(0)==='#'){var p=pathDariRute(raw);if(!p)return;e.preventDefault();navigasi(p);return}
if(raw.charAt(0)!=='/'||raw.charAt(1)==='/')return;
var u;try{u=new URL(raw,location.href)}catch(err){return}
if(u.origin!==location.origin||!ruteDikenal(u.pathname))return;
e.preventDefault();navigasi(u.pathname+u.search+u.hash);
});
/* Skip-link: pindahkan fokus ke <main> tanpa mengubah rute/hash. */
var _skipLink=document.querySelector('.skip-link');
if(_skipLink)_skipLink.addEventListener('click',function(e){
  var main=document.getElementById('top');if(!main)return;
  e.preventDefault();
  if(!main.hasAttribute('tabindex'))main.setAttribute('tabindex','-1');
  try{main.focus({preventScroll:true})}catch(_){try{main.focus()}catch(__){}}
  try{main.scrollIntoView({block:'start'})}catch(_){}
});
addEventListener('popstate',function(){_a11yNav=true;route()});
/* FASE 16D: jangan panggil route() di sini. Data berita (N) baru didefinisikan
   di bawah; memanggil route() lebih awal membuat articleIndex() membaca
   N.length saat N masih undefined dan halaman detail menjadi kosong. */
// Dialog, berita, galeri
var dlg=document.getElementById('dlg'),db=document.getElementById('dlgBody');
function openD(h){if(!dlg||!db)return;put(db,h);if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
var dlgX=document.getElementById('dlgX');if(dlgX)dlgX.onclick=function(){dlg.close()};
if(dlg)dlg.onclick=function(e){if(e.target==dlg)dlg.close()};
if(db)db.addEventListener('click',function(e){
var c=e.target.closest('[data-close]');if(c)dlg.close();
var cp=e.target.closest('[data-copy]');
if(cp){var t=cp.getAttribute('data-copy')||'',done=function(){cp.textContent='Nama tersalin';setTimeout(function(){cp.textContent='Salin nama'},1800)};
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,done);else done()}});
function act(el,f){el.tabIndex=0;el.setAttribute('role','button');el.onclick=f;el.onkeydown=function(e){if(e.key=='Enter'||e.key==' '){e.preventDefault();f()}}}
function goArticle(n){location.href=new URL(newsHref(n),location.href).href}
function buildNews(){return MW.md('berita',function(x){return[x.kategori||'Berita',x.judul,MW.tgl(x.tanggal),x.ringkasan||'',phSafe(x.foto),'',{lead:x.lead||'',cap:x.caption||'',sub:x.subkategori||'',tag:x.tag||'',author:x.penulis||'',authorId:x.penulis_id||'',raw:x.tanggal||'',featured:!!x.featured,slug:x.slug||'',metaT:x.meta_judul||'',metaD:x.meta_desc||'',fontA:x.font_artikel||'',drop:!!x.dropcap_art,p:MW.paras(x.isi),body:x.isi||'',lamp:(Array.isArray(x.lampiran)?x.lampiran:[]).filter(function(l){return l&&l.url}).map(function(l){return {u:String(l.url||''),n:String(l.nama||''),s:Number(l.ukuran)||0}}),info:MW.kv(x.info),ph:(x.foto_tambahan||[]).map(phSafe).filter(function(i){return i!=null}),vid:MW.lines(x.video).map(function(l){var id=MW.yt(l);if(!/^[\w-]{11}$/.test(id))return -1;for(var i=0;i<(typeof V!=='undefined'?V.length:0);i++)if(V[i][0]==id)return i;return -1}).filter(function(i){return i>=0}),vidurl:MW.lines(x.video).map(function(l){return MW.yt(l)}).filter(function(id){return /^[\w-]{11}$/.test(id)})}]},[["Berita","Halal Bi Halal Keluarga Besar NU Pondok Aren Angkat Tema Membumikan Dakwah dan Menguatkan Ranting","26 April 2026","Silaturahmi keluarga besar NU Kecamatan Pondok Aren di Omah Singgah NU Alfath.",4,"",{lead:"Keluarga Besar Nahdlatul Ulama Kecamatan Pondok Aren menggelar Halal Bi Halal bertema Membumikan Dakwah, Menguatkan Ranting dan Menjaga Tradisi.",cap:"Halal Bi Halal Keluarga Besar NU Kecamatan Pondok Aren di Omah Singgah NU Alfath. (Dokumentasi MWCNU Pondok Aren)",p:["Keluarga Besar Nahdlatul Ulama Kecamatan Pondok Aren menggelar Halal Bi Halal di Omah Singgah NU Alfath pada 8 Dzulqa'dah 1447 H atau bertepatan dengan 26 April 2026 M. Kegiatan ini mengusung tema Membumikan Dakwah, Menguatkan Ranting dan Menjaga Tradisi.","Spanduk kegiatan memuat identitas pengurus ranting NU dari sebelas kelurahan di Pondok Aren.","Rangkaian kegiatan didokumentasikan oleh Media Center NU Pondok Aren dan tayang di kanal TVNU Pondok Aren, termasuk laporan ketua panitia mengenai target pembentukan anak ranting NU se-Pondok Aren."],info:[["Tanggal","8 Dzulqa'dah 1447 H / 26 April 2026 M"],["Tempat","Omah Singgah NU Alfath"],["Tema","Membumikan Dakwah, Menguatkan Ranting dan Menjaga Tradisi"]],ph:[4,5,6,7],vid:[2]}],
["Berita","MWCNU Pondok Aren Gelar Lailatul Ijtima' dan Tawaqufan di Pondok Kacang Barat","7 Februari 2026","Pengajian malam bersama pengurus MWCNU dan ranting di Majelis Taklim Annur.",1,"",{lead:"Pengajian malam bersama pengurus MWCNU Pondok Aren dan ranting digelar di Majelis Taklim Annur, Pondok Kacang Barat.",cap:"Lailatul Ijtima' dan Tawaqufan di Majelis Taklim Annur, Pondok Kacang Barat. (Dokumentasi MWCNU Pondok Aren)",p:["Majelis Wakil Cabang Nahdlatul Ulama (MWCNU) Pondok Aren bersama Pengurus Ranting NU (PRNU) Pondok Kacang Barat menggelar Lailatul Ijtima' dan Tawaqufan pada 7 Februari 2026 di Majelis Taklim Annur, Jl. Wisma Tajur RT 02 RW 010 No. 20, Kelurahan Pondok Kacang Barat.","Kegiatan berlangsung pukul 19.45 sampai 23.00 WIB dengan rangkaian acara pembukaan, yasin dan tahlil, pengajian Aswaja, doa penutup, dan ramah tamah.","Dokumentasi kegiatan tersedia di galeri foto laman ini."],info:[["Tanggal","7 Februari 2026"],["Waktu","19.45 sampai 23.00 WIB"],["Tempat","Majelis Taklim Annur, Jl. Wisma Tajur RT 02 RW 010 No. 20, Kel. Pondok Kacang Barat"]],list:["Pembukaan","Yasin dan tahlil","Pengajian Aswaja","Doa penutup","Ramah tamah"],ph:[0,1,2,3]}],
["Laporan","Launching QRIS, MWCNU Pondok Aren Melangkah Maju dari Koin NU","7 Juli 2025","Peluncuran QRIS sebagai langkah lanjutan program Koin NU.",null,"",{lead:"Peluncuran QRIS menjadi langkah maju dari program Koin NU di Pondok Aren.",p:["Majelis Wakil Cabang Nahdlatul Ulama (MWCNU) Pondok Aren meluncurkan QRIS sebagai langkah maju dari program Koin NU.","Dokumentasi peluncuran tayang di kanal TVNU Pondok Aren pada 7 Juli 2025."],vid:[4]}],
["Laporan","Turba MWCNU Pondok Aren di PRNU Jurangmangu Timur","5 September 2024","Kunjungan pengurus MWCNU ke ranting dalam kegiatan Turba.",null,"",{lead:"Pengurus MWCNU Pondok Aren mengunjungi ranting dalam kegiatan Turba.",p:["Majelis Wakil Cabang Nahdlatul Ulama (MWCNU) Pondok Aren melaksanakan Turba di Pengurus Ranting NU (PRNU) Jurangmangu Timur.","Dokumentasi kegiatan tayang di kanal TVNU Pondok Aren pada 5 September 2024."],vid:[5]}]],MW.byDate);}
var N=buildNews();
/* FASE 10H: profil penulis dibaca dari tabel author_profiles (satu akun satu profil).
   Artikel menautkan lewat data.penulis_id. Hanya profil published=true yang
   dikirim publik (difilter juga oleh RLS di server). Foto memakai URL langsung
   dari liveImageURL() agar tidak berubah menjadi indeks PH (integer). */
function buildAuthors(){if(!MW.authors)return [];try{return MW.authors().map(function(a){return{id:a.id||'',nama:a.nama||'',foto:liveImageURL(a.foto),bidang:a.bidang||'',pendidikan:a.pendidikan||'',pengalaman:MW.lines(a.pengalaman),bio:a.bio||'',kontak:a.kontak||''}})}catch(e){return []}}
var PENULIS=buildAuthors();
function penulisById(id){if(!id)return null;for(var i=0;i<PENULIS.length;i++)if(PENULIS[i].id===id)return PENULIS[i];return null}
function penulisByName(nama){if(!nama)return null;var n=String(nama).trim().toLowerCase();for(var i=0;i<PENULIS.length;i++)if(String(PENULIS[i].nama).trim().toLowerCase()===n)return PENULIS[i];return null}
function penulisOf(x){var p=penulisById(x.authorId)||penulisByName(x.author);return p||null}
/* FASE 11D-C: Slug berita permanen */
function slugify(judul){
  var v=String(judul==null?'':judul);
  try{v=v.normalize('NFKD').replace(/[\u0300-\u036f]/g,'')}catch(e){}
  v=v.toLowerCase().replace(/['\u2018\u2019\u201c\u201d`]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  v=v.slice(0,100).replace(/-+$/g,'');
  if(/^\d+$/.test(v))v='artikel-'+v;
  return v||'artikel';
}
function slugExists(slug,excludeIdx){
  for(var i=0;i<N.length;i++){if(i!==excludeIdx&&N[i][6]&&N[i][6].slug===slug)return true;}
  return false;
}
function ensureSlug(n,idx){
  var x=n[6]||{};
  if(!x.slug)x.slug=slugify(n[1])||'artikel';
  var base=x.slug,c=2;
  while(slugExists(x.slug,idx)){x.slug=base+'-'+c;c++;}
  return x.slug;
}
N.forEach(function(n,idx){ensureSlug(n,idx);});
function newsHref(n){return '/berita/'+((n&&n[6]&&n[6].slug)||N.indexOf(n))}
function articleIndex(ref){
  if(!N||ref==null)return -1;
  if(typeof ref==='number')return ref;
  var s=String(ref);
  if(/^\d+$/.test(s))return +s;
  for(var i=0;i<N.length;i++){if(N[i][6]&&N[i][6].slug===s)return i;}
  var low=s.toLowerCase();
  for(var j=0;j<N.length;j++){if(N[j][6]&&String(N[j][6].slug||'').toLowerCase()===low)return j;}
  return -1;
}
function articleByRef(ref){var i=articleIndex(ref);return i<0?null:N[i]}
/* Urutkan berita menurut tanggal terbit sebenarnya.
   Sebelumnya pengurutan memakai n[2] yang sudah diformat ("7 Juli 2025"),
   sehingga perbandingan teks menaruh "7 Juli 2025" di atas "26 November
   2026" dan kartu "Terbaru" justru berisi berita lama. n[6].raw menyimpan
   tanggal ISO dari CMS; bila tidak ada, tanggal tampilan diurai kembali. */
var BLN_ID={januari:1,februari:2,maret:3,april:4,mei:5,juni:6,juli:7,agustus:8,september:9,oktober:10,november:11,desember:12};
function newsDateKey(n){
  var raw=String((n&&n[6]&&n[6].raw)||'');
  if(/^\d{4}-\d{2}-\d{2}/.test(raw))return raw.slice(0,10);
  var m=/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(String((n&&n[2])||'').trim());
  if(m){var mo=BLN_ID[m[2].toLowerCase()];if(mo)return m[3]+'-'+('0'+mo).slice(-2)+'-'+('0'+m[1]).slice(-2)}
  return '';
}
function newsNewestFirst(a,b){var d=newsDateKey(b).localeCompare(newsDateKey(a));if(d)return d;var fa=(a[6]&&a[6].featured)?1:0,fb=(b[6]&&b[6].featured)?1:0;return fb-fa}
/* FASE 17D: render ulang saat data remote menggantikan cache.
   Membangun ulang N dari data M.D terkini, lalu memperbarui grid/sidebar/
   homepage dan menjalankan route() tanpa memuat ulang halaman. */
window.MWC_RERENDER=function(){
  try{
    PENULIS=buildAuthors();
    N=buildNews();
    N.forEach(function(n,idx){ensureSlug(n,idx);});
    syncNewsCategories();
    var _newest=N.slice().sort(newsNewestFirst);
    drawNewsHook();
    drawN(curCat,true);
    var _ns2=document.getElementById('nside');
    if(_ns2&&N&&N.length){
      var _html='<h3 class="ns-h">Berita Populer</h3>'+_newest.slice(0,5).map(function(n,i){return '<a class="nsitem" href="'+newsHref(n)+'"><span class="nsnum">'+('0'+(i+1))+'</span>'+(n[4]==null?'<span class="nsph"></span>':'<img class="nsth" loading="lazy" src="'+esc(safeURL(PH[n[4]]))+'" alt="'+esc(n[1])+'">')+'<span class="nst"><b>'+esc(n[1])+'</b><em>'+esc(n[2])+' &middot; '+rtOf(n)+' menit baca</em></span></a>'}).join('');
      var _h2=_html+'<h3 class="ns-h ns-h2">Kategori Populer</h3><div class="ncat">'+[].map.call(_ns2.querySelectorAll('.ncatb'),function(b){return '<button type="button" class="ncatb" data-cat="'+esc(b.dataset.cat)+'"><span>'+esc(b.querySelector('span').textContent)+'</span><small>'+esc(b.querySelector('small').textContent)+'</small></button>'}).join('')+'</div><div class="nsub"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg><div><b>Berita pilihan, setiap pagi.</b><p>Ringkasan kabar penting langsung ke WhatsApp Anda.</p></div><a href="https://wa.me/6285161033689?text=Assalamu%27alaikum%2C%20saya%20ingin%20berlangganan%20kabar%20MWCNU%20Pondok%20Aren" target="_blank" rel="noopener">Daftar</a></div>';
      _putKeepAds(_ns2,_h2);
      [].forEach.call(_ns2.querySelectorAll('.ncatb'),function(b){b.onclick=function(){drawN(b.dataset.cat);var a=document.getElementById('berita');if(a)a.scrollIntoView({behavior:'smooth',block:'start'})}});
    }
    var _hn2=document.getElementById('homeNews');
    if(_hn2&&N&&N.length){
      var _ft2=_newest[0],_side2=_newest.slice(1,4);
      var _thumb2=function(n,cls){return n[4]==null?'<div class="'+cls+' hp-ph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="m4 15 5-5 4 4 3-3 4 4"/><circle cx="10" cy="10" r="1.6"/></svg></div>':'<div class="'+cls+'"><img loading="lazy" src="'+esc(safeURL(PH[n[4]]))+'" alt="'+esc(n[1])+'"></div>'};
      var _sum2=function(n){var s=n[6]&&(n[6].lead||n[3])||'';s=String(s).replace(/\s+/g,' ').trim();if(s.length>150)s=s.slice(0,147).replace(/[,;:.\s]+$/,'')+'…';return s};
      var _h='<div class="hn-grid hn-has-'+(_side2.length+1)+'"><a class="hn-main" href="'+newsHref(_ft2)+'">'+_thumb2(_ft2,'hn-thumb-main')+'<div class="hn-main-body"><div class="hn-meta"><span class="hn-cat">'+esc(_ft2[0])+(_ft2[6]&&_ft2[6].sub?' &middot; '+esc(_ft2[6].sub):'')+'</span><span class="hn-date">'+esc(_ft2[2])+'</span></div><h3>'+esc(_ft2[1])+'</h3>'+(_sum2(_ft2)?'<p>'+esc(_sum2(_ft2))+'</p>':'')+'<span class="hn-read">Baca selengkapnya <span aria-hidden="true">&rarr;</span></span></div></a>'+_side2.map(function(n){return '<a class="hn-side" href="'+newsHref(n)+'">'+_thumb2(n,'hn-thumb-side')+'<div class="hn-side-body"><div class="hn-meta"><span class="hn-cat">'+esc(n[0])+(n[6]&&n[6].sub?' &middot; '+esc(n[6].sub):'')+'</span><span class="hn-date">'+esc(n[2])+'</span></div><h3>'+esc(n[1])+'</h3><span class="hn-read">Baca selengkapnya <span aria-hidden="true">&rarr;</span></span></div></a>'}).join('')+'</div>';
      put(_hn2,_h);
    }
    route();
  }catch(e){if(window.console)console.error(e)}
};
var nt=document.getElementById('ntabs'),ng=document.getElementById('newsGrid'),cats=['Semua'],curN=[],curCat='Semua',newsPickIdx=[],newsExpanded=false,newsHookTimer=null;
/* Tab kategori mengikuti taksonomi CMS (termasuk kategori kustom), lalu
   menambahkan kategori yang masih dipakai artikel lama. Bila pengaturan
   taksonomi belum ada, empat kategori bawaan tetap ditampilkan. */
(function(){var tx=MW.set('taksonomi'),rows=tx&&Array.isArray(tx.subkategori)?tx.subkategori:null,base=[];
 if(rows){rows.forEach(function(r){var k=String((r&&r.kategori)||'').replace(/\s+/g,' ').trim();if(k&&base.indexOf(k)<0)base.push(k)})}
 else base=['Berita','Laporan','Literasi','Opini'];
 base.forEach(function(c){if(cats.indexOf(c)<0)cats.push(c)});
 N.forEach(function(n){if(cats.indexOf(n[0])<0)cats.push(n[0])});
})();
function syncNewsCategories(){
  N.forEach(function(n){var category=String(n[0]||'Berita');if(cats.indexOf(category)<0){cats.push(category);var b=document.createElement('button');b.textContent=category;b.setAttribute('role','tab');b.setAttribute('aria-selected','false');b.onclick=function(){drawN(category)};nt.appendChild(b)}});
}
function nImg(src,alt,cls){return '<img'+(cls?' class="'+esc(cls)+'"':'')+' loading="lazy" src="'+esc(safeURL(src))+'" alt="'+esc(alt)+'">'}
/* FASE 8H: carousel Berita Pilihan (mobile-only via CSS). Tanpa autoplay/timer. */
function renderNewsPicks(){var box=document.getElementById("newsPicks");if(!box)return;newsPickIdx=[];box.hidden=true;box.style.display="none";box.textContent="";}
function syncNewsList(){var g=document.getElementById('newsGrid'),b=document.getElementById('newsMore');if(!g||!b)return;if(newsExpanded)g.classList.add('is-expanded');else g.classList.remove('is-expanded');var deskLimit=isMobileNews()?7:9;b.hidden=curN.length<=deskLimit;b.textContent=newsExpanded?'Tampilkan Lebih Sedikit':'Lihat Semua Berita';b.setAttribute('aria-expanded',newsExpanded?'true':'false')}
/* FASE 8H: perilaku rekomendasi khusus /berita hanya pada mobile; desktop tetap seperti semula. */
function isMobileNews(){try{return window.matchMedia('(max-width:700px)').matches}catch(e){return innerWidth<=700}}
function drawNewsHook(){
  var box=document.getElementById('newsHook');if(!box)return;
  if(newsHookTimer){clearInterval(newsHookTimer);newsHookTimer=null}
  var slides=N.slice().sort(newsNewestFirst).slice(0,5),active=0;
  if(!slides.length){box.innerHTML='<div class="news-hook-empty">Belum ada berita terbaru.</div>';return}
  function paint(){
    box.innerHTML='<div class="news-hook-track">'+slides.map(function(n,i){
      var image=n[4]==null?'<span class="news-hook-placeholder" aria-hidden="true"></span>':'<img class="news-hook-image" src="'+esc(safeURL(PH[n[4]]))+'" alt="'+esc(n[1])+'">';
      return '<article class="news-hook-slide" role="group" aria-roledescription="slide" aria-label="'+(i+1)+' dari '+slides.length+'"'+(i===active?'':' hidden')+'><a class="news-hook-link" href="'+newsHref(n)+'">'+image+'<span class="news-hook-shade"></span><span class="news-hook-copy"><small>'+esc(n[0])+' &middot; '+esc(n[2])+'</small><b>'+esc(n[1])+'</b></span></a></article>';
    }).join('')+'</div><div class="news-hook-controls"><button type="button" class="news-hook-arrow" data-hook-step="-1" aria-label="Berita sebelumnya">&#8592;</button><div class="news-hook-dots" aria-label="Pilih berita">'+slides.map(function(_,i){return '<button type="button" data-hook-index="'+i+'" aria-label="Tampilkan berita '+(i+1)+'"'+(i===active?' aria-current="true"':'')+'></button>'}).join('')+'</div><button type="button" class="news-hook-arrow" data-hook-step="1" aria-label="Berita berikutnya">&#8594;</button></div>';
  }
  function move(to){
    active=(to+slides.length)%slides.length;
    [].forEach.call(box.querySelectorAll('.news-hook-slide'),function(slide,i){slide.hidden=i!==active});
    [].forEach.call(box.querySelectorAll('[data-hook-index]'),function(dot,i){if(i===active)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current')});
  }
  function start(){
    if(newsHookTimer||slides.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches||box.matches(':hover')||box.contains(document.activeElement))return;
    newsHookTimer=setInterval(function(){move(active+1)},6000);
  }
  box.onclick=function(e){var step=e.target.closest('[data-hook-step]'),dot=e.target.closest('[data-hook-index]');if(step)move(active+(+step.dataset.hookStep));else if(dot)move(+dot.dataset.hookIndex)};
  box.onmouseenter=function(){if(newsHookTimer){clearInterval(newsHookTimer);newsHookTimer=null}};
  box.onmouseleave=start;
  box.onfocusin=function(){if(newsHookTimer){clearInterval(newsHookTimer);newsHookTimer=null}};
  box.onfocusout=function(){setTimeout(start,0)};
  paint();move(active);start();
}
function newsTileHTML(n){
  var thumb=n[4]==null?'<span class="news-tile-placeholder" aria-hidden="true"></span>':'<img loading="lazy" src="'+esc(safeURL(PH[n[4]]))+'" alt="'+esc(n[1])+'">';
  return '<a class="news-tile" href="'+newsHref(n)+'"><span class="news-tile-thumb">'+thumb+'</span><b>'+esc(n[1])+'</b></a>';
}
/* FASE 16D: rute detail yang tidak cocok menampilkan halaman "tidak ditemukan"
   di dalam #baca, bukan layar kosong dan bukan redirect diam-diam. */
function renderArticleMissing(){
  var body=document.getElementById('arBody');
  if(!body)return;
  put(body,'<div class="article-head"><div class="crumb"><a href="/berita">&larr; Kabar dan Berita</a></div><div class="kick">Berita</div><h1 class="at">Artikel tidak ditemukan</h1></div><div class="article-content"><div class="abody"><p>Artikel yang Anda cari tidak tersedia atau tautannya sudah berubah. Silakan kembali ke daftar berita untuk melihat kabar terbaru MWCNU Pondok Aren.</p><p><a class="btn o2" href="/berita">Kembali ke daftar berita</a></p></div></div>');
  var side=document.getElementById('arSide');
  if(side){side.hidden=true;side.textContent=''}
  var arGrid=document.querySelector('#baca .ar-grid');
  if(arGrid)arGrid.classList.add('no-side');
  try{document.title='Artikel tidak ditemukan | MWCNU Pondok Aren'}catch(e){}
}
/* ---------- lampiran PDF artikel ---------- */
/* Hanya tautan PDF http(s) yang ditampilkan. Lampiran dibuka di jendela
   pratinjau agar pembaca dapat membacanya tanpa mengunduh lebih dulu. */
function pdfURL(u) {
  u = String(u || '').trim();
  if (!/^https?:\/\/[^\s]+\.pdf(?:\?[^\s#]*)?$/i.test(u)) return '';
  try { var x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; } catch (e) { return ''; }
}
function fileSizeText(n) {
  n = Number(n) || 0;
  if (!n) return 'Dokumen PDF';
  var kb = n / 1024;
  return kb < 1024 ? 'PDF &middot; ' + Math.max(1, Math.round(kb)) + ' KB' : 'PDF &middot; ' + (kb / 1024).toFixed(1).replace('.', ',') + ' MB';
}
function lampiranHTML(list) {
  var items = list.map(function (l, i) {
    var u = pdfURL(l.u); if (!u) return '';
    var nm = l.n || ('Lampiran ' + (i + 1) + '.pdf');
    var dl = u + (u.indexOf('?') < 0 ? '?' : '&') + 'download=' + encodeURIComponent(nm);
    return '<li class="ar-lampiran-item"><span class="ar-lampiran-ico" aria-hidden="true">PDF</span><span class="ar-lampiran-meta"><b>' + esc(nm) + '</b><small>' + fileSizeText(l.s) + '</small></span><button type="button" class="ar-lampiran-open" data-lampiran="' + i + '">Lihat</button><a class="ar-lampiran-dl" href="' + esc(dl) + '" target="_blank" rel="noopener">Unduh</a></li>';
  }).filter(Boolean);
  if (!items.length) return '';
  return '<div class="ar-lampiran"><h3 class="ar-lampiran-h">Lampiran</h3><ul class="ar-lampiran-list">' + items.join('') + '</ul></div>';
}
function closeLampiran() {
  var el = document.querySelector('.lamp-modal'); if (!el) return;
  if (el.__onKey) document.removeEventListener('keydown', el.__onKey);
  el.remove();
  document.body.style.overflow = '';
  if (el.__prev && el.__prev.focus) { try { el.__prev.focus(); } catch (e) {} }
}
function openLampiran(url, name) {
  var u = pdfURL(url); if (!u) return;
  closeLampiran();
  var prev = document.activeElement;
  var wrap = document.createElement('div'); wrap.className = 'lamp-modal';
  wrap.innerHTML = '<div class="lamp-modal-bg" data-lamp-close></div>' +
    '<div class="lamp-modal-panel" role="dialog" aria-modal="true" aria-labelledby="lampModalTitle">' +
    '<div class="lamp-modal-head"><b id="lampModalTitle"></b><div class="lamp-modal-acts"><a class="lamp-modal-new" target="_blank" rel="noopener">Tab baru</a><button type="button" class="lamp-modal-x" data-lamp-close aria-label="Tutup pratinjau">&times;</button></div></div>' +
    '<div class="lamp-modal-body"><iframe class="lamp-modal-frame" title="Pratinjau lampiran PDF" loading="lazy"></iframe></div>' +
    '<div class="lamp-modal-foot"><small class="lamp-modal-note">Pratinjau tidak muncul? Buka lewat &ldquo;Tab baru&rdquo;.</small><a class="lamp-modal-dl" target="_blank" rel="noopener">Unduh PDF</a></div></div>';
  wrap.querySelector('#lampModalTitle').textContent = name || 'Lampiran PDF';
  wrap.querySelector('.lamp-modal-new').href = u;
  var dl = wrap.querySelector('.lamp-modal-dl');
  dl.href = u + (u.indexOf('?') < 0 ? '?' : '&') + 'download=' + encodeURIComponent(name || 'lampiran.pdf');
  wrap.querySelector('.lamp-modal-frame').src = u;
  wrap.__prev = prev;
  var onKey = function (e) { if (e.key === 'Escape') { e.preventDefault(); closeLampiran(); } };
  wrap.__onKey = onKey; document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', function (e) { if (e.target.closest('[data-lamp-close]')) closeLampiran(); });
  document.body.appendChild(wrap);
  document.body.style.overflow = 'hidden';
  try { wrap.querySelector('.lamp-modal-x').focus(); } catch (e) {}
}
function renderArticle(id){if(!N)return;var n=articleByRef(id);if(!n){renderArticleMissing();return}
var x=n[6]||{},ps=x.p||[],w=(n[1]+' '+ps.join(' ')).split(/\s+/).length,rt=Math.max(1,Math.round(w/180));
if(location.pathname.indexOf('/berita/')===0){var articleCanonical='https://www.mwcnupondokaren.or.id/berita/'+((x.slug)||id);var canonicalEl=document.querySelector('link[rel="canonical"]');if(canonicalEl)canonicalEl.setAttribute('href',articleCanonical);var ogUrl=document.querySelector('meta[property="og:url"]');if(ogUrl)ogUrl.setAttribute('content',articleCanonical)}
var idx=N.indexOf(n);
/* FASE 12A: pilih satu artikel lain untuk blok "Baca juga" di dalam isi. */
var inlineRec=null,ri;
for(ri=0;ri<N.length;ri++){if(ri!==idx&&N[ri][0]===n[0]){inlineRec=N[ri];break}}
if(!inlineRec){for(ri=0;ri<N.length;ri++){if(ri!==idx){inlineRec=N[ri];break}}}
function inlineRecHTML(item){var src=item[4]==null?null:PH[item[4]],th=src?'<img class="ar-inline-th" loading="lazy" src="'+esc(safeURL(src))+'" alt="">':'<span class="ar-inline-th ar-inline-ph" aria-hidden="true"></span>';return '<div class="ar-inline"><span class="ar-inline-k">Baca juga</span><a class="ar-inline-a" href="'+newsHref(item)+'">'+th+'<span class="ar-inline-b"><small>'+esc(item[0])+'</small><b>'+esc(item[1])+'</b></span></a></div>'}
function injectInline(html,block){var t=document.createElement('div');t.innerHTML=html;var all=[].slice.call(t.querySelectorAll('p')),tops=all.filter(function(p){return p.parentNode===t}),refs=tops.length?tops:all;if(refs.length<2)return html;var ref=refs[Math.min(2,refs.length-1)],wrap=document.createElement('div');wrap.innerHTML=block;var node=wrap.firstChild;if(node&&ref.parentNode)ref.parentNode.insertBefore(node,ref.nextSibling);return t.innerHTML}
var hero=n[4]==null?'<div class="ah ah0"><span></span></div>':'<figure class="af">'+nImg(PH[n[4]],n[1],'ah')+(x.cap?'<figcaption>'+esc(x.cap)+'</figcaption>':'')+'</figure>';
/* FASE 10I: byline penulis.
   - Bila artikel tertaut profil penulis, pakai nama profil (sumber resmi).
   - "Admin" bukan nama penulis; tampilkan "Redaksi MWCNU Pondok Aren".
   Data CMS tidak diubah di sini — ini hanya nama yang ditampilkan. */
function bylineOf(x){var p=penulisOf(x);if(p&&p.nama)return p.nama;var a=String(x.author||'').trim();if(!a||/^admin$/i.test(a))return 'Redaksi MWCNU Pondok Aren';return a}
var h='<div class="article-head"><div class="crumb"><a href="/berita">&larr; Kabar dan Berita</a></div><div class="kick">'+esc(n[0])+(x.sub?' &middot; '+esc(x.sub):'')+'</div><h1 class="at">'+esc(n[1])+'</h1><div class="article-byline"><span>'+esc(bylineOf(x))+'</span><i aria-hidden="true">·</i><span>'+esc(n[2])+'</span><i aria-hidden="true">·</i><span>'+rt+' menit baca</span></div></div>'+hero+'<div class="article-content"><div class="abody'+(x.fontA==='Serif'?' art-serif':x.fontA==='Sans'?' art-sans':'')+(x.drop?' art-drop':'')+'">';
var bodyHTML='';
if(x.body&&MW.rich){
  bodyHTML='<div class="adl"><strong class="dl">Pondok Aren</strong></div>'+MW.rich(x.body);
}else ps.forEach(function(t,k){
  if(k==0){
    var body=String(t).replace(/^\s*PONDOK AREN\s*[\u2013\u2014-]\s*/i,'');
    bodyHTML+='<div class="adl"><strong class="dl">Pondok Aren</strong></div><p>'+esc(body)+'</p>';
  } else bodyHTML+='<p>'+esc(t)+'</p>';
});
if(inlineRec)bodyHTML=injectInline(bodyHTML,inlineRecHTML(inlineRec));
h+=bodyHTML;
if(x.info&&x.info.length)h+='<div class="ai"><h3>Sekilas kegiatan</h3><dl>'+x.info.map(function(r){return '<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>'}).join('')+'</dl></div>';
var _lamp=(x.lamp||[]).filter(function(l){return pdfURL(l.u)});
if(_lamp.length)h+=lampiranHTML(_lamp);
if(x.list&&x.list.length)h+='<h3>Rangkaian acara</h3><ol class="alist">'+x.list.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ol>';
/* Byline singkat tetap tampil di dekat judul; profil panjang tidak dimasukkan
   ke badan artikel agar tidak mengganggu isi berita. */
/* Foto tambahan: lewati path lokal yang bisa dipastikan sudah tidak ada
   (aset dihapus tetapi data CMS lama masih menyimpannya) agar tidak ada 404. */
if(x.ph&&x.ph.filter(function(k){return PH[k]}).length)h+='<h3>Foto kegiatan</h3><div class="aph">'+x.ph.filter(function(k){return PH[k]}).map(function(k){return nImg(PH[k],'Foto kegiatan','')}).join('')+'</div>';
if(x.vid&&x.vid.filter(function(k){return V[k]&&/^[\w-]{11}$/.test(V[k][0])}).length)h+='<h3>Tonton di TVNU Pondok Aren</h3>'+x.vid.filter(function(k){return V[k]&&/^[\w-]{11}$/.test(V[k][0])}).map(function(k){return '<a class="avid" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+encodeURIComponent(V[k][0])+'"><span class="avid-thumb"><img src="https://i.ytimg.com/vi/'+encodeURIComponent(V[k][0])+'/hqdefault.jpg" alt="" loading="lazy"><span class="play sm"></span></span><span><b>'+esc(V[k][1])+'</b><small>'+esc(V[k][2])+', TVNU Pondok Aren</small></span></a>'}).join('');
/* Sumber video artikel: kolom `video` CMS dapat berisi URL/ID YouTube langsung.
   Kandidat yang tidak cocok dengan daftar V dulu dibuang (-1) sehingga video
   artikel tidak pernah tampil. Sekarang ID valid ditampilkan, dan video yang
   SUDAH tampil di blok x.vid tidak diduplikasi. */
var _sudahTampil={};(x.vid||[]).forEach(function(k){if(V[k]&&/^[\w-]{11}$/.test(V[k][0]))_sudahTampil[V[k][0]]=true});
var _vids=(x.vidurl||[]).filter(function(id){return /^[\w-]{11}$/.test(id)&&!_sudahTampil[id]});
if(_vids.length){h+='<h3>Tonton di TVNU Pondok Aren</h3>'+_vids.map(function(id){return '<a class="avid" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+encodeURIComponent(id)+'"><span class="avid-thumb"><img src="https://i.ytimg.com/vi/'+encodeURIComponent(id)+'/hqdefault.jpg" alt="" loading="lazy"><span class="play sm"></span></span><span><b>'+esc(n[1])+'</b><small>TVNU Pondok Aren</small></span></a>'}).join('')}
h+='</div><div class="ashare" aria-label="Bagikan artikel"><b class="ashare-title">Bagikan Artikel</b><a class="share-btn share-wa" target="_blank" rel="noopener" aria-label="Bagikan lewat WhatsApp" href="https://wa.me/?text='+encodeURIComponent(n[1]+' '+location.href)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg><span>WhatsApp</span></a><a class="share-btn share-fb" target="_blank" rel="noopener" aria-label="Bagikan lewat Facebook" href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(location.href)+'"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg><span>Facebook</span></a><a class="share-btn share-x" target="_blank" rel="noopener" aria-label="Bagikan lewat X (Twitter)" href="https://twitter.com/intent/tweet?text='+encodeURIComponent(n[1])+'&url='+encodeURIComponent(location.href)+'"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg><span>X</span></a><a class="share-btn share-tg" target="_blank" rel="noopener" aria-label="Bagikan lewat Telegram" href="https://t.me/share/url?url='+encodeURIComponent(location.href)+'&text='+encodeURIComponent(n[1])+'"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .37z"/></svg><span>Telegram</span></a><button class="share-btn share-copy" id="cpl" type="button" aria-label="Salin tautan artikel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/></svg><span>Salin tautan</span></button></div>';
h+='</div>';
put(document.getElementById('arBody'),h);
[].forEach.call(document.querySelectorAll('#baca [data-lampiran]'),function(b){b.onclick=function(){var l=_lamp[+b.getAttribute('data-lampiran')];if(l)openLampiran(l.u,l.n||'Lampiran PDF')}});
var side=document.getElementById('arSide'),related=N.filter(function(item,index){return index!==idx&&item[0]===n[0]});
N.forEach(function(item,index){if(index!==idx&&related.indexOf(item)<0&&related.length<5)related.push(item)});
related=related.slice(0,5);
/* FASE 11D/14: tampilkan rekomendasi berita dengan sidebar teroptimasi. */
var arGrid=document.querySelector('#baca .ar-grid');
if(side){
  if(!related.length){
    side.hidden=true;side.textContent='';
    if(arGrid)arGrid.classList.add('no-side');
  }else{
    side.hidden=false;
    if(arGrid)arGrid.classList.remove('no-side');
    put(side,'<div class="ar-side-card"><div class="ar-side-head"><span class="ar-side-kicker">Rekomendasi</span><h2 class="ns-h">Berita Terkait</h2></div><div class="ar-side-list">'+related.map(function(item){
      var thumb=item[4]==null?'<span class="nsph" aria-hidden="true"></span>':'<img class="nsth" loading="lazy" src="'+esc(safeURL(PH[item[4]]))+'" alt="'+esc(item[1])+'">';
      return '<a class="nsitem plain" href="'+newsHref(item)+'">'+thumb+'<div class="nst"><span class="ns-chip">'+esc(item[0])+'</span><b>'+esc(item[1])+'</b><em>'+esc(item[2])+'</em></div></a>';
    }).join('')+'</div><a class="ar-side-more" href="/berita">Jelajahi Semua Berita <span aria-hidden="true">&rarr;</span></a></div>');
  }
}
try{
  var seoTitle=x.metaT||n[1],seoDesc=x.metaD||n[3]||x.lead||'';
  if(!seoDesc&&x.body&&MW.rich){var seoText=document.createElement('div');seoText.innerHTML=MW.rich(x.body);seoDesc=seoText.textContent.replace(/\s+/g,' ').trim().slice(0,160)}
  document.title=seoTitle+' | MWCNU Pondok Aren';
  [['meta[name="description"]',seoDesc],['meta[property="og:title"]',seoTitle],['meta[property="og:description"]',seoDesc],['meta[property="og:url"]','https://www.mwcnupondokaren.or.id/berita/'+((x.slug)||idx)],['meta[name="twitter:title"]',seoTitle],['meta[name="twitter:description"]',seoDesc]].forEach(function(pair){var el=document.querySelector(pair[0]);if(el)el.setAttribute('content',pair[1])});var canonicalEl=document.querySelector('link[rel="canonical"]');if(canonicalEl)canonicalEl.href='https://www.mwcnupondokaren.or.id/berita/'+((x.slug)||idx);
  if(n[4]!=null&&PH[n[4]]){var img=safeURL(PH[n[4]]);[['meta[property="og:image"]',img],['meta[property="og:image:secure_url"]',img],['meta[name="twitter:image"]',img]].forEach(function(pair){var el=document.querySelector(pair[0]);if(el)el.setAttribute('content',pair[1])})}else{['meta[property="og:image"]','meta[property="og:image:secure_url"]','meta[name="twitter:image"]'].forEach(function(selector){var el=document.querySelector(selector);if(el)el.remove()})}
}catch(e){}
var cp=document.getElementById('cpl');if(cp)cp.onclick=function(){var u=location.href,done=function(){var label=cp.querySelector('span');if(label)label.textContent='Tautan tersalin';cp.setAttribute('aria-label','Tautan berhasil disalin');setTimeout(function(){if(label)label.textContent='Salin tautan';cp.setAttribute('aria-label','Salin tautan artikel')},2200)};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(done,function(){fallbackCopy(u,done)})}else fallbackCopy(u,done)}}
function fallbackCopy(value,done){var field=document.createElement('textarea');field.value=value;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();try{if(document.execCommand('copy'))done()}finally{field.remove()}}
function refreshBeritaRecs(){var sec=document.getElementById('berita');if(!sec||sec.hidden)return;if(isMobileNews())renderRouteNews(-1,{category:curCat,exclude:newsPickIdx});else renderRouteNews(-1)}
function drawN(c,keepExpanded){curCat=c;if(!keepExpanded)newsExpanded=false;ng.textContent='';
[].forEach.call(nt.children,function(b){b.setAttribute('aria-selected',b.textContent==c)});
var qv=document.getElementById('nq')?document.getElementById('nq').value.trim().toLowerCase():'';
curN=N.filter(function(n){return (c=='Semua'||n[0]==c)&&(!qv||(n[1]+' '+n[3]+' '+((n[6]&&n[6].tag)||'')).toLowerCase().indexOf(qv)>-1)});
/* Arsip baru: berita dikelompokkan menurut kategori CMS tanpa memotong judul. */
curN.sort(newsNewestFirst);
ng.className='news narch'+(curN.length<3?' few':'');
var more=document.getElementById('newsMore'),grouped=c==='Semua'&&!qv;
if(!curN.length){ng.innerHTML='<div class="news-empty"><b>Berita tidak ditemukan</b><span>Coba kata kunci atau kategori lain.</span></div>';if(more)more.hidden=true;refreshBeritaRecs();return}
if(grouped){
  cats.slice(1).forEach(function(category){
    var items=curN.filter(function(n){return n[0]===category});if(!items.length)return;
    var shown=items.slice(0,4),section=document.createElement('section');section.className='news-section';
    section.innerHTML='<div class="news-section-head"><div><small>Kategori</small><h2>'+esc(category)+'</h2></div><span>'+items.length+' berita</span></div><div class="news-tiles">'+shown.map(newsTileHTML).join('')+'</div>'+(items.length>shown.length?'<button type="button" class="news-section-more" data-news-category="'+esc(category)+'">Lihat semua '+esc(category)+' <span aria-hidden="true">&rarr;</span></button>':'');
    ng.appendChild(section);
  });
  if(more)more.hidden=true;
}else{
  var limit=isMobileNews()?8:12,visible=curN.slice(0,newsExpanded?curN.length:limit),section=document.createElement('section');section.className='news-section news-filtered';
  section.innerHTML='<div class="news-section-head"><div><small>'+ (qv?'Pencarian':'Kategori') +'</small><h2>'+esc(qv?'Hasil pencarian':c)+'</h2></div><span>'+curN.length+' berita</span></div><div class="news-tiles">'+visible.map(newsTileHTML).join('')+'</div>';
  ng.appendChild(section);
  if(more){more.hidden=curN.length<=limit;more.textContent=newsExpanded?'Tampilkan lebih sedikit':'Lihat semua berita';more.setAttribute('aria-expanded',newsExpanded?'true':'false')}
}
ng.onclick=function(e){var button=e.target.closest('[data-news-category]');if(!button)return;var category=button.dataset.newsCategory;var search=document.getElementById('nq');if(search)search.value='';drawN(category);var section=document.getElementById('berita');if(section)section.scrollIntoView({behavior:'smooth',block:'start'})};
refreshBeritaRecs()}
var elNq=document.getElementById('nq');if(elNq)elNq.oninput=function(){drawN(curCat)};
cats.forEach(function(c){var b=document.createElement('button');b.textContent=c;b.setAttribute('role','tab');b.onclick=function(){drawN(c)};nt.appendChild(b)});
var newsMoreBtn=document.getElementById('newsMore');
if(newsMoreBtn)newsMoreBtn.onclick=function(){newsExpanded=!newsExpanded;drawN(curCat,true)};
if(window.matchMedia){var newsMQ=window.matchMedia('(max-width:700px)'),newsMQFn=function(){var t=document.getElementById('route-news-title'),b=document.getElementById('berita');if(t)t.textContent=(b&&!b.hidden)?(isMobileNews()?'Berita Rekomendasi':'Berita pilihan'):'Berita pilihan';/* FASE 12D: render ulang saat melewati breakpoint 700px, pertahankan filter & status expand. */drawN(curCat,true)};if(newsMQ.addEventListener)newsMQ.addEventListener('change',newsMQFn);else if(newsMQ.addListener)newsMQ.addListener(newsMQFn)}
renderNewsPicks();drawNewsHook();
drawN('Semua');route();
function rtOf(n){var x=n[6]||{},ps=x.p||[];var w=(n[1]+' '+(x.lead||'')+' '+ps.join(' ')).split(/\s+/).length;return Math.max(1,Math.round(w/180))}
/* Sidebar ditulis setelah route() pertama; slot iklan samping yang sudah
   dipasang harus dipindahkan kembali agar tidak ikut terhapus. */
function _putKeepAds(host,html){var ads=[].slice.call(host.querySelectorAll(':scope > [data-mwc-ad-slot]'));put(host,html);ads.forEach(function(a){host.insertBefore(a,host.firstChild)})}
var _ns=document.getElementById('nside');
if(_ns&&N&&N.length){var _cats=[];try{_cats=cats.map(function(c){var n=c=='Semua'?N.length:N.filter(function(x){return x[0]==c}).length;return [c,c,n]})}catch(e){_cats=[['Semua','Semua',N.length]]}
_putKeepAds(_ns,'<h3 class="ns-h">Berita Populer</h3>'+N.slice().sort(newsNewestFirst).slice(0,5).map(function(n,i){return '<a class="nsitem" href="'+newsHref(n)+'"><span class="nsnum">'+('0'+(i+1))+'</span>'+(n[4]==null?'<span class="nsph"></span>':'<img class="nsth" loading="lazy" src="'+esc(safeURL(PH[n[4]]))+'" alt="'+esc(n[1])+'">')+'<span class="nst"><b>'+esc(n[1])+'</b><em>'+esc(n[2])+' &middot; '+rtOf(n)+' menit baca</em></span></a>'}).join('')+'<h3 class="ns-h ns-h2">Kategori Populer</h3><div class="ncat">'+_cats.map(function(c){return '<button type="button" class="ncatb" data-cat="'+esc(c[0])+'"><span>'+esc(c[1])+'</span><small>'+esc(c[2])+'</small></button>'}).join('')+'</div><div class="nsub"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg><div><b>Berita pilihan, setiap pagi.</b><p>Ringkasan kabar penting langsung ke WhatsApp Anda.</p></div><a href="https://wa.me/6285161033689?text=Assalamu%27alaikum%2C%20saya%20ingin%20berlangganan%20kabar%20MWCNU%20Pondok%20Aren" target="_blank" rel="noopener">Daftar</a></div>');
[].forEach.call(_ns.querySelectorAll('.ncatb'),function(b){b.onclick=function(){drawN(b.dataset.cat);var a=document.getElementById('berita');if(a)a.scrollIntoView({behavior:'smooth',block:'start'})}})}
var _hb=document.getElementById('hbtn');if(_hb)_hb.onclick=function(){openGs()};var GS=null;function openGs(){var el=document.getElementById('gSearch');if(!el)return;el.hidden=false;document.body.style.overflow='hidden';var inp=document.getElementById('gsq');if(inp){inp.value='';inp.focus()}drawGs('')}
var _hn=document.getElementById('homeNews');
if(_hn){
  if(N&&N.length){
    var _newestHome=N.slice().sort(newsNewestFirst);
    var _ft=_newestHome[0],_side=_newestHome.slice(1,4);
    var _thumb=function(n,cls){
      return n[4]==null?'<div class="'+cls+' hp-ph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="m4 15 5-5 4 4 3-3 4 4"/><circle cx="10" cy="10" r="1.6"/></svg></div>':'<div class="'+cls+'"><img loading="lazy" src="'+esc(safeURL(PH[n[4]]))+'" alt="'+esc(n[1])+'"></div>';
    };
    var _sum=function(n){
      var s=n[6]&&(n[6].lead||n[3])||'';
      s=String(s).replace(/\s+/g,' ').trim();
      if(s.length>150)s=s.slice(0,147).replace(/[,;:.\s]+$/,'')+'…';
      return s;
    };
    var h='<div class="hn-grid hn-has-'+(_side.length+1)+'">'+
      '<a class="hn-main" href="'+newsHref(_ft)+'">'+_thumb(_ft,'hn-thumb-main')+
      '<div class="hn-main-body"><div class="hn-meta"><span class="hn-cat">'+esc(_ft[0])+(_ft[6]&&_ft[6].sub?' &middot; '+esc(_ft[6].sub):'')+'</span><span class="hn-date">'+esc(_ft[2])+'</span></div>'+
      '<h3>'+esc(_ft[1])+'</h3>'+(_sum(_ft)?'<p>'+esc(_sum(_ft))+'</p>':'')+
      '<span class="hn-read">Baca selengkapnya <span aria-hidden="true">&rarr;</span></span></div></a>'+
      _side.map(function(n){
        return '<a class="hn-side" href="'+newsHref(n)+'">'+_thumb(n,'hn-thumb-side')+
        '<div class="hn-side-body"><div class="hn-meta"><span class="hn-cat">'+esc(n[0])+(n[6]&&n[6].sub?' &middot; '+esc(n[6].sub):'')+'</span><span class="hn-date">'+esc(n[2])+'</span></div>'+
        '<h3>'+esc(n[1])+'</h3><span class="hn-read">Baca selengkapnya <span aria-hidden="true">&rarr;</span></span></div></a>';
      }).join('')+'</div>';
    put(_hn,h);
  }else{
    put(_hn,'<div class="hn-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="m4 15 5-5 4 4 3-3 4 4"/><circle cx="10" cy="10" r="1.6"/></svg><div class="hn-empty-copy"><b>Belum ada berita</b><p>Kabar dan laporan kegiatan MWCNU Pondok Aren akan diterbitkan di sini.</p></div></div>');
  }
}
var G=MW.md('galeri',function(x){return[x.judul,phSafe(x.foto),x.kegiatan||'']},[["Halal Bi Halal di Omah Singgah NU Alfath",4,"Halal Bi Halal"],["Sambutan di Lailatul Ijtima'",1,"Lailatul Ijtima'"],["Sambutan pada Halal Bi Halal",5,"Halal Bi Halal"],["Sambutan di Pondok Kacang Barat",2,"Lailatul Ijtima'"],["Lailatul Ijtima' di Pondok Kacang Barat",0,"Lailatul Ijtima'"],["Pengurus dan tamu undangan",6,"Halal Bi Halal"],["Rangkaian acara Halal Bi Halal",7,"Halal Bi Halal"],["Rangkaian acara Lailatul Ijtima'",3,"Lailatul Ijtima'"]]);
/* Buang item dengan foto tidak valid (ph() -> null) agar tidak muncul url(undefined). */
G=G.filter(function(g){return g&&g[1]!=null});
var gl=document.getElementById('gal'),gt=document.getElementById('gtabs'),GE=['Semua',"Lailatul Ijtima'",'Halal Bi Halal'],gcur=[],lb=document.getElementById('lb'),li=0,lbi=document.getElementById('lbi');
function lbShow(i){li=(i+gcur.length)%gcur.length;var g=gcur[li];lbi.src=PH[g[1]];lbi.alt=g[0];
document.getElementById('lbt').textContent=g[0];document.getElementById('lbe').textContent=g[2];document.getElementById('lbc').textContent=(li+1)+' dari '+gcur.length}
function drawG(e){gl.textContent='';gl.className='gal'+(e=='Semua'?' mos':'');
[].forEach.call(gt.children,function(b){b.setAttribute('aria-selected',b.textContent==e)});
gcur=G.filter(function(g){return e=='Semua'||g[2]==e});
gcur.forEach(function(g,i){var b=document.createElement('button');b.setAttribute('aria-label','Buka foto: '+esc(g[0]));
put(b,'<em>'+esc(g[2])+'</em><span>'+esc(g[0])+'</span>');
b.style.background='linear-gradient(transparent 45%,rgba(4,20,14,.82)),url('+PH[g[1]]+') center/cover';
b.onclick=function(){lbShow(i);lb.showModal()};gl.appendChild(b)})}
/* Grid galeri (foto berukuran besar) baru dirender saat rute /galeri dibuka. */
var gInit=false;
function initGal(){if(gInit||!GE)return;gInit=true;GE.forEach(function(e){var b=document.createElement('button');b.textContent=e;b.setAttribute('role','tab');b.onclick=function(){drawG(e)};gt.appendChild(b)});drawG('Semua')}
var gmd=document.getElementById('gmode');[['Foto',G.length],['Video',V.length]].forEach(function(x){var b=document.createElement('button');b.dataset.k=x[0];b.setAttribute('role','tab');put(b,esc(x[0])+'<small>'+x[1]+'</small>');b.onclick=function(){setG(x[0])};gmd.appendChild(b)});setG(GM);if(document.getElementById('galeri')&&!document.getElementById('galeri').hidden)initGal();
document.getElementById('lbp').onclick=function(){lbShow(li-1)};
document.getElementById('lbn').onclick=function(){lbShow(li+1)};
document.getElementById('lbx').onclick=function(){lb.close()};
lb.onclick=function(e){if(e.target==lb)lb.close()};
lb.onkeydown=function(e){if(e.key=='ArrowLeft')lbShow(li-1);else if(e.key=='ArrowRight')lbShow(li+1)};
var tx=0;lbi.ontouchstart=function(e){tx=e.touches[0].clientX};
lbi.ontouchend=function(e){var d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>40)lbShow(li+(d<0?1:-1))};
// Ranting
var K=MW.md('ranting',function(x){return[x.kelurahan,x.ketua||'']},[["Pondok Aren","Ust. Zakariaa"],["Jurangmangu Barat","Ust. Muhammad Ikhwan, S.Pd.I"],["Jurangmangu Timur","Ust. Chairul Anam"],["Pondok Betung","Ust. Abdullah Yunus"],["Pondok Karya","Ust. Ma'mun Murod"],["Pondok Jaya","Ust. Ali Ikhwan"],["Pondok Pucung","Ust. Nasuha, S.Pd.I"],["Pondok Kacang Barat","Ust. Aprianif, Lc."],["Pondok Kacang Timur","Ust. Suwardi"],["Parigi Baru","Ust. Adih"],["Parigi Lama","Ust. Muhammad Ismi"]]);
var ch=document.getElementById('chips'),q=document.getElementById('q');
function draw(){var v=q.value.trim().toLowerCase(),f=K.filter(function(k){return (k[0]+' '+k[1]).toLowerCase().indexOf(v)>-1});
put(ch,f.length?f.map(function(k){return '<div class="rc"><b>PRNU '+k[0]+'</b><p class="kn">'+k[1]+'</p><small>Ketua ranting</small><a href="https://wa.me/6285161033689?text='+encodeURIComponent("Assalamu'alaikum, saya ingin menghubungi PRNU "+k[0])+'" target="_blank" rel="noopener">Tanya lewat WhatsApp</a></div>'}).join(''):'<p class="empty">Kelurahan tidak ditemukan. Periksa ejaan atau hapus kata kunci.</p>')}
q.oninput=draw;draw();

/* ===== PENCARIAN GLOBAL ===== */
var _gs=document.getElementById('gSearch'),_gb=document.getElementById('gsBody'),_gq=document.getElementById('gsq'),_gback=document.getElementById('gsBack');
function _idx(){var a=[];
try{N.forEach(function(n,i){a.push({g:'Berita',t:n[1],s:n[0]+' · '+n[2],h:newsHref(n)})})}catch(e){}
try{Object.keys(T).forEach(function(k){T[k].forEach(function(p){a.push({g:'Pengurus',t:p[1],s:p[0]+' · '+k,h:'#struktur'})})})}catch(e){}
try{K.forEach(function(k){a.push({g:'Ranting',t:'PRNU '+k[0],s:k[1]+' · Ketua ranting',h:'#ranting'})})}catch(e){}
try{(LSV||[]).forEach(function(l){a.push({g:'Layanan',t:l.title,s:l.desc||'',h:l.link||'#layanan'})})}catch(e){}
try{G.forEach(function(g){a.push({g:'Galeri',t:g[0],s:g[2]||'',h:'#galeri'})})}catch(e){}
[['Program & Layanan','#program'],['Susunan Pengurus','#struktur'],['Agenda','#agenda'],['Kabar Terbaru','#berita'],['Galeri','#galeri'],['Ranting','#ranting'],['Layanan Jam\'iyyah','#layanan'],['Majelis Taklim','#majelis'],['Konsultasi Agama','#konsultasi'],['Ambulans','#ambulans'],['Zakat & Infaq','#zis'],['Daftar KTA','#daftar']].forEach(function(x){a.push({g:'Halaman',t:x[0],s:'Buka halaman',h:x[1]})});
return a}
var _flat=[];
function drawGs(v){v=(v||'').trim().toLowerCase();_flat=[];if(!_gb)return;
if(!v){var quick=[['Susunan Pengurus','#struktur'],['Ranting','#ranting'],['Berita','#berita'],['Layanan','#layanan'],['Galeri','#galeri'],['Agenda','#agenda']];put(_gb,'<p class="gs-hint">Ketik kata kunci untuk mencari di seluruh situs, atau pilih tujuan:</p><div class="gs-quick">'+quick.map(function(x){return '<a href="'+x[1]+'" class="gs-q">'+x[0]+'</a>'}).join('')+'</div>');_flat=[];return}
var ix=_idx().filter(function(x){return (x.t+' '+x.s+' '+x.g).toLowerCase().indexOf(v)>-1});
if(!ix.length){put(_gb,'<div class="gs-empty"><b>Tidak ada hasil untuk “'+esc(v)+'”</b><span>Coba kata kunci lain, misalnya nama pengurus, kelurahan, atau judul berita.</span></div>');return}
var groups={};ix.forEach(function(x){(groups[x.g]=groups[x.g]||[]).push(x)});
put(_gb,Object.keys(groups).map(function(g){var list=groups[g];var h='<h4 class="gs-g">'+g+'<span>'+list.length+'</span></h4>';list.slice(0,6).forEach(function(x){_flat.push(x);h+='<a class="gs-r" href="'+x.h+'" data-h="'+x.h+'"><b>'+esc(x.t)+'</b><small>'+esc(x.s)+'</small></a>'});return h}).join(''));
[].forEach.call(_gb.querySelectorAll('.gs-r'),function(a){a.addEventListener('click',function(){closeGs()})})}
var _sel=-1;
function _paint(){[].forEach.call(_gb.querySelectorAll('.gs-r'),function(a,i){a.classList.toggle('sel',i===_sel)});var el=_gb.querySelector('.gs-r.sel');if(el)el.scrollIntoView({block:'nearest'})}
function closeGs(){if(!_gs)return;_gs.hidden=true;document.body.style.overflow='';_sel=-1;if(_hb)_hb.focus()}
function goHash(h){closeGs();go(h)}
if(_gb){_gq.addEventListener('input',function(){_sel=-1;drawGs(_gq.value)});
_gq.addEventListener('keydown',function(e){var rows=[].slice.call(_gb.querySelectorAll('.gs-r'));
if(e.key==='ArrowDown'){e.preventDefault();if(rows.length){_sel=(_sel+1)%rows.length;_paint()}}
else if(e.key==='ArrowUp'){e.preventDefault();if(rows.length){_sel=(_sel-1+rows.length)%rows.length;_paint()}}
else if(e.key==='Enter'){e.preventDefault();var a=_sel>-1?rows[_sel]:rows[0];if(a){var h=a.getAttribute('data-h');closeGs();go(h)}}
else if(e.key==='Escape'){closeGs()}});
_gb.addEventListener('click',function(e){var a=e.target.closest('.gs-q');if(a){e.preventDefault();closeGs();go(a.getAttribute('href'))}});
if(_gback)_gback.addEventListener('click',closeGs);
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openGs()}else if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/i.test(document.activeElement.tagName)){e.preventDefault();openGs()}});
}})();

/* ===== KARTU ANGGOTA ===== */
(function(){try{
var $=function(i){return document.getElementById(i)};
if(!$('kartu-app'))return;
var W=1011,H=638;
/* Stempel/tanda tangan hanya boleh dari path situs sendiri atau URL https.
   Didefinisikan sebelum CFG agar aman dipanggil saat inisialisasi. */
function mediaSrc(s){s=String(s||'').trim();if(/^\/(?!\/)[^\\"'<>]*$/.test(s))return s;try{var u=new URL(s,location.href);if(u.protocol==='https:')return u.href}catch(e){}return ''}
var MWK=window.MWC||{set:function(){return null},tok:function(s){return s}};var CFG={domain:'https://mwcnupondokaren.or.id',pejabat:(MWK.set('kartu')&&MWK.set('kartu').pejabat)||[{j:'Rois Syuriyah',n:'K.H. Mohommad Toha, S.Ag',ttd:''},{j:'Ketua Tanfidziyah',n:'H. Fathur Rahman',ttd:''}],stempel:mediaSrc(MWK.set('kartu')&&MWK.set('kartu').stempel),wa:'6285161033689',
alamat:(MWK.set('kontak')&&MWK.set('kontak').alamat)||'Jl. Garuda Raya No. 107A, Jurangmangu Timur, Kec. Pondok Aren, Kota Tangerang Selatan',kontak:MWK.tok('WA 0851-6103-3689  |  mwcnu.pdaren@gmail.com'),web:'mwcnupondokaren.or.id'};
var LW='/assets/img/img-592fc43a.png';
var RT=window.MWC_RT;
var BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var HF='"Plus Jakarta Sans",system-ui,sans-serif',BF='"Inter",system-ui,sans-serif';
var S={photo:null,rand:null,imgs:null};

function authCfg(){try{var C=window.MWC_CFG||{};return{url:C.supabaseUrl||'',key:C.supabaseKey||''}}catch(e){return{url:'',key:''}}}
function sesGet(){try{var s=JSON.parse(localStorage.getItem('mwc_auth')||'null');if(s&&s.user&&/^local-/.test(String(s.user.id||''))){localStorage.removeItem('mwc_auth');return null}return s}catch(e){return null}}
function sesSet(s){try{if(s)localStorage.setItem('mwc_auth',JSON.stringify(s));else localStorage.removeItem('mwc_auth')}catch(e){}}
function profKey(){var s=sesGet();return s&&s.user&&(s.user.id||s.user.email)}
function profGet(){var k=profKey();if(!k)return null;try{return JSON.parse(localStorage.getItem('mwc_profile_'+k)||'null')}catch(e){return null}}
function pf(p,l,f,d){var v=Object.prototype.hasOwnProperty.call(p,f)?p[f]:l[f];return v==null?(d===undefined?'':d):v}
function profMap(p,l){l=l||{};return{nama:pf(p,l,'nama'),hp:pf(p,l,'hp'),email:pf(p,l,'email'),nia:pf(p,l,'nia'),status:pf(p,l,'status','pending'),issued_at:pf(p,l,'issued_at',null),signers:pf(p,l,'signers',null),wadah:pf(p,l,'wadah'),tingkat:pf(p,l,'tingkat'),ranting:pf(p,l,'ranting'),alamat:pf(p,l,'alamat'),tempat_lahir:pf(p,l,'tempat_lahir'),tanggal_lahir:pf(p,l,'tanggal_lahir'),jk:pf(p,l,'jk'),pekerjaan:pf(p,l,'pekerjaan'),created_at:pf(p,l,'created_at',null),foto_url:pf(p,l,'foto_url')}}
function profCache(row){var k=profKey();if(!k||!row)return null;var s=sesGet(),l=profGet()||{};if(!l.email&&s&&s.user)l.email=s.user.email||'';var m=profMap(row,l);try{localStorage.setItem('mwc_profile_'+k,JSON.stringify(m))}catch(e){}return m}
/* Ambil baris profil dari server. {ok:true,row} bila server menjawab (row null =
   belum ada), {ok:false} bila offline/tanpa sesi/gagal — jangan disamakan. */
function profRow(){var C=authCfg(),s=sesGet();if(!C.url||!C.key||!s||!s.user||!s.access_token||/^local-/.test(String(s.user.id)))return Promise.resolve({ok:false,row:null});
/* Tanpa access token jangan pernah fallback ke anon key — data profil hanya diambil
   dengan sesi milik pengguna (RLS membatasi ke barisnya sendiri). */
return fetch(C.url+'/rest/v1/profiles?id=eq.'+encodeURIComponent(s.user.id)+'&select=*',{headers:{apikey:C.key,Authorization:'Bearer '+s.access_token}}).then(function(r){if(!r.ok)return{ok:false,row:null,status:r.status};return r.json().then(function(a){return{ok:true,row:(a&&a[0])||null}})},function(){return{ok:false,row:null}})}
/* Simpan profil. NIA & status TIDAK pernah dikirim klien — keduanya diatur server
   (issue_nia / guard_profile di supabase-profiles.sql). Mengembalikan Promise. */
function profSave(p){var k=profKey();if(!k)return Promise.resolve(null);p=p||{};
try{var C=authCfg(),s=sesGet();if(!C.url||!C.key||!s||!s.access_token||!s.user||/^local-/.test(String(s.user.id)))return Promise.resolve(null);
var b={};['nama','hp','wadah','tingkat','ranting','alamat','tempat_lahir','jk','pekerjaan'].forEach(function(f){if(p[f]!==undefined)b[f]=p[f]});if(p.tanggal_lahir!==undefined)b.tanggal_lahir=p.tanggal_lahir;
var H={apikey:C.key,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json',Prefer:'return=representation'};
function keep(row){return row?profCache(row):null}
return fetch(C.url+'/rest/v1/profiles?id=eq.'+encodeURIComponent(s.user.id),{method:'PATCH',headers:H,body:JSON.stringify(b)}).then(function(r){
  if(r.status===401){sesSet(null);throw new Error('sesi berakhir — silakan masuk ulang')}
  if(r.status===403)throw new Error('server menolak perubahan data (403) — hubungi sekretariat')
  if(!r.ok)throw new Error('gagal menyimpan profil ('+r.status+')');
  return r.json().then(function(a){if(a&&a.length)return keep(a[0]);
    /* PATCH tidak mengembalikan baris: bisa karena baris belum ada ATAU ditolak RLS
       (mis. status sudah verified/ditolak). Periksa dulu sebelum POST agar tidak
       salah membuat baris baru (409) dan tidak menimpa data terkunci. */
    return fetch(C.url+'/rest/v1/profiles?id=eq.'+encodeURIComponent(s.user.id)+'&select=id',{headers:{apikey:C.key,Authorization:'Bearer '+s.access_token}}).then(function(rg){
      if(rg.status===401){sesSet(null);throw new Error('sesi berakhir — silakan masuk ulang')}
      if(!rg.ok)throw new Error('gagal memeriksa profil ('+rg.status+')');
      return rg.json().then(function(rows){
        if(rows&&rows.length)throw new Error('perubahan data ditolak — data terkunci karena kartu sudah diverifikasi atau ditolak. Hubungi sekretariat.');
        return fetch(C.url+'/rest/v1/profiles',{method:'POST',headers:H,body:JSON.stringify(Object.assign({id:s.user.id,email:s.user.email||''},b))}).then(function(r2){
          if(r2.status===401){sesSet(null);throw new Error('sesi berakhir — silakan masuk ulang')}
          if(r2.status===409)throw new Error('profil sudah ada — muat ulang lalu coba lagi');
          if(!r2.ok)throw new Error('gagal membuat profil ('+r2.status+')');
          return r2.json()}).then(function(a2){return keep(a2&&a2[0])})
      })
    })
  })
})}catch(e){return Promise.reject(e)}}
function sbErr(r){return r&&r.msg?(r.code+' '+r.msg):(r&&r.message)}
function sbAuth(path,body){var C=authCfg();if(!C.url||!C.key)return Promise.reject('server');return fetch(C.url+'/auth/v1/'+path,{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw sbErr(j);return j})})}
function profFetch(){var C=authCfg(),s=sesGet();if(!C.url||!C.key||!s||!s.user||/^local-/.test(String(s.user.id)))return Promise.resolve(profGet());
if(!s.access_token)return Promise.resolve(profGet());
return profRow().then(function(res){if(res.ok&&res.row){var m=profCache(res.row);if(m)return m}return profGet()}).catch(function(){return profGet()})}
function authMsg(t,bad,ok){var m=$('kAuthMsg');if(m){m.textContent=t;m.style.color=bad?'#D9534F':(ok?'#1F7A4D':'')}}
/* Tombol "Kirim ulang email konfirmasi" hanya ditampilkan saat memang relevan. */
function showResend(on){var b=$('kResend');if(b)b.hidden=!on}
/* Terjemahkan kode error Supabase Auth menjadi kalimat Indonesia yang bisa
   ditindaklanjuti. Supabase memakai pesan generik yang sama untuk beberapa
   sebab berbeda, jadi teks di bawah menjelaskan kemungkinannya. */
function authErrText(raw){var m=String(raw||'').toLowerCase();
  if(!m)return 'Terjadi kendala saat menghubungi server. Periksa koneksi internet Anda lalu coba lagi.';
  if(m.indexOf('email not confirmed')>-1||m.indexOf('email_not_confirmed')>-1||m.indexOf('not confirmed')>-1)
    return 'Email Anda belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk (cek juga folder Spam/Promotions), lalu masuk kembali. Belum menerima email? Klik “Kirim ulang email konfirmasi”.';
  if(m.indexOf('email_already_confirmed')>-1||m.indexOf('already confirmed')>-1)
    return 'Email ini sudah dikonfirmasi. Silakan masuk dengan kata sandi Anda.';
  if(m.indexOf('user_not_found')>-1)
    return 'Email ini belum terdaftar. Periksa ejaan email, atau daftar di tab “Buat akun & profil”.';
  if(m.indexOf('invalid login credentials')>-1||m.indexOf('invalid_credentials')>-1)
    return 'Email atau kata sandi salah, atau akun belum terdaftar. Periksa ejaan email lalu coba lagi. Jika lupa sandi, gunakan “Lupa kata sandi?”. Catatan: akun yang dibuat lewat Google tidak bisa masuk dengan kata sandi.';
  if(m.indexOf('already registered')>-1||m.indexOf('already been registered')>-1||m.indexOf('user_already_exists')>-1)
    return 'Email ini sudah terdaftar. Silakan masuk di tab “Masuk”, atau gunakan “Lupa kata sandi?” bila lupa sandi.';
  if(m.indexOf('weak password')>-1||m.indexOf('password should be at least')>-1||m.indexOf('weak_password')>-1)
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter, sebaiknya gabungan huruf dan angka.';
  if(m.indexOf('rate limit')>-1||m.indexOf('too many requests')>-1||m.indexOf('for security purposes')>-1||m.indexOf('over_email_send_rate_limit')>-1||m.indexOf('429')>-1)
    return 'Terlalu banyak percobaan dalam waktu singkat. Tunggu beberapa menit lalu coba lagi.';
  if(m.indexOf('signup')>-1&&m.indexOf('disabled')>-1)
    return 'Pendaftaran akun sedang ditutup. Hubungi sekretariat MWCNU Pondok Aren.';
  if(m.indexOf('email_address_invalid')>-1||m.indexOf('invalid email')>-1||(m.indexOf('email address')>-1&&m.indexOf('invalid')>-1))
    return 'Format email tidak dikenali server. Periksa kembali alamat email Anda.';
  if(m.indexOf('failed to fetch')>-1||m.indexOf('networkerror')>-1||m.indexOf('network request failed')>-1)
    return 'Tidak dapat terhubung ke server akun. Periksa koneksi internet Anda lalu coba lagi.';
  return 'Gagal memproses: '+raw+'. Coba lagi beberapa saat atau hubungi sekretariat.'}
function applyProf(){var p=profGet();if(!p)return;function set(id,v){var e=$(id);if(e&&v&&!e.value)e.value=v}set('k-nama',p.nama);set('k-hp',p.hp);set('k-wadah',p.wadah);set('k-tingkat',p.tingkat);set('k-alamat',p.alamat);set('k-tmp',p.tempat_lahir);set('k-tgl',p.tanggal_lahir);set('k-jk',p.jk);set('k-kerja',p.pekerjaan);try{if(p.tingkat)$('k-tingkat').dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}set('k-rt',p.ranting)}
function toggleAuth(){var s=sesGet(),ok=!!(s&&s.user),p=profGet();
/* Tautan menu Profil hanya untuk sesi server; sesi lokal/offline diarahkan ke laman Daftar. */
var nl=$('nav-pr');if(nl)nl.hidden=!(ok&&s&&!/^local-/.test(String(s.user.id||'')));
$('kAuth').hidden=ok;$('kBar').hidden=!ok;$('kGate').hidden=!ok;
if(ok){$('kWho').textContent=p&&p.nama?p.nama:(s.user.email||'Pengguna');$('kProfState').textContent=p&&p.nia?('Nomor induk '+p.nia+' · '+(p.status==='verified'?'terverifikasi':p.status==='rejected'?'ditolak':'menunggu verifikasi')):(p&&p.nama?'Profil sudah dibuat — nomor induk diterbitkan setelah pengurus memverifikasi.':'Profil belum dibuat — lengkapi data diri lalu klik Simpan data.');applyProf();draw()}}
function finishLogin(user,token,extra,rt){sesSet({access_token:token||'',refresh_token:rt||'',user:{id:user.id,email:user.email||'',email_confirmed_at:user.email_confirmed_at||''}});
showResend(false);authMsg('');toggleAuth();
/* Jangan pernah menimpa data server dengan string kosong. Ambil baris server
   lebih dulu: gabungkan nama/HP dari formulir hanya ke kolom yang masih kosong;
   bila baris belum ada, buat hanya saat ada data bernilai (bukan profil kosong). */
profRow().then(function(res){
  if(!res.ok)return;
  var ex=extra||{},nm=String(ex.nama||'').trim(),hp=String(ex.hp||'').trim();
  if(res.row){
    profCache(res.row);toggleAuth();
    var patch={};
    if(nm&&!(res.row.nama||'').trim())patch.nama=nm;
    if(hp&&!(res.row.hp||'').trim())patch.hp=hp;
    if(patch.nama||patch.hp)return profSave(patch).then(function(){toggleAuth()});
    return;
  }
  if(!nm&&!hp)return;
  return profSave({nama:nm,hp:hp,email:user.email||''}).then(function(){toggleAuth()});
}).catch(function(){})}
/* Ikon mata pada kolom kata sandi: berlaku untuk tab Masuk maupun Buat akun. */
(function passEye(){var btn=$('a-pass-eye'),inp=$('a-pass');if(!btn||!inp)return;
  btn.addEventListener('click',function(){
    var show=inp.type==='password';
    inp.type=show?'text':'password';
    btn.classList.toggle('on',show);
    btn.setAttribute('aria-pressed',show?'true':'false');
    var label=show?'Sembunyikan kata sandi':'Tampilkan kata sandi';
    btn.setAttribute('aria-label',label);btn.title=label;
    try{inp.focus({preventScroll:true});var n=inp.value.length;inp.setSelectionRange(n,n)}catch(e){}
  });
})();
$('kTabIn').addEventListener('click',function(){$('kTabIn').classList.add('on');$('kTabUp').classList.remove('on');document.querySelectorAll('#kAuthF [data-reg]').forEach(function(e){e.hidden=true});$('kAuthBtn').textContent='Masuk';$('a-pass').autocomplete='current-password';$('kForgot').hidden=false});
$('kTabUp').addEventListener('click',function(){$('kTabUp').classList.add('on');$('kTabIn').classList.remove('on');document.querySelectorAll('#kAuthF [data-reg]').forEach(function(e){e.hidden=false});$('kAuthBtn').textContent='Buat akun & profil';$('a-pass').autocomplete='new-password';$('kForgot').hidden=true});
document.querySelectorAll('#kAuthF [data-reg]').forEach(function(e){e.hidden=true});
/* Tab awal adalah Masuk: tampilkan tautan lupa sandi (di markup ia tersembunyi
   agar tidak berkedip sebelum skrip siap). */
$('kForgot').hidden=false;
$('kAuthF').addEventListener('submit',function(e){e.preventDefault();var em=$('a-email').value.trim().toLowerCase(),pw=$('a-pass').value,nm=$('a-nama').value.trim(),hp=$('a-hp').value.trim(),isUp=$('kTabUp').classList.contains('on');
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return authMsg('Mohon isi email yang valid.',1);
if(pw.length<6)return authMsg('Kata sandi minimal 6 karakter.',1);
if(isUp){if(!nm)return authMsg('Mohon isi nama lengkap untuk membuat profil.',1);if(hp.replace(/\D/g,'').length<9)return authMsg('Mohon isi nomor HP yang valid.',1)}
authMsg('Memproses…');$('kAuthBtn').disabled=true;
sbAuth(isUp?'signup':'token?grant_type=password',isUp?{email:em,password:pw,options:{data:{name:nm},email_redirect_to:location.origin+'/'}}:{email:em,password:pw}).then(function(j){
  $('kAuthBtn').disabled=false;
  if(j&&!j.user&&!j.access_token&&!j.session){showResend(true);authMsg('Pendaftaran berhasil. Kami mengirim tautan konfirmasi ke email Anda — cek juga folder Spam/Promotions. Setelah email dikonfirmasi, masuk kembali di tab Masuk. Belum menerima email? Klik “Kirim ulang email konfirmasi”.',0,1);return}
  var u=(j&&j.user)||(j&&j.session&&j.session.user);if(!u){authMsg('Server tidak mengembalikan sesi. Coba lagi.',1);return}
  if(!u.email_confirmed_at){showResend(true);authMsg('Email Anda belum dikonfirmasi. Buka tautan konfirmasi di email (cek juga folder Spam/Promotions), lalu masuk kembali. Belum menerima email? Klik “Kirim ulang email konfirmasi”.');return}
  finishLogin(u,(j.access_token||(j.session&&j.session.access_token)),{nama:nm,hp:hp},(j.refresh_token||(j.session&&j.session.refresh_token)||''));authMsg('Berhasil masuk.')
}).catch(function(err){$('kAuthBtn').disabled=false;
  var m=String(err||'');
  if(!authCfg().url){authMsg('Layanan akun belum tersedia. Kartu Anggota memerlukan akun terdaftar — hubungi sekretariat.',1);return}
  showResend(/not confirmed|email_not_confirmed/i.test(m));
  /* Tidak ada lagi masuk otomatis: akun palsu lokal membuat NIA bisa diklaim orang lain. */
  authMsg(authErrText(m),1)
})});
$('kOut').addEventListener('click',function(){var k=profKey();sesSet(null);try{if(k)localStorage.removeItem('mwc_profile_'+k)}catch(e){}toggleAuth();authMsg('')})
/* Lupa kata sandi: kirim tautan reset ke email yang diketik di form masuk. */
$('kForgot').addEventListener('click',function(){var C=authCfg(),em=v('a-email');
  if(!C.url){authMsg('Layanan akun belum tersedia — hubungi sekretariat.',1);return}
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){authMsg('Isi email Anda di kolom Email, lalu klik lagi tombol ini.',1);return}
  authMsg('Mengirim tautan reset…');
  fetch(C.url+'/auth/v1/recover',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({email:em,redirect_to:location.origin+'/'})})
  .then(function(r){authMsg('Jika email terdaftar, tautan reset sudah dikirim. Periksa kotak masuk (dan folder spam).')})
  .catch(function(){authMsg('Gagal mengirim. Periksa koneksi lalu coba lagi.',1)})
});
/* Kirim ulang email konfirmasi pendaftaran (hanya untuk akun yang belum dikonfirmasi). */
$('kResend').addEventListener('click',function(){var C=authCfg(),em=v('a-email').toLowerCase(),b=$('kResend');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){authMsg('Isi email Anda di kolom Email, lalu klik lagi “Kirim ulang email konfirmasi”.',1);return}
  if(!C.url){authMsg('Layanan akun belum tersedia — hubungi sekretariat.',1);return}
  authMsg('Mengirim ulang email konfirmasi…');b.disabled=true;
  fetch(C.url+'/auth/v1/resend',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({type:'signup',email:em,options:{email_redirect_to:location.origin+'/'}})})
  .then(function(r){b.disabled=false;
    if(r.ok){authMsg('Email konfirmasi sudah dikirim ulang ke '+em+'. Buka tautannya (cek juga Spam/Promotions), lalu masuk kembali.',0,1);return}
    return r.json().catch(function(){return{}}).then(function(j){authMsg(authErrText(sbErr(j)||('HTTP '+r.status)),1)})
  })
  .catch(function(){b.disabled=false;authMsg('Gagal mengirim ulang email konfirmasi. Periksa koneksi internet lalu coba lagi.',1)})
});
/* Tautan konfirmasi/reset dari email mendarat di beranda dengan
   #access_token=... (Supabase tidak mengizinkan fragment di Redirect URL).
   Sesi dibuat langsung agar warga tidak perlu mengetik ulang kata sandi,
   lalu diarahkan ke halaman Kartu Anggota. */
(function confirmFragment(){
  var h=(location.hash||'').replace(/^#/,'');
  if(!h||h.indexOf('access_token=')<0)return;
  var C=authCfg();if(!C.url||!C.key)return;
  var q={};h.split('&').forEach(function(kv){var i=kv.indexOf('=');if(i>0)q[kv.slice(0,i)]=kv.slice(i+1)});
  var tok=q.access_token,rt=q.refresh_token||'';
  if(!tok)return;
  history.replaceState(null,'',location.pathname+location.search);
  fetch(C.url+'/auth/v1/user',{headers:{apikey:C.key,Authorization:'Bearer '+tok}})
  .then(function(r){return r.json().then(function(j){if(!r.ok)throw sbErr(j);return j})})
  .then(function(u){
    finishLogin(u,tok,{nama:(u.user_metadata&&u.user_metadata.name)||''},rt);
    go('daftar');
    authMsg('Berhasil masuk. Email Anda telah dikonfirmasi — silakan lanjut mengisi Kartu Anggota.',0,1)
  })
  .catch(function(){
    go('daftar');
    authMsg('Tautan konfirmasi kedaluwarsa atau tidak valid. Silakan masuk dengan email dan kata sandi Anda.')
  })
})();
function v(id){return($(id).value||'').trim()}
function fmt(d){return d.getDate()+' '+BL[d.getMonth()]+' '+d.getFullYear()}
function fmtIso(s){var a=String(s).split('-');return a.length==3&&a[0]?parseInt(a[2],10)+' '+BL[parseInt(a[1],10)-1]+' '+a[0]:''}
function cd(s){return window.MWC_NIA_CD(s)}
function lvl(){return v('k-tingkat')}
/* NIA diterbitkan server (issue_nia di supabase-profiles.sql) setelah pengurus
   memverifikasi. Klien hanya membaca — tidak pernah membuat atau mengubahnya. */
function nia(){var p=profGet();return(p&&p.nia)||''}

function info(){var t=new Date(),L=lvl(),rt=v('k-rt'),p=profGet()||{};return{nia:nia(),nama:v('k-nama'),jk:v('k-jk'),tmp:v('k-tmp'),tgl:fmtIso(v('k-tgl')),alamat:v('k-alamat'),rt:rt,wilayah:L=='MWCNU'?'MWCNU Kec. Pondok Aren':L=='PRNU'?('PRNU'+(rt?' '+rt:'')):'',kerja:v('k-kerja'),wadah:v('k-wadah'),hp:v('k-hp'),terbit:fmt(t),status:p.status||'pending'}}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function txt(c,t,x,y,font,col,ls,al){c.font=font;c.fillStyle=col;c.textAlign=al||'left';if('letterSpacing' in c)c.letterSpacing=(ls||0)+'px';c.fillText(t,x,y);if('letterSpacing' in c)c.letterSpacing='0px'}
function fitF(c,t,maxW,fam,wt,max,min){var s=max;while(s>min){c.font=wt+' '+s+'px '+fam;if(c.measureText(t).width<=maxW)break;s--}return wt+' '+s+'px '+fam}
/* Perkecil font sampai batas minimum; bila masih terlalu panjang, potong
   dengan elipsis agar teks panjang tidak meluber keluar kartu. */
function fitC(c,t,maxW,fam,wt,max,min){t=String(t==null?'':t);var f=fitF(c,t,maxW,fam,wt,max,min);c.font=f;if(c.measureText(t).width<=maxW)return t;var s=t;while(s.length&&c.measureText(s+'\u2026').width>maxW)s=s.slice(0,-1);return s+'\u2026'}
function wrap(c,t,maxW,maxL,font){c.font=font;var w=String(t).split(/\s+/).filter(Boolean),L=[],cur='';w.forEach(function(x){var tr=cur?cur+' '+x:x;if(c.measureText(tr).width>maxW&&cur){L.push(cur);cur=x}else cur=tr});if(cur)L.push(cur);if(L.length>maxL){L=L.slice(0,maxL);var l=L[maxL-1];while(l.length&&c.measureText(l+'\u2026').width>maxW)l=l.slice(0,-1);L[maxL-1]=l+'\u2026'}return L}
function glow(c,x,y,r,col){var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function dots(c,col,gap){c.fillStyle=col;for(var y=18;y<H;y+=gap)for(var x=18;x<W;x+=gap){c.beginPath();c.arc(x,y,1.5,0,6.2832);c.fill()}}
function bar(c,y,h){var g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#FFC94A');g.addColorStop(.55,'#E4761B');g.addColorStop(1,'#2BD9A0');c.fillStyle=g;c.fillRect(0,y,W,h)}
function logo(c,img,x,y,h){if(!img)return 0;var w=h*img.width/img.height;c.drawImage(img,x,y,w,h);return w}
function lbl(c,t,x,y,col){txt(c,t,x,y,'700 13px '+BF,col||'#8FE9C6',2)}
function photo(c,d,x,y,w,h){c.save();rr(c,x,y,w,h,20);c.clip();var p=S.photo;if(p){var z=+$('k-zoom').value,px=+$('k-px').value,py=+$('k-py').value,sc=Math.max(w/p.width,h/p.height)*z,dw=p.width*sc,dh=p.height*sc;c.drawImage(p,x-(dw-w)*px,y-(dh-h)*py,dw,dh)}else{c.fillStyle='#1C4A38';c.fillRect(x,y,w,h);c.fillStyle='#2E6B52';c.beginPath();c.arc(x+w/2,y+h*.38,w*.2,0,6.2832);c.fill();c.beginPath();c.ellipse(x+w/2,y+h*.95,w*.42,h*.3,0,0,6.2832);c.fill();txt(c,'FOTO 3\u00d74',x+w/2,y+h-18,'700 14px '+BF,'rgba(255,255,255,.55)',2,'center')}c.restore()}
function front(c,d){
/* Panel identitas hanya sampai y=530; sisanya panel krem untuk tanda tangan,
   stempel, dan masa berlaku agar bagian bawah kartu tidak bertumpuk. */
var g=c.createLinearGradient(0,0,W,530);g.addColorStop(0,'#0F3B2C');g.addColorStop(1,'#0A2A20');c.fillStyle=g;c.fillRect(0,0,W,530);
glow(c,140,40,440,'rgba(43,217,160,.30)');glow(c,W-70,470,380,'rgba(228,118,27,.27)');dots(c,'rgba(255,255,255,.07)',26);
c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=2;[170,250,330].forEach(function(r){c.beginPath();c.arc(W-30,150,r,0,6.2832);c.stroke()});
bar(c,0,10);
var lw=logo(c,S.imgs.lw,40,28,66),tx=40+lw+20;
txt(c,'KARTU ANGGOTA',tx,52,'700 21px '+HF,'#FFC94A',3);
txt(c,'MWCNU PONDOK AREN',tx,90,'700 38px '+HF,'#FFFFFF',.5);
txt(c,'Majelis Wakil Cabang Nahdlatul Ulama \u00b7 Kec. Pondok Aren',tx,115,'500 15px '+BF,'rgba(255,255,255,.72)');
var hl=c.createLinearGradient(40,0,W-40,0);hl.addColorStop(0,'rgba(255,201,74,.9)');hl.addColorStop(1,'rgba(255,201,74,0)');c.fillStyle=hl;c.fillRect(40,132,W-80,2);
var px=40,py=150,pw=210,ph=280;c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=22;c.shadowOffsetY=9;var bg=c.createLinearGradient(px,py,px+pw,py+ph);bg.addColorStop(0,'#FFC94A');bg.addColorStop(1,'#2BD9A0');c.fillStyle=bg;rr(c,px-6,py-6,pw+12,ph+12,26);c.fill();c.restore();photo(c,d,px,py,pw,ph);
c.fillStyle='#FFC94A';rr(c,px,py+ph+14,pw,38,19);c.fill();txt(c,(d.wadah||'WADAH KHIDMAH').toUpperCase(),px+pw/2,py+ph+39,'700 16px '+BF,'#06241A',1.5,'center');
var x0=282,mw=W-44-x0;
lbl(c,'NOMOR INDUK ANGGOTA',x0,164);var niaTxt=d.nia||'BELUM DITERBITKAN';txt(c,fitC(c,niaTxt,mw,HF,'700',34,20),x0,200,fitF(c,niaTxt,mw,HF,'700',34,20),d.nia?'#FFFFFF':'rgba(255,255,255,.45)',1);
lbl(c,'NAMA LENGKAP',x0,240);var nm=d.nama||'Nama lengkap';txt(c,fitC(c,nm,mw,HF,'700',38,22),x0,278,fitF(c,nm,mw,HF,'700',38,22),d.nama?'#FFFFFF':'rgba(255,255,255,.4)');
lbl(c,'TEMPAT, TANGGAL LAHIR',x0,316);var ttl=(d.tmp||d.tgl)?[d.tmp,d.tgl].filter(Boolean).join(', '):'Tempat, tanggal lahir';txt(c,fitC(c,ttl,mw,BF,'600',23,16),x0,346,fitF(c,ttl,mw,BF,'600',23,16),d.tmp&&d.tgl?'#FFFFFF':'rgba(255,255,255,.4)');
lbl(c,'ALAMAT',x0,382);var al=wrap(c,d.alamat||'Alamat lengkap',mw,2,'500 22px '+BF);al.forEach(function(l,i){txt(c,l,x0,412+i*26,'500 22px '+BF,d.alamat?'#FFFFFF':'rgba(255,255,255,.4)')});
lbl(c,'WILAYAH',x0,474);var wl=d.wilayah||'-';txt(c,fitC(c,wl,340,BF,'600',23,15),x0,504,fitF(c,wl,340,BF,'600',23,15),'#FFFFFF');
lbl(c,'PEKERJAAN',x0+376,474);var kj=d.kerja||'-';txt(c,fitC(c,kj,mw-376,BF,'600',23,15),x0+376,504,fitF(c,kj,mw-376,BF,'600',23,15),'#FFFFFF');
if(d.status!=='verified'){c.save();c.translate(W/2,330);c.rotate(-Math.PI/9);c.textAlign='center';c.font='800 64px '+HF;c.fillStyle='rgba(255,201,74,.20)';c.fillText('BELUM TERVERIFIKASI',0,0);c.font='700 22px '+BF;c.fillStyle='rgba(255,201,74,.30)';c.fillText('Kartu belum sah sebagai bukti keanggotaan',0,40);c.restore()}
c.fillStyle='#FBF8F0';c.fillRect(0,530,W,H-530);
c.fillStyle='#E4761B';c.fillRect(0,530,W,3);
txt(c,'Tradisi, Harmoni, Masa Depan',44,570,'italic 600 16px '+HF,'#0E6B45');
txt(c,'Terbit '+d.terbit+'  \u00b7  Berlaku selamanya',44,596,'500 14px '+BF,'#5B6F65');
txt(c,'mwcnupondokaren.or.id',44,620,'700 14px '+BF,'#1E4D3A',.4);
CFG.pejabat.forEach(function(p,i){var xc=i?812:472;txt(c,String(p.j||'').toUpperCase(),xc,552,'700 11px '+BF,'#7A8A80',1.4,'center');var sg=S.imgs.ttd[i];if(sg){var k=Math.min(150/sg.width,32/sg.height),sw=sg.width*k,sh=sg.height*k;c.drawImage(sg,xc-sw/2,588-sh,sw,sh)}c.fillStyle='#C9D4CC';c.fillRect(xc-84,590,168,1.5);txt(c,fitC(c,p.n,215,HF,'700',18,12),xc,617,fitF(c,p.n,215,HF,'700',18,12),'#17352A',0,'center')});
/* Stempel hanya dibubuhkan pada kartu terverifikasi agar tidak menyamarkan status. */
if(d.status==='verified'&&S.imgs.stempel){var sp=S.imgs.stempel,k=Math.min(94/sp.width,94/sp.height);if(k>0){var sw=sp.width*k,sh=sp.height*k;c.save();c.globalAlpha=.95;c.translate(636,566);c.rotate(-.16);c.drawImage(sp,-sw/2,-sh/2,sw,sh);c.restore()}}
bar(c,H-6,6)}
function qr(c,text,x,y,size){var q=qrcode(0,'M');q.addData(text);q.make();var n=q.getModuleCount(),k=Math.floor(size/n),ox=x+Math.floor((size-k*n)/2),oy=y+Math.floor((size-k*n)/2);c.fillStyle='#0A2118';for(var r=0;r<n;r++)for(var s=0;s<n;s++)if(q.isDark(r,s))c.fillRect(ox+s*k,oy+r*k,k,k)}
function back(c,d){
c.fillStyle='#FAF9F5';c.fillRect(0,0,W,H);dots(c,'rgba(30,77,58,.08)',26);
var g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#0F3B2C');g.addColorStop(1,'#1E4D3A');c.fillStyle=g;c.fillRect(0,0,W,88);glow(c,W-60,10,280,'rgba(43,217,160,.25)');bar(c,84,5);
var lw=logo(c,S.imgs.lw,40,14,60),tx=40+lw+18;
txt(c,'KARTU ANGGOTA',tx,40,'700 19px '+HF,'#FFC94A',3);txt(c,'MWCNU PONDOK AREN',tx,76,'700 33px '+HF,'#FFFFFF',.5);
c.save();c.shadowColor='rgba(8,32,26,.22)';c.shadowBlur=20;c.shadowOffsetY=7;c.fillStyle='#FFFFFF';rr(c,40,112,264,264,22);c.fill();c.restore();c.strokeStyle='#E3E7E1';c.lineWidth=2;rr(c,40,112,264,264,22);c.stroke();
if(d.status!=='verified'){c.save();c.translate(W/2,H/2);c.rotate(-Math.PI/9);c.textAlign='center';c.font='800 58px '+HF;c.fillStyle='rgba(15,59,44,.16)';c.fillText('BELUM TERVERIFIKASI',0,0);c.restore()}
if(d.nia){qr(c,CFG.domain+'/v/'+d.nia,60,132,224);txt(c,'PINDAI UNTUK VERIFIKASI',172,412,'700 14px '+BF,'#1E4D3A',1,'center');txt(c,d.nia,172,444,fitF(c,d.nia,250,HF,'700',22,14),'#17352A',.5,'center');txt(c,CFG.web,172,470,'500 14px '+BF,'#5B6F65',0,'center')}
else{txt(c,'QR DITERBITKAN',172,226,'700 19px '+HF,'#8A6400',1,'center');txt(c,'SETELAH VERIFIKASI',172,256,'700 19px '+HF,'#8A6400',1,'center');var nb='Nomor induk belum diterbitkan pengurus.';txt(c,fitC(c,nb,250,BF,'600',14,11),172,412,fitF(c,nb,250,BF,'600',14,11),'#8A6400',0,'center')}
var x0=340,mw=W-44-x0,ink='#17352A',mut='#4A5F55';
lbl(c,'FUNGSI KARTU',x0,136,'#1E4D3A');
['Verifikasi keanggotaan','Absensi kegiatan','Layanan jam\u2019iyyah'].forEach(function(t,i){var y=182+i*44;c.fillStyle='#E4761B';c.beginPath();c.arc(x0+11,y-7,11,0,6.2832);c.fill();c.strokeStyle='#FFFFFF';c.lineWidth=3;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x0+5.5,y-7);c.lineTo(x0+9.5,y-3);c.lineTo(x0+17,y-12);c.stroke();txt(c,t,x0+34,y,'700 21px '+BF,ink)});
c.fillStyle='rgba(30,77,58,.18)';c.fillRect(x0,300,mw,1.5);
lbl(c,'SEKRETARIAT',x0,336,'#1E4D3A');wrap(c,CFG.alamat,mw,2,'500 18px '+BF).forEach(function(l,i){txt(c,l,x0,368+i*25,'500 18px '+BF,mut)});
txt(c,CFG.kontak,x0,438,'600 18px '+BF,ink);
txt(c,CFG.web,x0,468,'500 18px '+BF,'#1E4D3A');
c.fillStyle='rgba(30,77,58,.06)';rr(c,40,498,W-80,104,18);c.fill();
txt(c,'Kartu ini milik MWCNU Pondok Aren dan hanya berlaku bagi pemegang yang tercantum.',64,538,'700 18px '+BF,ink);
txt(c,'Berlaku setelah diverifikasi pengurus \u00b7 hubungi sekretariat bila menemukan kartu ini.',64,568,'500 17px '+BF,mut);
bar(c,H-6,6)}
/* Ubah gambar tinta gelap di atas latar terang menjadi siluet berwarna `tone`
   (bawaan putih) agar terbaca di panel gelap maupun panel krem. */
function ink(im,tone){if(!im)return null;var cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;var x=cv.getContext('2d');x.drawImage(im,0,0);var t=tone||[255,255,255];try{var d=x.getImageData(0,0,cv.width,cv.height),p=d.data;for(var i=0;i<p.length;i+=4){var l=(0.299*p[i]+0.587*p[i+1]+0.114*p[i+2])/255;p[i+3]=Math.round(p[i+3]*(1-l));p[i]=t[0];p[i+1]=t[1];p[i+2]=t[2]}x.putImageData(d,0,0)}catch(e){}return cv}
function li(src){return new Promise(function(r){if(!src)return r(null);var i=new Image();if(/^https?:/i.test(src))i.crossOrigin='anonymous';i.onload=function(){r(i)};i.onerror=function(){r(null)};i.src=src})}
async function ensure(){if(S.imgs)return;try{if(document.fonts&&document.fonts.load)await Promise.all([document.fonts.load('700 30px "Plus Jakarta Sans"'),document.fonts.load('500 20px "Inter"'),document.fonts.load('700 20px "Inter"'),document.fonts.load('italic 600 17px "Plus Jakarta Sans"')])}catch(e){}
/* Guard: CMS kartu.pejabat bisa berisi kurang dari 2 pejabat — jangan sampai
   CFG.pejabat[1] melempar TypeError dan kartu tampil kosong. */
var p0=CFG.pejabat[0]||{},p1=CFG.pejabat[1]||p0;S.imgs={lw:await li(LW),ttd:[ink(await li(p0.ttd),[23,53,42]),ink(await li(p1.ttd),[23,53,42])],stempel:await li(CFG.stempel)}}
var tm=null;
async function draw(){await ensure();var d=info();front($('k-front').getContext('2d'),d);back($('k-back').getContext('2d'),d);var st=$('kProfState');if(st&&d.nia)st.textContent='Nomor induk '+d.nia+' · '+(d.status==='verified'?'terverifikasi':d.status==='rejected'?'ditolak':'menunggu verifikasi');$('k-nia-p').textContent=d.nia?('Nomor induk Anda: '+d.nia+(d.status==='verified'?' (terverifikasi)':d.status==='rejected'?' (ditolak)':' (menunggu verifikasi)')):(d.status==='rejected'?'Pendaftaran sebelumnya ditolak. Perbaiki data diri bila perlu lalu klik Simpan data, atau hubungi sekretariat.':'Nomor induk belum diterbitkan. Isi data diri lalu klik Simpan data, kemudian tunggu verifikasi pengurus ranting/sekretariat.');var lk=$('k-lock');if(lk)lk.hidden=d.status==='verified';}
function sched(){clearTimeout(tm);tm=setTimeout(draw,140)}
function msg(t,bad){var m=$('k-msg');m.textContent=t;m.style.color=bad?'#D9534F':''}
$('kartu-app').addEventListener('input',sched);$('kartu-app').addEventListener('change',sched);function tg(){var p=lvl();$('k-rt-w').hidden=p!=='PRNU';$('k-wil').hidden=p!=='MWCNU'}$('kartu-app').addEventListener('change',tg);tg();
$('k-foto').addEventListener('change',function(){var f=this.files&&this.files[0];if(!f)return;var fr=new FileReader();fr.onload=function(){var im=new Image();im.onload=function(){var m=1400,sc=Math.min(1,m/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*sc);cv.height=Math.round(im.height*sc);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);S.photo=cv;$('k-zoom').value=1;$('k-px').value=.5;$('k-py').value=.35;$('k-crop').hidden=false;$('k-foto-t').textContent='Foto dipilih: '+f.name;document.querySelector('.kt-drop').classList.remove('err');draw()};im.onerror=function(){msg('Foto tidak dapat dibaca. Coba foto lain.',1)};im.src=fr.result};fr.readAsDataURL(f)});
function valid(saveOnly){var need=[['k-nama','nama lengkap'],['k-jk','jenis kelamin'],['k-wadah','wadah khidmat'],['k-tmp','tempat lahir'],['k-tgl','tanggal lahir'],['k-alamat','alamat'],['k-tingkat','asal pengurus / anggota']],bad=null;if(v('k-tingkat')=='PRNU')need.push(['k-rt','kelurahan / ranting']);need.push(['k-hp','nomor HP']);
[].forEach.call(document.querySelectorAll('.kt-f .err'),function(e){e.classList.remove('err')});
need.forEach(function(n){var e=$(n[0]);if(!e.value.trim()){e.classList.add('err');if(!bad)bad=[e,n[1]]}});
if(!saveOnly){if(!S.photo){document.querySelector('.kt-drop').classList.add('err');if(!bad)bad=[$('k-foto'),'foto']}
if(!bad&&!$('k-ok').checked){bad=[$('k-ok'),'persetujuan data']}}
if(bad){msg('Mohon lengkapi: '+bad[1]+'.',1);try{(bad[0].closest('.fld')||bad[0]).scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}return false}msg('');return true}
function blob(cv,type,q){return new Promise(function(r){cv.toBlob(r,type,q)})}
async function bytes(cv){var b=await blob(cv,'image/jpeg',.95);return new Uint8Array(await b.arrayBuffer())}
function pdf(pages,pw,ph){var enc=new TextEncoder(),parts=[],off=0,xr=[],K=72/25.4;
function put(x){var b=typeof x==='string'?enc.encode(x):x;parts.push(b);off+=b.length}
function obj(n,body){xr[n]=off;put(n+' 0 obj\n'+body+'\nendobj\n')}
function so(n,dict,b){xr[n]=off;put(n+' 0 obj\n<< '+dict+' /Length '+b.length+' >>\nstream\n');put(b);put('\nendstream\nendobj\n')}
var n=4,pg=pages.map(function(p){var o={p:n++,c:n++,im:p.imgs.map(function(){return n++})};return o}),f=function(x){return x.toFixed(3)};
put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids ['+pg.map(function(o){return o.p+' 0 R'}).join(' ')+'] /Count '+pg.length+' >>');obj(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
pages.forEach(function(p,i){var o=pg[i],cs='';
p.imgs.forEach(function(m,j){cs+='q '+f(m.mw*K)+' 0 0 '+f(m.mh*K)+' '+f(m.x*K)+' '+f((ph-m.y-m.mh)*K)+' cm /Im'+j+' Do Q\n'});
(p.lines||[]).forEach(function(l){cs+='0.25 w 0.2 G '+f(l[0]*K)+' '+f((ph-l[1])*K)+' m '+f(l[2]*K)+' '+f((ph-l[3])*K)+' l S\n'});
(p.texts||[]).forEach(function(t){cs+='BT /F1 '+t.s+' Tf '+(t.g||0.25)+' g '+f(t.x*K)+' '+f((ph-t.y)*K)+' Td ('+String(t.t).replace(/[\\()]/g,'\\$&')+') Tj ET\n'});
obj(o.p,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+f(pw*K)+' '+f(ph*K)+'] /Resources << /Font << /F1 3 0 R >> /XObject << '+o.im.map(function(x,j){return'/Im'+j+' '+x+' 0 R'}).join(' ')+' >> >> /Contents '+o.c+' 0 R >>');
so(o.c,'',enc.encode(cs));
p.imgs.forEach(function(m,j){so(o.im[j],'/Type /XObject /Subtype /Image /Width '+m.w+' /Height '+m.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',m.b)})});
var xo=off;put('xref\n0 '+n+'\n0000000000 65535 f \n');for(var i=1;i<n;i++)put(('0000000000'+xr[i]).slice(-10)+' 00000 n \n');put('trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
return new Blob(parts,{type:'application/pdf'})}
function slug(){return(v('k-nama').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'anggota')}
function save(name,b){return new Promise(function(res,rej){var fb=function(){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(a.href)},2500);res('saved')};
if(window.claude&&claude.use){claude.use('downloads').then(function(d){if(!d)return fb();d.save({filename:name,data:b}).then(function(){res('saved')},function(e){if(e&&e.code==='declined')res('declined');else fb()})},fb)}else fb()})}
/* Data kartu yang boleh dikirim klien. NIA/status sengaja TIDAK ada di sini. */
function kartuData(){var d=info();return{nama:d.nama,hp:d.hp,wadah:d.wadah,tingkat:lvl(),ranting:d.rt||'',alamat:d.alamat,tempat_lahir:d.tmp,tanggal_lahir:v('k-tgl'),jk:d.jk,pekerjaan:d.kerja||''}}
async function simpanKartu(){try{var row=await profSave(kartuData());if(!row)throw new Error('profil belum tersimpan di server');var p=profGet()||{};p.nia=row.nia||p.nia||'';p.status=row.status||p.status||'pending';try{localStorage.setItem('mwc_profile_'+profKey(),JSON.stringify(p))}catch(e){}await draw();return true}catch(e){var m=String(e&&e.message||e);msg('Data belum tersimpan: '+m+(/sesi|koneksi|jaringan|fetch/i.test(m)?'. Periksa koneksi lalu coba lagi.':'.'),1);return false}}
async function job(label,fn){if(!sesGet()||!sesGet().user){authMsg('Masuk dulu untuk membuat kartu.',1);toggleAuth();return}var st=(profGet()||{}).status;if(st!=='verified'){msg('Kartu anggota baru dapat diunduh setelah data Anda diverifikasi pengurus ranting atau sekretariat. Anda tetap dapat menyimpan data lewat tombol Simpan data, lalu ajukan verifikasi lewat tombol WhatsApp.',1);return}if(!valid())return;msg('Menyimpan data\u2026');if(!await simpanKartu())return;msg('Menyiapkan '+label+'\u2026');try{await draw();var r=await fn();msg(r==='declined'?'Penyimpanan dibatalkan.':label+' siap. Periksa folder unduhan Anda.')}catch(e){msg('Gagal menyiapkan '+label+'. Coba lagi.',1)}}
$('k-pdf').addEventListener('click',function(){job('PDF kartu',async function(){var a=await bytes($('k-front')),b=await bytes($('k-back')),mk=function(x){return{imgs:[{b:x,w:W,h:H,x:0,y:0,mw:85.6,mh:54}]}};return save('kartu-anggota-'+slug()+'.pdf',pdf([mk(a),mk(b)],85.6,54))})});
$('k-a4').addEventListener('click',function(){job('PDF A4',async function(){var a=await bytes($('k-front')),b=await bytes($('k-back')),cw=85.6,ch=54,x1=13.4,x2=x1+cw+12,y=48,L=[];[x1,x2].forEach(function(x){[[x,x+cw],[x,x+cw]].forEach(function(_,k){});var xs=[x,x+cw],ys=[y,y+ch];xs.forEach(function(px,i){ys.forEach(function(py,j){var sx=i?1:-1,sy=j?1:-1;L.push([px+sx*2,py,px+sx*6,py]);L.push([px,py+sy*2,px,py+sy*6])})})});
var pgs=[{imgs:[{b:a,w:W,h:H,x:x1,y:y,mw:cw,mh:ch},{b:b,w:W,h:H,x:x2,y:y,mw:cw,mh:ch}],lines:L,texts:[{t:'Kartu Anggota MWCNU Pondok Aren',x:13.4,y:22,s:14,g:0.1},{t:'Cetak pada ukuran 100% (jangan pilih Fit to Page), lalu potong mengikuti tanda sudut.',x:13.4,y:30,s:8},{t:'DEPAN',x:x1+4,y:y-7,s:7},{t:'BELAKANG',x:x2+4,y:y-7,s:7},{t:CFG.web,x:13.4,y:285,s:7}]}];return save('kartu-anggota-'+slug()+'-A4.pdf',pdf(pgs,210,297))})});
$('k-png').addEventListener('click',function(){job('gambar kartu',async function(){var cv=document.createElement('canvas');cv.width=W;cv.height=H*2+40;var c=cv.getContext('2d');c.fillStyle='#FFFFFF';c.fillRect(0,0,cv.width,cv.height);c.drawImage($('k-front'),0,0);c.drawImage($('k-back'),0,H+40);return save('kartu-anggota-'+slug()+'.png',await blob(cv,'image/png'))})});
$('k-wa').addEventListener('click',async function(){if(!sesGet()||!sesGet().user){authMsg('Masuk dulu untuk membuat kartu.',1);toggleAuth();return}if(!valid())return;msg('Menyimpan data\u2026');if(!await simpanKartu())return;var d=info(),t='Assalamualaikum, saya mendaftar sebagai anggota MWCNU Pondok Aren.\n\nNama: '+d.nama+'\nJenis kelamin: '+d.jk+'\nTempat, tgl lahir: '+d.tmp+', '+d.tgl+'\nAlamat: '+d.alamat+'\nTingkat/wilayah: '+d.wilayah+'\nPekerjaan: '+(d.kerja||'-')+'\nWadah khidmah: '+d.wadah+'\nNo. HP: '+d.hp+'\nNomor induk: '+(d.nia||'(belum diterbitkan)')+'\n\nMohon verifikasi keanggotaan saya. Saya akan melampirkan foto pada chat ini bila diperlukan. Terima kasih.';msg('Membuka WhatsApp\u2026');window.open('https://wa.me/'+CFG.wa+'?text='+encodeURIComponent(t),'_blank','noopener')});
/* Simpan data anggota secara eksplisit: tidak mewajibkan foto, persetujuan
   unggah foto, atau status terverifikasi. Verifikasi/unduh tetap digate. */
$('k-save').addEventListener('click',async function(){if(!sesGet()||!sesGet().user){authMsg('Masuk dulu untuk menyimpan data.',1);toggleAuth();return}if(!valid(true))return;msg('Menyimpan data\u2026');if(!await simpanKartu())return;toggleAuth();var p=profGet()||{};msg(p.status==='verified'?'Data anggota tersimpan (terverifikasi).':p.status==='rejected'?'Data anggota tersimpan. Status sebelumnya ditolak — pengurus akan meninjau ulang.':'Data anggota tersimpan. Menunggu verifikasi pengurus ranting/sekretariat.')});
/* Pratinjau kartu (kanvas, font, stempel) baru digambar saat halaman
   /daftar benar-benar dibuka, bukan saat beranda dimuat. */
window.MWC_KARTU={draw:draw,refresh:function(){return profFetch().then(function(){toggleAuth();return draw()})}};
function initKartu(){toggleAuth();profFetch().then(function(){toggleAuth()});var dk=$('daftar');if(dk&&!dk.hidden)draw()}
if(document.readyState==='complete')initKartu();else window.addEventListener('load',initKartu);

/* ===== HALAMAN PROFIL (pemilik akun: Jama'ah & Pengurus) =====
   Data ditampilkan dari server (profFetch) dengan cache localStorage.
   Edit data diri hanya saat belum terbit NIA & belum diverifikasi —
   kebijakan yang sama ditegakkan RLS di supabase-profiles.sql. */
(function(){
var PR=document.getElementById('profil');if(!PR)return;
var PRT=window.MWC_RT;
var PROLES={super_admin:'Admin MWC',pengurus:'Pengurus ranting',jurnalis:'Jurnalis',ustadz:'Ustadz'};
var PBL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
/* esc lokal: modul ini berada di IIFE modul KTA — esc milik IIFE utama tidak terlihat dari sini. */
var esc=window.mwcEsc;
function pmsg(t,bad){var m=$('pr-msg');if(m){m.textContent=t;m.style.color=bad?'#D9534F':''}}
function pwmsg(t,bad){var m=$('pr-pw-msg');if(m){m.textContent=t;m.style.color=bad?'#D9534F':''}}
function ptgl(iso){if(!iso)return '—';var a=String(iso).slice(0,10).split('-');return a.length==3&&a[0]?(+a[2])+' '+PBL[(+a[1])-1]+' '+a[0]:String(iso)}
/* Sesi server saja: sesi lokal/offline tidak bisa memanggil API. */
function login(){var s=sesGet();return s&&s.user&&!/^local-/.test(String(s.user.id||''))?s:null}
/* Perbarui access token lewat refresh_token saat 401, lalu ulang sekali. */
function prefresh(){var s=sesGet();if(!s||!s.refresh_token)return Promise.reject(new Error('Sesi berakhir. Masuk kembali.'))
return sbAuth('token?grant_type=refresh_token',{refresh_token:s.refresh_token}).then(function(j){
  if(!j||!j.access_token)throw new Error('Sesi berakhir. Masuk kembali.')
  var u=s.user;sesSet({access_token:j.access_token,refresh_token:j.refresh_token||s.refresh_token,user:{id:(j.user&&j.user.id)||u.id,email:(j.user&&j.user.email)||u.email}});return j})}
function rfetch(url,opt,retry){var s=sesGet(),C=authCfg();opt=opt||{}
opt.headers=Object.assign({'apikey':C.key,'Content-Type':'application/json',Authorization:'Bearer '+((s&&s.access_token)||'')},opt.headers||{})
return fetch(url,opt).then(function(r){if(r.status===401&&!retry)return prefresh().then(function(){return rfetch(url,opt,1)});return r})}
function stRow(){var p=profGet()||{},st=p.status||'pending';return{p:p,hasNia:!!p.nia,st:st,ver:st==='verified',rej:st==='rejected'}}
function editable(){var x=stRow();return !x.hasNia&&(x.st==='pending'||x.st==='rejected')}
function drawQR(){var cv=$('pr-qr-cv'),x=stRow();if(!cv||!x.hasNia||!x.ver){$('pr-qr').hidden=true;return}
try{var url=location.origin+'/v/'+encodeURIComponent(x.p.nia),q=qrcode(0,'M');q.addData(url);q.make();
var n=q.getModuleCount(),size=cv.width,k=Math.max(1,Math.floor(size/n)),ox=Math.floor((size-k*n)/2),oy=Math.floor((size-k*n)/2),c=cv.getContext('2d');
c.fillStyle='#FFFFFF';c.fillRect(0,0,size,size);c.fillStyle='#0A2118';
for(var r=0;r<n;r++)for(var s2=0;s2<n;s2++)if(q.isDark(r,s2))c.fillRect(ox+s2*k,oy+r*k,k,k);$('pr-qr').hidden=false}catch(e){$('pr-qr').hidden=true}}
function fillForm(p){function set(id,v){var e=$(id);if(e)e.value=v||''}
set('pr-nama',p.nama);set('pr-hp',p.hp);set('pr-jk',p.jk);set('pr-tmp',p.tempat_lahir);set('pr-tgl',p.tanggal_lahir||'');set('pr-alamat',p.alamat);set('pr-wadah',p.wadah);set('pr-kerja',p.pekerjaan)
var t=$('pr-tingkat');if(t){t.value=p.tingkat||'';t.dispatchEvent(new Event('change',{bubbles:true}))}
if(p.ranting){var rt=$('pr-rt');if(rt&&!rt.options.length)fillRT();if(rt)rt.value=p.ranting}}
function fillRT(){var rt=$('pr-rt');if(!rt||rt.options.length)return;var o=document.createElement('option');o.value='';o.textContent='Pilih kelurahan';rt.appendChild(o);PRT.forEach(function(n){var q=document.createElement('option');q.value=n;q.textContent=n;rt.appendChild(q)})}
function renderRO(p){var rows=[['Nama',p.nama],['Email',p.email],['Nomor HP',p.hp],['Jenis kelamin',p.jk],['Tempat, tanggal lahir',p.tempat_lahir?p.tempat_lahir+', '+ptgl(p.tanggal_lahir):''],['Alamat',p.alamat],['Asal wilayah',(p.tingkat||'')==='PRNU'?('PRNU '+(p.ranting||'')):((p.tingkat||'')==='MWCNU'?'MWCNU Kec. Pondok Aren':'')],['Wadah khidmah',p.wadah],['Pekerjaan',p.pekerjaan]]
$('pr-ro-dl').innerHTML=rows.filter(function(r){return r[1]}).map(function(r){return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>'}).join('')}
var KX_OPEN_KEY='mwc_kx_buka';
var _kxLoading=false,_kxLastLoad=0,_kxLast=[];
var KX_STATUS={baru:'Baru',diverifikasi:'Terverifikasi',ditolak:'Ditolak',menunggu_penugasan:'Menunggu penugasan',ditugaskan:'Sedang ditangani konsultan',menunggu_informasi:'Menunggu informasi dari Anda',menunggu_review:'Menunggu review',terjawab:'Terjawab',selesai:'Selesai'};
function kxStoreKey(){var s=login();return s&&s.user?'mwc_kx_tiket_'+String(s.user.id||s.user.email||''):''}
function kxRead(){var k=kxStoreKey();if(!k)return {};try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return {}}}
function kxWrite(o){var k=kxStoreKey();if(!k)return;try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}}
function kxApi(body){
  var C=authCfg();if(!C.url||!login())return Promise.resolve({err:'Masuk ke akun terlebih dahulu untuk melihat tiket konsultasi.'});
  return rfetch(C.url+'/functions/v1/consultation-account',{method:'POST',cache:'no-store',body:JSON.stringify(body)})
    .then(function(r){return r.json().then(function(j){return{r:r,j:j}},function(){return{r:r,j:null}})})
    .then(function(x){var r=x.r,j=x.j;
      if(r.status===429)return {err:'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'};
      if(!r.ok)return {err:(j&&j.message)||'Gagal memuat tiket konsultasi ('+r.status+').'};
      return {ok:j&&Object.prototype.hasOwnProperty.call(j,'data')?j.data:j};
    }).catch(function(err){var m=String(err&&err.message||'');return {err:m||'Tidak dapat terhubung ke layanan konsultasi. Periksa koneksi lalu coba lagi.'}});
}
function kxPubInfo(t){
  var p=t&&t.publikasi||null;
  if(!p)return {label:'Belum diajukan',cls:''};
  if(p.published)return {label:'Jawaban terbit',cls:'ok'};
  if(p.dicabut)return {label:'Publikasi dicabut',cls:'bad'};
  if(p.persetujuan_pemohon&&p.disetujui_reviewer&&p.disetujui_admin)return {label:'Siap terbit',cls:'ok'};
  if(p.persetujuan_pemohon)return {label:'Dalam persetujuan',cls:''};
  return {label:'Menunggu persetujuan Anda',cls:''};
}
function kxRenderTiket(list){
  var box=$('pr-kx-list');if(!box)return;
  box.setAttribute('data-loaded','1');
  if(!list.length){box.innerHTML='<p class="pr-kx-empty">Belum ada tiket yang tertaut ke akun ini. Tautkan tiket lama lewat nomor tiket dan kode akses di halaman Konsultasi Agama.</p>';return}
  var st=kxRead();
  box.innerHTML=list.map(function(t){
    var id=String(t.id||''),pub=kxPubInfo(t),stt=KX_STATUS[t.status]||t.status||'Tiket';
    var stCls=t.status==='ditolak'?'bad':(t.status==='baru'?'':'ok');
    var baru=!!(st[id]&&st[id].baru);
    return '<div class="pr-kx-row"><div class="pr-kx-info"><b>'+esc(t.judul||'Tiket konsultasi')+'</b>'+
      '<small class="pr-kx-meta">'+esc(t.nomor_tiket||'')+(t.updated_at?' &middot; diperbarui '+esc(ptgl(t.updated_at)):'')+'</small>'+
      '<div class="pr-kx-tags"><span class="pr-kx-tag '+stCls+'">'+esc(stt)+'</span><span class="pr-kx-tag '+pub.cls+'">'+esc(pub.label)+'</span>'+
      (baru?'<span class="pr-kx-tag new">Jawaban baru terbit</span>':'')+'</div></div>'+
      '<button type="button" class="btn o s" data-pr-kx-open="'+esc(id)+'">Buka tiket</button></div>';
  }).join('');
}
function kxNotifBtn(){
  var b=$('pr-kx-notif');if(!b)return;var N=window.Notification;
  if(!N){b.hidden=true;return}
  if(N.permission==='granted'){b.hidden=true;return}
  b.hidden=false;
  if(N.permission==='denied'){b.disabled=true;b.textContent='Notifikasi diblokir browser';return}
  b.disabled=false;b.textContent='Aktifkan notifikasi jawaban';
}
function kxNotifyPending(){
  var N=window.Notification;if(!N||N.permission!=='granted')return;
  var st=kxRead(),changed=false;
  _kxLast.forEach(function(t){
    var id=String(t.id||''),s=st[id];if(!s||!s.baru||s.notified)return;
    try{var n=new N('Jawaban konsultasi terbit',{body:'Jawaban untuk salah satu tiket konsultasi Anda sudah terbit di Tanya Jawab.',tag:'mwc-kx-'+id,icon:'/assets/img/icon-192.png'});
      n.onclick=function(){try{window.focus()}catch(e){};try{n.close()}catch(e){};kxOpen(id)};
    }catch(e){}
    s.notified=true;changed=true;
  });
  if(changed)kxWrite(st);
}
function kxOpen(id){
  if(!/^[0-9a-f-]{36}$/i.test(String(id||'')))return;
  var st=kxRead();if(st[id]){st[id].baru=false;st[id].notified=true;kxWrite(st)}
  try{sessionStorage.setItem(KX_OPEN_KEY,id)}catch(e){}
  if(window.MWC_RUTE&&typeof window.MWC_RUTE.goto==='function')window.MWC_RUTE.goto('/konsultasi');
  else location.href='/konsultasi';
  if(typeof window.__mwcKonsulBukaAkun==='function'){try{window.__mwcKonsulBukaAkun(id)}catch(e){}}
}
function kxLoad(btn,force){
  var s=login(),msg=$('pr-kx-msg'),box=$('pr-kx-list');if(!box)return;
  if(msg)msg.textContent='';
  if(!s){box.innerHTML='<p class="pr-kx-empty">Masuk untuk melihat tiket konsultasi Anda.</p>';return}
  if(_kxLoading)return;
  if(!force&&Date.now()-_kxLastLoad<4000)return;
  var t=btn&&btn.textContent;
  if(btn){if(btn.disabled)return;btn.disabled=true;btn.textContent='Memuat...'}
  _kxLoading=true;
  kxApi({action:'list'}).then(function(res){
    _kxLoading=false;
    if(btn){btn.disabled=false;btn.textContent=t}
    if(res.err){if(msg)msg.textContent=res.err;if(!box.getAttribute('data-loaded'))box.innerHTML='<p class="pr-kx-empty">Tiket belum dapat dimuat.</p>';return}
    _kxLastLoad=Date.now();
    var list=(res.ok&&res.ok.tiket)||[];_kxLast=list;
    var st=kxRead(),changed=false,seen={};
    list.forEach(function(tk){
      var id=String(tk.id||'');if(!id)return;seen[id]=1;
      var pub=tk.publikasi||null,pubOn=!!(pub&&pub.published),prev=st[id];
      if(!prev){st[id]={pub:pubOn,baru:false,notified:true,updated_at:tk.updated_at||''};changed=true}
      else{
        if(pubOn&&!prev.pub){prev.baru=true;prev.notified=false;changed=true}
        else if(!pubOn&&prev.pub){prev.baru=false;prev.pub=false;changed=true}
        if(pubOn)prev.pub=true;
        prev.updated_at=tk.updated_at||'';
      }
    });
    Object.keys(st).forEach(function(id){if(!seen[id]){delete st[id];changed=true}});
    if(changed)kxWrite(st);
    kxRenderTiket(list);
    kxNotifyPending();
    kxNotifBtn();
  }).catch(function(){
    _kxLoading=false;
    if(btn){btn.disabled=false;btn.textContent=t}
    if(msg)msg.textContent='Tiket belum dapat dimuat. Periksa koneksi lalu coba lagi.';
  });
}
$('pr-kx-list').addEventListener('click',function(e){var b=e.target.closest('[data-pr-kx-open]');if(b)kxOpen(b.getAttribute('data-pr-kx-open'))});
$('pr-kx-refresh').addEventListener('click',function(){kxLoad(this,true)});
$('pr-kx-notif').addEventListener('click',function(){
  var N=window.Notification;if(!N)return;
  var done=false;
  function selesai(){if(done)return;done=true;kxNotifBtn();kxNotifyPending()}
  try{var p=N.requestPermission(selesai);if(p&&typeof p.then==='function')p.then(selesai,selesai)}catch(e){selesai()}
});
function render(){var s=login();var wasHidden=$('pr-main').hidden;$('pr-anon').hidden=!!s;$('pr-main').hidden=!s
var nl=$('nav-pr');if(nl)nl.hidden=!s;if(!s)return
/* Tab kembali ke Ringkasan hanya saat halaman baru dibuka (form di tab lain tidak ter-reset saat render ulang). */
if(wasHidden)prTab('pr-ring')
var x=stRow(),p=x.p,email=s.user.email||p.email||''
$('pr-name').textContent=p.nama||email.split('@')[0];$('pr-email').textContent=email
$('pr-ava').textContent=((p.nama||email||'?').trim()[0]||'?').toUpperCase()
$('pr-since').textContent=p.created_at?('Anggota sejak '+ptgl(p.created_at)):''
$('pr-nia').textContent=x.hasNia?p.nia:'Belum diterbitkan'
var ch=$('pr-status');ch.textContent=x.hasNia?(x.ver?'Terverifikasi':x.rej?'Ditolak':'Menunggu verifikasi'):'Menunggu penerbitan'
ch.className='pr-chip '+(x.hasNia&&x.ver?'ok':x.hasNia&&x.rej?'bad':'wait')
$('pr-terbit').textContent=p.issued_at?ptgl(p.issued_at):'—'
$('pr-nia-note').textContent=x.hasNia?(x.ver?'Kartu Anda sah sebagai bukti keanggotaan aktif.':x.rej?'Pendaftaran ditolak. Hubungi sekretariat untuk informasi lebih lanjut.':'Kartu menunggu verifikasi pengurus ranting/sekretariat.'):(x.rej?'Pendaftaran ditolak. Anda dapat memperbaiki data diri di tab Data Diri lalu menyimpan ulang, atau hubungi sekretariat.':'Nomor induk diterbitkan otomatis setelah pengurus memverifikasi data Anda.');
$('pr-copy-qr').hidden=!(x.hasNia&&x.ver);$('pr-copy-qr2').hidden=!(x.hasNia&&x.ver);drawQR()
var ed=editable();$('pr-form').hidden=!ed;$('pr-ro').hidden=ed;var rn=$('pr-ro-note');if(rn)rn.textContent=x.hasNia?'Data keanggotaan Anda telah diverifikasi. Untuk perubahan identitas, silakan hubungi pengurus ranting atau pengurus yang berwenang.':'Data keanggotaan Anda terkunci. Untuk perubahan identitas, silakan hubungi pengurus ranting atau pengurus yang berwenang.';if(ed)fillForm(p);else renderRO(p)
loadStaff();loadConf();kxNotifBtn();kxLoad(null,false)}
/* Status konfirmasi email: HANYA dari data autentikasi server (email_confirmed_at).
   Sesi lama yang belum menyimpan field ini diambil sekali lewat /auth/v1/user. */
function drawConf(){var s=login();if(!s)return;var ok=!!s.user.email_confirmed_at
var el=$('pr-confirm');if(el)el.hidden=!ok
$('pr-em-mail').textContent=s.user.email||'—'
$('pr-emstat').textContent=ok?'Terkonfirmasi':'Belum terkonfirmasi'}
function loadConf(){var s=login();if(!s||s.user.email_confirmed_at){drawConf();return}
var C=authCfg();if(!C.url)return
rfetch(C.url+'/auth/v1/user').then(function(r){return r.ok?r.json():null}).then(function(u){
if(u&&u.email_confirmed_at){s.user.email_confirmed_at=u.email_confirmed_at;sesSet(s);drawConf()}}).catch(function(){})}
/* Navigasi tab: tanpa reload; state form di tiap pane dipertahankan. */
function prTab(id){var ts=$('pr-tabs');if(!ts)return;[].forEach.call(ts.querySelectorAll('button'),function(b){var on=b.getAttribute('data-tab')===id;b.classList[on?'add':'remove']('on');b.setAttribute('aria-selected',on?'true':'false')});
[].forEach.call(document.querySelectorAll('.pr-pane'),function(pn){pn.classList.toggle('on',pn.id===id)})}
var tsEl=$('pr-tabs');if(tsEl)tsEl.addEventListener('click',function(e){var b=e.target.closest('button[data-tab]');if(!b)return;prTab(b.getAttribute('data-tab'))})
function loadStaff(){var s=login(),el=$('pr-staff');if(!el)return;if(!s){el.hidden=true;return}
var C=authCfg();if(!C.url){el.hidden=true;return}
rfetch(C.url+'/rest/v1/staff?email=eq.'+encodeURIComponent(s.user.email||'')+'&select=email,role,nama,prnu')
.then(function(r){return r.ok?r.json():[]}).then(function(a){var row=a&&a[0]
if(!row){el.hidden=true;$('pr-role').textContent="Jama'ah";return}
el.hidden=false;$('pr-staff-role').textContent=PROLES[row.role]||row.role
$('pr-staff-prnu').textContent=row.role==='pengurus'?(PRT[(parseInt(row.prnu,10)||1)-1]||row.prnu||'-'):row.role==='super_admin'?'MWCNU Kecamatan Pondok Aren':'—'
$('pr-role').textContent=PROLES[row.role]||'Pengurus'}).catch(function(){el.hidden=true})}
/* Simpan data diri (hanya saat profil masih pending — server menegakkan juga). */
$('pr-form').addEventListener('submit',function(e){e.preventDefault()
if(!login()){authMsg('Masuk dulu untuk menyimpan perubahan.',1);go('daftar');return}
if(!editable()){pmsg('Data terkunci karena kartu sudah diterbitkan. Gunakan tombol "Minta perbaikan data".',1);return}
var g=function(id){return($(id).value||'').trim()},p=profGet()||{}
var b={nama:g('pr-nama'),hp:g('pr-hp'),jk:$('pr-jk').value||'',tempat_lahir:g('pr-tmp'),tanggal_lahir:$('pr-tgl').value||'',alamat:g('pr-alamat'),tingkat:$('pr-tingkat').value||'',ranting:$('pr-rt').value||'',wadah:g('pr-wadah'),pekerjaan:g('pr-kerja')}
if(!b.nama){pmsg('Nama lengkap wajib diisi.',1);return}
var hp=b.hp.replace(/\D/g,'')
if(!/^08\d{8,11}$/.test(hp)){pmsg('Nomor HP/WhatsApp tampak tidak valid (contoh: 0812xxxxxxx).',1);return}
if(b.tingkat==='PRNU'&&!b.ranting){pmsg('Pilih kelurahan / ranting Anda.',1);return}
if(!b.tanggal_lahir){pmsg('Tanggal lahir wajib diisi.',1);return}
pmsg('Menyimpan…')
profSave(b).then(function(row){if(!row){pmsg('Data belum tersimpan: layanan server tidak tersedia. Periksa koneksi lalu coba lagi.',1);return}pmsg('Perubahan data tersimpan.');render()}).catch(function(err){
var m=String(err&&err.message||err||'')
if(/sesi berakhir/i.test(m)){pmsg('Sesi berakhir. Masuk kembali untuk menyimpan.',1);return}
pmsg('Data belum tersimpan: '+m+'.',1)})})
/* Ganti kata sandi (akun email+sandi). */
$('pr-pw').addEventListener('submit',function(e){e.preventDefault()
var pw=$('pr-pw1').value||'',pw2=$('pr-pw2').value||''
if(pw.length<6){pwmsg('Kata sandi minimal 6 karakter.',1);return}
if(pw!==pw2){pwmsg('Kedua kata sandi belum sama.',1);return}
pwmsg('Memperbarui…')
rfetch(authCfg().url+'/auth/v1/user',{method:'PUT',body:JSON.stringify({password:pw})})
.then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
.then(function(x){if(!x.ok)throw new Error((x.j&&(x.j.msg||x.j.message))||('gagal ('+(x.j&&x.j.code||'')+')'))
pwmsg('Kata sandi berhasil diperbarui.');$('pr-pw1').value='';$('pr-pw2').value=''})
.catch(function(err){pwmsg('Gagal memperbarui: '+(String(err&&err.message||err)||'periksa koneksi')+'.',1)})})
/* Kirim tautan reset (berlaku juga bila lupa sandi lama). */
$('pr-reset').addEventListener('click',function(){var s=login(),C=authCfg();if(!C.url){pwmsg('Layanan akun belum tersedia.',1);return}
pwmsg('Mengirim tautan reset…')
fetch(C.url+'/auth/v1/recover',{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify({email:(s&&s.user.email)||''})})
.then(function(){pwmsg('Jika email terdaftar, tautan reset sudah dikirim ke email Anda.')})
.catch(function(){pwmsg('Gagal mengirim. Periksa koneksi lalu coba lagi.',1)})})
$('pr-out').addEventListener('click',function(){var k=profKey();sesSet(null);try{if(k){localStorage.removeItem('mwc_profile_'+k);localStorage.removeItem('mwc_kx_tiket_'+k)}sessionStorage.removeItem(KX_OPEN_KEY)}catch(e){}toggleAuth();render();navigasi('/')})
function copyQR(btn){var x=stRow();if(!x.hasNia)return
var url=location.origin+'/v/'+encodeURIComponent(x.p.nia)
function done(){if(!btn)return;var t=btn.textContent;btn.textContent='Tautan disalin ✓';setTimeout(function(){btn.textContent=t},2200)}
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done,function(){window.prompt('Salin tautan ini:',url)})}else window.prompt('Salin tautan ini:',url)}
$('pr-copy-qr').addEventListener('click',function(){copyQR(this)})
var cqr2=$('pr-copy-qr2');if(cqr2)cqr2.addEventListener('click',function(){copyQR(this)})
function waText(aks){var x=stRow(),p=x.p,s=login()||{}
return 'Assalamualaikum, saya ingin '+aks+' data akun saya di MWCNU Pondok Aren.\n\nNama: '+(p.nama||'-')+'\nEmail: '+(s.user&&s.user.email||'-')+'\nNomor induk: '+(x.hasNia?p.nia:'(belum terbit)')+'\n\nMohon petunjuk langkah selanjutnya. Terima kasih.'}
$('pr-wa-fix').addEventListener('click',function(){window.open('https://wa.me/'+CFG.wa+'?text='+encodeURIComponent(waText('meminta perbaikan')),'_blank','noopener')})
$('pr-wa-del').addEventListener('click',function(){if(!confirm('Permintaan penghapusan akun diproses oleh sekretariat dengan verifikasi identitas. Lanjutkan ke WhatsApp?'))return
window.open('https://wa.me/'+CFG.wa+'?text='+encodeURIComponent(waText('meminta penghapusan')),'_blank','noopener')})
$('pr-tingkat').addEventListener('change',function(){var w=$('pr-rt-w');if(!w)return
if(this.value==='PRNU'){fillRT();w.hidden=false}else{w.hidden=true;$('pr-rt').value=''}})
$('pr-rt-w').addEventListener('change',function(){})
/* Tombol perbarui status: ambil ulang profil dari server tanpa memuat ulang halaman. */
var prRef=$('pr-refresh');if(prRef)prRef.addEventListener('click',function(){var b=this;if(b.disabled)return;b.disabled=true;var t=b.textContent;b.textContent='Memuat…';profFetch().then(function(){toggleAuth();render();b.textContent='Status diperbarui';setTimeout(function(){b.disabled=false;b.textContent=t},1400)},function(){b.disabled=false;b.textContent=t})})
function profOnRoute(){var p=location.pathname.replace(/^\/+|\/+$/g,'');if((location.hash||'')=='#profil'||p==='profil'){render();if(login())profFetch().then(function(){toggleAuth();render()})}}
window.__mwcProfil=profOnRoute;addEventListener('hashchange',profOnRoute);addEventListener('popstate',profOnRoute);
if(document.readyState==='complete')profFetch().then(render);else window.addEventListener('load',function(){profFetch().then(render)})
})();
}catch(e){}})();
/* ===== KONSULTASI AGAMA ===== */
(function(){try{
var $=function(i){return document.getElementById(i)};if(!$('konsultasi'))return;
/* put/cleanHTML dari modul utama (window.MWCUI) — sebelumnya modul ini memakai
   put yang tidak ada di scope-nya, sehingga seluruh modul mati diam-diam. */
var put=(window.MWCUI&&window.MWCUI.put)||function(el,html){if(el)el.innerHTML=html};
var QA=window.MWC_QA||[];
/* Tanya jawab hasil publikasi modul Konsultasi (consultation_publications).
   Dimuat dari Edge Function consultation-public {action:'list'} dengan
   paginasi (offset/limit); hanya publikasi yang sudah lolos persetujuan
   pemohon, reviewer, dan admin yang keluar dari RPC, jadi aman ditampilkan
   tanpa kredensial. Bentuk data disamakan dengan QA CMS ({k,q,a}) agar satu
   renderer/filter dipakai. Detail permanen: /konsultasi/<slug>. */
var QAPUB=[],QA_HAS_MORE=false,QA_LOADING=false,QA_TRIED=false,QA_OFFSET=0;
var KCFG=window.MWC_CFG||{};
var KFN=KCFG.supabaseUrl?String(KCFG.supabaseUrl).replace(/\/+$/,'')+'/functions/v1/':'';
var KA_PAGE=12,DETAIL_CACHE={},kaDetailSlug='';
function kaApi(body){
  if(!KFN)return Promise.resolve(null);
  var h={'Content-Type':'application/json'};if(KCFG.supabaseKey)h.apikey=KCFG.supabaseKey;
  return fetch(KFN+'consultation-public',{method:'POST',cache:'no-store',headers:h,body:JSON.stringify(body)})
    .then(function(r){return r.ok?r.json():null}).catch(function(){return null});
}
function kaNorm(x){
  if(!x)return null;
  var q=String(x.pertanyaan||'').trim(),a=String(x.jawaban||'').trim();
  if(!q||!a)return null;
  var k=String(x.kategori_nama||x.kategori||x.kategori_label||'Konsultasi').trim()||'Konsultasi';
  return {k:k,q:q,a:a,slug:String(x.slug||'').trim(),t:String(x.published_at||'')};
}
function qaKey(x){return x.slug?'s:'+x.slug:'q:'+x.q+'\n'+x.a}
function kaMerge(items,append){
  var base=append?QAPUB.slice():[],seen={};
  base.forEach(function(x){seen[qaKey(x)]=1});
  (items||[]).forEach(function(x){
    var n=kaNorm(x);if(!n)return;var key=qaKey(n);if(seen[key])return;seen[key]=1;base.push(n);
  });
  QAPUB=base;
}
function kaKat(k){
  var sel=$('ka-fk');if(!sel||!k)return;
  var ada=false;[].forEach.call(sel.options,function(o){if(o.value===k)ada=true});
  if(!ada){var o=document.createElement('option');o.value=k;o.textContent=k;sel.appendChild(o)}
}
function kaFindPub(slug){
  for(var i=0;i<QAPUB.length;i++)if(QAPUB[i].slug===slug)return QAPUB[i];
  return null;
}
function qaRich(a){
  try{if(window.MWC&&typeof window.MWC.rich==='function')return window.MWC.rich(a)}catch(e){}
  return esc(a).replace(/\n/g,'<br>');
}
function kaTgl(t){
  var s=String(t||'').slice(0,10);
  try{if(s&&window.MWC&&typeof window.MWC.tgl==='function')return window.MWC.tgl(s)}catch(e){}
  return s;
}
function refreshQa(){
  QAPUB.forEach(function(x){kaKat(x.k)});
  QA=(window.MWC_QA||[]).concat(QAPUB);
  try{draw()}catch(e){}
}
function muatQAPublik(){
  if(!KFN||QA_TRIED)return;QA_TRIED=true;
  kaApi({action:'list',limit:KA_PAGE,offset:0}).then(function(j){
    var items=(j&&j.data&&j.data.items)||[];
    kaMerge(items,false);QA_OFFSET=items.length;
    QA_HAS_MORE=items.length>=KA_PAGE;
    refreshQa();
  });
}
function muatLagi(){
  if(QA_LOADING||!QA_HAS_MORE||!KFN)return;
  QA_LOADING=true;draw();
  kaApi({action:'list',limit:KA_PAGE,offset:QA_OFFSET}).then(function(j){
    QA_LOADING=false;
    if(!j){QA_HAS_MORE=false;draw();return}
    var items=(j.data&&j.data.items)||[];
    QA_OFFSET+=items.length;
    kaMerge(items,true);
    QA_HAS_MORE=items.length>=KA_PAGE;
    refreshQa();
  });
}
/* Isi QA dengan data nyata, contoh: {k:'Ibadah',q:'Pertanyaan ...',a:'Jawaban ...'} */
var C=[['Ibadah','Shalat, puasa, zakat, haji'],['Akidah','Keyakinan dan keimanan'],['Akhlak & tasawuf','Adab dan pembinaan diri'],['Muamalah','Jual beli dan ekonomi syariah'],['Keluarga','Pernikahan dan rumah tangga'],['Waris & wasiat','Pembagian harta peninggalan'],['Amaliyah NU','Tahlil, maulid, ziarah, qunut'],['Lainnya','Pertanyaan di luar topik lain']];
var esc=window.mwcEsc;
put($('ka-cats'),C.map(function(c,i){return '<button type="button" class="mt-f" data-i="'+i+'"><b>'+esc(c[0])+'</b><small>'+esc(c[1])+'</small></button>'}).join(''));
[].forEach.call($('ka-cats').querySelectorAll('button'),function(b,i){b.setAttribute('data-i',i);b.setAttribute('aria-controls','ka-kat');b.setAttribute('aria-label','Pilih topik '+C[i][0])});
$('ka-kat').textContent='';$('ka-fk').textContent='';[['ka-kat','Pilih topik'],['ka-fk','Semua topik']].forEach(function(x){var o=document.createElement('option');o.value='';o.textContent=x[1];$(x[0]).appendChild(o);C.forEach(function(c){var q=document.createElement('option');q.textContent=c[0];$(x[0]).appendChild(q)})});
$('ka-cats').dataset.topicBound='1';$('ka-cats').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var cat=C[b.getAttribute('data-i')];if(!cat)return;var sel=$('ka-kat');sel.value=cat[0];sel.classList.remove('err');sel.dispatchEvent(new Event('change',{bubbles:true}));var form=$('ka-form'),qh=document.querySelector('header');if(qh)qh.classList.add('sc');form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});setTimeout(function(){form.scrollIntoView({behavior:'auto',block:'start'});$('ka-q').focus({preventScroll:true})},650)});
function qaHTML(x){
  var slug=String(x.slug||'');
  return '<details class="qa"><summary>'+esc(x.q)+'</summary><div class="qa-b">'+qaRich(x.a)+'</div><div class="qa-m">'+(x.k?'<span>'+esc(x.k)+'</span>':'')+(slug?'<a class="qa-link" href="/konsultasi/'+encodeURIComponent(slug)+'">Buka halaman</a>':'')+'</div></details>';
}
function draw(){
  var k=$('ka-fk').value,q=$('ka-q2').value.trim().toLowerCase(),L=QA.filter(function(x){return(!k||x.k==k)&&(!q||(x.q+' '+x.a).toLowerCase().indexOf(q)>-1)});
  var more='';
  if(QA_HAS_MORE&&!q&&!k){more='<div class="ka-more"><button type="button" class="btn o2" data-ka-more'+(QA_LOADING?' disabled':'')+'>'+(QA_LOADING?'Memuat…':'Muat lebih banyak')+'</button></div>'}
  put($('ka-list'),L.length?L.map(qaHTML).join('')+more:'<div class="mt-e"><span>'+(QA.length?'Tidak ada tanya jawab yang cocok dengan pencarian Anda.':'Tanya jawab pilihan akan ditampilkan di sini. Ajukan pertanyaan Anda melalui formulir di bawah.')+'</span><button type="button" class="loc-btn" id="ka-go">Ajukan pertanyaan</button></div>');
  $('ka-n').textContent=QA.length?L.length+' tanya jawab':'';
  var g=$('ka-go');if(g)g.addEventListener('click',function(){$('ka-form').scrollIntoView({behavior:'smooth',block:'start'})});
}
$('ka-fk').addEventListener('change',draw);$('ka-q2').addEventListener('input',draw);
$('ka-list').addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-ka-more]'))muatLagi()});
/* ---------- detail /konsultasi/<slug> ---------- */
function kaSetMeta(slug,n){
  var url='https://www.mwcnupondokaren.or.id/konsultasi/'+encodeURIComponent(slug);
  var plain=String(n.a||'').replace(/\s+/g,' ').trim();
  var desc=(n.q+(plain?' — '+plain:'')).slice(0,300);
  try{document.title=n.q+' | Konsultasi MWCNU Pondok Aren'}catch(e){}
  function set(sel,attr,val){var el=document.querySelector(sel);if(el)el.setAttribute(attr,val)}
  set('link[rel="canonical"]','href',url);
  set('meta[name="description"]','content',desc);
  set('meta[property="og:title"]','content',n.q);
  set('meta[property="og:description"]','content',desc);
  set('meta[property="og:url"]','content',url);
  set('meta[name="twitter:title"]','content',n.q);
  set('meta[name="twitter:description"]','content',desc);
}
function kaDetailHTML(n){
  var t=kaTgl(n.t);
  return '<div class="ka-det">'+
    '<div class="ka-det-back"><a class="btn o2" href="/konsultasi">&larr; Semua tanya jawab</a></div>'+
    '<div class="ka-det-kicker"><span>'+esc(n.k||'Konsultasi')+'</span>'+(t?'<small>Diterbitkan '+esc(t)+'</small>':'')+'</div>'+
    '<h2 class="ka-det-q">'+esc(n.q)+'</h2>'+
    '<div class="qa-b">'+qaRich(n.a)+'</div>'+
    '<div class="ka-det-foot"><a class="btn o2" href="/konsultasi">Lihat tanya jawab lain</a></div>'+
  '</div>';
}
function kaRenderDetail(slug){
  var detail=$('ka-detail');if(!detail)return;
  var cached=DETAIL_CACHE[slug]||kaFindPub(slug);
  if(cached){
    DETAIL_CACHE[slug]=cached;
    put(detail,kaDetailHTML(cached));
    setTimeout(function(){if(kaDetailSlug===slug)kaSetMeta(slug,cached)},0);
  }else{
    put(detail,'<div class="ka-det"><div class="ka-det-back"><a class="btn o2" href="/konsultasi">&larr; Semua tanya jawab</a></div><div class="mt-e"><span>Memuat tanya jawab…</span></div></div>');
  }
  kaApi({action:'detail',slug:slug}).then(function(j){
    if(kaDetailSlug!==slug)return;
    var n=kaNorm(j&&j.data);
    if(n){DETAIL_CACHE[slug]=n;put(detail,kaDetailHTML(n));kaSetMeta(slug,n);return}
    if(cached)return;
    put(detail,'<div class="ka-det"><div class="ka-det-back"><a class="btn o2" href="/konsultasi">&larr; Semua tanya jawab</a></div><div class="mt-e"><span>Tanya jawab tidak ditemukan atau belum dipublikasikan.</span></div><div class="ka-det-foot"><a class="btn o2" href="/konsultasi">Lihat semua tanya jawab</a></div></div>');
  });
}
window.__mwcKonsulDetail=function(slug){
  slug=String(slug||'').replace(/[^A-Za-z0-9_-]/g,'');
  var sec=$('konsultasi'),detail=$('ka-detail');if(!sec||!detail)return;
  kaDetailSlug=slug;
  if(!slug){sec.classList.remove('mode-detail');detail.hidden=true;detail.textContent='';return}
  sec.classList.add('mode-detail');detail.hidden=false;kaRenderDetail(slug);
};
draw();muatQAPublik();
/* route() pertama berjalan sebelum modul ini selesai diurai (js/app.js
   memanggilnya lebih awal), jadi detail yang dibuka lewat alamat langsung
   belum sempat ditangani. Tanganinya di sini agar /konsultasi/<slug> tetap
   tampil tanpa menunggu klik berikutnya. */
try{
  var _kpath=location.pathname.replace(/\/+$/,'');
  var _kmatch=_kpath.match(/^\/konsultasi\/([A-Za-z0-9_-]+)$/);
  if(_kmatch)window.__mwcKonsulDetail(_kmatch[1]);
}catch(e){}
$('ka-q').addEventListener('input',function(){$('ka-cnt').textContent=this.value.length+' / 1200'});
$('ka-anon').addEventListener('change',function(){var n=$('ka-nama');n.disabled=this.checked;if(this.checked)n.value='';n.placeholder=this.checked?'Hamba Allah':''});
['ka-kat','ka-q','ka-hp'].forEach(function(i){$(i).addEventListener('input',function(){this.classList.remove('err')});$(i).addEventListener('change',function(){this.classList.remove('err')})});
$('ka-send').addEventListener('click',function(){var m=$('ka-msg'),bad=null;['ka-kat','ka-q','ka-hp'].forEach(function(i){var e=$(i),b=!e.value.trim();e.classList.toggle('err',b);if(b&&!bad)bad=e});
if(bad){m.textContent='Mohon lengkapi topik, pertanyaan, dan nomor HP.';bad.focus();return}
var an=$('ka-anon').checked,nm=an?'Hamba Allah':($('ka-nama').value.trim()||'-'),rt=$('ka-rt').value||'-';
var t='Assalamualaikum, saya ingin berkonsultasi / bertanya kepada MWCNU Pondok Aren.\n\nNama: '+nm+'\nRanting: '+rt+'\nTopik: '+$('ka-kat').value+'\nNo. HP: '+$('ka-hp').value.trim()+'\n\nPertanyaan:\n'+$('ka-q').value.trim()+'\n\nBoleh ditampilkan di Tanya Jawab (tanpa nama): '+($('ka-pub').checked?'Ya':'Tidak');
m.textContent='Membuka WhatsApp…';window.open('https://wa.me/6285161033689?text='+encodeURIComponent(t),'_blank','noopener')});
}catch(e){}})();
/* ===== MAJELIS TAKLIM ===== */
(function(){try{
var $=function(i){return document.getElementById(i)};if(!$('majelis'))return;
/* put/cleanHTML dari modul utama (window.MWCUI) — sama seperti modul Konsultasi. */
var put=(window.MWCUI&&window.MWCUI.put)||function(el,html){if(el)el.innerHTML=html};
var MT=window.MWC_MT||[];
/* Isi MT dengan data nyata, contoh: {nama:'Majelis Taklim ...',asuh:'Ust. ...',hari:'Kamis',jam:'19.30',tempat:'...',ranting:'Pondok Karya',hp:'628...'} */
var RT=window.MWC_RT;
var fr=$('mt-ranting');fr.textContent='';var all=document.createElement('option');all.value='';all.textContent='Semua ranting';fr.appendChild(all);RT.forEach(function(r){var o=document.createElement('option');o.textContent=r;fr.appendChild(o)});
var esc=window.mwcEsc;
function card(m){var jd=[m.hari,m.jam].filter(Boolean).join(' · '),hp=String(m.hp||'').replace(/\D/g,'');if(hp.charAt(0)=='0')hp='62'+hp.slice(1);if(!/^62\d{8,13}$/.test(hp))hp='';return '<div class="mt-c"><b>'+esc(m.nama)+'</b>'+(m.asuh?'<p>Pengasuh: '+esc(m.asuh)+'</p>':'')+(jd?'<p>'+esc(jd)+'</p>':'')+(m.tempat?'<p>'+esc(m.tempat)+'</p>':'')+(m.ranting?'<p>Ranting '+esc(m.ranting)+'</p>':'')+(hp?'<a class="loc-btn" href="https://wa.me/'+hp+'" target="_blank" rel="noopener">Hubungi</a>':'')+'</div>'}
function draw(){var r=fr.value,q=$('mt-q').value.trim().toLowerCase(),L=MT.filter(function(m){return(!r||m.ranting==r)&&(!q||(m.nama+' '+(m.asuh||'')+' '+(m.tempat||'')).toLowerCase().indexOf(q)>-1)});
put($('mt-list'),L.length?L.map(card).join(''):'<div class="mt-e"><span>'+(MT.length?'Tidak ada majelis yang cocok dengan pencarian Anda.':'Data majelis taklim sedang dihimpun. Pengasuh dan pengurus ranting dapat mendaftarkan majelisnya melalui formulir di bawah.')+'</span><button type="button" class="loc-btn" data-go="mt-daftar" aria-controls="mt-daftar" aria-expanded="false">Daftarkan majelis</button></div>');$('mt-n').textContent=MT.length?L.length+' majelis':''}
fr.addEventListener('change',draw);$('mt-q').addEventListener('input',draw);draw();
$('majelis').addEventListener('click',function(e){var b=e.target.closest('[data-go],[data-form-toggle],a[href="#mt-undang"],a[href="#mt-daftar"]');if(!b)return;var id=b.getAttribute('data-form-toggle')||b.getAttribute('data-go')||(b.getAttribute('href')||'').slice(1),t=$(id);if(!t)return;if(id==='mt-undang'||id==='mt-daftar'){e.preventDefault();var show=t.hidden;t.hidden=!show;[].forEach.call($('majelis').querySelectorAll('[data-go="'+id+'"],[data-form-toggle="'+id+'"],a[href="#'+id+'"]'),function(x){x.setAttribute('aria-expanded',show?'true':'false')});if(show)t.scrollIntoView({behavior:'smooth',block:'start'});return}t.scrollIntoView({behavior:'smooth',block:'start'})});
var BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function tgl(v){var a=String(v).split('-');return a.length==3?parseInt(a[2],10)+' '+BL[parseInt(a[1],10)-1]+' '+a[0]:v}
var CF=window.MWC_CFG||{},FNU=CF.supabaseUrl?String(CF.supabaseUrl).replace(/\/+$/,'')+'/functions/v1/':'';
function acakRef(){return 'web-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
function bacaDaftar(r){return r.json().catch(function(){return null}).then(function(j){if(r.status===429){var d=(j&&j.details)||{},t=Number(d.retry_after)||60;return {err:'Terlalu banyak permintaan dari perangkat ini. Tunggu sekitar '+t+' detik, lalu coba lagi.'}}if(!r.ok)return {err:(j&&j.message)||'Permintaan tidak dapat diproses. Coba lagi beberapa saat.'};return {ok:j&&j.data?j.data:j}})}
function bind(id,build,save){var f=$(id),b=f.querySelector('.wa'),sb=f.querySelector('[data-simpan]'),m=f.querySelector('.fm-msg');
 function bersih(e){var t=e.target;if(t&&t.classList){t.classList.remove('err');var l=t.closest&&t.closest('.chk');if(l)l.classList.remove('err')}f._cref=''}
 f.addEventListener('input',bersih);f.addEventListener('change',bersih);
 function cek(){var bad=null;[].forEach.call(f.querySelectorAll('[required]'),function(el){var v=el.type==='checkbox'?!el.checked:!el.value.trim();el.classList.toggle('err',v);if(el.type==='checkbox'){var l=el.closest('.chk');if(l)l.classList.toggle('err',v)}if(v&&!bad)bad=el});return bad}
 function hpSalah(){var e=f.querySelector('[name=hp]');if(!e)return null;var v=String(e.value||'').trim();if(!v)return null;var ok=/^\+?[0-9]{8,15}$/.test(v.replace(/[\s().-]/g,''));e.classList.toggle('err',!ok);return ok?null:e}
 b.addEventListener('click',function(){var bad=cek()||hpSalah();if(bad){m.className='fm-msg bad';m.textContent=bad.getAttribute('name')==='hp'?'Nomor HP tidak valid. Contoh: 081234567890.':'Mohon lengkapi kolom bertanda * dan centang persetujuan privasi.';bad.focus();return}
 var g=function(n){var e=f.querySelector('[name='+n+']');return e&&e.value.trim()?e.value.trim():'-'};m.className='fm-msg';m.textContent='Membuka WhatsApp…';window.open('https://wa.me/6285161033689?text='+encodeURIComponent(build(g)),'_blank','noopener')});
 if(!sb)return;
 sb.addEventListener('click',function(){var bad=cek()||hpSalah();if(bad){m.className='fm-msg bad';m.textContent=bad.getAttribute('name')==='hp'?'Nomor HP tidak valid. Contoh: 081234567890.':'Mohon lengkapi kolom bertanda * dan centang persetujuan privasi.';bad.focus();return}
 if(!FNU){m.className='fm-msg bad';m.textContent='Layanan pendaftaran belum tersambung. Gunakan tombol WhatsApp.';return}
 var g=function(n){var e=f.querySelector('[name='+n+']');return e?String(e.value||'').trim():''};
 var body=save(g);body.sumber='web';body.persetujuan_privasi=true;body.website=(f.querySelector('[name=website]')||{}).value||'';body.client_ref=f._cref||(f._cref=acakRef());
 var t=sb.textContent;sb.disabled=true;sb.textContent='Menyimpan…';m.className='fm-msg';m.textContent='Menyimpan…';
 fetch(FNU+'service-registration',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',apikey:CF.supabaseKey||''},body:JSON.stringify(body)}).then(bacaDaftar).then(function(res){sb.disabled=false;sb.textContent=t;if(res.err){m.className='fm-msg bad';m.textContent=res.err;return}f._cref='';m.className='fm-msg';m.textContent=(res.ok&&res.ok.duplikat)?'Permintaan ini sudah tercatat sebelumnya. Sekretariat akan menindaklanjutinya.':'Tersimpan. Sekretariat akan menindaklanjuti permintaan Anda.'}).catch(function(){sb.disabled=false;sb.textContent=t;m.className='fm-msg bad';m.textContent='Tidak dapat terhubung ke server. Periksa koneksi internet, atau gunakan tombol WhatsApp.'})})}
bind('mt-undang',function(g){return 'Assalamualaikum, saya ingin mengundang penceramah / ustadz melalui MWCNU Pondok Aren.\n\nNama pengundang: '+g('nama')+'\nNo. HP: '+g('hp')+'\nRanting: '+g('ranting')+'\nJenis acara: '+g('acara')+'\nTanggal rencana: '+tgl(g('tgl'))+'\nTempat: '+g('tempat')+'\nTema: '+g('tema')+'\nCatatan: '+g('cat')},function(g){return {action:'majelis',jenis:'undang',nama:g('nama'),hp:g('hp'),ranting:g('ranting'),acara:g('acara'),tgl:g('tgl'),tempat:g('tempat'),tema:g('tema'),cat:g('cat')}});
bind('mt-daftar',function(g){return 'Assalamualaikum, saya ingin mendaftarkan majelis taklim ke MWCNU Pondok Aren.\n\nNama majelis: '+g('nama')+'\nPengasuh / ustadz: '+g('asuh')+'\nRanting: '+g('ranting')+'\nAlamat / tempat: '+g('tempat')+'\nJadwal: '+g('hari')+(g('jam')!='-'?', pukul '+g('jam'):'')+'\nPerkiraan jamaah: '+g('jml')+'\nKontak: '+g('hp')+'\nCatatan: '+g('cat')},function(g){return {action:'majelis',jenis:'daftar',nama:g('nama'),hp:g('hp'),asuh:g('asuh'),ranting:g('ranting'),tempat:g('tempat'),hari:g('hari'),jam:g('jam'),jml:g('jml'),cat:g('cat')}});
}catch(e){}})();
/* ===== ZAKAT ===== */
(function(){try{
var $=function(i){return document.getElementById(i)};
if(!$('zk-calc'))return;
/* Selalu lewat cleanHTML dari modul utama agar konten tersanitasi,
   sama seperti put() di bagian lain situs. */
function put(el,html){if(el)el.innerHTML=(window.MWCUI&&window.MWCUI.cleanHTML?window.MWCUI.cleanHTML(html):html)}
function imgURL(s){s=String(s||'').trim();if(/^\/(?!\/)[^\\"'<>]*$/.test(s))return s;try{var u=new URL(s,location.href);if(u.protocol==='https:'&&u.origin!==location.origin)return u.href}catch(e){}return ''}
var PAY=window.MWC_PAY||{banks:[],qris:''};
var esc=window.mwcEsc;
function dig(v){return parseInt(String(v).replace(/\D/g,''),10)||0}
function dot(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function rp(n){return 'Rp '+dot(n)}
function dec(v){return parseFloat(String(v).replace(',','.'))||0}
function go(id){var e=$(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})}
[].forEach.call(document.querySelectorAll('#zis input.money'),function(e){e.addEventListener('input',function(){var d=dig(e.value);e.value=d?dot(d):''})});
[].forEach.call(document.querySelectorAll('#zis [data-go]'),function(b){b.addEventListener('click',function(){go(b.getAttribute('data-go'))})});
function seg(id,cb){var s=$(id);s.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;[].forEach.call(s.children,function(x){x.classList.toggle('on',x===b)});cb(b)})}
var cur='pg',Z=0,ZK='Zakat Penghasilan',V=function(i){return $(i).value};
function calc(){var h=dig(V('zk-emas')),nis=85*h,R=[],tot=0,nb=nis,wj=false,st='',zk=0,suf='';
var P=function(l,v,c){R.push('<tr class="'+(c||'')+'"><td>'+esc(l)+'</td><td>'+esc(v)+'</td></tr>')};
function body(rows,minus,haulId){rows.forEach(function(r){P(r[0],r[2]?'− '+rp(r[1]):rp(r[1]))});}
if(cur=='pg'){var g=dig(V('pg-gaji')),t=dig(V('pg-tambah')),c=dig(V('pg-cicil'));tot=g+t-c;nb=nis/12;P('Penghasilan per bulan',rp(g));P('Penghasilan tambahan per bulan',rp(t));P('Pengurang: cicilan utang',c?'− '+rp(c):rp(0));P('Penghasilan bersih per bulan',rp(Math.max(tot,0)),'b');P('Nisab per bulan (85 g emas ÷ 12)',rp(nb));wj=tot>0&&tot>=nb;st=tot<=0?'Isi penghasilan Anda':wj?'Wajib zakat':'Belum mencapai nisab';zk=wj?tot*.025:0;ZK='Zakat Penghasilan';suf=' / bulan'}
else if(cur=='mal'||cur=='dg'){var hl=$(cur=='mal'?'mal-haul':'dg-haul').checked;
if(cur=='mal'){var a=dig(V('mal-tab')),gr=dec(V('mal-emas')),e=gr*h,i=dig(V('mal-inv')),p=dig(V('mal-piut')),u=dig(V('mal-utang'));tot=a+e+i+p-u;P('Tabungan / deposito',rp(a));P('Emas simpanan ('+gr+' g)',rp(e));P('Investasi & surat berharga',rp(i));P('Piutang lancar',rp(p));P('Pengurang: utang jatuh tempo',u?'− '+rp(u):rp(0));P('Total harta bersih',rp(Math.max(tot,0)),'b');ZK='Zakat Maal'}
else{var m=dig(V('dg-modal')),k=dig(V('dg-untung')),q=dig(V('dg-piut')),w=dig(V('dg-utang'));tot=m+k+q-w;P('Modal usaha yang berputar',rp(m));P('Keuntungan usaha',rp(k));P('Piutang lancar',rp(q));P('Pengurang: utang jatuh tempo',w?'− '+rp(w):rp(0));P('Total harta dagang bersih',rp(Math.max(tot,0)),'b');ZK='Zakat Perdagangan'}
P('Nisab (85 g emas)',rp(nis));P('Haul 1 tahun',hl?'Sudah':'Belum');wj=tot>0&&tot>=nis&&hl;st=tot<=0?'Isi data Anda':tot<nis?'Belum mencapai nisab':!hl?'Mencapai nisab, menunggu haul':'Wajib zakat';zk=wj?tot*.025:0;suf=''}
else{var j=Math.max(parseInt(V('ft-jiwa'))||0,0),kg=j*2.5,hb=dig(V('ft-harga'));zk=kg*hb;P('Jumlah jiwa',j);P('Beras per jiwa','2,5 kg');P('Total beras',String(kg).replace('.',',')+' kg','b');P('Harga beras per kg',rp(hb));st=!j?'Isi jumlah jiwa':hb?'Siap ditunaikan':'Isi harga beras per kg';ZK='Zakat Fitrah'}
P('Status',st,'st');P('Zakat yang harus dibayar',rp(zk)+suf,'res');if(cur=='pg'&&wj)P('Setara per tahun',rp(zk*12));
put($('zk-tbl'),R.join(''));Z=Math.round(zk);$('zk-pay-btn').disabled=Z<=0}
seg('zk-seg',function(b){cur=b.getAttribute('data-k');[].forEach.call(document.querySelectorAll('.zk-pn'),function(p){p.hidden=p.getAttribute('data-k')!==cur});var ef=$('zk-emas-fld');if(ef)ef.hidden=cur=='ft';calc()});
$('zk-calc').addEventListener('input',calc);$('zk-calc').addEventListener('change',calc);calc();
var J='Zakat';
seg('dn-seg',function(b){J=b.getAttribute('data-j');$('dn-zj').hidden=J!='Zakat';$('dn-pr').hidden=J=='Zakat'||J=='Kas'});
[].forEach.call(document.querySelectorAll('[data-payment-mode]'),function(a){a.addEventListener('click',function(e){var mode=a.getAttribute('data-payment-mode');if(a.classList.contains('h-btn-kas')){e.preventDefault();var dialog=$('kas-dialog'),body=$('kas-dialog-body'),html='',banks=PAY.banks||[],qris=imgURL(PAY.qris);banks.forEach(function(b){var bank=esc(b.bank),norek=esc(b.norek);if(!bank&&!norek)return;html+='<div class="kas-account"><span>'+bank+'</span><b>'+norek+'</b></div>'});if(qris)html+='<div class="kas-qris"><img src="'+esc(qris)+'" alt="QRIS MWCNU Pondok Aren"></div>';put(body,html||'<p class="kas-empty">Rekening dan QRIS belum tersedia.</p>');if(dialog&&!dialog.open)dialog.showModal();return}var target=[].filter.call($('dn-seg').children,function(b){return b.getAttribute('data-j')===mode})[0];if(target)target.click()})});
var kasDialog=$('kas-dialog');if(kasDialog){$('kas-dialog-close').onclick=function(){kasDialog.close()};kasDialog.addEventListener('click',function(e){if(e.target===kasDialog)kasDialog.close()})}
$('dn-chips').addEventListener('click',function(e){var b=e.target.closest('button');if(b)$('dn-nom').value=dot(b.getAttribute('data-v'))});
$('dn-anon').addEventListener('change',function(){var n=$('dn-nama');n.disabled=this.checked;if(this.checked)n.value='';n.placeholder=this.checked?'Hamba Allah':''});
$('zk-pay-btn').addEventListener('click',function(){if(Z<=0)return;$('dn-seg').children[0].click();$('dn-zjenis').value=ZK;$('dn-nom').value=dot(Z);go('zk-pay')});
var box=$('pay-box'),hb='';
(PAY.banks||[]).forEach(function(b){var bank=esc(b.bank),norek=esc(b.norek),an=esc(b.an);hb+='<div class="bank"><div><b>'+bank+'</b><span>'+norek+'</span><small>a.n. '+an+'</small></div><button type="button" class="loc-btn" data-copy="'+norek+'">Salin</button></div>'});
var qris=imgURL(PAY.qris),qrisBank=!!hb||!!qris;
if(!qrisBank)hb='<div class="pay-empty"><div>Rekening dan QRIS resmi MWCNU Pondok Aren akan ditampilkan di sini. Untuk saat ini, mintalah nomor rekening atau QRIS resmi lewat WhatsApp sekretariat.</div><a class="btn wa" href="https://wa.me/6285161033689?text=Assalamualaikum%2C%20saya%20ingin%20meminta%20nomor%20rekening%20%2F%20QRIS%20resmi%20MWCNU%20Pondok%20Aren%20untuk%20zakat%2Finfaq%2Fsedekah%2Fkas." target="_blank" rel="noopener">Minta rekening / QRIS</a></div>';
put(box,hb);
/* Gambar QRIS berukuran besar dimuat hanya saat bagian ZIS tampil. */
function payQR(){if(box.querySelector('.qr'))return;var w=document.createElement('div');w.className='qr';var im=document.createElement('img');im.src=qris;im.alt='QRIS MWCNU Pondok Aren';im.loading='lazy';im.decoding='async';w.appendChild(im);box.appendChild(w)}
if(qris){if(!('IntersectionObserver' in window)){payQR()}else{var qo=new IntersectionObserver(function(en){if(en.some(function(e){return e.isIntersecting})){qo.disconnect();payQR()}},{rootMargin:'200px'});qo.observe(box)}}
box.addEventListener('click',function(e){var b=e.target.closest('[data-copy]');if(!b)return;var t=b.getAttribute('data-copy'),ok=function(){b.textContent='Tersalin';setTimeout(function(){b.textContent='Salin'},1600)};try{navigator.clipboard.writeText(t).then(ok,function(){throw 0})}catch(x){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(y){}a.remove()}});
$('dn-send').addEventListener('click',function(){var m=$('dn-msg'),n=dig(V('dn-nom')),an=$('dn-anon').checked,nm=an?'Hamba Allah':V('dn-nama').trim(),hp=V('dn-hp').trim(),bad=null;
[['dn-nom',n>0],['dn-nama',an||nm],['dn-hp',hp]].forEach(function(x){var el=$(x[0]),bd=!x[1];(el.closest('.rp')||el).classList.toggle('err',bd);el.classList.toggle('err',bd);if(bd&&!bad)bad=el});
if(bad){m.textContent='Mohon lengkapi nominal, nama, dan nomor HP.';bad.focus();return}
var jl=J=='Zakat'?V('dn-zjenis'):J,per=V('dn-per'),doa=V('dn-doa').trim();
var t='Assalamualaikum, saya ingin menunaikan '+jl+' melalui MWCNU Pondok Aren.\n\nJenis: '+jl+'\nNominal: '+rp(n)+'\nNama: '+nm+'\nNo. HP: '+hp+(J!='Zakat'&&per!='Umum'?'\nPeruntukan: '+per:'')+(doa?'\nNiat/doa: '+doa:'')+'\n\nBukti transfer saya lampirkan pada chat ini. Jazakumullahu khairan.';
m.textContent='Membuka WhatsApp…';window.open('https://wa.me/6285161033689?text='+encodeURIComponent(t),'_blank','noopener')});
[].forEach.call(['dn-nom','dn-nama','dn-hp'],function(i){$(i).addEventListener('input',function(){this.classList.remove('err')})});
}catch(e){}})();
/* ===== FORM & KARTU LAYANAN ===== */
(function(){try{
var WA='6285161033689',RT=window.MWC_RT;
[].forEach.call(document.querySelectorAll('select[data-rt]'),function(x){x.textContent='';var o=document.createElement('option');o.value='';o.textContent='Pilih ranting / kelurahan';x.appendChild(o);RT.forEach(function(r){var q=document.createElement('option');q.textContent=r;x.appendChild(q)})});
var grid=document.getElementById('svgrid'),sel=document.getElementById('sv-layanan'),src=document.querySelectorAll('#lyscroll .lycard');
if(grid&&sel&&src.length){function layananHref(h){return h=='#layanan'||h=='/layanan'}[].forEach.call(src,function(c){var n=c.cloneNode(true),h=c.getAttribute('href'),tt=c.querySelector('b,h3,strong'),t=tt?tt.textContent:'Layanan';n.className='lycard';n.removeAttribute('style');var g=document.createElement('span');g.className='sv-go';g.textContent=layananHref(h)?'Ajukan layanan →':'Buka layanan →';n.appendChild(g);n.setAttribute('data-t',t);grid.appendChild(n)});sel.textContent='';var choices=['Pilih jenis permintaan'].concat([].slice.call(grid.querySelectorAll('.lycard[data-t]')).filter(function(a){return layananHref(a.getAttribute('href'))}).map(function(a){return a.getAttribute('data-t')}).concat(['Permintaan informasi','Saran dan masukan','Layanan lainnya']));choices.forEach(function(c,i){var opt=document.createElement('option');opt.value=i?'': '';opt.textContent=c;if(i>0)opt.value=c;sel.appendChild(opt)});
grid.addEventListener('click',function(e){var a=e.target.closest('.lycard');if(!a)return;var h=a.getAttribute('href');if(!(h=='#layanan'||h=='/layanan'))return;e.preventDefault();sel.value=a.getAttribute('data-t');var f=document.getElementById('sv-form');f.scrollIntoView({behavior:'smooth',block:'center'})})}
var CF=window.MWC_CFG||{},FN=CF.supabaseUrl?String(CF.supabaseUrl).replace(/\/+$/,'')+'/functions/v1/':'';
function acakRef(){return 'web-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
function bacaDaftar(r){return r.json().catch(function(){return null}).then(function(j){if(r.status===429){var d=(j&&j.details)||{},t=Number(d.retry_after)||60;return {err:'Terlalu banyak permintaan dari perangkat ini. Tunggu sekitar '+t+' detik, lalu coba lagi.'}}if(!r.ok)return {err:(j&&j.message)||'Permintaan tidak dapat diproses. Coba lagi beberapa saat.'};return {ok:j&&j.data?j.data:j}})}
function bind(id,build,save){var f=document.getElementById(id);if(!f)return;var b=f.querySelector('.wa'),sb=f.querySelector('[data-simpan]'),m=f.querySelector('.fm-msg');
 function bersih(e){var t=e.target;if(t&&t.classList){t.classList.remove('err');var l=t.closest&&t.closest('.chk');if(l)l.classList.remove('err')}f._cref=''}
 f.addEventListener('input',bersih);f.addEventListener('change',bersih);
 function cek(){var bad=null;[].forEach.call(f.querySelectorAll('[required]'),function(el){var v=el.type==='checkbox'?!el.checked:!el.value.trim();el.classList.toggle('err',v);if(el.type==='checkbox'){var l=el.closest('.chk');if(l)l.classList.toggle('err',v)}if(v&&!bad)bad=el});return bad}
 function hpSalah(){if(!save)return null;var e=f.querySelector('[name=hp]');if(!e)return null;var v=String(e.value||'').trim();if(!v)return null;var ok=/^\+?[0-9]{8,15}$/.test(v.replace(/[\s().-]/g,''));e.classList.toggle('err',!ok);return ok?null:e}
 b.addEventListener('click',function(){var bad=cek()||hpSalah();if(bad){m.className='fm-msg bad';m.textContent=bad.getAttribute('name')==='hp'?'Nomor HP tidak valid. Contoh: 081234567890.':(save?'Mohon lengkapi kolom bertanda * dan centang persetujuan privasi.':'Mohon lengkapi kolom yang bertanda *.');bad.focus();return}
 var g=function(n){var e=f.querySelector('[name='+n+']');return e&&e.value.trim()?e.value.trim():'-'};m.className='fm-msg';m.textContent='Membuka WhatsApp…';window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(build(g)),'_blank','noopener')});
 if(!sb||!save)return;
 sb.addEventListener('click',function(){var bad=cek()||hpSalah();if(bad){m.className='fm-msg bad';m.textContent=bad.getAttribute('name')==='hp'?'Nomor HP tidak valid. Contoh: 081234567890.':'Mohon lengkapi kolom bertanda * dan centang persetujuan privasi.';bad.focus();return}
 if(!FN){m.className='fm-msg bad';m.textContent='Layanan pendaftaran belum tersambung. Gunakan tombol WhatsApp.';return}
 var g=function(n){var e=f.querySelector('[name='+n+']');return e?String(e.value||'').trim():''};
 var body=save(g);body.sumber='web';body.persetujuan_privasi=true;body.website=(f.querySelector('[name=website]')||{}).value||'';body.client_ref=f._cref||(f._cref=acakRef());
 var t=sb.textContent;sb.disabled=true;sb.textContent='Menyimpan…';m.className='fm-msg';m.textContent='Menyimpan…';
 fetch(FN+'service-registration',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',apikey:CF.supabaseKey||''},body:JSON.stringify(body)}).then(bacaDaftar).then(function(res){sb.disabled=false;sb.textContent=t;if(res.err){m.className='fm-msg bad';m.textContent=res.err;return}f._cref='';m.className='fm-msg';m.textContent=(res.ok&&res.ok.duplikat)?'Permintaan ini sudah tercatat sebelumnya. Petugas akan menindaklanjutinya.':'Tersimpan. Petugas akan menindaklanjuti permintaan Anda.'}).catch(function(){sb.disabled=false;sb.textContent=t;m.className='fm-msg bad';m.textContent='Tidak dapat terhubung ke server. Periksa koneksi internet, atau gunakan tombol WhatsApp.'})})}
var AMBX={lat:null,lng:null,p:function(){var t=document.querySelector('#amb-form [name=lokasi]').value.trim();return this.lat!=null?'\nTitik GPS jemput: https://www.google.com/maps?q='+this.lat+','+this.lng:(t&&!/^https?:/i.test(t)?'\nPeta jemput: https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(t):'')},t:function(v){return v&&v!='-'&&!/^https?:/i.test(v)?'\nPeta tujuan: https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v):''}};
var lb=document.getElementById('loc-btn'),ls=document.getElementById('loc-st');
if(lb)lb.addEventListener('click',function(){var inp=document.querySelector('#amb-form [name=lokasi]');if(!navigator.geolocation){ls.textContent='Perangkat tidak mendukung deteksi lokasi. Isi alamat secara manual.';return}ls.textContent='Mencari lokasi…';navigator.geolocation.getCurrentPosition(function(p){AMBX.lat=p.coords.latitude.toFixed(6);AMBX.lng=p.coords.longitude.toFixed(6);if(!inp.value.trim())inp.value='Titik lokasi GPS saya';inp.classList.remove('err');ls.textContent='Lokasi terdeteksi (±'+Math.round(p.coords.accuracy)+' m) · ';var mapLink=document.createElement('a');mapLink.href='https://www.google.com/maps?q='+AMBX.lat+','+AMBX.lng;mapLink.target='_blank';mapLink.rel='noopener';mapLink.textContent='lihat di peta';ls.appendChild(mapLink)},function(){AMBX.lat=null;ls.textContent='Lokasi tidak dapat diambil. Izinkan akses lokasi di browser, atau isi alamat secara manual.'},{enableHighAccuracy:true,timeout:12000,maximumAge:0})});
var tm=document.getElementById('tj-map');if(tm)tm.addEventListener('click',function(){var v=document.querySelector('#amb-form [name=tujuan]').value.trim();tm.href=v&&!/^https?:/i.test(v)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v):v&&/^https:\/\/(?:www\.)?google\.com\/maps\//i.test(v)?v:'https://www.google.com/maps'});
bind('sv-form',function(g){return 'Assalamualaikum, saya ingin mengajukan layanan MWCNU Pondok Aren.\n\nNama: '+g('nama')+'\nRanting: '+g('ranting')+'\nLayanan: '+g('layanan')+'\nNo. HP: '+g('hp')+'\nKeperluan: '+g('perlu')});
bind('amb-form',function(g){return 'PERMINTAAN AMBULANS - MWCNU Pondok Aren\n\nNama pelapor: '+g('nama')+'\nNo. HP: '+g('hp')+'\nLokasi jemput: '+g('lokasi')+AMBX.p()+'\nTujuan: '+g('tujuan')+AMBX.t(g('tujuan'))+'\nKondisi pasien: '+g('kondisi')},function(g){return {action:'ambulans',nama:g('nama'),hp:g('hp'),lokasi:g('lokasi'),tujuan:g('tujuan'),kondisi:g('kondisi')}});
}catch(e){}})();
/* ===== BILAH NAVIGASI BAWAH (MOBILE) ===== */
(function(){try{
var hl=document.querySelector('header nav a'),home=hl?hl.getAttribute('href'):'#';
var I=[[home,'Beranda',`<path d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'/><path d='M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/>`],['/berita','Berita',`<path d='M15 18h-5'/><path d='M18 14h-8'/><path d='M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2'/><rect width='8' height='4' x='10' y='6' rx='1'/>`],['/agenda','Agenda',`<path d='M8 2v4'/><path d='M16 2v4'/><rect width='18' height='18' x='3' y='4' rx='2'/><path d='M3 10h18'/>`],['/galeri','Galeri',`<rect width='18' height='18' x='3' y='3' rx='2'/><circle cx='9' cy='9' r='2'/><path d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/>`],['/kontak','Kontak',`<path d='M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z'/>`]];
var tb=document.createElement('div');tb.id='tabbar';tb.setAttribute('role','navigation');tb.setAttribute('aria-label','Navigasi cepat');
I.forEach(function(x){var a=document.createElement('a'),href=x[0];a.setAttribute('href',href||'/');var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.innerHTML=x[2];var span=document.createElement('span');span.textContent=x[1];a.appendChild(svg);a.appendChild(span);tb.appendChild(a)});
document.body.appendChild(tb);
function act(){var _r=location.hash.slice(1)||location.pathname.replace(/^\/+|\/+$/g,'');var h=_r.split('/')[0],k=(h==''||h=='beranda'||h=='top')?0:(h=='berita'||h=='baca')?1:h=='agenda'?2:h=='galeri'?3:h=='kontak'?4:-1;[].forEach.call(tb.children,function(a,i){var on=i==k;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});tb.classList.remove('banom-active');tb.classList.toggle('nav-covered',document.body.classList.contains('nav-open'))}
window.__mwcAct=act;addEventListener('popstate',act);
addEventListener('hashchange',act);
/* Hash statis berubah tanpa mutasi DOM: paksa bilah kembali terlihat, tanpa menunggu scroll. */
addEventListener('hashchange',function(){tb.classList.remove('hide','nav-covered')});
act();
var ly=0,scrollQueued=false;addEventListener('scroll',function(){if(scrollQueued)return;scrollQueued=true;requestAnimationFrame(function(){var y=scrollY;if(document.body.classList.contains('nav-open'))tb.classList.remove('hide');else if(y>ly+8&&y>240)tb.classList.add('hide');else if(y<ly-8||y<120)tb.classList.remove('hide');ly=y;scrollQueued=false})},{passive:true});
addEventListener('hashchange',function(){tb.classList.remove('hide')});
var navButton=document.getElementById('mb'),navEl=document.getElementById('nv');if('IntersectionObserver' in window){var bo=new IntersectionObserver(function(entries){var _h=location.pathname.replace(/^\/+$/,'');if(!location.hash&&(_h===''||_h==='/')){var active=entries.some(function(x){return x.isIntersecting});tb.classList.toggle('banom-active',active);[].forEach.call(tb.children,function(a,i){var on=active?i==2:i==0;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current',active?'location':'page');else a.removeAttribute('aria-current')})}else tb.classList.remove('banom-active')},{threshold:[.2,.6]});var bs=document.getElementById('banom');if(bs)bo.observe(bs)}
addEventListener('hashchange',function(){var _p=location.pathname.replace(/^\/+$/,'');if(location.hash=='#kontak'||_p==='/kontak'){[].forEach.call(tb.children,function(a,i){var on=i==4;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}});
var navButton=document.getElementById('mb'),navEl=document.getElementById('nv');if(navButton&&navEl){navButton.addEventListener('click',function(){if(navEl.classList.contains('open'))tb.classList.add('nav-covered');else tb.classList.remove('nav-covered')});navEl.addEventListener('click',function(e){if(e.target.closest('a'))tb.classList.remove('nav-covered')})}
}catch(e){}})();
/* ===== INTERAKSI FUTURISTIK ===== */
(function(){try{
var bar=document.createElement('div');bar.id='pgbar';document.body.appendChild(bar);
function pg(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.transform='scaleX('+(m>0?Math.min(1,h.scrollTop/m):0)+')'}
addEventListener('scroll',pg,{passive:true});pg();
var CARD='.pk,.stc,.ne,.agh,.gl,.cl,.av,.bi,.bdet,.binfo,.play,.chip';
function mark(root){[].forEach.call((root||document).querySelectorAll(CARD),function(e){e.classList.add('fx')})}
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var io=('IntersectionObserver' in window&&!rm)?new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'}):null;
if(io)document.documentElement.classList.add('js-rv');
/* Setiap elemen di-observe TEPAT SEKALI. Sebelumnya boot() dipanggil ulang oleh
   MutationObserver sehingga observe() menumpuk: elemen yang sudah ter-observe
   sering menggantung tanpa pernah melaporkan irisan, .in tak pernah dipasang,
   dan konten tertinggal tak terlihat. */
/* FASE 14A: reveal homepage dipulihkan. Kartu homepage diberi stagger
   70–100ms via --rvd; elemen tidak pernah di-observe dua kali (guard .rv).
   Hero (.hero2) tidak termasuk dalam selektor mana pun di sini. */
function rev(){
  [].forEach.call(document.querySelectorAll('.ho .wrap > *, .ho .stc, .ho .bncard, .ho .lycard, .ho .kcard, .ho .news article, .ho .ag, .ho .kas-shell, .ho .cats a, .ho .strow .stc, .vw .wrap > *, .fx'),function(e){
    if(e.classList.contains('rv')||e.closest('.dd'))return;
    /* Hero dipertahankan: tidak pernah dianimasikan (FASE 14A §12). */
    if(e.closest('.hero2'))return;
    /* FASE 10E: bagian artikel (#baca) tidak boleh memakai reveal ber-opacity 0.
       Elemen artikel baru lahir setelah rute aktif; jika observer tidak sempat
       melaporkan irisan, isi artikel tertinggal tak terlihat (halaman tampak kosong).
       Konten bacaan harus selalu langsung tampil. */
    if(e.closest('#baca'))return;
    if(!io)return;
    e.classList.add('rv');
    var p=e.parentNode,i=p?[].indexOf.call(p.children,e):0;
    e.style.setProperty('--rvd',(i?Math.min(i,8)*80:0)+'ms');
    io.observe(e);
  });
}
/* Hitung angka statistik saat tampil */
function countNums(){
  [].forEach.call(document.querySelectorAll('#org-intro .stc b, #banom .bncard b, .stat b'),function(el){
    if(el.dataset.cnt)return;var t=(el.textContent||'').trim();if(!/^\d+$/.test(t))return;el.dataset.cnt='1';
    var target=+t;
    function run(){
      var t0=performance.now(),dur=700;
      function step(now){var k=Math.min(1,(now-t0)/dur);el.textContent=String(Math.round(target*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(step)}
      requestAnimationFrame(step);
    }
    if(io){var c=new IntersectionObserver(function(en){if(en[0].isIntersecting){run();c.disconnect()}},{threshold:.4});c.observe(el)}else run();
  });
}
/* Jaring aman: hanya untuk kasus observer/jaringan benar-benar gagal.
   Elemen di bawah fold memang menunggu scroll (perilaku desain), jadi jaring
   ini sengaja berjalan lama dan sekali saja agar animasi tetap mulus. */
function revealAll(){[].forEach.call(document.querySelectorAll('.rv:not(.in)'),function(e){e.classList.add('in')})}
setTimeout(revealAll,8000);
function boot(){mark();rev();countNums()}
boot();
new MutationObserver(function(){clearTimeout(boot.t);boot.t=setTimeout(boot,60)}).observe(document.getElementById('top')||document.body,{childList:true,subtree:true});
document.addEventListener('pointermove',function(ev){var c=ev.target.closest&&ev.target.closest('.fx');if(!c)return;var r=c.getBoundingClientRect();c.style.setProperty('--mx',(ev.clientX-r.left)+'px');c.style.setProperty('--my',(ev.clientY-r.top)+'px')},{passive:true});
}catch(e){}})();

/* Re-run these interactions when content.js loads app.js after DOMContentLoaded. */


/* Fallback-safe bootstrap for the question-topic flow. Also handles a slow CMS startup. */
(function(){var kc=document.getElementById('ka-cats'),form=document.getElementById('ka-form'),cats=[['Ibadah','Shalat, puasa, zakat, haji'],['Akidah','Keyakinan dan keimanan'],['Akhlak & tasawuf','Adab dan pembinaan diri'],['Muamalah','Jual beli dan ekonomi syariah'],['Keluarga','Pernikahan dan rumah tangga'],['Waris & wasiat','Pembagian harta peninggalan'],['Amaliyah NU','Tahlil, maulid, ziarah, qunut'],['Lainnya','Pertanyaan di luar topik lain']];if(!kc||!form)return;if(!kc.querySelector('.mt-f'))kc.innerHTML=cats.map(function(c,i){return '<button type="button" class="mt-f" data-i="'+i+'" aria-controls="ka-kat" aria-label="Pilih topik '+c[0]+'"><b>'+c[0]+'</b><small>'+c[1]+'</small></button>'}).join('');function fillSelect(id,label,values){var s=document.getElementById(id);if(!s||s.options.length>1)return;var o=document.createElement('option');o.value='';o.textContent=label;s.appendChild(o);values.forEach(function(v){var q=document.createElement('option');q.value=v;q.textContent=v;s.appendChild(q)})}var names=cats.map(function(c){return c[0]});fillSelect('ka-kat','Pilih topik',names);fillSelect('ka-fk','Semua topik',names);fillSelect('ka-rt','Pilih ranting / kelurahan',window.MWC_RT);if(kc.dataset.topicBound)return;kc.dataset.topicBound='1';kc.addEventListener('click',function(e){var b=e.target.closest('.mt-f');if(!b)return;var i=+b.dataset.i;if(!cats[i])return;var select=document.getElementById('ka-kat');if(select){select.value=cats[i][0];select.classList.remove('err');select.dispatchEvent(new Event('change',{bubbles:true}))}var header=document.querySelector('header');if(header)header.classList.add('sc');form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});setTimeout(function(){form.scrollIntoView({behavior:'auto',block:'start'});var q=document.getElementById('ka-q');if(q)q.focus({preventScroll:true})},650)})})();

/* Direktori organisasi (FASE 2): ambil alih tampilan bila DB sudah berisi.
   Dipanggil paling akhir agar render bawaan app.js selesai lebih dulu. */
if(window.MWCDIR)window.MWCDIR.init();

/* Hero beranda: keterangan bergaya mesin tik (berulang).
   Kalimat asli dipindah ke lapisan transparan supaya tinggi paragraf tetap
   (tidak ada lompatan tata letak) dan pembaca layar tetap menerima kalimat
   utuh; lapisan animasi ditandai aria-hidden. Tanpa JS, teks tampil biasa.
   content.js memanggil M.apply() tepat setelah app.js selesai diurai, jadi
   pembungkusan dijadwalkan ulang sampai lapisan animasi bertahan. */
(function(){
  var p=document.getElementById('heroLead');
  if(!p)return;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var polls=0;
  function ensure(){
    wrap();
    if(++polls<16)setTimeout(ensure,160);
  }
  function wrap(){
    if(p.querySelector('.tw-live'))return true;
    var txt=String(p.textContent||'').replace(/\s+/g,' ').trim();
    if(txt.length<40)return false;
    var ghost=document.createElement('span'),live=document.createElement('span'),
        out=document.createElement('span'),caret=document.createElement('i');
    ghost.className='tw-ghost';ghost.textContent=txt;
    live.className='tw-live';live.setAttribute('aria-hidden','true');
    out.className='tw-txt';
    caret.className='tw-caret';caret.setAttribute('aria-hidden','true');
    live.appendChild(out);live.appendChild(caret);
    p.textContent='';
    p.appendChild(ghost);p.appendChild(live);
    p.classList.add('is-tw');
    play(txt,out);
    return true;
  }
  function play(txt,out){
    var n=txt.length,
        typeMs=Math.min(4000,Math.max(2400,n*14)),
        tStep=Math.max(10,Math.round(typeMs/n)),
        holdMs=3200,
        eStep=Math.max(16,Math.round(700/Math.max(1,Math.ceil(n/24)))),
        eChunk=Math.max(3,Math.ceil(n/24)),
        gapMs=420,
        i=n;
    function type(){
      i++;
      out.textContent=txt.slice(0,i);
      if(i>=n){setTimeout(erase,holdMs);return}
      setTimeout(type,tStep);
    }
    function erase(){
      i-=eChunk;
      if(i<0)i=0;
      out.textContent=txt.slice(0,i);
      if(i===0){setTimeout(type,gapMs);return}
      setTimeout(erase,eStep);
    }
    out.textContent=txt;
    setTimeout(erase,holdMs);
  }
  setTimeout(ensure,120);
})();
/* PWA: daftarkan service worker di konteks aman. Kegagalan pendaftaran
   tidak boleh memengaruhi situs; navigasi dan data tetap berjalan normal. */
(function(){
  if(!('serviceWorker' in navigator))return;
  if(location.protocol!=='https:'&&location.protocol!=='http:')return;
  try{
    navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(function(){});
  }catch(e){}
})();
