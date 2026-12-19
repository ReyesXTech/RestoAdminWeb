/* RestoAdmin — idioma del sitio (español / inglés).
 *
 * - Decide el idioma: ?lang=es|en → preferencia guardada → idioma del padre si
 *   está dentro de un iframe → idioma del navegador → español por defecto.
 * - Traduce textos, placeholders, títulos, aria-labels y textos dinámicos
 *   (incluido el chat y los avisos de la demo) sin tocar datos del usuario.
 * - Guarda la preferencia del visitante y avisa a los iframes de la demo.
 */
(function () {
  "use strict";

  var DATA = window.RESTOADMIN_I18N || { es_en: {}, patterns: [], meta: {} };
  var STORAGE_KEY = "restoadmin-language";
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var SKIP_SELECTOR =
    "script, style, noscript, textarea, code, pre, [contenteditable='true'], [data-no-i18n], .material-symbols-outlined";
  var isFrame = window.parent && window.parent !== window;
  var root = document.documentElement;
  var current = "es";
  var textOriginals = new WeakMap();
  var attrOriginals = new WeakMap();
  var observer = null;
  var lowerMap = Object.create(null);
  var patterns = (DATA.patterns || []).map(function (item) {
    return { re: new RegExp(item.pattern), to: item.replacement };
  });

  var metaOriginals = {
    title: "",
    description: "",
    ogTitle: "",
    ogDescription: "",
  };

  function normalize(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function validLang(value) {
    var lang = normalize(value).toLowerCase();
    return lang === "es" || lang === "en" ? lang : "";
  }

  Object.keys(DATA.es_en || {}).forEach(function (es) {
    var key = normalize(es).toLowerCase();
    if (key && !(key in lowerMap)) lowerMap[key] = DATA.es_en[es];
  });

  function readStored() {
    try {
      return validLang(localStorage.getItem(STORAGE_KEY));
    } catch (e) {
      return "";
    }
  }

  function persist(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {
      /* localStorage bloqueado: seguimos con la preferencia de la sesión */
    }
  }

  function detectLanguage() {
    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) {
      params = null;
    }
    var fromQuery = params ? validLang(params.get("lang")) : "";
    if (fromQuery) {
      persist(fromQuery);
      return fromQuery;
    }

    var stored = readStored();
    if (stored) return stored;

    if (isFrame) {
      try {
        var parentLang = validLang(window.parent.document.documentElement.getAttribute("lang"));
        if (parentLang) return parentLang;
      } catch (e) {
        /* iframe de otro origen */
      }
    }

    var list =
      navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || "es"];
    for (var i = 0; i < list.length; i++) {
      var value = String(list[i] || "").toLowerCase();
      if (value.indexOf("es") === 0) return "es";
      if (value.indexOf("en") === 0) return "en";
    }
    return "es";
  }

  function captureMeta() {
    if (isFrame || typeof document === "undefined") return;
    metaOriginals.title = document.title || "";
    var desc = document.querySelector('meta[name="description"]');
    var ogTitle = document.querySelector('meta[property="og:title"]');
    var ogDesc = document.querySelector('meta[property="og:description"]');
    metaOriginals.description = desc ? desc.getAttribute("content") || "" : "";
    metaOriginals.ogTitle = ogTitle ? ogTitle.getAttribute("content") || "" : "";
    metaOriginals.ogDescription = ogDesc ? ogDesc.getAttribute("content") || "" : "";
  }

  function applyMeta(lang) {
    if (isFrame) return;
    var en = (DATA.meta && DATA.meta.en) || {};
    var source = lang === "en" ? en : null;

    if (!source) {
      document.title = metaOriginals.title;
      setMeta('meta[name="description"]', "content", metaOriginals.description);
      setMeta('meta[property="og:title"]', "content", metaOriginals.ogTitle);
      setMeta('meta[property="og:description"]', "content", metaOriginals.ogDescription);
      return;
    }

    if (source.title) document.title = source.title;
    if (source.description) setMeta('meta[name="description"]', "content", source.description);
    if (source.ogTitle) setMeta('meta[property="og:title"]', "content", source.ogTitle);
    if (source.ogDescription) setMeta('meta[property="og:description"]', "content", source.ogDescription);
  }

  function setMeta(selector, attr, value) {
    if (!value) return;
    var el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  }

  function matchCase(source, translation) {
    var trimmed = source.trim();
    if (trimmed.length > 1 && trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase()) {
      return translation.toUpperCase();
    }
    if (/^[A-ZÁÉÍÓÚÜÑ]/.test(trimmed) && /^[a-záéíóúüñ]/.test(translation)) {
      return translation.charAt(0).toUpperCase() + translation.slice(1);
    }
    return translation;
  }

  function translateRaw(raw) {
    if (!raw) return null;
    var leading = (raw.match(/^\s*/) || [""])[0];
    var trailing = (raw.match(/\s*$/) || [""])[0];
    var core = raw.slice(leading.length, raw.length - trailing.length);
    var normalized = normalize(core);
    if (!normalized) return null;

    var exact = DATA.es_en[normalized];
    if (exact !== undefined) return leading + exact + trailing;

    if (normalized.length <= 2) return null;

    var lower = lowerMap[normalized.toLowerCase()];
    if (lower !== undefined) return leading + matchCase(normalized, lower) + trailing;

    for (var i = 0; i < patterns.length; i++) {
      patterns[i].re.lastIndex = 0;
      if (patterns[i].re.test(normalized)) {
        patterns[i].re.lastIndex = 0;
        return leading + normalized.replace(patterns[i].re, patterns[i].to) + trailing;
      }
    }
    return null;
  }

  function isSkipped(element) {
    return !!(element && element.closest && element.closest(SKIP_SELECTOR));
  }

  function translateTextNode(node) {
    var parent = node.parentElement;
    if (!parent || isSkipped(parent)) return;

    var currentValue = node.nodeValue || "";
    if (!currentValue.trim()) return;

    var record = textOriginals.get(node);
    if (record && currentValue === record.target) return;

    var translated = translateRaw(currentValue);
    if (translated === null || translated === currentValue) {
      if (record) textOriginals.delete(node);
      return;
    }

    textOriginals.set(node, { source: currentValue, target: translated });
    node.nodeValue = translated;
  }

  function translateAttr(element, attr) {
    if (isSkipped(element)) return;
    var currentValue = element.getAttribute(attr);
    if (!currentValue || !currentValue.trim()) return;

    var map = attrOriginals.get(element);
    var record = map && map.get(attr);
    if (record && currentValue === record.target) return;

    var translated = translateRaw(currentValue);
    if (translated === null || translated === currentValue) {
      if (record && map) {
        map.delete(attr);
        if (map.size === 0) attrOriginals.delete(element);
      }
      return;
    }

    if (!map) {
      map = new Map();
      attrOriginals.set(element, map);
    }
    map.set(attr, { source: currentValue, target: translated });
    element.setAttribute(attr, translated);
  }

  function translateAttrs(element) {
    if (isSkipped(element)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      if (element.hasAttribute(ATTRS[i])) translateAttr(element, ATTRS[i]);
    }
  }

  function translateTree(rootNode) {
    if (!rootNode) return;
    if (rootNode.nodeType === Node.TEXT_NODE) {
      translateTextNode(rootNode);
      return;
    }
    if (
      rootNode.nodeType !== Node.ELEMENT_NODE &&
      rootNode.nodeType !== Node.DOCUMENT_FRAGMENT_NODE &&
      rootNode.nodeType !== Node.DOCUMENT_NODE
    ) {
      return;
    }

    if (rootNode.nodeType === Node.ELEMENT_NODE) {
      if (isSkipped(rootNode)) return;
      translateAttrs(rootNode);
      rootNode.querySelectorAll("*").forEach(function (child) {
        translateAttrs(child);
      });
    }

    var walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var n = walker.nextNode();
    while (n) {
      nodes.push(n);
      n = walker.nextNode();
    }
    for (var i = 0; i < nodes.length; i++) translateTextNode(nodes[i]);
  }

  function restoreOriginals() {
    if (!document.body) return;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var n = walker.nextNode();
    while (n) {
      var record = textOriginals.get(n);
      if (record && n.nodeValue === record.target) n.nodeValue = record.source;
      n = walker.nextNode();
    }

    document.body.querySelectorAll("*").forEach(function (element) {
      var map = attrOriginals.get(element);
      if (!map) return;
      map.forEach(function (record, attr) {
        if (element.getAttribute(attr) === record.target) {
          element.setAttribute(attr, record.source);
        }
      });
    });

    textOriginals = new WeakMap();
    attrOriginals = new WeakMap();
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(function (mutations) {
      if (current !== "en") return;
      for (var i = 0; i < mutations.length; i++) {
        var mutation = mutations[i];
        if (mutation.type === "characterData") {
          translateTextNode(mutation.target);
        } else if (mutation.type === "attributes" && mutation.attributeName) {
          if (ATTRS.indexOf(mutation.attributeName) !== -1) {
            translateAttr(mutation.target, mutation.attributeName);
          }
        } else if (mutation.type === "childList") {
          mutation.addedNodes.forEach(function (node) {
            translateTree(node);
          });
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function updateSwitches() {
    document.querySelectorAll("[data-lang]").forEach(function (button) {
      var lang = button.getAttribute("data-lang");
      button.setAttribute("aria-pressed", String(lang === current));
      button.classList.toggle("is-active", lang === current);
    });
  }

  function updateUrl(lang) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {
      /* sin History API */
    }
  }

  function notifyFrames(lang) {
    document.querySelectorAll("iframe").forEach(function (frame) {
      try {
        frame.contentWindow.postMessage({ type: "restoadmin-language", lang: lang }, "*");
      } catch (e) {
        /* iframe no listo */
      }
    });
  }

  function setLanguage(lang, options) {
    options = options || {};
    var next = validLang(lang) || "es";
    if (next === current && !options.force) {
      updateSwitches();
      return;
    }

    current = next;
    if (options.persist !== false) persist(next);
    root.setAttribute("lang", next);
    root.setAttribute("data-language", next);
    applyMeta(next);
    updateSwitches();

    if (next === "en") {
      stopObserver();
      translateTree(document.body);
      startObserver();
    } else {
      stopObserver();
      restoreOriginals();
    }

    if (options.updateUrl !== false && !isFrame) updateUrl(next);
    if (options.notify !== false && !isFrame) notifyFrames(next);
  }

  function init() {
    captureMeta();
    current = detectLanguage();
    root.setAttribute("lang", current);
    root.setAttribute("data-language", current);
    applyMeta(current);
    updateSwitches();

    if (current === "en") {
      translateTree(document.body);
      startObserver();
    }

    document.addEventListener("click", function (event) {
      var button = event.target.closest ? event.target.closest("[data-lang]") : null;
      if (!button) return;
      var lang = validLang(button.getAttribute("data-lang"));
      if (lang) setLanguage(lang);
    });

    window.addEventListener("message", function (event) {
      var data = event.data || {};
      if (data.type !== "restoadmin-language") return;
      var lang = validLang(data.lang);
      if (lang) setLanguage(lang, { persist: false, updateUrl: false, notify: false });
    });

    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEY) return;
      var lang = validLang(event.newValue);
      if (!lang) return;
      setLanguage(lang, { persist: false, updateUrl: false });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.RestoadminI18n = {
    setLanguage: setLanguage,
    getLanguage: function () {
      return current;
    },
    t: function (text) {
      return current === "en" ? translateRaw(text) || text : text;
    },
  };
})();
