# Personal Homepage & AI Projects Blog (`github.io`)

A zero-build, minimalist personal site and Markdown blog designed for GitHub Pages (`https://<username>.github.io`).

- **Zero build step** — pure HTML, CSS, and vanilla JavaScript (`.nojekyll` included).
- **Single config file** — edit your name, bio, social links, and post list in [`config.js`](config.js).
- **Markdown blogging** — write posts as `.md` files in `posts/` with syntax-highlighted code blocks, copy buttons, tables, and KaTeX math (`$...$` and `$$...$$`).
- **Light / Dark theme** — follows system preference by default with a persistent toggle in the header.

---

## Project Structure

```text
.
├── .nojekyll            # Tells GitHub Pages to serve files directly without Jekyll
├── config.js            # Edit your name, About Me bio, links, and posts list here
├── index.html           # Main entry point
├── 404.html             # Minimal 404 page
├── figures/
│   └── <post-slug>/     # One folder per post: figures, their data, the script that made them
├── css/
│   └── style.css        # Light/Dark editorial stylesheet
├── js/
│   ├── markdown.js      # Markdown, frontmatter, KaTeX math & syntax highlighting
│   └── app.js           # Router, theme toggle, homepage & post view renderer
└── posts/
    └── _template.md     # Unlisted post template you can copy for new posts
```

---

## 1. Customize Your Profile

Open `config.js` and update:

- `name`, `tagline`, `siteTitle`, and `description`
- `about` (array of paragraphs for your **About Me** section)
- `links` (`github`, `twitter`, `linkedin`, `email` — leave any field `""` to hide it)
- Optional `avatar` (e.g., `"assets/avatar.jpg"`)

---

## 2. Publish a New Blog Post

1. Copy `posts/_template.md` to a new file in `posts/`, for example:
   ```text
   posts/tiny-rag-agent.md
   ```
   Set the title and date in the post's own header; this is the only place they live:
   ```markdown
   ---
   title: Building a Tiny Local RAG Agent
   date: 2026-11-12
   ---
   ```
2. Register the post in the `posts` array in `config.js` (the homepage sorts posts by date, newest first):
   ```js
   posts: [
     {
       slug: "tiny-rag-agent",               // Loads posts/tiny-rag-agent.md
       summary: "Notes from wiring up hybrid retrieval and tool calling in 200 lines of Python.", // TL;DR: homepage + under the post title
       repo: "https://github.com/yourusername/tiny-rag-agent", // optional
       demo: ""                                                // optional
     }
   ]
   ```
3. Commit and push — your post is immediately live at `https://<username>.github.io/?post=tiny-rag-agent`.

---

## 2b. Figures and side notes

**Figures.** Every post gets its own folder, `figures/<post-slug>/`, holding the figure files plus the data and script that made them (see `figures/looped-recurrent/`). An image on its own line becomes a figure; the quoted title is the caption:

```markdown
![Alt text for screen readers](figures/my-post/chart.svg "**Figure 1.** Caption text.")
```

If `figures/my-post/chart.dark.svg` exists next to it, that version is shown in dark mode.

**Side notes.** Notes sit in the right margin on wide screens and open under the line when tapped on phones.

```markdown
A claim that needs a footnote.[^seeds]     <- numbered footnote
An aside worth a comment.[^-aside]         <- unnumbered margin comment (name starts with "-")

[^seeds]: Footnote text. Inline **Markdown**, links and $math$ work.
[^-aside]: Comment text, shown in italics.
```

Definitions can go anywhere in the post (the end is tidiest); indent continuation lines by 2+ spaces.

---

## 3. Preview Locally

- **Homepage & styling**: Open `index.html` directly in any browser.
- **Draft / Markdown post preview without a local server**: Open `index.html#preview` in your browser and select or drag-and-drop any `.md` file from `posts/` (browsers block automatic `fetch()` over `file://`, whereas GitHub Pages loads `posts/*.md` automatically).
- **Local server (recommended)**: from this folder run
  ```powershell
  python serve.py
  ```
  Then visit `http://127.0.0.1:8000`. `serve.py` is `python -m http.server` plus a `Cache-Control: no-cache` header, so edits to posts, CSS and JS show up on a plain reload (the plain `http.server` lets the browser reuse old CSS/JS for hours).

---

## 4. Deploy to GitHub Pages (`<username>.github.io`)

1. On GitHub, create a new **Public** repository named **`<your-github-username>.github.io`** (leave *"Add a README"* unchecked so it starts empty).
2. Open PowerShell or Git Bash inside this folder and run:

   ```powershell
   git init
   git branch -M main
   git add .
   git commit -m "Initial site"
   git remote add origin https://github.com/<your-github-username>/<your-github-username>.github.io.git
   git push -u origin main
   ```

3. On GitHub, go to your repository's **Settings → Pages**:
   - Under **Build and deployment → Source**, ensure **Deploy from a branch** is selected with branch **`main`** and folder **`/ (root)`**.
4. Within ~1 minute, your site will be live at **`https://<your-github-username>.github.io/`**.
