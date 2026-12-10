(function () {
  var body = document.body;
  var menuBtn = document.querySelector('[data-menu]');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      body.classList.toggle('menu-open');
    });
  }
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var confirmEl = target.closest('[data-confirm]');
    if (confirmEl) {
      var text = confirmEl.getAttribute('data-confirm') || '确定执行此操作？';
      if (!window.confirm(text)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    if (body.classList.contains('menu-open') && !target.closest('.sidebar') && !target.closest('[data-menu]')) {
      body.classList.remove('menu-open');
    }
  });
  var flashes = document.querySelectorAll('.flash');
  setTimeout(function () {
    flashes.forEach(function (el) {
      el.style.transition = 'opacity .3s ease';
      el.style.opacity = '0';
    });
  }, 5200);
  document.querySelectorAll('[data-preview]').forEach(function (input) {
    input.addEventListener('change', function () {
      var target = document.querySelector(input.getAttribute('data-preview'));
      if (!target || !input.files || !input.files[0]) return;
      var url = URL.createObjectURL(input.files[0]);
      target.src = url;
      target.style.display = 'block';
    });
  });
})();
