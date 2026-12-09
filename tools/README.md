# Website index command

From the website folder:

```powershell
.\tools\build\x64\Release\website-index.exe .
```

The optional argument is the website folder. With no argument, the current folder is used. The command regenerates `website-index.js`; it does not change the original documents.

The generated bundle contains the website's Markdown documents, the existing CV and case-study JSON articles, the homepage data, their illustrations, the website documentation and its screenshot collection, and a word-to-document index. Browser navigation and filtering consume this local bundle. Existing engine resources remain in their existing initial-load packages.

The command calls LLC's existing `pathList`, `pathNodePath`, path-content `getWordDict`, Base64 and file I/O facilities. The browser filter retains the Obelisco consumer's union of matching word postings, followed by category filtering. No server is required.

To build, set `LLCSourceDir` to an existing LLC source directory containing `llc_index_path.h`, then build `website_index.slnx` / `website_index` in Release x64 through the workspace's established `operations/tools/build.bat` interface. The project references those source files without copying or modifying LLC. Build products are under `tools/build/`.

Markdown display uses the vendored Marked 18.4.1 browser build; its license is in `vendor/marked.LICENSE.md`. The existing `article.js` renderer displays the JSON articles.

GitHub Pages publishes this already-built static site using the root .nojekyll marker. It keeps the vendored browser renderer and original document paths available without Jekyll processing. See https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site .
