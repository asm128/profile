# Website index command

From the website folder:

```powershell
.\tools\build\x64\Release\website-index.exe .
```

The optional argument is the website folder. With no argument, the current folder is used. The command regenerates `website-index.js`; it does not change the original documents.

The generated bundle contains the website's Markdown documents, the existing CV and case-study JSON articles, the homepage data, their illustrations, the website documentation and its screenshot collection, and a word-to-document index. Browser navigation and filtering consume this local bundle. Existing engine resources remain in their existing initial-load packages.

The command calls LLC's existing `pathList`, `pathNodePath`, path-content `getWordDict`, Base64 and file I/O facilities. The browser filter retains the Obelisco consumer's union of matching word postings, followed by category filtering. No server is required.

To build, set `LLCSourceDir` to an existing LLC source directory containing `llc_index_path.h`, then build `website_index.slnx` / `website_index` in Release x64 through the workspace's established `operations/tools/build.bat` interface. The project references those source files without copying or modifying LLC. Build products are under `tools/build/`.

The existing `article.js` uses plain browser JavaScript to display the site's Markdown and JSON articles. The gallery is a list of image links; its cards are generated when its viewport opens. No third-party browser library or package manager is required.

GitHub Pages publishes this already-built static site using the root .nojekyll marker, preserving the original document paths without Jekyll processing. See https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site .
