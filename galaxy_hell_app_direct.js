"use strict";

// Direct JavaScript translation of the active Galaxy Hell application state,
// player records and update/event path in llc_galaxy_hell_app.h and
// galaxy_hell_app.cpp. File and GUI owners remain external, as in the C++ app.
const galaxyHellAppDirect = (() => {
  const {
    saveView, loadView,
    saveU0, saveU2, saveU3, saveS2,
    loadU0, loadU2, loadU3, loadS2,
    saveWeapon, loadWeapon,
    saveSpaceshipOrbiter, loadSpaceshipOrbiter,
    saveSpaceshipScore, loadSpaceshipScore,
    saveSpaceshipCore, loadSpaceshipCore,
    SIZE_SWEAPON, SIZE_SSPACESHIP_ORBITER,
  } = galaxyHellSerialize;

  const GH_SAVE_ENABLED = false;

  const PLAYER_TYPE = Object.freeze({Human: 0, AI: 1, Network: 2});
  const SAVE_MODE = Object.freeze({Auto: 0, Quick: 1, Stage: 2, User: 3});
  const APP_STATE = Object.freeze({
    Init: 0, Welcome: 1, Home: 2, Profile: 3, Shop: 4,
    Play: 5, Brief: 6, Stage: 7, Stats: 8, Store: 9,
    Score: 10, About: 11, Settings: 12, Load: 13, Quit: 14, Count: 15,
  });
  const EVENT_SYSTEM = Object.freeze({Runtime: 0, Screen: 1, Keyboard: 2, Mouse: 3, Touch: 4, Joypad: 5, Text: 6, GUI: 7, Microphone: 8, Speaker: 9, Camera: 10, Raster: 11, Device: 12, Wire: 13, Bus: 14, Command: 15});
  const EVENT_SCREEN = Object.freeze({Create: 0, Destroy: 1, Close: 2, Move: 3, Activate: 4, Deactivate: 5, Resize: 6, Redraw: 7, Show: 8, Hide: 9, Constraints: 10, SaveFramebuffer: 11});
  const EVENT_TEXT = Object.freeze({Char: 0, Position: 1, Cursor: 2});
  const EVENT_KEYBOARD = Object.freeze({Up: 0, Down: 1, SysUp: 2, SysDown: 3});
  const VK = Object.freeze({Escape: 0x1B, Left: 0x25, Up: 0x26, Right: 0x27, Down: 0x28, Shift: 0x10, Control: 0x11, LShift: 0xA0, RControl: 0xA3});

  const trimCharacters = value => String(value).replace(/^[ \t\b\n\r]+|[ \t\b\n\r]+$/g, "");
  const saveTextView = (output, value) => {
    const text = String(value);
    const bytes = Uint8Array.from(Array.from(text), character => {
      const code = character.charCodeAt(0);
      if(code > 0xFF)
        throw new RangeError("Galaxy Hell sc_t names require one byte per character.");
      return code;
    });
    return saveView(output, bytes.length, bytes);
  };
  const loadTextView = input => {
    const view = loadView(input, 1);
    return String.fromCharCode(...view.Data);
  };
  const saveViewRecords = (output, values, saveRecord) => {
    const bytes = [];
    values.forEach(value => saveRecord(bytes, value));
    return saveView(output, values.length, Uint8Array.from(bytes));
  };
  const loadViewRecords = (input, byteCount, createRecord, loadRecord) => {
    const view = loadView(input, byteCount);
    const recordInput = {Data: view.Data, Offset: 0};
    return Array.from({length: view.ElementCount}, () => {
      const value = createRecord();
      loadRecord(recordInput, value);
      return value;
    });
  };
  const saveViewU2 = (output, values) => {
    const bytes = [];
    values.forEach(value => saveU2(bytes, value));
    return saveView(output, values.length, Uint8Array.from(bytes));
  };
  const loadViewU2 = input => {
    const view = loadView(input, 4);
    const valueInput = {Data: view.Data, Offset: 0};
    return Array.from({length: view.ElementCount}, () => loadU2(valueInput));
  };

  class SPlayerScore {
    constructor() {
      this.TimePlayed = 0n;
      this.TimeDead = 0n;
      this.KeyPresses = 0n;
    }
  }

  class SPlayerState {
    constructor() {
      this.Type = PLAYER_TYPE.Human;
      this.Color = 0;
      this.ShipSelected = 0;
      this.Score = new SPlayerScore();
    }
  }

  const savePlayerState = (output, state) => {
    saveU0(output, state.Type);
    saveU2(output, state.Color);
    saveS2(output, state.ShipSelected);
    saveU3(output, state.Score.TimePlayed);
    saveU3(output, state.Score.TimeDead);
    saveU3(output, state.Score.KeyPresses);
    return 0;
  };
  const loadPlayerState = (input, state) => {
    state.Type = loadU0(input);
    state.Color = loadU2(input);
    state.ShipSelected = loadS2(input);
    state.Score.TimePlayed = loadU3(input);
    state.Score.TimeDead = loadU3(input);
    state.Score.KeyPresses = loadU3(input);
    return 0;
  };

  class SPlayerShip {
    constructor() {
      this.Core = new galaxyHellState.SSpaceshipCore();
      this.Score = new galaxyHellState.SSpaceshipScore();
      this.Parts = [];
      this.Weapons = [];
    }
    Save(output) {
      saveSpaceshipCore(output, this.Core);
      saveSpaceshipScore(output, this.Score);
      saveViewU2(output, this.Parts);
      saveViewU2(output, this.Weapons);
      return 0;
    }
    Load(input) {
      loadSpaceshipCore(input, this.Core);
      loadSpaceshipScore(input, this.Score);
      this.Parts = loadViewU2(input);
      this.Weapons = loadViewU2(input);
      return 0;
    }
  }

  class SPlayer {
    constructor(name = "") {
      this.Name = String(name);
      this.State = new SPlayerState();
      this.Weapons = [];
      this.Orbiters = [];
      this.Ships = [];
    }
    Save(output) {
      if(typeof output === "string") {
        const serialized = [];
        this.Save(serialized);
        const deflated = globalThis.galaxyHellFile.arrayDeflate(Uint8Array.from(serialized));
        globalThis.galaxyHellFile.fileFromMemory(output, deflated);
        return 0;
      }
      saveTextView(output, this.Name);
      savePlayerState(output, this.State);
      saveViewRecords(output, this.Weapons, saveWeapon);
      saveViewRecords(output, this.Orbiters, saveSpaceshipOrbiter);
      saveU2(output, this.Ships.length);
      this.Ships.forEach(ship => ship.Save(output));
      return 0;
    }
    Load(input) {
      if(typeof input === "string") {
        const serialized = globalThis.galaxyHellFile.fileToMemory(input);
        const inflated = globalThis.galaxyHellFile.arrayInflate(serialized);
        return this.Load({Data: inflated, Offset: 0});
      }
      this.Name = loadTextView(input);
      loadPlayerState(input, this.State);
      this.Weapons = loadViewRecords(input, SIZE_SWEAPON, () => new galaxyHellState.SWeapon(), loadWeapon);
      this.Orbiters = loadViewRecords(input, SIZE_SSPACESHIP_ORBITER, () => new galaxyHellState.SSpaceshipOrbiter(), loadSpaceshipOrbiter);
      const shipCount = loadU2(input);
      this.Ships = Array.from({length: shipCount}, () => {
        const ship = new SPlayerShip();
        ship.Load(input);
        return ship;
      });
      return 0;
    }
  }

  class SUserCredentials {
    constructor(username = "", password = "") {
      this.Username = String(username);
      this.Password = String(password);
    }
  }

  class SGalaxyHellApp {
    constructor() {
      this.RenderTargetPool = [];
      this.RenderTargetQueue = [];
      this.CurrentRenderTarget = 0n;
      this.PlayerSelected = 0;
      this.Exit = false;
      this.DialogPerState = Array.from({length: APP_STATE.Count}, () => ({GUI: null}));
      this.DialogControls = Array.from({length: APP_STATE.Count}, () => []);
      this.VirtualKeyboard = {};
      this.UIPlay = {PlayerUI: [], DrawCache: {}, TextLevel: new Uint8Array(128), TextTimeStage: new Uint8Array(128), TextTimeWorld: new Uint8Array(128), TextTimeReal: new Uint8Array(128)};
      this.DialogDesktop = {GUI: null, Input: null};
      this.Players = [];
      this.TunerPlayerCount = null;
      this.DesktopControls = [];
      this.Game = new galaxyHellSetup.SGalaxyHell();
      this.UserCredentials = [];
      this.Inputbox = null;
      this.InputboxText = [];
      this.FileNames = [];
      this.SavegameFolder = ".";
      this.ExtensionSaveAuto = ".auto.ghz";
      this.ExtensionSaveStage = ".stage.ghz";
      this.ExtensionSaveQuick = ".quick.ghz";
      this.ExtensionSaveUser = ".user.ghz";
      this.ExtensionSave = ".ghz";
      this.ExtensionImages = ".png";
      this.ExtensionProfile = ".ghp";
      this.ExtensionCredentials = ".ghc";
      this.ActiveState = APP_STATE.Init;
    }
    AddNewPlayer(playerName) {
      return this.Players.push(new SPlayer(trimCharacters(playerName))) - 1;
    }
    Save(autosaveMode) {
      void autosaveMode;
      return 0;
    }
  }

  const updateAllGuiMetrics = (app, targetSize) => {
    if(app.DialogDesktop.GUI)
      globalThis.gpk.guiUpdateMetrics(app.DialogDesktop.GUI, targetSize, true);
    app.DialogPerState.forEach(dialog => {
      if(dialog.GUI)
        globalThis.gpk.guiUpdateMetrics(dialog.GUI, targetSize, true);
    });
    app.UIPlay.PlayerUI.forEach(player => {
      if(player.DialogHome.GUI)
        globalThis.gpk.guiUpdateMetrics(player.DialogHome.GUI, targetSize, true);
      if(player.DialogPlay.GUI)
        globalThis.gpk.guiUpdateMetrics(player.DialogPlay.GUI, targetSize, true);
    });
    return 0;
  };

  const processScreenEvent = (app, screenEvent) => {
    switch(screenEvent.Type) {
    case EVENT_SCREEN.Close:
    case EVENT_SCREEN.Deactivate:
      if(app.ActiveState !== APP_STATE.Welcome) {
        app.Save(SAVE_MODE.Auto);
        app.ActiveState = APP_STATE.Home;
      }
      break;
    case EVENT_SCREEN.Create:
    case EVENT_SCREEN.Resize: {
      const newMetrics = {x: screenEvent.Data.x & 0xFFFF, y: screenEvent.Data.y & 0xFFFF};
      updateAllGuiMetrics(app, newMetrics);
      app.RenderTargetPool.length = 16;
      Array.from({length: 16}, (_, index) => app.RenderTargetPool[index]).forEach(target => target.resize(newMetrics));
      app.Game.DrawCache.RenderTargetMetrics = {x: newMetrics.x, y: newMetrics.y};
      const currentRatio = app.Game.DrawCache.RenderTargetMetrics.y / app.Game.DrawCache.RenderTargetMetrics.x;
      const targetRatioY = 9 / 16;
      if(currentRatio >= targetRatioY)
        app.Game.DrawCache.RenderTargetMetrics.y = Math.trunc(app.Game.DrawCache.RenderTargetMetrics.x * targetRatioY + Math.fround(.1)) & 0xFFFF;
      else
        app.Game.DrawCache.RenderTargetMetrics.x = Math.trunc(app.Game.DrawCache.RenderTargetMetrics.y / targetRatioY + Math.fround(.1)) & 0xFFFF;
      break;
    }
    }
    return 0;
  };

  const processTextEvent = (app, textEvent) => {
    if(textEvent.Type === EVENT_TEXT.Char && textEvent.Data[0] >= 0x20 && textEvent.Data[0] <= 0x7F && app.ActiveState === APP_STATE.Welcome)
      app.InputboxText.push(textEvent.Data[0]);
    return 0;
  };

  const processKeyboardEvent = (app, keyboardEvent) => {
    if(keyboardEvent.Type === EVENT_KEYBOARD.Down && keyboardEvent.Data[0] === VK.Escape) {
      if(app.ActiveState !== APP_STATE.Home) {
        app.Save(SAVE_MODE.Auto);
        app.ActiveState = APP_STATE.Home;
      }
      else {
        const editing = app.UIPlay.PlayerUI.slice(0, app.TunerPlayerCount.ValueCurrent).some(player => player.InputBox.Editing);
        if(!editing) {
          app.Game.PlayState.GlobalState.Paused = false;
          app.ActiveState = APP_STATE.Play;
        }
      }
    }
    return 0;
  };

  const processSystemEvent = (app, systemEvent) => {
    switch(systemEvent.Type) {
    case EVENT_SYSTEM.Screen: return processScreenEvent(app, systemEvent.View);
    case EVENT_SYSTEM.Text: return processTextEvent(app, systemEvent.View);
    case EVENT_SYSTEM.Keyboard: return processKeyboardEvent(app, systemEvent.View);
    default: return 0;
    }
  };

  const controllerUpdate = app => {
    const controllers = app.Game.ShipControllers;
    const input = app.DialogDesktop.Input;
    const keys = input.KeyboardCurrent.KeyState;
    if(controllers.length && app.Game.PlayState.Constants.Players === 1) {
      controllers[0].Forward = !!(keys[VK.Up] || keys[0x57]);
      controllers[0].Back = !!(keys[VK.Down] || keys[0x53]);
      controllers[0].Left = !!(keys[VK.Left] || keys[0x41]);
      controllers[0].Right = !!(keys[VK.Right] || keys[0x44]);
      controllers[0].Turbo = !!(keys[VK.RControl] || keys[VK.Control] || keys[VK.LShift] || keys[VK.Shift]);
    }
    else if(controllers.length > 1) {
      controllers[0].Forward = !!keys[0x57];
      controllers[0].Back = !!keys[0x53];
      controllers[0].Left = !!keys[0x41];
      controllers[0].Right = !!keys[0x44];
      controllers[0].Turbo = !!(keys[VK.LShift] || keys[VK.Shift]);
      controllers[1].Forward = !!keys[VK.Up];
      controllers[1].Back = !!keys[VK.Down];
      controllers[1].Left = !!keys[VK.Left];
      controllers[1].Right = !!keys[VK.Right];
      controllers[1].Turbo = !!(keys[VK.RControl] || keys[VK.Control]);
    }
    return 0;
  };

  const galaxyHellUpdateDirect = (app, lastTimeSeconds, inputState, systemEventsNew) => {
    if(app.ActiveState === APP_STATE.Quit)
      return 1;
    systemEventsNew.forEach(systemEvent => processSystemEvent(app, systemEvent));
    switch(app.ActiveState) {
    case APP_STATE.Init: {
      galaxyHellSetup.solarSystemSetup(app.Game, app.Game.DrawCache.RenderTargetMetrics);
      globalThis.galaxyHellGUI.guiSetup(app, inputState);
      if(app.RenderTargetPool.length)
        updateAllGuiMetrics(app, app.RenderTargetPool[0].Color.View.metrics());
      const fileNames = globalThis.galaxyHellFile.pathList(app.SavegameFolder, app.ExtensionProfile);
      app.Players = Array.from({length: fileNames.length}, (_, index) => {
        const player = new SPlayer();
        try { player.Load(fileNames[index]); }
        catch(error) {
          if(typeof error !== "string")
            throw error;
          return new SPlayer();
        }
        return player;
      });
      app.TunerPlayerCount.SetValue(app.Game.PlayState.Constants.Players);
      Array.from({length: app.Game.PlayState.Constants.Players}).forEach((_, pilotIndex) => {
        const pilot = app.Game.Pilots[pilotIndex];
        Array.from({length: app.Game.PlayState.Constants.Players}).some((__, playerIndex) => {
          if(playerIndex >= app.Players.length)
            app.AddNewPlayer(pilot.Name);
          if(pilot.Name === app.Players[playerIndex].Name) {
            [app.Players[playerIndex], app.Players[pilotIndex]] = [app.Players[pilotIndex], app.Players[playerIndex]];
            return true;
          }
          return false;
        });
        app.Players.slice(app.Game.PlayState.Constants.Players).some((player, offset) => {
          if(pilot.Name === player.Name) {
            const playerIndex = app.Game.PlayState.Constants.Players + offset;
            [app.Players[playerIndex], app.Players[pilotIndex]] = [app.Players[pilotIndex], app.Players[playerIndex]];
            return true;
          }
          return false;
        });
      });
      app.ActiveState = APP_STATE.Welcome;
      break;
    }
    case APP_STATE.Welcome:
      if(app.Players.length)
        app.ActiveState = APP_STATE.Home;
      break;
    }
    const inGame = app.ActiveState === APP_STATE.Play;
    controllerUpdate(app);
    galaxyHellUpdate.solarSystemUpdate(app.Game, inGame ? lastTimeSeconds : 0, inputState, systemEventsNew);
    app.Game.ShipState.SpaceshipManager.ShipOrbiterActionQueue.forEach((actionQueue, shipIndex) => {
      if(shipIndex < app.Game.PlayState.Constants.Players && actionQueue)
        actionQueue.forEach((action, eventIndex) => {
          if(action === galaxyHellState.SHIP_ACTION.Spawn) {
            app.Save(SAVE_MODE.Stage);
            actionQueue[eventIndex] = 0xFF;
          }
        });
    });
    app.ActiveState = globalThis.galaxyHellGUI.guiUpdate(app, systemEventsNew);
    return 0;
  };

  const listFilesSavegame = (app, saveGameFolder, savegameFilenames) => {
    const fileNames = globalThis.galaxyHellFile.pathList(saveGameFolder, app.ExtensionSave);
    [app.ExtensionSaveAuto, app.ExtensionSaveUser, app.ExtensionSaveStage].forEach(extension =>
      fileNames.filter(fileName => fileName.endsWith(extension)).forEach(fileName => savegameFilenames.push(fileName))
    );
    return 0;
  };
  const listFilesProfile = (app, saveGameFolder, savegameFilenames) => {
    globalThis.galaxyHellFile.pathList(saveGameFolder, app.ExtensionProfile).forEach(fileName => savegameFilenames.push(fileName));
    return 0;
  };

  return Object.freeze({
    GH_SAVE_ENABLED, PLAYER_TYPE, SAVE_MODE, APP_STATE,
    EVENT_SYSTEM, EVENT_SCREEN, EVENT_TEXT, EVENT_KEYBOARD, VK,
    SPlayerScore, SPlayerState, SPlayerShip, SPlayer, SUserCredentials, SGalaxyHellApp,
    savePlayerState, loadPlayerState,
    updateAllGuiMetrics, processScreenEvent, processTextEvent, processKeyboardEvent, processSystemEvent,
    controllerUpdate, galaxyHellUpdateDirect, listFilesSavegame, listFilesProfile,
  });
})();
