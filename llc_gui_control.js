(function(llc){"use strict";
llc.SControlPlacement=class SControlPlacement{constructor(){this.Area=new llc.rect2(new llc.n2(0,0,llc.s1_t),new llc.n2(16,16,llc.s1_t),llc.s1_t);this.Margin={Left:1,Top:1,Right:1,Bottom:1};this.Border={Left:1,Top:1,Right:1,Bottom:1};this.Align=llc.ALIGN.TOP_LEFT;}};
llc.SControlText=class SControlText{constructor(){this.Text="";this.Align=llc.ALIGN.CENTER;this.FontSelected=-1;}};
// Control data consumed by the input-box port. Browser painting is in profile.js;
// the native palette, raster draw and general layout engines are not replaced here.
llc.SControlTable=class SControlTable{constructor(){this.States=new llc.array_pod();this.Placement=new llc.array_pod();this.Text=new llc.array_pod();this.Draw=new llc.array_pod();this.Children=new llc.array_pod();this.EventQueue=new llc.array_pod();}};
Object.keys(llc.GUI_CONTROL_FLAG).forEach(name=>{
 llc.SControlTable.prototype["Is"+name]=function(id){return this.States[id]["Is"+name]();};
 llc.SControlTable.prototype["Set"+name]=function(id,value){return this.States[id]["Set"+name](id,this.EventQueue,value);};
});
})(globalThis.llc||(globalThis.llc={}));
