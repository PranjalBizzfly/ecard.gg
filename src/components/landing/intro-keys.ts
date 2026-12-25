/** Shared by the /ecard server page (pre-paint script) and LandingIntro (client). */
export const LANDING_LOADED = "ecard-landing-loaded";
export const LANDING_MOTTO = "ecard-landing-motto-dismissed";

/** Runs before paint so a returning visitor never sees the once-a-session preloader flash. */
export const landingLoaderScript = `(function(){try{if(!sessionStorage.getItem("${LANDING_LOADED}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.landingLoader="on";}catch(e){}})();`;
