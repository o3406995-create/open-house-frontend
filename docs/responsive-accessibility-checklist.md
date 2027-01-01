# Responsive and accessibility checklist

Two kinds of checks protect the screens of OpenHouse:

- **Automated** (runs in `npm test`, and so in CI on every pull request). Each page and each form is read by
  [axe-core](https://github.com/dequelabs/axe-core) in jsdom, and the layout classes of the shell are checked.
- **Manual** (this file). A browser is needed for what jsdom cannot do: lay out the page at a width, measure
  colour contrast, and move with the keyboard.

Do the manual checklist before a release and when a pull request changes a layout, a form, a colour or a page.

## What the automated checks cover

| Check | Where |
|---|---|
| Names, labels, roles, ARIA use, headings, lists, images, link and button names (axe rules) for every page that has a page test, with data, and the empty and error states of the lists | the `accessibility` block at the end of each page test |
| The forms behind the page tests that replace them with a stand-in: agent profile, admin agent editor, note editor (also while a note is written or edited) | `profileEditor`, `adminAgentEditor`, `noteEditor` tests |
| The shell for a visitor and a signed-in user, the open menu, login, register, contact, and the small forms | `src/__tests__/accessibility.test.tsx` |
| Every field has a label or an `aria-label` (a placeholder alone is not accepted) | `src/test/a11y.ts` |
| The grid is 4 columns, then 12 from `sm`, with side padding; the links are hidden below `md` and the menu button from `md`; the menu button has a name, `aria-expanded` and `aria-controls`; following a link closes the menu | `accessibility.test.tsx` |

What jsdom cannot see is not checked there: colour contrast, the size of targets, anything that depends on the
style sheet, focus order and focus visibility, and the pages `SearchPage` and `PropertyDetailsPage` (they depend on
the map and the gallery). Use the lists below for those.

Run only the automated checks:

```bash
npx jest -t "accessibility|responsive"
```

When a check fails, the message names the axe rule, the help text and the HTML of the element.

## Widths

The breakpoints come from `@westpac/style-config`: `sm` 768px, `md` 992px, `lg` 1200px, `xl` 1584px. Check each page
at these widths, with the browser's responsive mode (or a real phone for the first one):

| Width | What it stands for |
|---|---|
| 320px | The smallest phone. Content must reflow with no sideways scrolling. |
| 375px | A common phone. |
| 767px and 768px | Just under and at `sm`: 4 columns become 12. |
| 991px and 992px | Just under and at `md`: the menu button gives way to the links. |
| 1200px | `lg`: the links get more room, the bar's search box appears. |
| 1584px and wider | `xl`: the links stay on one line. |

## Per width, for every page

- [ ] No horizontal scrollbar for the page (a table or map may scroll inside its own box).
- [ ] Nothing is cut off, overlapped or hidden behind another element; long names, addresses and e-mails wrap.
- [ ] The bar: below 992px the links are in the menu; the menu opens, closes, and closes after a link is followed.
- [ ] Text stays readable (about 16px for body text on a phone) and buttons are easy to hit (at least 24 by 24 CSS
      pixels, with room between neighbours; 44px is better for the main actions).
- [ ] Images keep their shape and never push the page wider.
- [ ] Cards, rows and the pagination bar stack or wrap in a way that keeps the order of reading.

## Per page, with the keyboard only

Use Tab, Shift+Tab, Enter, Space, Escape and the arrow keys. Do not use the mouse.

- [ ] Every link, button and field can be reached, in an order that matches the order on screen.
- [ ] The focus is always visible, and never lost behind the bar or an open box.
- [ ] Nothing traps the focus; Escape closes a menu, a dropdown and a picker, and the focus goes back to what opened it.
- [ ] Every action that works with the mouse works with the keyboard (save a property, add to My Open Houses, mark as
      attended, remove, edit a note, turn the pages, choose an agency).
- [ ] The map has a way to reach the same properties without the map (the list).

## Per page, with a screen reader (VoiceOver on macOS, once per release)

- [ ] The page has one `h1`, and the headings go down one level at a time.
- [ ] The landmarks are named: the bar, the main area, the search; two navigations have different names.
- [ ] Buttons that show only an icon have a name (bell, menu, remove, edit, map controls).
- [ ] Each field is read with its label; an error is read when it appears, and is joined to its field.
- [ ] A change that happens without a page load is announced: saved, removed, error, loading (`role="status"` and
      `role="alert"`).
- [ ] Images that carry meaning have a text alternative; pictures that only decorate have an empty one.
- [ ] The charts of the analytics page have a text alternative with the same figures.

## Colour and size (browser tools)

Lighthouse, or the axe DevTools extension, gives the colour contrast automatically. Run it on each page, in each
state that looks different (loading, empty, error, with data), and look at the result by hand for text over images.

- [ ] Text has a contrast of at least 4.5:1 (3:1 for large text), against its real background.
- [ ] Borders of fields, icons that carry meaning, and focus rings have at least 3:1.
- [ ] Nothing depends on colour alone: a status, an error and an unread mark also have a word or a shape.
- [ ] At 200% browser zoom, and with the text size raised in the browser, the page works and nothing is cut off.
- [ ] With reduced motion on in the system settings, nothing moves in a way that cannot be stopped.

## Pages

Check each of these (the route, and who can see it):

| Route | Who | Notes |
|---|---|---|
| `/` | signed in | Search: map, filters, results. Edge to edge, no grid. |
| `/properties/:externalId` | signed in | Gallery, summary, open houses, save and note. |
| `/agents` | signed in | Search by area, agencies, agents. |
| `/agents/:agentId` | signed in | Profile and contact links. |
| `/my-open-houses` | user | Tabs, map, notes. |
| `/saved-properties` | user | List, notes, pagination. |
| `/notifications` | signed in | List, mark as read. |
| `/my-properties` and `/my-properties/:trackedId/analytics` | agent | List, charts, period buttons. |
| `/my-profile` | agent | The profile form. |
| `/admin` and `/admin/agents/:agentId` | admin | Accounts list, filters, agent editor. |
| `/login`, `/register` | visitor | Forms. |
| `/contact-us` | everyone | The form: three boxes, the count under the message, the thanks after a send, and the message when it was not sent. |

## Record of a pass

Copy this table into the pull request or the release notes, and fill it in.

| Page | Widths | Keyboard | Screen reader | Contrast | Problems found |
|---|---|---|---|---|---|
| | | | | | |

## When a new page or form is added

- Add an `accessibility` test that renders it with data, next to its page test (copy a block from any page test).
- Give every field a `Label` (or an `aria-label`), every icon-only button a name, and every list or card one heading
  level below its page title.
- Add the route to the list above.
