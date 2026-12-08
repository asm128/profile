(function (llc) {
	"use strict";

	llc.SCameraPoints = class SCameraPoints {
		constructor() { this.Position = new llc.n3(-.45, .05, -.125, llc.f2_t); this.Target = new llc.n3(0, 0, 0, llc.f2_t); }
	};
	llc.SCameraVectors = class SCameraVectors {
		constructor() { this.Front = new llc.n3(1, 0, 0, llc.f2_t); this.Up = new llc.n3(0, 1, 0, llc.f2_t); this.Right = new llc.n3(0, 0, 1, llc.f2_t); }
	};
	llc.SCameraRange = class SCameraRange {
		constructor() { this.NearFar = new llc.minmax(.0001, 100, llc.f2_t); this.Angle = llc.math_pi * .25; this.Zoom = 1; }
	};
	// Free/orbit navigation recovered from solar_system.js:createCameraControls.
	// Use the current engine vectors and existing camera/time toolbar.
	llc.createCameraControls = function(canvas, world, select) {
		const mode=document.createElement("button");
		mode.id="camera-mode";mode.type="button";select.after(mode);
		const worldUp=new llc.n3(0,1,0),held=new Set(),distances=new Map();
		const movementKeys=new Set(["KeyW","KeyS","KeyA","KeyD","Space","KeyQ","KeyC","KeyZ"]);
		let tracking=true,fast=false,selection=null,position=null,front=null,targetCenter=null,distance=0,minimum=.01,selectedPlanet="earth";
		const active=()=>select.value!=="game"&&select.value!=="ship";
		function updateMode(){mode.textContent=tracking?"Orbit":"Free";mode.setAttribute("aria-pressed",String(tracking));mode.title="T: Free/Orbit · WASD: move · Q/Space: up · Z/C: down · Shift: faster · Shift+wheel: zoom";}
		function toggleMode(){tracking=!tracking;updateMode();}
		updateMode();mode.addEventListener("click",()=>{toggleMode();mode.blur();});
		select.addEventListener("change",()=>{held.clear();fast=false;});
		window.addEventListener("keydown",event=>{
			if(!active()||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(event.target?.tagName||""))return;
			fast=event.shiftKey;
			if(movementKeys.has(event.code)){held.add(event.code);event.preventDefault();return;}
			if(event.repeat)return;
			if(event.code==="KeyT"){event.preventDefault();toggleMode();return;}
			const planets=world.SolarSystem.PlanetarySystem.Body.Keys.filter((_,index)=>world.SolarSystem.PlanetarySystem.Type[index]===llc.CELESTIAL_BODY.Planet);
			let name;
			if(event.code==="Tab"){
				const cycle=["body-0",selectedPlanet,"body-4"],current=cycle.indexOf(select.value);
				name=cycle[current<0?(event.shiftKey?2:0):(current+(event.shiftKey?2:1))%3];
			}else if(/^[0-9]$/.test(event.key)){
				const number=Number(event.key),index=world.SolarSystem.PlanetarySystem.Body.Keys.indexOf(planets[number-1]);
				name=number===0?"original":index===3?"earth":index>=0?"body-"+index:undefined;
			}
			if(name!==undefined){event.preventDefault();select.value=name;select.dispatchEvent(new Event("change"));}
		});
		window.addEventListener("keyup",event=>{held.delete(event.code);fast=event.shiftKey;});
		window.addEventListener("blur",()=>{held.clear();fast=false;});
		document.addEventListener("visibilitychange",()=>{if(document.hidden){held.clear();fast=false;}});
		window.addEventListener("wheel",event=>{
			if(!active()||!position||!event.shiftKey||event.ctrlKey||event.deltaY===0||!event.cancelable)return;
			event.preventDefault();
			const unit=event.deltaMode===1?3:event.deltaMode===2?1:100;
			const toTarget=targetCenter.operatorSubtract(position),range=toTarget.Length();if(!range)return;
			distance=Math.min(200,Math.max(minimum,range*Math.pow(.85,-event.deltaY/unit)));
			position.AddScaled(toTarget,1-distance/range);
		},{passive:false});
		return function(duration,pose){
			mode.disabled=!active();
			if(!active()){held.clear();canvas.dataset.cameraMode="Follow";return pose;}
			targetCenter=pose.target;
			if(selection!==select.value){
				if(selection!==null)distances.set(selection,distance);
				selection=select.value;position=new llc.n3(pose.position.x,pose.position.y,pose.position.z);
				const bodyIndex=selection==="earth"?3:selection.startsWith("body-")?Number(selection.slice(5)):-1;
				if(world.SolarSystem.PlanetarySystem.Type[bodyIndex]===llc.CELESTIAL_BODY.Planet)selectedPlanet=selection;
				front=pose.target.operatorSubtract(position).Normalized();
				distance=distances.get(selection)??(selection==="original"?20:pose.target.operatorSubtract(position).Length());
				minimum=selection==="original"?.01:pose.target.operatorSubtract(position).Length()/6*2.2;
				position=pose.target.operatorSubtract(front.operatorMultiply(distance));
			}
			const right=(Math.abs(front.y)<.98?worldUp:new llc.n3(1,0,0)).Cross(front).Normalized();
			const step=Math.max(minimum,distance*.25)*duration*.25*(fast?10:1),planarStep=step*.5;
			position.AddScaled(front,planarStep*(Number(held.has("KeyW"))-Number(held.has("KeyS"))));
			position.AddScaled(right,planarStep*(Number(held.has("KeyD"))-Number(held.has("KeyA"))));
			position.AddScaled(worldUp,step*(Number(held.has("Space")||held.has("KeyQ"))-Number(held.has("KeyC")||held.has("KeyZ"))));
			const toTarget=pose.target.operatorSubtract(position);distance=toTarget.Length();
			if(tracking&&distance>1e-12)front=toTarget.Normalized();
			canvas.dataset.cameraMode=tracking?"Orbit":"Free";canvas.dataset.cameraPosition=JSON.stringify([position.x,position.y,position.z]);canvas.dataset.cameraFront=JSON.stringify([front.x,front.y,front.z]);
			return {position,target:position.operatorAdd(front.operatorMultiply(distance)),nearFar:new llc.minmax(Math.max(1e-14,Math.min(.1,distance*.005)),pose.nearFar.Max,llc.f2_t)};
		};
	};
})(globalThis.llc || (globalThis.llc = {}));
