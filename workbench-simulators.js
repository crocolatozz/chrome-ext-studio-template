/* Universal Extension Workbench - HTML & Sandbox Simulators (Classic Script) */
(function (global) {
  'use strict';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeInlineScriptEnd(code) {
    return String(code || '').replace(/<\/(script)/gi, '<\\/$1');
  }

  function getRootOriginHref(originHref) {
    try {
      return new URL('./', originHref || global.location.href).href;
    } catch (err) {
      return 'http://localhost:3000/';
    }
  }

  /**
   * Deterministically resolve an extension asset reference (relative, root-relative,
   * folder-prefixed, or chrome-extension://) into a host-served URL inside ./<folder>/
   * without doubling the folder prefix.
   */
  function resolveExtAssetUrl(folder, rawUrl, originHref, extId) {
    var raw = String(rawUrl || '').trim();
    if (!raw) return raw;
    if (/^(#|data:|blob:|mailto:|tel:|javascript:|about:|https?:|\/\/)/i.test(raw)) {
      return raw;
    }

    var cleanFolder = String(folder || '').trim().replace(/^\/+|\/+$/g, '');
    var rootHref = getRootOriginHref(originHref);
    var rel = raw;

    if (/^chrome-extension:\/\//i.test(raw)) {
      var withoutProto = raw.replace(/^chrome-extension:\/\//i, '');
      var slashIdx = withoutProto.indexOf('/');
      var reqHost = slashIdx >= 0 ? withoutProto.slice(0, slashIdx) : withoutProto;
      var reqPath = slashIdx >= 0 ? withoutProto.slice(slashIdx + 1) : '';
      if (extId && reqHost && reqHost.toLowerCase() !== String(extId).toLowerCase()) {
        // Still map foreign-looking chrome-extension IDs within sandbox if path is present
        rel = reqPath;
      } else {
        rel = reqPath;
      }
    }

    // Strip leading ./ or / without touching query/hash
    while (/^(\.\/|\/)/.test(rel)) {
      rel = rel.replace(/^(\.\/|\/)+/, '');
    }

    if (!rel) {
      return cleanFolder ? new URL(cleanFolder + '/', rootHref).href : rootHref;
    }

    var targetPath;
    if (cleanFolder && (rel === cleanFolder || rel.indexOf(cleanFolder + '/') === 0)) {
      targetPath = rel;
    } else {
      targetPath = cleanFolder ? (cleanFolder + '/' + rel) : rel;
    }

    try {
      return new URL(targetPath, rootHref).href;
    } catch (err) {
      return './' + targetPath;
    }
  }

  function rewriteSrcsetValue(srcsetVal, folder, originHref, extId) {
    return String(srcsetVal || '')
      .split(',')
      .map(function (candidate) {
        var trimmed = candidate.trim();
        if (!trimmed) return '';
        var parts = trimmed.split(/\s+/);
        parts[0] = resolveExtAssetUrl(folder, parts[0], originHref, extId);
        return parts.join(' ');
      })
      .filter(Boolean)
      .join(', ');
  }

  function rewriteTagAttribute(tagHtml, attrName, folder, originHref, extId, isSrcset) {
    var re = new RegExp('(\\s' + attrName + '\\s*=\\s*)(?:"([^"]*)"|\'([^\']*)\'|([^\\s"\'=<>`]+))', 'i');
    return tagHtml.replace(re, function (_, prefix, dq, sq, uq) {
      var rawVal = dq !== undefined ? dq : (sq !== undefined ? sq : (uq !== undefined ? uq : ''));
      var quote = dq !== undefined ? '"' : (sq !== undefined ? "'" : '"');
      var rewritten = isSrcset
        ? rewriteSrcsetValue(rawVal, folder, originHref, extId)
        : resolveExtAssetUrl(folder, rawVal, originHref, extId);
      return prefix + quote + rewritten.replace(/"/g, '&quot;') + quote;
    });
  }

  function rewriteCssUrls(cssText, folder, originHref, extId) {
    return String(cssText || '').replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, function (full, quote, rawUrl) {
      var trimmed = String(rawUrl || '').trim();
      if (!trimmed || /^(#|data:|blob:|https?:|\/\/)/i.test(trimmed)) {
        return full;
      }
      var resolved = resolveExtAssetUrl(folder, trimmed, originHref, extId);
      var q = quote || '"';
      return 'url(' + q + resolved + q + ')';
    });
  }

  /**
   * Rewrites asset URLs in HTML tags (<script src>, <link href>, <img>, <source>,
   * <video>, <audio>, <embed>) and <style> url(...) while preserving inline <script>
   * code, HTML comments, and <a> tags untouched.
   */
  function rewriteExtensionAssetHtml(rawHtml, folder, originHref, extId) {
    var html = String(rawHtml || '');
    var tokens = Object.create(null);
    var tokenIdx = 0;

    function stash(value) {
      var key = '__WB_TOKEN_' + (tokenIdx++) + '_' + Math.random().toString(36).slice(2, 7) + '__';
      tokens[key] = value;
      return key;
    }

    // 1. Mask HTML comments
    html = html.replace(/<!--[\s\S]*?-->/g, function (comment) {
      return stash(comment);
    });

    // 2. Mask <script>...</script> blocks, rewriting ONLY src attribute on the opening tag
    html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, function (_, attrs, body) {
      var openTag = '<script' + attrs + '>';
      var rewrittenOpen = rewriteTagAttribute(openTag, 'src', folder, originHref, extId, false);
      return stash(rewrittenOpen + body + '<' + '/script>');
    });

    // 3. Rewrite url(...) inside <style>...</style> blocks
    html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, function (_, attrs, cssBody) {
      return '<style' + attrs + '>' + rewriteCssUrls(cssBody, folder, originHref, extId) + '<' + '/style>';
    });

    // 4. Rewrite asset attributes on <link>, <img>, <source>, <video>, <audio>, <embed> (skip <a>)
    html = html.replace(/<(link|img|source|video|audio|embed)\b[^>]*>/gi, function (tagHtml, tagName) {
      var tag = String(tagName || '').toLowerCase();
      var out = tagHtml;
      if (tag === 'link') {
        out = rewriteTagAttribute(out, 'href', folder, originHref, extId, false);
      } else if (tag === 'img' || tag === 'source') {
        out = rewriteTagAttribute(out, 'src', folder, originHref, extId, false);
        out = rewriteTagAttribute(out, 'srcset', folder, originHref, extId, true);
      } else if (tag === 'video') {
        out = rewriteTagAttribute(out, 'src', folder, originHref, extId, false);
        out = rewriteTagAttribute(out, 'poster', folder, originHref, extId, false);
      } else {
        out = rewriteTagAttribute(out, 'src', folder, originHref, extId, false);
      }
      return out;
    });

    // 5. Restore masked tokens safely
    var tokenKeys = Object.keys(tokens);
    for (var i = tokenKeys.length - 1; i >= 0; i--) {
      var k = tokenKeys[i];
      if (html.indexOf(k) !== -1) {
        html = html.split(k).join(tokens[k]);
      }
    }

    return html;
  }

  function buildCommonHistoryGuardCode() {
    return (
      'if(window.history){' +
        '["replaceState","pushState"].forEach(function(m){' +
          'if(typeof window.history[m]==="function"){' +
            'var orig=window.history[m];' +
            'window.history[m]=function(){' +
              'try{return orig.apply(window.history,arguments);}' +
              'catch(e){return undefined;}' +
            '};' +
          '}' +
        '});' +
      '}'
    );
  }

  function buildAssetErrorListenerCode(ctxVarExpr) {
    return (
      'window.addEventListener("error",function(e){' +
        'var t=e&&e.target;' +
        'if(!t||t===window||!t.tagName) return;' +
        'var tag=String(t.tagName).toUpperCase();' +
        'if(["SCRIPT","LINK","IMG","SOURCE","VIDEO","AUDIO","EMBED"].indexOf(tag)===-1) return;' +
        'var rawAttr=(t.getAttribute&&(t.getAttribute("src")||t.getAttribute("href")||t.getAttribute("poster")))||"";' +
        'var resolved=t.src||t.href||t.poster||rawAttr;' +
        'if(wb&&typeof wb.logAssetError==="function"){' +
          'wb.logAssetError(' + ctxVarExpr + ',tag,rawAttr,resolved);' +
        '}' +
      '},true);'
    );
  }

  function buildInjectedExtensionHtml(params) {
    var cfg = params || {};
    var rawHtml = String(cfg.rawHtml || '');
    var folder = String(cfg.folder || 'sample-ext');
    var contextType = String(cfg.contextType || 'popup');
    var bootGen = Number(cfg.bootGen || 0);
    var originHref = getRootOriginHref(cfg.originHref);
    var extId = String(cfg.extId || '');

    var cleanFolder = folder.trim().replace(/^\/+|\/+$/g, '');
    var baseHref = new URL('./' + cleanFolder + '/', originHref).href;
    var processedHtml = rewriteExtensionAssetHtml(rawHtml, cleanFolder, originHref, extId);

    var rawShim =
      '(function(){' +
        'var folder=' + JSON.stringify(cleanFolder) + ';' +
        'var ctx=' + JSON.stringify(contextType) + ';' +
        'var bootGen=' + JSON.stringify(bootGen) + ';' +
        'var wb=window.parent&&window.parent.__CHROME_WORKBENCH__;' +
        buildCommonHistoryGuardCode() +
        'if(wb){' +
          'wb.wrapContextWindow(window,folder,ctx,bootGen);' +
          'window.chrome=wb.createChromeApi(folder,ctx,window);' +
        '}' +
        buildAssetErrorListenerCode('ctx') +
        'var clickListeners=new WeakMap();' +
        'var replayingBtns=new WeakSet();' +
        'function markClickListener(target){' +
          'if(!target) return;' +
          'try{clickListeners.set(target,true);}catch(err){}' +
        '}' +
        'if(window.EventTarget&&EventTarget.prototype&&EventTarget.prototype.addEventListener){' +
          'var origAdd=EventTarget.prototype.addEventListener;' +
          'EventTarget.prototype.addEventListener=function(type,listener,options){' +
            'if(type==="click"&&typeof listener==="function"){markClickListener(this);}' +
            'return origAdd.apply(this,arguments);' +
          '};' +
        '}' +
        'function hasClickHandler(btn){' +
          'var cur=btn;' +
          'while(cur){' +
            'if(typeof cur.onclick==="function"||clickListeners.get(cur)) return true;' +
            'cur=cur.parentNode;' +
          '}' +
          'if(typeof document.onclick==="function"||clickListeners.get(document)||typeof window.onclick==="function"||clickListeners.get(window)) return true;' +
          'return false;' +
        '}' +
        'function schedulePopupClickReplay(btn){' +
          'if(!btn||replayingBtns.has(btn)||!btn.isConnected||btn.disabled) return;' +
          'var attempts=0;' +
          'var timer=window.setInterval(function(){' +
            'attempts++;' +
            'if(!btn.isConnected||btn.disabled){window.clearInterval(timer);return;}' +
            'if(hasClickHandler(btn)){' +
              'window.clearInterval(timer);' +
              'if(replayingBtns.has(btn)) return;' +
              'replayingBtns.add(btn);' +
              'try{HTMLElement.prototype.click.call(btn);}' +
              'finally{replayingBtns.delete(btn);}' +
            '}else if(attempts>=35){' +
              'window.clearInterval(timer);' +
            '}' +
          '},40);' +
        '}' +
        'if(window.URL&&typeof window.URL.revokeObjectURL==="function"){' +
          'var origRevoke=window.URL.revokeObjectURL;' +
          'window.URL.revokeObjectURL=function(url){' +
            'window.parent.setTimeout(function(){try{origRevoke.call(window.URL,url);}catch(e){}},2000);' +
          '};' +
        '}' +
        'if(window.HTMLInputElement&&HTMLInputElement.prototype.showPicker){' +
          'var origShowPicker=HTMLInputElement.prototype.showPicker;' +
          'HTMLInputElement.prototype.showPicker=function(){' +
            'if(this.type==="file"&&wb) wb.setFilePickerOpen(true);' +
            'return origShowPicker.apply(this,arguments);' +
          '};' +
        '}' +
        'window.open=function(url,target,features){' +
          'if(wb) return wb.openWindowFromIframe(url,features);' +
          'return null;' +
        '};' +
        'document.addEventListener("click",function(e){' +
          'if(wb) wb.dismissOverlays();' +
          'var inp=e.target&&e.target.closest?e.target.closest("input[type=file]"):null;' +
          'if(inp&&wb){wb.setFilePickerOpen(true);return;}' +
          'var lbl=e.target&&e.target.closest?e.target.closest("label[for]"):null;' +
          'if(lbl&&wb){' +
            'var targetId=lbl.getAttribute("for");' +
            'var targetInp=targetId?document.getElementById(targetId):null;' +
            'if(targetInp&&targetInp.type==="file"){wb.setFilePickerOpen(true);return;}' +
          '}' +
          'var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;' +
          'if(a){' +
            'if(a.hasAttribute("download")){' +
              'if(wb) wb.logDownloadAnchor(a.getAttribute("download"),a.getAttribute("href")||a.href);' +
              'return;' +
            '}' +
            'var href=a.getAttribute("href")||"";' +
            'if(wb&&wb.navigateRelative(href)){e.preventDefault();return;}' +
          '}' +
          'if(ctx==="popup"){' +
            'var btn=e.target&&e.target.closest?e.target.closest("button"):null;' +
            'if(btn&&!btn.disabled&&btn.isConnected&&!replayingBtns.has(btn)&&!hasClickHandler(btn)){' +
              'schedulePopupClickReplay(btn);' +
            '}' +
          '}' +
        '},true);' +
        'document.addEventListener("change",function(e){' +
          'if(e.target&&e.target.type==="file"&&wb) wb.setFilePickerOpen(false);' +
        '},true);' +
        'document.addEventListener("cancel",function(e){' +
          'if(e.target&&e.target.type==="file"&&wb) wb.setFilePickerOpen(false);' +
        '},true);' +
      '})();';

    var shimCode = escapeInlineScriptEnd(rawShim);
    var injectionTags =
      '<base href="' + escapeHtml(baseHref) + '">' +
      '<script>' + shimCode + '<' + '/script>';

    if (/<head[^>]*>/i.test(processedHtml)) {
      return processedHtml.replace(/<head([^>]*)>/i, '<head$1>' + injectionTags);
    }
    if (/<html[^>]*>/i.test(processedHtml)) {
      return processedHtml.replace(/<html([^>]*)>/i, '<html$1><head>' + injectionTags + '<' + '/head>');
    }
    return '<!doctype html><html><head>' + injectionTags + '<' + '/head><body>' + processedHtml + '<' + '/body><' + '/html>';
  }

  function buildTargetWebSrcdoc(params) {
    var cfg = params || {};
    var folder = String(cfg.folder || 'sample-ext').trim().replace(/^\/+|\/+$/g, '');
    var targetUrl = String(cfg.targetUrl || 'https://localhost/target-web');
    var matchedScripts = Array.isArray(cfg.matchedScripts) ? cfg.matchedScripts : [];
    var bootGen = Number(cfg.bootGen || 0);
    var originHref = getRootOriginHref(cfg.originHref);
    var extId = String(cfg.extId || '');

    var baseHref = new URL('./' + folder + '/', originHref).href;
    var shimCode = escapeInlineScriptEnd(
      '(function(){' +
        'var folder=' + JSON.stringify(folder) + ';' +
        'var bootGen=' + JSON.stringify(bootGen) + ';' +
        'var wb=window.parent&&window.parent.__CHROME_WORKBENCH__;' +
        buildCommonHistoryGuardCode() +
        'if(wb){' +
          'wb.wrapContextWindow(window,folder,"content",bootGen);' +
          'window.chrome=wb.createChromeApi(folder,"content",window);' +
        '}' +
        buildAssetErrorListenerCode('"content"') +
      '})();'
    );

    var cssFiles = [];
    var startScripts = [];
    var endScripts = [];
    var idleScripts = [];

    matchedScripts.forEach(function (cs) {
      (cs.css || []).forEach(function (f) { cssFiles.push(f); });
      (cs.js || []).forEach(function (f) {
        if (cs.runAt === 'document_start') startScripts.push(f);
        else if (cs.runAt === 'document_end') endScripts.push(f);
        else idleScripts.push(f);
      });
    });

    var cssLinks = cssFiles.map(function (href) {
      return '<link rel="stylesheet" href="' + escapeHtml(resolveExtAssetUrl(folder, href, originHref, extId)) + '">';
    }).join('');
    var startTags = startScripts.map(function (src) {
      return '<script src="' + escapeHtml(resolveExtAssetUrl(folder, src, originHref, extId)) + '"><' + '/script>';
    }).join('');
    var endTags = endScripts.map(function (src) {
      return '<script src="' + escapeHtml(resolveExtAssetUrl(folder, src, originHref, extId)) + '"><' + '/script>';
    }).join('');
    var idleTags = idleScripts.map(function (src) {
      return '<script src="' + escapeHtml(resolveExtAssetUrl(folder, src, originHref, extId)) + '" defer><' + '/script>';
    }).join('');

    var targetBootScript = escapeInlineScriptEnd(
      '(function(){' +
        'var wb=window.parent.__CHROME_WORKBENCH__;' +
        'var initial=wb.getTargetRows();' +
        'var rows=initial.rows;' +
        'var nextId=initial.nextRowId;' +
        'var tbody=document.getElementById("target-tbody");' +
        'var form=document.getElementById("target-form");' +
        'var inpName=document.getElementById("target-name");' +
        'var inpCat=document.getElementById("target-category");' +
        'var inpStatus=document.getElementById("target-status");' +
        'function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}' +
        'function render(flashId){' +
          'if(!rows.length){tbody.innerHTML="<tr><td colspan=\\"5\\" style=\\"text-align:center;color:#64748b;padding:20px;\\">Tabel target kosong.</td></tr>";return;}' +
          'tbody.innerHTML=rows.map(function(r,i){' +
            'var cls=r.status==="Aktif"?"st-ok":(r.status==="Draft"?"st-draft":"st-fill");' +
            'return "<tr"+(flashId===r.id?" class=\\"row-flash\\"":"")+"><td class=\\"col-num\\">"+(i+1)+"</td><td>"+esc(r.name)+"</td><td>"+esc(r.category)+"</td><td><span class=\\""+cls+"\\">"+esc(r.status)+"</span></td><td class=\\"col-act\\"><button type=\\"button\\" class=\\"sm\\" data-del=\\""+r.id+"\\">Hapus</button></td></tr>";' +
          '}).join("");' +
        '}' +
        'function syncParent(){wb.onTargetRowsChanged(rows,nextId);}' +
        'window.__TARGET_WEB_HIGHLIGHT__=function(){document.body.classList.add("is-flash");setTimeout(function(){document.body.classList.remove("is-flash");},600);};' +
        'window.__TARGET_WEB_INSERT__=function(nameVal,catVal,statusVal){' +
          'inpName.value=nameVal;inpCat.value=catVal;' +
          'if(["Aktif","Draft","Terisi"].indexOf(statusVal)>=0) inpStatus.value=statusVal;' +
          'var newId=nextId++;' +
          'rows.push({id:newId,name:nameVal,category:catVal,status:statusVal});' +
          'syncParent();render(newId);return newId;' +
        '};' +
        'window.__TARGET_WEB_HANDLE__=function(msg,ctx){' +
          'if(msg&&typeof msg==="object"){' +
            'var act=msg.action||msg.type;' +
            'if(act==="AUTOFILL_SAMPLE"||act==="AUTOFILL_FORM"){' +
              'var d=msg.data||msg.payload||{};' +
              'var id=window.__TARGET_WEB_INSERT__(String(d.nama||d.name||"Entri Otomatis"),String(d.kategori||d.category||"Autofill"),String(d.status||"Terisi"));' +
              'return {ok:true,handledBy:"target-web-fallback",insertedRowId:id,totalRows:rows.length};' +
            '}' +
            'if(act==="GET_PAGE_DATA"){return {ok:true,url:wb.getTargetRows().url,rows:rows.slice()};}' +
          '}' +
          'return {ok:true,receivedFrom:ctx,totalRows:rows.length,echo:msg};' +
        '};' +
        'form.addEventListener("submit",function(e){' +
          'e.preventDefault();' +
          'var n=inpName.value.trim(),c=inpCat.value.trim(),s=inpStatus.value;' +
          'if(!n||!c) return;' +
          'var id=nextId++;rows.push({id:id,name:n,category:c,status:s});' +
          'inpName.value="";inpCat.value="";syncParent();render(id);' +
        '});' +
        'tbody.addEventListener("click",function(e){' +
          'var b=e.target.closest("button[data-del]");if(!b) return;' +
          'var id=Number(b.getAttribute("data-del"));' +
          'rows=rows.filter(function(r){return r.id!==id;});' +
          'syncParent();render();' +
        '});' +
        'document.getElementById("target-reset-btn").addEventListener("click",function(){' +
          'rows=[{id:1,name:"Formulir Pendaftaran Mitra",category:"Onboarding",status:"Aktif"},{id:2,name:"Data Katalog Produk Q4",category:"Inventaris",status:"Draft"},{id:3,name:"Konfigurasi Webhook API",category:"Integrasi",status:"Aktif"}];' +
          'nextId=4;syncParent();render();' +
        '});' +
        'var nestedForm=document.getElementById("nested-form");' +
        'var nestedStatus=document.getElementById("nested-status");' +
        'nestedForm.addEventListener("submit",function(e){' +
          'e.preventDefault();' +
          'var comp=document.getElementById("nested-company").value.trim()||"Tim";' +
          'var role=document.getElementById("nested-role").value;' +
          'nestedStatus.textContent="Tersimpan: "+comp+" ("+role+")";' +
          'wb.logFromTarget("tabs","nested_form","Nested form disimpan",{company:comp,role:role});' +
        '});' +
        'var shadowHost=document.getElementById("shadow-host");' +
        'if(shadowHost&&shadowHost.attachShadow){' +
          'var sr=shadowHost.attachShadow({mode:"open"});' +
          'sr.innerHTML="<style>' +
            '.sh-box{border:1px dashed rgba(96,165,250,0.45);border-radius:8px;padding:12px;background:#0d121c;display:flex;flex-direction:column;gap:8px;}' +
            '.sh-row{display:flex;gap:8px;flex-wrap:wrap;}' +
            '.sh-inp,.sh-sel{height:34px;padding:0 10px;border-radius:6px;border:1px solid rgba(255,255,255,0.14);background:#0b1019;color:#f1f5f9;font-size:12.5px;flex:1;min-width:120px;}' +
            '.sh-btn{height:34px;padding:0 12px;border-radius:6px;border:1px solid #3b82f6;background:#2563eb;color:#fff;font-size:12.5px;font-weight:600;cursor:pointer;}' +
            '.sh-out{font-size:12px;color:#93c5fd;font-family:ui-monospace,Menlo,monospace;}' +
          '<' + '/style>' +
          '<div class=\\"sh-box\\">' +
            '<div class=\\"sh-row\\">' +
              '<input id=\\"shadow-input\\" class=\\"sh-inp\\" type=\\"text\\" placeholder=\\"Input di dalam Shadow Root\\" value=\\"Data Shadow DOM\\">' +
              '<select id=\\"shadow-mode\\" class=\\"sh-sel\\" aria-label=\\"Mode Shadow\\"><option value=\\"open\\">Open Mode</option><option value=\\"verified\\">Verified</option></select>' +
            '</div>' +
            '<div class=\\"sh-row\\" style=\\"align-items:center;justify-content:space-between;\\">' +
              '<button id=\\"shadow-action-btn\\" type=\\"button\\" class=\\"sh-btn\\">Uji Shadow Event</button>' +
              '<span id=\\"shadow-output\\" class=\\"sh-out\\">shadowRoot siap (mode: open)</span>' +
            '</div>' +
          '</div>";' +
          'sr.getElementById("shadow-action-btn").addEventListener("click",function(){' +
            'var v=sr.getElementById("shadow-input").value;' +
            'var m=sr.getElementById("shadow-mode").value;' +
            'sr.getElementById("shadow-output").textContent="Shadow Event: "+v+" ["+m+"]";' +
            'wb.logFromTarget("tabs","shadow_dom","Event dari #shadow-host.shadowRoot",{value:v,mode:m});' +
          '});' +
        '}' +
        'document.addEventListener("contextmenu",function(e){' +
          'e.preventDefault();' +
          'var sel=window.getSelection?String(window.getSelection()):"";' +
          'var isEditable=e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"||e.target.isContentEditable);' +
          'wb.handleTargetContextMenu(e.clientX,e.clientY,{pageUrl:wb.getTargetRows().url,selectionText:sel,editable:Boolean(isEditable)});' +
        '});' +
        'document.addEventListener("click",function(){wb.dismissOverlays();});' +
        'render();' +
      '})();'
    );

    return (
      '<!doctype html><html lang="id"><head><meta charset="UTF-8">' +
      '<base href="' + escapeHtml(baseHref) + '">' +
      '<title>Target Web Simulator</title>' +
      '<style>' +
        '*{box-sizing:border-box;}' +
        'body{margin:0;padding:24px 28px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;font-size:13.5px;line-height:1.5;background:#0b0f17;color:#f1f5f9;transition:background-color 220ms ease;}' +
        'body.is-flash{background-color:#10192b;}' +
        '.page-wrap{max-width:1040px;margin:0 auto;display:flex;flex-direction:column;gap:16px;}' +
        '.page-header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.08);}' +
        '.page-title{margin:0;font-size:18px;font-weight:700;letter-spacing:-0.01em;}' +
        '.page-url{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#94a3b8;}' +
        '.card{background:#111622;border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:18px 20px;}' +
        '.card-title{margin:0 0 10px 0;font-size:14px;font-weight:600;color:#e2e8f0;}' +
        '.form-grid{display:grid;grid-template-columns:minmax(160px,1.4fr) minmax(130px,1fr) minmax(110px,0.8fr) auto;gap:10px;margin-bottom:16px;}' +
        '.nested-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}' +
        '.nested-fieldset{border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:12px 14px;margin:0;background:#0d121c;}' +
        '.nested-fieldset legend{padding:0 6px;font-size:11.5px;color:#94a3b8;font-weight:600;}' +
        '.field-stack{display:flex;flex-direction:column;gap:8px;}' +
        '.field-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}' +
        'input,select,textarea{padding:0 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);background:#0b1019;color:#f1f5f9;font-size:13px;font-family:inherit;}' +
        'input,select{height:36px;}' +
        'textarea{padding:8px 12px;min-height:66px;resize:vertical;width:100%;}' +
        'input:focus,select:focus,textarea:focus{outline:2px solid #3b82f6;outline-offset:1px;}' +
        'button{height:36px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);background:#1b2234;color:#f1f5f9;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;}' +
        'button:hover{background:#242d42;}' +
        'button.primary{background:#3b82f6;border-color:#3b82f6;color:#fff;}' +
        'button.primary:hover{background:#2563eb;}' +
        'button.sm{height:28px;padding:0 10px;font-size:12px;border-radius:6px;}' +
        '.table-wrap{border:1px solid rgba(255,255,255,0.08);border-radius:8px;overflow:auto;background:#0d121c;}' +
        'table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;}' +
        'th{background:#161d2d;color:#94a3b8;font-weight:600;font-size:12px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,0.08);}' +
        'td{padding:9px 12px;border-bottom:1px solid rgba(255,255,255,0.06);vertical-align:middle;}' +
        'tbody tr:last-child td{border-bottom:none;}' +
        'tbody tr.row-flash{background:rgba(59,130,246,0.18);}' +
        '.col-num{width:48px;font-family:ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums;color:#64748b;}' +
        '.col-act{width:84px;text-align:right;}' +
        '.st-ok{color:#34d399;font-weight:500;} .st-draft{color:#fbbf24;font-weight:500;} .st-fill{color:#60a5fa;font-weight:500;}' +
        '.hint-bar{margin-top:14px;font-size:12px;color:#64748b;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;}' +
        '.status-note{font-size:12px;color:#94a3b8;font-family:ui-monospace,Menlo,monospace;}' +
        '@media(max-width:760px){.form-grid,.nested-grid{grid-template-columns:1fr;}}' +
      '<' + '/style>' +
      cssLinks +
      '<script>' + shimCode + '<' + '/script>' +
      startTags +
      '<' + '/head><body>' +
      '<div class="page-wrap">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">Simulasi Halaman Web Target</h1><div id="target-url-label" class="page-url">' + escapeHtml(targetUrl) + '</div></div>' +
          '<button id="target-reset-btn" type="button" class="sm">Reset Tabel Target</button>' +
        '</div>' +
        '<div class="card">' +
          '<form id="target-form" class="form-grid">' +
            '<input id="target-name" type="text" placeholder="Nama item / field target" required>' +
            '<input id="target-category" type="text" placeholder="Kategori (mis. Riset)" required>' +
            '<select id="target-status" aria-label="Status item"><option value="Aktif">Aktif</option><option value="Draft">Draft</option><option value="Terisi">Terisi</option></select>' +
            '<button type="submit" class="primary">Tambah Baris</button>' +
          '</form>' +
          '<div class="table-wrap"><table><thead><tr><th class="col-num">#</th><th>Nama Item / Input</th><th>Kategori</th><th>Status</th><th class="col-act">Aksi</th></tr></thead>' +
          '<tbody id="target-tbody"></tbody></table></div>' +
          '<div class="hint-bar"><span>Area ini mencocokkan URL Address Bar dengan content_scripts[].matches di manifest.json.</span><span>Klik kanan di mana saja untuk menguji chrome.contextMenus.</span></div>' +
        '</div>' +
        '<div class="nested-grid">' +
          '<div id="nested-profile-section" class="card">' +
            '<h2 class="card-title">Nested Form &amp; Multi-Level DOM</h2>' +
            '<form id="nested-form" class="field-stack">' +
              '<fieldset class="nested-fieldset">' +
                '<legend>Identitas Organisasi</legend>' +
                '<div class="field-stack">' +
                  '<input id="nested-company" type="text" placeholder="Nama Perusahaan / Tim" value="Studio Nusantara">' +
                  '<select id="nested-role" aria-label="Peran">' +
                    '<option value="Engineer">Engineer</option>' +
                    '<option value="QA Automation">QA Automation</option>' +
                    '<option value="Product Lead">Product Lead</option>' +
                  '</select>' +
                '</div>' +
              '</fieldset>' +
              '<fieldset class="nested-fieldset">' +
                '<legend>Catatan &amp; Konfirmasi</legend>' +
                '<div class="field-stack">' +
                  '<textarea id="nested-notes" placeholder="Catatan terstruktur untuk uji DOM traversal / scripting..."></textarea>' +
                  '<div class="field-row">' +
                    '<button id="nested-submit-btn" type="submit" class="sm primary">Simpan Profil Nested</button>' +
                    '<span id="nested-status" class="status-note">Menunggu aksi</span>' +
                  '</div>' +
                '</div>' +
              '</fieldset>' +
            '</form>' +
          '</div>' +
          '<div class="card">' +
            '<h2 class="card-title">Open Shadow DOM Sandbox (<code>#shadow-host</code>)</h2>' +
            '<div id="shadow-host"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<script>' + targetBootScript + '<' + '/script>' +
      endTags +
      idleTags +
      '<' + '/body><' + '/html>'
    );
  }

  function buildBackgroundWorkerSrcdoc(params) {
    var cfg = params || {};
    var folder = String(cfg.folder || 'sample-ext').trim().replace(/^\/+|\/+$/g, '');
    var swPath = String(cfg.swPath || 'background.js');
    var isModule = Boolean(cfg.isModule);
    var cacheBust = cfg.cacheBust || Date.now();
    var bootGen = Number(cfg.bootGen || 0);
    var originHref = getRootOriginHref(cfg.originHref);
    var extId = String(cfg.extId || '');

    var baseHref = new URL('./' + folder + '/', originHref).href;
    var resolvedSw = resolveExtAssetUrl(folder, swPath, originHref, extId);
    var sep = resolvedSw.indexOf('?') === -1 ? '?' : '&';
    var finalSwSrc = resolvedSw + sep + '_ts=' + encodeURIComponent(String(cacheBust));

    var shimCode = escapeInlineScriptEnd(
      '(function(){' +
        'var folder=' + JSON.stringify(folder) + ';' +
        'var bootGen=' + JSON.stringify(bootGen) + ';' +
        'var wb=window.parent&&window.parent.__CHROME_WORKBENCH__;' +
        buildCommonHistoryGuardCode() +
        'if(wb){' +
          'wb.wrapContextWindow(window,folder,"background",bootGen);' +
          'window.chrome=wb.createChromeApi(folder,"background",window);' +
        '}' +
        buildAssetErrorListenerCode('"background"') +
        'window.importScripts=function(){};' +
      '})();'
    );

    var scriptTag = isModule
      ? '<script type="module" src="' + escapeHtml(finalSwSrc) + '"><' + '/script>'
      : '<script src="' + escapeHtml(finalSwSrc) + '"><' + '/script>';

    return (
      '<!doctype html><html><head>' +
      '<base href="' + escapeHtml(baseHref) + '">' +
      '<script>' + shimCode + '<' + '/script>' +
      scriptTag +
      '<' + '/head><body><' + '/body><' + '/html>'
    );
  }

  function createNewTabMarkup() {
    return (
      '<div class="newtab-card">' +
        '<h2 class="newtab-title">Tab Baru</h2>' +
        '<p class="newtab-sub">Ketik URL web (https://...) di Address Bar atau pilih pintasan cepat di bawah.</p>' +
        '<form class="newtab-search-form">' +
          '<input type="text" class="newtab-search-input" placeholder="Masukkan URL (mis. https://example.com atau localhost/target-web)" spellcheck="false" />' +
          '<button type="submit" class="btn">Buka URL</button>' +
        '</form>' +
        '<div class="newtab-shortcuts">' +
          '<button type="button" class="newtab-shortcut-btn" data-nt-action="target">' +
            '<span class="newtab-shortcut-title">Target Web Simulator</span>' +
            '<span class="newtab-shortcut-url">https://localhost/target-web</span>' +
          '</button>' +
          '<button type="button" class="newtab-shortcut-btn" data-nt-action="options">' +
            '<span class="newtab-shortcut-title">Extension Options</span>' +
            '<span class="newtab-shortcut-url">chrome.runtime.openOptionsPage()</span>' +
          '</button>' +
          '<button type="button" class="newtab-shortcut-btn" data-nt-action="sidepanel">' +
            '<span class="newtab-shortcut-title">Buka Side Panel</span>' +
            '<span class="newtab-shortcut-url">chrome.sidePanel.open()</span>' +
          '</button>' +
          '<button type="button" class="newtab-shortcut-btn" data-nt-action="web" data-nt-url="https://example.com">' +
            '<span class="newtab-shortcut-title">Example.com</span>' +
            '<span class="newtab-shortcut-url">https://example.com</span>' +
          '</button>' +
        '</div>' +
      '</div>'
    );
  }

  global.__WORKBENCH_SIMS__ = {
    escapeHtml: escapeHtml,
    escapeInlineScriptEnd: escapeInlineScriptEnd,
    resolveExtAssetUrl: resolveExtAssetUrl,
    rewriteExtensionAssetHtml: rewriteExtensionAssetHtml,
    buildInjectedExtensionHtml: buildInjectedExtensionHtml,
    buildTargetWebSrcdoc: buildTargetWebSrcdoc,
    buildBackgroundWorkerSrcdoc: buildBackgroundWorkerSrcdoc,
    createNewTabMarkup: createNewTabMarkup
  };
})(window);
