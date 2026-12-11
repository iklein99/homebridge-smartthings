import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Endpoint, Environment, ServerNode } from '@matter/main';
import { ExtendedColorLightDevice } from '@matter/main/devices';
import colorControl from '../dist/matterColorControl.js';

test('real Matter color commands issue one physical write with the requested transition', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'matter-color-transition-'));
  Environment.default.vars.set('storage.path', directory);
  const writes = [];
  const record = name => async (...args) => { writes.push([name, ...args]); };
  const type = colorControl.withSmartThingsColorControl(ExtendedColorLightDevice, {
    temperature: record('temperature'), hueSaturation: record('hueSaturation'), color: record('color'),
    hue: record('hue'), saturation: record('saturation'), stop: record('stop'),
  }, true);
  const node = await ServerNode.create({ id: 'test-light-transition' });
  try {
    const light = new Endpoint(type, {
      id: 'light', onOff: { onOff: true }, levelControl: { currentLevel: 128, minLevel: 1, maxLevel: 254 },
      colorControl: {
        currentHue: 0, currentSaturation: 50, currentX: 10000, currentY: 10000,
        colorTemperatureMireds: 300, colorTempPhysicalMinMireds: 153, colorTempPhysicalMaxMireds: 500,
        coupleColorTempToLevelMinMireds: 153, colorMode: 2, enhancedColorMode: 2,
      },
    });
    await node.add(light);
    const options = { optionsMask: {}, optionsOverride: {} };
    await light.act(agent => agent.get(type.behaviors.colorControl).moveToHueAndSaturation({
      hue: 120, saturation: 200, transitionTime: 30, ...options,
    }));
    assert.deepEqual(writes, [['hueSaturation', 120, 200, 30]]);
    await light.act(agent => agent.get(type.behaviors.colorControl).moveToColor({
      colorX: 20000, colorY: 30000, transitionTime: 40, ...options,
    }));
    await light.act(agent => agent.get(type.behaviors.colorControl).moveToColorTemperature({
      colorTemperatureMireds: 350, transitionTime: 50, ...options,
    }));
    await light.act(agent => agent.get(type.behaviors.colorControl).stopMoveStep(options));
    assert.deepEqual(writes, [
      ['hueSaturation', 120, 200, 30], ['color', 20000, 30000, 40], ['temperature', 350, 50], ['stop'],
    ]);
    await assert.rejects(async () => light.act(agent => agent.get(type.behaviors.colorControl).stepColor({
      stepX: 100, stepY: 100, transitionTime: 10, ...options,
    })), /not supported/);
    assert.equal(writes.length, 4);

    const standardWrites = [];
    const recordStandard = name => async (...args) => { standardWrites.push([name, ...args]); };
    const standardType = colorControl.withSmartThingsColorControl(ExtendedColorLightDevice, {
      temperature: recordStandard('temperature'), hueSaturation: recordStandard('hueSaturation'), color: recordStandard('color'),
      hue: recordStandard('hue'), saturation: recordStandard('saturation'), stop: recordStandard('stop'),
    }, true, false);
    const standard = new Endpoint(standardType, {
      id: 'standard-light', onOff: { onOff: true }, levelControl: { currentLevel: 128, minLevel: 1, maxLevel: 254 },
      colorControl: {
        currentHue: 10, currentSaturation: 20, colorTemperatureMireds: 300,
        colorTempPhysicalMinMireds: 153, colorTempPhysicalMaxMireds: 500,
        coupleColorTempToLevelMinMireds: 153, colorMode: 0, enhancedColorMode: 0,
      },
    });
    await node.add(standard);
    await standard.act(agent => agent.get(standardType.behaviors.colorControl).moveToHueAndSaturation({
      hue: 201, saturation: 173, transitionTime: 0, ...options,
    }));
    assert.deepEqual(standardWrites, [['hueSaturation', 201, 173, 0]]);
    await standard.act(agent => agent.get(standardType.behaviors.colorControl).stopMoveStep(options));
    assert.equal(standardWrites.length, 1, 'standard lights do not receive an unsupported stop command');
  } finally {
    await node.close();
    await rm(directory, { recursive: true, force: true });
  }
});
