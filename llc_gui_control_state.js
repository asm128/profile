(function(llc){"use strict";
llc.CID_INVALID=-1;
llc.GUI_CONTROL_FLAG=Object.freeze({Hidden:1,Disabled:2,Hovered:4,Pressed:8,Focused:16,Selected:32,Updated:64,Action:128,Dragging:256,Unused:65535});
llc.EVENT_GUI_CONTROL_StateChange=2;
llc.eventEnqueueGuiControlStateChange=function(queue,id,oldState,newState){return llc.eventEnqueueChild(queue,llc.EVENT_SYSTEM_GUI,llc.EVENT_GUI_CONTROL_StateChange,new Uint16Array([id,llc.bit_clear(oldState,newState),llc.bit_clear(newState,oldState)]));};
llc.SControlState=class SControlState{constructor(){this.Parent=-1;this.Flag=0;this.Mask=65535;}};
Object.entries(llc.GUI_CONTROL_FLAG).forEach(([name,flag])=>{
 llc["GUI_CONTROL_FLAG_"+name]=flag;
 llc.SControlState.prototype["Is"+name]=function(){return Boolean(name==="Unused"?llc.bit_test(this.Flag,flag):llc.bit_test_masked(this.Flag,this.Mask,flag));};
 llc.SControlState.prototype["Set"+name]=function(id,queue,value){
  const old=this.Flag;
  if(name==="Pressed"&&!value&&this.IsPressed()&&this.IsHovered()&&!this.IsDragging())this.Flag=llc.bit_set_masked(this.Flag,this.Mask,llc.GUI_CONTROL_FLAG_Action,true);
  this.Flag=llc.u1_t(name==="Unused"?llc.bit_set(this.Flag,flag,value):llc.bit_set_masked(this.Flag,this.Mask,flag,value));
  if(old!==this.Flag)llc.eventEnqueueGuiControlStateChange(queue,id,old,this.Flag);
  return Boolean(this.Flag);
 };
});
})(globalThis.llc||(globalThis.llc={}));
