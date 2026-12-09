/* "Email Sonali" contact form, sent through EmailJS. Links marked data-contact-form open it. */
(function () {
  var EMAILJS_SERVICE_ID = 'service_ilu1rc3';
  var EMAILJS_TEMPLATE_ID = 'template_a7zmplq';
  var EMAILJS_PUBLIC_KEY = 'Gsy3abI1EwWKJGTE8'; // EmailJS dashboard > Account > General > Public Key

  if (!EMAILJS_PUBLIC_KEY) return;

  var css = '' +
    '.cf-dlg{border:0;padding:0;border-radius:24px;width:min(560px,calc(100% - 32px));max-height:calc(100% - 32px);background:#F8F7F4;color:#121619;font-family:"Geist","Helvetica Neue",Arial,sans-serif;box-shadow:0 40px 90px -30px rgba(0,0,0,.55)}' +
    '.cf-dlg::backdrop{background:rgba(10,30,27,.6);backdrop-filter:blur(4px)}' +
    '.cf-in{padding:32px clamp(20px,5vw,40px) 36px;position:relative}' +
    '.cf-dlg h2{margin:0 0 .3rem;font-size:1.7rem;letter-spacing:-.03em;font-weight:650;line-height:1.15}' +
    '.cf-dlg .cf-sub{margin:0 0 1.4rem;color:#4F5755;font-size:.97rem;line-height:1.5}' +
    '.cf-x{position:absolute;top:16px;right:16px;width:40px;height:40px;border-radius:50%;border:0;background:#E6E2DA;color:#121619;cursor:pointer;font-size:1.3rem;line-height:1}' +
    '.cf-x:hover{background:#d9d4c9}' +
    '.cf-f{display:grid;gap:.9rem}' +
    '.cf-row{display:grid;grid-template-columns:1fr 1fr;gap:.9rem}' +
    '@media (max-width:520px){.cf-row{grid-template-columns:1fr}}' +
    '.cf-f label{display:grid;gap:.35rem;font-size:.85rem;font-weight:550;color:#121619}' +
    '.cf-f input,.cf-f textarea{font:inherit;font-size:1rem;font-weight:400;color:#121619;background:#fff;border:1px solid #E6E2DA;border-radius:12px;padding:.7rem .9rem;width:100%;box-sizing:border-box}' +
    '.cf-f textarea{min-height:120px;resize:vertical}' +
    '.cf-f input:focus,.cf-f textarea:focus{outline:2px solid #6CC6B1;outline-offset:1px;border-color:#6CC6B1}' +
    '.cf-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
    '.cf-go{justify-self:start;display:inline-flex;align-items:center;padding:.85rem 1.6rem;border-radius:99px;border:0;background:#121619;color:#fff;font:inherit;font-weight:550;cursor:pointer;margin-top:.3rem}' +
    '.cf-go:hover{background:#173A33}.cf-go[disabled]{opacity:.6;cursor:progress}' +
    '.cf-msg{margin:0;font-size:.95rem;min-height:1.4em}.cf-msg.err{color:#B3261E}.cf-msg.ok{color:#2C7A69}' +
    '.cf-done{display:none;text-align:left}.cf-dlg.sent .cf-f{display:none}.cf-dlg.sent .cf-done{display:block}' +
    '.cf-done p{color:#4F5755;margin:0 0 1.2rem}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var dlg = document.createElement('dialog');
  dlg.className = 'cf-dlg';
  dlg.setAttribute('aria-labelledby', 'cf-title');
  dlg.innerHTML =
    '<div class="cf-in">' +
      '<button type="button" class="cf-x" aria-label="Close">&times;</button>' +
      '<h2 id="cf-title">Email Sonali</h2>' +
      '<p class="cf-sub">Send a message and Sonali will reply by email.</p>' +
      '<form class="cf-f" novalidate>' +
        '<div class="cf-row">' +
          '<label>Your name<input name="name" autocomplete="name" required maxlength="100"></label>' +
          '<label>Your email<input name="email" type="email" autocomplete="email" required maxlength="150"></label>' +
        '</div>' +
        '<label>Your role and company<input name="role" placeholder="e.g. HR Manager, Acme Ltd" autocomplete="organization-title" maxlength="150"></label>' +
        '<label>Subject<input name="title" required maxlength="150" placeholder="e.g. Company Secretary opening"></label>' +
        '<label>Message<textarea name="message" required maxlength="3000"></textarea></label>' +
        '<label class="cf-hp" aria-hidden="true">Leave empty<input name="company_site" tabindex="-1" autocomplete="off"></label>' +
        '<p class="cf-msg" role="status" aria-live="polite"></p>' +
        '<button class="cf-go" type="submit">Send message</button>' +
      '</form>' +
      '<div class="cf-done" role="status">' +
        '<h2>Message sent</h2>' +
        '<p>Thank you. Sonali will get back to you at the email address you gave.</p>' +
        '<button type="button" class="cf-go cf-close">Close</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(dlg);

  var form = dlg.querySelector('form'), msg = dlg.querySelector('.cf-msg'), go = dlg.querySelector('.cf-go[type=submit]');
  var opener = null;

  function open(e, el) {
    if (typeof dlg.showModal !== 'function') return; // very old browser: follow the link to /contact/
    if (e) e.preventDefault();
    opener = e ? e.currentTarget : el;
    dlg.classList.remove('sent');
    msg.textContent = ''; msg.className = 'cf-msg';
    dlg.showModal();
    form.elements.name.focus();
  }
  function close() { dlg.close(); }
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  dlg.querySelector('.cf-x').addEventListener('click', close);
  dlg.querySelector('.cf-close').addEventListener('click', close);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    if (f.company_site.value) return; // bot
    var bad = ['name', 'email', 'title', 'message'].filter(function (k) { return !f[k].value.trim(); });
    if (bad.length || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) {
      msg.className = 'cf-msg err';
      msg.textContent = bad.length ? 'Please fill in your name, email, subject and message.' : 'Please enter a valid email address.';
      (f[bad[0]] || f.email).focus();
      return;
    }
    go.disabled = true; go.textContent = 'Sending…';
    msg.className = 'cf-msg'; msg.textContent = '';
    var params = {
      to_name: f.name.value.trim(),
      visitor_name: f.name.value.trim(),
      visitor_email: f.email.value.trim(),
      reply_to: f.email.value.trim(),
      role: f.role.value.trim() || 'Not given',
      title: f.title.value.trim(),
      message: f.message.value.trim(),
      page: location.href
    };
    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service_id: EMAILJS_SERVICE_ID, template_id: EMAILJS_TEMPLATE_ID, user_id: EMAILJS_PUBLIC_KEY, template_params: params })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      form.reset();
      dlg.classList.add('sent');
      dlg.querySelector('.cf-close').focus();
    }).catch(function () {
      msg.className = 'cf-msg err';
      msg.innerHTML = 'Sorry, the message could not be sent. Please try again in a moment, or message Sonali on <a href="https://www.linkedin.com/in/cssonaligupta/" rel="noopener" target="_blank">LinkedIn</a>.';
    }).then(function () {
      go.disabled = false; go.textContent = 'Send message';
    });
  });

  // Every contact link opens the form; without JavaScript they go to /contact/.
  document.querySelectorAll('a[data-contact-form]').forEach(function (a) { a.addEventListener('click', open); });

  // On the contact page the form pops up straight away.
  var auto = document.querySelector('[data-contact-autoopen]');
  if (auto) setTimeout(function () { open(null, auto); }, 400);
})();
