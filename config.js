/**
 * Site Configuration
 * ------------------
 * Edit this file to customize your name, bio, social links, and blog posts.
 * No build step is required — just save and refresh your browser (or git push).
 */
window.SITE_CONFIG = {
  // Basic site identity
  name: "Your Name",
  tagline: "Building small AI experiments & practical tools.",
  siteTitle: "Your Name — Notes & AI Projects",
  description: "Personal homepage and notes on AI side projects.",

  // Optional avatar image path (e.g., "assets/avatar.jpg"). Leave "" to hide.
  avatar: "",

  // About Me section (each string renders as a paragraph; inline HTML links are supported)
  about: [
    "Hi, I'm <strong>Your Name</strong>. Welcome to my corner of the internet where I document small AI side projects, weekend prototypes, and things I learn along the way.",
    "I'm currently interested in applied LLMs, lightweight agents, and turning research ideas into simple, useful tools."
  ],

  // Social / contact links (leave any field "" to hide it automatically)
  links: {
    github: "https://github.com/yourusername",
    twitter: "",      // e.g. "https://x.com/yourusername"
    linkedin: "",     // e.g. "https://linkedin.com/in/yourusername"
    email: ""         // e.g. "mailto:you@example.com"
  },

  // Blog / Projects section customization
  postsHeading: "AI Projects & Notes",
  emptyPostsMessage: "No posts published yet — write-ups on upcoming AI side projects will live here.",

  /**
   * Blog Posts
   * ----------
   * To publish a post:
   * 1. Create a Markdown file in `posts/`, e.g. `posts/my-first-project.md`
   *    (see `posts/_template.md` for formatting examples).
   * 2. Add an entry to the `posts` array below (newest first).
   */
  posts: [
    {
      slug: "format-sample",
      title: "Format sample — looped vs. untied models on the cup game",
      date: "2026-12-01",
      summary: "A short post that sets the blog's format: figures, side notes, margin comments, tables and math.",
      tags: ["Looped transformers", "Format"]
    },
    /*
    {
      slug: "my-first-project",                 // Loads posts/my-first-project.md
      title: "My First AI Side Project",
      date: "2026-11-12",                       // YYYY-MM-DD
      summary: "A short one-sentence overview shown on the homepage.",
      tags: ["LLM", "Python"],                  // Optional tags
      repo: "https://github.com/you/project",   // Optional GitHub repo link
      demo: ""                                  // Optional live demo URL
    }
    */
  ]
};
