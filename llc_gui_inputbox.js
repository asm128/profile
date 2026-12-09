(function(llc){"use strict";
// llc_gui_inputbox.h/.cpp, source character set, geometry and edit transitions.
const commandNames=["Escape","Enter","Backspace","Clear","Left","Right","Up","Down"];
const setupFail=function(gui,keyboard,error){if(keyboard.IdRoot!==llc.CID_INVALID)llc.controlDelete(gui,keyboard.IdRoot);keyboard.IdRoot=llc.CID_INVALID;keyboard.Characters.clear();keyboard.Commands.clear();return error;};
llc.virtualKeyboardSetup437=function(gui,keyboard){const keys=Array.from({length:254},(_,index)=>index+1);keys.push(33,63);const result=llc.virtualKeyboardSetup(gui,keyboard,32,new llc.n2(14,22,llc.u1_t),keys);if(result<0)return result;gui.Controls.SetHidden(keyboard.IdRoot,true);return keyboard.IdRoot;};
llc.virtualKeyboardSetup=function(gui,keyboard,rowWidth,keySize,keys){
 if(keyboard.IdRoot!==llc.CID_INVALID||!rowWidth||!keySize.x||!keySize.y)return -1;
 const rowCount=Math.trunc(keys.length/rowWidth)+Number(Boolean(keys.length%rowWidth)),width=keySize.x*rowWidth+4+88,height=llc.max(keySize.y*rowCount+4,8*20+4);
 if(width>32767||height>32767)return -1;
 if(keyboard.Characters.resize(keys.length)<0||keyboard.Commands.resize(8)<0)return -1;
 keyboard.IdRoot=llc.controlCreate(gui);if(keyboard.IdRoot<0)return keyboard.IdRoot;
 const root=gui.Controls.Placement[keyboard.IdRoot];root.Area.Size=new llc.n2(width,height,llc.s1_t);root.Align=llc.ALIGN.CENTER_BOTTOM;
 let error=0;
 keys.some((character,index)=>{const id=llc.controlCreateChild(gui,keyboard.IdRoot);if(id<0){error=id;return true;}const place=gui.Controls.Placement[id];place.Area.Size=keySize.s1();place.Area.Offset=new llc.n2(index%rowWidth*keySize.x,Math.trunc(index/rowWidth)*keySize.y,llc.s1_t);place.Border={Left:1,Top:1,Right:1,Bottom:1};gui.Controls.Text[id].Align=llc.ALIGN.CENTER;error=llc.controlTextSet(gui,id,String.fromCharCode(llc.u0_t(character)));if(error<0)return true;keyboard.Characters[index]=new llc.SVirtualKeyboardCharacter(id,character);return false;});
 if(error<0)return setupFail(gui,keyboard,error);
 commandNames.some((name,index)=>{const id=llc.controlCreateChild(gui,keyboard.IdRoot);if(id<0){error=id;return true;}const place=gui.Controls.Placement[id];place.Area.Size=new llc.n2(88,20,llc.s1_t);place.Area.Offset.y=index*20;place.Align=llc.ALIGN.TOP_RIGHT;place.Border={Left:1,Top:1,Right:1,Bottom:1};gui.Controls.Text[id].Align=llc.ALIGN.CENTER;error=llc.controlTextSet(gui,id,name);if(error<0)return true;keyboard.Commands[index]=new llc.SVirtualKeyboardCommand(id,llc.SYSTEM_KEY[name]);return false;});
 return error<0?setupFail(gui,keyboard,error):keyboard.IdRoot;
};
llc.SInputBox=class SInputBox{
 constructor(){this.IdRoot=-1;this.IdText=-1;this.VirtualKeyboard=new llc.SVirtualKeyboard();this.Text="";this.MaxLength=16;this.Editing=false;}
 SetText(gui,text){this.Text=text;return llc.controlTextSet(gui,this.IdText,this.Text);}
 Edit(gui,editing){this.Editing=Boolean(editing);gui.Controls.SetHidden(this.IdRoot,!this.Editing);return Number(this.Editing);}
 Update(gui,keyboard,frameEvents,processableControls){
  if(!this.Editing)return 0;const events=Array.from(frameEvents);let handled=llc.CID_INVALID;
  const process=llc.guiProcessControls(gui,processableControls,id=>{const result=llc.virtualKeyboardHandleEvent(keyboard,id,events);if(result<0)return result;if(result)handled=id;return result;});if(process<0)return process;
  let enter=false,error=0;
  events.some(event=>{
   if(!event){error=-1;return true;}
   if(event.Type===llc.EVENT_SYSTEM_Text)error=llc.eventExtractAndHandle(event,child=>{if(child.Type!==llc.EVENT_TEXT_Char)return 0;const input=new llc.view(child.Data),character=new Uint32Array(1);if(llc.loadPOD(input,character)<0||input.size())return -1;if(this.Text.length<this.MaxLength&&character[0]>=32&&character[0]<=255){this.Text+=String.fromCharCode(character[0]);return llc.controlTextSet(gui,this.IdText,this.Text);}return 0;});
   else if(event.Type===llc.EVENT_SYSTEM_Keyboard)error=llc.eventExtractAndHandle(event,child=>{if(child.Type!==llc.EVENT_KEYBOARD_Down)return 0;const input=new llc.view(child.Data),key=new Uint8Array(1);if(llc.loadPOD(input,key)<0||input.size())return -1;switch(key[0]){case llc.SYSTEM_KEY.Escape:this.Edit(gui,false);break;case llc.SYSTEM_KEY.Enter:enter=true;break;case llc.SYSTEM_KEY.Backspace:if(this.Text.length){this.Text=this.Text.slice(0,-1);return llc.controlTextSet(gui,this.IdText,this.Text);}break;case llc.SYSTEM_KEY.Clear:this.Text="";return llc.controlTextSet(gui,this.IdText,this.Text);}return 0;});
   return error<0;
  });
  return error<0?error:enter?2147483647:handled!==llc.CID_INVALID?handled:0;
 }
};
llc.inputBoxCreate=function(box,gui,parent=llc.CID_INVALID){
 if(box.IdRoot!==llc.CID_INVALID||(parent!==llc.CID_INVALID&&llc.controlInvalid(gui,parent)))return -1;
 box.IdRoot=llc.controlCreate(gui);if(box.IdRoot<0)return box.IdRoot;
 if(parent!==llc.CID_INVALID&&llc.controlSetParent(gui,box.IdRoot,parent)<0){llc.controlDelete(gui,box.IdRoot);box.IdRoot=-1;return -1;}
 box.IdText=llc.controlCreateChild(gui,box.IdRoot);if(box.IdText<0){llc.controlDelete(gui,box.IdRoot);box.IdRoot=-1;return box.IdText;}
 const table=gui.Controls;table.States[box.IdRoot].Mask&=~llc.GUI_CONTROL_FLAG_Hovered;table.Placement[box.IdRoot].Border={Left:0,Top:0,Right:0,Bottom:0};table.Placement[box.IdRoot].Margin={Left:0,Top:0,Right:0,Bottom:0};table.Draw[box.IdRoot].NoClient=true;
 const text=table.Placement[box.IdText];text.Border={Left:2,Top:2,Right:2,Bottom:2};text.Margin={Left:1,Top:1,Right:1,Bottom:1};text.Area.Size=new llc.n2(0,22,llc.s1_t);table.Text[box.IdText].Align=llc.ALIGN.CENTER;
 const result=llc.virtualKeyboardSetup437(gui,box.VirtualKeyboard);if(result<0){llc.controlDelete(gui,box.IdRoot);box.IdRoot=box.IdText=-1;return result;}
 if(llc.controlSetParent(gui,box.VirtualKeyboard.IdRoot,box.IdRoot)<0){llc.controlDelete(gui,box.VirtualKeyboard.IdRoot);llc.controlDelete(gui,box.IdRoot);box.IdRoot=box.IdText=-1;box.VirtualKeyboard=new llc.SVirtualKeyboard();return -1;}
 table.SetHidden(box.VirtualKeyboard.IdRoot,false);const keyboard=table.Placement[box.VirtualKeyboard.IdRoot];keyboard.Align=text.Align;keyboard.Area.Offset.y=text.Area.Offset.y+text.Area.Size.y;text.Area.Size.x=keyboard.Area.Size.x;table.Placement[box.IdRoot].Area.Size=new llc.n2(text.Area.Size.x,text.Area.Size.y+keyboard.Area.Size.y,llc.s1_t);box.Edit(gui,box.Editing);return box.IdRoot;
};
})(globalThis.llc||(globalThis.llc={}));
