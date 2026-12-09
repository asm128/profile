(function (llc, ssg) {
	"use strict";

	const DEFAULT_ARM_COUNT = 6;
	const SCALE_SHIP = llc.f2_t(.001);
	const SHIP_CORE_RADIUS = llc.f2_t(SCALE_SHIP * .5);
	const SHIP_RING_HEIGHT = llc.f2_t(SHIP_CORE_RADIUS * 2);
	const SHIP_RING_RADIUS_MAX = llc.f2_t(SHIP_CORE_RADIUS * 10);
	const SHIP_RING_RADIUS = new llc.minmax(llc.f2_t(SHIP_RING_RADIUS_MAX - SHIP_CORE_RADIUS), SHIP_RING_RADIUS_MAX, llc.f2_t);
	const SHIP_RING_BORDER = llc.f2_t(SHIP_RING_RADIUS.Length());
	const SHIP_RING_THICKNESS = llc.f2_t(llc.max(SHIP_RING_HEIGHT, SHIP_RING_BORDER));
	const SHIP_CRANE_BOX = llc.f2_t(SHIP_RING_THICKNESS + SHIP_RING_THICKNESS * .5);
	const SHIP_CRANE_BOX_HALF = llc.f2_t(SHIP_CRANE_BOX * .5);
	const SHIP_CRANE_IRON = llc.f2_t(SHIP_CRANE_BOX_HALF * .125);
	const SHIP_CRANE_IRON_HALF = llc.f2_t(SHIP_CRANE_IRON * .5);
	const SHIP_CRANE_WHEEL_RADIUS = llc.f2_t(SHIP_CRANE_BOX_HALF * .5);
	const SHIP_CRANE_WHEEL_HEIGHT = llc.f2_t(SHIP_CRANE_BOX_HALF * .5);
	const SHIP_ARM_RADIUS = llc.f2_t(SHIP_CORE_RADIUS * .125);
	const SHIP_ARM_LENGTH = llc.f2_t(SHIP_RING_RADIUS_MAX);
	const SHIP_GRIP_HEIGHT = llc.f2_t(SHIP_CORE_RADIUS * 5);
	const SHIP_GRIP_RADIUS_MAX = llc.f2_t(SHIP_CORE_RADIUS * 3);
	const SHIP_GRIP_RADIUS = new llc.minmax(llc.f2_t(SHIP_GRIP_RADIUS_MAX - SHIP_CORE_RADIUS * .125), SHIP_GRIP_RADIUS_MAX, llc.f2_t);

	const createShipCore = function createShipCore(engine) {
		const sphere = new llc.SParamsSphere();
		sphere.Radius = SHIP_CORE_RADIUS;
		const iShip = engine.CreateSphere(sphere, "Ship Core");
		if (iShip < 0) return iShip;
		engine.SetRotation(iShip, new llc.n3(0, 0, llc.f2_t(llc.math_pi_2 * .15), llc.f2_t));
		return iShip;
	};

	const createShipRing = function createShipRing(engine, entityName) {
		const ring = new llc.SParamsTube();
		ring.Origin.y = llc.f2_t(SHIP_RING_HEIGHT * .5);
		ring.Height = SHIP_RING_HEIGHT;
		ring.RadiusYMin = new llc.minmax(SHIP_RING_RADIUS.Min, SHIP_RING_RADIUS.Max, llc.f2_t);
		ring.RadiusYMax = new llc.minmax(SHIP_RING_RADIUS.Min, SHIP_RING_RADIUS.Max, llc.f2_t);
		ring.CellCount.x = 32;
		const iShipRing = engine.CreateTube(ring, entityName === undefined ? "Ship Ring" : entityName);
		if (iShipRing < 0) return iShipRing;
		const energy = new llc.SParamsCircle();
		energy.Radius = SHIP_RING_RADIUS.Min;
		energy.Slices = 32;
		const iRingEnergy = engine.CreateDisc(energy, "Energy Disc");
		if (iRingEnergy < 0) return iRingEnergy;
		engine.SetColorDiffuse(iRingEnergy, new llc.SColorFloat(.2, .5, 1, .25));
		engine.Entities.SetParent(iRingEnergy, iShipRing);
		engine.SetRotation(iShipRing, new llc.n3(0, llc.f2_t(llc.math_pi * .25), 0, llc.f2_t));
		return iShipRing;
	};

	const createShipCraneBox = function createShipCraneBox(engine) {
		const base = new llc.SParamsBox();
		base.HalfSizes.From(llc.f2_t(SHIP_CRANE_BOX * .5));
		base.Origin = new llc.n3(base.HalfSizes.x, base.HalfSizes.y, base.HalfSizes.z, llc.f2_t);
		const iArmRoot = engine.CreateBox(base, "Crane Base");
		if (iArmRoot < 0) return iArmRoot;
		engine.SetColorDiffuse(iArmRoot, new llc.SColorFloat(1, 1, 1, .25));
		for (let iAxis = 0; iAxis < 3; ++iAxis)
		for (let iIron = 0; iIron < 4; ++iIron) {
			const iron = new llc.SParamsBox();
			const iRow = Math.floor(iIron / 2), iCol = iIron % 2;
			iron.HalfSizes.SetAxis(iAxis, SHIP_CRANE_BOX_HALF);
			iron.HalfSizes.SetOthers(iAxis, SHIP_CRANE_IRON_HALF);
			iron.Origin = new llc.n3(iron.HalfSizes.x, iron.HalfSizes.y, iron.HalfSizes.z, llc.f2_t);
			const iArmBaseBorder = engine.CreateBox(iron, "Crane Base Iron");
			if (iArmBaseBorder < 0) return iArmBaseBorder;
			const position = new llc.n3(0, 0, 0, llc.f2_t);
			position.SetAxis((iAxis + 1) % 3, llc.f2_t((SHIP_CRANE_BOX_HALF - SHIP_CRANE_IRON_HALF) * (iRow ? 1 : -1)));
			position.SetAxis((iAxis + 2) % 3, llc.f2_t((SHIP_CRANE_BOX_HALF - SHIP_CRANE_IRON_HALF) * (iCol ? 1 : -1)));
			engine.SetPosition(iArmBaseBorder, position);
			if (engine.Entities.SetParent(iArmBaseBorder, iArmRoot) < 0) return -1;
		}
		return iArmRoot;
	};

	const createShipCraneBar = function createShipCraneBar(engine, entityName) {
		const bar = new llc.SParamsCylinderWall();
		bar.Radius = new llc.minmax(SHIP_ARM_RADIUS, SHIP_ARM_RADIUS, llc.f2_t);
		bar.Height = SHIP_ARM_LENGTH;
		const iBar = engine.CreateCylinder(bar, entityName === undefined ? "Crane Bar" : entityName);
		if (iBar < 0) return iBar;
		engine.SetOrientation(iBar, new llc.quat(1, 0, 0, 1, llc.f2_t).Normalize());
		engine.SetPosition(iBar, new llc.n3(0, llc.f2_t(SHIP_CRANE_WHEEL_RADIUS * .5), 0, llc.f2_t));
		return iBar;
	};

	const createShipCraneWheel = function createShipCraneWheel(engine, entityName) {
		const wheel = new llc.SParamsCylinderWall();
		wheel.Radius = new llc.minmax(SHIP_CRANE_WHEEL_RADIUS, SHIP_CRANE_WHEEL_RADIUS, llc.f2_t);
		wheel.Height = SHIP_CRANE_WHEEL_HEIGHT;
		const iWheel = engine.CreateCylinder(wheel, entityName === undefined ? "Crane Wheel" : entityName);
		if (iWheel < 0) return iWheel;
		engine.SetOrientation(iWheel, new llc.quat(1, 0, 0, 1, llc.f2_t).Normalize());
		return iWheel;
	};

	const createShipCraneGrip = function createShipCraneGrip(engine, entityName) {
		const ring = new llc.SParamsTube();
		ring.Origin.y = llc.f2_t(SHIP_GRIP_HEIGHT * .5);
		ring.Height = SHIP_GRIP_HEIGHT;
		ring.RadiusYMin = new llc.minmax(SHIP_GRIP_RADIUS.Min, SHIP_GRIP_RADIUS.Max, llc.f2_t);
		ring.RadiusYMax = new llc.minmax(SHIP_GRIP_RADIUS.Min, SHIP_GRIP_RADIUS.Max, llc.f2_t);
		ring.CellCount.x = 32;
		const iShipRing = engine.CreateTube(ring, entityName === undefined ? "Crane Grip" : entityName);
		if (iShipRing < 0) return iShipRing;
		const energy = new llc.SParamsCircle();
		energy.Radius = SHIP_RING_RADIUS.Min;
		energy.Slices = 32;
		const iRingEnergy = engine.CreateDisc(energy, "Energy Disc");
		if (iRingEnergy < 0) return iRingEnergy;
		engine.SetColorDiffuse(iRingEnergy, new llc.SColorFloat(.2, .5, 1, .25));
		engine.Entities.SetParent(iRingEnergy, iShipRing);
		engine.SetRotation(iShipRing, new llc.n3(0, llc.f2_t(llc.math_pi * .25), -llc.f2_t(llc.math_pi_2 * .15), llc.f2_t));
		return iShipRing;
	};

	const createShipCrane = function createShipCrane(engine) {
		const sphere = new llc.SParamsSphere();
		sphere.Radius = SHIP_CORE_RADIUS;
		const iCrane = engine.CreateSphere(sphere, "Ship Crane");
		if (iCrane < 0) return iCrane;
		engine.SetColorDiffuse(iCrane, new llc.SColorFloat(.25, 1, 1, .5));
		const iBox = createShipCraneBox(engine);
		if (iBox < 0 || engine.Entities.SetParent(iBox, iCrane) < 0) return -1;
		const OFFSET_CORNER = llc.f2_t(SHIP_CRANE_BOX_HALF + SHIP_CRANE_IRON_HALF);
		for (let iArm = 0; iArm < 2; ++iArm) {
			const isLeft = (1 + iArm) % 2 !== 0;
			if (isLeft) continue;
			const iWheel = createShipCraneWheel(engine, isLeft ? "Ship Crane Wheel Left?" : "Ship Crane Wheel Right?");
			if (iWheel < 0) return iWheel;
			const barPosition = new llc.n3(OFFSET_CORNER, -SHIP_CRANE_BOX_HALF, llc.f2_t(OFFSET_CORNER * (isLeft ? -1 : 1)), llc.f2_t);
			engine.SetPosition(iWheel, barPosition);
			engine.SetRotation(iWheel, new llc.n3(0, 0, llc.f2_t(llc.math_pi_2 * .15), llc.f2_t));
			if (engine.Entities.SetParent(iWheel, iCrane) < 0) return -1;
			const iBar = createShipCraneBar(engine, isLeft ? "Ship Crane Bar Left?" : "Ship Crane Bar Right?");
			if (iBar < 0 || engine.Entities.SetParent(iBar, iWheel) < 0) return -1;
			const iGrip = createShipCraneGrip(engine, isLeft ? "Ship Crane Grip Left?" : "Ship Crane Grip Right?");
			if (iGrip < 0) return iGrip;
			const tubePosition = new llc.n3(SHIP_GRIP_RADIUS_MAX, SHIP_ARM_LENGTH, llc.f2_t(OFFSET_CORNER * (isLeft ? -1 : 1)), llc.f2_t);
			engine.SetPosition(iGrip, tubePosition);
			if (engine.Entities.SetParent(iGrip, iBar) < 0) return -1;
		}
		return iCrane;
	};

	ssg.shipCreate = function shipCreate(world) {
		world.ShipCore = createShipCore(world.Engine);
		if (world.ShipCore < 0) return world.ShipCore;
		world.ShipRing = createShipRing(world.Engine);
		if (world.ShipRing < 0) return world.ShipRing;
		const armCount = DEFAULT_ARM_COUNT;
		for (let iArm = 0; iArm < armCount; ++iArm) {
			const iArmRoot = createShipCrane(world.Engine);
			if (iArmRoot < 0) return iArmRoot;
			const position = new llc.n3(SHIP_RING_RADIUS.Middle(), 0, 0, llc.f2_t);
			position.RotateY(llc.math_2pi * (1.0 / armCount) * iArm);
			world.Engine.SetOrientation(iArmRoot, new llc.quat(0, 0, 0, 0, llc.f2_t).MakeFromEuler(0, -llc.math_2pi * (1.0 / armCount) * iArm, 0).Normalize());
			world.Engine.SetPosition(iArmRoot, position);
			world.Engine.Entities.SetParent(iArmRoot, world.ShipCore);
		}
		world.Engine.SetPosition(world.ShipCore, world.Camera.Position.operatorMultiply(.95).operatorAdd(new llc.n3(-.005, 0, 0, llc.f2_t)));
		world.Engine.SetOrientation(world.ShipCore, new llc.quat(0, 0, 0, 0, llc.f2_t).MakeFromEuler(llc.math_pi_2 * .5, .25, llc.math_pi_2));
		world.Engine.Entities.SetParent(world.ShipRing, world.ShipCore);
		return 0;
	};

	ssg.ssiegeGameSetup = function ssiegeGameSetup(world) {
		const result = llc.planetarySystemSetup(world.SolarSystem, world.Engine, "llc_solar_system.json");
		if (result < 0) return result;
		return ssg.shipCreate(world);
	};
	ssg.ssiegeGameUpdate = function ssiegeGameUpdate(world, inputEvents, outputEvents, secondsElapsed) {
		const funcHandleEvent = function (eventToProcess, worldOutputEvents) {
			if (!eventToProcess) return false;
			let result = 0;
			switch (eventToProcess.Type) {
			case ssg.SSG_EVENT_WORLD_EVENT: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleWORLD_EVENT(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_WORLD_ADMIN: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleWORLD_ADMIN(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_ACT_SAILING: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleACT_SAILING(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_ACTION_CHAR: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleACTION_CHAR(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_ACT_ENGINES: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleACT_ENGINES(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_ACT_AIRSHIP: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleACT_AIRSHIP(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_ACT_WHEELED: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleACT_WHEELED(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_CLIENT_ASKS: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleCLIENT_ASKS(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_WORLD_SETUP: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleWORLD_SETUP(world, event, worldOutputEvents); }); break;
			case ssg.SSG_EVENT_WORLD_VALUE: result = ssg.eventExtractAndHandle(eventToProcess, function (event) { return ssg.handleWORLD_VALUE(world, event, worldOutputEvents); }); break;
			default: console.warn("Unhandled SSG_EVENT", eventToProcess.Type); break;
			}
			return result === 1;
		};
		const inputView = inputEvents instanceof llc.view ? inputEvents : new llc.view(inputEvents);
		if (inputView.enumerate(function (index, event) { if (funcHandleEvent(event, outputEvents)) inputView.Data[inputView.Offset + index] = null; return 0; }) < 0) return -1;
		if (world.Engine.Update(secondsElapsed) < 0) return -1;
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}), globalThis.ssg || (globalThis.ssg = {}));
