"use strict";

const profileJSON = `{
  "name": "Factor Nine",
  "email": "rgbvillain@gmail.com",
  "navigation": {
    "Services": "#services",
    "Studies": "#studies"
  },
  "hero": {
    "label": "Independent systems consulting",
    "title": "Make complex software cheaper to change.",
    "introduction": "I make software simpler to build, maintain, and change.",
    "experience": {"value": "20+ years", "description": "Software development"},
    "actions": [
      {"title": "Discuss a system", "url": "mailto:rgbvillain@gmail.com?subject=Systems consulting"}
    ]
  },
  "site": {
    "metrics": {
      "navigation_time": {"value": "Measuring…", "description": "Navigation start → profile DOM ready", "compact_description": "Navigation", "comparison": {"value": "Comparing…", "description": "Indicative vs 2.6 s desktop median DOMContentLoaded (Jul 2025)", "source": "https://httparchive.org/reports/loading-speed"}},
      "render_time": {"value": "Measuring render…", "description": "Profile JSON → rendered DOM", "compact_description": "Render", "comparison": {"value": "Comparing…", "description": "Share of this visit’s navigation-to-DOM time"}},
      "source_size": {"value": "Measuring size…", "description": "Homepage source, uncompressed", "compact_description": "Source"},
      "size_comparison": {"value": "Comparing size…", "description": "Versus 2,862 KB desktop median (2025)", "compact_description": "Median"}
    }
  },
  "services": {
    "id": "services",
    "label": "Services",
    "title": "Problems I can help solve",
    "items": {
      "Architecture assessment": "Map ownership, dependencies, failure paths and development costs, then produce a practical improvement plan.",
      "Incremental refactoring": "Extract portable mechanisms and remove duplication without requiring a wholesale rewrite or framework replacement.",
      "Systems implementation": "Build libraries, graphics and simulation systems, firmware, websites and backend services, plus the diagnostics and configuration tools that support them."
    }
  },
  "evidence": {
    "label": "Recorded evidence",
    "title": "Selected codebases",
    "repositories": {
      "framework": {"label": "High-performance framework", "value": "1,277 commits / 46,911 LoC", "description": "403 source files · 24 projects · 2018–2026", "source": "./evidence/repository-history.md"},
      "persistent_data": {"label": "Persistent data system", "value": "122 commits / 1,859 LoC", "description": "12 source files · 5 projects · 2019–2026", "source": "./evidence/repository-history.md"},
      "firmware": {"label": "Firmware codebase", "value": "693 commits / 8,986 LoC", "description": "2 histories · 81 source files · 5 components · 2022–2024", "source": "./analysis/spaceai-firmware/README.md#measured-scope"}
    }
  },
  "studies": {
    "id": "studies",
    "title": "Architecture, history and evidence",
    "subsections": [
      {
        "title": "Programming practice",
        "articles": {
          "Programming conventions and their reasoning": "./programming-conventions.md",
          "When library diagnostics become a test framework": "./when-library-diagnostics-become-a-test-framework.md",
          "The cost of unnecessary engineering: a homepage case study": "./homepage-case-study.html",
          "Every engineering choice spends or saves a budget": "./every-choice-has-a-cost.md"
        }
      },
      {
        "title": "Architecture and evolution",
        "articles": {
          "Firmware system analysis": "./analysis/spaceai-firmware/README.md",
          "System evolution": "./analysis/spaceai-firmware/system-evolution.md",
          "Final system inventory": "./analysis/spaceai-firmware/final-system-inventory.md",
          "Settings and remote management": "./analysis/spaceai-firmware/settings-and-remote-management.md",
          "NIO packet endpoint": "./analysis/spaceai-firmware/packet-endpoint.md",
          "Development lineage": "./analysis/spaceai-firmware/lineage-from-gpftw-to-firmware.md",
          "Architecture versus established frameworks": "./analysis/spaceai-firmware/architecture-versus-frameworks.md"
        }
      },
      {
        "title": "Development evidence",
        "layout": "evidence-columns",
        "articles": {
          "Manual allocation and ownership audit": "./evidence/manual-allocation-audit.md",
          "Repository history scope and counts": "./evidence/repository-history.md",
          "Homepage loading and rendering measurements": "./evidence/homepage-performance.md",
          "RGB commit evidence": "./evidence/rgb-commit-analysis.md",
          "RGB final code review": "./evidence/rgb-final-code-review.md",
          "RGB tutorial repository": "https://github.com/RGBVillain/rgb_tutorial",
          "RGB library repository": "https://github.com/RGBVillain/rgblib",
          "Graphics 101 transcript notes": "./evidence/T03-graphics-101-02-extracted-notes.md",
          "Native Windows API video notes": "./evidence/T04-windows-api-extracted-notes.md",
          "Computación Gráfica playlist inventory": "./evidence/V17-computacion-grafica-playlist-notes.md",
          "Original firmware history": "./evidence/firmware-main-spaceai-log-review.md",
          "Firmware workspace continuation": "./evidence/firmwareworks-log-review.md"
        }
      }
    ]
  }
}`;

const profile = JSON.parse(profileJSON);
const homepageSourceSnapshot = {bytes: 2289288, count: 107};

const appendSectionHeading = (section, data) => {
  section.append(element("div", "label", data.label));
  section.append(element("h2", "", data.title));
};

const homepageSourceSize = async () => {
  const normalizeURL = value => {
    const result = new URL(value, document.baseURI);
    result.hash = "";
    return result.href;
  };
  const sourceURLs = new Set([normalizeURL(location.href)]);
  for(const resource of document.querySelectorAll('link[rel~="stylesheet"][href], script[src]'))
    sourceURLs.add(normalizeURL(resource.href || resource.src));
  const measuredSizes = new Map();
  const navigation = performance.getEntriesByType("navigation")[0];
  const resources = performance.getEntriesByType("resource");
  for(const entry of navigation ? [navigation, ...resources] : resources)
    if(entry.decodedBodySize > 0)
      measuredSizes.set(normalizeURL(entry.name), entry.decodedBodySize);
  if([...sourceURLs].some(url=>!measuredSizes.has(url)))return homepageSourceSnapshot;
  const bytes=[...sourceURLs].reduce((total,url)=>total+measuredSizes.get(url),0);
  return {bytes,count:sourceURLs.size,live:true};
};

const formatSmallerPercentage = value => {
  let decimals = 2;
  while(100 <= Number(value.toFixed(decimals)))
    ++decimals;
  return value.toFixed(decimals);
};

const desktopMedianDOMContentLoadedMs = 2600.0; // HTTP Archive, July 2025 desktop p50.

document.addEventListener("DOMContentLoaded", () => {
  if(!document.getElementById("site-main"))return;
  const renderStarted = performance.now();
  const main = document.getElementById("site-main");
  const hero = element("div", "hero");
  const heroCopy = element("div", "hero-copy");
  heroCopy.append(element("div", "eyebrow", profile.hero.label));
  heroCopy.append(element("h1", "", profile.hero.title));
  heroCopy.append(element("p", "intro", profile.hero.introduction));
  const experience = element("p", "hero-experience");
  experience.append(element("strong", "", profile.hero.experience.value), " · " + profile.hero.experience.description);
  heroCopy.append(experience);
  const actions = element("div", "actions");
  for(const action of profile.hero.actions)
    actions.append(link(action.title, action.url, "button" + (action.secondary ? " secondary" : "")));
  heroCopy.append(actions);
  hero.append(heroCopy);

  const cubeFigure = element("figure", "hero-cube");
  const cubeCanvas = element("canvas");
  cubeCanvas.id = "hero-cube-canvas";
  cubeCanvas.width = cubeCanvas.height = 240;
  const cubeStats = element("figcaption", "cube-stats");
  const cubeFps = element("span", "", "FPS -");
  cubeFps.id = "cube-fps";
  const cubeFrameTime = element("span", "", "Frame - ms");
  cubeFrameTime.id = "cube-frame-time";
  const cubeTooltip = element("span", "cube-tooltip");
  cubeTooltip.id = "cube-tooltip";
  cubeTooltip.setAttribute("aria-hidden", "true");
  cubeStats.append(cubeFps, cubeFrameTime);
  cubeFigure.append(cubeCanvas, cubeStats, cubeTooltip);
  hero.append(cubeFigure);

  main.append(hero);

  const site = element("section", "site-diagnostics");
  const metrics = element("div", "metrics");
  const metricValues = {};
  const metricDescriptions = {};
  const metricComparisons = {};
  for(const [id, data] of Object.entries(profile.site.metrics)) {
    const metric = element("div", "metric");
    metric.title = data.description;
    const metricValue = element("strong", "", data.value);
    const metricDescription = data.source
      ? link(data.description, data.source, "metric-source")
      : element("span", "", data.description);
    metricDescription.dataset.compactDescription = data.compact_description;
    metricValues[id] = metricValue;
    metricDescriptions[id] = metricDescription;
    metric.append(metricValue, metricDescription);
    if(data.comparison) {
      const comparison = element("div", "metric-comparison");
      const comparisonValue = element("strong", "", data.comparison.value);
      const comparisonDescription = data.comparison.source
        ? link(data.comparison.description, data.comparison.source, "metric-source")
        : element("span", "", data.comparison.description);
      metricComparisons[id] = comparisonValue;
      comparison.append(comparisonValue, comparisonDescription);
      metric.append(comparison);
    }
    metrics.append(metric);
  }
  site.append(metrics);
  main.prepend(site);

  const services = element("section");
  services.id = profile.services.id;
  appendSectionHeading(services, profile.services);
  const serviceGrid = element("div", "grid");
  for(const [title, description] of Object.entries(profile.services.items)) {
    const card = element("div", "card");
    card.append(element("h3", "", title));
    card.append(element("p", "", description));
    serviceGrid.append(card);
  }
  services.append(serviceGrid);
  main.append(services);

  const evidence = element("section", "evidence-section");
  appendSectionHeading(evidence, profile.evidence);
  const repositoryList = element("ul", "repository-list");
  for(const data of Object.values(profile.evidence.repositories)) {
    const item = element("li", "repository");
    item.append(element("span", "repository-name", data.label));
    item.append(element("strong", "", data.value));
    item.append(link(data.description, data.source, "metric-source"));
    repositoryList.append(item);
  }
  evidence.append(repositoryList);
  main.append(evidence);

  const studies = element("section");
  studies.id = profile.studies.id;
  studies.append(element("h2", "label studies-title", profile.studies.title));
  const articleColumns = element("div", "articles");
  for(const subsection of profile.studies.subsections) {
    const group = element("details", `article-group ${subsection.layout || ""}`.trim());
    const summary = element("summary");
    summary.append(element("h3", "", subsection.title));
    summary.append(element("span", "article-count", `${Object.keys(subsection.articles).length} articles`));
    group.append(summary);
    const list = element("ul");
    for(const [title, url] of Object.entries(subsection.articles)) {
      const item = element("li");
      item.append(link(title, url));
      list.append(item);
    }
    group.append(list);
    articleColumns.append(group);
  }
  studies.append(articleColumns);
  main.append(studies);

  const footer = document.getElementById("site-footer");
  const identity = element("div", "footer-identity");
  identity.append(link(profile.name, "./index.html", "name"), " · ", link(profile.email, "mailto:" + profile.email));
  const navigation = element("nav");
  for(const [title, url] of Object.entries(profile.navigation))
    navigation.append(link(title, url));
  footer.append(identity, navigation);

  const renderFinished = performance.now();
  const renderDuration = renderFinished - renderStarted;
  metricValues.navigation_time.textContent = `${renderFinished.toFixed(2)} ms`;
  metricValues.render_time.textContent = `${renderDuration.toFixed(2)} ms`;
  const navigationDifference = (1.0 - renderFinished / desktopMedianDOMContentLoadedMs) * 100.0;
  const navigationPercentage = navigationDifference >= 0
    ? formatSmallerPercentage(navigationDifference)
    : Math.abs(navigationDifference).toFixed(2);
  metricComparisons.navigation_time.textContent = `${navigationPercentage}% ${navigationDifference >= 0 ? "below" : "above"} median`;
  metricComparisons.render_time.textContent = renderFinished > 0
    ? `${(renderDuration / renderFinished * 100.0).toFixed(2)}% of total`
    : "Unavailable";
  window.addEventListener("load", async () => {
    const sizeMetric = metricValues.source_size;
    const comparisonMetric = metricValues.size_comparison;
    let source;
    try {
      source = await homepageSourceSize();
    }
    catch {
    }
    if(!(source?.bytes > 0))
      source = homepageSourceSnapshot;
    const difference = (1.0 - source.bytes / 2862000.0) * 100.0; // 2025 HTTP Archive desktop median, in bytes.
    const percentage = difference >= 0 ? formatSmallerPercentage(difference) : Math.abs(difference).toFixed(2);
    sizeMetric.textContent = `${(source.bytes / 1024.0).toFixed(2)} KiB`;
    metricDescriptions.source_size.textContent = `${source.count} ${source.live ? "same-origin" : "published"} source files, uncompressed`;
    comparisonMetric.textContent = `${percentage}% ${difference >= 0 ? "smaller" : "larger"}`;
  }, {once: true});

  initLogo();
});

llc.FileBaseURI=new URL("./ssiege/",document.currentScript.src).href;
window[typeof window.requestIdleCallback==="function"?"requestIdleCallback":"setTimeout"](function () {
 "use strict";
 const canvas = document.getElementById("webgl-canvas"), status = document.getElementById("status");
 const cameraSelect = document.getElementById("camera"), timeControl = document.getElementById("time"), timeValue = document.getElementById("time-value");
 timeControl.setAttribute("aria-label","Solar system time scale");timeControl.insertAdjacentText("beforebegin","Solar ");
 document.getElementById("interface-toggle").addEventListener("click", function () { const hidden=document.body.classList.toggle("interface-hidden");this.setAttribute("aria-checked",String(!hidden)); });
 timeControl.addEventListener("input", function () { timeValue.textContent = Number(timeControl.value).toFixed(2) + "×"; });
 try {
  canvas.width = Math.round(innerWidth * devicePixelRatio); canvas.height = Math.round(innerHeight * devicePixelRatio);
  const device = canvas.getContext("webgl2", {alpha:false, antialias:false});
  if (!device) throw new Error("WebGL2 is unavailable");
  device.clearColor(0,0,0,1);device.clear(device.COLOR_BUFFER_BIT);
  const world = {SolarSystem:new llc.SEnginePlanetarySystem(), Camera:new llc.SCamera(), ShipCore:llc.EID_INVALID, ShipRing:llc.EID_INVALID, ShipEngines:[], ShipWeapons:[], Engine:new llc.SEngine()};
  world.Engine.WebTrueScale=true;
  world.Engine.WebTextureSources=JSON.parse(document.getElementById("planet-texture-data").textContent);
  llc.rasterFontDefaults(world.Engine.Scene.Graphics.Fonts);
  if (ssg.ssiegeGameSetup(world) < 0) throw new Error("ssiegeGameSetup failed");
  world.Engine.Update(0);
  world.SolarSystem.PlanetarySystem.Body.Keys.forEach((name,index)=>{if(name==="Earth")return;const option=document.createElement("option");option.value="body-"+index;option.textContent=name;cameraSelect.insertBefore(option,cameraSelect.querySelector('[value="game"]'));});
  let game = new ghg.SGalaxyHell(); game.PilotsReset();
  if (ghg.solarSystemSetup(game,new llc.n2(canvas.width,canvas.height,llc.u1_t),true) < 0) throw new Error("Galaxy Hell setup failed");
  game.ShipState.Engine.Update(0);
  const nativeCoreUnit=world.Engine.Integrator.BoundingVolumes[world.Engine.GetRigidBody(world.ShipCore)].HalfSizes.x*2;
  const earthNode=world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[3]);
  const earthDiameter=world.Engine.Scene.RenderNodes.BaseTransforms[earthNode].NodeSize.x;
  // Preserve the website's Earth-relative fleet calibration in a render domain.
  world.WebShipScale=earthDiameter*.01/.01554;
  world.WebShipDomain=new llc.m4(null,llc.f3_t);world.WebShipDomain.Scale(new llc.n3(world.WebShipScale,world.WebShipScale,world.WebShipScale,llc.f3_t),true);
  world.WebShipNodes=new Set(world.Engine.Entities.Entities.slice(world.ShipCore).map(entity=>entity.RenderNode).filter(node=>node!==llc.EID_INVALID));
  world.WebSceneOrigin=new llc.n3(0,0,0,llc.f3_t);
  const coreUnit=nativeCoreUnit*world.WebShipScale;
  const gameCoreUnit = game.ShipState.Engine.Integrator.BoundingVolumes[game.ShipState.Engine.GetRigidBody(game.ShipState.ShipCoreEntity[0])].HalfSizes.x * 2;
  const gameScale=coreUnit/gameCoreUnit,gameLocalScale=nativeCoreUnit/gameCoreUnit,gameDomain=new llc.m4(null,llc.f3_t);
  gameDomain.Scale(new llc.n3(gameScale,gameScale,gameScale,llc.f3_t),true);
  const gameInput = {KeyboardCurrent:{KeyState:new Uint8Array(256)}};
  let controller = game.ShipControllers[0];
  cameraSelect.addEventListener("change",()=>{Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);});
  const pauseButton=document.getElementById("pause-game");
  const gameTimeLabel=document.createElement("label"),gameTimeName=document.createElement("span"),gameTimeControl=timeControl.cloneNode(false),gameTimeValue=document.createElement("output");
  gameTimeLabel.className="game-time-control";gameTimeLabel.htmlFor="game-time";gameTimeName.textContent="Game time";gameTimeControl.id="game-time";gameTimeControl.value=String(game.CustomTimeScale??1);gameTimeControl.setAttribute("aria-label","Game time scale");gameTimeValue.setAttribute("for","game-time");gameTimeValue.textContent=Number(gameTimeControl.value).toFixed(2)+"×";gameTimeLabel.append(gameTimeName,gameTimeControl,gameTimeValue);pauseButton.before(gameTimeLabel);
  gameTimeControl.addEventListener("input",()=>{game.CustomTimeScale=Number(gameTimeControl.value);gameTimeValue.textContent=game.CustomTimeScale.toFixed(2)+"×";});
  const quickPause=document.createElement("button");quickPause.id="scene-pause";quickPause.type="button";document.getElementById("game-menu").before(quickPause);
  function showPauseState(){const paused=Boolean(game.PlayState.GlobalState.Paused);pauseButton.textContent=paused?"Resume":"Pause";quickPause.textContent=paused?"▶":"Ⅱ";quickPause.title=paused?"Resume game":"Pause game";quickPause.setAttribute("aria-label",quickPause.title);quickPause.setAttribute("aria-pressed",String(paused));}
  quickPause.addEventListener("click",()=>pauseButton.click());showPauseState();
  const saveButton=document.createElement("button"),loadButton=document.createElement("button"),saveNotice=document.createElement("output");saveButton.id="save-game";saveButton.type="button";saveButton.textContent="Save game";loadButton.id="load-game";loadButton.type="button";loadButton.textContent="Load game";saveNotice.id="game-save-notice";saveNotice.setAttribute("aria-live","polite");pauseButton.after(saveButton,loadButton,saveNotice);
  const saveKey="factor-nine-galaxy-hell-v1",autoSaveKey=saveKey+"-autosave",stateTypes=new Map(),stateFunctions=new Map();
  Object.entries({llc,ghg,ssg}).forEach(([space,values])=>Object.entries(values).forEach(([name,value])=>{if(typeof value==="function"&&!stateFunctions.has(value)){const id=space+"."+name;stateFunctions.set(value,id);stateTypes.set(id,value);}}));
  Object.entries({Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,BigUint64Array,BigInt64Array,Number,Boolean,BigInt}).forEach(([name,type])=>{stateTypes.set(name,type);if(!stateFunctions.has(type))stateFunctions.set(type,name);});
  function saveGame(announce=true){
   try{
    const snapshot={version:1,savedAt:Date.now(),game,players,camera:cameraSelect.value};
    const text=JSON.stringify(snapshot,function(key,value){
     if(["DrawCache","RenderCache","PNGCache","Graphics","FontManager"].includes(key))return undefined;
     if(key==="Paused")return true;
     if(typeof value==="bigint")return {$bigint:String(value)};
     if(typeof value==="number"&&(!Number.isFinite(value)||Object.is(value,-0)))return {$number:Object.is(value,-0)?"-0":String(value)};
     if(typeof value==="function"){const id=stateFunctions.get(value);if(!id)throw new Error("Unregistered game function");return {$function:id};}
     if(ArrayBuffer.isView(value)){const encoded=[];if(llc.base64Encode(new Uint8Array(value.buffer,value.byteOffset,value.byteLength),encoded)<0)throw new Error("Game data encoding failed");return {$typed:value.constructor.name,bytes:encoded.map(byte=>String.fromCharCode(byte)).join("")};}
     if(value&&typeof value==="object"&&stateFunctions.has(value.constructor)){const id=stateFunctions.get(value.constructor);return Array.isArray(value)?{$type:id,items:Array.from(value)}:{$type:id,fields:{...value}};}
     return value;
    });
    localStorage.setItem(announce?saveKey:autoSaveKey,text);loadButton.disabled=false;canvas.dataset.saveBytes=String(text.length);canvas.dataset.savedAt=String(snapshot.savedAt);canvas.dataset.saveError="";saveNotice.textContent=announce?"Saved in this browser":"Progress saved automatically";return true;
   }catch(error){canvas.dataset.saveError=error.message;saveNotice.textContent="Could not save: "+error.message;return false;}
  }
  function loadGame(announce=true){
   try{
    const text=localStorage.getItem(announce?saveKey:autoSaveKey)||localStorage.getItem(announce?autoSaveKey:saveKey);if(!text)return false;
    const snapshot=JSON.parse(text,(_key,value)=>{
     if(!value||typeof value!=="object")return value;
     if(value.$bigint!==undefined)return BigInt(value.$bigint);
     if(value.$number!==undefined)return value.$number==="-0"?-0:Number(value.$number);
     if(value.$function!==undefined){const fn=stateTypes.get(value.$function);if(!fn)throw new Error("Saved game function is unavailable");return fn;}
     if(value.$typed!==undefined){const type=stateTypes.get(value.$typed),bytes=[];if(!type||llc.base64Decode(value.bytes,bytes)<0)throw new Error("Saved game data is invalid");return new type(Uint8Array.from(bytes).buffer);}
     if(value.$type!==undefined){const type=stateTypes.get(value.$type);if(!type)throw new Error("Saved game type is unavailable");return value.items?Object.setPrototypeOf(value.items,type.prototype):Object.assign(Object.create(type.prototype),value.fields);}
     return value;
    });
    if(snapshot.version!==1||!(snapshot.game instanceof ghg.SGalaxyHell)||!snapshot.game.ShipState.SpaceshipManager.ShipCores.length)throw new Error("Saved game is incomplete");
    const restored=snapshot.game;restored.DrawCache=new ghg.SGalaxyHellDrawCache();restored.ShipState.Engine.Scene.Graphics=game.ShipState.Engine.Scene.Graphics;restored.DecoState.FontManager=game.DecoState.FontManager;restored.ShipState.Engine.Scene.RenderCache=new llc.SEngineRenderCache();restored.ShipState.Engine.PNGCache=new llc.SPNGData();restored.PlayState.GlobalState.Paused=true;
    gameRenderer.ReleaseDeviceResources();if(gameRenderer.Initialize(device)<0)throw new Error("Saved scene could not be displayed");gameRenderer.WebProjectilePresentation=true;
    game=restored;controller=game.ShipControllers[0];Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);snapshot.players.forEach((pilot,index)=>{Object.assign(players[index],pilot);});document.getElementById("player-count").value=String(game.PlayState.Constants.Players);cameraSelect.value=snapshot.camera;gameTimeControl.value=String(game.CustomTimeScale??1);gameTimeValue.textContent=Number(gameTimeControl.value).toFixed(2)+"×";updatePilotNames();showPauseState();canvas.dataset.loadedAt=String(snapshot.savedAt);canvas.dataset.loadError="";saveNotice.textContent=announce?"Loaded · paused":"Saved game ready · paused";return true;
   }catch(error){canvas.dataset.loadError=error.message;saveNotice.textContent="Could not load: "+error.message;return false;}
  }
  saveButton.addEventListener("click",()=>{game.PlayState.GlobalState.Paused=true;showPauseState();saveGame();});loadButton.addEventListener("click",()=>loadGame());
  try{loadButton.disabled=!localStorage.getItem(saveKey)&&!localStorage.getItem(autoSaveKey);}catch(error){loadButton.disabled=true;saveNotice.textContent="Browser storage unavailable";}
  const players=Array.from({length:ghg.MAX_PLAYERS},(_,index)=>Object.assign(new llc.SPlayer(),{Name:game.Pilots[index]?.Name||"Player "+(index+1),Color:ghg.PLAYER_COLORS[index]}));
  const nameGUI=new llc.SGUI(),nameBox=new llc.SInputBox();
  if(llc.inputBoxCreate(nameBox,nameGUI)<0)throw new Error("Native name editor setup failed");
  const nameDialog=document.createElement("dialog");nameDialog.id="pilot-name-editor";nameDialog.className="pilot-name-editor";nameDialog.tabIndex=0;nameDialog.setAttribute("aria-labelledby","pilot-name-title");
  const nameTitle=document.createElement("h2");nameTitle.id="pilot-name-title";nameDialog.append(nameTitle);
  const namePreview=document.createElement("canvas");namePreview.id="pilot-name-text";namePreview.setAttribute("role","textbox");namePreview.setAttribute("aria-label","Pilot name");namePreview.setAttribute("aria-readonly","true");nameDialog.append(namePreview);
  const keyboardScroll=document.createElement("div"),keyboardSurface=document.createElement("div");keyboardScroll.className="pilot-keyboard-scroll";keyboardSurface.className="pilot-keyboard";keyboardSurface.style.width=nameGUI.Controls.Placement[nameBox.VirtualKeyboard.IdRoot].Area.Size.x+"px";keyboardSurface.style.height=nameGUI.Controls.Placement[nameBox.VirtualKeyboard.IdRoot].Area.Size.y+"px";keyboardScroll.append(keyboardSurface);nameDialog.append(keyboardScroll);
  const nameHint=document.createElement("p");nameHint.textContent="16 characters · Enter to apply · Escape to cancel";nameDialog.append(nameHint);document.body.append(nameDialog);
  let editingPlayer=0;
  // Browser bitmap painting consumes the existing LLC font/raster facilities.
  function paintNameText(target,text,fontIndex=7){const font=world.Engine.Scene.Graphics.Fonts.Fonts[fontIndex];target.width=llc.max(1,text.length)*font.CharSize.x;target.height=font.CharSize.y;const pixels=new llc.array_pod(),metrics=new llc.n2(target.width,target.height,llc.u2_t);if(llc.textLineRaster(metrics,font.CharSize,new llc.rect2(new llc.n2(0,0,llc.s2_t),metrics.s2(),llc.s2_t),font.Texture,text,pixels)<0)throw new Error("Native name glyph rendering failed");const context=target.getContext("2d");context.fillStyle="#dcebe5";pixels.forEach(point=>context.fillRect(point.x,point.y,1,1));}
  function updatePilotNames(){document.querySelectorAll("[data-pilot-name]").forEach(button=>{const index=Number(button.dataset.pilotName);button.hidden=index>=Number(document.getElementById("player-count").value);paintNameText(button.firstChild,players[index].Name,10);button.dataset.bytes=JSON.stringify(Array.from(players[index].Name,character=>character.charCodeAt(0)));});canvas.dataset.pilotNames=JSON.stringify(game.Pilots.map(pilot=>Array.from(pilot.Name,character=>character.charCodeAt(0))));}
  function updateNameEditor(events=[],id=llc.CID_INVALID){
   const processable=new llc.array_pod();llc.guiGetProcessableControls(nameGUI,processable);
   if(id!==llc.CID_INVALID){nameGUI.Controls.SetHovered(id,true);nameGUI.Controls.SetPressed(id,true);nameGUI.Controls.SetPressed(id,false);}
   const result=nameBox.Update(nameGUI,nameBox.VirtualKeyboard,events,processable);
   if(id!==llc.CID_INVALID){nameGUI.Controls.SetAction(id,false);nameGUI.Controls.SetHovered(id,false);}nameGUI.Controls.EventQueue.clear();
   if(result<0)throw new Error("Native name editor event failed");
   if(result===2147483647){const bytes=Uint8Array.from(Array.from(nameBox.Text.slice(0,16),character=>character.charCodeAt(0))),trimmed=new llc.view(bytes);llc.trim(trimmed);if(trimmed.size()){players[editingPlayer].Name=String.fromCharCode(...trimmed.begin());if(game.Pilots[editingPlayer])game.Pilots[editingPlayer].Name=players[editingPlayer].Name;}nameBox.Edit(nameGUI,false);updatePilotNames();}
   namePreview.dataset.bytes=JSON.stringify(Array.from(nameBox.Text,character=>character.charCodeAt(0)));paintNameText(namePreview,nameBox.Text,10);namePreview.setAttribute("aria-valuetext",Array.from(nameBox.Text,character=>character.charCodeAt(0)).join(","));
   if(!nameBox.Editing){nameDialog.close();document.querySelector('[data-pilot-name="'+editingPlayer+'"]').focus();if(result===2147483647)saveGame(false);}
  }
  nameBox.VirtualKeyboard.Characters.concat(nameBox.VirtualKeyboard.Commands).forEach((key,index)=>{const id=key.IdControl,placement=nameGUI.Controls.Placement[id],button=document.createElement("button"),glyph=document.createElement("canvas");button.type="button";button.dataset.control=String(id);button.style.width=placement.Area.Size.x+"px";button.style.height=placement.Area.Size.y+"px";button.style.top=placement.Area.Offset.y+"px";if(index<nameBox.VirtualKeyboard.Characters.length){button.style.left=placement.Area.Offset.x+"px";button.dataset.character=String(key.Character);button.title="0x"+key.Character.toString(16).toUpperCase().padStart(2,"0");button.setAttribute("aria-label","Character "+button.title);}else{button.style.right="0";button.dataset.command=nameGUI.Controls.Text[id].Text;button.setAttribute("aria-label",button.dataset.command);}paintNameText(glyph,nameGUI.Controls.Text[id].Text);button.append(glyph);button.addEventListener("click",()=>updateNameEditor([],id));keyboardSurface.append(button);});
  const pilotList=document.createElement("div");pilotList.className="pilot-name-list";document.getElementById("new-game").before(pilotList);
  players.forEach((pilot,index)=>{const button=document.createElement("button"),glyph=document.createElement("canvas");button.type="button";button.dataset.pilotName=String(index);button.setAttribute("aria-label","Edit player "+(index+1)+" name");button.append(glyph);button.addEventListener("click",()=>{editingPlayer=index;nameTitle.textContent="Player "+(index+1)+" name";nameBox.SetText(nameGUI,players[index].Name);nameBox.Edit(nameGUI,true);updateNameEditor();nameDialog.showModal();nameDialog.focus();});pilotList.append(button);});
  document.getElementById("player-count").addEventListener("change",updatePilotNames);updatePilotNames();
  nameDialog.addEventListener("cancel",event=>{event.preventDefault();const events=[];llc.eventEnqueueKeyboardDown(events,llc.SYSTEM_KEY.Escape);updateNameEditor(events);});
  nameDialog.addEventListener("keydown",event=>{if(event.key==="Tab")return;event.stopPropagation();if(event.ctrlKey||event.metaKey||event.altKey)return;const events=[];if(["Enter","Escape","Backspace","Clear","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))llc.eventEnqueueKeyboardDown(events,event.keyCode);else if(event.key.length===1)llc.eventEnqueueTextChar(events,event.key.charCodeAt(0));else return;event.preventDefault();updateNameEditor(events);},true);
  pauseButton.addEventListener("click",function(){game.PlayState.GlobalState.Paused=!game.PlayState.GlobalState.Paused;showPauseState();if(!game.PlayState.GlobalState.Paused)document.getElementById("game-menu").open=false;else saveGame(false);});
  document.getElementById("game-menu").addEventListener("toggle",function(){if(this.open){game.PlayState.GlobalState.Paused=true;showPauseState();Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);saveGame(false);}});
  document.getElementById("new-game").addEventListener("click",function(){
   if(ghg.solarSystemReset(game)<0)throw new Error("Game reset failed");
   game.PlayState.Constants.Players=Number(document.getElementById("player-count").value);
   if(ghg.stageSetup(game)<0){canvas.dataset.error="New game failed";status.textContent=canvas.dataset.error;status.hidden=false;return;}
   game.Pilots.slice(0,game.PlayState.Constants.Players).forEach((pilot,index)=>{pilot.Name=players[index].Name;});updatePilotNames();
   game.ShipState.Engine.Update(0);controller=game.ShipControllers[0];gameInput.KeyboardCurrent.KeyState.fill(0);pauseButton.textContent="Pause";document.getElementById("game-menu").open=false;
   canvas.dataset.restarts=String(Number(canvas.dataset.restarts||0)+1);
   showPauseState();saveGame(false);
  });
  function gameKey(event,value) {
   if(nameDialog.open)return;
   if(cameraSelect.value!=="game"&&cameraSelect.value!=="ship")return;
   if (value && ["INPUT","SELECT","BUTTON","SUMMARY"].includes(event.target.tagName)) return;
   const keys = gameInput.KeyboardCurrent.KeyState; keys[event.keyCode] = value;
   if (event.code === "ShiftLeft") keys[160] = value; if (event.code === "ShiftRight") keys[161] = value; if (event.code === "ControlLeft") keys[162] = value; if (event.code === "ControlRight") keys[163] = value;
   controller.Forward = keys[38] || keys[87]; controller.Back = keys[40] || keys[83]; controller.Left = keys[37] || keys[65]; controller.Right = keys[39] || keys[68]; controller.Turbo = keys[163] || keys[17] || keys[160] || keys[16];
   if (event.code.startsWith("Arrow")) event.preventDefault();
  }
  addEventListener("keydown",function (event) { gameKey(event,1); }); addEventListener("keyup",function (event) { gameKey(event,0); });
  function pauseAndSave(){Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);game.PlayState.GlobalState.Paused=true;showPauseState();saveGame(false);}
  addEventListener("blur",pauseAndSave);addEventListener("pagehide",pauseAndSave);addEventListener("beforeunload",pauseAndSave);
  addEventListener("keydown",function(event){if(event.code==="Escape"&&!event.repeat)pauseButton.click();});
  document.addEventListener("visibilitychange",function(){if(document.hidden)pauseAndSave();});
  const renderer = new llc.Sample3DSceneRenderer();
  if (renderer.Initialize(device) < 0) throw new Error("Renderer initialization failed");
  const gameRenderer = new llc.Sample3DSceneRenderer(); if (gameRenderer.Initialize(device) < 0) throw new Error("Game renderer initialization failed");
  gameRenderer.WebProjectilePresentation=true;
  const sceneTarget = new llc.SD3DRenderTarget();
  const graphics = world.Engine.Scene.Graphics;
  const updateSpaceshipPresentation=llc.createSpaceshipPresentation(renderer,world);
  if (llc.d3dCreateBuffersFromEngineMeshes(device, graphics.Meshes, graphics.Buffers, renderer.IndexBuffer, renderer.VertexBuffer) < 0) throw new Error("Mesh upload failed");
  if (llc.d3dCreateTexturesFromEngineSurfaces(device, graphics.Surfaces, renderer.ShaderResourceView) < 0) throw new Error("Texture upload failed");
  if(llc.restorePlanetaryTextures(renderer,graphics,document.getElementById("planet-texture-data"))<0)throw new Error("Planet texture table failed");
  if (llc.d3dCreatePixelShadersFromEngineShaders(device, graphics.Shaders, renderer.PixelShader,"#define LLC_WEB_PRESENTATION\n") < 0) throw new Error("Shader compilation failed");
  const drawPlanetReadouts=llc.createPlanetReadouts(renderer,canvas,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,world.Engine);
  const updateCelestial=llc.createPlanetaryMotion(world.Engine,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,renderer.PlanetaryFacts);
  const updateCamera=llc.createCameraControls(canvas,world,cameraSelect,renderer.PlanetaryFacts);
  renderer.WebPresentation.FieldOfView=llc.math_pi/3;
  canvas.dataset.entities = String(world.Engine.Entities.size); canvas.dataset.bodies = String(world.SolarSystem.PlanetarySystem.Body.size);
  canvas.dataset.cranes = String(world.Engine.GetChildren(world.ShipCore).filter(function (id) { return world.Engine.Entities.Names[id] === "Ship Crane"; }).length);
  canvas.dataset.depthClamp = String(Boolean(device.getExtension("EXT_depth_clamp")));
  canvas.dataset.gameEntities = String(game.ShipState.Engine.Entities.size); canvas.dataset.gameShips = String(game.ShipState.SpaceshipManager.ShipCores.length);
  const inputEvents = [], outputEvents = [];
  let lastTime = performance.now(), secondsTotal = 0, elapsed = 0, frameCount = 0, meterFrames = 0, meterStart = lastTime;
  loadGame(false);
  renderer.WebPresentation.Background=function(){if(llc.drawPlanetarySky(renderer,elapsed)<0)throw new Error("Sky draw failed");};
  function frame(now) {
   try {
    if(canvas.dataset.error)throw new Error(canvas.dataset.error);
    if(renderer.PlanetaryTextureCount!==renderer.PlanetaryTextureExpected){lastTime=now;requestAnimationFrame(frame);return;}
    const actualSeconds = (now - lastTime) * .001, seconds = actualSeconds * Number(timeControl.value); lastTime = now; secondsTotal += seconds;
    elapsed+=actualSeconds;
    updateCelestial(secondsTotal);
    if (ssg.ssiegeGameUpdate(world, inputEvents, outputEvents, seconds / 86400) < 0) throw new Error("ssiegeGameUpdate failed");
    const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    game.CustomTimeScale = Number(gameTimeControl.value); game.DrawCache.RenderTargetMetrics = new llc.n2(width,height,llc.u1_t);
    if (ghg.solarSystemUpdate(game,actualSeconds,gameInput,[]) < 0) throw new Error("Galaxy Hell update failed");
    const fleetCenter=new llc.m4(world.Engine.Scene.RenderNodes.Transforms[earthNode].Model.Value,llc.f3_t).GetTranslation();
    fleetCenter.y+=earthDiameter*.5*1.05+3.5*world.WebShipScale;
    world.WebShipDomain.SetTranslation(fleetCenter,false);gameDomain.SetTranslation(fleetCenter,false);
    const playerPivot=game.ShipState.GetShipPivot(0),playerWorld=gameDomain.Transform(playerPivot.Position);
    world.Engine.SetPosition(world.ShipCore,playerPivot.Position.operatorMultiply(gameLocalScale));
    const playerOrbit=game.ShipState.SpaceshipManager.ShipParts[0][0],orbitPose=game.ShipState.Engine.GetBodyCenter(game.ShipState.ShipPartEntity[playerOrbit]).Orientation;
    world.Engine.SetOrientation(world.ShipCore,playerPivot.Orientation.operatorMultiply(orbitPose));
    let position = world.Camera.Position, target = world.Camera.Target, nearFar = world.Camera.NearFar;
    const selectedBody=cameraSelect.value==="earth"?3:cameraSelect.value.startsWith("body-")?Number(cameraSelect.value.slice(5)):-1;
    if (selectedBody>=0) {
     const node=world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[selectedBody]);target = new llc.m4(world.Engine.Scene.RenderNodes.Transforms[node].Model.Value,llc.f3_t).GetTranslation();
     const radius=world.Engine.Scene.RenderNodes.BaseTransforms[node].NodeSize.x*.5,distance=6*radius;position=target.operatorAdd(new llc.n3(world.Camera.Position.x,world.Camera.Position.y,world.Camera.Position.z,llc.f3_t).operatorSubtract(world.Camera.Target).Normalized().operatorMultiply(distance));nearFar=new llc.minmax(Math.max(1e-14,Math.min(.1,distance*.005)),world.Camera.NearFar.Max,llc.f2_t);
    } else if (cameraSelect.value === "game") {
     const camera = game.ShipState.Scene.Global.Camera[game.ShipState.Scene.Global.CameraMode]; position = gameDomain.Transform(camera.Position); target = gameDomain.Transform(camera.Target);
    } else if (cameraSelect.value === "ship") {
     target = playerWorld;
     position = target.operatorAdd(new llc.n3(.025*world.WebShipScale,.02*world.WebShipScale,-.035*world.WebShipScale,llc.f3_t));
    }
    if(cameraSelect.value==="game"||cameraSelect.value==="ship")nearFar=new llc.minmax(Math.max(1e-14,position.operatorSubtract(target).Length()*.005),world.Camera.NearFar.Max,llc.f2_t);
    const cameraPose=updateCamera(actualSeconds,{position,target,nearFar});({position,target,nearFar}=cameraPose);renderer.WebPresentation.CameraUp=cameraPose.up;
    world.WebSceneOrigin=new llc.n3(position.x,position.y,position.z,llc.f3_t);
    const renderPosition=position.operatorSubtract(world.WebSceneOrigin),renderTarget=target.operatorSubtract(world.WebSceneOrigin),renderSun=new llc.n3(0,0,0,llc.f3_t).operatorSubtract(world.WebSceneOrigin);
    if (sceneTarget.Begin(device,new llc.n2(width,height,llc.u2_t),new llc.SColorFloat(0,0,0,1)) < 0) throw new Error("Scene target failed");
    updateSpaceshipPresentation(secondsTotal);
    if (llc.d3dDrawEngineScene(renderer, world.Engine.Scene, new llc.n2(width, height, llc.u1_t), renderSun, renderPosition, renderTarget, nearFar, secondsTotal) < 0) throw new Error("Scene draw failed");
    canvas.dataset.sky=String(renderer.PlanetarySky.count);
    canvas.dataset.planetTextures=String(renderer.PlanetaryTextureCount);canvas.dataset.planetTexturesExpected=String(renderer.PlanetaryTextureExpected);
    if(llc.drawPlanetaryOrbits(renderer,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,world.Engine)<0)throw new Error("Orbit/link draw failed");canvas.dataset.orbitLinks=String(renderer.PlanetaryOrbitCount);
    if(llc.drawPlanetaryHalos(renderer,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,world.Engine,world.Camera.NearFar.Max)<0) throw new Error("Atmosphere draw failed");canvas.dataset.atmospheres=String(renderer.PlanetaryHaloCount);
    if(llc.drawSpaceshipPlumes(renderer,world)<0)throw new Error("Spaceship plume draw failed");canvas.dataset.plumes=String(renderer.WebPlumes.grips.length);
    drawPlanetReadouts(nearFar.Min,width,height,selectedBody>=0?world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[selectedBody]):llc.EID_INVALID);canvas.dataset.planetReadouts=String(renderer.PlanetaryReadoutCount);canvas.dataset.planetNames=String(renderer.PlanetaryReadoutBodies);
    game.DrawCache.LightPointsWorld.clear(); game.DrawCache.LightColorsWorld.clear(); ghg.getLightArrays(game.ShipState,game.DecoState,game.DrawCache.LightPointsWorld,game.DrawCache.LightColorsWorld,ghg.DEBRIS_COLORS);
    const renderGameDomain=new llc.m4(gameDomain.Value,llc.f3_t);renderGameDomain.SetTranslation(gameDomain.GetTranslation().operatorSubtract(world.WebSceneOrigin),false);
    const gameVP=renderGameDomain.operatorMultiply(renderer.ConstantBufferScene.VPS);
    gameRenderer.WebShotCamera=gameDomain.GetInverse().Transform(position);
    gameRenderer.WebSunDirection=gameDomain.GetInverse().TransformDirection(new llc.n3(0,0,0).operatorSubtract(gameDomain.GetTranslation()).Normalized()).Normalized();
    gameRenderer.WebSunPosition=gameDomain.GetInverse().Transform(new llc.n3(0,0,0));gameRenderer.WebSunBlocker={Position:gameDomain.GetInverse().Transform(world.Engine.Scene.RenderNodes.Transforms[earthNode].Model.GetTranslation().operatorAdd(world.WebSceneOrigin)),Radius:earthDiameter*.5/gameScale};
    gameRenderer.WebShotProjection=renderGameDomain.operatorMultiply(renderer.ConstantBufferScene.VP);gameRenderer.WebShotCount=0;
    gameRenderer.WebShowPilotLabels=cameraSelect.value==="game"||cameraSelect.value==="ship";
    if (ghg.drawShipsGPU(gameRenderer,game,game.DrawCache,gameVP,new llc.n2(width,height,llc.u1_t),0) < 0) throw new Error("Galaxy Hell draw failed"); canvas.dataset.gameShips=String(game.ShipState.SpaceshipManager.ShipCores.length);canvas.dataset.gameEntities=String(game.ShipState.Engine.Entities.size);canvas.dataset.gameNodes = String(gameRenderer.DrawnNodes);canvas.dataset.stage=String(game.PlayState.GlobalState.Stage);canvas.dataset.players=String(game.PlayState.Constants.Players);canvas.dataset.paused=String(Boolean(game.PlayState.GlobalState.Paused));
    if(llc.drawSpaceshipPlumes(gameRenderer,game.ShipState,renderGameDomain,renderer.ConstantBufferScene)<0)throw new Error("Fleet plume draw failed");canvas.dataset.fleetPlumes=String(gameRenderer.WebPlumes.grips.length);
    canvas.dataset.celestialEpoch=String(world.Engine.WebCelestialEpochMilliseconds);canvas.dataset.celestialSeconds=String(world.Engine.WebCelestialSeconds);canvas.dataset.trueScale="true";canvas.dataset.kilometersToScene=String(world.Engine.KilometersToScene);canvas.dataset.earthDiameter=String(earthDiameter);canvas.dataset.shipScale=String(world.WebShipScale);canvas.dataset.coreUnit=String(coreUnit);canvas.dataset.gameCoreUnit=String(gameCoreUnit);canvas.dataset.gameScale=String(gameScale);canvas.dataset.playerWorld=JSON.stringify([playerWorld.x,playerWorld.y,playerWorld.z]);
    const replacementWorld=world.Engine.Scene.RenderNodes.Transforms[world.Engine.GetRenderNode(world.ShipCore)].Model.GetTranslation().operatorAdd(world.WebSceneOrigin);canvas.dataset.replacementWorld=JSON.stringify([replacementWorld.x,replacementWorld.y,replacementWorld.z]);canvas.dataset.playerReplacement="SsiegE";
    gameRenderer.CannonballCopiedPixels = 0;
    gameRenderer.ShotSourceTarget = sceneTarget; gameRenderer.ShotFrameSerial = frameCount;
    for (let ship = 0; ship < game.ShipState.SpaceshipManager.ShipCores.length; ++ship) for (const part of game.ShipState.SpaceshipManager.ShipParts[ship]) { const orbiter = game.ShipState.SpaceshipManager.Orbiters[part], weapon = game.ShipState.WeaponManager.Weapons[orbiter.Weapon]; if (ghg.drawShots(gameRenderer,game.ShipState,game.ShipState.WeaponManager.Shots[orbiter.Weapon],gameVP,llc.f2_t(game.DecoState.AnimationTime),game.ShipState.SpaceshipManager.ShipCores[ship],weapon,game.DrawCache) < 0) throw new Error("Projectile draw failed"); }
    canvas.dataset.projectileCopiedPixels = String(gameRenderer.CannonballCopiedPixels);
    canvas.dataset.webShotCount=String(gameRenderer.WebShotCount);canvas.dataset.projectileRenderer="WebGL geometry";
    if(ghg.drawDebrisGPU(gameRenderer,game)<0)throw new Error("Debris GPU draw failed");canvas.dataset.sparks=String(game.DecoState.Debris.Particles.Position.length);canvas.dataset.sparksDrawn=String(gameRenderer.WebDebris?gameRenderer.WebDebris.count:0);
    canvas.dataset.shotDepth = gameRenderer.ShotRenderTarget ? "uint32" : "pending"; canvas.dataset.shotLineCapacity = String(game.DrawCache.ShotPixelCoords.LineCapacity || 0);
    device.bindFramebuffer(device.READ_FRAMEBUFFER,sceneTarget.Target); device.bindFramebuffer(device.DRAW_FRAMEBUFFER,null); device.blitFramebuffer(0,0,width,height,0,0,width,height,device.COLOR_BUFFER_BIT,device.NEAREST); device.bindFramebuffer(device.FRAMEBUFFER,null); canvas.dataset.gpuTarget = "RGBA8/D32F";
    canvas.dataset.frame = String(++frameCount); canvas.dataset.camera = cameraSelect.value; canvas.dataset.seconds = String(secondsTotal);
    const playerPosition = game.ShipState.GetShipPosition(0); canvas.dataset.playerPosition = JSON.stringify([playerPosition.x,playerPosition.y,playerPosition.z]); canvas.dataset.playerController = JSON.stringify(controller); canvas.dataset.playerHealth = String(game.ShipState.SpaceshipManager.ShipCores[0].Health); canvas.dataset.playerBullets = String(game.ShipState.SpaceshipManager.ShipScores[0].Bullets); canvas.dataset.explosions = String(game.DecoState.Explosions.length);
    ++meterFrames;
    if (now - meterStart >= 500) {
     const fps = meterFrames * 1000 / (now - meterStart);
     status.textContent = "SsiegE + Galaxy Hell · " + canvas.dataset.bodies + " bodies · " + canvas.dataset.gameShips + " ships · " + canvas.dataset.cranes + " cranes\n" + fps.toFixed(1) + " FPS · " + (1000 / fps).toFixed(2) + " ms";
     canvas.dataset.fps = fps.toFixed(2); meterStart = now; meterFrames = 0;
    }
    requestAnimationFrame(frame);
   } catch (error) { canvas.dataset.error = error.message; status.textContent = error.message;status.hidden=false; console.error(error); }
  }
  if(document.hidden||!document.hasFocus())pauseAndSave();
  requestAnimationFrame(frame);
 } catch (error) { canvas.dataset.error = error.message; status.textContent = error.message;status.hidden=false; console.error(error); }
});
