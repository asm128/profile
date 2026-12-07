"use strict";

// Direct browser translation of the current LLC event owners:
// llc_event.h, llc_system_event.h, llc_event_screen.h, llc_event_input.h,
// llc_event_raster.h and llc_event_storage.h. Binary framing is owned by
// llc_binary_direct.js and is intentionally not reproduced here.
const llcEventDirect = (() => {
  const binary = llcBinaryDirect;

  const RESULT = Object.freeze({
    Ok: 0, Error: -1, Busy: -1, Timeout: -3, Full: -4, Empty: -5,
    Overrun: -6, Not_available: -7, Not_found: -1, Invalid_parameter: -1,
    Forbidden: -10, Restart: -11, Wake_up: -12, Sleep: -13, Offline: -14,
    Disconnected: -15, Connecting: -16, Connected: -17, Missing_data: -18,
    No_Memory: -1, Read: -20, Write: -21,
  });
  const COMMAND = Object.freeze({
    Ok: 0, Error: 1, Busy: 1, Timeout: 3, Full: 4, Empty: 5,
    Overrun: 6, Not_available: 7, Not_found: 1, Invalid_parameter: 1,
    Forbidden: 10, Restart: 11, Wake_up: 12, Sleep: 13, Offline: 14,
    Disconnected: 15, Connecting: 16, Connected: 17, Missing_data: 18,
    No_Memory: 1, Read: 20, Write: 21,
  });

  const EVENT_SYSTEM = Object.freeze({
    Runtime: 0, Screen: 1, Keyboard: 2, Mouse: 3, Touch: 4, Joypad: 5,
    Text: 6, GUI: 7, Microphone: 8, Speaker: 9, Camera: 10, Raster: 11,
    Device: 12, Wire: 13, Bus: 14, Command: 15,
  });
  const EVENT_SCREEN = Object.freeze({
    Create: 0, Destroy: 1, Close: 2, Move: 3, Activate: 4, Deactivate: 5,
    Resize: 6, Redraw: 7, Show: 8, Hide: 9, Constraints: 10,
    SaveFramebuffer: 11,
  });
  const EVENT_TEXT = Object.freeze({Char: 0, Position: 1, Cursor: 2});
  const EVENT_KEYBOARD = Object.freeze({Up: 0, Down: 1, SysUp: 2, SysDown: 3});
  const EVENT_MOUSE = Object.freeze({Position: 0, Up: 1, Down: 2, DoubleClick: 3, Wheel: 4});
  const EVENT_TOUCH = Object.freeze({Begin: 0, End: 1, Update: 2, Ownership: 3});
  const EVENT_JOYPAD = Object.freeze({Move: 0, Button_up: 1, Button_down: 2, ZMove: 3});
  const EVENT_RASTER = Object.freeze({
    Clear: 0, Pixel: 1, Line: 2, Outline: 3, Fill: 4, BitBlt: 5,
    Text: 6, Font: 7, FontIndex: 8, FontColor: 9, FontBackground: 10,
    Color: 11, ColorIndex: 12, Palette: 13, PaletteIndex: 14,
    PaletteColor: 15,
  });
  const EVENT_STORAGE = Object.freeze({
    State: 0, Block_load: 1, Record_get: 2, Range_get: 3,
    Record_append: 4, Flush: 5, Reload: 6,
  });

  class SEventView {
    constructor(type = 0, data = new Uint8Array()) {
      if(!(data instanceof Uint8Array)) throw new TypeError("SEventView.Data requires Uint8Array bytes.");
      this.Type = type;
      this.Data = data;
    }
    Save(output) {
      binary.saveU0(output, this.Type);
      binary.saveView(output, this.Data.length, this.Data);
      return 0;
    }
    Load(input) {
      this.Type = binary.loadU0(input);
      this.Data = binary.loadView(input, 1).Data;
      return 0;
    }
  }

  class SEventViewResult extends SEventView {
    Load(input) {
      this.Type = binary.loadS0(input);
      this.Data = binary.loadView(input, 1).Data;
      return 0;
    }
  }

  class SEventViewCommand extends SEventViewResult {}

  class SEvent {
    constructor(type = 0, data = new Uint8Array()) {
      if(!(data instanceof Uint8Array)) throw new TypeError("SEvent.Data requires Uint8Array bytes.");
      this.Type = type;
      this.Data = new Uint8Array(data);
    }
    Save(output) {
      binary.saveU0(output, this.Type);
      binary.saveView(output, this.Data.length, this.Data);
      return 0;
    }
    Load(input) {
      this.Type = binary.loadU0(input);
      this.Data = binary.loadArray(input, 1).Data;
      return 0;
    }
    ExtractChild(outputEvent) {
      outputEvent.Load(binary.createInput(this.Data));
      return 0;
    }
  }

  class SEventResult extends SEvent {
    constructor(type = RESULT.Ok, data = new Uint8Array()) {
      super(type, data);
    }
    Load(input) {
      this.Type = binary.loadS0(input);
      this.Data = binary.loadArray(input, 1).Data;
      return 0;
    }
  }

  class SEventCommand extends SEventResult {
    constructor(type = COMMAND.Ok, data = new Uint8Array()) {
      super(type, data);
    }
  }

  // Current C++ typedef names. Their runtime representation is the same
  // SEvent/SEventView object because each owning event enum is u0_t.
  const SEViewResult = SEventViewResult;
  const SEViewCommand = SEventViewCommand;
  const SEventSystem = SEvent;
  const SEViewSystem = SEventView;
  const SScreenEvent = SEvent;
  const SScreenEventView = SEventView;
  const SEventRaster = SEvent;
  const SEViewRaster = SEventView;

  // These Uint8Array subclasses are the packed three-byte POD structs from
  // llc_system_event.h: EVENT_SYSTEM_Device, packed sizeof(s0_t), event s0_t.
  class SDeviceResult extends Uint8Array {
    constructor(deviceEvent = RESULT.Error) {
      super(3);
      this[0] = EVENT_SYSTEM.Device;
      this[1] = 4;
      this[2] = deviceEvent;
    }
    get SystemEvent() { return this[0]; }
    get TailWidth() { return this[1] & 3; }
    get Multiplier() { return this[1] >>> 2; }
    get DeviceEvent() { return (this[2] << 24) >> 24; }
  }

  class SDeviceCommand extends Uint8Array {
    constructor(deviceEvent = COMMAND.Ok) {
      super(3);
      this[0] = EVENT_SYSTEM.Device;
      this[1] = 4;
      this[2] = deviceEvent;
    }
    get SystemEvent() { return this[0]; }
    get TailWidth() { return this[1] & 3; }
    get Multiplier() { return this[1] >>> 2; }
    get DeviceEvent() { return (this[2] << 24) >> 24; }
  }

  const eventWrapChild = (parentEvent, childEventType, eventData) => {
    const output = binary.createOutput(parentEvent.Data.length);
    binary.savePOD(output, parentEvent.Data);
    new SEventView(childEventType, eventData).Save(output);
    parentEvent.Data = new Uint8Array(binary.outputView(output));
    return 0;
  };

  const eventEnqueueChild = (eventQueue, parentEventType, childEventType, eventData) => {
    const parentEvent = new SEvent(parentEventType);
    eventWrapChild(parentEvent, childEventType, eventData);
    return eventQueue.push(parentEvent) - 1;
  };

  const eventExtractAndHandle = (parentEvent, funcHandleChild) => {
    const outputEvent = parentEvent.Type === EVENT_SYSTEM.Device ? new SEventViewResult() : new SEventView();
    parentEvent.ExtractChild(outputEvent);
    return funcHandleChild(outputEvent);
  };

  const eventEnqueueTextChar = (queue, utf8) => {
    const data = binary.createOutput();
    binary.saveU2(data, utf8);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Text, EVENT_TEXT.Char, binary.outputView(data));
  };

  const eventEnqueueKeyboardUp = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Keyboard, EVENT_KEYBOARD.Up, binary.outputView(data));
  };
  const eventEnqueueKeyboardDown = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Keyboard, EVENT_KEYBOARD.Down, binary.outputView(data));
  };
  const eventEnqueueKeyboardSysUp = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Keyboard, EVENT_KEYBOARD.SysUp, binary.outputView(data));
  };
  const eventEnqueueKeyboardSysDown = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Keyboard, EVENT_KEYBOARD.SysDown, binary.outputView(data));
  };

  const eventEnqueueMousePosition = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveS1(data, coord.x);
    binary.saveS1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Mouse, EVENT_MOUSE.Position, binary.outputView(data));
  };
  const eventEnqueueMouseUp = (queue, button) => {
    const data = binary.createOutput();
    binary.saveU0(data, button);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Mouse, EVENT_MOUSE.Up, binary.outputView(data));
  };
  const eventEnqueueMouseDown = (queue, button) => {
    const data = binary.createOutput();
    binary.saveU0(data, button);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Mouse, EVENT_MOUSE.Down, binary.outputView(data));
  };
  const eventEnqueueMouseDoubleClick = (queue, button) => {
    const data = binary.createOutput();
    binary.saveU0(data, button);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Mouse, EVENT_MOUSE.DoubleClick, binary.outputView(data));
  };
  const eventEnqueueMouseWheel = (queue, delta) => {
    const data = binary.createOutput();
    binary.saveS1(data, delta);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Mouse, EVENT_MOUSE.Wheel, binary.outputView(data));
  };

  const eventEnqueueTouchBegin = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveU1(data, coord.x);
    binary.saveU1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Touch, EVENT_TOUCH.Begin, binary.outputView(data));
  };
  const eventEnqueueTouchEnd = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveU1(data, coord.x);
    binary.saveU1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Touch, EVENT_TOUCH.End, binary.outputView(data));
  };
  const eventEnqueueTouchUpdate = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveU1(data, coord.x);
    binary.saveU1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Touch, EVENT_TOUCH.Update, binary.outputView(data));
  };
  const eventEnqueueTouchOwnership = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveU1(data, coord.x);
    binary.saveU1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Touch, EVENT_TOUCH.Ownership, binary.outputView(data));
  };

  const eventEnqueueJoyPadMove = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveS1(data, coord.x);
    binary.saveS1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Joypad, EVENT_JOYPAD.Move, binary.outputView(data));
  };
  const eventEnqueueJoyPadZMove = (queue, value) => {
    const data = binary.createOutput();
    binary.saveU1(data, value);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Joypad, EVENT_JOYPAD.ZMove, binary.outputView(data));
  };
  const eventEnqueueJoyPadUp = (queue, button) => {
    const data = binary.createOutput();
    binary.saveU0(data, button);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Joypad, EVENT_JOYPAD.Button_up, binary.outputView(data));
  };
  const eventEnqueueJoyPadDown = (queue, button) => {
    const data = binary.createOutput();
    binary.saveU0(data, button);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Joypad, EVENT_JOYPAD.Button_down, binary.outputView(data));
  };

  const eventEnqueueScreenDestroy = queue => eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Destroy, new Uint8Array());
  const eventEnqueueScreenClose = queue => eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Close, new Uint8Array());
  // SEventArgsScreenCreate includes the platform CREATESTRUCT on Windows.
  // The caller supplies those authoritative native POD bytes unchanged.
  const eventEnqueueScreenCreate = (queue, key) => eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Create, key);
  const eventEnqueueScreenActivate = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Activate, binary.outputView(data));
  };
  const eventEnqueueScreenDeactivate = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Deactivate, binary.outputView(data));
  };
  const eventEnqueueScreenRedraw = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Redraw, binary.outputView(data));
  };
  const eventEnqueueScreenShow = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Show, binary.outputView(data));
  };
  const eventEnqueueScreenHide = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Hide, binary.outputView(data));
  };
  const eventEnqueueScreenConstraints = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Constraints, binary.outputView(data));
  };
  const eventEnqueueScreenMove = (queue, coord) => {
    const data = binary.createOutput();
    binary.saveU1(data, coord.x);
    binary.saveU1(data, coord.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Move, binary.outputView(data));
  };
  const eventEnqueueScreenResize = (queue, size) => {
    const data = binary.createOutput();
    binary.saveU1(data, size.x);
    binary.saveU1(data, size.y);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.Resize, binary.outputView(data));
  };
  const eventEnqueueScreenSaveFramebuffer = queue => eventEnqueueChild(queue, EVENT_SYSTEM.Screen, EVENT_SCREEN.SaveFramebuffer, new Uint8Array());

  const eventEnqueueRasterClear = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Clear, binary.outputView(data));
  };
  const eventEnqueueRasterOutline = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Outline, binary.outputView(data));
  };
  const eventEnqueueRasterFill = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Fill, binary.outputView(data));
  };
  const eventEnqueueRasterBitBlt = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.BitBlt, binary.outputView(data));
  };
  const eventEnqueueRasterText = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Text, binary.outputView(data));
  };
  const eventEnqueueRasterFont = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Font, binary.outputView(data));
  };
  const eventEnqueueRasterFontIndex = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.FontIndex, binary.outputView(data));
  };
  const eventEnqueueRasterColor = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Color, binary.outputView(data));
  };
  const eventEnqueueRasterColorIndex = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.ColorIndex, binary.outputView(data));
  };
  const eventEnqueueRasterPalette = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.Palette, binary.outputView(data));
  };
  const eventEnqueueRasterPaletteIndex = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.PaletteIndex, binary.outputView(data));
  };
  const eventEnqueueRasterPaletteColor = (queue, key) => {
    const data = binary.createOutput();
    binary.saveU0(data, key);
    return eventEnqueueChild(queue, EVENT_SYSTEM.Raster, EVENT_RASTER.PaletteColor, binary.outputView(data));
  };

  return Object.freeze({
    RESULT, COMMAND, EVENT_SYSTEM, EVENT_SCREEN, EVENT_TEXT, EVENT_KEYBOARD,
    EVENT_MOUSE, EVENT_TOUCH, EVENT_JOYPAD, EVENT_RASTER, EVENT_STORAGE,
    SEventView, SEventViewResult, SEventViewCommand, SEvent,
    SEventResult, SEventCommand, SEViewResult, SEViewCommand,
    SEventSystem, SEViewSystem, SScreenEvent, SScreenEventView,
    SEventRaster, SEViewRaster, SDeviceResult, SDeviceCommand,
    eventWrapChild, eventEnqueueChild, eventExtractAndHandle,
    eventEnqueueTextChar,
    eventEnqueueKeyboardUp, eventEnqueueKeyboardDown,
    eventEnqueueKeyboardSysUp, eventEnqueueKeyboardSysDown,
    eventEnqueueMousePosition, eventEnqueueMouseUp, eventEnqueueMouseDown,
    eventEnqueueMouseDoubleClick, eventEnqueueMouseWheel,
    eventEnqueueTouchBegin, eventEnqueueTouchEnd, eventEnqueueTouchUpdate,
    eventEnqueueTouchOwnership,
    eventEnqueueJoyPadMove, eventEnqueueJoyPadZMove,
    eventEnqueueJoyPadUp, eventEnqueueJoyPadDown,
    eventEnqueueScreenDestroy, eventEnqueueScreenClose, eventEnqueueScreenCreate,
    eventEnqueueScreenActivate, eventEnqueueScreenDeactivate,
    eventEnqueueScreenRedraw, eventEnqueueScreenShow, eventEnqueueScreenHide,
    eventEnqueueScreenConstraints, eventEnqueueScreenMove,
    eventEnqueueScreenResize, eventEnqueueScreenSaveFramebuffer,
    eventEnqueueRasterClear, eventEnqueueRasterOutline, eventEnqueueRasterFill,
    eventEnqueueRasterBitBlt, eventEnqueueRasterText, eventEnqueueRasterFont,
    eventEnqueueRasterFontIndex, eventEnqueueRasterColor,
    eventEnqueueRasterColorIndex, eventEnqueueRasterPalette,
    eventEnqueueRasterPaletteIndex, eventEnqueueRasterPaletteColor,
  });
})();
