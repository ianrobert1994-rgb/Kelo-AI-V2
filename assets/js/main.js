const revealItems = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.body.classList.add('motion-ready');
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => observer.observe(item));
}

const reviewCarousel = document.querySelector('[data-review-carousel]');

if (reviewCarousel) {
  const reviewTrack = reviewCarousel.querySelector('[data-review-track]');
  const reviewSlides = [...reviewTrack.querySelectorAll('.review-slide')];
  const reviewDots = [...reviewCarousel.querySelectorAll('[data-review-index]')];
  const currentReview = reviewCarousel.querySelector('[data-review-current]');
  const reviewRange = reviewCarousel.querySelector('[data-review-range]');
  const progressBar = reviewCarousel.querySelector('[data-review-progress]');
  const pauseButton = reviewCarousel.querySelector('[data-review-pause]');
  const pauseIcon = reviewCarousel.querySelector('[data-pause-icon]');
  const playIcon = reviewCarousel.querySelector('[data-play-icon]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout = window.matchMedia('(max-width: 640px)');
  const loopClone = reviewSlides[0].cloneNode(true);
  loopClone.classList.add('review-slide-clone');
  loopClone.setAttribute('aria-hidden', 'true');
  loopClone.setAttribute('aria-label', '');
  loopClone.inert = true;
  reviewTrack.append(loopClone);
  let visibleCount = mobileLayout.matches ? 1 : 2;
  let activeReview = 0;
  let timer;
  let userPaused = false;
  let pointerPaused = false;
  let focusPaused = false;

  if (reducedMotion.matches) pauseButton.hidden = true;

  const rotationPaused = () => userPaused || pointerPaused || focusPaused || document.hidden || reducedMotion.matches;

  const syncRotation = () => {
    window.clearInterval(timer);
    progressBar.style.animationPlayState = rotationPaused() ? 'paused' : 'running';
    if (!rotationPaused()) timer = window.setInterval(() => moveReview(1), 5000);
  };

  const showReview = (index) => {
    const normalizedIndex = (index + reviewSlides.length) % reviewSlides.length;
    activeReview = visibleCount === 2 ? Math.floor(normalizedIndex / 2) * 2 : normalizedIndex;
    const slideGap = parseFloat(getComputedStyle(reviewTrack).gap) || 0;
    const slideStep = reviewSlides[0].getBoundingClientRect().width + slideGap;
    reviewTrack.style.transform = `translateX(-${activeReview * slideStep}px)`;
    reviewSlides.forEach((slide, slideIndex) => {
      const isActive = slideIndex >= activeReview && slideIndex < activeReview + visibleCount;
      slide.setAttribute('aria-hidden', String(!isActive));
      slide.setAttribute('aria-label', `${slideIndex + 1} of ${reviewSlides.length}`);
    });
    reviewDots.forEach((dot, dotIndex) => {
      dot.hidden = visibleCount === 2 && dotIndex % 2 !== 0;
      dot.setAttribute('aria-label', visibleCount === 2 ? `Show reviews ${dotIndex + 1} and ${Math.min(dotIndex + 2, reviewSlides.length)}` : `Show review ${dotIndex + 1}`);
      if (dotIndex === activeReview) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    const firstNumber = String(activeReview + 1).padStart(2, '0');
    const secondNumber = String((activeReview + 1) % reviewSlides.length + 1).padStart(2, '0');
    currentReview.textContent = visibleCount === 2 ? `${firstNumber}–${secondNumber}` : firstNumber;
    reviewRange.textContent = `/ ${String(reviewSlides.length).padStart(2, '0')}`;
    progressBar.classList.remove('is-running');
    void progressBar.offsetWidth;
    progressBar.classList.add('is-running');
    syncRotation();
  };

  const moveReview = (direction) => {
    if (visibleCount === 1) {
      showReview((activeReview + direction + reviewSlides.length) % reviewSlides.length);
      return;
    }
    const groupStarts = Array.from({ length: Math.ceil(reviewSlides.length / 2) }, (_, index) => index * 2);
    const currentGroup = groupStarts.indexOf(activeReview);
    showReview(groupStarts[(currentGroup + direction + groupStarts.length) % groupStarts.length]);
  };

  reviewCarousel.querySelector('[data-review-prev]').addEventListener('click', () => moveReview(-1));
  reviewCarousel.querySelector('[data-review-next]').addEventListener('click', () => moveReview(1));
  reviewDots.forEach((dot) => dot.addEventListener('click', () => showReview(Number(dot.dataset.reviewIndex))));
  pauseButton.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseButton.setAttribute('aria-pressed', String(userPaused));
    pauseButton.setAttribute('aria-label', userPaused ? 'Resume automatic review rotation' : 'Pause automatic review rotation');
    pauseIcon.hidden = userPaused;
    playIcon.hidden = !userPaused;
    syncRotation();
  });

  reviewCarousel.addEventListener('pointerenter', () => { pointerPaused = true; syncRotation(); });
  reviewCarousel.addEventListener('pointerleave', () => { pointerPaused = false; syncRotation(); });
  reviewCarousel.addEventListener('focusin', () => { focusPaused = true; syncRotation(); });
  reviewCarousel.addEventListener('focusout', (event) => {
    if (!reviewCarousel.contains(event.relatedTarget)) {
      focusPaused = false;
      syncRotation();
    }
  });
  document.addEventListener('visibilitychange', syncRotation);
  mobileLayout.addEventListener('change', () => {
    visibleCount = mobileLayout.matches ? 1 : 2;
    showReview(activeReview);
  });

  showReview(0);
}
