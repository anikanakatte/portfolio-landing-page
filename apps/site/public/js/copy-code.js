// Adds a copy button above each code block. The button is useless without JavaScript, so it only exists with it.
document.querySelectorAll('.prose pre').forEach(function (pre) {
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy';
  button.textContent = 'Copy code';
  button.setAttribute('aria-live', 'polite');
  var reset;
  button.addEventListener('click', function () {
    var done = function (text) {
      button.textContent = text;
      clearTimeout(reset);
      reset = setTimeout(function () { button.textContent = 'Copy code'; }, 2500);
    };
    if (!navigator.clipboard) return done('Copying isn’t available');
    navigator.clipboard.writeText(pre.innerText).then(
      function () { done('Copied'); },
      function () { done('Couldn’t copy'); }
    );
  });
  pre.before(button);
});
