"use strict";

const jetFighter = (() => {
  function create(engine, scale) {
    const {quat} = llcMath;
    const root = engine.CreateEntity("Flight simulator jet fighter");

    const fuselage = engine.CreateCylinder({Origin: [0, 3 * scale, 0], Radius: [.48 * scale, .27 * scale],
      Height: 6 * scale, CellCount: [16, 2]}, "Jet fuselage");
    engine.SetColorDiffuse(fuselage, [.28, .34, .36, 1]);
    engine.SetParent(fuselage, root);

    const nose = engine.CreateCylinder({Origin: [0, 1.25 * scale, 0], Radius: [.27 * scale, 0],
      Height: 2.5 * scale, CellCount: [16, 2]}, "Jet nose");
    engine.SetColorDiffuse(nose, [.34, .39, .40, 1]);
    engine.SetPosition(nose, [0, 4.25 * scale, 0]);
    engine.SetParent(nose, root);

    const cockpit = engine.CreateSphere({Radius: .52 * scale, CellCount: [16, 12]}, "Jet cockpit");
    engine.SetColorDiffuse(cockpit, [.08, .26, .34, .9]);
    engine.SetPosition(cockpit, [0, 2.25 * scale, .28 * scale]);
    engine.SetParent(cockpit, root);

    const leftEngine = engine.CreateCylinder({Origin: [0, 2.1 * scale, 0], Radius: [.38 * scale, .29 * scale],
      Height: 4.2 * scale, CellCount: [16, 2]}, "Jet left engine");
    engine.SetColorDiffuse(leftEngine, [.20, .24, .25, 1]);
    engine.SetPosition(leftEngine, [-.66 * scale, -.85 * scale, 0]);
    engine.SetParent(leftEngine, root);

    const rightEngine = engine.Clone(leftEngine, true, false, false);
    engine.SetPosition(rightEngine, [.66 * scale, -.85 * scale, 0]);
    engine.SetParent(rightEngine, root);

    const leftWing = engine.CreateBox({Origin: [1.65 * scale, 1.05 * scale, .07 * scale],
      HalfSizes: [1.65 * scale, 1.05 * scale, .07 * scale]}, "Jet left swept wing");
    engine.SetColorDiffuse(leftWing, [.25, .31, .32, 1]);
    engine.SetPosition(leftWing, [-1.48 * scale, -.40 * scale, 0]);
    engine.SetOrientation(leftWing, quat.setAxisAngle(quat.create(), [0, 0, 1], .38));
    engine.SetParent(leftWing, root);

    const rightWing = engine.Clone(leftWing, true, false, false);
    engine.SetPosition(rightWing, [1.48 * scale, -.40 * scale, 0]);
    engine.SetOrientation(rightWing, quat.setAxisAngle(quat.create(), [0, 0, 1], -.38));
    engine.SetParent(rightWing, root);

    const leftTailplane = engine.CreateBox({Origin: [.90 * scale, .52 * scale, .05 * scale],
      HalfSizes: [.90 * scale, .52 * scale, .05 * scale]}, "Jet left tailplane");
    engine.SetColorDiffuse(leftTailplane, [.22, .28, .29, 1]);
    engine.SetPosition(leftTailplane, [-.72 * scale, -2.38 * scale, 0]);
    engine.SetOrientation(leftTailplane, quat.setAxisAngle(quat.create(), [0, 0, 1], .24));
    engine.SetParent(leftTailplane, root);

    const rightTailplane = engine.Clone(leftTailplane, true, false, false);
    engine.SetPosition(rightTailplane, [.72 * scale, -2.38 * scale, 0]);
    engine.SetOrientation(rightTailplane, quat.setAxisAngle(quat.create(), [0, 0, 1], -.24));
    engine.SetParent(rightTailplane, root);

    const leftTail = engine.CreateBox({Origin: [.07 * scale, .62 * scale, .62 * scale],
      HalfSizes: [.07 * scale, .62 * scale, .62 * scale]}, "Jet left vertical tail");
    engine.SetColorDiffuse(leftTail, [.27, .33, .34, 1]);
    engine.SetPosition(leftTail, [-.48 * scale, -2.15 * scale, .55 * scale]);
    engine.SetParent(leftTail, root);

    const rightTail = engine.Clone(leftTail, true, false, false);
    engine.SetPosition(rightTail, [.48 * scale, -2.15 * scale, .55 * scale]);
    engine.SetParent(rightTail, root);

    const leftExhaust = engine.CreateCylinder({Origin: [0, .12 * scale, 0], Radius: [.25 * scale, .16 * scale],
      Height: .24 * scale, CellCount: [16, 1]}, "Jet left exhaust");
    engine.SetColorDiffuse(leftExhaust, [1, .35, .08, .9]);
    engine.SetPosition(leftExhaust, [-.66 * scale, -3.07 * scale, 0]);
    engine.SetParent(leftExhaust, root);

    const rightExhaust = engine.Clone(leftExhaust, true, false, false);
    engine.SetPosition(rightExhaust, [.66 * scale, -3.07 * scale, 0]);
    engine.SetParent(rightExhaust, root);

    return {Root: root, Scale: scale, Length: 8.5 * scale, Span: 6.2 * scale};
  }

  return {create};
})();
