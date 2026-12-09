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
        let craneNodes;
        // Native gravity-center meshes are diagnostic spheres, not planetary rings.
        // psGravityCenter already suppresses them in the web presentation.
        world.Engine.Entities.Names.forEach(function(name,index){if(name==="Energy Disc"&&world.Engine.Entities.Entities[index].Parent===world.ShipRing)NodeKinds.set(world.Engine.GetRenderNode(index),12);});
        let seed=(Math.random()*4294967296)>>>0;
        function skyRandom(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
        const bolts=Array.from({length:3},()=>({bearing:skyRandom()*2*Math.PI,drift:(skyRandom()-.5)*.9,rate:3.1+4.6*skyRandom(),offset:80*skyRandom(),salt:49*skyRandom()}));
        renderer.WebPresentation={NodeKinds,DetailNodes:world.WebShipNodes,Light:new Float32Array(4),Axis:new Float32Array(3),BoltState:new Float32Array(12),Phase:0};
        return function(seconds,parts){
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
            if(parts){if(!craneNodes)craneNodes=cranes.map((crane,index)=>world.Engine.Entities.Entities.slice(crane,cranes[index+1]===undefined?world.Engine.Entities.size:cranes[index+1]).map(entity=>entity.RenderNode).filter(node=>world.WebShipNodes.has(node)));const dead=parts.every(part=>part.Health.Value<=0);world.WebShipNodes.forEach(node=>world.Engine.Scene.RenderNodes.Flags[node].NoDraw=dead);craneNodes.forEach((nodes,index)=>nodes.forEach(node=>world.Engine.Scene.RenderNodes.Flags[node].NoDraw=parts[index].Health.Value<=0));}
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
    const spaceFormations=[[[0,3,0],[-1,1.5,0],[1,1.5,0],[-2,0,0],[2,0,0],[0,-.25,0]],[[0,2.7,0],[1,1.6,0],[.9,.5,0],[-.6,-.6,0],[-.9,-1.7,0],[.2,-2.8,0]],[[-2.5,0,0],[-1.5,0,0],[-.5,0,0],[.5,0,0],[1.5,0,0],[2.5,0,0]],[[-1.3,1.5,0],[1.3,1.5,0],[-1.3,0,0],[1.3,0,0],[-1.3,-1.5,0],[1.3,-1.5,0]]];
    // The live scene's civilian formations and flight parameters, using the existing LLC ship meshes/entities.
    llc.createSpaceTraffic=function(source){
        const state=new ghg.SShipManager(),engine=state.Engine;
        engine.Scene.Graphics=source.Engine.Scene.Graphics;engine.Scene.RenderNodes=source.Engine.Scene.RenderNodes;
        state.ModelNodes.Keys=source.ModelNodes.Keys.slice();state.ModelNodes.Values=source.ModelNodes.Values.slice();state.ResetModelNodes();
        const ship=ghg.shipCreate(state,0,llc.SHIP_GEOMETRY.Engine,0);if(ship<0)throw new Error('Civilian ship template failed');
        const template=state.ShipCoreEntity[ship],modules=engine.GetChildren(template).map(orbit=>engine.GetChildren(orbit)[0]),kinds=[llc.SHIP_GEOMETRY.Gun,llc.SHIP_GEOMETRY.Shotgun,llc.SHIP_GEOMETRY.Wafer,llc.SHIP_GEOMETRY.WaferShotgun,llc.SHIP_GEOMETRY.Cannon,llc.SHIP_GEOMETRY.Engine],images=[[3,0,2],[5,5,2],[2,0,16],[4,5,16],[1,1,262144],[0,0,0]].map(([part,weapon,load])=>part*23*9+weapon*23+load);
        modules.forEach(function(entity,index){const node=state.GetNode(entity);node.Mesh=state.GetModelMesh(kinds[index]);node.Skin=images[index]%engine.Scene.Graphics.Skins.size;engine.SetHidden(entity,false);engine.SetMeshScale(entity,new llc.n3(1,1,1,llc.f2_t),true);engine.SetRotation(entity,new llc.n3(0,-llc.math_2pi*2,0,llc.f2_t));});
        const layouts=spaceFormations;
        const axisY=new llc.n3(0,1,0,llc.f2_t),zero=new llc.n3(0,0,0,llc.f2_t),hullUnit=.0011875;
        state.Traffic=Array.from({length:24},function(_value,index){
            const first=engine.Entities.size,entity=engine.Clone(template,false,false,false),orbits=engine.GetChildren(entity),parts=orbits.map(orbit=>engine.GetChildren(orbit)[0]),layout=index%(layouts.length+2);
            if(layout!==layouts.length){
                const formation=layout===layouts.length+1?[[0,0,0],[-3.5,0,0],[3.5,0,0],[0,0,0],[0,0,0],[0,0,0]]:layouts[layout];
                orbits.forEach(function(orbit,i){engine.SetRotation(orbit,zero);engine.SetOrientation(orbit,new llc.quat(0,0,0,1,llc.f2_t));engine.SetPosition(parts[i],new llc.n3(...formation[i],llc.f2_t).operatorMultiply(1.5));});
                if(layout===layouts.length+1){
                    parts.push(engine.Clone(parts[5],false,false,false));engine.SetMeshScale(parts[0],new llc.n3(2.35,2.35,2.35,llc.f2_t),true);
                    [0,1].forEach(function(side){const parent=parts[side+1];engine.SetRotation(parent,zero);engine.SetMeshScale(parent,new llc.n3(1.15,1.15,1.15,llc.f2_t),true);[0,1].forEach(function(i){const satellite=parts[3+side*2+i],pivot=engine.Entities.Create(),entity=engine.Entities.Entities[pivot];entity.RenderNode=engine.Scene.RenderNodes.Create();entity.RigidBody=engine.Integrator.Create();engine.Entities.Names[pivot]='Side module satellite orbit';engine.SetHidden(pivot,true);engine.SetPhysicsActive(pivot,true);engine.SetParent(pivot,parent);engine.SetParent(satellite,pivot);engine.SetOrientation(pivot,new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(axisY,i*Math.PI));engine.SetRotation(pivot,new llc.n3(0,side===0?1.25:-1.25,0,llc.f2_t));engine.SetPosition(satellite,new llc.n3(1.15*1.6,0,0,llc.f2_t));engine.SetMeshScale(satellite,new llc.n3(1.15*.3,1.15*.3,1.15*.3,llc.f2_t),true);});});
                }
            }
            const nodes=engine.Entities.Entities.slice(first).map(value=>value.RenderNode).filter(id=>id!==llc.EID_INVALID&&engine.Scene.RenderNodes.RenderNodes[id].Mesh<engine.Scene.Graphics.Meshes.size&&!engine.Scene.RenderNodes.Flags[id].NoDraw);
            return {Entity:entity,Nodes:nodes,Parts:parts,Hex:layout===layouts.length,Radius:2.1+index*.29,Phase:index*2.399963,Speed:(index%4===0?-1:1)*(.075+.0045*index),Tilt:(index%5-2)*.13,Aspect:.72+.065*(index%5)};
        });
        state.Traffic.slice().forEach(function(ship){const first=engine.Entities.size,entity=engine.Clone(ship.Entity,false,false,false),nodes=engine.Entities.Entities.slice(first).map(value=>value.RenderNode).filter(id=>id!==llc.EID_INVALID&&engine.Scene.RenderNodes.RenderNodes[id].Mesh<engine.Scene.Graphics.Meshes.size&&!engine.Scene.RenderNodes.Flags[id].NoDraw);state.Traffic.push({...ship,Entity:entity,Nodes:nodes,Parts:engine.GetChildren(entity).map(orbit=>engine.GetChildren(orbit)[0]),Radius:2.1+Math.random()*6.7,Speed:Math.sign(ship.Speed)*(Math.abs(ship.Speed)+.003),Phase:ship.Phase+Math.PI/2+Math.random()*Math.PI});});
        state.Traffic.slice().forEach(function(ship){const first=engine.Entities.size,entity=engine.Clone(ship.Entity,false,false,false),nodes=engine.Entities.Entities.slice(first).map(value=>value.RenderNode).filter(id=>id!==llc.EID_INVALID&&engine.Scene.RenderNodes.RenderNodes[id].Mesh<engine.Scene.Graphics.Meshes.size&&!engine.Scene.RenderNodes.Flags[id].NoDraw);state.Traffic.push({...ship,Entity:entity,Nodes:nodes,Parts:engine.GetChildren(entity).map(orbit=>engine.GetChildren(orbit)[0]),Phase:ship.Phase+Math.PI});});
        modules.forEach(entity=>engine.SetHidden(entity,true));state.PlumeNodes=state.Traffic.flatMap(ship=>ship.Nodes);state.VisibleNodes=[];state.HullUnit=hullUnit;
        let previous=0;
        state.Update=function(seconds){const flight=seconds*.42,duration=seconds-previous;previous=seconds;
            state.Traffic.forEach(function(ship,index){const angle=ship.Phase+ship.Speed*flight,ahead=angle+ship.Speed*.015,x=ship.Radius*Math.cos(angle),z=ship.Radius*ship.Aspect*Math.sin(angle),nextX=ship.Radius*Math.cos(ahead),nextZ=ship.Radius*ship.Aspect*Math.sin(ahead),position=new llc.n3(x,z*Math.sin(ship.Tilt)+.18*Math.sin(angle*3),z*Math.cos(ship.Tilt),llc.f2_t).operatorMultiply(1/hullUnit),next=new llc.n3(nextX,nextZ*Math.sin(ship.Tilt)+.18*Math.sin(ahead*3),nextZ*Math.cos(ship.Tilt),llc.f2_t).operatorMultiply(1/hullUnit);engine.SetPosition(ship.Entity,position);engine.SetOrientation(ship.Entity,new llc.quat(0,0,0,1,llc.f2_t).LookAt(position,next,axisY,axisY));if(ship.Hex)ship.Parts.forEach(part=>engine.SetPosition(part,new llc.n3(2.5*(1+.34*Math.sin(flight*1.2+index*1.7)),0,0,llc.f2_t)));});
            engine.Update(Math.max(0,duration)/60);
        };
        state.Update(0);return state;
    };
    // Live chase paths and formations; combat, loadouts and debris remain owned by Galaxy Hell.
    llc.createSpaceChases=function(source,world,metrics){
        const hullUnit=.0011875,axisY=new llc.n3(0,1,0,llc.f2_t),zero=new llc.n3(0,0,0,llc.f2_t),offsets=[[-.48,.30,.40],[.66,-.36,.63],[-.08,.06,.29,true],[.22,.60,.92],[.58,.13,.28],[-.71,-.52,.71],[.88,.42,.80],[-.58,.68,.55],[.22,.08,.20,true],[-.20,-.13,.16,true],[.13,-.19,.23,true],[-.15,.17,.21,true],[.05,.22,.32,true],[.26,-.05,.31,true],[-.86,-.28,.95],[.74,.55,1.05]];
        const formations=spaceFormations;
        function path(index,seconds,phase){
            if(index){const frequency=.85+.11*(index%5);seconds+=.25/frequency*Math.sin(seconds*frequency+index*2.399963+phase);}
            const angle=seconds*.21+.22*Math.sin(seconds*.24),radius=4.7+.7*Math.sin(angle*2)+.16*Math.sin(seconds*.72),lead=new llc.n3(radius*Math.cos(angle),.75*Math.sin(angle)+.23*Math.sin(seconds*.51),radius*Math.sin(angle),llc.f2_t);
            if(index){const next=path(0,seconds+.015,0),ahead=next.operatorSubtract(lead);ahead.y=0;ahead.Normalize();const right=new llc.n3(ahead.z,0,-ahead.x,llc.f2_t),[side,height,lag,close]=offsets[index-1],slot=(index-1)%8+1,drift=seconds*(.48+slot*.17)+index*1.91+phase,trailing=close?-lag+.035*Math.sin(drift*.67):(-lag+.14*Math.sin(drift*.67))*4,sweep=.50*Math.sin(drift*.42),cosine=Math.cos(sweep),sine=Math.sin(sweep);lead.AddScaled(ahead,trailing*cosine-side*sine);lead.AddScaled(right,trailing*sine+side*cosine);lead.y+=height+(close?.045:.19)*Math.cos(drift*.82);}
            return lead;
        }
        return [0,1].map(function(group){
            const game=new ghg.SGalaxyHell(),state=game.ShipState,engine=state.Engine;game.PilotsReset();llc.rasterFontDefaults(game.DecoState.FontManager);
            engine.Scene.Graphics=source.Engine.Scene.Graphics;engine.Scene.RenderNodes=source.Engine.Scene.RenderNodes;state.ModelNodes.Keys=source.ModelNodes.Keys.slice();state.ModelNodes.Values=source.ModelNodes.Values.slice();state.ResetModelNodes();
            const phase=group?Math.PI/2+Math.random()*Math.PI:0,starts=group?offsets.map(()=>{const angle=Math.random()*llc.math_2pi,radius=2+Math.random()*6;return new llc.n3(radius*Math.cos(angle),(Math.random()-.5)*2,radius*Math.sin(angle),llc.f2_t);}):null,initialStarts=starts?.map(value=>new llc.n3(value.x,value.y,value.z,llc.f2_t));
            game.DrawCache.RenderTargetMetrics=metrics;game.PlayState.GlobalState.Stage=28;
            if(ghg.stageSetup(game,offsets.length)<0)throw new Error('Chase loadout setup failed');
            const player={Engine:new llc.SEngine(),Camera:world.Camera,WebSceneOrigin:new llc.n3(0,0,0,llc.f3_t)};player.Engine.Scene.Graphics=world.Engine.Scene.Graphics;if(ssg.shipCreate(player)<0)throw new Error('Chase SSiege setup failed');
            player.WebShipNodes=new Set(player.Engine.Entities.Entities.map(entity=>entity.RenderNode));
            const flight=player.Engine.Entities.Create(),flightEntity=player.Engine.Entities.Entities[flight];flightEntity.RenderNode=player.Engine.Scene.RenderNodes.Create();flightEntity.RigidBody=player.Engine.Integrator.Create();player.Engine.SetHidden(flight,true);player.Engine.SetParent(player.ShipCore,flight);player.Engine.SetPosition(player.ShipCore,zero);
            // Native weapon speeds are measured in shipScale; the live hull is one quarter of that unit.
            function reset(){game.PlayState.GlobalState.Stage=28;if(ghg.stageSetup(game,offsets.length)<0)throw new Error('Chase reset failed');game.ShipState.WeaponManager.Weapons.forEach(function(weapon){if(weapon.Shot.Type===llc.WEAPON_LOAD.Rocket){if(weapon.Type===llc.WEAPON_TYPE.Cannon)weapon.Shot.Speed=72;else if(weapon.Type===llc.WEAPON_TYPE.Gun)weapon.Shot.Speed=176;}weapon.Shot.Speed*=4;});state.SpaceshipManager.ShipParts.forEach(function(parts,index){parts.forEach(function(part,slot){const orbit=state.ShipPartEntity[part],module=state.GetShipPartEntity(part);engine.SetRotation(orbit,index&&index%5===0?new llc.n3(0,-llc.math_2pi/6,0,llc.f2_t):zero);engine.SetOrientation(orbit,index&&index%5===0?new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(axisY,slot*llc.math_2pi/6):new llc.quat(0,0,0,1,llc.f2_t));if(index&&index%5!==0)engine.SetPosition(module,new llc.n3(...formations[(index-1)%5][slot],llc.f2_t).operatorMultiply(1.5));engine.SetRotation(module,new llc.n3(0,-llc.math_2pi*2,0,llc.f2_t));});});if(starts)initialStarts.forEach((value,index)=>starts[index]=new llc.n3(value.x,value.y,value.z,llc.f2_t));}
            reset();let clock=0,start=0;
            function positionAt(index,time){return path(index,time*(group?1.22:1),phase).RotateY(phase);}
            return {Game:game,Player:player,HullUnit:hullUnit,Phase:phase,Flight:flight,Update:function(duration){
                clock+=duration;let time=(clock-start)*.42;
                if((state.SpaceshipManager.ShipCores[0].Health<=0||!state.SpaceshipManager.ShipCores.some(ship=>ship.Team&&ship.Health>0))&&!game.DecoState.Explosions.some(explosion=>explosion.Slices.length)){reset();start=clock;time=0;}
                state.SpaceshipManager.ShipCores.forEach(function(ship,index){const position=positionAt(index,time),ahead=positionAt(index,time+.015),direction=index===0?position.operatorSubtract(ahead):ahead.operatorSubtract(position),spawn=starts?.[index-1];
                    if(spawn){const delta=position.operatorSubtract(spawn),remaining=delta.Length(),slot=(index-1)%8+1,step=duration*(.78+slot*.13);if(remaining<=step)starts[index-1]=null;else{const bend=(index%2?1:-1)*(.56+slot*.055)*remaining/(remaining+.7);delta.RotateY(bend);spawn.AddScaled(delta,step/remaining);direction.x=delta.x;direction.y=delta.y;direction.z=delta.z;position.x=spawn.x;position.y=spawn.y;position.z=spawn.z;}}
                    const entity=state.ShipCoreEntity[index];engine.SetPosition(entity,position.operatorMultiply(1/hullUnit));if(direction.Length()>1e-6)engine.SetOrientation(entity,new llc.quat(0,0,0,1,llc.f2_t).LookAt(zero,direction.Normalized(),axisY,axisY));
                    if(index&&index%5===0)state.SpaceshipManager.ShipParts[index].forEach(part=>engine.SetPosition(state.GetShipPartEntity(part),new llc.n3(2.5*(1+.34*Math.sin(time*1.2+(index/5-1)*1.7)),0,0,llc.f2_t)));
                });
                state.WeaponManager.Shots.forEach(shots=>shots.Particles.Position.forEach((position,index)=>shots.PositionDraw[index]=new llc.n3(position.x,position.y,position.z,llc.f2_t)));
                player.Engine.SetPosition(flight,state.GetShipPosition(0).operatorMultiply(hullUnit));player.Engine.SetOrientation(flight,state.GetShipPivot(0).Orientation);player.Engine.Update(duration);
                const flightTransform=new llc.m4(null,llc.f2_t);engine.Integrator.GetTransform(engine.GetRigidBody(state.ShipCoreEntity[0]),flightTransform);const flightInverse=flightTransform.GetInverse();
                player.CraneControllers.forEach(function(servo,index){const muzzle=player.Engine.Scene.RenderNodes.Transforms[player.Engine.GetRenderNode(servo.grip)].Model.GetTranslation().operatorMultiply(1/hullUnit),part=state.SpaceshipManager.ShipParts[0][index];engine.SetPosition(state.ShipPartEntity[part],zero);engine.SetOrientation(state.ShipPartEntity[part],new llc.quat(0,0,0,1,llc.f2_t));engine.SetPosition(state.GetShipPartEntity(part),flightInverse.Transform(muzzle));});
                engine.Update(duration/60);game.PlayState.TimeStage+=duration;game.DecoState.AnimationTime=clock;ghg.decoUpdate(game.DecoState,duration,0,metrics);ghg.updateShots(game,duration);
                state.SpaceshipManager.ShipCores.forEach(function(ship,index){if(ship.Health<=0)return;state.SpaceshipManager.ShipParts[index].forEach(function(part){const orbiter=state.SpaceshipManager.Orbiters[part];if(orbiter.Health.Value>0)ghg.updateShipOrbiter(game,ship.Team,orbiter,index,part,state.WeaponManager.WeaponTargets[part],duration);});});
                engine.Update(0);player.Engine.SetHidden(player.ShipCore,state.SpaceshipManager.ShipCores[0].Health<=0);
            }};
        });
    };
    llc.drawSpaceTraffic=function(renderer,traffic,domain,viewScene){
        const inverse=domain.GetInverse(),scene=new llc.SEngineSceneConstants(),nodes=traffic.Engine.Scene.RenderNodes;
        scene.View=domain.operatorMultiply(viewScene.View);scene.Perspective=viewScene.Perspective;scene.Screen=viewScene.Screen;scene.VP=scene.View.operatorMultiply(scene.Perspective);scene.VPS=scene.VP.operatorMultiply(scene.Screen);scene.CameraPosition=inverse.Transform(viewScene.CameraPosition);scene.CameraFront=inverse.TransformDirection(viewScene.CameraFront).Normalized();scene.LightPosition=inverse.Transform(viewScene.LightPosition);scene.LightDirection=scene.LightPosition.Normalized();scene.Time=viewScene.Time;
        renderer.ConstantBufferScene=scene;renderer.WebSunPosition=scene.LightPosition;renderer.WebSunBlocker=null;renderer.RenderCache.LightsWorld.clear();traffic.VisibleNodes.length=0;
        const scale=domain.TransformDirection(new llc.n3(1,0,0,llc.f2_t)).Length(),radius=.01554*scale/traffic.HullUnit*.5,projection=viewScene.Perspective.Value,height=renderer.DeviceResources.drawingBufferHeight;
        traffic.Traffic.forEach(function(ship){const position=viewScene.View.Transform(domain.Transform(traffic.Engine.GetBodyCenter(ship.Entity).Position)),depth=position.z,distance=position.Length(),visible=depth+radius>0&&Math.abs(position.x)*projection[0]<depth+radius*Math.hypot(projection[0],1)&&Math.abs(position.y)*projection[5]<depth+radius*Math.hypot(projection[5],1)&&radius*projection[5]*height*.5>=distance-radius;ship.Nodes.forEach(function(id){nodes.Flags[id].NoDraw=!visible;if(visible)traffic.VisibleNodes.push(id);});});
        const order=renderer.RenderCache.ShipOrder||(renderer.RenderCache.ShipOrder=new llc.SRenderNodeList());
        if(traffic.Engine.Scene.BuildRenderList(scene.CameraPosition,scene.CameraFront,order,true,{Nodes:traffic.VisibleNodes,View:scene.View,Perspective:scene.Perspective,Bounds:renderer.VertexBuffer.Bounds})<0)return -1;
        let result=0;order.Solid.concat(order.Alpha).forEach(function(id){if(llc.d3dDrawEngineNode(renderer,traffic.Engine.Scene,id,renderer.RenderCache.LightsWorld,undefined,0)<0)result=-1;});
        return result;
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
        if(domain){plumes.grips.length=0;if(world.PlumeNodes)world.PlumeNodes.forEach(id=>{if(!nodes.Flags[id].NoDraw)plumes.grips.push(id);});else world.SpaceshipManager.ShipParts.forEach(function(parts,ship){if(!ship||world.SpaceshipManager.ShipCores[ship].Health<=0)return;parts.forEach(function(part){if(world.SpaceshipManager.Orbiters[part].Health.Value<=0)return;world.Engine.GetChildren(world.ShipPartEntity[part]).forEach(function(entity){const node=world.Engine.GetRenderNode(entity);if(!nodes.Flags[node].NoDraw)plumes.grips.push(node);});});});}
        const grips=plumes.grips.filter(id=>!nodes.Flags[id].NoDraw);plumes.VisibleCount=grips.length;
        if(plumes.data.length<grips.length*7){plumes.data=new Float32Array(grips.length*7);gl.bindBuffer(gl.ARRAY_BUFFER,plumes.buffer);gl.bufferData(gl.ARRAY_BUFFER,plumes.data.byteLength,gl.DYNAMIC_DRAW);}
        if(domain){
            grips.forEach(function(id,index){const model=nodes.BaseTransforms[id].Model.operatorMultiply(nodes.Transforms[id].Model).operatorMultiply(domain).operatorMultiply(scene.View),m=model.Value;plumes.data.set([m[12]-1.1*m[4],m[13]-1.1*m[5],m[14]-1.1*m[6],.24*Math.hypot(m[4],m[5],m[6]),1.75*m[4],1.75*m[5],1.75*m[6]],index*7);});
        }else{
            const coreUnit=world.Engine.Integrator.BoundingVolumes[world.Engine.GetRigidBody(world.ShipCore)].HalfSizes.x*2,gripHeight=coreUnit*2.5,gripMin=coreUnit*(3-.125)*.5,offset=-gripHeight/2,length=1.6*gripHeight,radius=.7*gripMin*(world.WebShipScale||1);
            grips.forEach(function(id,index){const model=nodes.Transforms[id].Model.operatorMultiply(scene.View),m=model.Value;plumes.data.set([m[12]+offset*m[4],m[13]+offset*m[5],m[14]+offset*m[6],radius,length*m[4],length*m[5],length*m[6]],index*7);});
        }
        gl.useProgram(plumes.program);gl.uniformMatrix4fv(plumes.projection,false,scene.Perspective.Value);gl.uniform2f(plumes.viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.bindVertexArray(plumes.layout);gl.bindBuffer(gl.ARRAY_BUFFER,plumes.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,plumes.data.subarray(0,grips.length*7));gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,grips.length);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);return 0;
    };
})(globalThis.llc || (globalThis.llc = {}));
