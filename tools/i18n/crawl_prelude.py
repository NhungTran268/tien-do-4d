import json, atexit, re
from playwright.async_api._generated import Browser
STORE=set()
JS = r"""
(() => {
  const S = new Set(), A = ['placeholder','aria-label','title','alt'];
  const add = (v) => { if (v && v.trim() && v.trim().length < 2000) S.add(v.trim()); };
  const el = (e) => { for (const a of A) add(e.getAttribute && e.getAttribute(a)); };
  const walk = (r) => { if (r.nodeType === 3) { if (!r.parentElement || !/SCRIPT|STYLE/.test(r.parentElement.tagName)) add(r.nodeValue); return; } if (r.nodeType !== 1) return; el(r); const w = document.createTreeWalker(r, 5); for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) { if (!/SCRIPT|STYLE/.test(n.parentElement.tagName)) add(n.nodeValue); } else el(n); } };
  const go = () => { walk(document.documentElement); add(document.title); new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') add(m.target.nodeValue); else if (m.type === 'attributes') el(m.target); else m.addedNodes.forEach(walk); } add(document.title); }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: A }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  setInterval(() => { if (S.size && window.__rec) { window.__rec([...S]); S.clear(); } }, 300);
  addEventListener('pagehide', () => { if (S.size && window.__rec) window.__rec([...S]); });
})();
"""
_nc = Browser.new_context
async def new_context(self, *a, **k):
    ctx = await _nc(self, *a, **k)
    await ctx.expose_function('__rec', lambda arr: STORE.update(arr))
    await ctx.add_init_script(JS)
    return ctx
Browser.new_context = new_context
async def new_page(self, *a, **k):
    ctx = await self.new_context(*a, **k)
    return await ctx.new_page()
Browser.new_page = new_page
def _save():
    import os
    f='/tmp/i18n/seen.json'
    old=set(json.load(open(f))) if os.path.exists(f) else set()
    json.dump(sorted(old|STORE), open(f,'w'), ensure_ascii=False)
atexit.register(_save)
