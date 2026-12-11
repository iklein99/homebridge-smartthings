'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { IKHomeBridgeHomebridgePlatform } = require('../dist/platform');
const { LocalHubEvents } = require('../dist/localHubEvents');

function fixture(overrides = {}) {
  const api = new EventEmitter();
  api.hap = { Service: {}, Characteristic: {} };
  api.user = { storagePath: () => '/unused' };
  const messages = [];
  const log = Object.fromEntries(['debug', 'info', 'warn', 'error'].map(level => [level, (...args) => messages.push([level, args.join(' ')])]));
  const platform = new IKHomeBridgeHomebridgePlatform(log, {
    BaseURL: 'https://example.invalid/', AccessToken: 'unused', LocalHubTokenFile: '/unused/token', ...overrides,
  }, api);
  return { platform, api, messages };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('subscription recovery warnings explain the specific plugin safeguard', t => {
  const { platform, messages } = fixture();
  let report;
  t.mock.method(LocalHubEvents.prototype, 'start', function () { report = this.options.onError; });
  platform.connectLocalEvents([{ deviceId: 'device', locationId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }]);
  report('SubscriptionRotationLimited_Cooldown');
  report('SubscriptionRotationLimited_InvalidTime');
  report('SubscriptionRotationLimited_TimeUnknown');
  report('SubscriptionLookupFailed');
  report('SubscriptionCreationUnknown');
  report('StreamFailed');
  const warnings = messages.filter(([level]) => level === 'warn').map(([, text]) => text);
  assert.match(warnings[0], /at least one minute/);
  assert.match(warnings[1], /invalid or in the future/);
  assert.match(warnings[2], /Cannot determine when/);
  assert.match(warnings[3], /403 does not prove/);
  assert.match(warnings[4], /outcome.*unknown.*avoid duplicates/);
  assert.match(warnings[5], /StreamFailed$/);
});

test('local event passes exact payload to the accessory and logs the first applied event once', () => {
  const { platform, messages } = fixture();
  const events = [];
  platform.accessoryObjects = [{ id: 'device', processEvent: event => { events.push(event); return true; } }];
  const source = { deviceId: 'device', componentId: 'main', capability: 'switch', attribute: 'switch',
    value: 'on', eventId: 'id', unit: null, data: { x: 1 } };
  platform.processLocalEvent({ eventTime: 123, deviceEvent: source });
  platform.processLocalEvent({ eventTime: 124, deviceEvent: { ...source, eventId: 'id2' } });
  assert.deepEqual(events[0], { deviceId: 'device', componentId: 'main', capability: 'switch', attribute: 'switch',
    value: 'on', eventId: 'id', eventTime: 123, unit: undefined, data: { x: 1 } });
  assert.equal(messages.filter(([level, text]) => level === 'info' && text.includes('event applied')).length, 1);
  platform.shuttingDown = true;
  platform.processLocalEvent({ eventTime: 125, deviceEvent: source });
  assert.equal(events.length, 2);
});



test('a reconnect while reconciliation is running schedules one full follow-up', async () => {
  const { platform } = fixture();
  let resolveFirst, calls = 0;
  platform.accessoryObjects = [{ id: 'local', resyncState: () => {
    calls++;
    return calls === 1 ? new Promise(resolve => { resolveFirst = resolve; }) : Promise.resolve(true);
  } }];
  const first = platform.resyncAccessories(true);
  await flush();
  await platform.resyncAccessories(true);
  await platform.resyncAccessories(true);
  resolveFirst(true);
  await first;
  await flush();
  assert.equal(calls, 2);
});

test('shutdown during discovery prevents late accessory registration and SSE startup', async () => {
  const { platform, api } = fixture({ LocalHubEvents: true });
  let resolveDevices, discoveries = 0, starts = 0;
  platform.getOnlineDevices = () => new Promise(resolve => { resolveDevices = resolve; });
  platform.discoverDevices = () => { discoveries++; };
  platform.startLocalEvents = () => { starts++; };
  api.emit('didFinishLaunching');
  await flush();
  api.emit('shutdown');
  resolveDevices([]);
  await flush();
  assert.equal(discoveries, 0);
  assert.equal(starts, 0);
});

test('legacy webhook settings do not prevent local SSE startup', async () => {
  const { platform, api, messages } = fixture({
    LocalHubEvents: true, WebhookToken: 'obsolete', LocalWebhookPort: 12345,
  });
  const devices = [{ deviceId: 'device', components: [], locationId: 'location' }];
  let startedWith;
  platform.getOnlineDevices = async () => devices;
  platform.discoverDevices = () => {};
  platform.startLocalEvents = found => { startedWith = found; };
  api.emit('didFinishLaunching');
  await flush();
  assert.equal(startedWith, devices);
  assert.equal(messages.some(([level]) => level === 'error'), false);
});

test('successful token renewal reconnects local events and shutdown stops the manager, stream and local client', async () => {
  const { platform, api } = fixture({ LocalHubAutoRenew: true });
  let renewal, reconnects = 0, stopped = 0, eventStops = 0, clientCloses = 0;
  platform.localHub.close = () => { clientCloses++; };
  platform.hubTokenManager = { start: callback => { renewal = callback; }, stop: () => { stopped++; } };
  platform.localEvents = { reconnect: () => { reconnects++; }, stop: async () => { eventStops++; } };
  platform.getOnlineDevices = () => new Promise(() => {});
  api.emit('didFinishLaunching');
  renewal({ status: 'renewed' });
  assert.equal(reconnects, 1);
  api.emit('shutdown');
  assert.equal(stopped, 1);
  assert.equal(eventStops, 1);
  assert.equal(clientCloses, 1);
});

test('routine subscription and token renewals each produce one normal log entry', t => {
  const { platform, api, messages } = fixture({ LocalHubAutoRenew: true });
  let callbacks, renewal;
  t.mock.method(LocalHubEvents.prototype, 'start', function () { callbacks = this.options; });
  platform.hubTokenManager = { start: callback => { renewal = callback; }, stop: () => {} };
  platform.getOnlineDevices = () => new Promise(() => {});
  platform.connectLocalEvents([{ deviceId: 'device', locationId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }]);
  callbacks.onConnected();
  messages.length = 0;

  callbacks.onDebug('Replacing the local event subscription before its observed expiry.');
  callbacks.onInfo('Subscription replaced before expiry (replacement 1 since startup).');
  callbacks.onDisconnected(true);
  assert.equal(platform.localEventsConnected, false);
  callbacks.onConnected();
  assert.equal(platform.localEventsConnected, true);
  assert.deepEqual(messages.filter(([level]) => level !== 'debug'), [
    ['info', 'Local SmartThings SSE: Subscription replaced before expiry (replacement 1 since startup).'],
  ]);

  messages.length = 0;
  platform.localEvents.reconnect = () => { callbacks.onDisconnected(true); callbacks.onConnected(); };
  api.emit('didFinishLaunching');
  renewal({ status: 'renewed', hubExpiresAt: '2026-11-09T12:01:04.000Z' });
  assert.deepEqual(messages.filter(([level]) => level !== 'debug'), [
    ['info', 'Local hub token renewed; expires 2026-11-09T12:01:04.000Z'],
  ]);
});

test('unexpected disconnects and failures during a planned reconnect remain visible', t => {
  const { platform, messages } = fixture();
  let callbacks;
  t.mock.method(LocalHubEvents.prototype, 'start', function () { callbacks = this.options; });
  platform.connectLocalEvents([{ deviceId: 'device', locationId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }]);
  callbacks.onConnected();
  messages.length = 0;

  callbacks.onDisconnected(false);
  callbacks.onConnected();
  assert.deepEqual(messages.filter(([level]) => level !== 'debug'), [
    ['warn', 'Local SmartThings SSE disconnected; waiting for reconnect'],
    ['info', 'Local SmartThings SSE connected'],
  ]);

  messages.length = 0;
  callbacks.onDisconnected(true);
  callbacks.onError('StreamFailed');
  callbacks.onConnected();
  assert.deepEqual(messages.filter(([level]) => level !== 'debug'), [
    ['warn', 'Local SmartThings SSE: StreamFailed'],
    ['info', 'Local SmartThings SSE connected'],
  ]);
});

test('local hub recovery reports the outage duration and requests a full state reconciliation', async () => {
  const { platform, messages } = fixture();
  const reconciliations = [];
  platform.resyncAccessories = async all => { reconciliations.push(all); };
  platform.localHub.callbacks.onUnavailable('ENETUNREACH');
  platform.localHub.callbacks.onRestored(30500);
  assert.deepEqual(reconciliations, [true]);
  assert.ok(messages.some(([level, message]) => level === 'warn' && message.includes('Local hub unavailable (ENETUNREACH)')));
  assert.ok(messages.some(([level, message]) => level === 'warn' && message.includes('pausing requests for 30 seconds')));
  assert.ok(messages.some(([level, message]) => level === 'info' && message.includes('restored after 30.5 seconds')));
});








test('missing location is reported and creates no retry or state polling timer', async t => {
  const { platform, messages } = fixture({ LocalHubEvents: true });
  let snapshots = 0, timers = 0;
  t.mock.method(globalThis, 'setInterval', () => { timers++; return { unref() {} }; });
  t.mock.method(globalThis, 'setTimeout', () => { timers++; return { unref() {} }; });
  platform.resyncAccessories = async () => { snapshots++; };
  platform.startLocalEvents([]);
  platform.startLocalEvents([]);
  await flush();
  assert.equal(snapshots, 1);
  assert.equal(timers, 0);
  assert.ok(messages.some(([, text]) => text.includes('restore device metadata and restart')));
});
