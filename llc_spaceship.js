(function (llc) {
	"use strict";
	const spaceshipShaderURI=document.currentScript.src;
	llc.SHIP_GEOMETRY = Object.freeze({Line:0,Triangle:1,Rectangle:2,Circle:3,Frame:4,Ring:5,Cube:6,Sphere:7,Cylinder:8,Engine:100,Gun:101,Wafer:102,Cannon:103,Shotgun:104,WaferShotgun:105,Cannonball:106,Rocket:107,Missile:108,Bullet:109,Shred:110,Nitro:111});
	llc.SHIP_PART_TYPE = Object.freeze({Cargo:0,Cannon:1,Wafer:2,Gun:3,ShotgunWafer:4,Shotgun:5,Coil:6,Shield:7,Silo:8,Tractor:9});
	llc.SHIP_ACTION = Object.freeze({Spawn:0,MoveLeft:1,MoveRight:2,MoveUp:3,MoveDown:4,RotateXUp:5,RotateXDown:6,RotateZFront:7,RotateZBack:8,RotateYLeft:9,RotateYRight:10,Turbo:11,Bomb:12,Lock:13,Unlock:14,Dash:15,Vanish:16,Explode:17,Hit:18});
	llc.SSpaceshipOrbiter = class SSpaceshipOrbiter { constructor() { this.Type = llc.SHIP_PART_TYPE.Cargo; this.Health = new llc.gaugemax(0,0,llc.s2_t); this.Weapon = 0xffffffff; this.ActiveAction = 0xffffffff; } };
	llc.SSpaceshipScore = class SSpaceshipScore { constructor() { this.Score = 0n; this.Hits = 0n; this.Shots = 0n; this.Bullets = 0n; this.DamageDone = 0n; this.DamageReceived = 0n; this.HitsSurvived = 0n; this.OrbitersLost = 0; this.KilledShips = 0; this.KilledOrbiters = 0; } };
	llc.SSpaceshipCore = class SSpaceshipCore { constructor() { this.Team = 0; this.Nitro = new llc.gaugemax(0,0,llc.f2_t); this.Health = 0; this.AvailableNitros = 0; this.TimePlayed = 0; } };
	llc.SSpaceshipManager = class SSpaceshipManager {
		constructor() { this.ShipScores = new llc.array_pod(); this.ShipCores = new llc.array_pod(); this.ShipParts = new llc.array_pod(); this.Orbiters = new llc.array_pod(); this.ShipOrbiterActionQueue = new llc.array_pod(); }
		Clear() { this.ShipScores.clear(); this.ShipCores.clear(); this.ShipParts.clear(); this.Orbiters.clear(); this.ShipOrbiterActionQueue.clear(); return 0; }
		GetShipHealth(iShipCore) {
			let totalHealth = 0;
			const shipCoreParts = this.ShipParts[iShipCore];
			for (let iShipCorePart = 0,countParts = shipCoreParts.length; iShipCorePart < countParts; ++iShipCorePart) totalHealth = llc.s2_t(totalHealth + this.Orbiters[shipCoreParts[iShipCorePart]].Health.Value);
			return totalHealth;
		}
		GetTeamHealth(teamId) {
			let totalHealth = 0;
			for (let iShipCore = 0,countShips = this.ShipCores.length; iShipCore < countShips; ++iShipCore) {
				if (this.ShipCores[iShipCore].Team !== teamId) continue;
				const shipCoreParts = this.ShipParts[iShipCore];
				for (let iShipCorePart = 0,countParts = shipCoreParts.length; iShipCorePart < countParts; ++iShipCorePart) totalHealth = llc.s2_t(totalHealth + this.Orbiters[shipCoreParts[iShipCorePart]].Health.Value);
			}
			return totalHealth;
		}
	};
    // Preserved WebGL chrome/portal state; native ship construction and motion own the transforms.
    llc.createSpaceshipPresentation=function(renderer,world){
        const NodeKinds=new Map();NodeKinds.set(world.Engine.GetRenderNode(world.ShipCore),11);
        // Requested mechanical pose constraints; the native C++ prototype has no servo controller yet.
        const jointTravel=llc.f2_t(llc.math_pi),axisZ=new llc.n3(0,0,1,llc.f2_t),axisY=new llc.n3(0,1,0,llc.f2_t);
        const cranes=world.Engine.GetChildren(world.ShipCore).filter(id=>world.Engine.Entities.Names[id]==="Ship Crane");
        world.CraneControllers=cranes.map(function(crane){
            const wheel=world.Engine.GetChildren(crane).find(id=>world.Engine.Entities.Names[id].startsWith("Ship Crane Wheel")),bar=world.Engine.GetChildren(wheel).find(id=>world.Engine.Entities.Names[id].startsWith("Ship Crane Bar")),grip=world.Engine.GetChildren(bar).find(id=>world.Engine.Entities.Names[id].startsWith("Ship Crane Grip"));
            const wheelRate=world.Engine.GetBodyForces(wheel).Rotation.z,gripRate=world.Engine.GetBodyForces(grip).Rotation,rest=world.Engine.GetBodyCenter(wheel).Orientation;
            const servo={crane,wheel,bar,grip,base:new llc.gaugeminmax(new llc.minmax(0,jointTravel,llc.f2_t),0,llc.f2_t),elbow:new llc.gaugeminmax(new llc.minmax(-jointTravel,0,llc.f2_t),0,llc.f2_t),baseRate:wheelRate,elbowRate:gripRate.z,rollRate:gripRate.y,roll:0,rest:new llc.quat(rest.x,rest.y,rest.z,rest.w,llc.f2_t)};
            world.Engine.SetRotation(wheel,new llc.n3(0,0,0,llc.f2_t));world.Engine.SetRotation(grip,new llc.n3(0,0,0,llc.f2_t));return servo;
        });
        let previousPoseSeconds=0;
        // Native gravity-center meshes are diagnostic spheres, not planetary rings.
        // psGravityCenter already suppresses them in the web presentation.
        world.Engine.Entities.Names.forEach(function(name,index){if(name==="Energy Disc"&&world.Engine.Entities.Entities[index].Parent===world.ShipRing)NodeKinds.set(world.Engine.GetRenderNode(index),12);});
        let seed=(Math.random()*4294967296)>>>0;
        function skyRandom(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
        const bolts=Array.from({length:3},()=>({bearing:skyRandom()*2*Math.PI,drift:(skyRandom()-.5)*.9,rate:3.1+4.6*skyRandom(),offset:80*skyRandom(),salt:49*skyRandom()}));
        renderer.WebPresentation={NodeKinds,Light:new Float32Array(4),Axis:new Float32Array(3),BoltState:new Float32Array(12),Phase:0};
        return function(seconds){
            const duration=seconds-previousPoseSeconds;previousPoseSeconds=seconds;
            world.CraneControllers.forEach(function(servo){
                servo.base.SetClamp(servo.base.Value+servo.baseRate*duration);
                // The bar's rest rotation reverses the grip's hinge axis: total bend = base - elbow.
                servo.elbow.Limits.Min=llc.f2_t(servo.base.Value-jointTravel);servo.elbow.Limits.Max=servo.base.Value;
                servo.elbow.SetClamp(servo.elbow.Value+servo.elbowRate*duration);servo.roll=(servo.roll+servo.rollRate*duration)%llc.math_2pi;
                world.Engine.SetOrientation(servo.wheel,new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(axisZ,servo.base.Value).operatorMultiply(servo.rest));
                world.Engine.SetOrientation(servo.grip,new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(axisZ,servo.elbow.Value).operatorMultiply(new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(axisY,servo.roll)));
            });
            world.Engine.Update(0);
            if(world.WebShipDomain){
                const nodes=world.Engine.Scene.RenderNodes;
                nodes.Transforms.forEach(function(transform,index){
                    let model=new llc.m4(transform.Model.Value,llc.f3_t);
                    if(world.WebShipNodes.has(index))model=model.operatorMultiply(world.WebShipDomain);
                    model.SetTranslation(model.GetTranslation().operatorSubtract(world.WebSceneOrigin),false);
                    transform.Model=model;
                });
            }
            const web=renderer.WebPresentation,nodes=world.Engine.Scene.RenderNodes,center=nodes.Transforms[world.Engine.GetRenderNode(world.ShipCore)].Model.GetTranslation(),ring=nodes.Transforms[world.Engine.GetRenderNode(world.ShipRing)].Model,axis=ring.TransformDirection(new llc.n3(0,1,0,llc.f2_t)).Normalized();
            const coreUnit=world.Engine.Integrator.BoundingVolumes[world.Engine.GetRigidBody(world.ShipCore)].HalfSizes.x*2*(world.WebShipScale||1);
            web.Light.set([center.x,center.y,center.z,1/(coreUnit*5)]);web.Axis.set([axis.x,axis.y,axis.z]);web.Phase=seconds%(2*Math.PI);
            bolts.forEach(({bearing,drift,rate,offset,salt},i)=>{const clock=seconds*rate+offset,strike=Math.floor(clock),slot=4*i;web.BoltState[slot]=(bearing+seconds*drift+.20*Math.sin(seconds*rate*.37+offset))%(2*Math.PI);web.BoltState[slot+1]=salt+strike%251;web.BoltState[slot+2]=salt+(strike+1)%251;web.BoltState[slot+3]=clock-strike;});
        };
    };
    llc.drawSpaceshipPlumes=function(renderer,world,domain=null,viewScene=renderer.ConstantBufferScene){
        const gl=renderer.DeviceResources;
        if(!renderer.WebPlumes){
            const bytes=[];if(llc.fileToMemory(new URL("llc_spaceship.glsl",spaceshipShaderURI).href,bytes)<0)return -1;
            const source=bytes.map(value=>String.fromCharCode(value)).join(""),vertex=gl.createShader(gl.VERTEX_SHADER),fragment=gl.createShader(gl.FRAGMENT_SHADER),program=gl.createProgram();
            gl.shaderSource(vertex,"#version 300 es\n#define LLC_SPACESHIP_PLUME_VERTEX\n"+source);gl.shaderSource(fragment,"#version 300 es\n"+source);gl.compileShader(vertex);gl.compileShader(fragment);gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.error(gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment),gl.getProgramInfoLog(program));return -1;}gl.deleteShader(vertex);gl.deleteShader(fragment);
            const layout=gl.createVertexArray(),corners=gl.createBuffer(),buffer=gl.createBuffer(),grips=[];
            world.Engine.Entities.Names.forEach(function(name,index){if(name.startsWith("Ship Crane Grip"))grips.push(world.Engine.GetRenderNode(index));});
            gl.bindVertexArray(layout);gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,-1,0,0,1,0,0,-1,0,1,1,0,1,-1,1,1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,grips.length*28,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,28,16);gl.vertexAttribDivisor(1,1);gl.vertexAttribDivisor(2,1);
            renderer.WebPlumes={program,layout,corners,buffer,grips,data:new Float32Array(grips.length*7),projection:gl.getUniformLocation(program,"projection"),viewport:gl.getUniformLocation(program,"viewport")};
        }
        const plumes=renderer.WebPlumes,scene=viewScene,nodes=world.Engine.Scene.RenderNodes;
        if(domain){plumes.grips.length=0;world.SpaceshipManager.ShipParts.forEach(function(parts,ship){if(!ship||world.SpaceshipManager.ShipCores[ship].Health<=0)return;parts.forEach(function(part){if(world.SpaceshipManager.Orbiters[part].Health.Value<=0)return;world.Engine.GetChildren(world.ShipPartEntity[part]).forEach(function(entity){const node=world.Engine.GetRenderNode(entity);if(!nodes.Flags[node].NoDraw)plumes.grips.push(node);});});});}
        if(plumes.data.length<plumes.grips.length*7){plumes.data=new Float32Array(plumes.grips.length*7);gl.bindBuffer(gl.ARRAY_BUFFER,plumes.buffer);gl.bufferData(gl.ARRAY_BUFFER,plumes.data.byteLength,gl.DYNAMIC_DRAW);}
        if(domain){
            plumes.grips.forEach(function(id,index){const model=nodes.BaseTransforms[id].Model.operatorMultiply(nodes.Transforms[id].Model).operatorMultiply(domain).operatorMultiply(scene.View),m=model.Value;plumes.data.set([m[12]-1.1*m[4],m[13]-1.1*m[5],m[14]-1.1*m[6],.24*Math.hypot(m[4],m[5],m[6]),1.75*m[4],1.75*m[5],1.75*m[6]],index*7);});
        }else{
            const coreUnit=world.Engine.Integrator.BoundingVolumes[world.Engine.GetRigidBody(world.ShipCore)].HalfSizes.x*2,gripHeight=coreUnit*2.5,gripMin=coreUnit*(3-.125)*.5,offset=-gripHeight/2,length=1.6*gripHeight,radius=.7*gripMin*(world.WebShipScale||1);
            plumes.grips.forEach(function(id,index){const model=nodes.Transforms[id].Model.operatorMultiply(scene.View),m=model.Value;plumes.data.set([m[12]+offset*m[4],m[13]+offset*m[5],m[14]+offset*m[6],radius,length*m[4],length*m[5],length*m[6]],index*7);});
        }
        gl.useProgram(plumes.program);gl.uniformMatrix4fv(plumes.projection,false,scene.Perspective.Value);gl.uniform2f(plumes.viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.bindVertexArray(plumes.layout);gl.bindBuffer(gl.ARRAY_BUFFER,plumes.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,plumes.data.subarray(0,plumes.grips.length*7));gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,plumes.grips.length);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);return 0;
    };
})(globalThis.llc || (globalThis.llc = {}));
