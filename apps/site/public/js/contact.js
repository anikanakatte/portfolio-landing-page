// Enhances the contact form: inline errors, one submission at a time, and a clear result.
// Without JavaScript the form posts normally and the server answers with a page.
(function () {
  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');
  var limitText = document.getElementById('message-limit');
  var message = form.elements.message;
  var limit = Number(message.dataset.limit);
  var FAILED = 'I couldn’t receive your message. Please try again or reach me on LinkedIn.';
  var sending = false;
  form.noValidate = true;

  function count() {
    limitText.textContent = message.value.length.toLocaleString('en') + ' of ' + limit.toLocaleString('en') + ' characters';
  }
  message.addEventListener('input', count);
  count();

  function showErrors(errors) {
    var first = null;
    ['name', 'email', 'subject', 'message'].forEach(function (field) {
      var input = form.elements[field];
      var note = document.getElementById(field + '-error');
      note.textContent = errors[field] || '';
      note.hidden = !errors[field];
      if (errors[field]) {
        input.setAttribute('aria-invalid', 'true');
        first = first || input;
      } else input.removeAttribute('aria-invalid');
    });
    if (first) {
      status.textContent = 'Please check the highlighted fields.';
      first.focus();
    }
    return Boolean(first);
  }

  function validate(data) {
    var errors = {};
    if (!data.name) errors.name = 'Enter your name.';
    if (!data.email) errors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Enter an email address like name@example.com.';
    if (!data.message) errors.message = 'Enter a message.';
    else if (data.message.length > limit) errors.message = 'Keep the message to ' + limit.toLocaleString('en') + ' characters or fewer.';
    return errors;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (sending) return;
    var data = {};
    ['name', 'email', 'subject', 'message', 'website'].forEach(function (f) { data[f] = form.elements[f].value.trim(); });
    if (showErrors(validate(data))) return;

    sending = true;
    // aria-disabled rather than disabled, so keyboard focus isn't lost.
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Sending…';
    status.textContent = 'Sending…';
    var abort = new AbortController();
    var timer = setTimeout(function () { abort.abort(); }, 15000);

    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
      signal: abort.signal,
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (res.ok && body.ok === true) {
            form.reset();
            count();
            status.textContent = 'Thanks, your message has been received.';
          } else if (!(body.errors && showErrors(body.errors))) {
            status.textContent = res.status === 429
              ? 'That’s a few messages in a short time. Please wait a minute and try again.'
              : FAILED;
          }
        });
      })
      .catch(function () { status.textContent = FAILED; })
      .finally(function () {
        clearTimeout(timer);
        sending = false;
        button.removeAttribute('aria-disabled');
        button.textContent = 'Send message';
      });
  });
})();
