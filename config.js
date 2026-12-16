/**
 * Site Configuration
 * ------------------
 * Edit this file to customize your name, bio, social links, and blog posts.
 * No build step is required — just save and refresh your browser (or git push).
 */
window.SITE_CONFIG = {
  // Basic site identity
  name: "George Li",
  brand: "gzli929",   // shown at the top left of every page (falls back to name)
  siteTitle: "George Li — Research Notes",

  // Optional avatar image path (e.g., "assets/avatar.jpg"). Leave "" to hide.
  avatar: "",

  // About Me section (each string renders as a paragraph; inline HTML links are supported)
  about: [
    "I'm a researcher interested in data efficiency in LLM training, reasoning in latent space, and multi-agent systems for algorithmic discovery. In a <a href='https://sites.google.com/view/gzli929/home'>previous life</a>, I worked on theoretical computer science at Carnegie Mellon University; during that time, I improved the Bellman-Ford algorithm to run in almost-linear time."
  ],

  // Social / contact links (leave any field "" to hide it automatically)
  links: {
    github: "https://github.com/gzli929",
    twitter: "",      // e.g. "https://x.com/yourusername"
    linkedin: "",     // e.g. "https://linkedin.com/in/yourusername"
    email: ""         // e.g. "mailto:you@example.com"
  },

  // Blog / Projects section customization
  postsHeading: "Posts",
  emptyPostsMessage: "No posts yet.",

  /**
   * Blog Posts
   * ----------
   * To publish a post:
   * 1. Create a Markdown file in `posts/`, e.g. `posts/my-first-project.md`
   *    (see `posts/_template.md` for formatting examples).
   * 2. Add an entry to the `posts` array below.
   * The title and date come from the `title:` and `date:` lines at the top of the
   * post itself, and the homepage lists posts newest first by that date.
   */
  posts: [
    {
      slug: "looped-recurrent",
      summary: "Looped transformers learn to use a recurrent hidden state faster than compute-matched plain transformers on three state-tracking tasks solved without chain-of-thought."
    },
    /*
    {
      slug: "my-first-project",                 // Loads posts/my-first-project.md
      summary: "A short TL;DR, shown on the homepage and under the post's title.",
      repo: "https://github.com/you/project",   // Optional GitHub repo link
      demo: ""                                  // Optional live demo URL
    }
    */
  ]
};
