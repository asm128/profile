(function(llc){"use strict";
// llc_gui.cpp control ownership/dispatch. CSS/bitmap browser paint is separate.
llc.SGUI=class SGUI{constructor(){this.Controls=new llc.SControlTable();this.Fonts=new llc.array_pod();this.SelectedFont=7;}};
llc.controlInvalid=(gui,id)=>id<0||id>=gui.Controls.States.length||gui.Controls.IsUnused(id)?-1:0;
llc.controlHidden=function(gui,id){const hidden=llc.controlInvalid(gui,id)||gui.Controls.IsHidden(id);return hidden||(!llc.controlInvalid(gui,gui.Controls.States[id].Parent)&&llc.controlHidden(gui,gui.Controls.States[id].Parent));};
llc.controlDisabled=function(gui,id){const disabled=llc.controlInvalid(gui,id)||gui.Controls.IsDisabled(id);return disabled||(!llc.controlInvalid(gui,gui.Controls.States[id].Parent)&&llc.controlDisabled(gui,gui.Controls.States[id].Parent));};
llc.controlTextSet=function(gui,id,text){const old=gui.Controls.Text[id];if(text!==old.Text){old.Text=text;gui.Controls.SetUpdated(id,false);}return 0;};
llc.controlCreate=function(gui){
 const table=gui.Controls,unused=table.States.findIndex(state=>state.IsUnused()),id=unused<0?table.States.length:unused;
 table.States[id]=new llc.SControlState();table.Placement[id]=new llc.SControlPlacement();table.Text[id]=new llc.SControlText();table.Draw[id]={NoClient:false};table.Children[id]=new llc.array_pod();return id;
};
llc.controlSetParent=function(gui,id,parent){
 if(llc.controlInvalid(gui,id))return -1;const table=gui.Controls,old=table.States[id].Parent;if(old===parent)return 0;
 if(parent!==llc.CID_INVALID&&llc.controlInvalid(gui,parent))return -1;if(id===parent)return -1;
 let ancestor=parent;const cycle=table.States.some(()=>{if(llc.controlInvalid(gui,ancestor))return false;const match=ancestor===id;ancestor=table.States[ancestor].Parent;return match;});if(cycle)return -1;
 table.States[id].Parent=parent;
 if(!llc.controlInvalid(gui,old)){const children=table.Children[old],index=children.indexOf(id);if(index>=0){table.SetUpdated(old,false);if(children.remove(index)<0)return -1;}}
 table.SetUpdated(id,false);if(parent===llc.CID_INVALID)return 0;
 if(table.Children[parent].includes(id))return 0;table.SetUpdated(parent,false);if(table.Children[parent].push_back(id)<0)return -1;return 0;
};
llc.controlCreateChild=function(gui,parent){const id=llc.controlCreate(gui);llc.controlSetParent(gui,id,parent);return id;};
llc.controlDelete=function(gui,id,recursive=true){
 if(llc.controlInvalid(gui,id))return -1;const table=gui.Controls;
 table.Children[id].slice().forEach(child=>recursive?llc.controlDelete(gui,child,true):llc.controlSetParent(gui,child,llc.CID_INVALID));
 const parent=table.States[id].Parent;if(!llc.controlInvalid(gui,parent)){const children=table.Children[parent],index=children.indexOf(id);if(index>=0&&children.remove_unordered(index)<0)return -1;}table.SetUnused(id,true);return 0;
};
llc.guiGetProcessableControls=function(gui,indices){gui.Controls.States.forEach((state,id)=>{if(!state.IsUnused()&&!llc.controlDisabled(gui,id)&&!llc.controlHidden(gui,id))indices.push_back(id);});return indices.length;};
llc.guiProcessControls=function(gui,indices,execute){if(typeof indices==="function"){execute=indices;indices=new llc.array_pod();if(llc.guiGetProcessableControls(gui,indices)<0)return -1;}const id=indices.find(index=>gui.Controls.States[index].IsAction());return id===undefined?0:execute(id);};
})(globalThis.llc||(globalThis.llc={}));
