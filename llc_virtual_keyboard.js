(function(llc){"use strict";
// llc_virtual_keyboard.h/.cpp; control creation and drawing remain owned by SGUI.
llc.SVirtualKeyboardCharacter=class SVirtualKeyboardCharacter{constructor(id=-1,character=0){this.IdControl=llc.s1_t(id);this.Character=llc.u2_t(character);}};
llc.SVirtualKeyboardCommand=class SVirtualKeyboardCommand{constructor(id=-1,key=0){this.IdControl=llc.s1_t(id);this.Key=llc.u0_t(key);}};
llc.SVirtualKeyboard=class SVirtualKeyboard{constructor(){this.IdRoot=-1;this.Characters=new llc.array_pod();this.Commands=new llc.array_pod();}};
llc.virtualKeyboardHandleEvent=function virtualKeyboardHandleEvent(keyboard,iControl,events){
 const character=keyboard.Characters.find(item=>iControl===item.IdControl);
 if(character){const result=llc.eventEnqueueTextChar(events,character.Character);return result<0?result:1;}
 const command=keyboard.Commands.find(item=>iControl===item.IdControl);
 if(command){const result=llc.eventEnqueueKeyboardDown(events,llc.u0_t(command.Key));return result<0?result:1;}
 return 0;
};
})(globalThis.llc||(globalThis.llc={}));