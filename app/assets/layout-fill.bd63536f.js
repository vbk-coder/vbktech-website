(function () {
  'use strict';
  /* Step 14: layout fill only. Phone (<1101px) untouched.
     Laptop / big PC: content 1280 cap -> 1760, more grid columns,
     wider bottom nav, so side gaps fill instead of narrow centre. */
  var css = [
    '@media (min-width:1101px){',
    '  html body #mainApp,',
    '  html body[class*="vbk-dim-"] #mainApp{max-width:1760px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important}',
    '  html body #mainApp>main,html body #mainApp>section,html body #mainApp .vbk-page,',
    '  html body #simpleView,html body #advanceView{max-width:1760px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important}',
    '  html body #empTempAccessBanner,html body .vbk-cashier-banner{width:min(100% - 48px,1760px)!important;max-width:1760px!important;margin-left:auto!important;margin-right:auto!important}',
    '  html body #royalHomeDashboard{max-width:1600px!important;width:100%!important;margin-left:auto!important;margin-right:auto!important}',
    '  html body #officialPortalView>div.max-w-4xl,html body #customerAdminPortalView>div.max-w-4xl{max-width:1600px!important;width:min(100% - 48px,1600px)!important}',
    '  html body #royalBottomNav>div{max-width:1100px!important;width:min(100% - 32px,1100px)!important;margin-left:auto!important;margin-right:auto!important}',
    '  html body #mainApp #simpleProductGrid,html body #mainApp #simpleAllStocksList,',
    '  html body #mainApp #proStockList,html body #mainApp #proSuiteGridView,',
    '  html body #mainApp #fsStocksGridList,html body #mainApp #vbkWholesaleGrid,',
    '  html body #mainApp #dealersWholesaleGrid{grid-template-columns:repeat(5,minmax(0,1fr))!important}',
    '}',
    '@media (min-width:1440px){',
    '  html body #royalBottomNav>div{max-width:1280px!important;width:min(100% - 32px,1280px)!important}',
    '  html body #mainApp #simpleProductGrid,html body #mainApp #simpleAllStocksList,',
    '  html body #mainApp #proStockList,html body #mainApp #proSuiteGridView,',
    '  html body #mainApp #fsStocksGridList,html body #mainApp #vbkWholesaleGrid,',
    '  html body #mainApp #dealersWholesaleGrid{grid-template-columns:repeat(6,minmax(0,1fr))!important}',
    '}',
    '@media (min-width:1920px){',
    '  html body #mainApp #simpleProductGrid,html body #mainApp #simpleAllStocksList,',
    '  html body #mainApp #proStockList,html body #mainApp #proSuiteGridView,',
    '  html body #mainApp #fsStocksGridList,html body #mainApp #vbkWholesaleGrid,',
    '  html body #mainApp #dealersWholesaleGrid{grid-template-columns:repeat(7,minmax(0,1fr))!important}',
    '}'
  ].join('\n');
  function apply() {
    if (document.getElementById('vbk-layout-fill')) return;
    var s = document.createElement('style');
    s.id = 'vbk-layout-fill';
    s.textContent = css;
    (document.body || document.documentElement).appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
