"use strict";

const llcEvent = (() => {
  const SYSTEM_EVENT = Object.freeze({
    Runtime: 0, Screen: 1, Keyboard: 2, Mouse: 3, Touch: 4, Joypad: 5,
    Text: 6, GUI: 7, Microphone: 8, Speaker: 9, Camera: 10, Raster: 11,
    Device: 12, Wire: 13, Bus: 14, Command: 15,
  });
  const EVENT_KEYBOARD = Object.freeze({Up: 0, Down: 1, SysUp: 2, SysDown: 3});
  const EVENT_MOUSE = Object.freeze({Position: 0, Up: 1, Down: 2, DoubleClick: 3, Wheel: 4});

  class SEvent {
    constructor(type, data) {
      this.Type = type;
      this.Data = structuredClone(data);
    }

    ExtractChild() { return new SEvent(this.Data.Type, this.Data.Data); }
  }

  class SEventQueue {
    constructor() { this.Events = []; }

    EnqueueChild(parentType, childType, data) {
      this.Events.push(new SEvent(parentType, {Type: childType, Data: data}));
    }

    Take() {
      const events = this.Events;
      this.Events = [];
      return events;
    }
  }

  return {SYSTEM_EVENT, EVENT_KEYBOARD, EVENT_MOUSE, SEvent, SEventQueue};
})();
