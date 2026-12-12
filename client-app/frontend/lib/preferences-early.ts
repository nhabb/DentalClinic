/*
 * The part of the staff preferences the server-rendered root layout needs:
 * kept out of lib/preferences.ts, a client module, whose exports would reach
 * a server component as references rather than values.
 */

/** This browser's copy of the preferences (localStorage). */
export const PREFERENCES_KEY = "bs_prefs";

/**
 * Dresses a staff page (/admin, not its login) in the saved look before it
 * paints, so a dark page never flashes white. The staff app's layout takes
 * over once it runs (useStaffPreferences).
 */
export const EARLY_PREFERENCES_SCRIPT = `(function(){try{var l=location.pathname;if(l.indexOf('/admin')!==0||l.indexOf('/admin/login')===0)return;var p=JSON.parse(localStorage.getItem('${PREFERENCES_KEY}')||'{}');var h=document.documentElement;if(p.theme==='dark'||(p.theme==='system'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches))h.classList.add('dark');if(p.accent&&p.accent!=='blue')h.setAttribute('data-accent',p.accent);}catch(e){}})();`;
