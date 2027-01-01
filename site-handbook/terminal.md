# Terminal

The terminal at `/terminal/` answers from the same data as the pages. `answers.ts` finds the answer to a
text, and `scripts/talk.ts` prints it.

## An Answer

An answer has parts, which are sentences or rows, and may have:

- `head`: a title with a drawing from `world/signs.ts`;
- `look`: how rows stand, as lines, `cards`, a `table`, or `files`;
- `hasCode`: shows the QR code of the page with all links;
- `next`: commands to go on with. Each has to work, which a test checks;
- `action`: something that happens on the screen, such as Pyro running by.

Text goes into rows as text. Never build HTML from it.

## Add A Command

1. Add the topic to `files` in `answers.ts`, or a small command to the list below it.
2. Add it to `COMPLETIONS`, so that Tab knows it.
3. Think of how people ask for it in a sentence, and add those words.

## Add A Secret

Secrets are in `secrets.ts` and on no list. Each has an answer, a riddle, and two hints. The third hint,
with the first letter and the length, is made by itself. Somebody who never heard of the word must be able
to find it with all three.

Riddles come from a shuffled pack, so none returns before all others were asked. Found ones are kept in the
browser.
