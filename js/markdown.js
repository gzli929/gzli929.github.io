/**
 * Markdown, Frontmatter, Math (KaTeX), & Syntax Highlighting Pipeline
 * -------------------------------------------------------------------
 * Uses `marked`, `hljs` (Highlight.js), and `katex` when available from CDN,
 * and gracefully falls back to a built-in lightweight GFM parser when offline.
 */
(function () {
  "use strict";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/<[^>]*>/g, "")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");
  }

  /**
   * Parse optional YAML-style frontmatter at the top of a .md file:
   * ---
   * title: My Post
   * date: 2026-11-12
   * ---
   */
  function parseFrontmatter(raw) {
    var normalized = String(raw || "").replace(/\r\n/g, "\n");
    var match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!match) {
      return { meta: {}, body: normalized };
    }
    var meta = {};
    match[1].split("\n").forEach(function (line) {
      var idx = line.indexOf(":");
      if (idx > 0) {
        var key = line.slice(0, idx).trim();
        var val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "");
        meta[key] = val;
      }
    });
    return { meta: meta, body: match[2] };
  }

  /**
   * Estimate reading time in minutes (excluding code blocks weighted lighter).
   */
  function estimateReadingTime(markdownBody) {
    var words = String(markdownBody || "")
      .replace(/```[\s\S]*?```/g, function (m) {
        return m.split(/\s+/).slice(0, 40).join(" ");
      })
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    var mins = Math.max(1, Math.round(words / 220));
    return mins + " min read";
  }

  /**
   * Lightweight offline syntax highlighter fallback when Highlight.js CDN is unreachable.
   */
  function fallbackHighlight(code, lang) {
    var escaped = escapeHtml(code);
    if (!lang || /^(text|txt|plain)$/i.test(lang)) {
      return escaped;
    }
    // Single-pass tokenizer to avoid nested span corruption
    var pattern = /(#.*$|\/\/.*$|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(def|class|return|import|from|as|if|elif|else|for|while|in|not|and|or|True|False|None|async|await|with|try|except|raise|yield|lambda|const|let|var|function|export|default|new|typeof|interface|type|struct|fn|pub|impl|use)\b|\b(\d+(?:\.\d+)?)\b/gm;
    return escaped.replace(pattern, function (full, comment, str, kw, num) {
      if (comment) return '<span class="tok-comment">' + comment + "</span>";
      if (str) return '<span class="tok-string">' + str + "</span>";
      if (kw) return '<span class="tok-keyword">' + kw + "</span>";
      if (num) return '<span class="tok-number">' + num + "</span>";
      return full;
    });
  }

  /**
   * Build a styled code block with language header and Copy button.
   */
  function renderCodeBlockHtml(rawCode, lang) {
    var cleanLang = (lang || "").trim().split(/\s+/)[0];
    var highlighted = "";

    if (window.hljs) {
      try {
        if (cleanLang && window.hljs.getLanguage(cleanLang)) {
          highlighted = window.hljs.highlight(rawCode, { language: cleanLang }).value;
        } else {
          highlighted = escapeHtml(rawCode);
        }
      } catch (_) {
        highlighted = escapeHtml(rawCode);
      }
    } else {
      highlighted = fallbackHighlight(rawCode, cleanLang);
    }

    var label = cleanLang || "code";
    return (
      '<div class="code-block">' +
      '<div class="code-block-header">' +
      '<span class="code-lang">' + escapeHtml(label) + "</span>" +
      '<button type="button" class="copy-code-btn" aria-label="Copy code">Copy</button>' +
      "</div>" +
      "<pre><code" + (cleanLang ? ' class="language-' + escapeHtml(cleanLang) + '"' : "") + ">" +
      highlighted +
      "</code></pre>" +
      "</div>"
    );
  }

  /**
   * Extract math expressions safely (ignoring fenced code blocks & inline code)
   * so Markdown underscores/asterisks inside LaTeX are never mangled.
   */
  function protectMathAndCode(markdown) {
    var codeSlots = [];
    var mathSlots = [];

    // 1. Temporarily shield fenced code blocks and inline code spans
    var shielded = markdown.replace(/```[\s\S]*?```|`[^`\n]+`/g, function (match) {
      var id = "@@CODE_SLOT_" + codeSlots.length + "@@";
      codeSlots.push(match);
      return id;
    });

    // 2. Extract display math: $$...$$ or \[...\]
    shielded = shielded.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, function (_, m1, m2) {
      var tex = (m1 !== undefined ? m1 : m2).trim();
      var id = "@@MATH_SLOT_" + mathSlots.length + "@@";
      mathSlots.push({ tex: tex, display: true });
      return "\n\n" + id + "\n\n";
    });

    // 3. Extract inline math: $...$ (non-space boundaries) or \(...\)
    shielded = shielded.replace(/\\\((.+?)\\\)|\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, function (full, m1, m2) {
      var tex = m1 !== undefined ? m1 : m2;
      // Avoid matching currency ranges like "$10 and $20"
      if (m2 !== undefined && /^\d+(?:[.,]\d+)?$/.test(m2)) {
        return full;
      }
      var id = "@@MATH_SLOT_" + mathSlots.length + "@@";
      mathSlots.push({ tex: tex, display: false });
      return id;
    });

    // 4. Restore code blocks & inline code before Markdown parsing
    shielded = shielded.replace(/@@CODE_SLOT_(\d+)@@/g, function (_, idx) {
      return codeSlots[Number(idx)];
    });

    return { text: shielded, mathSlots: mathSlots };
  }

  function restoreMath(html, mathSlots) {
    if (!mathSlots.length) return html;
    return html.replace(/<p>\s*@@MATH_SLOT_(\d+)@@\s*<\/p>|@@MATH_SLOT_(\d+)@@/g, function (full, blockIdx, inlineIdx) {
      var isParagraphWrapped = blockIdx !== undefined;
      var idx = isParagraphWrapped ? Number(blockIdx) : Number(inlineIdx);
      var item = mathSlots[idx];
      if (!item) return full;

      var inner = "";
      if (window.katex) {
        try {
          inner = window.katex.renderToString(item.tex, {
            displayMode: item.display,
            throwOnError: false
          });
        } catch (_) {
          inner = "<code>" + escapeHtml(item.tex) + "</code>";
        }
      } else {
        inner = "<code>" + escapeHtml(item.tex) + "</code>";
      }

      if (item.display) {
        return '<div class="math-display">' + inner + "</div>";
      }
      return isParagraphWrapped ? "<p>" + inner + "</p>" : inner;
    });
  }

  /**
   * Built-in zero-dependency Markdown parser (used if `marked` CDN is offline).
   */
  function parseInlineFallback(text) {
    var codeSpans = [];
    var out = String(text).replace(/`([^`]+)`/g, function (_, c) {
      var token = "@@INLINECODE_" + codeSpans.length + "@@";
      codeSpans.push("<code>" + escapeHtml(c) + "</code>");
      return token;
    });

    out = escapeHtml(out);
    // Images: ![alt](src)
    out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
    // Links: [label](url)
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
      var ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + href + '"' + ext + ">" + label + "</a>";
    });
    // Bold & Italic
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");

    out = out.replace(/@@INLINECODE_(\d+)@@/g, function (_, idx) {
      return codeSpans[Number(idx)];
    });
    return out;
  }

  function fallbackMarkdownToHtml(md) {
    var fences = [];
    var text = md.replace(/```([^\n`]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      var token = "@@FENCE_" + fences.length + "@@";
      fences.push(renderCodeBlockHtml(code.replace(/\n$/, ""), lang));
      return "\n\n" + token + "\n\n";
    });

    var blocks = text.trim().split(/\n{2,}/);
    var htmlBlocks = blocks.map(function (block) {
      var trimmed = block.trim();
      if (!trimmed) return "";

      var fenceMatch = trimmed.match(/^@@FENCE_(\d+)@@$/);
      if (fenceMatch) return fences[Number(fenceMatch[1])];

      if (/^---+$|^\*\*\*+$/.test(trimmed)) return "<hr>";

      var headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        var level = headingMatch[1].length;
        var rawTitle = headingMatch[2];
        var id = slugify(rawTitle);
        var anchor = level >= 2 && level <= 3 ? '<a class="heading-anchor" href="#' + id + '" aria-label="Permalink">#</a>' : "";
        return "<h" + level + ' id="' + id + '">' + parseInlineFallback(rawTitle) + anchor + "</h" + level + ">";
      }

      if (/^>\s?/.test(trimmed)) {
        var quoteContent = trimmed.replace(/^>\s?/gm, "");
        return "<blockquote><p>" + parseInlineFallback(quoteContent) + "</p></blockquote>";
      }

      if (/^[-*+]\s+/m.test(trimmed)) {
        var ulItems = trimmed.split("\n").map(function (line) {
          return "<li>" + parseInlineFallback(line.replace(/^[-*+]\s+/, "")) + "</li>";
        });
        return "<ul>" + ulItems.join("") + "</ul>";
      }

      if (/^\d+\.\s+/m.test(trimmed)) {
        var olItems = trimmed.split("\n").map(function (line) {
          return "<li>" + parseInlineFallback(line.replace(/^\d+\.\s+/, "")) + "</li>";
        });
        return "<ol>" + olItems.join("") + "</ol>";
      }

      return "<p>" + parseInlineFallback(trimmed.replace(/\n/g, " ")) + "</p>";
    });

    return htmlBlocks.join("\n");
  }

  /**
   * Side notes (shown in the right margin on wide screens, tap-to-open on narrow ones).
   *   Numbered footnote:   text[^name]   ...   [^name]: Note text.
   *   Margin comment:      text[^-name]  ...   [^-name]: Comment text.   (unnumbered)
   * Definitions can sit anywhere (usually at the end); continuation lines are indented 2+ spaces.
   * References are swapped for placeholders before Markdown parsing and filled in afterwards.
   */
  function extractSidenotes(text) {
    var code = [];
    var shielded = text.replace(/```[\s\S]*?```|`[^`\n]+`/g, function (m) {
      code.push(m);
      return "@@SNCODE_" + (code.length - 1) + "@@";
    });
    var unshield = function (s) {
      return s.replace(/@@SNCODE_(\d+)@@/g, function (_, i) {
        return code[Number(i)];
      });
    };

    var defs = {};
    shielded = shielded.replace(
      /^\[\^(-?[\w.-]+)\]:[ \t]*(.*(?:\n(?: {2,}|\t).*)*)\n?/gm,
      function (_, id, body) {
        defs[id] = unshield(body.replace(/\n[ \t]+/g, " ").trim());
        return "";
      }
    );

    var notes = [];
    var count = 0;
    shielded = shielded.replace(/\[\^(-?[\w.-]+)\]/g, function (full, id) {
      if (!Object.prototype.hasOwnProperty.call(defs, id)) return full;
      var isComment = id.charAt(0) === "-";
      notes.push({ text: defs[id], num: isComment ? null : ++count });
      return "@@SIDENOTE_" + (notes.length - 1) + "@@";
    });

    return { text: unshield(shielded), notes: notes };
  }

  function renderInline(text) {
    if (window.marked && typeof window.marked.parseInline === "function") {
      return window.marked.parseInline(text);
    }
    return parseInlineFallback(text);
  }

  function restoreSidenotes(html, notes) {
    if (!notes.length) return html;
    return html.replace(/@@SIDENOTE_(\d+)@@/g, function (full, idx) {
      var note = notes[Number(idx)];
      if (!note) return full;
      var id = "sn-" + idx;
      var inner = renderInline(note.text);
      if (note.num) {
        return (
          '<label for="' + id + '" class="sn-ref" data-note="' + id + '" aria-label="Footnote ' + note.num + '">' +
          note.num + "</label>" +
          '<input type="checkbox" id="' + id + '" class="sn-toggle">' +
          '<span class="sidenote" id="' + id + '-note" role="note">' +
          '<span class="sn-num">' + note.num + "</span>" + inner + "</span>"
        );
      }
      return (
        '<label for="' + id + '" class="mn-ref" data-note="' + id + '" aria-label="Margin comment">&#9998;</label>' +
        '<input type="checkbox" id="' + id + '" class="sn-toggle">' +
        '<span class="marginnote" id="' + id + '-note" role="note">' + inner + "</span>"
      );
    });
  }

  /**
   * Figures: an image on its own line becomes a <figure>; its "title" is the caption.
   *   ![Alt text](figures/my-post/chart.svg "Figure 1. Caption text.")
   * If figures/my-post/chart.dark.svg exists, it is shown in dark mode instead.
   */
  function figureHtml(href, title, alt) {
    href = String(href || "");
    var dark = href.replace(/(\.[a-z0-9]+)$/i, ".dark$1");
    var hasDark = dark !== href;
    var safeAlt = escapeHtml(alt || "");
    return (
      '<figure class="figure">' +
      '<img class="fig-light" src="' + escapeHtml(href) + '" alt="' + safeAlt + '" loading="lazy">' +
      (hasDark
        ? '<img class="fig-dark" src="' + escapeHtml(dark) + '" alt="' + safeAlt + '" loading="lazy" onerror="this.remove()">'
        : "") +
      (title ? "<figcaption>" + renderInline(title) + "</figcaption>" : "") +
      "</figure>"
    );
  }

  /**
   * Main Markdown -> HTML render entry point.
   */
  function renderMarkdown(rawMarkdown) {
    var parsed = parseFrontmatter(rawMarkdown);
    var protectedData = protectMathAndCode(parsed.body);
    var sidenoteData = extractSidenotes(protectedData.text);
    protectedData.text = sidenoteData.text;
    var html = "";

    if (window.marked && typeof window.marked.Renderer === "function") {
      var renderer = new window.marked.Renderer();

      renderer.code = function (codeOrToken, infostring) {
        // Support both marked v4-v11 (code, lang) and v12+ ({ text, lang })
        var rawCode = typeof codeOrToken === "object" && codeOrToken !== null ? codeOrToken.text : codeOrToken;
        var lang = typeof codeOrToken === "object" && codeOrToken !== null ? codeOrToken.lang : infostring;
        return renderCodeBlockHtml(rawCode || "", lang || "");
      };

      renderer.heading = function (textOrToken, levelArg, rawArg) {
        var level = typeof textOrToken === "object" && textOrToken !== null ? textOrToken.depth : levelArg;
        var rawText = typeof textOrToken === "object" && textOrToken !== null ? textOrToken.text : rawArg || textOrToken;
        var innerHtml =
          typeof textOrToken === "object" && textOrToken !== null && this.parser
            ? this.parser.parseInline(textOrToken.tokens)
            : textOrToken;
        var id = slugify(rawText || innerHtml);
        var anchor =
          level >= 2 && level <= 3
            ? '<a class="heading-anchor" href="#' + id + '" aria-label="Permalink">#</a>'
            : "";
        return "<h" + level + ' id="' + id + '">' + innerHtml + anchor + "</h" + level + ">";
      };

      renderer.table = function (header, body) {
        if (typeof header === "object" && header !== null && window.marked.Renderer.prototype.table) {
          return '<div class="table-wrap">' + window.marked.Renderer.prototype.table.call(this, header) + "</div>";
        }
        return '<div class="table-wrap"><table><thead>' + header + "</thead><tbody>" + body + "</tbody></table></div>";
      };

      renderer.image = function (hrefOrToken, titleArg, textArg) {
        var isTok = typeof hrefOrToken === "object" && hrefOrToken !== null;
        return figureHtml(
          isTok ? hrefOrToken.href : hrefOrToken,
          isTok ? hrefOrToken.title : titleArg,
          isTok ? hrefOrToken.text : textArg
        );
      };

      html = window.marked.parse(protectedData.text, {
        gfm: true,
        breaks: false,
        renderer: renderer
      });

      // Open external links safely in a new tab
      html = html.replace(/<a href="(https?:\/\/[^"]+)"/gi, '<a href="$1" target="_blank" rel="noopener noreferrer"');
    } else {
      html = fallbackMarkdownToHtml(protectedData.text);
    }

    // A figure on its own line must not stay wrapped in <p> (invalid HTML)
    html = html.replace(/<p>\s*(<figure[\s\S]*?<\/figure>)\s*<\/p>/g, "$1");
    html = restoreSidenotes(html, sidenoteData.notes);
    html = restoreMath(html, protectedData.mathSlots);

    return {
      meta: parsed.meta,
      html: html,
      readingTime: estimateReadingTime(parsed.body)
    };
  }

  window.MarkdownPipeline = {
    render: renderMarkdown,
    parseFrontmatter: parseFrontmatter,
    escapeHtml: escapeHtml
  };
})();
