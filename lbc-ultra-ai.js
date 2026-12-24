// LBC Ultra AI chat widget for lbchub.site.
// Self-contained, no dependencies. Talks only to POST /api/chat on this
// origin; no API key ever reaches the browser.
(function () {
  if (window.__lbcUltraAiLoaded) return;
  window.__lbcUltraAiLoaded = true;
  var style = document.createElement('style');
  style.textContent = [
    '.lbc-ultra-btn{position:fixed;right:18px;bottom:18px;z-index:99999;background:#03130b;color:#39ff8e;border:1px solid #39ff8e;border-radius:999px;padding:12px 18px;font:600 14px/1 ui-monospace,Menlo,Consolas,monospace;cursor:pointer;box-shadow:0 0 18px rgba(57,255,142,.35)}',
    '.lbc-ultra-btn:hover{background:#062b18}',
    '.lbc-ultra-panel{position:fixed;right:18px;bottom:72px;z-index:99999;width:min(380px,calc(100vw - 36px));height:min(540px,calc(100vh - 110px));display:none;flex-direction:column;background:#020b06;color:#d7ffe6;border:1px solid #1f7a45;border-radius:14px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.65);font:14px/1.5 ui-monospace,Menlo,Consolas,monospace}',
    '.lbc-ultra-panel.open{display:flex}',
    '.lbc-ultra-head{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #134d2c;background:#03130b}',
    '.lbc-ultra-head b{color:#39ff8e;letter-spacing:.04em}',
    '.lbc-ultra-close{background:none;border:0;color:#8fd9ae;font-size:18px;cursor:pointer}',
    '.lbc-ultra-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}',
    '.lbc-ultra-msg{max-width:88%;padding:9px 12px;border-radius:10px;white-space:pre-wrap;word-break:break-word}',
    '.lbc-ultra-msg.user{align-self:flex-end;background:#0a3d22;color:#eafff2}',
    '.lbc-ultra-msg.ai{align-self:flex-start;background:#071a10;border:1px solid #134d2c}',
    '.lbc-ultra-msg.error{align-self:flex-start;background:#2b0d0d;border:1px solid #7a2b2b;color:#ffd7d7}',
    '.lbc-ultra-contact{padding:8px 14px;border-top:1px solid #134d2c;background:#03130b;font-size:12px}',
    '.lbc-ultra-contact a{color:#39ff8e}',
    '.lbc-ultra-form{display:flex;gap:8px;padding:12px;border-top:1px solid #134d2c;background:#03130b}',
    '.lbc-ultra-input{flex:1;background:#020b06;border:1px solid #1f7a45;border-radius:8px;color:#eafff2;padding:10px;font:inherit;resize:none}',
    '.lbc-ultra-send{background:#39ff8e;border:0;border-radius:8px;color:#02130a;font:700 14px ui-monospace,monospace;padding:0 16px;cursor:pointer}',
    '.lbc-ultra-send:disabled{opacity:.5;cursor:wait}',
  ].join('');
  document.head.appendChild(style);
  var btn = document.createElement('button');
  btn.className = 'lbc-ultra-btn';
  btn.type = 'button';
  btn.textContent = '⚡ LBC Ultra AI';
  var panel = document.createElement('div');
  panel.className = 'lbc-ultra-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'LBC Ultra AI chat');
  panel.innerHTML =
    '<div class="lbc-ultra-head"><b>LBC ULTRA AI</b>' +
    '<button class="lbc-ultra-close" type="button" aria-label="Close">×</button></div>' +
    '<div class="lbc-ultra-msgs"></div>' +
    '<div class="lbc-ultra-contact">Contact: <a href="mailto:Tarek@LBC.Network">Tarek@LBC.Network</a></div>' +
    '<form class="lbc-ultra-form">' +
    '<textarea class="lbc-ultra-input" rows="2" maxlength="4000" placeholder="Ask LBC Ultra AI…"></textarea>' +
    '<button class="lbc-ultra-send" type="submit">Send</button></form>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);
  var msgs = panel.querySelector('.lbc-ultra-msgs');
  var form = panel.querySelector('.lbc-ultra-form');
  var input = panel.querySelector('.lbc-ultra-input');
  var send = panel.querySelector('.lbc-ultra-send');
  var greeted = false;
  function add(text, kind) {
    var el = document.createElement('div');
    el.className = 'lbc-ultra-msg ' + kind;
    el.textContent = text;
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }
  btn.addEventListener('click', function () {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) {
      if (!greeted) {
        greeted = true;
        add('LBC Ultra AI online. Ask me about building, validating, or shipping in the LBC ecosystem.', 'ai');
      }
      input.focus();
    }
  });
  panel.querySelector('.lbc-ultra-close').addEventListener('click', function () {
    panel.classList.remove('open');
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || send.disabled) return;
    input.value = '';
    add(text, 'user');
    send.disabled = true;
    var pending = add('Thinking…', 'ai');
    fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ input: text, tier: 'fast' }),
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          return { status: r.status, data: data };
        });
      })
      .then(function (result) {
        pending.remove();
        if (result.data && result.data.ok && result.data.text) {
          add(result.data.text, 'ai');
        } else {
          add((result.data && result.data.error) || 'LBC Ultra AI could not reply (HTTP ' + result.status + '). Please try again.', 'error');
        }
      })
      .catch(function () {
        pending.remove();
        add('Network error — could not reach LBC Ultra AI. Please check your connection and try again.', 'error');
      })
      .finally(function () {
        send.disabled = false;
        input.focus();
      });
  });
})();
