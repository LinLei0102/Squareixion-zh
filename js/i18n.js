/* ============================================================
 * i18n.js —— Squareixion 简体中文汉化层
 * 汉化: 生成式翻译层（字典 + 规则），不改动任何游戏逻辑与存档格式。
 * 语言状态存放在 localStorage("sq_lang")，默认 zh。
 * ============================================================ */
const I18N = (function () {
    const STORAGE_KEY = 'sq_lang';
    const SEP = '\u0001';
    let lang = (localStorage.getItem(STORAGE_KEY) === 'en') ? 'en' : 'zh';

    const cache = new Map();
    const CACHE_MAX = 4000;
    const missing = new Set();
    const SKIP = new Set(I18N_SKIP || []);

    function norm(s) {
        return s.replace(/\s+/g, ' ').trim();
    }
    // 归一化字典键（去多余空白），避免尾随空格导致失配
    const ZH = (function () {
        const out = {};
        for (const k in I18N_ZH) {
            if (Object.prototype.hasOwnProperty.call(I18N_ZH, k)) out[k] = I18N_ZH[k];
        }
        return out;
    })();
    // 归一化键只做兜底，避免「 galaxies」把「galaxies」覆盖掉
    const ZHN = (function () {
        const out = {};
        for (const k in ZH) {
            const n = norm(k);
            if (!Object.prototype.hasOwnProperty.call(out, n)) out[n] = ZH[k];
        }
        return out;
    })();
    // 短语表：按长度降序，用于复合句（数字夹在英文中间）
    const PHRASES = (function () {
        const list = (I18N_PHRASES || []).slice();
        // 长词典条目也参与子串替换（短词仅做整段匹配，避免误伤）
        for (const k in ZH) {
            if (Object.prototype.hasOwnProperty.call(ZH, k) && k.length >= 12) list.push([k, ZH[k]]);
        }
        return list.sort(function (a, b) { return b[0].length - a[0].length; });
    })();
    // 货币/专有名词词元（短语替换后仍残留的英文词）
    const TOKENS = [
        ['damage', '伤害'], ['prestige points', '声望点'], ['light points', '光点'],
        ['PP', '声望点'], ['LP', '光点'], ['MS', '小方块'], ['GSD', '巨型方块伤害'],
        ['GGS', '吉咖方块'], ['NSL', '霓虹幸运'], ['Ruby', '红宝石'], ['ruby', '红宝石'],
        ['stars', '星'], ['galaxies', '星系']
    ];
    function hasWords(s) {
        return /[A-Za-z]{2,}/.test(s);
    }

    // ---- 单个文本片段翻译 ----
    function dictHit(s) {
        if (Object.prototype.hasOwnProperty.call(ZH, s)) return ZH[s];
        if (Object.prototype.hasOwnProperty.call(ZHN, s)) return ZHN[s];
        return undefined;
    }

    function trSeg(seg) {
        const lead = (seg.match(/^\s*/) || [''])[0];
        const trail = (seg.match(/\s*$/) || [''])[0];
        let core = norm(seg);
        if (!core) return seg;
        if (!hasWords(core)) return polish(lead + core + trail);
        const orig = core;

        // 多轮：短语替换后回到开头重新匹配，避免「换掉标签就收工」留下英文
        for (let iter = 0; iter < 4 && core && hasWords(core); iter++) {
            // 1) 整段词条
            let out = dictHit(core);
            if (out !== undefined) return polish(lead + out + trail);

            // 2) 方块名 + 后缀（- / + / ++）
            const sfx = core.match(/^(.+?)(-|\+\+|\+)$/);
            if (sfx && dictHit(sfx[1]) !== undefined) return polish(lead + dictHit(sfx[1]) + sfx[2] + trail);

            // 3) 方块名 + 阶级尾巴：'Earth god IV'、'Earth god 1.23e45'、'Water god V (78)'
            const tail = core.match(/^(.+?)((?: [IVXLCDM]{1,7})?(?: [\d.,eE+-]+)?(?: \([\d.,eE+-]+\))?)$/);
            if (tail && tail[1] && dictHit(tail[1]) !== undefined) {
                const t2 = tail[2].replace(/\(([\d.,eE+-]+)\)$/, '（$1）');
                return polish(lead + dictHit(tail[1]) + t2 + trail);
            }

            // 4) 短语替换
            let phr = core, changed = false;
            for (let i = 0; i < PHRASES.length; i++) {
                const en = PHRASES[i][0], zh = PHRASES[i][1];
                if (phr.indexOf(en) === -1) continue;
                // 保留原文首尾的空格，避免「1,100每级」这种粘连
                const padL = (en.charAt(0) === ' ' && zh.charAt(0) !== ' ') ? ' ' : '';
                phr = phr.split(en).join(padL + zh);
                changed = true;
            }
            if (changed) { core = norm(phr); continue; }

            // 5) 句式规则
            let ruleHit = null;
            for (let i = 0; i < I18N_RULES.length; i++) {
                const m = core.match(I18N_RULES[i][0]);
                if (m) {
                    const r = I18N_RULES[i][1](m, core);
                    if (r !== undefined && r !== null) { ruleHit = r; break; }
                }
            }
            if (ruleHit !== null) return polish(lead + ruleHit + trail);

            break;
        }

        // 循环内已替换成中文：补一次词元兜底后收工
        if (core !== orig) return polish(lead + tokenPass(core) + trail);

        // 残留英文词元兜底
        const tok = tokenPass(core);
        if (tok !== core) return polish(lead + tok + trail);

        if (!SKIP.has(core) && /[A-Za-z]{4,}/.test(core)) missing.add(core);
        return seg;
    }

    function polish(s) {
        // 中文后的半角冒号统一成全角
        s = s.replace(/([\u4e00-\u9fff])\s*:\s*/g, '$1：');
        // 「标签：ON/OFF」「标签：yes/no」收尾
        s = s.replace(/：\s*(ON|OFF)\s*$/i, function (m, v) { return '：' + (/^on$/i.test(v) ? '开启' : '关闭'); });
        s = s.replace(/：\s*(yes|no)\s*$/i, function (m, v) { return '：' + (/^yes$/i.test(v) ? '是' : '否'); });
        s = s.replace(/\s+（/g, '（').replace(/）\s+/g, '）');
        s = s.replace(/ {2,}/g, ' ');
        s = s.replace(/([\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '$1');
        return s.replace(/([，。；：！？、）])\s+/g, '$1').replace(/\s+([，。；：！？、])/g, '$1');
    }

    function tokenPass(s) {
        if (!/[A-Za-z]{2,}/.test(s)) return s;
        let out = s;
        for (let i = 0; i < TOKENS.length; i++) {
            const re = new RegExp('\\b' + TOKENS[i][0].replace(/ /g, '\\s+') + '\\b', 'g');
            out = out.replace(re, TOKENS[i][1]);
        }
        return out;
    }

    // 升级卡的两个句式：乘法用 ×，乘方用「提升至 N 次方」
    const CURR = {
        damage: '伤害', PP: '声望点', LP: '光点', MS: '小方块', GSD: '巨型方块伤害',
        GGS: '吉咖方块', NSL: '霓虹幸运', Ruby: '红宝石', stars: '星'
    };
    function preUpgrades(html) {
        html = html.replace(/(Multiplies your\s*<br\s*\/?>)([^<]*?)\s+by\s+/g, function (m, a, cur) {
            const c = cur.trim();
            return '使你的' + (CURR[c] || c) + ' ×';
        });
        html = html.replace(/(Raises your\s*<br\s*\/?>)([^<]*?)\s+by\s+(<span[^>]*>[\s\S]*?<\/span>)/g, function (m, a, cur, span) {
            const c = cur.trim();
            return '将你的' + (CURR[c] || c) + ' 提升至 ' + span + ' 次方';
        });
        return html;
    }

    // ---- HTML 串翻译（跳过标签，只翻文本；顺带翻 title/placeholder/alt/aria-label）----
    function trHTML(html) {
        if (lang !== 'zh' || typeof html !== 'string' || !hasWords(html)) return html;
        const hit = cache.get(html);
        if (hit !== undefined) return hit;

        let src = html;
        if (src.indexOf('Multiplies your') !== -1 || src.indexOf('Raises your') !== -1) src = preUpgrades(src);

        const parts = src.split(/(<[^>]*>)/);
        let out = '';
        for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            if (!p) continue;
            if (p.charAt(0) === '<' && p.charAt(p.length - 1) === '>') {
                out += trAttr(p);
            } else {
                out += trSeg(p);
            }
        }
        // 中文冒号 / 逗号后不留空格（含跨标签的情况，如 <span>伤害：</span> 12）
        out = out.replace(/([：，。；！？、])\s*(<\/?[a-zA-Z][^>]*>)?\s+/g, function (m, punct, tag) { return punct + (tag || ''); });
        // 中文与标签之间不留空格
        out = out.replace(/([\u4e00-\u9fff])\s+(<[a-zA-Z\/])/g, '$1$2');
        out = out.replace(/(>)\s+([\u4e00-\u9fff])/g, '$1$2');
        if (cache.size > CACHE_MAX) cache.clear();
        cache.set(html, out);
        return out;
    }

    function trAttr(tag) {
        return tag.replace(/\b(title|placeholder|alt|aria-label)\s*=\s*"([^"]*)"/g, function (all, name, val) {
            if (!hasWords(val)) return all;
            const t = trSeg(val);
            return name + '="' + t + '"';
        });
    }

    // ---- 静态 DOM 翻译（开场页 / 更新日志 / 设置面板等）----
    const originals = new WeakMap();
    function eachTextNode(root, fn) {
        if (!root) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (n) {
                const p = n.parentNode;
                if (!p) return NodeFilter.FILTER_REJECT;
                const tag = p.nodeName;
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
                if (p.classList && p.classList.contains('no-i18n')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        }, false);
        const nodes = [];
        let n;
        while ((n = walker.nextNode())) nodes.push(n);
        nodes.forEach(fn);
    }

    function translateDocument(root) {
        const target = root || document.body;
        if (!target) return;
        eachTextNode(target, function (node) {
            let en = originals.get(node);
            if (lang === 'en') {
                // 只恢复启动时记录过的原文；动态节点由 updates.updateAll() 重新渲染成英文
                if (en !== undefined) node.nodeValue = en;
                return;
            }
            if (en === undefined) {
                en = node.nodeValue;
                originals.set(node, en);
            }
            node.nodeValue = trHTML(en);
        });
        // 属性
        const els = target.querySelectorAll ? target.querySelectorAll('[title]') : [];
        for (let i = 0; i < els.length; i++) {
            const el = els[i];
            let orig = el.getAttribute('data-i18n-title');
            if (orig === null) {
                orig = el.getAttribute('title') || '';
                el.setAttribute('data-i18n-title', orig);
            }
            if (lang === 'zh') el.setAttribute('title', trSeg(orig));
            else el.setAttribute('title', orig);
        }
    }

    // ---- 动态 HTML 记忆：记录每个元素最后一次的英文原文，供中英切换精确回放 ----
    const htmlStore = new Map();
    function updateHTML(element, text) {
        if (typeof text !== 'string') text = String(text);
        const node = (element && element[0]) ? element[0] : element;
        const out = (lang === 'zh') ? trHTML(text) : text;
        if (node) htmlStore.set(node, text);
        if (element.html() != out) element.html(out);
    }
    function replayHTML() {
        htmlStore.forEach(function (text, node) {
            if (!node || !document.body.contains(node)) { htmlStore.delete(node); return; }
            const out = (lang === 'zh') ? trHTML(text) : text;
            if (node.innerHTML !== out) node.innerHTML = out;
        });
    }

    function setLang(next) {
        if (next !== 'zh' && next !== 'en') return;
        lang = next;
        localStorage.setItem(STORAGE_KEY, lang);
        cache.clear();
        replayHTML();
        translateDocument(document.body);
        if (typeof updates !== 'undefined' && updates.updateAll) updates.updateAll();
        syncButton();
        syncTitle();
    }

    function toggle() {
        setLang(lang === 'zh' ? 'en' : 'zh');
    }

    function label() {
        return lang === 'zh' ? '语言：中文' : 'Language: English';
    }

    function syncTitle() {
        document.title = (lang === 'zh') ? '方块大作战' : 'Squareixion';
    }

    function syncButton() {
        const btn = document.getElementById('language-toggle-info');
        if (btn) btn.textContent = label();
    }

    function boot() {
        // 设置面板语言按钮
        const btn = document.getElementById('language-toggle');
        if (btn) {
            btn.addEventListener('click', function (e) { e.preventDefault(); toggle(); });
        }
        translateDocument(document.body);
        syncButton();
        syncTitle();
    }

    return {
        get lang() { return lang; },
        set: setLang,
        toggle: toggle,
        tr: trHTML,
        seg: trSeg,
        updateHTML: updateHTML,
        boot: boot,
        syncButton: syncButton,
        label: label,
        translateDocument: translateDocument,
        missing: function () { return Array.from(missing); },
        clearMissing: function () { missing.clear(); }
    };
})();

/* 兼容别名 */
function T(s) { return I18N.tr(s); }

/* 启动 */
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { I18N.boot(); });
} else {
    I18N.boot();
}
