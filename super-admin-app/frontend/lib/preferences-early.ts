/*
 * The part of the console's look the server-rendered root layout needs: kept
 * out of lib/preferences.ts, a client module, whose exports would reach a
 * server component as references rather than values. Same idea as the clinic
 * app's lib/preferences-early.ts.
 */

/** This browser's copy of the look (localStorage). */
export const PREFERENCES_KEY = "bs_prefs";

/**
 * Dresses every console page but the sign-in in the saved look before it
 * paints, so a dark page never flashes white. The console layout takes over
 * once it runs (useConsolePreferences).
 */
export const EARLY_PREFERENCES_SCRIPT = `(function(){try{if(location.pathname.indexOf('/login')===0)return;var p=JSON.parse(localStorage.getItem('${PREFERENCES_KEY}')||'{}');var h=document.documentElement;if(p.theme==='dark'||(p.theme==='system'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches))h.classList.add('dark');if(p.accent&&p.accent!=='blue')h.setAttribute('data-accent',p.accent);}catch(e){}})();`;
