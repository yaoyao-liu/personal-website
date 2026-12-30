(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var disclosures = new Map();

  // Keep closing content inert until the animation finishes. Measure its natural
  // height each time, and start reversals from the currently rendered frame.
  function setDisclosure(element, open, options) {
    options = options || {};
    var previous = disclosures.get(element);
    element.inert = !open;
    if (previous && previous.open === open && !options.immediate) return;
    if (!previous && element.hidden === !open) return;

    var wasHidden = element.hidden;
    var currentHeight = wasHidden ? 0 : element.getBoundingClientRect().height;
    var currentStyle = wasHidden ? null : window.getComputedStyle(element);
    var opacity = wasHidden ? 0 : Number(currentStyle.opacity);
    var transform = wasHidden ? 'translateY(' + (options.offset || -4) + 'px)' : currentStyle.transform;
    var overflow = previous ? previous.overflow : element.style.overflow;
    if (previous) previous.animation.cancel();
    disclosures.delete(element);
    element.style.overflow = overflow;

    if (options.immediate || reducedMotion.matches || typeof element.animate !== 'function') {
      element.hidden = !open;
      return;
    }

    element.hidden = false;
    var from = { opacity: options.fade === false && wasHidden ? 1 : opacity };
    var to = { opacity: open ? 1 : 0 };
    if (options.height) {
      from.height = currentHeight + 'px';
      to.height = (open ? element.getBoundingClientRect().height : 0) + 'px';
      element.style.overflow = 'hidden';
    } else {
      from.transform = transform;
      to.transform = open ? 'translateY(0)' : 'translateY(' + (options.offset || -4) + 'px)';
    }

    var animation = element.animate([from, to], {
      duration: options.duration || 180,
      easing: options.easing || 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      fill: 'both'
    });
    var state = {
      animation: animation,
      overflow: overflow,
      open: open,
      finish: function () {
        if (disclosures.get(element) !== state) return;
        element.hidden = !open;
        element.style.overflow = overflow;
        disclosures.delete(element);
        animation.cancel();
      }
    };
    disclosures.set(element, state);
    animation.onfinish = state.finish;
  }

  reducedMotion.addEventListener('change', function () {
    if (reducedMotion.matches) {
      disclosures.forEach(function (state) { state.finish(); });
    }
  });

  var nav = document.querySelector('.topnav');
  if (nav) {
    var menu = nav.querySelector('#myLinks');
    var toggle = nav.querySelector('button.icon');
    var mobile = window.matchMedia('(max-width: 960px)');
    var hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    var dropdowns = nav.querySelectorAll('.dropdown');

    function setDropdown(dropdown, open, immediate) {
      dropdown.classList.toggle('open', open);
      dropdown.querySelector('.dropbtn').setAttribute('aria-expanded', String(open));
      setDisclosure(dropdown.querySelector('.dropdown-content'), open, {
        height: mobile.matches, immediate: immediate
      });
    }

    function closeDropdowns(immediate) {
      dropdowns.forEach(function (dropdown) { setDropdown(dropdown, false, immediate); });
    }

    function setMenu(open, immediate) {
      setDisclosure(menu, !mobile.matches || open, {
        height: mobile.matches, duration: 220, immediate: immediate || !mobile.matches
      });
      toggle.classList.toggle('active', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      if (!open) closeDropdowns(immediate);
    }

    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    dropdowns.forEach(function (dropdown) {
      var button = dropdown.querySelector('.dropbtn');
      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        dropdowns.forEach(function (other) {
          if (other !== dropdown) setDropdown(other, false);
        });
        setDropdown(dropdown, open);
      });
      button.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setDropdown(dropdown, true);
          var links = dropdown.querySelectorAll('.dropdown-content a');
          links[event.key === 'ArrowDown' ? 0 : links.length - 1].focus();
        }
      });
      dropdown.addEventListener('mouseenter', function () {
        if (!mobile.matches && hover.matches) setDropdown(dropdown, true);
      });
      dropdown.addEventListener('mouseleave', function () {
        if (!mobile.matches && hover.matches && !dropdown.contains(document.activeElement)) setDropdown(dropdown, false);
      });
      dropdown.addEventListener('focusout', function (event) {
        if (!dropdown.contains(event.relatedTarget)) setDropdown(dropdown, false);
      });
      dropdown.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
          event.preventDefault();
          event.stopPropagation();
          setDropdown(dropdown, false);
          button.focus();
        }
      });
    });

    nav.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobile.matches && toggle.getAttribute('aria-expanded') === 'true') {
        event.preventDefault();
        setMenu(false);
        toggle.focus();
      }
    });
    nav.addEventListener('focusout', function (event) {
      if (!nav.contains(event.relatedTarget)) setMenu(false);
    });
    document.addEventListener('click', function (event) {
      if (!nav.contains(event.target)) setMenu(false);
    });
    mobile.addEventListener('change', function () {
      // Move focus out of a menu that is about to be hidden on a narrow screen.
      if (mobile.matches && menu.contains(document.activeElement)) toggle.focus();
      setMenu(false, true);
    });
    setMenu(false, true);
    nav.classList.add('nav-ready');
  }

  var newsToggle = document.getElementById('news-toggle');
  if (newsToggle) {
    var archive = document.getElementById('newsmore');
    var newsAnimations = new Set();

    function clearNewsAnimations() {
      newsAnimations.forEach(function (animation) { animation.cancel(); });
      newsAnimations.clear();
    }

    function revealNewsItems() {
      if (reducedMotion.matches || typeof archive.animate !== 'function') return;
      // Animate only the first screenful; older items are ready as soon as the
      // reader scrolls, without a long cascade through the entire archive.
      Array.prototype.slice.call(archive.querySelectorAll('.news-list > li'), 0, 8).forEach(function (item, index) {
        var animation = item.animate([
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], {
          duration: 300,
          delay: index * 24,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards'
        });
        newsAnimations.add(animation);
        animation.onfinish = function () {
          newsAnimations.delete(animation);
          animation.cancel();
        };
      });
    }

    reducedMotion.addEventListener('change', function () {
      if (reducedMotion.matches) clearNewsAnimations();
    });

    newsToggle.addEventListener('click', function () {
      var open = newsToggle.getAttribute('aria-expanded') !== 'true';
      var freshReveal = open && archive.hidden;
      if (freshReveal) clearNewsAnimations();
      setDisclosure(archive, open, {
        height: true,
        fade: false,
        duration: open ? 420 : 190,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
      });
      if (freshReveal) revealNewsItems();
      newsToggle.setAttribute('aria-expanded', String(open));
      newsToggle.textContent = open ? 'Show less' : 'Show more';
    });
  }

  var backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    var scrollPending = false;
    function updateBackToTop(immediate) {
      setDisclosure(backToTop, window.scrollY > 320, {
        immediate: immediate, duration: 160, offset: 6
      });
    }
    window.addEventListener('scroll', function () {
      if (scrollPending) return;
      scrollPending = true;
      window.requestAnimationFrame(function () {
        scrollPending = false;
        updateBackToTop(false);
      });
    }, { passive: true });
    backToTop.addEventListener('click', function () {
      // Use one native scroll animation rather than repeatedly changing scrollTop.
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      var heading = document.querySelector('.hero h1, .simple-page h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
        heading.addEventListener('blur', function () { heading.removeAttribute('tabindex'); }, { once: true });
      }
    });
    updateBackToTop(true);
  }

  // Clicking the hero Email button also copies the address; the tooltip confirms it.
  document.addEventListener('click', function (event) {
    var pill = event.target.closest && event.target.closest('.hero-pill-tip');
    if (!pill || !navigator.clipboard || !navigator.clipboard.writeText) return;
    var address = pill.dataset.email || pill.dataset.tip;
    if (!pill.dataset.email) pill.dataset.email = address;
    navigator.clipboard.writeText(address).then(function () {
      pill.dataset.tip = 'Copied: ' + address;
      pill.classList.add('copied');
      clearTimeout(pill.copyTimer);
      pill.copyTimer = setTimeout(function () {
        pill.classList.remove('copied');
        pill.dataset.tip = address;
      }, 1800);
    }).catch(function () {});
  });

  // Long author lists are folded at build time (_includes/authors.html).
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('.author-toggle');
    if (!button) return;
    var author = button.parentNode;
    var open = button.getAttribute('aria-expanded') !== 'true';
    author.querySelector('.author-more').hidden = !open;
    author.querySelector('.author-ellipsis').hidden = open;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'show less' : '+' + button.dataset.count + ' more';
  });
})();
