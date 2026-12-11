'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { IKHomeBridgeHomebridgePlatform } = require('../dist/platform');
const { LocalHubEvents } = require('../dist/localHubEvents');

const device = id => ({ deviceId: id, label: id, locationId: 'location', manufacturerName: 'Example',
  components: [{ id: 'main', capabilities: [{ id: 'switch' }] }] });
const flush = () => new Promise(resolve => setImmediate(resolve));

function fixture(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'smartthings-new-device-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.writeFileSync(path.join(directory, 'smartthings-device-metadata.json'), JSON.stringify([device('existing')]));
  const api = new EventEmitter();
  api.hap = { Service: {}, Characteristic: {} };
  api.user = { storagePath: () => directory };
  api.platformAccessory = class { constructor(name, id) { this.displayName = name; this.UUID = id; this.context = {}; } };
  const registered = [], removed = [], published = [], messages = [], resynced = [];
  api.registerPlatformAccessories = (_plugin, _platform, list) => registered.push(...list);
  api.unregisterPlatformAccessories = (_plugin, _platform, list) => removed.push(...list);
  api.updatePlatformAccessories = () => {};
  const log = Object.fromEntries(['debug', 'info', 'warn', 'error'].map(level =>
    [level, (...args) => messages.push([level, args.join(' ')])]));
  const platform = new IKHomeBridgeHomebridgePlatform(log, {
    BaseURL: 'https://example.invalid/', AccessToken: 'unused', LocalHubTokenFile: '/unused/token', Matter: true,
  }, api);
  let localIds = new Set(['existing']), catalog = [device('existing')], cloudCalls = 0;
  platform.localHub = { getDeviceIds: async () => new Set(localIds), close() {} };
  platform.axInstance = { get: async () => { cloudCalls++; return { data: { items: catalog } }; } };
  platform.matterBridge = { addDevices: async items => published.push(...items), close() {}, hasDevice: () => false };
  platform.matterStart = Promise.resolve();
  platform.createAccessoryObject = d => ({ id: d.deviceId, name: d.label, processEvent: () => true,
    resyncState: async () => { resynced.push(d.deviceId); return true; } });
  t.after(() => api.emit('shutdown'));
  return { api, platform, registered, removed, published, messages, resynced, directory,
    setLocal: ids => { localIds = new Set(ids); }, setCatalog: devices => { catalog = devices; },
    cloudCalls: () => cloudCalls };
}

test('an unknown event discovers and publishes the new local device exactly once', async t => {
  const f = fixture(t);
  const initial = await f.platform.getOnlineDevices();
  f.platform.discoverDevices(initial);
  const existing = f.platform.accessoryObjects[0];
  f.setLocal(['existing', 'new']);
  f.setCatalog([device('existing'), device('new')]);
  const timers = [];
  t.mock.method(globalThis, 'setTimeout', (callback, delay) => {
    const timer = { callback, delay, unref() {} }; timers.push(timer); return timer;
  });
  t.mock.method(globalThis, 'clearTimeout', () => {});
  const source = { deviceId: 'new', componentId: 'main', capability: 'switch', attribute: 'switch', value: 'on' };
  f.platform.processLocalEvent({ eventTime: 123, deviceEvent: source });
  f.platform.processLocalEvent({ eventTime: 124, deviceEvent: source });
  assert.equal(timers.length, 1, 'bursts share a single discovery');
  timers[0].callback();
  await f.platform.discoveryRunning;
  assert.equal(f.cloudCalls(), 1);
  assert.deepEqual(f.registered.map(a => a.UUID), ['existing', 'new']);
  assert.equal(f.platform.accessoryObjects[0], existing);
  assert.deepEqual(f.published.map(x => x.device.id), ['new']);
  assert.deepEqual(f.resynced, ['new']);
  assert.deepEqual(f.removed, []);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(f.directory, 'smartthings-device-metadata.json'))).map(d => d.deviceId),
    ['existing', 'new']);
  f.platform.processLocalEvent({ eventTime: 125, deviceEvent: source });
  assert.equal(timers.length, 1, 'subsequent events for a registered device do not rediscover it');
});

test('delayed cloud metadata is retried without removing existing devices', async t => {
  const f = fixture(t);
  f.platform.discoverDevices(await f.platform.getOnlineDevices());
  f.setLocal(['existing', 'new']);
  f.platform.unknownDeviceAttempts.set('new', 0);
  await f.platform.discoverNewDevices();
  assert.equal(f.platform.unknownDeviceAttempts.get('new'), 1);
  assert.deepEqual(f.registered.map(a => a.UUID), ['existing']);
  assert.deepEqual(f.removed, []);
  f.setCatalog([device('existing'), device('new')]);
  await f.platform.discoverNewDevices();
  assert.equal(f.platform.unknownDeviceAttempts.has('new'), false);
  assert.deepEqual(f.registered.map(a => a.UUID), ['existing', 'new']);
  assert.deepEqual(f.published.map(x => x.device.id), ['new']);
});

test('metadata arriving before the hub lists the device does not end discovery', async t => {
  const f = fixture(t);
  f.platform.discoverDevices(await f.platform.getOnlineDevices());
  f.platform.unknownDeviceAttempts.set('new', 0);
  fs.writeFileSync(path.join(f.directory, 'smartthings-device-metadata.json'),
    JSON.stringify([device('existing'), device('new')]));
  await f.platform.discoverNewDevices();
  assert.equal(f.platform.unknownDeviceAttempts.get('new'), 1);
  assert.deepEqual(f.registered.map(a => a.UUID), ['existing']);
  f.setLocal(['existing', 'new']);
  await f.platform.discoverNewDevices();
  assert.equal(f.platform.unknownDeviceAttempts.has('new'), false);
  assert.deepEqual(f.registered.map(a => a.UUID), ['existing', 'new']);
});

test('an absent device stops retrying after five attempts and can be triggered later', async t => {
  const f = fixture(t);
  f.platform.discoverDevices(await f.platform.getOnlineDevices());
  f.platform.unknownDeviceAttempts.set('new', 0);
  for (let i = 0; i < 5; i++) await f.platform.discoverNewDevices();
  assert.equal(f.platform.unknownDeviceAttempts.has('new'), false);
  assert.ok(f.messages.some(([, message]) => message.includes('after 5 attempts')));
  f.platform.requestDeviceDiscovery('new');
  assert.equal(f.platform.unknownDeviceAttempts.get('new'), 0);
});

test('health and join callbacks use the event stream and ignore already-known devices', async t => {
  const f = fixture(t);
  f.platform.discoverDevices(await f.platform.getOnlineDevices());
  let callbacks;
  t.mock.method(LocalHubEvents.prototype, 'start', function() { callbacks = this.options; });
  f.platform.connectLocalEvents([{ ...device('existing'), locationId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }]);
  const known = f.platform.accessoryObjects[0];
  const health = [];
  Object.assign(known, { processHealthEvent: (status, time) => { health.push([status, time]); return true; },
    forceNextStatusRefresh() {}, refreshStatus: async () => true });
  callbacks.onDeviceHealthEvent({ eventTime: 100, deviceHealthEvent: { deviceId: 'existing', status: 'OFFLINE' } });
  assert.deepEqual(health, [['OFFLINE', 100]]);
  callbacks.onDeviceJoinEvent({ deviceJoinEvent: { deviceId: 'existing' } });
  assert.equal(f.platform.discoveryTimer, undefined);
  callbacks.onDeviceJoinEvent({ deviceJoinEvent: { deviceId: 'new' } });
  assert.equal(f.platform.unknownDeviceAttempts.has('new'), true);
  assert.ok(f.platform.discoveryTimer);
});

test('an in-flight discovery cannot register devices after shutdown', async t => {
  const f = fixture(t);
  f.platform.discoverDevices(await f.platform.getOnlineDevices());
  let resolveCloud;
  f.setLocal(['existing', 'new']);
  f.platform.axInstance.get = () => new Promise(resolve => { resolveCloud = resolve; });
  const pending = f.platform.discoverNewDevices();
  await flush();
  f.api.emit('shutdown');
  resolveCloud({ data: { items: [device('existing'), device('new')] } });
  await pending;
  assert.deepEqual(f.registered.map(a => a.UUID), ['existing']);
  assert.deepEqual(f.published, []);
  assert.deepEqual(f.removed, []);
});
