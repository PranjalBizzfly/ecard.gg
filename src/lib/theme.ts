/** Runs before first paint. Light is the default; dark only when the visitor chose it. Prevents a light→dark flash. */
export const themeInitScript = `(function(){try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;
