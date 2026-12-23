const fs = require('fs');
const path = require('path');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wvfcifqolohfipvepxss.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_ZFDHQDhZfHmKeH7elEOv7g_UV83GXR7';

function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function inline(text){
  let raw=String(text==null?'':text),marks=[],token=/<(size=(\d{2})|align=(left|center|right))>|<\/(size|align)>/g,stack=[],pairs=[],badCloses=[],match;
  while((match=token.exec(raw))){
    const opening=match[1]!=null,type=opening?(match[1].startsWith('size=')?'size':'align'):match[4];
    const valid=opening&&(type==='size'?(+match[2]>=12&&+match[2]<=72):true);
    if(opening&&valid)stack.push({type,start:match.index,end:token.lastIndex,value:type==='size'?+match[2]:match[3]});
    else if(!opening){
      if(stack.length&&stack[stack.length-1].type===type)pairs.push({open:stack.pop(),start:match.index,end:token.lastIndex});
      else badCloses.push({start:match.index,end:token.lastIndex});
    }
  }
  const repl=[];
  pairs.forEach(pair=>{
    const op=pair.open,tag=op.type==='size'?`<span data-fs="${op.value}" style="font-size:${op.value}px">`:`<span data-al="${op.value}" style="display:block;text-align:${op.value}">`;
    marks.push(tag);repl.push({start:op.start,end:op.end,text:`\u0001${marks.length-1}\u0001`},{start:pair.start,end:pair.end,text:'\u0002'});
  });
  stack.forEach(op=>{
    const tag=op.type==='size'?`<span data-fs="${op.value}" style="font-size:${op.value}px">`:`<span data-al="${op.value}" style="display:block;text-align:${op.value}">`;
    marks.push(tag);repl.push({start:op.start,end:op.end,text:`\u0001${marks.length-1}\u0001`});
  });
  badCloses.forEach(close=>repl.push({start:close.start,end:close.end,text:''}));
  if(stack.length)repl.push({start:raw.length,end:raw.length,text:new Array(stack.length+1).join('\u0002')});
  repl.sort((a,b)=>b.start-a.start).forEach(r=>{raw=raw.slice(0,r.start)+r.text+raw.slice(r.end)});
  return esc(raw).replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g,'<span class="arabic-text" lang="ar" dir="rtl">$&</span>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([\s\S]+?)\*\*/g,'<strong>$1</strong>')
    .replace(/~~([\s\S]+?)~~/g,'<s>$1</s>')
    .replace(/\*([^*\n]+)\*/g,'<em>$1</em>')
    .replace(/\*/g,'').replace(/~~/g,'')
    .replace(/\n/g,'<br>')
    .replace(/\u0001(\d+)\u0001/g,(_,i)=>marks[+i]||'').replace(/\u0002/g,'</span>');
}
function splitTableRow(line){
  let s=String(line||'').trim();
  if(s.charAt(0)==='|')s=s.slice(1);
  if(s.charAt(s.length-1)==='|')s=s.slice(0,-1);
  const cells=[];let cur='',escaped=false;
  for(let i=0;i<s.length;i++){
    const ch=s.charAt(i);
    if(escaped){cur+=ch;escaped=false;}
    else if(ch==='\\')escaped=true;
    else if(ch==='|'){cells.push(cur.trim());cur='';}
    else cur+=ch;
  }
  cells.push(cur.trim());
  return cells;
}
function tableHTML(lines){
  if(!lines||lines.length<2)return '';
  const rows=lines.map(splitTableRow),width=rows[0].length;
  if(width<2||!rows.every(r=>r.length===width))return '';
  if(!rows[1].every(c=>/^:?-{3,}:?$/.test(c)))return '';
  const aligns=rows[1].map(c=>{const t=String(c).trim(),l=t.charAt(0)===':',r=t.charAt(t.length-1)===':';return l&&r?'ta-c':r?'ta-r':l?'ta-l':'';});
  const head=rows[0],bodyRows=rows.slice(2);
  const cls=i=>aligns[i]?' class="'+aligns[i]+'"':'';
  return '<div class="art-table-wrap" role="region" aria-label="Tabel artikel" tabindex="0"><table class="art-table"><thead><tr>'+
    head.map((c,i)=>'<th scope="col"'+cls(i)+'>'+inline(c)+'</th>').join('')+
    '</tr></thead><tbody>'+
    bodyRows.map(r=>'<tr>'+r.map((c,i)=>'<td'+cls(i)+'>'+inline(c)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>';
}
/* Paragraf, butir, dan kutipan bisa berbagi satu blok tanpa baris kosong.
   Dulu hanya blok yang SEMUA barisnya butir yang jadi daftar, sehingga sisa
   "* " atau "- " tampil sebagai kode mentah di artikel. */
function renderLines(lines){
  let out='',buf=[];
  const flush=()=>{if(buf.length){out+='<p>'+inline(buf.join('\n'))+'</p>';buf=[];}};
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(/^\s*[-*]\s+/.test(line)){
      flush();
      const items=[];
      while(i<lines.length&&/^\s*[-*]\s+/.test(lines[i])){items.push(lines[i].replace(/^\s*[-*]\s+/,''));i++;}
      i--;
      out+='<ul>'+items.map(t=>'<li>'+inline(t)+'</li>').join('')+'</ul>';
    }else if(/^\s*\d+[.)]\s+/.test(line)){
      flush();
      const items=[];
      while(i<lines.length&&/^\s*\d+[.)]\s+/.test(lines[i])){items.push(lines[i].replace(/^\s*\d+[.)]\s+/,''));i++;}
      i--;
      out+='<ol>'+items.map(t=>'<li>'+inline(t)+'</li>').join('')+'</ol>';
    }else buf.push(line);
  }
  flush();
  return out;
}
function rich(text){
  return String(text||'').replace(/\r/g,'').split(/\n\s*\n/).filter(b=>b.trim()).map(b=>{
    const lines=b.split('\n').map(l=>l.replace(/^(\s*)\*{2,}\s+/,'$1* '));
    const h=lines[0].trim().match(/^#{2,4}\s+(.+)$/);
    if(h)return '<h3>'+inline(h[1])+'</h3>'+(lines.length>1?renderLines(lines.slice(1)):'');
    const tbl=tableHTML(lines);
    if(tbl)return tbl;
    if(lines.every(l=>/^\s*>\s?/.test(l)))return '<blockquote><p>'+inline(lines.map(l=>l.replace(/^\s*>\s?/,'')).join('\n'))+'</p></blockquote>';
    return renderLines(lines);
  }).join('');
}
function validSlug(s){ return typeof s==='string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length<=100; }
function isFutureDate(s){
  const t=String(s||'').trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  return t>today;
}
function safeImg(u){
  u=String(u||'').trim();
  if(!u) return '';
  try { const x=new URL(u, 'https://www.mwcnupondokaren.or.id'); if(x.protocol==='https:') return x.href; } catch(e){}
  return '';
}

module.exports = async (req,res) => {
  if(req.method !== 'GET'){ res.status(405).setHeader('Content-Type','text/plain; charset=utf-8').send('Method Not Allowed'); return; }
  const slug = String((req.query && req.query.slug) || '').trim();
  if(!validSlug(slug)){ res.status(400).setHeader('Content-Type','text/plain; charset=utf-8').send('Bad Request'); return; }

  let data;
  try {
    const url = `${SUPABASE_URL}/rest/v1/content_items?select=id,type,data,published&data->>slug=eq.${encodeURIComponent(slug)}&type=eq.berita&published=eq.true&limit=1`;
    const r = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if(!r.ok) throw new Error('query failed');
    const arr = await r.json();
    data = Array.isArray(arr) && arr.length ? arr[0] : null;
  } catch(e){
    res.status(500).setHeader('Content-Type','text/plain; charset=utf-8').send('Internal Server Error');
    return;
  }
  if(!data){ res.status(404).setHeader('Content-Type','text/plain; charset=utf-8').send('Not Found'); return; }

  const d = data.data || {};
  /* Artikel terjadwal (published=true, tanggal terbit di masa depan) belum
     boleh tampil lewat tautan langsung sampai tanggal tayangnya tiba. */
  if(isFutureDate(d.tanggal)){
    res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Not Found');
    return;
  }
  d.slug = d.slug || slug;
  const title = d.meta_judul || d.judul || 'Berita MWCNU Pondok Aren';
  const desc = d.meta_desc || d.ringkasan || d.lead || '';
  const img = safeImg(d.foto);
  const date = d.tanggal || d.created_at || '';
  const body = d.isi || d.body || '';
  const canonical = `https://www.mwcnupondokaren.or.id/berita/${slug}`;
  let authorName = String(d.penulis || '').trim();
  if (d.penulis_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(d.penulis_id))) {
    try {
      const au = `${SUPABASE_URL}/rest/v1/author_profiles?select=nama&id=eq.${encodeURIComponent(String(d.penulis_id))}&published=eq.true&limit=1`;
      const ar = await fetch(au, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
      if (ar.ok) {
        const arows = await ar.json();
        if (Array.isArray(arows) && arows[0] && arows[0].nama) authorName = String(arows[0].nama).trim();
      }
    } catch (e) {}
  }
  if (!authorName || /^admin$/i.test(authorName)) authorName = 'Redaksi MWCNU Pondok Aren';
  /* Tipografi per artikel juga diterapkan di HTML server agar pembaca tanpa
     JavaScript (dan crawler) melihat font/drop cap yang sama dengan app.js. */
  const isOn = v => v === true || /^(true|1|ya|yes)$/i.test(String(v == null ? '' : v).trim());
  const artClass = 'abody' + (d.font_artikel === 'Serif' ? ' art-serif' : d.font_artikel === 'Sans' ? ' art-sans' : '') + (isOn(d.dropcap_art) ? ' art-drop' : '');
  /* Cangkang artikel untuk pembaca tanpa JavaScript. Versi ini hanya berisi
     isi artikel; app.js tidak boleh menganggapnya final (lihat script di bawah). */
  const serverFirstRender = { slug };
  const arBody = `<article id="arBody" class="ar"${serverFirstRender.slug ? ' data-server-rendered="true"' : ''}>
  <div class="article-head"><div class="crumb"><a href="/berita">&larr; Kabar dan Berita</a></div><div class="kick">${esc(d.kategori||'Berita')}</div><h1 class="at">${esc(d.judul||title)}</h1><div class="article-byline"><span>${esc(authorName)}</span><i aria-hidden="true">·</i><span>${esc(date)}</span></div></div>
  ${img?`<figure class="af"><img class="ah" src="${esc(img)}" alt="${esc(d.judul||title)}">${d.caption?`<figcaption>${esc(d.caption)}</figcaption>`:''}</figure>`:''}
  <div class="article-content"><div class="${artClass}">${rich(body)}</div></div>
  <div class="ashare" aria-label="Bagikan artikel"><b class="ashare-title">Bagikan Artikel</b><a class="share-btn share-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${title} ${canonical}`)}"><span>WhatsApp</span></a></div>
</article>`;
  const articleSection = `<section id="baca" class="vw"><div class="wrap"><div class="ar-grid">${arBody}<aside class="ar-side nside" id="arSide" aria-label="Berita yang mungkin Anda suka"></aside></div></div></section>`;

  let html = '';
  try { html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8'); } catch (e) { html = ''; }
  html = html ? html.replace(/<section id="baca"[\s\S]*?<\/section>/, () => articleSection) : `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${esc(title)} | MWCNU Pondok Aren</title></head><body><main>${articleSection}</main></body></html>`;
  /* FASE 10D: halaman artikel tidak boleh menampilkan blok beranda (.ho).
     js/app.js menyembunyikannya lewat route(), tetapi pembaca tanpa JS dan
     crawler melihat hero beranda + hero artikel sekaligus (hero terlihat dobel).
     Semua .ho di luar bagian artikel diberi atribut hidden di HTML server. */
  {
    const sectionStart = html.indexOf(articleSection);
    const head = sectionStart < 0 ? html : html.slice(0, sectionStart);
    const tailStart = sectionStart < 0 ? html.length : sectionStart + articleSection.length;
    const tail = sectionStart < 0 ? '' : html.slice(tailStart);
    const hideHo = (part) => part.replace(/<(section|div|article|aside)((?=[^>]*class="[^"]*\bho\b)[^>]*)>/g, (m, tag, attrs) => (/(^|\s)hidden(\s|=|$)/.test(attrs) ? m : `<${tag}${attrs} hidden>`));
    html = hideHo(head) + (sectionStart < 0 ? '' : articleSection) + hideHo(tail);
  }
  html = html.replace(/<title>.*?<\/title>/, `<title>${esc(title)} | MWCNU Pondok Aren</title>`);
  html = html.replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${esc(desc)}">`);
  html = html.replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${esc(canonical)}">`);
  if (html.includes('<meta property="og:image:secure_url"')) html = html.replace(/<meta property="og:image:secure_url" content=".*?">/, img ? `<meta property="og:image:secure_url" content="${esc(img)}">` : '');
  html = html.replace(/<meta property="og:type" content=".*?">/, '<meta property="og:type" content="article">');
  html = html.replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${esc(title)}">`);
  html = html.replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${esc(desc)}">`);
  html = html.replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${esc(canonical)}">`);
  html = html.replace(/<meta name="twitter:title" content=".*?">/, `<meta name="twitter:title" content="${esc(title)}">`);
  html = html.replace(/<meta name="twitter:description" content=".*?">/, `<meta name="twitter:description" content="${esc(desc)}">`);
  html = html.replace(/<meta name="twitter:card" content=".*?">/, `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">`);
  if (!img) html = html.replace(/<meta property="og:image:(?:width|height|alt)" content=".*?">\s*/g, '');
  if (img) {
    html = html.replace(/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${esc(img)}">`);
    html = html.replace(/<meta name="twitter:image" content=".*?">/, `<meta name="twitter:image" content="${esc(img)}">`);
    html = html.replace(/<meta property="og:image:alt" content=".*?">/, `<meta property="og:image:alt" content="${esc(title)}">`);
  } else {
    html = html.replace(/<meta property="og:image" content=".*?">\s*/,'');
    html = html.replace(/<meta name="twitter:image" content=".*?">\s*/,'');
    html = html.replace(/<meta property="og:image:(?:width|height|alt)" content=".*?">\s*/g,'');
  }
  if (!/window\.__ARTICLE_SLUG__/.test(html)) {
    html = html.replace('</body>', `<script>window.__ARTICLE_SLUG__=${JSON.stringify(slug)};</script></body>`);
  } else {
    html = html.replace(/<script>window\.__ARTICLE_SLUG__=.*?<\/script>/, `<script>window.__ARTICLE_SLUG__=${JSON.stringify(slug)};</script>`);
  }

  res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600').send(html);
};
