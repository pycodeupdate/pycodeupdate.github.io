const siteHeader = document.querySelector(".site-header");
const hero = document.querySelector(".hero");

if (siteHeader instanceof HTMLElement && hero instanceof HTMLElement) {
  const updateHeaderStyle = () => {
    const isScrolled = hero.getBoundingClientRect().bottom <= 0;
    siteHeader.classList.toggle("is-scrolled", isScrolled);

    if (!isScrolled) {
      siteHeader.classList.remove("is-on-dark");
      return;
    }

    const headerRect = siteHeader.getBoundingClientRect();
    const probeY = Math.min(window.innerHeight - 1, headerRect.top + headerRect.height / 2);
    const underHeader = document
      .elementsFromPoint(window.innerWidth / 2, probeY)
      .find((element) => !siteHeader.contains(element));
    let background = underHeader?.closest("main > section, footer") ?? document.body;

    while (background) {
      const channels = getComputedStyle(background).backgroundColor.match(/[\d.]+/g);
      if (channels && Number(channels[3] ?? 1) > 0) {
        const [red, green, blue] = channels.slice(0, 3).map(Number).map((value) => value / 255);
        const luminance = [red, green, blue]
          .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
          .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
        siteHeader.classList.toggle("is-on-dark", luminance < 0.4);
        return;
      }

      background = background.parentElement;
    }

    siteHeader.classList.remove("is-on-dark");
  };

  updateHeaderStyle();
  window.addEventListener("scroll", updateHeaderStyle, { passive: true });
  window.addEventListener("resize", updateHeaderStyle);
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const heroParallax = document.querySelector("[data-hero-parallax]");

if (heroParallax instanceof HTMLElement && hasFinePointer.matches) {
  const layers = [...heroParallax.querySelectorAll("[data-parallax-depth]")];
  let pointerX = 0;
  let pointerY = 0;
  let animationFrame = 0;

  const renderParallax = () => {
    animationFrame = 0;
    const motionScale = prefersReducedMotion.matches ? 0 : 1;

    for (const layer of layers) {
      const depth = Number(layer.dataset.parallaxDepth);
      layer.style.setProperty("--move-x", `${pointerX * depth * motionScale}px`);
      layer.style.setProperty("--move-y", `${pointerY * depth * motionScale}px`);
    }
  };

  const scheduleParallax = () => {
    if (!animationFrame) {
      animationFrame = requestAnimationFrame(renderParallax);
    }
  };

  heroParallax.addEventListener(
    "pointermove",
    (event) => {
      if (prefersReducedMotion.matches) {
        return;
      }

      const bounds = heroParallax.getBoundingClientRect();
      pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 14;
      pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 14;
      scheduleParallax();
    },
    { passive: true },
  );
  heroParallax.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
    scheduleParallax();
  });
  prefersReducedMotion.addEventListener("change", scheduleParallax);
}

const flowScene = document.querySelector("[data-flow-motion]");
const motionToggle = flowScene?.querySelector("[data-motion-toggle]");
const flowMotionViewport = window.matchMedia(
  "(min-width: 768px) and (hover: hover) and (pointer: fine)",
);

if (flowScene instanceof HTMLElement && motionToggle instanceof HTMLButtonElement) {
  const updateFlowMotion = () => {
    const canAnimate = !prefersReducedMotion.matches && flowMotionViewport.matches;
    flowScene.classList.toggle("is-motion-enabled", canAnimate);
    flowScene.classList.remove("is-motion-paused");
    motionToggle.setAttribute("aria-label", "Pause release path animation");
    motionToggle.setAttribute("aria-pressed", "false");
  };

  updateFlowMotion();
  prefersReducedMotion.addEventListener("change", updateFlowMotion);
  flowMotionViewport.addEventListener("change", updateFlowMotion);

  motionToggle.addEventListener("click", () => {
    const isPaused = flowScene.classList.toggle("is-motion-paused");
    motionToggle.setAttribute(
      "aria-label",
      isPaused ? "Play release path animation" : "Pause release path animation",
    );
    motionToggle.setAttribute("aria-pressed", String(isPaused));
  });
}

const starsWidget = document.querySelector("[data-stars-widget]");
const starsPill = starsWidget?.querySelector("[data-stars-pill]");
const starCount = starsPill?.querySelector("[data-star-count]");
const starDetailCount = starsWidget?.querySelector("[data-star-detail-count]");
const starDetailLabel = starsWidget?.querySelector("[data-star-detail-label]");

if (
  starsWidget instanceof HTMLElement &&
  starsPill instanceof HTMLAnchorElement &&
  starCount instanceof HTMLElement &&
  starDetailCount instanceof HTMLElement &&
  starDetailLabel instanceof HTMLElement
) {
  let fetchedStarCount = null;
  let countUpStarted = false;
  const numberFormat = new Intl.NumberFormat();

  const setPillCount = (count) => {
    starCount.textContent = numberFormat.format(count);
  };

  const setDetailCount = (count) => {
    starDetailCount.textContent = numberFormat.format(count);
  };

  const countUp = () => {
    if (fetchedStarCount === null || countUpStarted) {
      return;
    }

    countUpStarted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDetailCount(fetchedStarCount);
      return;
    }

    const startTime = performance.now();
    const duration = 800;
    const animateCount = (time) => {
      const progress = Math.min((time - startTime) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      setDetailCount(Math.floor(fetchedStarCount * easedProgress));

      if (progress < 1) {
        requestAnimationFrame(animateCount);
      } else {
        setDetailCount(fetchedStarCount);
      }
    };

    requestAnimationFrame(animateCount);
  };

  starsWidget.addEventListener("pointerenter", countUp);
  starsWidget.addEventListener("focusin", countUp);

  const loadStarCount = async () => {
    try {
      const response = await fetch(
        "https://cdn.jsdelivr.net/gh/pycodeupdate/pycodeupdate.github.io@main/site-data.json",
      );

      if (!response.ok) {
        throw new Error(`jsDelivr returned ${response.status} while loading site data.`);
      }

      const siteData = await response.json();
      if (
        typeof siteData !== "object" ||
        siteData === null ||
        !("stars" in siteData) ||
        typeof siteData.stars !== "number" ||
        !Number.isSafeInteger(siteData.stars) ||
        siteData.stars < 0
      ) {
        throw new Error("The site data contains an invalid repository star count.");
      }

      fetchedStarCount = siteData.stars;
      setPillCount(fetchedStarCount);
      setDetailCount(0);
      starDetailLabel.textContent = "GitHub stars";
      starsPill.setAttribute(
        "aria-label",
        `Star PyCodeUpdate on GitHub. ${numberFormat.format(fetchedStarCount)} stars.`,
      );

      if (starsWidget.matches(":hover") || starsWidget.contains(document.activeElement)) {
        countUp();
      }
    } catch (error) {
      fetchedStarCount = 0;
      setPillCount(fetchedStarCount);
      setDetailCount(fetchedStarCount);
      starDetailLabel.textContent = "GitHub stars";
      starsPill.setAttribute(
        "aria-label",
        `Star PyCodeUpdate on GitHub. ${numberFormat.format(fetchedStarCount)} stars.`,
      );
      console.error("Could not load the PyCodeUpdate star count.", error);
    }
  };

  void loadStarCount();
}
