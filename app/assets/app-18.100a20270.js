
        (function () {
            'use strict';

            function esc(s) {
                return String(s == null ? '' : s)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            // 1. Sleek Miniature Animated B2B Live Product Train (L -> R, Engine in Front!)

            if (!document.getElementById('vbkTrain54Style')) {
                const st = document.createElement('style'); st.id = 'vbkTrain54Style';
                st.textContent = `
                .vbk-engine-flag{transform-box:fill-box;transform-origin:left center;animation:vbkFlagWave .55s ease-in-out infinite alternate}
                @keyframes vbkFlagWave{from{transform:rotate(-14deg)}to{transform:rotate(18deg)}}
                /* step36: train NAME clear-a engine kodi flag-la */
                .vsmart-train-loco{position:relative!important;overflow:visible!important}
                /* step37: medium neat flag on engine pole, gold name clear */
                .vbk-flag-name{position:absolute;left:33px;top:-13px;z-index:6;white-space:nowrap;
                  padding:2px 9px 2px 7px;border:1px solid #f59e0b;border-radius:2px 10px 10px 2px;
                  background:linear-gradient(100deg,#1c1005,#3a2503);color:#fcd34d;
                  font-size:10.5px;font-weight:900;letter-spacing:.3px;line-height:1.3;
                  text-shadow:0 1px 2px rgba(0,0,0,.9);box-shadow:0 2px 5px rgba(0,0,0,.45);
                  transform-origin:left center;pointer-events:none;
                  animation:vbkFlagNameWave .8s ease-in-out infinite alternate}
                @keyframes vbkFlagNameWave{from{transform:rotate(-2deg) skewY(-1.5deg)}to{transform:rotate(2.5deg) skewY(1.5deg)}}
                @media(max-width:640px){.vbk-flag-name{left:33px;top:-12px;font-size:9.5px;padding:1.5px 7px 1.5px 6px}}
                /* step40: railway STATION background + lighting letters.
                   Space allocation: top = station roof + hanging sign
                   board (lighting letters), middle = pillars/lamps/
                   platform wall, bottom = platform edge + track/train.
                   Neat alignment phone + Windows. */
                #b2bTrainWrapSimple,#b2bTrainWrapAdvance{position:relative!important;overflow:hidden!important;
                  padding:60px 0 16px!important;min-height:174px!important}
                @media(max-width:640px){#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:56px 0 14px!important;min-height:156px!important}}
                .vbk-light-board{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;
                  background:
                    linear-gradient(180deg,rgba(2,6,16,.25),rgba(2,6,16,0) 38%,rgba(0,0,0,.35) 78%,rgba(0,0,0,.55)),
                    linear-gradient(180deg,#1e293b 0,#16233d 34%,#0b1220 68%,#111827 100%)}
                /* station roof */
                .vbk-station-roof{position:absolute;left:0;right:0;top:0;height:16px;
                  background:repeating-linear-gradient(90deg,#334155 0 26px,#1e293b 26px 28px),linear-gradient(180deg,#475569,#1e293b);
                  border-bottom:3px solid rgba(245,208,118,.75);box-shadow:0 4px 10px rgba(0,0,0,.55)}
                /* pillars + wall panels */
                .vbk-station-pillars{position:absolute;left:0;right:0;top:16px;bottom:26px;opacity:.55;
                  background:repeating-linear-gradient(90deg,transparent 0 118px,rgba(148,163,184,.5) 118px 126px,rgba(30,41,59,.9) 126px 134px,transparent 134px 252px)}
                /* hanging lamps */
                .vbk-station-lamps{position:absolute;left:0;right:0;top:16px;height:22px;opacity:.9;
                  background-image:radial-gradient(circle at 50% 14px,rgba(254,240,138,.95) 0 3px,rgba(254,240,138,.28) 4px 10px,transparent 11px);
                  background-size:168px 22px;background-repeat:repeat-x}
                /* platform edge at bottom, train runs in front */
                .vbk-station-platform{position:absolute;left:0;right:0;bottom:0;height:26px;
                  background:linear-gradient(180deg,#facc15 0 3px,#475569 3px 6px,#1f2937 6px,#0b1220);
                  border-top:1px solid rgba(255,255,255,.35)}
                /* hanging station sign board with lighting letters */
                .vbk-station-sign{position:absolute;left:50%;top:19px;transform:translateX(-50%);
                  width:max-content;max-width:calc(100% - 16px);box-sizing:border-box;overflow:visible;padding:4px 14px 5px;border:2px solid var(--board-color,#fcd34d);border-radius:8px;
                  background:linear-gradient(180deg,#111827,#020617);box-shadow:0 0 16px rgba(252,211,77,.35),0 4px 10px rgba(0,0,0,.6);
                  text-align:center}
                .vbk-station-sign:before,.vbk-station-sign:after{content:'';position:absolute;top:-8px;width:3px;height:8px;background:#cbd5e1}
                .vbk-station-sign:before{left:18%}.vbk-station-sign:after{right:18%}
                .vbk-light-board .vbk-board-name{display:flex!important;flex-wrap:nowrap!important;justify-content:center;align-items:center;white-space:nowrap!important;word-break:keep-all!important;overflow-wrap:normal!important;font-weight:900;letter-spacing:2px;
                  font-size:clamp(15px,3.4vw,26px);line-height:1.15;color:var(--board-color,#fcd34d)}
                .vbk-light-board .vbk-board-name span{display:inline-block;flex:0 0 auto!important;white-space:nowrap!important;word-break:keep-all!important;animation:vbkBoardGlow 1.6s ease-in-out infinite alternate}
                @keyframes vbkBoardGlow{from{opacity:.6}to{opacity:1}}
                .vbk-light-board .vbk-board-name span{text-shadow:0 0 8px currentColor,0 0 18px currentColor}
                @media(max-width:640px){.vbk-station-sign{top:17px;padding:3px 10px 4px}
                  .vbk-light-board .vbk-board-name{letter-spacing:.5px;font-size:clamp(13px,4.2vw,18px)}
                  .vbk-station-pillars{background-size:180px 100%}}
                .vsmart-train-car{font-size:13px!important}
                .vsmart-train-car span{color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.8)}
                @media(max-width:640px){.vsmart-train-car{font-size:12px!important}}
                /* step31: train must RUN on laptop too — index CSS pauses
                   on :hover/:active (mouse resting on strip = frozen on
                   desktop) and kills animation under reduced-motion
                   (common Windows setting). Override both, keep duration
                   from JS (no shorthand here). */
                #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track,
                #b2bTrainWrapSimple:hover .b2b-train-track,#b2bTrainWrapAdvance:hover .b2b-train-track,
                #b2bTrainWrapSimple:active .b2b-train-track,#b2bTrainWrapAdvance:active .b2b-train-track{
                  animation-name:vbkB2bTrainL2R!important;animation-timing-function:linear!important;
                  animation-iteration-count:infinite!important;animation-play-state:running!important}
                @media (prefers-reduced-motion: reduce){
                  #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{
                    animation-name:vbkB2bTrainL2R!important;animation-play-state:running!important}}
                /* step41: engine+boxes neat like image, sign full inside */
                #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{position:relative;z-index:2;width:max-content!important;display:flex!important;align-items:flex-end!important;will-change:transform;backface-visibility:hidden;contain:layout style}
                .vsmart-train-unit{align-items:flex-end!important}
                .vsmart-train-loco{display:inline-flex!important;align-items:flex-end!important;margin:0 2px!important;animation:none!important}
                .vsmart-train-loco:before,.vsmart-train-loco:after{display:none!important}
                .vsmart-train-loco svg{width:124px!important;height:96px!important;display:block}
                .vbk-flag-name{left:74px!important;top:-6px!important;font-size:12px!important}
                .vsmart-train-car{transform:none!important;animation:none!important;height:64px!important;min-height:64px!important;align-items:center!important;gap:7px!important;padding:10px 15px!important;margin:0!important;white-space:nowrap!important;font-size:14px!important;box-shadow:0 4px 10px rgba(0,0,0,.4)!important}
                .vsmart-train-car:hover{transform:none!important}
                .vsmart-train-coupler{flex:0 0 12px!important;width:12px!important;height:6px!important;align-self:center!important;background:#f5d076!important;border-radius:2px}
                @media(max-width:640px){.vsmart-train-loco svg{width:108px!important;height:84px!important}.vbk-flag-name{left:64px!important;font-size:11px!important}.vsmart-train-car{height:58px!important;min-height:58px!important;padding:9px 12px!important;font-size:13px!important}}
                /* step46: train air-la parakudhu fix — wheels TRACK mela.
                   Root: unit align-items:center (boxes engine vida chinna,
                   centre aagi melaye ninnuchu), rail top-um track bottom-um
                   vera vera height. Ippo ore baseline: rail top = platform
                   top = wrapper padding-bottom = track bottom = wheel
                   bottom (engine SVG wheel-um box wheel-um). Engine body
                   height = box height (petti size-ku engine). */
                #b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:60px 0 18px!important;min-height:190px!important;box-sizing:border-box!important}
                .vbk-station-platform{height:18px!important}
                #b2bTrainWrapSimple .vsmart-train-rail,#b2bTrainWrapAdvance .vsmart-train-rail{position:absolute!important;left:0!important;right:0!important;bottom:10px!important;height:8px!important;z-index:2!important}
                #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{align-items:flex-end!important;padding:0!important}
                .vsmart-train-unit{align-items:flex-end!important}
                .vsmart-train-loco{align-self:flex-end!important;margin:0 2px!important;line-height:0!important}
                .vsmart-train-loco svg{width:140px!important;height:112px!important}
                .vbk-flag-name{left:84px!important;top:0!important}
                .vsmart-train-car{align-self:flex-end!important;height:58px!important;min-height:58px!important;margin:0 0 8px!important;overflow:visible!important}
                .vsmart-train-car::before,.vsmart-train-car::after{width:14px!important;height:14px!important;bottom:-8px!important;animation:none!important}
                .vsmart-train-car::before{left:12px!important}.vsmart-train-car::after{right:12px!important}
                .vsmart-train-coupler{align-self:flex-end!important;margin:0 0 34px!important}
                @media(max-width:640px){#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:56px 0 18px!important;min-height:172px!important}
                  .vsmart-train-loco svg{width:122px!important;height:98px!important}.vbk-flag-name{left:73px!important}
                  .vsmart-train-car{height:52px!important;min-height:52px!important;margin:0 0 7px!important;padding:8px 12px!important}
                  .vsmart-train-car::before,.vsmart-train-car::after{width:13px!important;height:13px!important;bottom:-7px!important}
                  .vsmart-train-coupler{margin:0 0 30px!important}}
                /* step47: train innum parakudhu + section romba perusu.
                   ROOT CAUSE: index body <style> blocks (car/loco bob
                   animation, rotateX, track align-items:center, loco svg
                   92x48, smoke emoji) come AFTER this script in document
                   order, so they beat the head-injected rules above on
                   ties — bob+tilt = flying look. Fix: ID-scoped rules
                   (higher specificity, body styles cannot override),
                   NO bob/tilt/shadow-lift, moderate section size cap.
                   Ore baseline: padding-bottom 14 = platform height 14
                   = rail top (bottom 6 + height 8) = wheel bottom
                   (engine SVG wheel + box wheels) — wheels track mela. */
                #b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:44px 0 14px!important;min-height:155px!important;max-height:162px!important;perspective:none!important;box-sizing:border-box!important}
                #b2bTrainWrapSimple .vbk-station-roof,#b2bTrainWrapAdvance .vbk-station-roof{height:12px!important}
                #b2bTrainWrapSimple .vbk-station-lamps,#b2bTrainWrapAdvance .vbk-station-lamps{top:12px!important}
                #b2bTrainWrapSimple .vbk-station-pillars,#b2bTrainWrapAdvance .vbk-station-pillars{top:12px!important;bottom:14px!important}
                #b2bTrainWrapSimple .vbk-station-platform,#b2bTrainWrapAdvance .vbk-station-platform{height:14px!important}
                #b2bTrainWrapSimple .vbk-station-sign,#b2bTrainWrapAdvance .vbk-station-sign{top:14px!important;padding:3px 12px 4px!important}
                #b2bTrainWrapSimple .vbk-board-name,#b2bTrainWrapAdvance .vbk-board-name{font-size:clamp(14px,3vw,22px)!important}
                #b2bTrainWrapSimple .vsmart-train-rail,#b2bTrainWrapAdvance .vsmart-train-rail{bottom:6px!important;height:8px!important}
                #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{align-items:flex-end!important;filter:none!important;transform-style:flat!important;padding:0!important}
                #b2bTrainWrapSimple .vsmart-train-unit,#b2bTrainWrapAdvance .vsmart-train-unit{align-items:flex-end!important}
                #b2bTrainWrapSimple .vsmart-train-loco,#b2bTrainWrapAdvance .vsmart-train-loco{align-self:flex-end!important;animation:none!important;transform:none!important;filter:none!important;margin:0 2px!important;line-height:0!important}
                #b2bTrainWrapSimple .vsmart-train-loco:before,#b2bTrainWrapAdvance .vsmart-train-loco:before,
                #b2bTrainWrapSimple .vsmart-train-loco:after,#b2bTrainWrapAdvance .vsmart-train-loco:after{display:none!important;content:none!important}
                #b2bTrainWrapSimple .vsmart-train-loco svg,#b2bTrainWrapAdvance .vsmart-train-loco svg{width:128px!important;height:97px!important;display:block!important}
                #b2bTrainWrapSimple .vbk-flag-name,#b2bTrainWrapAdvance .vbk-flag-name{left:78px!important;top:2px!important;font-size:11px!important}
                #b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{align-self:flex-end!important;animation:none!important;transform:none!important;height:46px!important;min-height:46px!important;margin:0 0 7px!important;padding:8px 13px!important;font-size:13px!important;overflow:visible!important}
                #b2bTrainWrapSimple .vsmart-train-car:hover,#b2bTrainWrapAdvance .vsmart-train-car:hover{transform:none!important}
                #b2bTrainWrapSimple .vsmart-train-car::before,#b2bTrainWrapAdvance .vsmart-train-car::before,
                #b2bTrainWrapSimple .vsmart-train-car::after,#b2bTrainWrapAdvance .vsmart-train-car::after{width:12px!important;height:12px!important;bottom:-7px!important;animation:none!important}
                #b2bTrainWrapSimple .vsmart-train-coupler,#b2bTrainWrapAdvance .vsmart-train-coupler{align-self:flex-end!important;margin:0 0 26px!important}
                @media(max-width:640px){
                  #b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:42px 0 14px!important;min-height:135px!important;max-height:142px!important}
                  #b2bTrainWrapSimple .vbk-station-sign,#b2bTrainWrapAdvance .vbk-station-sign{top:13px!important;padding:2px 10px 3px!important}
                  #b2bTrainWrapSimple .vbk-board-name,#b2bTrainWrapAdvance .vbk-board-name{font-size:clamp(12px,4vw,16px)!important}
                  #b2bTrainWrapSimple .vsmart-train-loco svg,#b2bTrainWrapAdvance .vsmart-train-loco svg{width:104px!important;height:79px!important}
                  #b2bTrainWrapSimple .vbk-flag-name,#b2bTrainWrapAdvance .vbk-flag-name{left:64px!important;top:2px!important;font-size:10px!important}
                  #b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{height:42px!important;min-height:42px!important;margin:0 0 6px!important;padding:7px 11px!important;font-size:12px!important}
                  #b2bTrainWrapSimple .vsmart-train-car::before,#b2bTrainWrapAdvance .vsmart-train-car::before,
                  #b2bTrainWrapSimple .vsmart-train-car::after,#b2bTrainWrapAdvance .vsmart-train-car::after{width:11px!important;height:11px!important;bottom:-6px!important}
                  #b2bTrainWrapSimple .vsmart-train-coupler,#b2bTrainWrapAdvance .vsmart-train-coupler{margin:0 0 23px!important}}
                /* step52: station LED + 3D feel, speed option, touch pause */
                #b2bTrainWrapSimple .vbk-station-sign,#b2bTrainWrapAdvance .vbk-station-sign{
                  background:radial-gradient(circle,rgba(252,211,77,.16) 1px,transparent 1.6px) 0 0/7px 7px,linear-gradient(180deg,#1a2438,#020617)!important;
                  border-radius:10px!important;transform:translateX(-50%) perspective(420px) rotateX(7deg)!important;
                  box-shadow:0 0 18px rgba(252,211,77,.45),0 6px 0 rgba(0,0,0,.55),0 12px 18px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.35)!important}
                #b2bTrainWrapSimple .vbk-board-name,#b2bTrainWrapAdvance .vbk-board-name{
                  font-family:'JetBrains Mono',ui-monospace,monospace!important;letter-spacing:1.5px!important}
                #b2bTrainWrapSimple .vbk-board-name span,#b2bTrainWrapAdvance .vbk-board-name span{
                  text-shadow:0 0 6px currentColor,0 0 14px currentColor,0 2px 0 rgba(0,0,0,.85)!important}
                #b2bTrainWrapSimple .vbk-station-roof,#b2bTrainWrapAdvance .vbk-station-roof{
                  background:radial-gradient(circle,rgba(254,240,138,.95) 1.6px,transparent 2.4px) 0 8px/26px 8px repeat-x,linear-gradient(180deg,#475569,#1e293b)!important;
                  box-shadow:0 6px 14px rgba(0,0,0,.65),inset 0 -2px 0 rgba(245,208,118,.8)!important}
                #b2bTrainWrapSimple .vbk-station-platform,#b2bTrainWrapAdvance .vbk-station-platform{
                  background:repeating-linear-gradient(90deg,rgba(0,0,0,.55) 0 10px,transparent 10px 34px),linear-gradient(180deg,#facc15 0 3px,#475569 3px 6px,#1f2937 6px,#0b1220)!important}
                #b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{
                  box-shadow:inset 0 2px 0 rgba(255,255,255,.35),inset 0 -8px 12px rgba(0,0,0,.45),0 8px 12px rgba(0,0,0,.5)!important}
                .vbk-train-speed{position:absolute;right:6px;bottom:18px;z-index:8;display:flex;gap:2px;
                  background:rgba(2,6,23,.82);border:1px solid rgba(245,208,118,.55);border-radius:999px;padding:2px}
                .vbk-train-speed button{border:0;border-radius:999px;padding:3px 8px;font-size:9.5px;font-weight:900;
                  background:transparent;color:#fde68a;cursor:pointer;touch-action:manipulation;min-height:24px}
                .vbk-train-speed button.on{background:linear-gradient(135deg,#f59e0b,#facc15);color:#1c1005}
                .vb-tile,.v2-board-tile{touch-action:manipulation!important;-webkit-tap-highlight-color:transparent;pointer-events:auto!important}
                /* step100: Windows train sticky fix — paint cost kammi.
                   Periya shadow/glow ovvoru frame-um repaint aana train
                   sticky-agi pogum. Desktop-la light shadow, board glow
                   ore layer, track GPU layer (visible track mattum JS-la
                   will-change). Look appadiye, movement smooth. */
                @media(min-width:1024px){
                  #b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{
                    box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 3px 6px rgba(0,0,0,.45)!important}
                  #b2bTrainWrapSimple .vbk-board-name span,#b2bTrainWrapAdvance .vbk-board-name span{
                    text-shadow:0 0 7px currentColor!important}
                  #b2bTrainWrapSimple .vbk-station-sign,#b2bTrainWrapAdvance .vbk-station-sign{
                    box-shadow:0 0 10px rgba(252,211,77,.35),0 4px 8px rgba(0,0,0,.55)!important}
                  #b2bTrainWrapSimple .vbk-station-roof,#b2bTrainWrapAdvance .vbk-station-roof{
                    box-shadow:inset 0 -2px 0 rgba(245,208,118,.8)!important}
                }
                #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{
                  transform:translate3d(0,0,0);backface-visibility:hidden}

`;
                document.head.appendChild(st);
            }
            /* step52: train speed option Slow/Normal/Fast (saved) */
            window.vbkTrainSpeedMode = (function(){ try { return localStorage.getItem('vbkTrainSpeed') || 'normal'; } catch(_){ return 'normal'; } })();
            window.vbkTrainSpeedPx = function(){ return window.vbkTrainSpeedMode==='slow' ? 70 : (window.vbkTrainSpeedMode==='fast' ? 260 : 140); };
            /* step100: tab return-la train loop resume (position jump illa) */
            if (!window.__vbkTrainVisResume) {
                window.__vbkTrainVisResume = true;
                document.addEventListener('visibilitychange', function () {
                    if (document.hidden) return;
                    document.querySelectorAll('.b2b-train-track').forEach(function (t) {
                        if (typeof t._vbkTrainStart === 'function') t._vbkTrainStart();
                    });
                });
            }
            window.vbkSetTrainSpeed = function(mode, ev){
                if (ev) { ev.stopPropagation(); }
                window.vbkTrainSpeedMode = mode;
                try { localStorage.setItem('vbkTrainSpeed', mode); } catch(_){}
                document.querySelectorAll('.vbk-train-speed button').forEach(b=>b.classList.toggle('on', b.dataset.speed===mode));
            };
            window.renderB2bLiveTrainTicker = function () {
                /* step95: hidden tab / post maarala-na full rebuild
                   (O(n^2) dedupe + car HTML) seyyadhu — Windows lag
                   root idhu dhaan. Movement rAF appadiye smooth. */
                if (document.hidden) return;
                const _qs = (window.b2bStore ? [b2bStore.vbkWholesalePosts, b2bStore.dealerWholesalePosts] : [])
                    .map(a => Array.isArray(a) ? a.length + ':' + a.reduce((h, x) => (h * 31 + String(x && x.id).length + Number(x && x.price || 0) + Number(x && (x.stockQty ?? x.stock_qty ?? x.qty) || 0)) >>> 0, 7) : '0').join('|');
                const _w0 = document.getElementById('b2bTrainWrapSimple'), _w1 = document.getElementById('b2bTrainWrapAdvance');
                const _widths = [_w0, _w1].map(w => w ? Math.round((w.getBoundingClientRect().width || 0) / 50) : 0).join('|');
                const _built = [_w0, _w1].some(w => { const t = w && w.querySelector('.b2b-train-track'); return t && t.children.length; });
                if (_built && window.__vbkTrainQuickSig === _qs + '|' + _widths) return;
                window.__vbkTrainQuickSig = _qs + '|' + _widths;
                const vbkPosts = (window.b2bStore && Array.isArray(b2bStore.vbkWholesalePosts)) ? b2bStore.vbkWholesalePosts : [];
                const dlrPosts = (window.b2bStore && Array.isArray(b2bStore.dealerWholesalePosts)) ? b2bStore.dealerWholesalePosts : [];
                const combined = [
                    ...vbkPosts.map(p => ({ ...p, _src: 'VBK Wholesale' })),
                    ...dlrPosts.map(p => ({ ...p, _src: 'Dealers Wholesale' }))
                ].sort((a, b) => Number(b.createdAt || b.ts || 0) - Number(a.createdAt || a.ts || 0))
                .filter((p,i,arr)=>{const k=String(p.id)+'|'+p._src; if(arr._seen1&&arr._seen1.has(k))return false; (arr._seen1=arr._seen1||new Set()).add(k); return true;})
                .filter(p=>!(typeof window.vbkB2bRemainingQty==='function' && window.vbkB2bRemainingQty(p,p._src)<=0))
                /* step76: yaru upload pannalum ellarukum theriyanum —
                   24 limit illa, load aana ella post-um train rotation-la
                   varum. Ore seller ore product thirumba post panna
                   repeat box varadhu (newest mattum). */
                .filter((p,i,arr)=>{const k=p._src+'|'+String(p.sellerId||'')+'|'+String(p.name||'').trim().toLowerCase()+'|'+Number(p.price||0)+'|'+String(p.unit||''); if(arr._seen2&&arr._seen2.has(k))return false; (arr._seen2=arr._seen2||new Set()).add(k); return true;});

                const wrappers = [
                    document.getElementById('b2bTrainWrapSimple'),
                    document.getElementById('b2bTrainWrapAdvance')
                ].filter(Boolean);
                if (!wrappers.length) return;

                /* step45: ovvoru train-kum adhodaya promo (post illana) */
                const _promoFor = [
                    { id:'promo-superfast', name:'Fresh Milk • Bread • Vegetables', _src:'Dealers Wholesale', _isPromo:true, _train:0 },
                    { id:'promo-express', name:'Sugar • Rice • Oil Fast Sales', _src:'Dealers Wholesale', _isPromo:true, _train:1 },
                    { id:'promo-wholesale', name:'VBK Wholesale Deals', _src:'VBK Wholesale', _isPromo:true, _train:2 },
                    { id:'promo-dealer', name:'Dealers Bulk Market', _src:'Dealers Wholesale', _isPromo:true, _train:3 },
                    { id:'promo-new', name:'New Stock Arrived', _src:'Dealers Wholesale', _isPromo:true, _train:4 }
                ];

                // Reverse order so cargo cars trail neatly behind the right-facing locomotive!
                const carHtmlFor = (p) => {
                    const price = Number(p.price || 0);
                    const unit = p.unit ? '/' + esc(p.unit) : '';
                    const moq = p.moq || p.minQty ? ` • Min ${esc(p.moq || p.minQty)}` : '';
                    const safeId = String(p.id || '').replace(/'/g, "\\'");
                    const safeSrc = String(p._src || 'VBK Wholesale').replace(/'/g, "\\'");
                    const tag = p._src === 'VBK Wholesale' ? '👑' : '🤝';
                    const _rem = (!p._isPromo && typeof window.vbkB2bRemainingLabel==='function') ? window.vbkB2bRemainingLabel(p,p._src) : '';
                    return `<button type="button" class="vsmart-train-car" title="Tap to open B2B order" onclick="${p._isPromo ? "if(typeof setAppMode==='function')setAppMode('advance');if(typeof setAdvanceTab==='function')setAdvanceTab('b2b');" : "jumpToB2BReorder('" + safeId + "', '" + safeSrc + "')"}"><span>${tag}</span><span class="text-white font-black">${esc(p.name)}</span>${p._isPromo ? '' : `<span class="text-emerald-300 font-black">₹${price.toLocaleString('en-IN')}</span>`}${_rem?`<span class="text-amber-200 text-[12px] font-black">${esc(_rem)}</span>`:''}</button><span class="vsmart-train-coupler"></span>`;
                };
                /* step45 rules: wholesale=admin train, dealer bulk=dealer train,
                   small qty category superfast/express/new arrival. App decides. */
                const _trainOf = (p) => (typeof window.vbkTrainIndexForPost === 'function')
                    ? window.vbkTrainIndexForPost(p, p._src)
                    : (p._src === 'VBK Wholesale' ? 2 : 3);
                const carsByTrain = [[],[],[],[],[]];
                combined.forEach(p => { carsByTrain[_trainOf(p)].push(carHtmlFor(p)); }); /* step76: newest first */
                _promoFor.forEach(p => { if (!carsByTrain[p._train].length) carsByTrain[p._train].push(carHtmlFor(p)); });

                /* 5 different train designs: each train own colour/look,
                   one train fully passes, then next train comes. */
                /* step39: 5 DIFFERENT train styles (like image) —
                   ovvoru train-kum vera engine SHAPE + colour + wagon
                   style, namma name lighting board-la:
                   1 red bullet superfast, 2 green classic express,
                   3 blue boxy wholesale freight, 4 violet modern metro
                   dealer, 5 black/gold luxury new arrival. */
                const trainDesigns = [
                    { body1:'#ef4444', body2:'#450a0a', trim:'#fde68a', wheel:'#f59e0b', carBg:'linear-gradient(110deg,#991b1b,#450a0a)', carBorder:'rgba(248,113,113,.95)', carStyle:'border-radius:4px 16px 16px 4px!important;border-style:solid!important', emblem:'⚡', name:'V SUPERFAST EXPRESS' },
                    { body1:'#059669', body2:'#022c22', trim:'#a7f3d0', wheel:'#34d399', carBg:'linear-gradient(110deg,#065f46,#022c22)', carBorder:'rgba(52,211,153,.95)', carStyle:'border-radius:14px!important;border-style:solid!important', emblem:'🔥', name:'VBK EXPRESS' },
                    { body1:'#2563eb', body2:'#0b1e4b', trim:'#7dd3fc', wheel:'#38bdf8', carBg:'repeating-linear-gradient(90deg,#1e3a8a 0 14px,#172f6e 14px 16px)', carBorder:'rgba(96,165,250,.95)', carStyle:'border-radius:3px!important;border-style:double!important;border-width:3px!important', emblem:'👑', name:'VBK WHOLESALE EXPRESS' },
                    { body1:'#8b5cf6', body2:'#2e1065', trim:'#f0abfc', wheel:'#e879f9', carBg:'linear-gradient(110deg,#581c87,#2e1065)', carBorder:'rgba(192,132,252,.95)', carStyle:'border-radius:18px 6px 18px 6px!important;border-style:solid!important', emblem:'🤝', name:'VBK DEALER EXPRESS' },
                    { body1:'#44403c', body2:'#000000', trim:'#fbbf24', wheel:'#f59e0b', carBg:'linear-gradient(110deg,#292524,#000000)', carBorder:'rgba(251,191,36,.95)', carStyle:'border-radius:10px!important;border-style:solid!important;box-shadow:inset 0 0 0 1px rgba(251,191,36,.55),0 0 10px rgba(251,191,36,.35)!important', emblem:'✨', name:'VBK NEW ARRIVAL EXPRESS' }
                ];
                /* step39: ovvoru train-kum VERA engine shape */
                const locoBody = (d, di) => {
                    const g = `url(#locoG${di})`, t = d.trim, w = d.wheel;
                    const wheels = (a,b,c,r=3) => [a,b,c].map(x=>`<circle cx="${x}" cy="20.5" r="${r}" fill="${w}" stroke="#0b0f1b" stroke-width="1"/><circle cx="${x}" cy="20.5" r="1.1" fill="#0b0f1b"/>`).join('');
                    const flag = `<rect x="30" y="-14" width="2.4" height="20" rx="1" fill="#f8fafc"/><circle cx="31.2" cy="-14.5" r="2" fill="${t}"/>`;
                    const smoke = `<circle class="vsmart-train-smoke" cx="36" cy="2" r="2.2" fill="${t}" fill-opacity="0.7"/><circle class="vsmart-train-smoke" style="animation-delay:0.8s" cx="33" cy="3" r="1.7" fill="${w}" fill-opacity="0.6"/>`;
                    const emblem = `<text x="16" y="17.5" font-size="8" text-anchor="middle">${d.emblem}</text>`;
                    const light = `<circle cx="43" cy="13" r="2.2" fill="#fef08a"/><polygon points="45,11 52,13 45,15" fill="#fef08a" fill-opacity="0.35"/>`;
                    if (di === 0) return flag + /* 1 SUPERFAST: red bullet, pointed aero nose, speed lines */
                        `<path d="M2 20 L2 10 Q2 6 8 5 L26 5 Q40 6 46 13 Q47 16 44 18 L40 20 Z" fill="${g}" stroke="${t}"/>` +
                        `<path d="M8 6 L24 6 Q33 7 38 11 L20 11 Q12 10 8 6Z" fill="#0f172a"/><path d="M11 7.5 L23 7.5 Q29 8 33 10 L18 10 Q13 9.5 11 7.5Z" fill="#7dd3fc"/>` +
                        `<path d="M3 14 L34 14" stroke="${t}" stroke-width="1.6"/><path d="M0 11 L7 11 M-1 16 L6 16" stroke="${t}" stroke-width="1.4" stroke-linecap="round"/>` +
                        emblem + light + wheels(11,22,33,2.8);
                    if (di === 1) return flag + smoke + /* 2 EXPRESS: green classic, round boiler + chimney */
                        `<rect x="2" y="9" width="36" height="11" rx="5.5" fill="${g}" stroke="${t}"/>` +
                        `<rect x="3" y="3" width="13" height="9" rx="2" fill="#0f172a" stroke="${t}"/><rect x="5.5" y="5.5" width="8" height="4" rx="1" fill="#38bdf8"/>` +
                        `<rect x="31" y="1" width="5" height="9" rx="1.5" fill="${w}"/><rect x="29.5" y="0" width="8" height="3" rx="1.5" fill="${t}"/>` +
                        `<polygon points="38,13 45,20 38,20" fill="${w}"/><path d="M4 15 L36 15" stroke="${t}" stroke-width="1.4"/>` +
                        emblem + light + wheels(10,21,32);
                    if (di === 2) return flag + /* 3 WHOLESALE: blue boxy freight, tall cab, container ribs */
                        `<rect x="2" y="7" width="38" height="13" rx="1.5" fill="${g}" stroke="${t}"/>` +
                        `<rect x="24" y="0" width="14" height="9" rx="1.5" fill="#0f172a" stroke="${t}"/><rect x="26.5" y="2.5" width="9" height="4.5" rx="1" fill="#7dd3fc"/>` +
                        [7,12,17].map(x=>`<path d="M${x} 8 L${x} 19" stroke="${t}" stroke-width="1.3" stroke-opacity="0.75"/>`).join('') +
                        `<rect x="40" y="11" width="5" height="9" fill="${w}"/><path d="M3 10.5 L39 10.5" stroke="${t}" stroke-width="1.2"/>` +
                        emblem + light + wheels(9,20,33,3.2);
                    if (di === 3) return flag + /* 4 DEALER: violet modern metro, rounded glass front */
                        `<path d="M3 20 L3 9 Q3 4 10 4 L30 4 Q42 4 45 12 Q46 17 42 20 Z" fill="${g}" stroke="${t}"/>` +
                        `<path d="M25 6 L32 6 Q40 7 42.5 12 L25 12 Z" fill="#0f172a"/><path d="M28 7.5 L33 7.5 Q38 8.5 40 11 L28 11Z" fill="#e879f9" fill-opacity="0.9"/>` +
                        [8,14,20].map(x=>`<rect x="${x}" y="7" width="4" height="5" rx="1.6" fill="#f0abfc" fill-opacity="0.9"/>`).join('') +
                        `<path d="M3 16 Q22 13 44 16" stroke="${t}" stroke-width="1.6" fill="none"/>` +
                        emblem + light + wheels(11,22,34,2.8);
                    return flag + smoke + /* 5 NEW ARRIVAL: black/gold luxury, dome + star */
                        `<path d="M2 20 L2 11 Q2 7 8 6 L28 6 Q40 7 45 13 Q46 17 42 20 Z" fill="${g}" stroke="${t}" stroke-width="1.4"/>` +
                        `<path d="M10 6 Q16 -2 22 6 Z" fill="${w}" stroke="${t}"/><circle cx="16" cy="1" r="1.8" fill="${t}"/>` +
                        `<rect x="5" y="9" width="11" height="5" rx="2.5" fill="#0f172a" stroke="${t}"/><rect x="7" y="10.5" width="7" height="2.4" rx="1.2" fill="#fde68a"/>` +
                        `<path d="M3 17.5 L43 17.5" stroke="${t}" stroke-width="1.8"/><path d="M34 8 l1.2 2.6 2.8.3 -2.1 1.9.6 2.8-2.5-1.5-2.5 1.5.6-2.8-2.1-1.9 2.8-.3Z" fill="${t}"/>` +
                        emblem + light + wheels(10,21,33);
                };
                const locoFor = (d, di) => `<span class="vsmart-train-loco" aria-hidden="true"><svg width="52" height="40" viewBox="0 -16 52 39.5" fill="none">${locoBody(d, di)}<defs><linearGradient id="locoG${di}" x1="2" y1="4" x2="40" y2="20" gradientUnits="userSpaceOnUse"><stop stop-color="${d.body1}"/><stop offset="1" stop-color="${d.body2}"/></linearGradient></defs></svg><span class="vbk-flag-name" style="border-color:${d.trim}">${d.emblem}</span></span>`;
                const carFor = (carHtml, d) => carHtml.replace('class="vsmart-train-car"',
                    'class="vsmart-train-car" style="display:inline-flex!important;background:' + d.carBg + '!important;border-color:' + d.carBorder + '!important;' + (d.carStyle||'') + '"')
;

                /* trainfix5: segment sized from the STRIP container width
                   (not viewport — desktop strip is ~500px centred, phone
                   strip ~full width). Segment must exceed strip width so
                   two engines can never show together, but only slightly,
                   so one engine is visible most of the cycle. Actual
                   rendered segment width is measured and cars adjusted
                   until it lands in (strip, strip*1.5]. */
                const _start = 0; /* stable: no per-minute rebuild/restart */
                const _baseSig = combined.map(p => p.id + ':' + p.price + ':' + (typeof window.vbkB2bRemainingQty==='function'?window.vbkB2bRemainingQty(p,p._src):'')).join('|') + '|train33-5box-rotate|' + _start;
                wrappers.forEach(w => {
                    w.classList.remove('hidden');
                    const track = w.querySelector('.b2b-train-track');
                    if (!track) return;
                    const stripW = Math.round(w.getBoundingClientRect().width || w.clientWidth || 0);
                    const _sig = _baseSig + '|' + Math.round(stripW / 50) * 50; /* rounded: tiny desktop width jitter must not rebuild/restart train */
                    if (track.dataset.v152Sig === _sig && track.children.length) return;
                    if (!stripW) return; /* hidden wrapper: size it when shown */
                    /* Gap between trains = FULL strip width of empty
                       track: one train crosses and leaves, the whole
                       track goes empty, only then the next train
                       (next of the 5 designs) enters. */
                    /* Short train only: engine + exactly 4 boxes, then
                       gap = strip width + 200px empty track, then the
                       next design. No wagon repeat to fill the strip,
                       so the track really goes empty between trains. */
                    const gapW = Math.round(stripW + 140); /* train full pass, then exactly 1s empty track (140px/s), then next train */
                    const cars = 5; /* step76: oru train-ku 5 boxes */
                    let _unitDesigns = [];
                    const build = () => {
                        const gap = '<span class="vsmart-train-gap" aria-hidden="true" style="flex:0 0 ' + gapW + 'px!important;width:' + gapW + 'px!important"></span>';
                        let seg = ''; _unitDesigns = [];
                        /* Each train is ONE atomic unit: wagons attached
                           behind its engine (engine front/right, L->R),
                           then a full-strip-width empty-track gap, then
                           the next train. So a train fully crosses, the
                           track is completely empty, and only then does
                           the next design enter. Units are never
                           split/reordered. */
                        /* step76: product rotate — round 1-la ovvoru
                           train-um first 5, round 2-la adutha 5, appadiye
                           loop-la mari mari varum. Ore product oru
                           round-layum repeat aagadhu, ella product-um
                           oru full loop-la theriyum. */
                        const _rounds = Math.max(1, ...carsByTrain.map(a => Math.ceil(a.length / cars)));
                        for (let _r = 0; _r < _rounds; _r++) {
                            trainDesigns.forEach((d, di) => {
                                const _mine = carsByTrain[di].slice(_r * cars, (_r + 1) * cars).slice().reverse();
                                if (!_mine.length) return;
                                let h = ''; _mine.forEach(c=>{ h += carFor(c, d); });
                                seg += '<span class="vsmart-train-unit" style="display:inline-flex!important;align-items:flex-end!important;flex:0 0 auto!important">'
                                    + h + locoFor(d, di) + gap + '</span>';
                                _unitDesigns.push(di);
                            });
                        }
                        track.innerHTML = seg + seg;
                        return track.getBoundingClientRect().width / 2;
                    };
                    const segW = build();
                    track.dataset.v152Sig = _sig;
                    /* step38: lighting board behind train (created once
                       per wrapper, name/glow synced to passing train) */
                    let board = w.querySelector('.vbk-light-board');
                    if (!board) {
                        board = document.createElement('div');
                        board.className = 'vbk-light-board'; board.setAttribute('aria-hidden', 'true');
                        w.insertBefore(board, track);
                    }
                    if (!board.querySelector('.vbk-station-sign')) {
                        board.innerHTML = '<div class="vbk-station-pillars"></div><div class="vbk-station-platform"></div>'
                            + '<div class="vbk-station-roof"></div><div class="vbk-station-lamps"></div>'
                            + '<div class="vbk-station-sign"><div class="vbk-board-name"></div></div>';
                    }
                    const boardName = board.querySelector('.vbk-board-name');
                    /* step52: speed option + touch hold = train nikum */
                    if (!w.querySelector('.vbk-train-speed')) {
                        const sp = document.createElement('div'); sp.className='vbk-train-speed';
                        sp.innerHTML = ['slow','normal','fast'].map(m=>'<button type="button" data-speed="'+m+'" class="'+(window.vbkTrainSpeedMode===m?'on':'')+'" onclick="window.vbkSetTrainSpeed(\''+m+'\',event)">'+(m==='slow'?'🐢 Slow':m==='fast'?'⚡ Fast':'▶ Normal')+'</button>').join('');
                        w.appendChild(sp);
                    }
                    if (!w._vbkTouchPause) {
                        w._vbkTouchPause = true;
                        const pause = (ev)=>{ if (ev.target.closest && ev.target.closest('.vbk-train-speed')) return; w.dataset.vbkPaused='1'; };
                        const resume = ()=>{ delete w.dataset.vbkPaused; };
                        w.addEventListener('pointerdown', pause);
                        w.addEventListener('pointerup', resume);
                        w.addEventListener('pointercancel', resume);
                        w.addEventListener('pointerleave', resume);
                    }
                    const unitStarts = []; let _acc = 0;
                    for (let i = 0; i < _unitDesigns.length; i++) {
                        const uw = track.children[i] ? track.children[i].getBoundingClientRect().width : segW / Math.max(1, _unitDesigns.length);
                        unitStarts.push({ start: _acc, width: uw, trainLen: Math.max(0, uw - gapW), design: _unitDesigns[i] }); _acc += uw;
                    }
                    let _boardIdx = -1;
                    const syncBoard = (x) => {
                        const winL = -x, winR = winL + stripW;
                        let best = -1, bestOverlap = 0;
                        for (let copy = 0; copy < 2; copy++) for (let i = 0; i < unitStarts.length; i++) {
                            const a = copy * segW + unitStarts[i].start, b = a + unitStarts[i].trainLen;
                            const ov = Math.min(b, winR) - Math.max(a, winL);
                            if (ov > bestOverlap) { bestOverlap = ov; best = i; }
                        }
                        if (best < 0) { /* empty track: board announces next train */
                            let nextStart = Infinity;
                            for (let copy = 0; copy < 2; copy++) for (let i = 0; i < unitStarts.length; i++) {
                                const a = copy * segW + unitStarts[i].start;
                                if (a >= winL && a < nextStart) { nextStart = a; best = i; }
                            }
                            if (best < 0) best = 0;
                        }
                        if (best === _boardIdx) return;
                        _boardIdx = best;
                        const d = trainDesigns[(unitStarts[best] && unitStarts[best].design) || 0];
                        board.style.setProperty('--board-color', d.trim);
                        boardName.innerHTML = Array.from(d.emblem + ' ' + d.name).map((ch, i) =>
                            ch === ' ' ? '<span>&nbsp;</span>' : '<span style="animation-delay:' + (i * 0.09).toFixed(2) + 's">' + ch + '</span>').join('');
                        /* step42: name ONE line, word never split (E/XPRESS
                           break vendam): start from estimate, then measure
                           real width and shrink font until full name fits
                           inside strip on phone + Windows. */
                        let _fs = Math.max(10, Math.min(26, Math.floor((stripW - 56) / ((d.name.length + 2) * 0.82))));
                        boardName.style.fontSize = _fs + 'px';
                        const _avail = stripW - 16 - 32; /* sign margins + padding/border */
                        while (_fs > 9 && boardName.scrollWidth > _avail) { _fs -= 0.5; boardName.style.fontSize = _fs + 'px'; }
                    };
                    /* step32: JS-driven movement (requestAnimationFrame).
                       CSS animation froze on laptop+mobile (hover pause,
                       reduced-motion, stale cached CSS) — do not rely on
                       it at all. Kill CSS animation, move transform in JS
                       at 140px/s, wrap at segW (track content duplicated,
                       so wrap is seamless). First train in view on load. */
                    track.style.setProperty('animation', 'none', 'important');
                    track.style.setProperty('transition', 'none', 'important');
                    if (track._vbkTrainRaf) cancelAnimationFrame(track._vbkTrainRaf);
                    track._vbkTrainRaf = 0;
                    /* step100: rebuild (post refresh) aana train position
                       reset aagi jump/sticky aachu. Pazhaya _x preserve
                       panni pudhu segW-kulla modulo — train angaye
                       continue aagum, jump illa. First load mattum
                       boxes in view. */
                    let _x = (typeof track._vbkTrainX === 'number' && segW > 0)
                        ? -((-track._vbkTrainX) % segW)
                        : -segW + 40;
                    if (_x > -40 && typeof track._vbkTrainX !== 'number') _x = -segW + 40;
                    let _last = 0, _visible = true, _boardAt = 0, _running = false;
                    const _step = (ts) => {
                        track._vbkTrainRaf = 0;
                        if (document.hidden || !_visible || !track.isConnected) { _running = false; _last = 0; track.style.willChange = 'auto'; return; }
                        track._vbkTrainRaf = requestAnimationFrame(_step);
                        if (!_last) { _last = ts; return; }
                        /* dt cap 50ms: frame drop aana train periya jump
                           adikadhu — sticky-agi pora feel varadhu. */
                        const dt = Math.min(50, ts - _last); _last = ts;
                        if (w.dataset.vbkPaused) return; /* touch hold: train nikum, release resume */
                        _x += window.vbkTrainSpeedPx() * dt / 1000;
                        if (_x >= 0) _x -= segW;
                        track._vbkTrainX = _x;
                        track.style.transform = 'translate3d(' + _x.toFixed(2) + 'px,0,0)';
                        if (ts - _boardAt > 400) { _boardAt = ts; syncBoard(_x); }
                    };
                    const _startLoop = () => {
                        if (_running || document.hidden || !_visible) return;
                        _running = true; _last = 0;
                        track.style.willChange = 'transform';
                        track._vbkTrainRaf = requestAnimationFrame(_step);
                    };
                    track._vbkTrainStart = _startLoop;
                    if (track._vbkTrainIo) track._vbkTrainIo.disconnect();
                    if ('IntersectionObserver' in window) {
                        /* step100: hidden wrapper (Simple/Advance rendu-la
                           onnu) rAF loop-e odadhu — Windows main thread
                           free, visible train smooth. Thirumba visible
                           aana loop resume, position appadiye. */
                        _visible = false;
                        track._vbkTrainIo = new IntersectionObserver(es => {
                            _visible = es[0].isIntersecting;
                            if (_visible) _startLoop();
                        });
                        track._vbkTrainIo.observe(w);
                    }
                    track.style.transform = 'translate3d(' + _x.toFixed(1) + 'px,0,0)';
                    syncBoard(_x);
                    _startLoop();
                });
            };

            // 2. Top Sales Today Strip + User Pin Picker
            window.renderTopSalesTodayStrip = function () {
                const host = document.getElementById('topSalesTodayChipsHost');
                const badge = document.getElementById('topSalesTodayCountBadge');
                if (!host || !window.currentUser) return;
                const prods = Array.isArray(currentUser.products) ? currentUser.products : [];
                const pinnedIds = Array.isArray(currentUser.pinnedTopSalesIds) ? currentUser.pinnedTopSalesIds.map(String) : [];

                const now = new Date(); now.setHours(0, 0, 0, 0);
                const todayMs = now.getTime();
                const soldMap = new Map();
                (currentUser.sales || []).forEach(s => {
                    const ts = typeof vbkGetSaleTs === 'function' ? vbkGetSaleTs(s) : (Number(s && s.ts) || 0);
                    if (ts < todayMs) return;
                    (s.items || []).forEach(it => {
                        const qty = Number(it.qty || 0);
                        if (!qty) return;
                        const pid = it.productId ? String(it.productId) : '';
                        const prod = prods.find(p => String(p.id) === pid || String(p.name || '').toLowerCase() === String(it.name || '').toLowerCase());
                        if (!prod) return;
                        const k = String(prod.id);
                        soldMap.set(k, (soldMap.get(k) || 0) + qty);
                    });
                });

                const selected = [];
                const seen = new Set();
                pinnedIds.forEach(id => {
                    const p = prods.find(x => String(x.id) === id);
                    if (p && !seen.has(id)) { seen.add(id); selected.push({ p, sold: soldMap.get(id) || 0, pinned: true }); }
                });
                [...soldMap.entries()].sort((a, b) => b[1] - a[1]).forEach(([id, sold]) => {
                    if (selected.length >= 12 || seen.has(id)) return;
                    const p = prods.find(x => String(x.id) === id);
                    if (p) { seen.add(id); selected.push({ p, sold, pinned: false }); }
                });

                if (!selected.length) {
                    prods.slice(0, 8).forEach(p => {
                        if (p && p.id != null) selected.push({ p, sold: 0, pinned: false });
                    });
                }
                if (badge) badge.textContent = selected.length ? `${selected.length} Live` : '0';
                if (!selected.length) {
                    host.innerHTML = `<div class="text-[11px] text-amber-100/80 font-semibold py-1">Add products in Stock Update or tap <b class="text-amber-300">＋ Pin Item</b> to light up your Top Sales Board!</div>`;
                    return;
                }
                host.innerHTML = selected.map(({ p, sold, pinned }) => {
                    const safeId = String(p.id).replace(/'/g, "\\'");
                    return `<button type="button" data-qb-add="${esc(p.id)}" onclick="window.v2QuickBoardAdd('${safeId}', this)" class="v2-board-tile shrink-0 text-left"><span class="v2-bt-top"><span>${pinned ? '📌' : '🔥'}</span><span class="v2-bt-name">${esc(p.name)}</span></span><span class="v2-bt-bot"><span class="v2-bt-price">₹${Number(p.sell || 0)}</span>${sold ? `<span class="v2-bt-sold">${sold} sold</span>` : ''}<span class="v2-bt-add">+ ADD</span></span></button>`;
                }).join('');
            };

            window.openPinTopSalesPicker = function () {
                if (!window.currentUser) return;
                let modal = document.getElementById('vsmartPinTopSalesModal');
                if (!modal) {
                    modal = document.createElement('div');
                    modal.id = 'vsmartPinTopSalesModal';
                    modal.className = 'fixed inset-0 z-[230] bg-slate-950/80 backdrop-blur-sm p-4 flex items-center justify-center';
                    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
                    document.body.appendChild(modal);
                }
                const renderList = (q = '') => {
                    const prods = window.vbkRankSearchResults((currentUser.products || []).filter(p => !q || String(p.name || '').toLowerCase().includes(q.trim().toLowerCase())), q);
                    const pinned = new Set((currentUser.pinnedTopSalesIds || []).map(String));
                    const host = document.getElementById('vsmartPinPickerList');
                    if (!host) return;
                    host.innerHTML = prods.length ? prods.map(p => {
                        const isPin = pinned.has(String(p.id));
                        const safeId = String(p.id).replace(/'/g, "\\'");
                        return `<button type="button" onclick="togglePinTopSalesItem('${safeId}')" class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${isPin ? 'bg-amber-50 border-amber-400 text-slate-950' : 'bg-white border-slate-200 text-slate-800'} text-left text-xs font-bold"><span>${isPin ? '📌' : '▫️'} ${esc(p.name)} <span class="text-emerald-700 font-black">₹${Number(p.sell || 0)}</span></span><span class="px-2 py-0.5 rounded-lg text-[10px] font-black ${isPin ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'}">${isPin ? 'Pinned' : 'Pin'}</span></button>`;
                    }).join('') : `<div class="text-center text-xs text-slate-400 py-4">No matching stock items.</div>`;
                };
                modal.innerHTML = `<div class="w-full max-w-md max-h-[82vh] bg-white rounded-3xl shadow-2xl p-4 flex flex-col gap-3">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <h3 class="font-black text-sm text-slate-900">📌 Pin Top Sales Today Items</h3>
                            <p class="text-[10.5px] text-slate-500">Pinned items stay above billing methods for 1-tap add.</p>
                        </div>
                        <button type="button" onclick="document.getElementById('vsmartPinTopSalesModal').remove()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-900 font-black text-xs">Done</button>
                    </div>
                    <input id="vsmartPinSearchInp" type="search" placeholder="Search stock item..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-amber-400" />
                    <div id="vsmartPinPickerList" class="overflow-y-auto space-y-1.5 pr-1 flex-1 max-h-[50vh]"></div>
                </div>`;
                const sInp = document.getElementById('vsmartPinSearchInp');
                if (sInp) sInp.addEventListener('input', () => renderList(sInp.value));
                renderList('');
            };

            window.togglePinTopSalesItem = function (pid) {
                if (!window.currentUser) return;
                const id = String(pid);
                const arr = Array.isArray(currentUser.pinnedTopSalesIds) ? currentUser.pinnedTopSalesIds.map(String) : [];
                const idx = arr.indexOf(id);
                if (idx >= 0) arr.splice(idx, 1); else arr.unshift(id);
                currentUser.pinnedTopSalesIds = arr;
                if (typeof saveUser === 'function') saveUser();
                window.renderTopSalesTodayStrip();
                const sInp = document.getElementById('vsmartPinSearchInp');
                if (sInp) sInp.dispatchEvent(new Event('input'));
            };

            // 3. B2B Market vs Your Stock — Rate Comparison & Discount Prompts
            window.renderSimB2bComparePanel = function () {
                const host = document.getElementById('simB2bCompareList');
                if (!host || !window.currentUser) return;
                const prods = Array.isArray(currentUser.products) ? currentUser.products : [];
                const allB2B = [
                    ...((window.b2bStore && b2bStore.vbkWholesalePosts) || []).map(p => ({ ...p, _src: 'VBK Wholesale' })),
                    ...((window.b2bStore && b2bStore.dealerWholesalePosts) || []).map(p => ({ ...p, _src: 'Dealers Wholesale' }))
                ];
                if (!allB2B.length || !prods.length) {
                    host.innerHTML = `<div class="col-span-full text-[11px] text-slate-400 py-3 text-center">When B2B wholesale deals match your stock items, live rate comparisons &amp; discounts appear here automatically.</div>`;
                    return;
                }
                const norm = (t) => (typeof tamilToLatin === 'function' ? tamilToLatin(String(t || '').toLowerCase()) : String(t || '').toLowerCase()).trim();
                const matches = [];
                prods.forEach(stk => {
                    const sName = norm(stk.name);
                    if (!sName) return;
                    const sWords = sName.split(/\s+/).filter(w => w.length >= 3);
                    const hit = allB2B.find(bp => {
                        const bName = norm(bp.name);
                        if (!bName) return false;
                        return bName.includes(sName) || sName.includes(bName) || sWords.some(w => bName.includes(w));
                    });
                    if (!hit) return;
                    const yourRate = Number(stk.buy || stk.sell || 0);
                    const sellRate = Number(stk.sell || 0);
                    const b2bRate = Number(hit.price || 0);
                    const diff = yourRate > 0 ? yourRate - b2bRate : sellRate - b2bRate;
                    const pct = yourRate > 0 && b2bRate > 0 ? Math.round((diff / yourRate) * 100) : 0;
                    matches.push({ stk, hit, yourRate, sellRate, b2bRate, diff, pct });
                });
                matches.sort((a, b) => b.diff - a.diff);
                if (!matches.length) {
                    host.innerHTML = `<div class="col-span-full text-[11px] text-slate-400 py-3 text-center">No exact stock-to-B2B matches yet. Browse B2B Market to discover wholesale items.</div>`;
                    return;
                }
                host.innerHTML = matches.slice(0, 8).map(m => {
                    const cheaper = m.diff > 0;
                    const safeId = String(m.hit.id || '').replace(/'/g, "\\'");
                    const safeSrc = String(m.hit._src || 'VBK Wholesale').replace(/'/g, "\\'");
                    return `<div class="rounded-2xl bg-white/[0.06] border ${cheaper ? 'border-emerald-400/45' : 'border-white/15'} p-3 flex flex-col justify-between gap-2">
                        <div class="flex items-start justify-between gap-2">
                            <div class="min-w-0">
                                <div class="font-black text-white text-xs truncate">${esc(m.stk.name)}</div>
                                <div class="text-[10px] text-slate-300 truncate">B2B: ${esc(m.hit.name)} (${esc(m.hit._src)})</div>
                            </div>
                            <span class="px-2 py-0.5 rounded-full text-[12px] font-black shrink-0 ${cheaper ? 'bg-emerald-400 text-slate-950' : 'bg-amber-300/20 text-amber-200'}">${cheaper ? `Save ${m.pct > 0 ? m.pct + '%' : '₹' + Math.round(m.diff)}` : 'Match'}</span>
                        </div>
                        <div class="flex items-center justify-between text-[10.5px]">
                            <span class="text-slate-300">Your ${m.stk.buy ? 'Buy' : 'Sell'}: <b class="text-white">₹${m.yourRate}</b></span>
                            <span class="text-emerald-300 font-black">B2B: ₹${m.b2bRate}</span>
                            <button type="button" onclick="jumpToB2BReorder('${safeId}', '${safeSrc}')" class="px-2.5 py-1 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-[10px]">Order Deal →</button>
                        </div>
                    </div>`;
                }).join('');
            };

            // 4. Advance Mode -> OWNER MONEY SAVER & GODOWN CONTROL ROOM (Distinct from Smart Photo Shelf!)
            window.advOwnerToolMode = 'all';
            const auditDraft = {};
            window.setAdvOwnerTool = function (tool) {
                window.advOwnerToolMode = tool || 'all';
                document.querySelectorAll('#advOwnerToolTabs button[data-advtool]').forEach(btn => {
                    const active = btn.dataset.advtool === window.advOwnerToolMode;
                    btn.className = active
                        ? 'px-2 py-2 rounded-xl bg-slate-900 text-amber-200 border border-amber-300/60 shadow-sm ring-2 ring-amber-300/40'
                        : 'px-2 py-2 rounded-xl bg-white/90 text-slate-800 border border-slate-200 hover:bg-slate-100';
                });
                window.renderProStocks();
            };
            window.advAdjustStock = function (pid, delta) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                p.stock = Math.max(0, Number((Number(p.stock || 0) + Number(delta || 0)).toFixed(3)));
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
            };
            window.advQuickEditRate = function (pid, field) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                const lbl = field === 'buy' ? 'Buy Cost' : 'Selling Rate';
                const val = prompt(`Update ${lbl} for ${p.name} (₹)`, String(p[field] || 0));
                if (val === null) return;
                const n = Number(val);
                if (!Number.isFinite(n) || n < 0) return alert('Enter a valid amount.');
                p[field] = n;
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
            };
            window.advApplyExpiryOffer = function (pid, pct) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                const cur = Number(p.sell || 0);
                p.sell = Math.max(1, Math.round(cur * (1 - pct / 100)));
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
                alert(`✅ Applied -${pct}% offer on ${p.name}! New rate: ₹${p.sell}`);
            };
            window.advSetAuditVal = function (pid, val) {
                auditDraft[String(pid)] = val;
            };
            window.advApplyAuditAll = function () {
                if (!window.currentUser) return;
                let changed = 0;
                Object.entries(auditDraft).forEach(([pid, val]) => {
                    if (val === '' || val === null || val === undefined) return;
                    const n = Number(val);
                    if (!Number.isFinite(n) || n < 0) return;
                    const p = (currentUser.products || []).find(x => String(x.id) === pid);
                    if (p && Number(p.stock) !== n) { p.stock = n; changed++; }
                });
                Object.keys(auditDraft).forEach(k => delete auditDraft[k]);
                if (changed) {
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    alert(`✅ Stock audit updated ${changed} product(s)!`);
                } else {
                    alert('Enter real counted quantities first.');
                }
            };
            function buildAutoOrderRows() {
                const prods = (window.currentUser && currentUser.products) || [];
                const sales = (window.currentUser && currentUser.sales) || [];
                const cutoff30 = Date.now() - 30 * 86400000;
                const sold30 = new Map();
                sales.forEach(s => {
                    const ts = typeof vbkGetSaleTs === 'function' ? vbkGetSaleTs(s) : 0;
                    if (ts < cutoff30) return;
                    (s.items || []).forEach(it => {
                        const k = it.productId ? String(it.productId) : String(it.name || '').toLowerCase();
                        sold30.set(k, (sold30.get(k) || 0) + Number(it.qty || 0));
                    });
                });
                return prods.filter(p => Number(p.stock || 0) < 10).map(p => {
                    const s = sold30.get(String(p.id)) || sold30.get(String(p.name || '').toLowerCase()) || 0;
                    const daily = s / 30;
                    const recQty = Math.max(10, Math.ceil(daily * 7) - Math.max(0, Number(p.stock || 0)), 10 - Math.max(0, Number(p.stock || 0)));
                    return { p, daily, recQty, estCost: Math.round(recQty * Number(p.buy || p.sell || 0)) };
                });
            }
            window.advShareDealerOrderWa = function () {
                const rows = buildAutoOrderRows();
                if (!rows.length) return alert('No low/empty stock items to order!');
                const shop = (window.currentUser && currentUser.shopName) || 'VSmart Store';
                const txt = `📦 *Purchase Order — ${shop}*\n` + rows.map(r => `• ${r.p.name}: Need ${r.recQty} ${r.p.unit || 'pc'} (Now: ${r.p.stock})`).join('\n') + `\n\nEst. Cost: ₹${rows.reduce((a, r) => a + r.estCost, 0).toLocaleString('en-IN')}`;
                window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
            };
            window.advExportDealerOrderCsv = function () {
                const rows = buildAutoOrderRows();
                if (!rows.length) return alert('No low/empty stock items to export!');
                const csv = 'Item,Current Stock,Recommended Order Qty,Est Buy Cost\n' + rows.map(r => `"${String(r.p.name || '').replace(/"/g, '""')}",${r.p.stock},${r.recQty},${r.estCost}`).join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'vsmart-dealer-order-list.csv';
                a.click();
            };

            window.renderProStocks = function () {
                if (!window.currentUser) return;
                const listEl = document.getElementById('proStockList');
                if (!listEl) return;
                const b = getStockBuckets();
                const all = b.all || [];
                const sales = Array.isArray(currentUser.sales) ? currentUser.sales : [];
                const cutoff30 = Date.now() - 30 * 86400000;
                const soldIds30 = new Set();
                sales.forEach(s => {
                    const ts = typeof vbkGetSaleTs === 'function' ? vbkGetSaleTs(s) : 0;
                    if (ts < cutoff30) return;
                    (s.items || []).forEach(it => {
                        if (it.productId) soldIds30.add(String(it.productId));
                        if (it.name) soldIds30.add(String(it.name).trim().toLowerCase());
                    });
                });
                const deadArr = all.filter(p => Number(p.stock || 0) > 0 && !soldIds30.has(String(p.id)) && !soldIds30.has(String(p.name || '').trim().toLowerCase()));
                const lowMarginArr = all.filter(p => {
                    const buy = Number(p.buy || 0), sell = Number(p.sell || 0);
                    return sell > 0 && (buy >= sell || ((sell - buy) / sell) < 0.10);
                });
                const expArr = [...b.expired, ...b.expiring];

                let valBuy = 0, valSell = 0, valRisk = 0;
                const riskIds = new Set([...expArr, ...deadArr].map(x => String(x.id)));
                all.forEach(p => {
                    const qty = Math.max(0, Number(p.stock || 0));
                    const buy = Number(p.buy || p.sell || 0);
                    const sell = Number(p.sell || 0);
                    valBuy += qty * buy;
                    valSell += qty * sell;
                    if (riskIds.has(String(p.id))) valRisk += qty * buy;
                });
                const valPft = valSell - valBuy;
                const mgn = valSell > 0 ? Math.round((valPft / valSell) * 100) : 0;

                const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
                setT('advStkValBuy', `₹${Math.round(valBuy).toLocaleString('en-IN')}`);
                setT('advStkValSell', `₹${Math.round(valSell).toLocaleString('en-IN')}`);
                setT('advStkValProfit', `${valPft < 0 ? '-' : ''}₹${Math.abs(Math.round(valPft)).toLocaleString('en-IN')}`);
                setT('advStkMarginPct', `${mgn}% Margin`);
                setT('advStkValRisk', `₹${Math.round(valRisk).toLocaleString('en-IN')}`);
                setT('cntStkAll', `${all.length} items`);
                setT('cntStkLow', `${b.low.length} Low`);
                setT('cntStkEmpty', String(b.empty.length));
                setT('cntStkExp', String(expArr.length));

                const q = String(document.getElementById('advOwnerSearch')?.value || '').toLowerCase().trim();
                const filterQ = (arr) => q ? window.vbkRankSearchResults(arr.filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.serialNo || '').toLowerCase().includes(q) || String(p.barcode || '').toLowerCase().includes(q)), q) : arr;

                const mode = window.advOwnerToolMode || 'all';
                const ctxBar = document.getElementById('advOwnerContextualActions');
                if (ctxBar) {
                    if (mode === 'reorder') {
                        ctxBar.innerHTML = `<button type="button" onclick="advShareDealerOrderWa()" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-black">📲 WhatsApp Order</button><button type="button" onclick="advExportDealerOrderCsv()" class="px-3 py-2 rounded-xl bg-slate-900 text-amber-200 text-[11px] font-black">⬇ CSV</button>`;
                    } else if (mode === 'audit') {
                        ctxBar.innerHTML = `<button type="button" onclick="advApplyAuditAll()" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-black">✅ Fix All Differences</button>`;
                    } else {
                        ctxBar.innerHTML = '';
                    }
                }

                listEl.classList.remove('grid', 'grid-cols-2', 'sm:grid-cols-3', 'gap-2');
                const renderB2bBtn = (p) => {
                    const hit = (typeof window.findSingleB2BMatchForStock === 'function') ? window.findSingleB2BMatchForStock(p) : null;
                    if (!hit) return '';
                    return `<button type="button" onclick="jumpToB2BReorder('${String(hit.id).replace(/'/g, '')}', '${hit._src}')" class="mt-1 px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 text-[12px] font-black">🔥 Available in B2B Market — Reorder Now (₹${Number(hit.price || 0)}) →</button>`;
                };

                if (mode === 'reorder') {
                    const rows = window.vbkRankSearchResults(buildAutoOrderRows().filter(r => !q || String(r.p.name || '').toLowerCase().includes(q)), q, r => r.p);
                    listEl.innerHTML = rows.length ? `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left"><thead class="bg-slate-900 text-amber-200 text-[10px] uppercase"><tr><th class="p-2.5">Item</th><th class="p-2.5">Left</th><th class="p-2.5">Order Qty</th><th class="p-2.5">Est. Cost</th></tr></thead><tbody class="divide-y divide-slate-100">${rows.map(r => `<tr class="bg-white text-slate-900"><td class="p-2.5 font-black">${esc(r.p.name)}${renderB2bBtn(r.p) ? '<div>' + renderB2bBtn(r.p) + '</div>' : ''}</td><td class="p-2.5 text-rose-700 font-black">${r.p.stock}</td><td class="p-2.5 font-black text-emerald-700">+${r.recQty}</td><td class="p-2.5 font-bold">₹${r.estCost.toLocaleString('en-IN')}</td></tr>`).join('')}</tbody></table></div>` : `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-500">🎉 All stocks are well-stocked! Nothing to reorder.</div>`;
                    return;
                }

                if (mode === 'audit') {
                    const rows = filterQ(all);
                    listEl.innerHTML = rows.length ? `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left"><thead class="bg-slate-900 text-emerald-300 text-[10px] uppercase"><tr><th class="p-2.5">Item</th><th class="p-2.5">App Count</th><th class="p-2.5">Real Count</th><th class="p-2.5">Diff</th></tr></thead><tbody class="divide-y divide-slate-100">${rows.map(p => {
                        const dVal = auditDraft[String(p.id)];
                        const diff = (dVal !== undefined && dVal !== '') ? Number(dVal) - Number(p.stock || 0) : null;
                        return `<tr class="bg-white text-slate-900"><td class="p-2.5 font-black">${esc(p.name)}</td><td class="p-2.5 font-bold">${p.stock}</td><td class="p-2.5"><input type="number" step="any" min="0" value="${dVal ?? ''}" placeholder="${p.stock}" oninput="advSetAuditVal('${String(p.id).replace(/'/g, '')}', this.value)" class="w-20 px-2 py-1 rounded-lg border border-slate-300 font-bold text-xs"/></td><td class="p-2.5 font-black ${diff === null ? 'text-slate-400' : (diff < 0 ? 'text-rose-600' : (diff > 0 ? 'text-emerald-600' : 'text-slate-500'))}">${diff === null ? '—' : (diff > 0 ? '+' + diff : diff)}</td></tr>`;
                    }).join('')}</tbody></table></div>` : `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-500">No items found.</div>`;
                    return;
                }

                if (mode === 'dead' && typeof window.vbkRenderDeadStock === 'function') {
                    window.vbkRenderDeadStock(listEl, all);
                    return;
                }
                const srcArr = mode === 'expiry' ? expArr : (mode === 'dead' ? deadArr : (mode === 'lowmargin' ? lowMarginArr : all));
                const rows = filterQ(srcArr);
                if (!rows.length) {
                    const emptyMsg = mode === 'expiry' ? '✅ No expiring/expired items right now.' : (mode === 'dead' ? '🎉 Zero dead stock! All items sold recently.' : (mode === 'lowmargin' ? '✅ Every product has healthy margin (10%+).' : 'No stock items match.'));
                    listEl.innerHTML = `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-500 font-semibold">${emptyMsg}</div>`;
                    return;
                }
                listEl.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm"><table class="w-full text-xs text-left min-w-[540px]"><thead class="bg-slate-900 text-amber-200 text-[10px] uppercase"><tr><th class="p-2.5">Item</th><th class="p-2.5">Buy ₹</th><th class="p-2.5">Sell ₹</th><th class="p-2.5">Profit</th><th class="p-2.5 text-center">Live Stock</th><th class="p-2.5 text-right">Action</th></tr></thead><tbody class="divide-y divide-slate-100">${rows.map(p => {
                    const sid = String(p.id).replace(/'/g, '');
                    const buy = Number(p.buy || 0), sell = Number(p.sell || 0);
                    const pft = sell - buy;
                    const pftPct = sell > 0 ? Math.round((pft / sell) * 100) : 0;
                    const badMgn = pft <= 0 || pftPct < 10;
                    return `<tr class="bg-white text-slate-900 hover:bg-slate-50 ${badMgn && mode === 'lowmargin' ? 'bg-rose-50/70' : ''}">
                        <td class="p-2.5">
                            <div class="flex items-center gap-2 min-w-[140px]">
                                <img src="${vbkSafeUrl(getProductImageSrc(p))}" class="w-8 h-8 rounded-lg object-cover border shrink-0"/>
                                <div class="min-w-0">
                                    <div class="font-black truncate max-w-[150px]">${esc(p.name)}</div>
                                    <div class="text-[12px] text-slate-500 truncate">${p.expiry ? 'Exp ' + esc(p.expiry) : esc(p.category || 'General')}</div>
                                    ${renderB2bBtn(p)}
                                </div>
                            </div>
                        </td>
                        <td class="p-2.5"><button type="button" onclick="advQuickEditRate('${sid}','buy')" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 font-bold">₹${buy}</button></td>
                        <td class="p-2.5"><button type="button" onclick="advQuickEditRate('${sid}','sell')" class="px-2 py-0.5 rounded bg-emerald-50 hover:bg-amber-100 text-emerald-800 font-black">₹${sell}</button></td>
                        <td class="p-2.5 font-black ${badMgn ? 'text-rose-600' : 'text-emerald-700'}">${pft < 0 ? '-' : '+'}₹${Math.abs(Math.round(pft))} <span class="text-[9px] font-bold">(${pftPct}%)</span></td>
                        <td class="p-2.5"><div class="flex items-center justify-center gap-1"><button type="button" onclick="advAdjustStock('${sid}',-1)" class="w-6 h-6 rounded-lg bg-slate-200 font-black">−</button><span class="min-w-[30px] text-center font-black ${Number(p.stock) <= 0 ? 'text-rose-600' : (Number(p.stock) < 10 ? 'text-amber-600' : 'text-slate-900')}">${p.stock}</span><button type="button" onclick="advAdjustStock('${sid}',1)" class="w-6 h-6 rounded-lg bg-emerald-200 text-emerald-950 font-black">+</button></div></td>
                        <td class="p-2.5 text-right whitespace-nowrap">
                            ${mode === 'expiry'
                                ? `<button type="button" onclick="advApplyExpiryOffer('${sid}',10)" class="px-1.5 py-1 rounded bg-amber-200 text-amber-950 text-[12px] font-black mr-1">-10%</button><button type="button" onclick="advApplyExpiryOffer('${sid}',20)" class="px-1.5 py-1 rounded bg-rose-200 text-rose-950 text-[12px] font-black">-20%</button>`
                                : `<button type="button" onclick="if(typeof openEditStockModal==='function') openEditStockModal('${sid}')" class="px-2 py-1 rounded bg-indigo-50 text-indigo-800 text-[12px] font-black mr-1">Edit</button><button type="button" onclick="deleteStockProduct('${sid}')" class="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[12px] font-black">✕</button>`}
                        </td>
                    </tr>`;
                }).join('')}</tbody></table></div>`;
            };

            // 5. Offline-Ready Local Voice/Text Billing Command Bar
            window.submitFsAiOfflineCmd = function () {
                const inp = document.getElementById('fsAiOfflineCmdInp');
                if (!inp) return;
                const raw = String(inp.value || '').trim();
                if (!raw) return;
                inp.value = '';
                const beforeLen = (window.currentUser && currentUser.cart ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0);
                if (typeof window.handleBillingVoiceSpoken === 'function') {
                    window.handleBillingVoiceSpoken(raw);
                }
                const afterLen = (window.currentUser && currentUser.cart ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0);
                if (afterLen === beforeLen && window.currentUser && Array.isArray(currentUser.products)) {
                    const snMatch = raw.match(/(?:serial|sn|#)?\s*([a-z0-9-]{2,})/i);
                    const code = snMatch ? snMatch[1].toLowerCase() : raw.toLowerCase();
                    const p = currentUser.products.find(x =>
                        String(x.serialNo || '').toLowerCase() === code ||
                        String(x.barcode || '').toLowerCase() === code ||
                        String(x.name || '').toLowerCase().includes(raw.toLowerCase())
                    );
                    if (p && typeof window.addToCart === 'function') {
                        window.addToCart(p.id, 1);
                        if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                        if (typeof setBillingAiStatus === 'function') setBillingAiStatus(`⚡ Offline Added: ${p.name}`);
                    }
                }
                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                if (typeof renderAll === 'function') renderAll();
            };

            const refreshExtras = () => {
                try { window.renderB2bLiveTrainTicker(); } catch (_) { }
                try { window.renderTopSalesTodayStrip(); } catch (_) { }
                try { window.renderSimB2bComparePanel(); } catch (_) { }
            };

            const prevRenderAllExtra = window.renderAll;
            if (typeof prevRenderAllExtra === 'function') {
                window.renderAll = function () {
                    const r = prevRenderAllExtra.apply(this, arguments);
                    refreshExtras();
                    return r;
                };
            }
            const prevOpenMainExtra = window.openMainApp;
            if (typeof prevOpenMainExtra === 'function') {
                window.openMainApp = function () {
                    const r = prevOpenMainExtra.apply(this, arguments);
                    setTimeout(refreshExtras, 120);
                    return r;
                };
            }
            window.addEventListener('vbk:products-updated', () => setTimeout(refreshExtras, 80));
            /* Simple+Advance both: build train when its wrapper becomes visible (mode switch) */
            setInterval(() => { try { window.renderB2bLiveTrainTicker(); } catch (_) {} }, 4000); /* step95 */
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(refreshExtras, 400), { once: true });
            else setTimeout(refreshExtras, 400);
        })();
    
/* step52: Top Sales / Quick Board touch add fix.
   Tile re-render (board refresh) naduvula click miss aagalam phone-la.
   Pointer tap record panni, click add pannalana fallback add pannum.
   Click already add pannirundha qty maarirukkum, double add aagadhu. */
(function () {
    'use strict';
    if (window._vbkBoardTouchFix) return; window._vbkBoardTouchFix = true;
    function cartQty(id) {
        var u = window.currentUser; if (!u || !Array.isArray(u.cart)) return 0;
        var c = u.cart.find(function (x) { return String(x.productId || x.id) === String(id) && !x.customSubtotal; });
        return c ? Number(c.qty || 0) : 0;
    }
    var down = null;
    document.addEventListener('pointerdown', function (ev) {
        var t = ev.target && ev.target.closest ? ev.target.closest('.vb-tile[data-add],.v2-board-tile[data-qb-add]') : null;
        if (!t) { down = null; return; }
        if (t.disabled) t.disabled = false;
        var _id = t.getAttribute('data-add') || t.getAttribute('data-qb-add');
        down = { id: _id, x: ev.clientX, y: ev.clientY, qty: cartQty(_id), tile: t };
    }, true);
    document.addEventListener('pointerup', function (ev) {
        if (!down) return;
        var d = down; down = null;
        if (Math.abs(ev.clientX - d.x) > 14 || Math.abs(ev.clientY - d.y) > 14) return; /* scroll, tap illa */
        setTimeout(function () {
            if (cartQty(d.id) !== d.qty) return; /* click already add panniduchu */
            if (typeof window.v2QuickBoardAdd === 'function') window.v2QuickBoardAdd(d.id, d.tile.isConnected ? d.tile : null);
        }, 320);
    }, true);
    document.addEventListener('pointercancel', function () { down = null; }, true);
})();
