# Click-to-edit CMS

A small visual editor for a static Next.js site. Open the editor, click any
text on the page, type, and the page updates as you type. No admin forms to
build and no list of fields to register: if a component renders a piece of
content, that piece can be edited.

**Live demo:** https://bawanxg.github.io/click-to-edit-cms/ (the editor is at
[`/admin/`](https://bawanxg.github.io/click-to-edit-cms/admin/))

The demo site is **Juniper Café**, a made-up café with a hero, a menu with
prices, an about section, opening hours and contact details.

> This demo stores your edits in your browser only (localStorage). There is
> no login and no server, and nothing you type is sent anywhere.

## How it works

1. **One content object.** Every word on the site lives in
   [`src/content.ts`](src/content.ts), a single typed object.
2. **Edits are patches.** An edit is saved as `path → new value`, for
   example `{ "menu.items.1.price": 5.25 }`. Patches are laid over the
   content object without changing it ([`src/cms/patches.ts`](src/cms/patches.ts)).
3. **Invisible tags.** The editor shows the site in an iframe with
   `?edit=1`. In that mode every string gets a few zero-width characters
   appended that spell out its path ([`src/cms/stega.ts`](src/cms/stega.ts)).
   They take up no space on screen, but they are in the DOM.
4. **Click to find the field.** When you click text in the preview, the
   iframe reads the tag back out of the clicked text and tells the editor
   which path it belongs to, using `postMessage`.
5. **Values that cannot be tagged** (the prices, which are numbers, and
   the email, which is used in a `mailto:` link) carry a
   `data-cms-path` attribute instead.

```mermaid
sequenceDiagram
    participant E as Editor (/admin)
    participant P as Preview iframe (/?edit=1)
    participant C as content.ts + patches

    P->>C: read content, apply patches
    C-->>P: "Juniper Café" + zero-width tag for "hero.title"
    Note over P: renders the text, tag is invisible
    P->>E: cms:ready
    E->>P: cms:patches (saved edits from localStorage)
    Note over P: user clicks the heading
    P->>P: decode tag in clicked text -> "hero.title"
    P->>E: cms:select { path: "hero.title" }
    Note over E: side panel shows an input for hero.title
    E->>E: user types, patch saved to localStorage
    E->>P: cms:patches { "hero.title": "..." }
    P->>C: re-apply patches, re-render
```

What a tagged string looks like (the tag is shown here as `[…]`):

```
"Juniper Café" + START + 4 invisible digits per byte of "hero.title" + END
 visible text      └──────────────── invisible ────────────────┘
```

The public site (`/` without `?edit=1`) never tags anything. It shows the
original content, plus any edits saved in your browser, so you can open the
site in a new tab and see your changes.

## Run it locally

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev       # http://localhost:3000 and http://localhost:3000/admin/
npm test          # unit tests for the tags and the patches (Vitest)
npm run build     # static export into out/
```

## Deploy to GitHub Pages

The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
runs the tests, builds the static export with
`NEXT_PUBLIC_BASE_PATH=/click-to-edit-cms`, and publishes `out/` to GitHub
Pages on every push to `main`.

1. Push the repository to GitHub as `click-to-edit-cms`.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow by hand from the **Actions** tab).

If the repository has a different name, change `NEXT_PUBLIC_BASE_PATH` in the
workflow to match. To host at the root of a domain, leave it unset.

## Project structure

```
src/
  content.ts              all site text, as one typed object
  app/
    layout.tsx            HTML shell and page metadata
    page.tsx              the public page
    admin/page.tsx        the editor page
    globals.css           Tailwind
  components/
    CafePage.tsx          the café site; reads everything from useContent()
  cms/
    stega.ts              encode / decode / strip the invisible path tags
    patches.ts            read, write and apply path-level patches (immutable)
    useContent.tsx        ContentProvider + useContent() hook; tags strings in edit mode
    EditBridge.tsx        runs inside the preview: hover outline, click -> path, receives patches
    Editor.tsx            the /admin UI: iframe, side panel, export / import / reset
    protocol.ts           the postMessage message types and an origin check
    storage.ts            load and save patches in localStorage
tests/
  stega.test.ts           tag round-trips, stripping, tagging a whole object
  patches.test.ts         get / set / apply patches, immutability, import validation
.github/workflows/
  deploy.yml              test, build and publish to GitHub Pages
```

## Design notes

- **Why zero-width characters instead of wrapping text in `<span>`s?**
  Components stay plain: `<h1>{hero.title}</h1>`. The tag travels inside the
  string itself, through any component, without changing the markup.
- **Why patches instead of saving the whole object?** The code stays the
  source of truth. If a developer later fixes a typo in a field nobody has
  edited, the fix still shows up.
- **Why are the characters "non-joining"?** Zero-width joiners change how
  Arabic-script letters are drawn. The four digit characters used here do not.
- **Safety.** Patches can only replace values that already exist and must
  keep the same type, paths like `__proto__` are refused, and messages are
  only accepted from the same origin.

## Limits of this demo

This is a teaching-sized version. It edits text and numbers only, and it
saves to localStorage. A production version would add a login, a server
endpoint that publishes the patch file (for example as a `content.json` the
site fetches on load), images, and adding or reordering list items.

---

Built by Bawan Goran. It's a simpler version of the CMS I made for a client's live website.

Licensed under the [MIT License](LICENSE).
