import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Endpoint, Environment, ServerNode } from '@matter/main';
import { DimmableLightDevice } from '@matter/main/devices';
import levelControl from '../dist/matterLevelControl.js';

test('real Matter level commands preserve OnOff semantics and ExecuteIfOff', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'matter-level-transition-'));
  Environment.default.vars.set('storage.path', directory);
  const writes = [];
  const type = levelControl.withSmartThingsLevelControl(DimmableLightDevice,
    async (...args) => writes.push(args), async () => {}, true);
  const node = await ServerNode.create({ id: 'test-level-transition' });
  try {
    const light = new Endpoint(type, {
      id: 'light', onOff: { onOff: false }, levelControl: { currentLevel: 127, minLevel: 1, maxLevel: 254 },
    });
    await node.add(light);
    const control = type.behaviors.levelControl;
    await light.act(agent => agent.get(control).moveToLevel({
      level: 150, transitionTime: 20, optionsMask: {}, optionsOverride: {},
    }));
    assert.deepEqual(writes, [], 'Matter ignores MoveToLevel while off unless ExecuteIfOff is set');
    await light.act(agent => agent.get(control).moveToLevel({
      level: 150, transitionTime: 20,
      optionsMask: { executeIfOff: true }, optionsOverride: { executeIfOff: true },
    }));
    assert.deepEqual(writes, [[150, 20, false, true]]);
    assert.equal(light.stateOf('onOff').onOff, false);
    await light.act(agent => agent.get(control).moveToLevelWithOnOff({ level: 100, transitionTime: 30 }));
    assert.deepEqual(writes[1], [100, 30, true, false]);
    assert.equal(light.stateOf('onOff').onOff, true);
  } finally {
    await node.close();
    await rm(directory, { recursive: true, force: true });
  }
});
