"use strict";

// Canvas counterparts of Galaxy Hell's drawScoreParticles and per-orbiter health gauge.
const galaxyDraw = (() => {
  const {n3} = llcMath;

  function drawCombatReadouts(context, font, face, gaugeFace, makePanel, scorePanels, gaugePanels, scoreTint, scorePixels,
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
        const barWidth = Math.max(24, Math.min(72, screenSpan));
        const barHeight = Math.max(3, Math.min(5, screenSpan / 12));
        const x = screenX - barWidth / 2, y = Math.max(1, screenY - screenSpan / 2 - barHeight - 5);
        const segmentWidth = barWidth / ship.Parts.length;
        context.fillStyle = "rgba(3,9,11,.8)";
        context.fillRect(x - 1, y - 1, barWidth + 2, barHeight + 2);
        if(screenSpan >= 48) ship.Parts.forEach((part, index) => {
          const ratio = Math.max(0, Math.min(1, part.Health.Value / part.Health.Limit));
          context.fillStyle = `rgb(${Math.round(255 * (1 - ratio))},${Math.round(255 * ratio)},0)`;
          context.fillRect(x + index * segmentWidth, y, Math.max(0, (segmentWidth - 1) * ratio), barHeight);
        });
        context.strokeStyle = "#00ff00";
        context.strokeRect(x - .5, y - .5, barWidth + 1, barHeight + 1);
        if(screenSpan >= 48) ship.Parts.forEach((part, index) => {
          const left = index < ship.Parts.length / 2, slot = index % (ship.Parts.length / 2);
          const key = `${part.Effect.Name}:${part.WeaponName}`;
          let label = gaugePanels.get(key);
          if(!label && font.complete) {
            label = makePanel([part.Effect.Name, part.WeaponName], gaugeFace, [0, 1, 1, 1]);
            gaugePanels.set(key, label);
          }
          const gaugeWidth = Math.max(62, label?.width ?? 0), gaugeHeight = 5;
          const clusterHeight = (label?.height ?? 0) + 3 * (gaugeHeight + 2);
          const centerY = screenY + (slot - 1) * (clusterHeight + 4);
          const shipEdge = screenX + (left ? -1 : 1) * screenSpan * .55;
          const inner = shipEdge + (left ? -10 : 10), outer = inner + (left ? -gaugeWidth : gaugeWidth);
          const gaugeX = Math.min(inner, outer), labelX = left ? inner - (label?.width ?? 0) : inner;
          const top = centerY - clusterHeight / 2;
          context.strokeStyle = "rgba(0,255,255,.7)";
          context.beginPath();
          context.moveTo(shipEdge, centerY);
          context.lineTo(inner, centerY);
          context.stroke();
          if(label) context.drawImage(label, Math.round(labelX), Math.round(top));
          const health = Math.max(0, Math.min(1, part.Health.Value / part.Health.Limit));
          const delay = part.Health.Value > 0 ? Math.max(0, Math.min(1, part.Delay / part.Interval)) : 0;
          const heat = part.Health.Value > 0 && part.Definition.Cooldown > 0
            ? Math.max(0, Math.min(1, part.Heat / part.Definition.Cooldown)) : 0;
          const gauges = [
            [health, `rgb(${Math.round(255 * (1 - health))},${Math.round(255 * health)},0)`],
            [delay, `rgb(${Math.round(64 + 191 * delay)},${Math.round(64 + 191 * delay)},${Math.round(64 * (1 - delay))})`],
            [heat, `rgb(${Math.round(64 + 191 * heat)},${Math.round(224 - 96 * heat)},${Math.round(255 * (1 - heat))})`],
          ];
          gauges.forEach(([ratio, color], gauge) => {
            const gaugeY = top + (label?.height ?? 0) + gauge * (gaugeHeight + 2);
            context.save();
            context.beginPath();
            if(left) {
              context.moveTo(inner, gaugeY);
              context.lineTo(outer + 3, gaugeY);
              context.lineTo(outer, gaugeY + gaugeHeight / 2);
              context.lineTo(outer + 3, gaugeY + gaugeHeight);
              context.lineTo(inner, gaugeY + gaugeHeight);
            } else {
              context.moveTo(inner, gaugeY);
              context.lineTo(outer - 3, gaugeY);
              context.lineTo(outer, gaugeY + gaugeHeight / 2);
              context.lineTo(outer - 3, gaugeY + gaugeHeight);
              context.lineTo(inner, gaugeY + gaugeHeight);
            }
            context.closePath();
            context.clip();
            context.fillStyle = "rgba(3,9,11,.8)";
            context.fillRect(gaugeX, gaugeY, gaugeWidth, gaugeHeight);
            const fill = gaugeWidth * ratio;
            context.fillStyle = color;
            context.fillRect(left ? inner - fill : inner, gaugeY, fill, gaugeHeight);
            context.restore();
            context.strokeStyle = "rgba(0,255,255,.45)";
            context.stroke();
          });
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
