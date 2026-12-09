"use strict";

// The site's Markdown uses headings, paragraphs, lists, tables, code and links.
function renderMarkdown(text, main) {
  const inline = value => value.replace(/`([^`]+)`|(!?)\[([^\]]*)\]\(([^\s)]+)\)|(\*\*|__)(.+?)\5|(\*|_)([^*_]+)\7|[&<>"]/g, (match, code, image, label, url, strong, bold, emphasis, italic) => {
    if(code !== undefined) return element("code", "", code).outerHTML;
    if(label !== undefined) { const node = image ? element("img") : link("", url); if(image) { node.src=url; node.alt=label; node.loading="lazy"; } else node.innerHTML=inline(label); return node.outerHTML; }
    if(strong || emphasis) return "<"+(strong?"strong":"em")+">"+inline(bold??italic)+"</"+(strong?"strong":"em")+">";
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[match];
  });
  text.replace(/\r\n?/g,"\n").split(/(^```[^\n]*\n[\s\S]*?^```[ \t]*$)/gm).forEach((part,index) => {
    if(index%2) { const pre=element("pre"); pre.append(element("code","",part.slice(part.indexOf("\n")+1,part.lastIndexOf("\n")))); main.append(pre); return; }
    part.split(/\n\s*\n/).filter(block=>block.trim()).forEach(block => {
      if(/^\s*</.test(block)) { main.insertAdjacentHTML("beforeend",block); return; }
      const heading=block.match(/^(#{1,6}) (.*)$/), rows=block.trim().split("\n"); let node;
      if(heading) { node=element("h"+heading[1].length); node.id=heading[2].toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,"").replace(/\s+/g,"-"); node.innerHTML=inline(heading[2]); }
      else if(/^\|[ :|\-]+\|$/.test(rows[1]||"")) {
        const align=rows[1].slice(1,-1).split("|").map(cell=>cell.trim().endsWith(":")?(cell.trim().startsWith(":")?"center":"right"):"left");
        node=element("table"); node.innerHTML=rows.filter((_row,i)=>i!==1).map((row,i)=>(i?"":"<thead>")+"<tr>"+row.trim().slice(1,-1).split("|").map((cell,column)=>"<"+(i?"td":"th scope=\"col\"")+" style=\"text-align:"+align[column]+"\">"+inline(cell.trim())+"</"+(i?"td":"th")+">").join("")+"</tr>"+(i?"":"</thead><tbody>")).join("")+"</tbody>";
      } else if(/^\s*(?:[-*+]|\d+[.)]) /.test(block)) {
        node=element(/^\d/.test(block)?"ol":"ul"); block.split(/\n(?=\S)/).forEach(item=>{const lines=item.split("\n"),entry=element("li"); entry.innerHTML=inline(lines.shift().replace(/^\s*(?:[-*+]|\d+[.)]) /,"")); if(lines.length)renderMarkdown(lines.join("\n").replace(/^ {2,4}/gm,""),entry); node.append(entry);});
      } else if(/^>/.test(block)) { node=element("blockquote"); renderMarkdown(block.replace(/^> ?/gm,""),node); }
      else if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(block.trim())) node=element("hr");
      else { node=element("p"); node.innerHTML=inline(block); }
      main.append(node);
    });
  });
}

function renderArticle(data, main = document.getElementById("article-main")) {
  if(main.id === "article-main") {
    document.title = data.title;
    const header = document.getElementById("article-header");
    Object.entries(data.navigation).forEach(([title,url])=>header.append(link(title,url)));
  }
  main.append(element("h1", "", data.title));
  main.append(element("p", "label", data.subtitle));
  for(const section of data.sections) {
    const container = element("section");
    container.append(element("h2", "", section.title));
    for(const block of section.blocks) {
      if(block.type === "paragraph")
        container.append(element("p", "", block.text));
      else if(block.type === "list") {
        const list = element(block.ordered ? "ol" : "ul");
        for(const item of block.items) {
          const entry = element("li");
          appendTextParts(entry, item);
          list.append(entry);
        }
        container.append(list);
      }
      else if(block.type === "positions") {
        for(const position of block.items) {
          const entry = element("div", "cv-position");
          entry.append(element("h3", "", position.title));
          if(position.role)
            entry.append(element("p", "role", position.role));
          const list = element("ul");
          for(const item of position.details) {
            const detail = element("li");
            appendTextParts(detail, item);
            list.append(detail);
          }
          entry.append(list);
          container.append(entry);
        }
      }
      else if(block.type === "table") {
        const table = element("table", "article-table");
        const head = element("thead");
        const headings = element("tr");
        for(const title of block.columns) {
          const cell = element("th", "", title);
          cell.scope = "col";
          headings.append(cell);
        }
        head.append(headings);
        table.append(head);
        const body = element("tbody");
        for(const row of block.rows) {
          const cells = element("tr");
          for(const value of row)
            cells.append(element("td", "", value));
          body.append(cells);
        }
        table.append(body);
        container.append(table);
      }
      else if(block.type === "links") {
        const list = element("ul");
        for(const [title, url] of Object.entries(block.items)) {
          const item = element("li");
          item.append(link(title, url));
          list.append(item);
        }
        container.append(list);
      }
    }
    main.append(container);
  }
}

function appendTextParts(target, value) {
  if(typeof value === "string") {
    target.textContent = value;
    return;
  }
  for(const part of value.parts) {
    if(part.url)
      target.append(link(part.text, part.url));
    else if(part.code)
      target.append(element("code", "", part.code));
    else
      target.append(part.text);
  }
}

document.addEventListener("DOMContentLoaded", () => {if(document.getElementById("article-main"))renderArticle(JSON.parse(articleJSON));});
