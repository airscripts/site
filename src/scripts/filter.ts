/** Shows the newest posts of one source, or of all. */
export function startFilter() {
  const filter = document.querySelector<HTMLElement>(".filter");
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-filter]")];
  const list = document.querySelector<HTMLElement>(".posts");
  const posts = [...document.querySelectorAll<HTMLElement>("[data-from]")];

  if (!filter || !list) return;

  const most = Number(list.dataset.shown);

  const show = (source: string) => {
    const wanted = posts.filter((post) => source === "all" || post.dataset.from === source);
    const shown = new Set(wanted.slice(0, most));

    for (const post of posts) post.hidden = !shown.has(post);

    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === source));
    }
  };

  for (const button of buttons) {
    button.addEventListener("click", () => show(button.dataset.filter ?? "all"));
  }

  filter.hidden = false;
}
