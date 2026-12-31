/** Shows the newest posts of one source, or of all, and more of them on demand. */
export function startFilter() {
  const filter = document.querySelector<HTMLElement>(".filter");
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-filter]")];
  const list = document.querySelector<HTMLElement>(".posts");
  const more = document.querySelector<HTMLButtonElement>("#more");
  const posts = [...document.querySelectorAll<HTMLElement>("[data-from]")];

  if (!filter || !list || !more) return;

  const step = Number(list.dataset.shown);

  let source = "all";
  let most = step;

  const wanted = () => posts.filter((post) => source === "all" || post.dataset.from === source);

  const show = () => {
    const shown = new Set(wanted().slice(0, most));

    for (const post of posts) post.hidden = !shown.has(post);

    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === source));
    }

    more.hidden = wanted().length <= most;
  };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      source = button.dataset.filter ?? "all";
      most = step;
      show();
    });
  }

  more.addEventListener("click", () => {
    const next = wanted()[most];

    most += step;
    show();

    // Whoever uses a keyboard goes on reading at the first new one.
    next?.querySelector("a")?.focus();
  });

  filter.hidden = false;
  show();
}
