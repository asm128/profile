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
	llc.createCameraControls = function(canvas, world, select, facts=new Map(), labels=[]) {
		const mode=document.createElement("button");
		mode.id="camera-mode";mode.type="button";select.after(mode);
		const worldUp=new llc.n3(0,1,0),held=new Set(),distances=new Map();
		const movementKeys=new Set(["KeyW","KeyS","KeyA","KeyD","Space","KeyQ","KeyC","KeyZ"]);
		const timeControl=document.getElementById("time"),timeRate=document.getElementById("time-value"),heldTimeKeys=new Map();
		let timeScale=llc.f2_t(Number(timeControl?.value??1));
		timeControl?.addEventListener("input",()=>{heldTimeKeys.clear();timeScale=llc.f2_t(Number(timeControl.value));});
		if(timeControl)timeControl.title="Hold + to accelerate solar time; hold - to slow it down. The slider sets 0 to 2.5x.";
		let tracking=true,fast=false,selection=null,position=null,front=null,targetCenter=null,distance=0,minimum=.01,selectedPlanet="earth",resetSelection=null;
		        const nodes=world.Engine.Scene.RenderNodes,earth=world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[3]);
        const earthRadius=nodes.BaseTransforms[earth].NodeSize.x*.5,earthRadiusKm=earthRadius/world.Engine.KilometersToScene;
        const approachRadius=3,eyeHeight=.00002,atmosphereRadius=1.16,radians=Math.PI/180;
        const smoothUnit=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
        let surface=null,bodyIndex=-1,bodyNode=-1,bodyRadius=0,bodyModel=null;
        let up=new llc.n3(0,1,0),right=new llc.n3(1,0,0);
    // Ceilings in km above the terrain: 30,000 ft, 100,000 ft, and the edge of space.
    const earthFlightBands = [[9.144, 2], [30.48, 5], [100, 15], [Infinity, Infinity]];
    const spaceAltitudeKm = earthFlightBands[2][0];
    // Standard-atmosphere layer temperatures.
    const airLayers = [[0, 288.15], [11, 216.65], [20, 216.65], [32, 228.65],
      [47, 270.65], [51, 270.65], [71, 214.65], [84.852, 186.946]];
    function soundSpeedKm(altitudeKm) {
      let temperature = airLayers[airLayers.length - 1][1];
      for(let i = 1; i < airLayers.length; ++i) {
        const [top, atTop] = airLayers[i];
        if(altitudeKm > top) continue;
        const [base, atBase] = airLayers[i - 1];
        temperature = atBase + (atTop - atBase) * (Math.max(0, altitudeKm) - base) / (top - base);
        break;
      }
      return Math.sqrt(1.4 * 287.05 * temperature) / 1000;
    }

    // Spend the available real time in each band the step crosses, in flight order.
    function flyEarthSegment(budget, lengthKm, fromKm, toKm, commandedSpeed) {
      const climb = toKm >= fromKm, slope = toKm - fromKm;
      let band = earthFlightBands.findIndex(([top]) => climb ? fromKm < top : fromKm <= top);
      let start = 0;
      while(start < 1 && budget.seconds > 0) {
        const [top, mach] = earthFlightBands[band];
        const boundary = climb ? top : (band ? earthFlightBands[band - 1][0] : -Infinity);
        const end = slope ? Math.min(1, (boundary - fromKm) / slope) : 1;
        const speed = Math.min(commandedSpeed, mach * soundSpeedKm(fromKm + start * slope));
        const segment = (end - start) * lengthKm;
        const seconds = Math.min(budget.seconds, segment / speed);
        budget.km += seconds * speed;
        budget.seconds -= seconds;
        start = end;
        band += climb ? 1 : -1;
      }
    }

        // Curvature-following approach and terrain contact recovered from the live site.
        const facePlanes=[];let maxFacePlaneLength=1;
        function groundRadius(direction,node=bodyNode){
            if(!facePlanes.length){
                const graphics=world.Engine.Scene.Graphics,mesh=graphics.Meshes.Elements[nodes.RenderNodes[node].Mesh];
                const indexBuffer=graphics.Buffers.Elements[mesh.GeometryBuffers[0]],positionBuffer=graphics.Buffers.Elements[mesh.GeometryBuffers[1]],data=indexBuffer.Data;
                const Index=indexBuffer.Desc.Format.TotalBytes()===1?Uint8Array:indexBuffer.Desc.Format.TotalBytes()===2?Uint16Array:Uint32Array;
                const indices=new Index(data.buffer,data.byteOffset,data.byteLength/Index.BYTES_PER_ELEMENT),vertices=new Float32Array(positionBuffer.Data.buffer,positionBuffer.Data.byteOffset,positionBuffer.Data.byteLength/4);
                const vertex=index=>new llc.n3(vertices[indices[index]*3]*2,vertices[indices[index]*3+1]*2,vertices[indices[index]*3+2]*2);
                for(let i=0;i<indices.length;i+=3){const a=vertex(i),normal=vertex(i+1).operatorSubtract(a).Cross(vertex(i+2).operatorSubtract(a)),offset=normal.Dot(a);if(Math.abs(offset)>1e-10){const plane=normal.operatorDivide(offset);facePlanes.push(plane);maxFacePlaneLength=Math.max(maxFacePlaneLength,plane.Length());}}
            }
            return 1/facePlanes.reduce((maximum,plane)=>Math.max(maximum,plane.Dot(direction)),0);
        }
        function landingBodyRadius(){const name=world.SolarSystem.PlanetarySystem.Body.Keys[bodyIndex],type=facts.get(name)?.subtype;return tracking&&bodyIndex>=0&&(type==="terrestrial"||type==="dwarf")?bodyRadius:0;}
        function enterApproach(radius){
            const radial=position.operatorSubtract(targetCenter).Normalized(),inverse=bodyModel.GetInverse();
            const normal=inverse.TransformDirection(radial).Normalized();
            const reference=up.LengthSquared()>.5&&Math.abs(up.Dot(radial))<.95?up:Math.abs(radial.y)<.95?worldUp:new llc.n3(1,0,0);
            const tangent=reference.operatorSubtract(radial.operatorMultiply(reference.Dot(radial)));
            const heading=inverse.TransformDirection(tangent).Normalized(),ground=groundRadius(normal);
            surface={radius,normal,heading,ground,height:Math.max(eyeHeight,distance/radius-ground)};updateMode();
        }
        function moveAlongSurface(s,forward,sideways,angle){
            const tangent=s.normal.Cross(s.heading).Normalized(),move=s.heading.operatorMultiply(forward).operatorAdd(tangent.operatorMultiply(sideways)).Normalize();
            const rotation=new llc.quat(0,0,0,1).CreateFromAxisAngle(s.normal.Cross(move).Normalized(),angle);
            s.normal=rotation.RotateVector(s.normal).Normalized();s.heading=rotation.RotateVector(s.heading).Normalized();s.ground=groundRadius(s.normal);
        }
        function approachPitch(ratio){return (24+66*smoothUnit((ratio-2)/(approachRadius-2)))*radians;}
        function updateSurface(dt,forward,sideways,vertical,inputRate){
            const s=surface,landed=s.height===eyeHeight;
            if(landed&&vertical<=0&&(forward||sideways)){
                const angularSpeed=bodyNode===earth?Math.min(.05,earthFlightBands[0][1]*soundSpeedKm(0)/(earthRadiusKm*inputRate*(maxFacePlaneLength+eyeHeight))):.05;
                moveAlongSurface(s,forward,sideways,angularSpeed*dt);
            }else if(vertical||forward){
                for(let remaining=dt;remaining>0;){
                    const step=Math.min(remaining,1/30);remaining-=step;
                    const ratio=s.ground+s.height,speed=Math.min(1.1,.035+1.6*s.height);let travel=speed*step;
                    const nearEarthAir=bodyNode===earth&&ratio-travel<=atmosphereRadius,bend=smoothUnit((atmosphereRadius-ratio)/(atmosphereRadius-1.035));
                    const pitch=approachPitch(ratio)*(1-bend)+Math.PI/2*bend;
                    if(bodyNode===earth&&(s.height-travel)*earthRadiusKm<=spaceAltitudeKm){const seconds=step/inputRate,budget={seconds,km:0},fromKm=s.height*earthRadiusKm,lengthKm=travel*earthRadiusKm,toKm=fromKm+lengthKm*(vertical||-forward*Math.sin(pitch));flyEarthSegment(budget,lengthKm,fromKm,toKm,lengthKm/seconds);travel=budget.km/earthRadiusKm;}
                    if(vertical)s.height=Math.max(eyeHeight,s.height+vertical*travel);
                    else{travel=forward>0?Math.min(travel,(s.height-eyeHeight)/Math.sin(pitch)):-travel;if(bend<1&&travel){const arcRadius=nearEarthAir?Math.max(ratio,ratio-travel*Math.sin(pitch)):ratio;moveAlongSurface(s,1,0,travel*Math.cos(pitch)/arcRadius);if(nearEarthAir)s.height=ratio-s.ground;}s.height=Math.max(eyeHeight,s.height-travel*Math.sin(pitch));}
                    if(s.height===eyeHeight)break;
                }
            }
            const radial=bodyModel.TransformDirection(s.normal).Normalized(),tangent=bodyModel.TransformDirection(s.heading).Normalized();
            distance=(s.ground+s.height)*s.radius;position=targetCenter.operatorAdd(radial.operatorMultiply(distance));
            const ratio=distance/s.radius,pitch=approachPitch(ratio)*smoothUnit((ratio-1.035)/(atmosphereRadius-1.035));
            front=tangent.operatorMultiply(Math.cos(pitch)).operatorAdd(radial.operatorMultiply(-Math.sin(pitch))).Normalize();right=radial.Cross(tangent).Normalized();up=front.Cross(right).Normalized();
            if(ratio>approachRadius&&(vertical>0||forward<0))surface=null;
            if(!surface||landed!==(s.height===eyeHeight))updateMode();
        }
const active=()=>select.value!=="game"&&select.value!=="ship";
		function updateMode(){mode.textContent=surface?(surface.height===eyeHeight?"Landed":"Approach"):tracking?"Orbit":"Free";mode.setAttribute("aria-pressed",String(tracking));mode.title="T: Free/Orbit · R: reset selected camera · WASD: move · Q/Space: up · Z/C: down · Shift: faster · Shift+wheel: zoom";}
		function toggleMode(){surface=null;tracking=!tracking;updateMode();}
		updateMode();mode.addEventListener("click",()=>{toggleMode();mode.blur();});
		select.addEventListener("change",()=>{held.clear();fast=false;});
		window.addEventListener("keydown",event=>{
			if(!active()||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(event.target?.tagName||""))return;
			fast=event.shiftKey;
			const faster=event.code==="NumpadAdd"||event.key==="+";
			if(faster||event.code==="NumpadSubtract"||event.key==="-"){heldTimeKeys.set(event.code,faster?1:-1);event.preventDefault();return;}
			if(movementKeys.has(event.code)){held.add(event.code);event.preventDefault();return;}
			if(event.repeat)return;
			if(event.code==="KeyR"){event.preventDefault();resetSelection=select.value;return;}
			if(event.code==="KeyT"){event.preventDefault();toggleMode();return;}
			const planets=world.SolarSystem.PlanetarySystem.Body.Keys.filter((_,index)=>world.SolarSystem.PlanetarySystem.Type[index]===llc.CELESTIAL_BODY.Planet);
			let name;
			if(event.code==="Tab"){
				const system=world.SolarSystem.PlanetarySystem,parent=selectedPlanet==="earth"?3:Number(selectedPlanet.slice(5));
				const cycle=["body-0",selectedPlanet,...system.Body.Keys.flatMap((_,index)=>system.Parent[index]===parent&&system.Type[index]===llc.CELESTIAL_BODY.Moon?["body-"+index]:[])],current=cycle.indexOf(select.value);
				name=cycle[current<0?(event.shiftKey?cycle.length-1:0):(current+(event.shiftKey?cycle.length-1:1))%cycle.length];
			}else if(/^[0-9]$/.test(event.key)){
				const number=Number(event.key),index=world.SolarSystem.PlanetarySystem.Body.Keys.indexOf(planets[number-1]);
				name=number===0?"original":index===3?"earth":index>=0?"body-"+index:undefined;
			}
			if(name!==undefined){event.preventDefault();select.value=name;select.dispatchEvent(new Event("change"));}
		});
		window.addEventListener("keyup",event=>{held.delete(event.code);heldTimeKeys.delete(event.code);fast=event.shiftKey;});
		window.addEventListener("blur",()=>{held.clear();heldTimeKeys.clear();fast=false;});
		document.addEventListener("visibilitychange",()=>{if(document.hidden){held.clear();heldTimeKeys.clear();fast=false;}});
		window.addEventListener("wheel",event=>{
			if(!active()||!position||!event.shiftKey||event.ctrlKey||event.deltaY===0||!event.cancelable)return;
			event.preventDefault();
			if(surface){if(event.deltaY<0)return;surface=null;updateMode();}
const unit=event.deltaMode===1?3:event.deltaMode===2?1:100;
			const toTarget=targetCenter.operatorSubtract(position),range=toTarget.Length();if(!range)return;
			distance=Math.min(200,Math.max(minimum,range*Math.pow(.85,-event.deltaY/unit)));
			const radius=landingBodyRadius();if(radius&&distance<range&&range>=approachRadius*radius&&distance<=approachRadius*radius){distance=approachRadius*radius;position=targetCenter.operatorSubtract(toTarget.operatorMultiply(distance/range));enterApproach(radius);return;}
position.AddScaled(toTarget,1-distance/range);
		},{passive:false});
		const updateCamera=function(duration,pose){
			mode.disabled=!active();
			if(!active()){held.clear();canvas.dataset.cameraMode="Follow";return pose;}
			targetCenter=pose.target;bodyIndex=select.value==="earth"?3:select.value.startsWith("body-")?Number(select.value.slice(5)):-1;bodyNode=bodyIndex<0?-1:world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[bodyIndex]);bodyRadius=bodyNode<0?0:nodes.BaseTransforms[bodyNode].NodeSize.x*.5;bodyModel=bodyNode<0?null:nodes.Transforms[bodyNode].Model;
			if(selection!==select.value){
				if(selection!==null)distances.get(selection).distance=surface?minimum:distance;surface=null;updateMode();
				selection=select.value;position=new llc.n3(pose.position.x,pose.position.y,pose.position.z);
				const bodyIndex=selection==="earth"?3:selection.startsWith("body-")?Number(selection.slice(5)):-1;
				if(world.SolarSystem.PlanetarySystem.Type[bodyIndex]===llc.CELESTIAL_BODY.Planet)selectedPlanet=selection;
				else if(world.SolarSystem.PlanetarySystem.Type[bodyIndex]===llc.CELESTIAL_BODY.Moon){const parent=world.SolarSystem.PlanetarySystem.Parent[bodyIndex];selectedPlanet=parent===3?"earth":"body-"+parent;}
				front=pose.target.operatorSubtract(position).Normalized();
				if(!distances.has(selection)){
                    let creationDistance=pose.target.operatorSubtract(position).Length();
                    if(selection==="original"&&labels.length){
                        const tangent=Math.tan(pose.fieldOfView/2),aspect=canvas.width/canvas.height;
                        const elevated=new llc.n3(front.x,0,front.z,llc.f3_t).Normalized().operatorMultiply(Math.SQRT1_2);elevated.y=-Math.SQRT1_2;
                        const names=labels.filter(label=>!label.moon);
                        // Keep the Sun centered. Rotate the higher view to fill both horizontal edges.
                        const fitted=Array.from({length:72},(_,index)=>elevated.operatorMultiply(1).RotateY(index*llc.math_pi*2/72)).reduce((best,direction)=>{
                            const view=new llc.m4(undefined,llc.f3_t);view.LookAt(pose.target,pose.target.operatorAdd(direction),worldUp);
                            const points=names.map(label=>({label,center:view.Transform(nodes.Transforms[label.node].Model.GetTranslation())}));
                            const range=points.reduce((distance,{label,center})=>{
                                const horizontal=tangent*aspect*Math.max(.1,1-(label.title.width+48)/canvas.width);
                                const vertical=tangent*Math.max(.1,1-2*(label.title.height+37)/canvas.height);
                                return Math.max(distance,(Math.abs(center.x)+label.radius)/horizontal-center.z,(Math.abs(center.y)+label.radius)/vertical-center.z,2.2*label.radius-center.z);
                            },.01);
                            const bounds=points.reduce((box,{label,center})=>{
                                const depth=range+center.z,x=center.x/(depth*tangent*aspect),y=-center.y/(depth*tangent)-2*(label.title.height+13)/canvas.height;
                                return {left:Math.min(box.left,x-label.title.width/canvas.width),right:Math.max(box.right,x+label.title.width/canvas.width),top:Math.min(box.top,y),bottom:Math.max(box.bottom,y+2*label.title.height/canvas.height)};
                            },{left:0,right:0,top:0,bottom:0});
                            const score=bounds.right-bounds.left-.05*Math.abs(bounds.right+bounds.left)+.02*(bounds.bottom-bounds.top);
                            return !best||score>best.score?{front:direction,distance:range,score}:best;
                        },null);
                        front=fitted.front;creationDistance=fitted.distance;
                    }
                    distances.set(selection,{distance:creationDistance,creationOffset:front.operatorMultiply(-creationDistance)});
                }
				distance=distances.get(selection).distance;
                if(selection==="original")front=distances.get(selection).creationOffset.operatorMultiply(-1).Normalized();
				minimum=selection==="original"?.01:pose.target.operatorSubtract(position).Length()/6*2.2;
				position=pose.target.operatorSubtract(front.operatorMultiply(distance));
			}
			if(resetSelection===selection){const camera=distances.get(selection);position=targetCenter.operatorAdd(camera.creationOffset);front=targetCenter.operatorSubtract(position).Normalized();distance=camera.creationOffset.Length();camera.distance=distance;surface=null;held.clear();fast=false;resetSelection=null;updateMode();}
			            const inputRate=.25*(fast?10:1);let movementTime=Math.min(duration,.05)*inputRate;
            const step=Math.max(minimum,distance*.25)*movementTime,planarStep=step*.5;
            const forward=Number(held.has("KeyW"))-Number(held.has("KeyS")),sideways=Number(held.has("KeyD"))-Number(held.has("KeyA")),vertical=Number(held.has("Space")||held.has("KeyQ"))-Number(held.has("KeyC")||held.has("KeyZ"));
            if(!surface&&forward>0){const radius=landingBodyRadius();distance=targetCenter.operatorSubtract(position).Length();if(radius&&distance-planarStep<=radius*approachRadius){if(distance>radius*approachRadius){const inbound=distance-radius*approachRadius;position.AddScaled(targetCenter.operatorSubtract(position),inbound/distance);movementTime*=1-inbound/planarStep;distance=radius*approachRadius;}enterApproach(radius);}}
            if(surface)updateSurface(movementTime,forward,sideways,vertical,inputRate);
            else{right=(Math.abs(front.y)<.98?worldUp:new llc.n3(1,0,0)).Cross(front).Normalized();position.AddScaled(front,planarStep*forward);position.AddScaled(right,planarStep*sideways);position.AddScaled(worldUp,step*vertical);const toTarget=pose.target.operatorSubtract(position);distance=toTarget.Length();if(tracking&&distance>1e-12)front=toTarget.Normalized();right=(Math.abs(front.y)<.98?worldUp:new llc.n3(1,0,0)).Cross(front).Normalized();up=front.Cross(right).Normalized();}
            canvas.dataset.cameraSurface=surface?(surface.height===eyeHeight?"Landed":"Approach"):"";canvas.dataset.cameraAltitude=surface?String(surface.height*surface.radius/world.Engine.KilometersToScene):"";
            canvas.dataset.cameraMode=tracking?"Orbit":"Free";canvas.dataset.cameraPosition=JSON.stringify([position.x,position.y,position.z]);canvas.dataset.cameraFront=JSON.stringify([front.x,front.y,front.z]);
			return {position,target:position.operatorAdd(front.operatorMultiply(distance)),up,nearFar:new llc.minmax(surface?Math.max(1e-14,Math.min(distance*.005,surface.height*surface.radius*.25)):Math.max(1e-14,Math.min(.1,distance*.005)),pose.nearFar.Max,llc.f2_t)};
		};
		// Recover test_gpk_solarsystem's float time control; body motion remains engine-owned.
		updateCamera.updateTimeScale=function(duration){
			const previous=timeScale,seconds=llc.f2_t(duration),directions=[...heldTimeKeys.values()];
			if(directions.includes(-1))timeScale=llc.f2_t(timeScale*llc.f2_t(.5*seconds));
			if(directions.includes(1))timeScale=llc.f2_t(timeScale+llc.f2_t(llc.f2_t(llc.f2_t(.1)*seconds)+llc.f2_t(timeScale*.25)));
			if(!Number.isFinite(timeScale*duration))timeScale=previous;
			if(timeRate)timeRate.textContent=Number(timeScale.toPrecision(3))+"×";
			canvas.dataset.solarTimeScale=String(timeScale);
			return timeScale;
		};
		return updateCamera;
	};
})(globalThis.llc || (globalThis.llc = {}));
