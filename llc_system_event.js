(function(llc){"use strict";
// llc_system_event.h: the system event type remains one byte.
llc.EVENT_SYSTEM=Object.freeze({Runtime:0,Screen:1,Keyboard:2,Mouse:3,Touch:4,Joypad:5,Text:6,GUI:7,Microphone:8,Speaker:9,Camera:10,Raster:11,Device:12,Wire:13,Bus:14,Command:15});
Object.entries(llc.EVENT_SYSTEM).forEach(([name,value])=>{llc["EVENT_SYSTEM_"+name]=value;});
llc.SEventSystem=llc.SEvent;llc.SEViewSystem=llc.SEventView;
})(globalThis.llc||(globalThis.llc={}));