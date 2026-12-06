"use strict";

// Canvas counterparts of Galaxy Hell's drawScoreParticles and per-orbiter health gauge.
const galaxyDraw = (() => {
  const {n3} = llcMath;

  function drawCombatReadouts(context, source, font, face, gaugeFace, makePanel, scorePanels, gaugePanels, scoreTint, scorePixels,
    view, projection, near, width, height, fleetLocations, fleet) {
    for(const location of fleetLocations) {
      if(!location.SolidsInRange || location.Chase < 0) continue;
      const chase = fleet.Chases[location.Chase];
      for(const ship of chase.Combatants) {
        if(ship.Team !== 0) continue;
        const point = n3.transformMat4(n3.create(), ship.Position, location.Model);
        const depth = -(view[2] * point[0] + view[6] * point[1] + view[10] * point[2] + view[14]);
        if(depth <= near) continue;
        const screenX = width * (.5 + .5 * projection[0]
          * (view[0] * point[0] + view[4] * point[1] + view[8] * point[2] + view[12]) / depth);
        const screenY = height * (.5 - .5 * projection[5]
          * (view[1] * point[0] + view[5] * point[1] + view[9] * point[2] + view[13]) / depth);
        const screenSpan = height * projection[5] * location.ShipSpan / (2 * depth);
        if(screenSpan < 12 || screenX < 0 || screenX >= width || screenY < 0 || screenY >= height) continue;
        if(screenSpan >= 48) ship.Parts.forEach((part, index) => {
          const partCenter = part.Grips ? part.HitCenters[1] : part.Position;
          const partPoint = n3.transformMat4(n3.create(), partCenter, location.Model);
          const partDepth = -(view[2] * partPoint[0] + view[6] * partPoint[1] + view[10] * partPoint[2] + view[14]);
          if(partDepth <= near) return;
          const partX = width * (.5 + .5 * projection[0]
            * (view[0] * partPoint[0] + view[4] * partPoint[1] + view[8] * partPoint[2] + view[12]) / partDepth);
          const partY = height * (.5 - .5 * projection[5]
            * (view[1] * partPoint[0] + view[5] * partPoint[1] + view[9] * partPoint[2] + view[13]) / partDepth);
          const armX = partX - screenX, armY = partY - screenY, armLength = Math.hypot(armX, armY);
          const angle = index * 2 * Math.PI / ship.Parts.length;
          const radialX = armLength > 1 ? armX / armLength : Math.cos(angle);
          const radialY = armLength > 1 ? armY / armLength : Math.sin(angle);
          const left = radialX < 0;
          const labelKeys = [`load:${part.Effect.Name}`, `weapon:${part.WeaponName}`];
          const labels = labelKeys.map((key, labelIndex) => {
            let label = gaugePanels.get(key);
            if(!label && font.complete) {
              label = makePanel([labelIndex ? part.WeaponName : part.Effect.Name], gaugeFace);
              gaugePanels.set(key, label);
            }
            return label;
          });
          const gaugeWidth = screenSpan / 5, guiScale = gaugeWidth / 96;
          const moduleSize = 48 * guiScale, barHeight = 16 * guiScale, barGap = 2 * guiScale;
          const clusterRadius = Math.max(screenSpan * .72, armLength + moduleSize * 1.25);
          const moduleX = screenX + radialX * clusterRadius;
          const centerY = screenY + radialY * clusterRadius;
          const direction = left ? -1 : 1;
          const barInner = moduleX + direction * (moduleSize / 2 + guiScale);
          const barX = left ? barInner - gaugeWidth : barInner;
          const health = Math.max(0, Math.min(1, part.Health.Value / part.Health.Limit));
          const delay = part.Health.Value > 0 ? Math.max(0, Math.min(1, part.Delay / part.Interval)) : 0;
          const heat = part.Health.Value > 0 && part.Definition.Cooldown > 0
            ? Math.max(0, Math.min(1, part.Heat / part.Definition.Cooldown)) : 0;
          const healthColor = health < .5
            ? `rgb(255,${Math.round(510 * health)},0)`
            : `rgb(${Math.round(255 - 127 * (2 * health - 1))},255,${Math.round(128 * (2 * health - 1))})`;
          const delayColor = `rgb(${Math.round(64 + 191 * delay)},${Math.round(64 + 191 * delay)},${Math.round(64 * (1 - delay))})`;
          const heatColor = `rgb(${Math.round(255 * heat)},${Math.round(64 + 18 * heat)},${Math.round(255 * (1 - heat))})`;
          context.save();
          context.globalAlpha = .75;
          const sourceSize = screenSpan / 3;
          context.save();
          context.beginPath();
          context.arc(moduleX, centerY, moduleSize / 2, 0, 2 * Math.PI);
          context.clip();
          context.fillStyle = "black";
          context.fillRect(moduleX - moduleSize / 2, centerY - moduleSize / 2, moduleSize, moduleSize);
          context.drawImage(source, partX - sourceSize / 2, partY - sourceSize / 2, sourceSize, sourceSize,
            moduleX - moduleSize / 2, centerY - moduleSize / 2, moduleSize, moduleSize);
          context.restore();
          context.lineCap = "round";
          [[health, healthColor, 22]].forEach(([ratio, color, radius]) => {
            context.lineWidth = 6 * guiScale;
            const innerRadius = (radius - 3) * guiScale, outerRadius = (radius + 3) * guiScale;
            const emptyGradient = context.createRadialGradient(moduleX, centerY, innerRadius, moduleX, centerY, outerRadius);
            emptyGradient.addColorStop(0, "rgba(20,44,37,0)");
            emptyGradient.addColorStop(.5, "rgba(20,44,37,.95)");
            emptyGradient.addColorStop(1, "rgba(20,44,37,0)");
            context.strokeStyle = emptyGradient;
            context.beginPath();
            context.arc(moduleX, centerY, radius * guiScale, 0, 2 * Math.PI);
            context.stroke();
            if(ratio <= 0) return;
            const transparent = color.replace("rgb(", "rgba(").replace(")", ",0)");
            const lifeGradient = context.createRadialGradient(moduleX, centerY, innerRadius, moduleX, centerY, outerRadius);
            lifeGradient.addColorStop(0, transparent);
            lifeGradient.addColorStop(.5, color);
            lifeGradient.addColorStop(1, transparent);
            context.strokeStyle = lifeGradient;
            context.beginPath();
            context.arc(moduleX, centerY, radius * guiScale, -Math.PI / 2, -Math.PI / 2 + ratio * 2 * Math.PI);
            context.stroke();
          });
          [[delay, delayColor, labels[0], centerY - barGap / 2 - barHeight],
            [heat, heatColor, labels[1], centerY + barGap / 2]].forEach(([ratio, color, label, barY]) => {
            context.fillStyle = "rgba(0,0,0,.82)";
            context.fillRect(barX, barY, gaugeWidth, barHeight);
            const fill = gaugeWidth * ratio;
            const barGradient = context.createLinearGradient(0, barY, 0, barY + barHeight);
            barGradient.addColorStop(0, "rgb(32,32,32)");
            barGradient.addColorStop(.5, color);
            barGradient.addColorStop(1, "rgb(32,32,32)");
            context.fillStyle = barGradient;
            context.fillRect(left ? barInner - fill : barInner, barY, fill, barHeight);
            context.lineWidth = guiScale;
            context.strokeStyle = "rgba(255,255,255,.22)";
            context.strokeRect(barX, barY, gaugeWidth, barHeight);
            if(!label) return;
            const textScale = Math.min(guiScale * .8, (barHeight - 2 * guiScale) / label.height);
            const textWidth = label.width * textScale, textHeight = label.height * textScale;
            context.drawImage(label, barX + (gaugeWidth - textWidth) / 2, barY + (barHeight - textHeight) / 2,
              textWidth, textHeight);
          });
          context.restore();
        });
      }
      if(!font.complete) continue;
      for(const particle of chase.ScoreParticles.Scores) {
        const point = n3.transformMat4(n3.create(), particle.Position, location.Model);
        const depth = -(view[2] * point[0] + view[6] * point[1] + view[10] * point[2] + view[14]);
        if(depth <= near) continue;
        const screenX = width * (.5 + .5 * projection[0]
          * (view[0] * point[0] + view[4] * point[1] + view[8] * point[2] + view[12]) / depth);
        const screenY = height * (.5 - .5 * projection[5]
          * (view[1] * point[0] + view[5] * point[1] + view[9] * point[2] + view[13]) / depth);
        if(screenX < 0 || screenX >= width || screenY < 0 || screenY >= height) continue;
        const panel = scorePanels.get(particle.Score) ?? makePanel([String(particle.Score)], face);
        scorePanels.set(particle.Score, panel);
        if(scoreTint.width !== panel.width || scoreTint.height !== panel.height) {
          scoreTint.width = panel.width;
          scoreTint.height = panel.height;
        }
        scorePixels.clearRect(0, 0, panel.width, panel.height);
        scorePixels.globalCompositeOperation = "source-over";
        scorePixels.drawImage(panel, 0, 0);
        scorePixels.globalCompositeOperation = "source-in";
        const brightness = Math.min(1, particle.Brightness);
        scorePixels.fillStyle = `rgba(${Math.round(255 * (1 - brightness))},${Math.round(255 * brightness)},0,${brightness})`;
        scorePixels.fillRect(0, 0, panel.width, panel.height);
        scorePixels.globalCompositeOperation = "source-over";
        context.drawImage(scoreTint, Math.round(screenX - panel.width / 2), Math.round(screenY - panel.height / 2));
      }
    }
  }

  return {drawCombatReadouts};
})();
