/**
 * Site Application Logic
 * ----------------------
 * Zero-build router, theme controller, homepage & Markdown post renderer.
 */
(function () {
  "use strict";

  var config = window.SITE_CONFIG || {};
  var posts = Array.isArray(config.posts) ? config.posts : [];
  var activeTag = "All";
  var isFileProtocol = window.location.protocol === "file:";

  var ICONS = {
    github:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>',
    twitter:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    linkedin:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>',
    email:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
  };

  function esc(str) {
    return window.MarkdownPipeline.escapeHtml(str || "");
  }

  /* ------------------------------------------------------------------------
     Theme Management
     ------------------------------------------------------------------------ */

  function syncHighlightTheme(theme) {
    var lightSheet = document.getElementById("hljs-light");
    var darkSheet = document.getElementById("hljs-dark");
    if (lightSheet && darkSheet) {
      lightSheet.disabled = theme === "dark";
      darkSheet.disabled = theme !== "dark";
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    syncHighlightTheme(theme);
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
      btn.setAttribute(
        "title",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
    }
  }

  function initTheme() {
    var current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current);

    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var next =
          document.documentElement.getAttribute("data-theme") === "dark"
            ? "light"
            : "dark";
        try {
          localStorage.setItem("theme", next);
        } catch (_) {}
        applyTheme(next);
      });
    }
  }

  /* ------------------------------------------------------------------------
     URL Routing (supports ?post=slug on HTTP/GitHub Pages & #post/slug on file://)
     ------------------------------------------------------------------------ */

  function postHref(slug) {
    return isFileProtocol ? "#post/" + encodeURIComponent(slug) : "?post=" + encodeURIComponent(slug);
  }

  function homeHref() {
    return isFileProtocol ? "#" : window.location.pathname;
  }

  function getRoute() {
    var params = new URLSearchParams(window.location.search);
    var hash = window.location.hash || "";

    if (params.has("preview") || hash === "#preview") {
      return { view: "preview" };
    }

    var querySlug = params.get("post");
    if (querySlug) {
      return { view: "post", slug: querySlug };
    }

    var hashMatch = hash.match(/^#\/?post\/([^#?]+)/);
    if (hashMatch) {
      return { view: "post", slug: decodeURIComponent(hashMatch[1]) };
    }

    return { view: "home" };
  }

  function navigateTo(url) {
    if (isFileProtocol) {
      window.location.hash = url === "#" ? "" : url;
      renderApp();
    } else {
      window.history.pushState({}, "", url);
      renderApp();
      window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    }
  }

  /* ------------------------------------------------------------------------
     Static Chrome (Header & Footer)
     ------------------------------------------------------------------------ */

  function initChrome() {
    var brand = document.getElementById("site-brand");
    if (brand) {
      brand.textContent = config.name || "Home";
      brand.setAttribute("href", homeHref());
      brand.addEventListener("click", function (e) {
        if (getRoute().view !== "home") {
          e.preventDefault();
          navigateTo(homeHref());
        }
      });
    }

    var footerName = document.getElementById("footer-name");
    if (footerName) {
      footerName.textContent = config.name || "";
    }

    var footerYear = document.getElementById("footer-year");
    if (footerYear) {
      footerYear.textContent = String(new Date().getFullYear());
    }

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && config.description) {
      metaDesc.setAttribute("content", config.description);
    }

    // Smooth navigation back from post view when clicking header nav links
    document.querySelectorAll("[data-home-target]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        var targetId = link.getAttribute("data-home-target");
        if (getRoute().view !== "home") {
          e.preventDefault();
          navigateTo(homeHref());
          setTimeout(function () {
            var el = document.getElementById(targetId);
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }, 40);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Homepage View (About Me + AI Side Projects / Blog List)
     ------------------------------------------------------------------------ */

  function renderSocialLinks() {
    var links = config.links || {};
    var items = [
      { key: "github", label: "GitHub", url: links.github },
      { key: "twitter", label: "X / Twitter", url: links.twitter },
      { key: "linkedin", label: "LinkedIn", url: links.linkedin },
      { key: "email", label: "Email", url: links.email }
    ].filter(function (item) {
      return Boolean(item.url && String(item.url).trim());
    });

    if (!items.length) return "";

    return (
      '<div class="social-links">' +
      items
        .map(function (item) {
          var isMail = /^mailto:/i.test(item.url);
          var extAttrs = isMail ? "" : ' target="_blank" rel="noopener noreferrer"';
          return (
            '<a class="social-link" href="' +
            esc(item.url) +
            '"' +
            extAttrs +
            ">" +
            (ICONS[item.key] || "") +
            "<span>" +
            esc(item.label) +
            "</span></a>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function getAllTags() {
    var seen = {};
    var list = [];
    posts.forEach(function (post) {
      (post.tags || []).forEach(function (t) {
        if (t && !seen[t]) {
          seen[t] = true;
          list.push(t);
        }
      });
    });
    return list;
  }

  /* ------------------------------------------------------------------------
     Post metadata: each post's title and date come from its own frontmatter.
     The homepage fetches every post once, then lists them newest first.
     (On file:// fetch is blocked, so the list falls back to config.js / the slug.)
     ------------------------------------------------------------------------ */

  var metaReady = isFileProtocol || !posts.length;

  function postPath(post) {
    return post.file || "posts/" + encodeURIComponent(post.slug) + ".md";
  }

  function applyFrontmatter(post, raw) {
    var meta = window.MarkdownPipeline.parseFrontmatter(raw).meta;
    if (meta.title) post.title = meta.title;
    if (meta.date) post.date = meta.date;
  }

  function loadPostMeta() {
    if (metaReady) return Promise.resolve();
    return Promise.all(
      posts.map(function (post) {
        if (typeof post.content === "string") {
          applyFrontmatter(post, post.content);
          return null;
        }
        return fetch(postPath(post), { cache: "no-cache" })
          .then(function (res) {
            return res.ok ? res.text() : "";
          })
          .then(function (raw) {
            applyFrontmatter(post, raw);
          })
          .catch(function () {});
      })
    ).then(function () {
      // Newest first; posts without a date keep their config.js order at the end
      posts.forEach(function (p, i) {
        p._order = i;
      });
      posts.sort(function (a, b) {
        if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
        if (Boolean(a.date) !== Boolean(b.date)) return a.date ? -1 : 1;
        return a._order - b._order;
      });
      metaReady = true;
    });
  }

  function renderPostListItems() {
    if (!metaReady) return "";
    var filtered =
      activeTag === "All"
        ? posts
        : posts.filter(function (p) {
            return Array.isArray(p.tags) && p.tags.indexOf(activeTag) !== -1;
          });

    if (!filtered.length) {
      return (
        '<div class="empty-posts"><p>' +
        esc(config.emptyPostsMessage || "No posts published yet.") +
        "</p></div>"
      );
    }

    return (
      '<ul class="post-list">' +
      filtered
        .map(function (post) {
          var href = postHref(post.slug);
          var tagsHtml = (post.tags || [])
            .map(function (t) {
              return '<span class="tag-pill">' + esc(t) + "</span>";
            })
            .join("");

          var extLinks = "";
          if (post.repo) {
            extLinks +=
              '<a class="project-ext-link" href="' +
              esc(post.repo) +
              '" target="_blank" rel="noopener noreferrer">Code &#8599;</a>';
          }
          if (post.demo) {
            extLinks +=
              '<a class="project-ext-link" href="' +
              esc(post.demo) +
              '" target="_blank" rel="noopener noreferrer">Demo &#8599;</a>';
          }

          var hasMetaRow = Boolean(tagsHtml || extLinks);

          return (
            '<li class="post-item">' +
            '<div class="post-item-top">' +
            '<a class="post-item-title post-route-link" data-slug="' +
            esc(post.slug) +
            '" href="' +
            esc(href) +
            '">' +
            esc(post.title) +
            "</a>" +
            (post.date
              ? '<time class="post-item-date" datetime="' +
                esc(post.date) +
                '">' +
                esc(post.date) +
                "</time>"
              : "") +
            "</div>" +
            (post.summary
              ? '<p class="post-item-summary">' + esc(post.summary) + "</p>"
              : "") +
            (hasMetaRow
              ? '<div class="post-item-meta">' + tagsHtml + extLinks + "</div>"
              : "") +
            "</li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function renderHome(root) {
    document.title = config.siteTitle || config.name || "Home";

    var avatarHtml = config.avatar
      ? '<img class="avatar" src="' +
        esc(config.avatar) +
        '" alt="' +
        esc(config.name || "Avatar") +
        '">'
      : "";

    var bioParagraphs = (Array.isArray(config.about) ? config.about : [])
      .map(function (p) {
        return "<p>" + p + "</p>";
      })
      .join("");

    var tags = getAllTags();
    var tagFilterHtml =
      tags.length >= 2
        ? '<div class="tag-filter" role="tablist" aria-label="Filter posts by tag">' +
          ["All"]
            .concat(tags)
            .map(function (t) {
              var cls = t === activeTag ? "tag-btn active" : "tag-btn";
              return (
                '<button type="button" class="' +
                cls +
                '" data-tag="' +
                esc(t) +
                '">' +
                esc(t) +
                "</button>"
              );
            })
            .join("") +
          "</div>"
        : "";

    root.innerHTML =
      '<section id="about" class="about-section">' +
      '<div class="about-header">' +
      avatarHtml +
      "<div>" +
      '<h1 class="about-title">' +
      esc(config.name || "Your Name") +
      "</h1>" +
      (config.tagline
        ? '<p class="about-tagline">' + esc(config.tagline) + "</p>"
        : "") +
      "</div>" +
      "</div>" +
      '<div class="about-bio">' +
      bioParagraphs +
      "</div>" +
      renderSocialLinks() +
      "</section>" +
      '<section id="posts" class="posts-section">' +
      '<div class="section-header">' +
      '<h2 class="section-title">' +
      esc(config.postsHeading || "Posts") +
      "</h2>" +
      tagFilterHtml +
      "</div>" +
      '<div id="posts-container">' +
      renderPostListItems() +
      "</div>" +
      "</section>";

    bindHomeEvents(root);
  }

  function bindHomeEvents(root) {
    root.querySelectorAll(".tag-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeTag = btn.getAttribute("data-tag") || "All";
        root.querySelectorAll(".tag-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        var container = document.getElementById("posts-container");
        if (container) {
          container.innerHTML = renderPostListItems();
          bindPostLinks(container);
        }
      });
    });

    bindPostLinks(root);
  }

  function bindPostLinks(scope) {
    scope.querySelectorAll(".post-route-link").forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var slug = link.getAttribute("data-slug");
        if (slug) navigateTo(postHref(slug));
      });
    });
  }

  /* ------------------------------------------------------------------------
     Post View & Code Copy Helpers
     ------------------------------------------------------------------------ */

  function copyTextToClipboard(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, function () {
        fallbackCopy(text, onDone);
      });
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(ta);
    onDone();
  }

  function bindCopyButtons(scope) {
    scope.querySelectorAll(".copy-code-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var block = btn.closest(".code-block");
        var codeEl = block ? block.querySelector("pre code") : null;
        if (!codeEl) return;
        copyTextToClipboard(codeEl.textContent || "", function () {
          btn.textContent = "Copied!";
          setTimeout(function () {
            btn.textContent = "Copy";
          }, 1600);
        });
      });
    });
  }

  /**
   * Avoid duplicate H1 if the Markdown file also begins with `# Same Post Title`.
   */
  function stripDuplicateLeadingH1(rawMarkdown, title) {
    if (!title) return rawMarkdown;
    var lines = String(rawMarkdown).replace(/\r\n/g, "\n");
    // Preserve frontmatter if present
    var fmMatch = lines.match(/^(---\n[\s\S]*?\n---\n?)([\s\S]*)$/);
    var prefix = fmMatch ? fmMatch[1] : "";
    var body = fmMatch ? fmMatch[2] : lines;

    var h1Match = body.match(/^\s*#\s+([^\n]+)\n+/);
    if (
      h1Match &&
      h1Match[1].trim().toLowerCase() === String(title).trim().toLowerCase()
    ) {
      return prefix + body.slice(h1Match[0].length);
    }
    return rawMarkdown;
  }

  function buildPostArticleHtml(post, rawMarkdown, indexInList) {
    var cleanedMd = stripDuplicateLeadingH1(rawMarkdown, post.title);
    var rendered = window.MarkdownPipeline.render(cleanedMd);

    // The post's own frontmatter is the source of truth for its title and date
    var title = rendered.meta.title || post.title || post.slug;
    var date = rendered.meta.date || post.date || "";
    document.title = title + " — " + (config.name || "Blog");

    var metaParts = [];
    if (date) metaParts.push('<time datetime="' + esc(date) + '">' + esc(date) + "</time>");
    if (rendered.readingTime) metaParts.push("<span>" + esc(rendered.readingTime) + "</span>");

    var headerBadges = "";
    (post.tags || []).forEach(function (t) {
      headerBadges += '<span class="tag-pill">' + esc(t) + "</span>";
    });
    if (post.repo) {
      headerBadges +=
        '<a class="project-ext-link" href="' +
        esc(post.repo) +
        '" target="_blank" rel="noopener noreferrer">GitHub Repo &#8599;</a>';
    }
    if (post.demo) {
      headerBadges +=
        '<a class="project-ext-link" href="' +
        esc(post.demo) +
        '" target="_blank" rel="noopener noreferrer">Live Demo &#8599;</a>';
    }

    var navHtml = "";
    if (typeof indexInList === "number" && indexInList >= 0 && posts.length > 1) {
      var newer = indexInList > 0 ? posts[indexInList - 1] : null;
      var older = indexInList < posts.length - 1 ? posts[indexInList + 1] : null;
      if (newer || older) {
        navHtml =
          '<nav class="post-nav" aria-label="Adjacent posts">' +
          (older
            ? '<a class="post-nav-item prev post-route-link" data-slug="' +
              esc(older.slug) +
              '" href="' +
              esc(postHref(older.slug)) +
              '">' +
              '<span class="post-nav-label">&larr; Older</span>' +
              '<span class="post-nav-title">' +
              esc(older.title) +
              "</span></a>"
            : "<div></div>") +
          (newer
            ? '<a class="post-nav-item next post-route-link" data-slug="' +
              esc(newer.slug) +
              '" href="' +
              esc(postHref(newer.slug)) +
              '">' +
              '<span class="post-nav-label">Newer &rarr;</span>' +
              '<span class="post-nav-title">' +
              esc(newer.title) +
              "</span></a>"
            : "") +
          "</nav>";
      }
    }

    return (
      '<a class="back-link" id="back-to-home" href="' +
      esc(homeHref()) +
      '">&larr; All posts</a>' +
      "<article>" +
      '<header class="post-header">' +
      (metaParts.length
        ? '<div class="post-meta-line">' + metaParts.join("<span>&middot;</span>") + "</div>"
        : "") +
      '<h1 class="post-title">' +
      esc(title) +
      "</h1>" +
      (headerBadges ? '<div class="post-header-links">' + headerBadges + "</div>" : "") +
      "</header>" +
      '<div class="prose">' +
      rendered.html +
      "</div>" +
      "</article>" +
      navHtml
    );
  }

  function bindBackAndArticleEvents(root) {
    var back = document.getElementById("back-to-home");
    if (back) {
      back.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        navigateTo(homeHref());
      });
    }
    bindCopyButtons(root);
    bindPostLinks(root);
    bindSidenoteHover(root);
  }

  // Wide screens: hovering a note's marker highlights the note in the margin
  function bindSidenoteHover(scope) {
    scope.querySelectorAll("[data-note]").forEach(function (ref) {
      var note = document.getElementById(ref.getAttribute("data-note") + "-note");
      if (!note) return;
      ref.addEventListener("mouseenter", function () {
        note.classList.add("is-active");
      });
      ref.addEventListener("mouseleave", function () {
        note.classList.remove("is-active");
      });
    });
  }

  function renderPostView(root, slug) {
    var index = -1;
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].slug === slug) {
        index = i;
        break;
      }
    }

    var post =
      index >= 0
        ? posts[index]
        : { slug: slug, title: slug.replace(/-/g, " "), date: "", tags: [] };

    // If inline content was provided in config.js, render synchronously
    if (typeof post.content === "string") {
      root.innerHTML = buildPostArticleHtml(post, post.content, index);
      bindBackAndArticleEvents(root);
      return;
    }

    var filePath = post.file || "posts/" + encodeURIComponent(slug) + ".md";
    root.innerHTML =
      '<a class="back-link" id="back-to-home" href="' +
      esc(homeHref()) +
      '">&larr; All posts</a>' +
      '<p style="color: var(--text-muted); font-size: 0.92rem;">Loading post&hellip;</p>';
    bindBackAndArticleEvents(root);

    // "no-cache" makes the browser ask the server whether the post changed, so an edited post
    // shows up on a plain reload instead of a stale cached copy.
    fetch(filePath, { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (mdText) {
        root.innerHTML = buildPostArticleHtml(post, mdText, index);
        bindBackAndArticleEvents(root);
      })
      .catch(function () {
        if (isFileProtocol) {
          renderLocalFileFallback(root, post, filePath, index);
        } else {
          root.innerHTML =
            '<a class="back-link" id="back-to-home" href="' +
            esc(homeHref()) +
            '">&larr; All posts</a>' +
            '<div class="empty-posts">' +
            "<p>Could not find <code>" +
            esc(filePath) +
            "</code>. Make sure the Markdown file exists in your <code>posts/</code> folder.</p>" +
            "</div>";
          bindBackAndArticleEvents(root);
        }
      });
  }

  /**
   * Local `file://` preview helper: browsers block `fetch()` over `file://`,
   * so let the author pick or drop their `.md` file to preview with zero server setup.
   */
  function renderLocalFileFallback(root, post, expectedPath, index) {
    root.innerHTML =
      '<a class="back-link" id="back-to-home" href="' +
      esc(homeHref()) +
      '">&larr; All posts</a>' +
      '<div class="local-preview-box" id="md-dropzone">' +
      "<p><strong>Local browser preview (<code>file://</code>)</strong></p>" +
      "<p>On GitHub Pages, <code>" +
      esc(expectedPath) +
      "</code> loads automatically. When opening <code>index.html</code> directly from disk, browsers block automatic file reads — select or drop the Markdown file below to preview it:</p>" +
      '<label class="local-preview-btn">' +
      "Choose Markdown file (.md)" +
      '<input type="file" id="md-file-input" accept=".md,.markdown,.txt" hidden>' +
      "</label>" +
      "</div>";

    bindBackAndArticleEvents(root);
    bindFilePicker(root, post, index);
  }

  function renderDraftPreviewer(root) {
    document.title = "Markdown Draft Preview — " + (config.name || "Blog");
    var draftPost = { slug: "draft", title: "", date: "Draft Preview", tags: ["Preview"] };

    root.innerHTML =
      '<a class="back-link" id="back-to-home" href="' +
      esc(homeHref()) +
      '">&larr; Back home</a>' +
      '<div class="local-preview-box" id="md-dropzone">' +
      "<p><strong>Local Markdown Draft Previewer</strong></p>" +
      "<p>Select or drag-and-drop any <code>.md</code> file (such as <code>posts/_template.md</code>) to preview how it will look on your blog.</p>" +
      '<label class="local-preview-btn">' +
      "Open .md file" +
      '<input type="file" id="md-file-input" accept=".md,.markdown,.txt" hidden>' +
      "</label>" +
      "</div>" +
      '<div id="draft-output"></div>';

    bindBackAndArticleEvents(root);
    bindFilePicker(root, draftPost, -1, document.getElementById("draft-output"));
  }

  function bindFilePicker(root, post, index, customTarget) {
    var input = document.getElementById("md-file-input");
    var dropzone = document.getElementById("md-dropzone");

    function handleFile(file) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var mdText = String(ev.target.result || "");
        var parsed = window.MarkdownPipeline.render(mdText);
        var previewPost = {
          slug: post.slug,
          title: post.title || parsed.meta.title || file.name.replace(/\.(md|markdown|txt)$/i, ""),
          date: post.date || parsed.meta.date || "",
          tags: post.tags || []
        };
        var target = customTarget || root;
        target.innerHTML = buildPostArticleHtml(previewPost, mdText, index);
        bindBackAndArticleEvents(target);
      };
      reader.readAsText(file);
    }

    if (input) {
      input.addEventListener("change", function () {
        if (input.files && input.files[0]) handleFile(input.files[0]);
      });
    }

    if (dropzone) {
      dropzone.addEventListener("dragover", function (e) {
        e.preventDefault();
      });
      dropzone.addEventListener("drop", function (e) {
        e.preventDefault();
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFile(e.dataTransfer.files[0]);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     App Entry
     ------------------------------------------------------------------------ */

  function renderApp() {
    var root = document.getElementById("app");
    if (!root) return;
    var route = getRoute();

    if (route.view === "preview") {
      renderDraftPreviewer(root);
    } else if (route.view === "post" && route.slug) {
      renderPostView(root, route.slug);
    } else {
      renderHome(root);
    }
  }

  initTheme();
  initChrome();
  renderApp();
  loadPostMeta().then(function () {
    var container = document.getElementById("posts-container");
    if (container) {
      container.innerHTML = renderPostListItems();
      bindPostLinks(container);
    }
  });

  window.addEventListener("popstate", renderApp);
  window.addEventListener("hashchange", function () {
    if (isFileProtocol || window.location.hash === "#preview" || /^#\/?post\//.test(window.location.hash)) {
      renderApp();
    }
  });
})();
